import os

import cv2
import numpy as np

_CASCADE_FILE = "haarcascade_frontalface_default.xml"
_cascade = None


def _cascade_paths():
    here = os.path.dirname(os.path.abspath(__file__))
    paths = [os.path.join(here, _CASCADE_FILE)]
    try:
        paths.append(os.path.join(cv2.data.haarcascades, _CASCADE_FILE))
    except AttributeError:
        pass
    paths.append("/usr/share/opencv4/haarcascades/" + _CASCADE_FILE)
    paths.append("/usr/share/opencv/haarcascades/" + _CASCADE_FILE)
    return paths


def _get_cascade():
    global _cascade
    if _cascade is None:
        for p in _cascade_paths():
            if os.path.exists(p):
                _cascade = cv2.CascadeClassifier(p)
                break
        if _cascade is None or _cascade.empty():
            _cascade = None
    return _cascade


def face_box(frame: np.ndarray):
    """Return the largest face box (x, y, w, h) in a frame, or None."""
    if frame is None or frame.size == 0:
        return None
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    cascade = _get_cascade()
    if cascade is None:
        return None
    faces = cascade.detectMultiScale(gray, 1.1, 4)
    if len(faces) == 0:
        return None
    return tuple(int(v) for v in max(faces, key=lambda f: f[2] * f[3]))


def crop_window(boxes, w: int, h: int, headroom: float = 0.1):
    """Return one 9:16 crop (x, y, cw, ch) keeping faces in the upper third."""
    crop_w = min(w, int(h * 9 / 16))
    crop_h = min(h, int(crop_w * 16 / 9))
    cx, cy = w / 2, h / 2

    centres = [(b[0] + b[2] / 2, b[1] + b[3] / 2) for b in boxes if b]
    if centres:
        cx = float(np.median([c[0] for c in centres]))
        face_cy = float(np.median([c[1] for c in centres]))
        cy = face_cy + (0.5 - 0.38) * crop_h

    x = int(round(min(max(cx - crop_w / 2, 0), w - crop_w)))
    y = int(round(min(max(cy - crop_h / 2, 0), h - crop_h)))
    return (x, y, crop_w, crop_h)


def sample_boxes(video_path: str, clip_start: float, clip_end: float, step: float = 0.5):
    """Sample frames across a clip and return face boxes (empty if none found)."""
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        return [], 1920, 1080
    w = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    h = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    boxes = []
    t = clip_start
    while t <= clip_end:
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
        ok, frame = cap.read()
        if not ok:
            break
        box = face_box(frame)
        if box:
            boxes.append(box)
        t += step
    cap.release()
    return boxes, w, h
