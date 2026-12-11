// ════════════════════════════════════════════════════════════════════════════
//  BANC « v3 : LE MÊME CONTENU » (8 déc.) — Julien : changer SEULEMENT le dessin, jamais le contenu. Sur Messages, Paramètres,
//  Mes comptes, Argent et Achats (codes de retrait), les boutons (leur nom accessible, leur nombre) et les titres de section
//  (dans leur ordre) doivent être CEUX de `main` d'avant la v3 des derniers écrans.
//
//    npm run build && node scripts/bancs/v3-meme-contenu.cjs              compare au relevé de référence (v3-meme-contenu.ref.json)
//    BANC_DIST=<dist> RELEVER=1 BANC_REF=<fichier.json> node scripts/bancs/v3-meme-contenu.cjs   relevé brut d'un build (main, la base)
//  Attendu = le relevé de main, plus les écarts de la v3 validée (#1863) écrits EN CLAIR dans la référence (`ecartsV3`) ; rien d'autre.
//
//  Base INVENTÉE (`_base-volume.cjs`), vues 390 tactile sombre et 1512 sombre. Un nom accessible = aria-label, sinon le texte
//  (espaces resserrés, chiffres remplacés par « # » : une heure relative ne fait pas un faux rouge). Les boutons se comparent en
//  multiensemble (un bouton peut changer de place dans le dessin, pas disparaître ni naître), les titres DANS L'ORDRE.
//  Un banc ne meurt pas, il rapporte : une ligne par écart, code de sortie 1.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const REF = path.join(__dirname, 'v3-meme-contenu.ref.cjs');   // { main, ecartsV3 } — voir son en-tête
const SORTIE = process.env.BANC_REF || '';   // RELEVER=1 : où écrire le relevé brut (JSON)
const VUES = ['tel-sombre', 'ordi-sombre'];
const ECRANS = ['messages', 'settings', 'vintedaccounts', 'compta', 'achats'];

const RELEVE = () => {
  const vu = (e) => { if (!e || !e.getClientRects().length) return false; const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false;
    for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || x.hidden || x.hasAttribute('inert')) return false; } return true; };
  const nom = (e) => String(e.getAttribute('aria-label') || e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim().replace(/\d+/g, '#');
  const boutons = [...document.querySelectorAll('button, [role="button"], [role="radio"], [role="tab"], a[href]')].filter(vu).map(nom).filter(Boolean).sort();
  const titres = [...document.querySelectorAll('h1, h2, h3, [role="heading"]')].filter(vu).map(nom).filter(Boolean);
  return { boutons, titres };
};

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const releve = {};
  try {
    for (const vue of VUES) for (const ecran of ECRANS) {
      const { pg } = await B.ouvrir(nav, vue, B.fabriquer({ qr: true }));
      try {
        await B.demarrer(pg, ICI, ecran); await pg.waitForTimeout(3500);
        if (ecran === 'achats') await pg.waitForSelector('.av3-plaque, [data-retrait-code]', { timeout: 8000 }).catch(() => {});
        releve[`${ecran}@${vue}`] = await pg.evaluate(RELEVE);
      } catch (e) { releve[`${ecran}@${vue}`] = { erreur: String(e && e.message || e) }; }
      await pg.context().close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  if (process.env.RELEVER) { if (!SORTIE) throw new Error('BANC_REF manquant'); fs.writeFileSync(SORTIE, JSON.stringify(releve, null, 1) + '\n'); console.log('relevé écrit :', SORTIE); return; }
  const J = B.journal('v3-meme-contenu');
  const { main: ref, ecartsV3, ecartsMaquette = {} } = require(REF);
  // Attendu : main, avec les écarts de la v3 validée puis ceux de la maquette appliqués (retirés, ajoutés, titres), écrits en clair.
  const appliquer = (m, e) => { if (!e) return m; const b = m.boutons.slice();
    for (const x of e.retires || []) { const i = b.indexOf(x); if (i >= 0) b.splice(i, 1); }
    return { boutons: b.concat(e.ajoutes || []).sort(), titres: e.titres || m.titres }; };
  const attendu = (cle) => appliquer(appliquer(ref[cle], ecartsV3[cle]), ecartsMaquette[cle]);
  for (const cle of Object.keys(ref)) {
    const [ecran, vue] = cle.split('@'); const a = attendu(cle), b = releve[cle] || {};
    if (b.erreur) { J.dit(vue, `${ecran} : le banc a pu lire l'écran`, false, b.erreur); continue; }
    const compte = (l) => l.reduce((m, x) => (m[x] = (m[x] || 0) + 1, m), {});
    const ca = compte(a.boutons), cb = compte(b.boutons);
    const manquent = Object.keys(ca).filter((k) => (cb[k] || 0) < ca[k]).map((k) => `${k} ×${ca[k] - (cb[k] || 0)}`);
    const enPlus = Object.keys(cb).filter((k) => (ca[k] || 0) < cb[k]).map((k) => `${k} ×${cb[k] - (ca[k] || 0)}`);
    J.dit(vue, `${ecran} : les mêmes boutons que main${ecartsV3[cle] ? ' (+ écarts de #1863)' : ''}${ecartsMaquette[cle] ? ' (+ maquette)' : ''} (${a.boutons.length})`, !manquent.length && !enPlus.length, JSON.stringify({ manquent, enPlus }));
    J.dit(vue, `${ecran} : les mêmes titres, dans le même ordre`, JSON.stringify(a.titres) === JSON.stringify(b.titres), JSON.stringify({ main: a.titres, ici: b.titres }));
  }
  process.exit(J.fin('') ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
