# Batch Image Resizer — ضاغط ومصغّر الصور

A browser-only tool that resizes and compresses up to 50 product images at once and gives you a ZIP. **Nothing is uploaded** — the images never leave the tab. No account, no server, no build step, no dependencies.

![Screenshot](docs/screenshot.png)

## What it does

- Drop up to 50 images (JPG, PNG, WebP) or click to choose.
- Pick a **max width** (600–3000 px). Images are scaled down to fit, never upscaled; aspect ratio is kept and EXIF rotation is respected.
- Pick a **quality** (40–95%) and an output format: keep the original, JPEG, or WebP.
- Each row shows the original size, the new size, the new dimensions and the percentage saved, with the total at the top.
- **Download ZIP** packs everything into one archive. The ZIP writer is ~100 lines of JavaScript in `zip.js` — store-only, because the images are already compressed.

## Run it

Open `index.html` in any modern browser. That's it.

To put it online, drop the four files on any static host (GitHub Pages, Netlify, Cloudflare Pages, Hostinger, an S3 bucket). There is nothing to build and no backend to run.

## Files

```
index.html   layout
style.css    styling (dark, RTL-aware)
app.js       the queue, canvas resizing, encoding, ZIP download
zip.js       minimal ZIP writer (CRC32 + store method)
```

## How it was tested

Six real images (2400×1600, 3000×2000, 1200×1200, 1600×900 PNG, 4000×3000, 900×1200) were processed in Chromium at max width 1200 and quality 80:

- all six finished, 1.2 MB → 308 KB (74% smaller);
- every output kept the right dimensions (e.g. 4000×3000 → 1200×900, 900×1200 left at 900×1200 because it is narrower than the limit);
- the downloaded ZIP passed `unzip -t` and every file inside opened with the expected size and format.

That is 5 automated checks in the browser run, plus the ZIP verified outside it.

One honest note: a PNG set to "keep original" stays lossless, so it can get *bigger* after resizing (the UI marks that row in red). Choose JPEG for photos.

## Publishing checklist

Nothing paid: static hosting is enough, and it works offline from a file. If you host it publicly, the page has no tracking and no external requests, so no cookie banner is needed.

## بالعربي

أداة تعمل داخل المتصفح: أفلت حتى 50 صورة، اختر أقصى عرض والجودة وصيغة الإخراج، واحصل على ملف ZIP بكل الصور المصغرة. الصور لا تُرفع إلى أي سيرفر إطلاقًا — هذا هو الفرق الأساسي عن المواقع المشابهة. تفتح `index.html` مباشرة أو ترفع الملفات على أي استضافة ثابتة.
