// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE ROBOT DIT « N° 117 RECONNU » ET « L'ANCIENNE ANNONCE EST ENCORE EN LIGNE » (16 déc., ext. 5.667 `reconnurepub`)
//  Julien : « quand l'extension reconnaît un numéro elle dit qu'elle a reconnu et elle dit si tu as oublié de supprimer
//  l'annonce originale ». Le VRAI vrm-capte.js sur une fausse page Vinted, relié au VRAI fond (background.js en vm,
//  `_pont-panneau.cjs`) ; base inventée (dépôt public) : 50 paires identiques republiées à la main, l'ancienne de la N° 117
//  SEULE encore en ligne (lecture complète du compte, 10 min).
//   G1 la marque de la N° 117 lue ⇒ « N° 117 reconnu » (coche), puis « N° 117 : l'ancienne annonce est encore en ligne —
//      supprime-la » + « Voir l'ancienne » (44 px) ; son toucher OUVRE l'ancienne (/items/20017), rien n'est supprimé ;
//   G2 la marque d'une autre (N° 103, l'ancienne partie) ⇒ « N° 103 reconnu » seulement, jamais l'avertissement ;
//   G3 dit une fois : un autre onglet du même compte ne le redit pas ;
//   G4 la bulle de l'avertissement porte « × » (44 px) : la page redevient utilisable dessous (Julien la ferme quand il veut).
//  1512 (Chrome) et 390 (iPhone, Orion). Captures : --sortie=<dossier> (défaut scripts/bancs/captures/repub-reconnu).
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'repub-reconnu');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 400) : ''}`); } };
const N = 50, VRAIE = 17;
const ANC = (i) => String(20000 + i), NV = (i) => String(30000 + i), MID = (i) => 400000 + i * 131, NUM = (i) => String(100 + i);
const TITRE = 'Nike Air Max 90 blanche 42';

const ANNONCE = `<div style="display:flex;gap:24px;font:14px/1.4 -apple-system,Helvetica,Arial,sans-serif;color:#171717;flex-wrap:wrap">
  <div style="width:min(420px,100%);aspect-ratio:4/5;border-radius:6px;background:linear-gradient(135deg,#e9e6e0,#cfc9bf)"></div>
  <div style="flex:1;min-width:240px"><div style="font-size:22px;font-weight:600">${TITRE}</div><div style="margin-top:6px;color:#4d4d4d">42 · Très bon état · Nike</div>
    <div style="margin-top:12px;font-size:20px;font-weight:600">60,00 €</div>
    <button style="margin-top:16px;background:#007782;color:#fff;border:0;border-radius:4px;padding:10px 16px">Modifier l’annonce</button></div></div>`;
const LIRE = () => {
  const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot;
  if (!r) return null;
  const q = (s) => r.querySelector(s);
  return { parle: q('[data-coin]').hasAttribute('data-parle'), dit: (q('[data-dit]') || {}).textContent || '', coche: !!q('[data-dit] .ok'), humeur: q('[data-coin]').getAttribute('data-humeur') || '',
    ancienne: q('[data-coin]').getAttribute('data-ancienne') || '', fermer: (() => { const f = q('[data-fermer]'); if (!f || getComputedStyle(f).display === 'none') return null; const x = f.getBoundingClientRect(); return { w: Math.round(x.width), h: Math.round(x.height), l: f.getAttribute('aria-label') }; })(),
    actes: Array.from(r.querySelectorAll('[data-acts] button')).filter((b) => !b.closest('[hidden]')).map((b) => { const x = b.getBoundingClientRect(); return { t: b.textContent, h: Math.round(x.height), w: Math.round(x.width) }; }) };
};
async function attendre(pg, cond, max = 9000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(60); }
  return e;
}
async function ecouter(pg, ms) {
  const vus = new Set(); const fin = Date.now() + ms;
  while (Date.now() < fin) { const e = await pg.evaluate(LIRE).catch(() => null); if (e && e.parle && e.dit) vus.add(e.dit); await pg.waitForTimeout(80); }
  return [...vus];
}
const photo = async (pg, n) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, n + '.png') }); };

async function monde() {
  const T0 = Date.now();
  const suivis = {}, fiches = {}, items = [{ id: Number(ANC(VRAIE)), title: TITRE, is_closed: false }];
  for (let i = 0; i < N; i++) {
    suivis[ANC(i)] = { uid: P.UID, num: NUM(i), titre: TITRE, at: new Date(T0 - 5 * P.H).toISOString(), marqueId: MID(i), marquees: true, marqueesAt: new Date(T0 - 5 * P.H).toISOString(), photosAt: new Date(T0 - 5 * P.H).toISOString() };
    fiches[ANC(i)] = { numero: NUM(i), auto: true, accountId: P.UID };
    items.push({ id: Number(NV(i)), title: TITRE, is_closed: false });
  }
  const m = await P.monde({ url: `https://www.vinted.fr/items/${NV(VRAIE)}`, store: { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } }, vrmCapteAllume: { vinted: T0, leboncoin: T0, vestiaire: T0, ebay: T0 } },
    lignes: { main: { vrm_repub_main: suivis, vrm_fiches_neuves: {}, vinted_annonce_numeros: fiches },
      [`harvest_${P.UID}_listings`]: { uid: P.UID, capturedAt: new Date(T0 - 10 * P.MIN).toISOString(), payload: { items } },
      [`harvest_${P.UID}_supprimees`]: { ids: {} } } });
  return m;
}

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const c of [{ nom: '1512', largeur: 1512, hauteur: 900 }, { nom: '390-orion', largeur: 390, hauteur: 844, mobile: true, orion: true }, { nom: '390-sombre', largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }]) {
      console.log(`— ${c.nom}`);
      const m = await monde();
      const t = await P.ouvrir(nav, m, Object.assign({ robot: true, corps: ANNONCE, url: `https://www.vinted.fr/items/${NV(VRAIE)}` }, c));
      try {
        await t.pg.waitForTimeout(1200); await attendre(t.pg, (x) => !x.parle, 9000);
        const dits = [];
        const r0 = m.f.ctx.robotDit; m.f.ctx.robotDit = async (d) => { dits.push(d); return r0(d); };
        // G2 · une autre paire identique (son ancienne est partie) : « N° 103 reconnu » seulement.
        await m.f.ctx.reconnuApresMarque({ id: NV(3), uid: P.UID, code: 'k' + MID(3) });
        const vus = await ecouter(t.pg, 5000); await attendre(t.pg, (x) => !x.parle, 9000);
        dit(vus.includes(`N° ${NUM(3)} reconnu`) && !vus.some((x) => /ancienne/.test(x)), `G2 ${c.nom} : « N° ${NUM(3)} reconnu », jamais l’avertissement (son ancienne est partie)`, vus);
        // G1 · la marque de la N° 117 lue (le fond l'appelle après `marquesUnTour`).
        const fait = typeof m.f.ctx.reconnuApresMarque === 'function' ? await m.f.ctx.reconnuApresMarque({ id: NV(VRAIE), uid: P.UID, code: 'k' + MID(VRAIE) }) : false;
        const e1 = await attendre(t.pg, (x) => x.dit === `N° ${NUM(VRAIE)} reconnu`);
        dit(fait === true && !!e1 && e1.dit === `N° ${NUM(VRAIE)} reconnu`, `G1 ${c.nom} : « N° ${NUM(VRAIE)} reconnu »`, e1);
        await t.pg.waitForTimeout(250); await photo(t.pg, `g1-${c.nom}-reconnu`);
        const av = `N° ${NUM(VRAIE)} : l’ancienne annonce est encore en ligne — supprime-la`;
        const e2 = await attendre(t.pg, (x) => x.dit === av, 9000);
        dit(!!e2 && e2.dit === av && e2.humeur === 'souci' && e2.ancienne === ANC(VRAIE), `G1 ${c.nom} : « ${av} »`, e2);
        const b = e2 && e2.actes.find((x) => x.t === 'Voir l’ancienne');
        dit(!!b && b.h >= 44 - 8, `G1 ${c.nom} : un bouton « Voir l’ancienne »`, e2 && e2.actes);
        await t.pg.waitForTimeout(300); await photo(t.pg, `g1-${c.nom}-ancienne-en-ligne`);
        const d = await t.pg.evaluate(() => document.scrollingElement.scrollWidth - innerWidth); dit(d <= 0, `G1 ${c.nom} : aucun débordement`, d);
        dit(e2 && e2.fermer && e2.fermer.w >= 44 && e2.fermer.h >= 44 && e2.fermer.l === 'Fermer', `G4 ${c.nom} : la bulle de l’avertissement porte « × » (44 px, « Fermer »)`, e2 && e2.fermer);
        // G4 · « × » : la bulle part tout de suite et le bouton de la page dessous redevient touchable ; puis la rejouer pour le toucher.
        await t.pg.evaluate(() => document.querySelector('vrm-robot').shadowRoot.querySelector('[data-fermer]').click());
        const e3 = await attendre(t.pg, (x) => !x.parle, 1500);
        const libre = await t.pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /Modifier/.test(x.textContent)); const r = b.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width - 12, r.top + r.height / 2); return h === b || b.contains(h); });
        dit(!!e3 && !e3.parle && libre, `G4 ${c.nom} : « × » ferme la bulle, « Modifier l’annonce » de la page est à nouveau touchable`, { e3, libre });
        const vusApres = await ecouter(t.pg, 2000);
        dit(!vusApres.length, `G4 ${c.nom} : fermée, rien ne revient seul`, vusApres);
        await photo(t.pg, `g4-${c.nom}-fermee`);
        await r0({ p: 'vinted', compte: P.UID, quoi: 'reconnu', issue: 'ancienne', num: NUM(VRAIE), ancien: ANC(VRAIE) });   // rejouée pour le toucher (hors du compte des avertissements)
        await attendre(t.pg, (x) => x.parle && /ancienne annonce/.test(x.dit) && x.actes.length > 0, 12000);
        // son toucher : la page de l'ancienne annonce, et aucune requête d'écriture vers Vinted
        await t.pg.evaluate(() => { const r = document.querySelector('vrm-robot').shadowRoot; const x = Array.from(r.querySelectorAll('[data-acts] button')).find((y) => y.textContent === 'Voir l’ancienne'); if (x) x.click(); });
        await t.pg.waitForURL(/\/items\/20017$/, { timeout: 5000 }).catch(() => {});
        dit(/\/items\/20017$/.test(t.pg.url()), `G1 ${c.nom} : son toucher OUVRE l’ancienne annonce (/items/${ANC(VRAIE)})`, t.pg.url());
        dit(!m.f.j.vinted.some((x) => String(x.methode || x.method || 'GET').toUpperCase() !== 'GET'), `G1 ${c.nom} : rien n’est supprimé (aucune écriture vers Vinted)`);
        // G3 · une fois : la page rechargée (un autre onglet) ne le redit pas.
        await t.pg.goto(`https://www.vinted.fr/items/${NV(VRAIE)}`); await t.pg.waitForTimeout(800);
        const redit = await ecouter(t.pg, 4500);
        dit(!redit.some((x) => /reconnu|ancienne/.test(x)), `G3 ${c.nom} : rechargée, rien de redit (une fois)`, redit);
        dit(dits.filter((x) => x.issue === 'ancienne').length === 1, `G1–G2 ${c.nom} : UN seul avertissement rangé`, dits);
        dit(t.erreurs.length === 0, `${c.nom} : aucune erreur de page`, t.erreurs.join(' | '));
      } finally { await t.fermer(); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s) · captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
