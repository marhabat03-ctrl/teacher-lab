#!/usr/bin/env python3
"""Бүкіл симуляторды БІР HTML файлға жинайды: qorqyt-ata-simulator.html

Бұл файлды кез келген компьютерге көшіріп, екі рет басып ашуға болады —
CSS, JavaScript, Three.js және суреттер файлдың ішінде.

    python3 tools/embed_images.py     # алдымен суреттерді жаңарту (қажет болса)
    python3 tools/build_single.py
"""
import os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "qorqyt-ata-simulator.html")

def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as fh:
        return fh.read()

def script(code):
    return "<script>\n" + code.replace("</script", "<\\/script") + "\n</script>"

html = read("index.html")
html = html.replace('<link rel="stylesheet" href="css/style.css">', "<style>\n" + read("css/style.css") + "\n</style>")

srcs = re.findall(r'<script src="([^"]+)"></script>', html)
for i, src in enumerate(srcs):
    code = read(src)
    if i == 0:  # Three.js-тен кейін суреттерді қосу
        code_block = script(code) + "\n  " + script(read("js/images-embedded.js"))
    else:
        code_block = script(code)
    html = html.replace(f'<script src="{src}"></script>', code_block, 1)

with open(OUT, "w", encoding="utf-8") as fh:
    fh.write(html)
print(f"{os.path.relpath(OUT, ROOT)} — {os.path.getsize(OUT) // 1024} KB")
