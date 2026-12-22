// (21 déc., publier-serie) Le travail de pixels HORS de la page : 100 photos sans geler l'écran.
import { ameliorer, poserSurFond } from './pixels.js';
self.onmessage = (e) => {
  const d = e.data || {};
  try {
    if (d.op === 'ameliorer') { const r = ameliorer(new Uint8ClampedArray(d.data), d.w, d.h); self.postMessage({ id: d.id, data: r.data.buffer, lumiere: r.lumiere }, [r.data.buffer]); return; }
    if (d.op === 'fond') { const out = poserSurFond(new Uint8ClampedArray(d.src), new Float32Array(d.a), d.w, d.h, d.o || {}); self.postMessage({ id: d.id, data: out.buffer }, [out.buffer]); return; }
    self.postMessage({ id: d.id, erreur: 'op' });
  } catch (err) { self.postMessage({ id: d.id, erreur: String((err && err.message) || err) }); }
};
