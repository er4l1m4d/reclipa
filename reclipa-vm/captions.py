from typing import Iterable


def _ass_color(hex_color: str, default: str = "#FFFFFF") -> str:
    c = (hex_color or default).lstrip("#")
    if len(c) != 6:
        c = default.lstrip("#")
    r, g, b = c[0:2], c[2:4], c[4:6]
    return f"&H{b}{g}{r}&".upper()


def _ts(t: float) -> str:
    t = max(t, 0.0)
    h = int(t // 3600)
    m = int((t % 3600) // 60)
    s = t % 60
    return f"{h}:{m:02d}:{s:05.2f}"


def build_ass(words: Iterable[dict], style: dict, clip_start: float, clip_end: float) -> str:
    caps = style.get("captions", style)
    font = caps.get("font", "Montserrat")
    size = int(caps.get("size", 72))
    color = _ass_color(caps.get("color", "#FFFFFF"))
    active = _ass_color(caps.get("activeColor", "#FFD700"))
    outline = int(caps.get("outline", 3))
    position = int(caps.get("position", 350))
    max_words = max(1, int(caps.get("maxWords", 3)))

    words = [w for w in words if clip_start <= float(w["start"]) < clip_end]

    lines = [
        "[Script Info]",
        "ScriptType: v4.00+",
        "PlayResX: 1080",
        "PlayResY: 1920",
        "WrapStyle: 0",
        "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: Default,{font},{size},{color},{color},&H000000&,&H000000&,1,0,0,0,100,100,0,0,1,{outline},0,2,60,60,{position},1",
        "",
        "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]

    for i in range(0, len(words), max_words):
        page = words[i : i + max_words]
        start = float(page[0]["start"]) - clip_start
        end = float(page[-1]["end"]) - clip_start
        parts = []
        for w in page:
            dur_cs = max(1, int(round((float(w["end"]) - float(w["start"])) * 100)))
            text = str(w["word"]).strip()
            parts.append(f"{{\\k{dur_cs}}}{text}")
        lines.append(
            f"Dialogue: 0,{_ts(start)},{_ts(end)},Default,,0,0,0,,{{\\1c{active}}}{' '.join(parts)}"
        )

    return "\n".join(lines) + "\n"
