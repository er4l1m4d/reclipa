import json
import re
import subprocess
from pathlib import Path

import cv2
import numpy as np

from crop import face_box

DEFAULT_STYLE = {
    "version": 1,
    "name": "default",
    "measured": {},
    "colors": {"paper": "#EFE7DA", "ink": "#1F1A17", "accent": "#FFD700"},
    "captions": {
        "style": "bold",
        "font": "Montserrat",
        "size": 72,
        "weight": 800,
        "maxWords": 3,
        "color": "#FFFFFF",
        "activeColor": "#FFD700",
        "outline": 3,
        "position": 350,
    },
    "pace": {"speed": 1.05, "silenceMs": 400, "cutEvery": 4.5},
    "camera": {"crop": "face", "headroom": 0.1, "zoomMax": 1.08},
    "audio": {"loudness": -14, "musicDb": -28, "duck": 0.5},
    "notes": [],
}


def _probe_duration(source: str) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", source],
        text=True,
    ).strip()
    try:
        return float(out)
    except ValueError:
        return 0.0


def measure_cuts(source: str) -> float:
    """Cuts per second from ffmpeg scene-change detection."""
    dur = _probe_duration(source)
    if dur <= 0:
        return 0.0
    proc = subprocess.run(
        ["ffmpeg", "-i", source, "-vf", "select='gt(scene,0.3)',showinfo", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    times = re.findall(r"pts_time:([0-9.]+)", proc.stderr)
    return round(len(times) / dur, 3)


def measure_faces(source: str, samples: int = 8) -> dict:
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        return {"faceSizeRatio": None, "zoomMax": None}
    dur = _probe_duration(source) or 1.0
    ratios, boxes = [], []
    for i in range(samples):
        cap.set(cv2.CAP_PROP_POS_MSEC, (dur * i / samples) * 1000)
        ok, frame = cap.read()
        if not ok:
            break
        h, w = frame.shape[:2]
        box = face_box(frame)
        if box:
            ratios.append(box[3] / h)
            boxes.append(box)
    cap.release()
    if not ratios:
        return {"faceSizeRatio": None, "zoomMax": None}
    zoom = None
    if len(boxes) >= 2:
        first, last = boxes[0][3], boxes[-1][3]
        zoom = round(max(first, last) / max(1, min(first, last)), 3)
    return {"faceSizeRatio": round(float(np.median(ratios)), 3), "zoomMax": zoom}


def probe_captions(source: str) -> dict | None:
    """Detect a bright text band in the bottom third; approximate font size/colour."""
    cap = cv2.VideoCapture(source)
    if not cap.isOpened():
        return None
    dur = _probe_duration(source) or 1.0
    hits, top, bottom, colors = 0, None, None, []
    total = 6
    for i in range(total):
        cap.set(cv2.CAP_PROP_POS_MSEC, (dur * (i + 0.5) / total) * 1000)
        ok, frame = cap.read()
        if not ok:
            break
        h, w = frame.shape[:2]
        band = frame[int(h * 0.6) :, :]
        gray = cv2.cvtColor(band, cv2.COLOR_BGR2GRAY)
        mask = (gray > 235).astype(np.uint8)
        if mask.sum() / mask.size > 0.004:
            hits += 1
            ys = np.where(mask.any(axis=1))[0]
            if len(ys):
                top = int(h * 0.6) + int(ys.min())
                bottom = int(h * 0.6) + int(ys.max())
                b, g, r = band[mask.astype(bool)].mean(axis=0)
                colors.append("#%02X%02X%02X" % (int(r), int(g), int(b)))
    cap.release()
    if hits == 0:
        return None
    return {
        "position": 1920 - bottom if bottom is not None else 350,
        "size": int((bottom - top)) if top is not None and bottom is not None else 72,
        "color": colors[0] if colors else "#FFFFFF",
    }


def measure(source: str) -> dict:
    return {
        "cuts_per_second": measure_cuts(source),
        "faces": measure_faces(source),
        "captions": probe_captions(source),
    }


def build_style(measurements: dict, name: str) -> tuple[dict, str]:
    style = json.loads(json.dumps(DEFAULT_STYLE))
    style["name"] = name
    measured = {}

    cuts = measurements.get("cuts_per_second") or 0
    if cuts > 0:
        style["pace"]["cutEvery"] = round(1 / cuts, 2) if cuts else 4.5
        measured["cutEvery"] = True
    else:
        measured["cutEvery"] = False

    faces = measurements.get("faces") or {}
    if faces.get("zoomMax") is not None:
        style["camera"]["zoomMax"] = max(1.0, faces["zoomMax"])
        measured["zoomMax"] = True
    else:
        measured["zoomMax"] = False
    if faces.get("faceSizeRatio") is not None:
        measured["faceSizeRatio"] = True
    else:
        measured["faceSizeRatio"] = False

    caps = measurements.get("captions")
    if caps:
        style["captions"]["position"] = int(caps.get("position", 350))
        style["captions"]["size"] = int(caps.get("size", 72))
        style["captions"]["color"] = caps.get("color", "#FFFFFF")
        measured["captions"] = True
    else:
        measured["captions"] = False

    style["measured"] = measured

    guide = "\n".join(
        [
            f"# Style Guide — {name}",
            "",
            f"- Cuts every {style['pace']['cutEvery']}s ({'measured' if measured['cutEvery'] else 'default'})",
            f"- Caption size {style['captions']['size']}px, colour {style['captions']['color']} ({'measured' if measured['captions'] else 'default'})",
            f"- Caption bottom offset {style['captions']['position']}px",
            f"- Zoom max {style['camera']['zoomMax']}",
            "",
            "## Notes",
            "Add corrections here and they are promoted into style.json on the next extraction.",
        ]
    )
    return style, guide
