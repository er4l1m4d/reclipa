import json
import os
import subprocess
import threading
import uuid
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel

from captions import build_ass
from crop import crop_window, sample_boxes
from style_measure import build_style, measure

ROOT = Path(os.environ.get("RECLIPA_ROOT", "/opt/reclipa"))
MEDIA = ROOT / "media"
OUT = ROOT / "out"
STYLES = ROOT / "styles"
MEDIA.mkdir(parents=True, exist_ok=True)
OUT.mkdir(parents=True, exist_ok=True)
STYLES.mkdir(parents=True, exist_ok=True)

DEFAULT_STYLE = {
    "version": 1,
    "name": "default",
    "captions": {
        "font": "Montserrat",
        "size": 72,
        "color": "#FFFFFF",
        "activeColor": "#FFD700",
        "outline": 3,
        "position": 350,
        "maxWords": 3,
    },
}

app = FastAPI(title="reclipa")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

JOBS: dict[str, dict] = {}


class Clip(BaseModel):
    start: float
    end: float
    title: str = ""


class RenderRequest(BaseModel):
    source: str
    clips: list[Clip]
    words: list[dict] = []
    style: dict | None = None


def _active_style() -> dict:
    f = STYLES / "active.json"
    if f.exists():
        try:
            sid = json.loads(f.read_text(encoding="utf-8")).get("id")
            sf = STYLES / sid / "style.json" if sid else None
            if sf and sf.exists():
                return json.loads(sf.read_text(encoding="utf-8"))
        except Exception:
            pass
    return DEFAULT_STYLE


def _ffmpeg_version() -> str:
    try:
        return subprocess.check_output(["ffmpeg", "-version"], text=True).splitlines()[0]
    except Exception:
        return ""


@app.post("/upload")
async def upload(file: UploadFile = File(...)):
    safe = "".join(c if c.isalnum() or c in "-_." else "_" for c in (file.filename or "source.mp4"))
    dest = MEDIA / f"{uuid.uuid4().hex[:8]}_{safe}"
    with open(dest, "wb") as f:
        while chunk := await file.read(1024 * 1024):
            f.write(chunk)
    return {"path": str(dest), "name": dest.name}


@app.get("/health")
def health():
    return {"ok": True, "ffmpeg": _ffmpeg_version()}


def _render_one(job_id: str, source: Path, clip: Clip, words: list[dict], style: dict, index: int):
    out_dir = OUT / job_id
    out_dir.mkdir(parents=True, exist_ok=True)
    title = clip.title or f"clip-{index + 1}"
    safe = "".join(c if c.isalnum() or c in "-_" else "_" for c in title)[:60]
    out_path = out_dir / f"{index + 1:02d}_{safe}.mp4"
    ass_path = out_dir / f"{index + 1:02d}.ass"

    boxes, w, h = sample_boxes(str(source), clip.start, clip.end)
    x, y, cw, ch = crop_window(boxes, w, h)
    vf = f"crop={cw}:{ch}:{x}:{y},scale=1080:1920:flags=lanczos"
    if words:
        ass_path.write_text(build_ass(words, style, clip.start, clip.end), encoding="utf-8")
        vf += f",ass={ass_path}"

    cmd = [
        "ffmpeg", "-y", "-ss", str(clip.start), "-i", str(source),
        "-t", str(clip.end - clip.start),
        "-vf", vf,
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
        "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart",
        str(out_path),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    return out_path


def _run_job(job_id: str, req: RenderRequest):
    job = JOBS[job_id]
    source = Path(req.source)
    if not source.exists():
        job["status"] = "error"
        job["error"] = f"source not found: {source}"
        return
    try:
        outputs = []
        style = req.style or _active_style()
        for i, clip in enumerate(req.clips):
            job["current"] = i + 1
            out = _render_one(job_id, source, clip, req.words, style, i)
            outputs.append({"title": clip.title or f"clip-{i + 1}", "path": str(out), "url": f"/files/{job_id}/{out.name}"})
            job["progress"] = round((i + 1) / max(1, len(req.clips)), 3)
        job["outputs"] = outputs
        job["status"] = "done"
    except Exception as exc:  # noqa: BLE001
        job["status"] = "error"
        job["error"] = str(exc)


@app.post("/render")
def render(req: RenderRequest):
    if not req.clips:
        raise HTTPException(status_code=400, detail="no clips")
    job_id = uuid.uuid4().hex[:12]
    JOBS[job_id] = {"status": "queued", "progress": 0.0, "outputs": []}
    threading.Thread(target=_run_job, args=(job_id, req), daemon=True).start()
    return {"job_id": job_id}


@app.get("/jobs/{job_id}")
def job(job_id: str):
    if job_id not in JOBS:
        raise HTTPException(status_code=404, detail="unknown job")
    return JOBS[job_id]


@app.get("/files/{job_id}/{name}")
def file(job_id: str, name: str):
    path = OUT / job_id / name
    if not path.exists():
        raise HTTPException(status_code=404, detail="missing file")
    return FileResponse(path)


class StyleExtractRequest(BaseModel):
    source: str
    name: str = "default"


def _slugify(name: str) -> str:
    s = "".join(c if c.isalnum() or c == "-" else "-" for c in name.lower()).strip("-")
    return s or "style"


COOKIES = ROOT / "cookies.txt"


def _fetch_url(url: str) -> str:
    dest_tmpl = str(MEDIA / ("fetch_%(id)s.%(ext)s"))
    cmd = ["yt-dlp", "-f", "bestaudio/best", "-o", dest_tmpl, "--no-playlist", "--js-runtimes", "node", url]
    if COOKIES.exists():
        cmd += ["--cookies", str(COOKIES)]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    if proc.returncode != 0:
        raise HTTPException(status_code=502, detail=(proc.stderr or "yt-dlp failed")[-500:])
    for f in sorted(MEDIA.glob("fetch_*"), key=lambda p: p.stat().st_mtime, reverse=True):
        return str(f)
    raise HTTPException(status_code=500, detail="download produced no file")


class FetchRequest(BaseModel):
    url: str


@app.post("/fetch")
def fetch(req: FetchRequest):
    path = Path(_fetch_url(req.url))
    return {"name": path.name, "url": f"/media/{path.name}"}


@app.get("/media/{name}")
def media_file(name: str):
    path = MEDIA / name
    if not path.exists():
        raise HTTPException(status_code=404, detail="missing file")
    return FileResponse(path)


@app.post("/style/extract")
def style_extract(req: StyleExtractRequest):
    source = req.source
    if source.startswith("http://") or source.startswith("https://"):
        source = _fetch_url(source)
    if not Path(source).exists():
        raise HTTPException(status_code=404, detail="source not found")
    measurements = measure(source)
    style, guide = build_style(measurements, req.name)
    style_id = _slugify(req.name)
    d = STYLES / style_id
    d.mkdir(parents=True, exist_ok=True)
    (d / "style.json").write_text(json.dumps(style, indent=2), encoding="utf-8")
    (d / "STYLE-GUIDE.md").write_text(guide, encoding="utf-8")
    return {"style_id": style_id, "style": style, "guide": guide}


@app.get("/styles")
def list_styles():
    out = []
    if STYLES.exists():
        for d in sorted(STYLES.iterdir()):
            f = d / "style.json"
            if d.is_dir() and f.exists():
                out.append({"id": d.name, "style": json.loads(f.read_text(encoding="utf-8"))})
    return out


@app.post("/styles/{style_id}/activate")
def activate_style(style_id: str):
    f = STYLES / style_id / "style.json"
    if not f.exists():
        raise HTTPException(status_code=404, detail="style not found")
    (STYLES / "active.json").write_text(json.dumps({"id": style_id}), encoding="utf-8")
    return {"ok": True, "id": style_id}
