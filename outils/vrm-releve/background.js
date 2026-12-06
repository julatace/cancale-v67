// VRM Relevé — le fond. Il CUMULE les formes que les relais lui remettent ; il n'envoie RIEN nulle part (aucun fetch,
// aucun onglet, aucun clic). Le site est celui de l'ONGLET qui envoie, jamais dicté par le message ; chaque entrée est
// REBÂTIE (la règle rejouée : chemin, noms, `mesFormeSure`) — un champ inconnu, une valeur, tombent.
// Rangé dans `chrome.storage.local` (`vrmReleve`), par site : `chemins` (méthode + hôte + chemin) et `pages`. Bornes :
// 400 chemins et 200 pages par site, 120 entrées de forme chacun ; au-delà, refusé et compté.
importScripts('regle.js');
/* global mesChemin, mesCle, mesFormeSure, MES_FORME_MAX */
const CLE = 'vrmReleve';
const SITES = { vinted: /(?:^|\.)vinted\.fr$/i, leboncoin: /(?:^|\.)leboncoin\.fr$/i, vestiaire: /(?:^|\.)vestiairecollective\.com$/i };
const CHEMINS_MAX = 400, PAGES_MAX = 200;
const siteDe = (url) => { let h = ''; try { h = new URL(String(url || '')).hostname; } catch (_) { return null; } for (const [s, re] of Object.entries(SITES)) if (re.test(h)) return s; return null; };
const ent = (v, max) => (Number.isSafeInteger(Number(v)) && Number(v) >= 0 && Number(v) <= max ? Number(v) : 0);
const noms = (l, n = 20) => (Array.isArray(l) ? l : []).slice(0, n).map(mesCle).filter((k, i, a) => a.indexOf(k) === i);
const listesSures = (o) => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o).slice(0, 60)) { const c = mesFormeSure([k + ':liste'])[0]; if (c) r[c.slice(0, -6)] = ent(o[k], 1e6); } return r; };
let chaine = Promise.resolve();
const sur = (fn) => { const p = chaine.then(fn, fn); chaine = p.then(() => {}, () => {}); return p; };
const lire = async () => { try { return (await chrome.storage.local.get(CLE))[CLE] || {}; } catch (_) { return {}; } };
const vide = () => ({ chemins: {}, pages: {}, refusees: 0 });
function ajouterReponses(R, site, ev) {
  const S = R[site] || (R[site] = vide());
  const t = new Date().toISOString();
  for (const e of (Array.isArray(ev) ? ev : []).slice(0, 100)) {
    if (!e || typeof e !== 'object') continue;
    const m = String(e.methode || '').toUpperCase(); if (!/^(?:GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)$/.test(m)) continue;
    const h = String(e.hote || '').toLowerCase(); if (!/^[a-z0-9.-]{1,80}$/.test(h)) continue;
    const p = mesChemin(String(e.chemin || '')); if (!p) continue;
    const k = m + ' ' + h + ' ' + p;
    let c = S.chemins[k];
    if (!c) { if (Object.keys(S.chemins).length >= CHEMINS_MAX) { S.refusees++; continue; } c = S.chemins[k] = { methode: m, hote: h, chemin: p, via: [], params: [], statuts: {}, types: [], forme: [], listes: {}, vues: 0, tailleMax: 0, premier: t, dernier: t }; }
    c.vues += Math.max(1, ent(e.vues, 1e6)); c.dernier = t; c.tailleMax = Math.max(c.tailleMax, ent(e.tailleMax, 1e10));
    for (const v of (Array.isArray(e.via) ? e.via : [])) if ((v === 'fetch' || v === 'xhr') && !c.via.includes(v)) c.via.push(v);
    for (const q of noms(e.params)) if (!c.params.includes(q) && c.params.length < 20) c.params.push(q);
    if (e.statuts && typeof e.statuts === 'object') for (const s of Object.keys(e.statuts).slice(0, 10)) if (/^\d{1,3}$/.test(s)) c.statuts[s] = (c.statuts[s] || 0) + ent(e.statuts[s], 1e6);
    for (const ty of (Array.isArray(e.types) ? e.types : []).slice(0, 4)) if (/^[a-z]+\/[a-z0-9.+-]{1,50}$/.test(String(ty)) && !c.types.includes(ty) && c.types.length < 4) c.types.push(ty);
    for (const f of mesFormeSure(e.forme)) if (!c.forme.includes(f) && c.forme.length < MES_FORME_MAX) c.forme.push(f);
    const L = listesSures(e.listes); for (const x of Object.keys(L)) c.listes[x] = Math.max(Number(c.listes[x]) || 0, L[x]);
  }
}
function ajouterPage(R, site, m) {
  const S = R[site] || (R[site] = vide());
  const t = new Date().toISOString();
  const p = mesChemin(String(m.chemin || '')); if (!p) return;
  let g = S.pages[p];
  if (!g) { if (Object.keys(S.pages).length >= PAGES_MAX) { S.refusees++; return; } g = S.pages[p] = { chemin: p, params: [], elements: {}, vues: 0, premier: t, dernier: t }; }
  g.vues++; g.dernier = t;
  for (const q of noms(m.params)) if (!g.params.includes(q) && g.params.length < 20) g.params.push(q);
  for (const x of (Array.isArray(m.elements) ? m.elements : []).slice(0, 40)) {
    if (!x || typeof x !== 'object') continue;
    const quoi = String(x.quoi || '');
    if (!/^(?:script(?:#[A-Za-z0-9_{}-]{1,40})?(?:\[data-[a-z0-9-]{1,40}(?:=[A-Za-z0-9_{}-]{1,40})?\])*|self\.__next_f)$/.test(quoi)) continue;
    const el = g.elements[quoi] || (g.elements[quoi] = { type: '', taille: 0, forme: [], listes: {} });
    el.type = ['json', 'ld+json', 'script-etat', 'next-flight'].includes(x.type) ? x.type : 'autre';
    el.taille = Math.max(el.taille, ent(x.taille, 1e10));
    if (x.morceaux) el.morceaux = ent(x.morceaux, 1e5);
    if (x.illisible === true) el.illisible = true;
    for (const f of mesFormeSure(x.forme)) if (!el.forme.includes(f) && el.forme.length < MES_FORME_MAX) el.forme.push(f);
    const L = listesSures(x.listes); for (const k of Object.keys(L)) el.listes[k] = Math.max(Number(el.listes[k]) || 0, L[k]);
  }
}
chrome.runtime.onMessage.addListener((m, sender, repondre) => {
  if (!m || m.releve !== true) return;
  if (!sender || !sender.tab || sender.frameId > 0 || (sender.id && sender.id !== chrome.runtime.id)) return;
  const site = siteDe(sender.tab.url || sender.url || '');
  if (!site) return;
  sur(async () => {
    const R = await lire();
    if (m.sorte === 'reponses') ajouterReponses(R, site, m.ev);
    else if (m.sorte === 'page') ajouterPage(R, site, m);
    else return;
    await chrome.storage.local.set({ [CLE]: R });
  }).then(() => repondre({ ok: true }), () => repondre({ ok: false }));
  return true;
});
