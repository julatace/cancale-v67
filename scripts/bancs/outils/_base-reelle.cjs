// (26 déc., Julien : « prends bien mes données que j'ai dans mon compte ») LA BASE RÉELLE, POUR LES CAPTURES QU'ON LUI MONTRE.
// `REEL=/chemin/base.json` (copie datée, HORS du dépôt : il est public). Sans REEL ⇒ null, l'outil garde sa base inventée.
// L'horloge des lectures est décalée d'un seul écart, le même pour tout : la capture la plus récente devient « il y a 1 min » (sinon,
// la copie vieillit et l'écran dit « à confirmer »). Rien d'autre ne bouge ; aucune écriture ne sort du navigateur du banc.
'use strict';
require('../_porte-banc.cjs');
const fs = require('fs');
let copie = null;
function baseReelle() {
  const f = process.env.REEL; if (!f) return null;
  if (!copie) copie = fs.readFileSync(f, 'utf8');
  const j = JSON.parse(copie);
  const lu = (r) => Date.parse((r.data && r.data.capturedAt) || '') || Number(r.data && r.data.capturedAt) || 0;
  const der = Math.max(0, ...j.rows.filter((r) => /_(listings|orders_sold)$/.test(r.id)).map(lu).filter((t) => t < Date.now() + 864e5));
  const ecart = der ? Date.now() - 60000 - der : 0;
  if (ecart > 0) for (const r of j.rows) if (/^harvest_/.test(r.id) && r.data && r.data.capturedAt) { const t = lu(r); if (t) r.data.capturedAt = typeof r.data.capturedAt === 'number' ? t + ecart : new Date(t + ecart).toISOString(); }
  const vus = {}; for (const a of j.accounts) vus[a.vinted_user_id] = Date.now() - 120000;
  j.rows.push({ id: 'ext_appareil_0123456789abcdef', data: { appareil: { paquet: 'chromium', nav: 'chrome', systeme: 'mac' }, ver: '5.805.0', code: '5.805.0', atMs: Date.now() - 60000, flux: {}, vus: { vinted: vus } } });
  return { rows: j.rows, accounts: j.accounts, main: [{ id: 'main', data: j.main }] };
}
// Le tri par `id` d'abord, d'un seul coup : 9 000 lignes passées une à une dans la règle de LIKE bloquaient le premier écran.
function lignesUtiles(lignes, url) {
  if (!process.env.REEL) return lignes;
  let p; try { p = new URL(url).searchParams.getAll('id'); } catch (_) { return lignes; }
  let r = lignes;
  for (const v of p) {
    if (v.startsWith('eq.')) r = r.filter((l) => l.id === v.slice(3));
    else if (v.startsWith('like.')) { const re = require('../../_like.cjs').likeRegex(v.slice(5)); r = r.filter((l) => re.test(l.id)); }
    else if (v.startsWith('in.')) { const s = new Set(v.slice(4, -1).split(',').map((x) => x.replace(/^"|"$/g, ''))); r = r.filter((l) => s.has(l.id)); }
  }
  return r;
}
module.exports = { baseReelle, lignesUtiles };
