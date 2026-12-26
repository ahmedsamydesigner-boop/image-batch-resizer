/* Batch Image Resizer — everything runs locally with canvas. No uploads, no deps. */

const MAX_FILES = 50;

const I18N = {
  en: {
    title: 'Batch Image Resizer',
    tagline: 'Resize and compress up to 50 images. Nothing leaves your browser.',
    dropTitle: 'Drop images here',
    dropHint: 'or click to choose · JPG, PNG, WebP · up to 50 files',
    maxWidth: 'Max width',
    quality: 'Quality',
    format: 'Output format',
    fmtKeep: 'Keep original',
    fmtJpeg: 'JPEG (smallest)',
    fmtWebp: 'WebP',
    fmtHint: 'PNG stays lossless and can get bigger — pick JPEG for photos.',
    resize: 'Resize all',
    clear: 'Clear',
    images: 'images',
    before: 'before',
    after: 'after',
    saved: 'saved',
    download: 'Download ZIP',
    privacy: 'Everything runs in this tab. Your images are never uploaded, and there is no account, no server and no tracking.',
    foot: 'Built for marketers who need product photos ready in a minute.',
    working: 'Working on',
    done: 'Done',
    tooMany: 'Only the first 50 images were added.',
    decodeFailed: 'Could not read this file',
    bigger: 'bigger',
    lang: 'ع'
  },
  ar: {
    title: 'ضاغط ومصغّر الصور',
    tagline: 'صغّر واضغط حتى 50 صورة. لا شيء يخرج من متصفحك.',
    dropTitle: 'أفلت الصور هنا',
    dropHint: 'أو اضغط للاختيار · JPG وPNG وWebP · حتى 50 صورة',
    maxWidth: 'أقصى عرض',
    quality: 'الجودة',
    format: 'صيغة الإخراج',
    fmtKeep: 'كما هي',
    fmtJpeg: 'JPEG (أصغر حجم)',
    fmtWebp: 'WebP',
    fmtHint: 'صيغة PNG بدون فقدان وقد يزيد حجمها — اختر JPEG للصور الفوتوغرافية.',
    resize: 'ابدأ التصغير',
    clear: 'مسح',
    images: 'صورة',
    before: 'قبل',
    after: 'بعد',
    saved: 'توفير',
    download: 'تحميل ZIP',
    privacy: 'كل شيء يعمل داخل هذه الصفحة. صورك لا تُرفع إلى أي مكان، ولا حساب ولا سيرفر ولا تتبع.',
    foot: 'صُمم للمسوقين الذين يحتاجون صور منتجات جاهزة في دقيقة.',
    working: 'جارٍ العمل على',
    done: 'تم',
    tooMany: 'تمت إضافة أول 50 صورة فقط.',
    decodeFailed: 'تعذر قراءة هذا الملف',
    bigger: 'أكبر',
    lang: 'EN'
  }
};

const el = {
  drop: document.getElementById('drop'),
  input: document.getElementById('fileInput'),
  maxWidth: document.getElementById('maxWidth'),
  quality: document.getElementById('quality'),
  qualityOut: document.getElementById('qualityOut'),
  format: document.getElementById('format'),
  run: document.getElementById('runBtn'),
  clear: document.getElementById('clearBtn'),
  progressWrap: document.getElementById('progressWrap'),
  bar: document.getElementById('bar'),
  progressText: document.getElementById('progressText'),
  summary: document.getElementById('summary'),
  statCount: document.getElementById('statCount'),
  statBefore: document.getElementById('statBefore'),
  statAfter: document.getElementById('statAfter'),
  statSaved: document.getElementById('statSaved'),
  zipBtn: document.getElementById('zipBtn'),
  list: document.getElementById('list'),
  langBtn: document.getElementById('langBtn')
};

let lang = localStorage.getItem('ibr.lang') === 'ar' ? 'ar' : 'en';
let items = [];
let seq = 0;

const t = () => I18N[lang];

function fmtBytes(bytes) {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

function applyLang() {
  const dict = t();
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.body.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = dict.title + ' — ' + dict.tagline;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.getAttribute('data-i18n');
    if (dict[key]) node.textContent = dict[key];
  });
  el.langBtn.textContent = dict.lang;
  render();
}

function addFiles(fileList) {
  const files = Array.from(fileList || []).filter((file) => file.type.startsWith('image/'));
  const room = MAX_FILES - items.length;
  const accepted = files.slice(0, Math.max(0, room));
  accepted.forEach((file) => {
    items.push({
      id: ++seq,
      file,
      name: file.name,
      status: 'queued',
      before: file.size,
      after: 0,
      w: 0, h: 0, ow: 0, oh: 0,
      blob: null,
      outName: '',
      error: '',
      url: ''
    });
  });
  if (files.length > accepted.length) {
    el.progressWrap.hidden = false;
    el.progressText.textContent = t().tooMany;
  }
  syncButtons();
  render();
}

function syncButtons() {
  const hasQueued = items.some((item) => item.status === 'queued');
  el.run.disabled = !hasQueued;
  el.clear.disabled = items.length === 0;
  const done = items.filter((item) => item.status === 'done');
  el.zipBtn.disabled = done.length === 0;
  el.zipBtn.hidden = done.length === 0;
}

function render() {
  el.list.innerHTML = '';
  items.forEach((item) => {
    const li = document.createElement('li');

    const thumb = document.createElement('img');
    thumb.alt = '';
    thumb.src = item.url || URL.createObjectURL(item.file);
    if (!item.url) item.url = thumb.src;

    const info = document.createElement('div');
    const name = document.createElement('div');
    name.className = 'name';
    name.textContent = item.name;
    name.title = item.name;
    const meta = document.createElement('div');
    meta.className = 'meta';
    if (item.status === 'done') {
      meta.textContent = item.w + '×' + item.h + ' → ' + item.ow + '×' + item.oh + ' px';
    } else if (item.status === 'error') {
      meta.textContent = item.error || t().decodeFailed;
    } else {
      meta.textContent = '—';
    }
    info.append(name, meta);

    const sizes = document.createElement('div');
    sizes.className = 'sizes';
    if (item.status === 'done') {
      const arrow = document.createElement('span');
      arrow.className = 'arrow';
      arrow.textContent = '→';
      sizes.append(document.createTextNode(fmtBytes(item.before)), arrow, document.createTextNode(fmtBytes(item.after)));
    } else {
      sizes.textContent = fmtBytes(item.before);
    }

    const save = document.createElement('div');
    save.className = 'save';
    if (item.status === 'done') {
      const pct = item.before > 0 ? Math.round((1 - item.after / item.before) * 100) : 0;
      save.textContent = pct >= 0 ? '−' + pct + '%' : '+' + Math.abs(pct) + '%';
      if (pct < 0) save.classList.add('bad');
    } else if (item.status === 'working') {
      save.classList.add('pending');
      save.textContent = '…';
    } else if (item.status === 'error') {
      save.classList.add('bad');
      save.textContent = '!';
    }

    li.append(thumb, info, sizes, save);
    el.list.appendChild(li);
  });

  const done = items.filter((item) => item.status === 'done');
  if (done.length) {
    const before = done.reduce((sum, item) => sum + item.before, 0);
    const after = done.reduce((sum, item) => sum + item.after, 0);
    el.summary.hidden = false;
    el.statCount.textContent = String(done.length);
    el.statBefore.textContent = fmtBytes(before);
    el.statAfter.textContent = fmtBytes(after);
    const pct = before > 0 ? Math.round((1 - after / before) * 100) : 0;
    el.statSaved.textContent = pct + '%';
  } else {
    el.summary.hidden = true;
  }
  syncButtons();
}

async function decode(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      return await createImageBitmap(file, { imageOrientation: 'from-image' });
    } catch (_) { /* fall through to <img> */ }
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('decode'));
    img.src = URL.createObjectURL(file);
  });
}

function canvasToBlob(canvas, type, quality) {
  if (typeof canvas.convertToBlob === 'function') {
    return canvas.convertToBlob({ type, quality });
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('encode'))), type, quality);
  });
}

function extensionFor(type) {
  if (type === 'image/png') return 'png';
  if (type === 'image/webp') return 'webp';
  return 'jpg';
}

function outputName(originalName, type) {
  const base = originalName.replace(/\.[^.]+$/, '') || 'image';
  return base + '.' + extensionFor(type);
}

async function processItem(item, options) {
  const bitmap = await decode(item.file);
  const width = bitmap.width || bitmap.naturalWidth;
  const height = bitmap.height || bitmap.naturalHeight;
  const scale = Math.min(1, options.maxWidth / width);
  const outW = Math.max(1, Math.round(width * scale));
  const outH = Math.max(1, Math.round(height * scale));

  let type = options.format === 'keep' ? (item.file.type || 'image/jpeg') : options.format;
  if (type === 'image/jpg') type = 'image/jpeg';
  if (!/^image\/(jpeg|png|webp)$/.test(type)) type = 'image/jpeg';
  const quality = type === 'image/png' ? undefined : options.quality;

  const canvas = typeof OffscreenCanvas !== 'undefined'
    ? new OffscreenCanvas(outW, outH)
    : Object.assign(document.createElement('canvas'), { width: outW, height: outH });

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  if (type === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, outW, outH);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, outW, outH);
  if (typeof bitmap.close === 'function') bitmap.close();

  const blob = await canvasToBlob(canvas, type, quality);
  if (!blob) throw new Error('encode');

  item.w = width;
  item.h = height;
  item.ow = outW;
  item.oh = outH;
  item.blob = blob;
  item.after = blob.size;
  item.outName = outputName(item.name, type);
  item.status = 'done';
}

async function run() {
  const options = {
    maxWidth: Number(el.maxWidth.value) || 1200,
    quality: Number(el.quality.value) / 100,
    format: el.format.value === 'keep' ? 'keep' : (el.format.value === 'webp' ? 'image/webp' : 'image/jpeg')
  };
  const queue = items.filter((item) => item.status === 'queued');
  if (!queue.length) return;

  el.run.disabled = true;
  el.progressWrap.hidden = false;
  let doneCount = 0;
  const total = queue.length;

  for (const item of queue) {
    item.status = 'working';
    el.progressText.textContent = t().working + ' ' + item.name + ' · ' + (doneCount + 1) + '/' + total;
    el.bar.style.width = Math.round((doneCount / total) * 100) + '%';
    render();
    try {
      await processItem(item, options);
    } catch (error) {
      item.status = 'error';
      item.error = t().decodeFailed;
    }
    doneCount += 1;
    el.bar.style.width = Math.round((doneCount / total) * 100) + '%';
    render();
  }

  el.progressText.textContent = t().done + ' · ' + total + ' / ' + total;
  syncButtons();
}

async function downloadZip() {
  const done = items.filter((item) => item.status === 'done' && item.blob);
  if (!done.length) return;
  el.zipBtn.disabled = true;
  el.zipBtn.textContent = '…';
  const entries = [];
  const used = new Set();
  for (const item of done) {
    let name = item.outName;
    let n = 1;
    while (used.has(name)) {
      name = item.outName.replace(/(\.[^.]+)$/, '-' + (++n) + '$1');
    }
    used.add(name);
    entries.push({ name, data: new Uint8Array(await item.blob.arrayBuffer()) });
  }
  const zip = window.makeZip(entries);
  const url = URL.createObjectURL(zip);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'resized-images-' + new Date().toISOString().slice(0, 10) + '.zip';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  el.zipBtn.disabled = false;
  el.zipBtn.textContent = t().download;
}

function clearAll() {
  items.forEach((item) => { if (item.url) URL.revokeObjectURL(item.url); });
  items = [];
  el.progressWrap.hidden = true;
  el.bar.style.width = '0%';
  el.progressText.textContent = '';
  render();
}

el.drop.addEventListener('click', () => el.input.click());
el.drop.addEventListener('keydown', (event) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    el.input.click();
  }
});
el.input.addEventListener('change', () => {
  addFiles(el.input.files);
  el.input.value = '';
});
['dragenter', 'dragover'].forEach((name) => {
  el.drop.addEventListener(name, (event) => {
    event.preventDefault();
    el.drop.classList.add('over');
  });
});
['dragleave', 'drop'].forEach((name) => {
  el.drop.addEventListener(name, (event) => {
    event.preventDefault();
    el.drop.classList.remove('over');
  });
});
el.drop.addEventListener('drop', (event) => {
  if (event.dataTransfer && event.dataTransfer.files) addFiles(event.dataTransfer.files);
});
el.quality.addEventListener('input', () => { el.qualityOut.textContent = el.quality.value + '%'; });
el.run.addEventListener('click', run);
el.clear.addEventListener('click', clearAll);
el.zipBtn.addEventListener('click', downloadZip);
el.langBtn.addEventListener('click', () => {
  lang = lang === 'en' ? 'ar' : 'en';
  localStorage.setItem('ibr.lang', lang);
  applyLang();
});

applyLang();
el.qualityOut.textContent = el.quality.value + '%';
