import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import pytest
from fastapi.testclient import TestClient

import app as service
from captions import build_ass
from crop import crop_window


def test_health(client):
    body = client.get("/health").json()
    assert body["ok"] is True
    assert body["ffmpeg"]


def test_center_crop_when_no_faces():
    x, y, cw, ch = crop_window([], 1920, 1080)
    assert cw == min(1920, int(1080 * 9 / 16))
    assert x == (1920 - cw) // 2


def test_face_kept_in_upper_third():
    # 16:9 source keeps full height; the face must map into the upper third of the 9:16 output.
    x, y, cw, ch = crop_window([(800, 100, 200, 200)], 1920, 1080)
    face_cy = 100 + 200 / 2
    mapped_out_y = (face_cy - y) / ch * 1920
    assert mapped_out_y < 0.45 * 1920


def test_ass_karaoke_line():
    words = [
        {"word": "hello", "start": 10.0, "end": 10.4},
        {"word": "world", "start": 10.4, "end": 10.9},
    ]
    style = {"captions": {"size": 72, "font": "Montserrat", "maxWords": 3}}
    ass = build_ass(words, style, 0, 30)
    assert "{\\k40}hello {\\k50}world" in ass
    assert "Style: Default,Montserrat,72" in ass


@pytest.fixture
def client():
    return TestClient(service.app)


@pytest.fixture(autouse=True)
def tmp_root(tmp_path, monkeypatch):
    monkeypatch.setattr(service, "OUT", tmp_path / "out")
    monkeypatch.setattr(service, "MEDIA", tmp_path / "media")
    (tmp_path / "out").mkdir()
    (tmp_path / "media").mkdir()
