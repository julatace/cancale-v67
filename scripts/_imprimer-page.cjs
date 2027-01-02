// LE CHEMIN DE « IMPRIMER » DE L'EXTENSION, joué sur le VRAI fond (`_fond-vm.cjs`) : ce que le panneau envoie (`imprimerOuvrir`),
// puis ce que la page `imprimer.html` demande, dans son ordre (imprimer.js) : la liste, chaque PDF, les règles du tampon du lot.
// Rend la forme que la page assemble : { ok, pdfs, manque, passu, contexteTampon, … } ou le refus. `f` : { ctx, envoyer }.
'use strict';
module.exports = async function imprimerParPage(f, demande, onglet) {
  const c = f.ctx.chrome, ouverts = []; c.runtime.id = c.runtime.id || 'vrm';
  const avant = c.tabs.create; c.tabs.create = async (o) => { ouverts.push(o.url); return { id: 99 }; };
  let o; try { o = await f.envoyer({ from: 'vrm-badge', action: 'imprimerOuvrir', txs: demande.txs, retour: demande.retour, titres: demande.titres }, onglet); } finally { c.tabs.create = avant; }
  if (!o || !o.ok) return o;
  const url = ouverts[0] || '', id = (url.split('?t=')[1] || ''), page = { id: c.runtime.id, url, tab: { id: 99, url } };
  const d = (quoi, m = {}) => f.envoyer({ from: 'vrm-imprimer', id, quoi, ...m }, page);
  const l = await d('liste'); if (!l || !l.ok) return l;
  const nv = demande.numerosVerifies === true ? { numerosVerifies: true } : {};
  if (l.retour) return d('retour', nv);
  const pdfs = [], manque = [], passu = [];
  for (const tx of l.txs) { const r = await d('pdf', { txs: [tx] }); if (!r || !r.ok) return r; pdfs.push(...r.pdfs); manque.push(...r.manque); passu.push(...r.passu); }
  if (!pdfs.length) return { ok: true, pdfs, manque, passu };
  const g = await d('regles', { txs: pdfs.map((p) => p.tx), ...nv }); if (!g || !g.ok) return g;
  const par = Object.fromEntries(g.pdfs.map((p) => [p.tx, p]));
  return { ...g, pdfs: pdfs.map((p) => ({ ...p, ...par[p.tx] })), manque, passu };
};
