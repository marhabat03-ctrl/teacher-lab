#!/usr/bin/env python3
"""images/*.jpg суреттерін js/images-embedded.js файлына base64 түрінде ендіреді.

Бұл файл index.html-ді серверсіз (file://) ашқанда қолданылады: браузер жергілікті
суретті WebGL-ге бермейді, ал data: URL-ге бұл шектеу қолданылмайды.

Суретті ауыстырғаннан кейін қайта іске қосыңыз:
    python3 tools/embed_images.py
Pillow болса, суреттер 1600 px-ке дейін кішірейтіледі (файл көлемі азаяды).
"""
import base64, io, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "images")
OUT = os.path.join(ROOT, "js", "images-embedded.js")
MAX = 1600

def encode(path, max_side=MAX, quality=80):
    try:
        from PIL import Image
        im = Image.open(path).convert("RGB")
        im.thumbnail((max_side, max_side))
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=quality, optimize=True)
        data = buf.getvalue()
    except ImportError:
        data = open(path, "rb").read()
    return "data:image/jpeg;base64," + base64.b64encode(data).decode()

def main():
    files = sorted(f for f in os.listdir(IMG) if f.lower().endswith((".jpg", ".jpeg", ".png")))
    if not files:
        sys.exit("images/ папкасында сурет жоқ")
    entries = {os.path.splitext(f)[0]: encode(os.path.join(IMG, f)) for f in files}
    # Нақты «қазіргі кез» (ДО) фотолары: images/before/*.jpg → "before/<атауы>"
    bdir = os.path.join(IMG, "before")
    if os.path.isdir(bdir):
        for f in sorted(os.listdir(bdir)):
            if f.lower().endswith((".jpg", ".jpeg", ".png")):
                entries["before/" + os.path.splitext(f)[0]] = encode(os.path.join(bdir, f), 1200, 76)
    with open(OUT, "w", encoding="utf-8") as fh:
        fh.write("/* Автоматты түрде жасалған: python3 tools/embed_images.py — қолмен өзгертпеңіз */\n")
        fh.write("window.KA = window.KA || {};\nKA.embedded = ")
        json.dump(entries, fh, indent=0)
        fh.write(";\n")
    print(f"{len(entries)} сурет → {os.path.relpath(OUT, ROOT)} ({os.path.getsize(OUT) // 1024} KB)")

if __name__ == "__main__":
    main()
