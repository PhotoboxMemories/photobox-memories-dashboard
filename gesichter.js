// Gesichtssuche für die Vorschau mit eigenem Testfoto (Zeichenroboter): Wie an der Fotobox kommt vom Foto nur der Kopf. Lädt etwa 12 MB (MediaPipe,
// dieselben Dateien wie in der Fotobox) und wird darum erst geholt, wenn jemand ein eigenes Foto auswählt. Kein CDN, das Foto verlässt den Browser dafür nicht.
let det = null, lade = null;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
function start() {
  if (det) return Promise.resolve(det);
  lade ||= (async () => {
    const base = new URL('./vendor/mediapipe/', import.meta.url).href, { FilesetResolver, FaceDetector } = await import(base + 'vision_bundle.mjs'), files = await FilesetResolver.forVisionTasks(base.replace(/\/$/, ''));
    const make = delegate => FaceDetector.createFromOptions(files, { baseOptions: { modelAssetPath: base + 'blaze_face_short_range.tflite', delegate }, runningMode: 'IMAGE', minDetectionConfidence: .5 });
    // Ein Probelauf zeigt, ob die Grafikkarte wirklich mitmacht: Ohne WebGL klappt das Anlegen, erst die Suche bricht ab
    const probe = async d => { const m = await make(d); m.detect(canvas(64, 64)); return m; };
    return det = await probe('GPU').catch(() => probe('CPU'));
  })().catch(e => { lade = null; throw e; });
  return lade;
}
// Alle Gesichter {x, y, w, h, score} in Pixeln, ohne Doppelte und ohne Leute weit hinten – gleiche Suche wie faceList in der Fotobox (effects.js)
export async function faces(src, minScore = .6) {
  await start(); const W = src.width, H = src.height, found = [];
  const scan = (sx, sy, sw, sh) => {
    const k = Math.min(1, 640 / Math.max(sw, sh)), c = canvas(sw * k, sh * k); c.getContext('2d').drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
    for (const d of det.detect(c).detections || []) {
      const b = d.boundingBox, score = d.categories?.[0]?.score ?? 1; if (!b || b.width <= 0 || b.height <= 0 || score < minScore) continue;
      const f = { x: sx + b.originX / k, y: sy + b.originY / k, w: b.width / k, h: b.height / k, score };
      const dup = found.find(g => { const ix = Math.max(0, Math.min(f.x + f.w, g.x + g.w) - Math.max(f.x, g.x)), iy = Math.max(0, Math.min(f.y + f.h, g.y + g.h) - Math.max(f.y, g.y)); return ix * iy > .3 * Math.min(f.w * f.h, g.w * g.h); });
      if (!dup) found.push(f); else { const q = Math.max(f.score, dup.score); if (f.w > dup.w) Object.assign(dup, f); dup.score = q; }
    }
  };
  scan(0, 0, W, H);
  const t = Math.min(W, H) * .55, step = t * .7, at = L => { const p = []; for (let v = 0; v < L - t; v += step) p.push(v); p.push(Math.max(0, L - t)); return p; };
  for (const y of at(H)) for (const x of at(W)) scan(x, y, t, t);
  const big = Math.max(0, ...found.map(f => f.w)); return found.filter(f => f.w >= big * .4).sort((a, b) => b.w - a.w).slice(0, 12);
}
