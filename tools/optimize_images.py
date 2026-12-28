#!/usr/bin/env python3
"""Make web-sized WebP copies of the page images in img/web/. Run before build_site.js."""
import glob, os, re
from PIL import Image, ImageOps

os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
src = ''.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob('design-draft/*.dc.html')))
os.makedirs('img/web', exist_ok=True)
portrait = re.search(r'<img[^>]*src="/_blob/([0-9a-f]{32})"[^>]*alt="Andy Shears"', src)
ids = sorted(set(re.findall(r'/_blob/([0-9a-f]{32})', src)))
for i in ids:
    out = f'img/web/{i}.webp'
    im = ImageOps.exif_transpose(Image.open(f'img/{i}.jpg')).convert('RGB')
    cap = 450 if portrait and i == portrait.group(1) else 1400
    im.thumbnail((cap, cap), Image.LANCZOS)
    im.save(out, 'WEBP', quality=82, method=6)
for f in os.listdir('img/web'):
    if f.split('.')[0] not in ids:
        os.remove(f'img/web/{f}')
print(len(ids), 'images')
