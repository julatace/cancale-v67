require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « REPUBLICATION ACCEPTÉE, VINTED VÉRIFIE » (18 déc., ext. 5.696)
//
//  Julien (capture du 18 déc., 15:32) : « VRM · Republication · 0 sur 1 », « Modifications terminées », « Faites : 0 · à
//  reprendre : 1 », « En ligne · arrêtée ici » alors que Vinted avait ACCEPTÉ la mise en ligne (completion 200, identifiant
//  rendu). L'état du bilan vient du VRAI background.js (`finModif` exécuté par scripts/_fond-vm.cjs avec le retour
//  « verification » de `finRepubBrouillon`) ; il est dessiné par les VRAIS vrm-ui.js / vrm-mots.js / vrm-action.js sur une
//  fausse page vinted.fr. On juge, à 390 px (clair, sombre) et 1512 px :
//   V1  le titre « Republication terminée » (jamais « Modifications terminées » pour une republication)
//   V2  « Faites : 1 », jamais « à reprendre » ; la ligne « Publiée · Vinted vérifie »
//   V3  la frise : Coffre ✓ Brouillon ✓ Supprimée ✓, « En ligne » = « Vinted vérifie » (data-etat="verif"), jamais « arrêtée ici »
//   V4  la phrase dit que VRM la relit seul ; aucun « Reprendre » ; « Voir sur Vinted » vers la NOUVELLE annonce
//   T   cibles ≥ 44 px, rien ne déborde, aucune erreur de page
//   C   aucun chevauchement dans l'en-tête de chaque ligne (photo, titre, N°, nouveau lien, pastille d'état : rectangles
//       deux à deux disjoints, rien coupé) — l'état « Vinted vérifie » ET un état refusé au titre long
//  `BANC_EXT=<dossier>` juge une autre extension (le code d'avant : rouge). Captures : BANC_CAPTURES ou
//  scripts/bancs/captures/republier-verif (jamais commitées). Données inventées.
// ════════════════════════════════════════════════════════════════════════════
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const { faireFond } = require(path.join(RACINE, 'scripts', '_fond-vm.cjs'));
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'republier-verif') : path.join(__dirname, 'captures', 'republier-verif');
const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
const MOTS = fs.readFileSync(path.join(EXT, 'vrm-mots.js'), 'utf8'), ACTION = fs.readFileSync(path.join(EXT, 'vrm-action.js'), 'utf8');
let ok = 0, ko = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const IMG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#d9cdb8"/><rect x="12" y="34" width="56" height="20" rx="8" fill="#5a4a3a"/><rect x="18" y="28" width="26" height="10" rx="4" fill="#7a6a5a"/></svg>');
const PAGE = (nuit) => `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vinted (banc)</title><style>body{margin:0;font:15px/1.4 system-ui,sans-serif;background:${nuit ? '#121416' : '#fff'};color:${nuit ? '#e8e8e8' : '#171717'}}header{height:60px;display:flex;align-items:center;padding:0 20px;border-bottom:1px solid #8883}header b{font-size:24px;color:#007782}main{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:16px;padding:20px}main div{height:220px;border-radius:8px;background:#8882}</style></head><body><header><b>Vinted</b></header><main>${'<div></div>'.repeat(12)}</main></body></html>`;
const euro = (n) => (Math.round(n * 100) % 100 ? (Math.round(n * 100) / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : String(Math.round(n))) + ' €';

async function page(nav, { largeur, hauteur, mobile, orion, scheme }) {
  const ctx = await nav.newContext(Object.assign({ colorScheme: scheme, viewport: { width: largeur, height: hauteur } }, mobile ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}, orion ? { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1 Orion/1.0' } : {}));
  const pg = await ctx.newPage(); const erreurs = [];
  pg.on('pageerror', (e) => erreurs.push(String(e).slice(0, 200)));
  await pg.route('**/*', (r) => (/vinted\.net|\.svg|\.png/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'image/svg+xml', body: IMG }) : r.fulfill({ status: 200, contentType: 'text/html', body: PAGE(scheme === 'dark') })));
  await pg.addInitScript(() => { const o = Element.prototype.attachShadow; Element.prototype.attachShadow = function (x) { return o.call(this, Object.assign({}, x, { mode: 'open' })); }; });
  await pg.goto('https://www.vinted.fr/catalog');
  return { ctx, pg, erreurs };
}
// Le faux `chrome` : l'état de l'écran = celui du VRAI fond (`window.__etat`) ; `__poser(x)` le change (onChanged).
async function fauxChrome(pg, etat, extra) {
  await pg.evaluate(({ a, x }) => {
    const ecoutes = []; window.__etat = a; window.__envoyes = [];
    const copie = (v) => JSON.parse(JSON.stringify(v));
    window.chrome = { runtime: { id: 'ext', lastError: null, getURL: (p) => location.origin + '/' + p, getManifest: () => ({ version: '5.423.0' }),
      sendMessage: (msg, cb) => { window.__envoyes.push(copie(msg)); const rep = (window.__rep && window.__rep(msg)) || (msg.action === 'etat' && msg.from === 'vrm-action' ? { ok: true, action: window.__etat } : msg.action === 'numeros' ? { ok: true, items: {} } : { ok: true }); setTimeout(() => cb && cb(copie(rep)), 0); } },
      i18n: { getUILanguage: () => 'fr', getMessage: () => '' },
      storage: { local: { get: (k, cb) => { const v = { vrmActionEnCours: window.__etat }; if (cb) setTimeout(() => cb(copie(v)), 0); return Promise.resolve(copie(v)); }, set: (o, cb) => { if (cb) setTimeout(cb, 0); return Promise.resolve(); } }, onChanged: { addListener: (f) => ecoutes.push(f) } } };
    window.__poser = (v) => { window.__etat = v; for (const f of ecoutes) { try { f({ vrmActionEnCours: { newValue: v } }, 'local'); } catch (_) {} } };
    if (x) Object.assign(window, x);
  }, { a: etat, x: extra || null });
}
const injecter = async (pg, srcs) => { for (const s of srcs) await pg.evaluate((js) => { const e = document.createElement('script'); e.textContent = js; document.documentElement.appendChild(e); }, s); };

// C : dans chaque en-tête de ligne, les rectangles visibles (photo, titre, N°, nouveau lien, pastille) sont disjoints deux à deux,
// et aucun texte n'est coupé (scrollWidth > clientWidth) ni ne sort de la carte.
const CHEVAUCHE = () => {
  const o = document.getElementById('vrm-action') && document.getElementById('vrm-action').shadowRoot; if (!o) return null;
  const S = [...o.querySelectorAll('.vu-aa-l > summary')]; const fautes = [];
  for (const s of S) {
    const carte = s.getBoundingClientRect();
    const els = [...s.querySelectorAll('.vu-aa-img, .vu-aa-ti b, .vu-aa-ti small > *, .vu-aa-d')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    const R = els.map((e) => e.getBoundingClientRect());
    for (let i = 0; i < R.length; i++) {
      const a = R[i];
      if (a.left < carte.left - 1 || a.right > carte.right + 1) fautes.push('sort:' + els[i].className + ':' + (els[i].textContent || '').slice(0, 30));
      if (els[i].scrollWidth > els[i].clientWidth + 1 && !els[i].matches('.vu-aa-ti b')) fautes.push('coupe:' + (els[i].textContent || '').slice(0, 30));
      for (let j = i + 1; j < R.length; j++) {
        const b = R[j]; if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
        const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (x > 1 && y > 1) fautes.push('dessus:' + (els[i].textContent || els[i].className).slice(0, 24) + ' / ' + (els[j].textContent || els[j].className).slice(0, 24));
      }
    }
  }
  return { n: S.length, fautes };
};

// L'état de fin, bâti par le VRAI fond : la republication acceptée (identifiant rendu), Vinted la vérifie.
function etatFin() {
  const f = faireFond({ src: path.join(EXT, 'background.js'), lignes: {}, store: {}, vinted: () => ({ status: 404, body: {} }) });
  const t = Date.now();
  const a0 = { v: 1, actif: true, enCours: true, sorte: 'republier', uid: '111', debut: t - 780000, fait: 0, total: 1, nFini: 0,
    item: { id: '9101', titre: 'Baskets test noires 38', num: '41', photo: 'https://images1.vinted.net/t/banc/f800/1.jpeg' },
    modif: { id: '9101', sorte: 'republier', debut: t - 780000, preuves: { coffre: t - 780000, brouillon: t - 760000, supprimee: t - 759000 } }, bilan: [] };
  const r = { accepte: true, etape: 'verification', draftId: '88001', nouvelId: '88001', nouveau: 54, raison: 'Publiée : Vinted la vérifie.' };
  const fm = f.ctx.finModif('republier', a0, a0.item, r, { prix: 60, depuis: t - 12 * 864e5, statut: 'en_vente' }, null);
  const okR = !!(fm && fm.bilan && fm.bilan[0] && fm.bilan[0].ok === true);
  // Un second état : refusée (pastille ambre), titre long, autre N° — même contrôle de chevauchement.
  const it2 = { id: '9102', titre: 'Baskets montantes cuir grainé blanc cassé édition limitée taille 44', num: 'B1207', photo: 'https://images1.vinted.net/t/banc/f800/2.jpeg' };
  const a1 = Object.assign({}, a0, { item: it2, modif: { id: '9102', sorte: 'republier', debut: t - 600000, preuves: { coffre: t - 600000, brouillon: t - 590000 } } });
  const fm2 = f.ctx.finModif('republier', a1, it2, { accepte: false, etape: 'supprimer', raison: 'Vinted a refusé la suppression.' }, { prix: 75, depuis: t - 30 * 864e5, statut: 'en_vente' }, null);
  const deux = Object.assign({}, a0, fm, { actif: false, enCours: false, total: 2, fait: okR ? 1 : 0, nFini: 2, bilan: [].concat(fm.bilan || [], (fm2 && fm2.bilan) || []), fin: { at: t, raison: 'fini' }, maj: t + 1 });
  return { deux, pendant: Object.assign({}, a0, { maj: t - 1000 }), final: Object.assign({}, a0, fm, { actif: false, enCours: false, fait: okR ? 1 : 0, nFini: 1, fin: { at: t, raison: 'fini' }, maj: t }) };
}

(async () => {
  const a = etatFin();
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const vp of [{ largeur: 390, hauteur: 844, mobile: true, orion: true, scheme: 'dark' }, { largeur: 390, hauteur: 844, mobile: true, orion: true, scheme: 'light' }, { largeur: 1512, hauteur: 900, mobile: false, orion: false, scheme: 'dark' }]) {
      const T = `${vp.largeur} ${vp.scheme}`;
      console.log(`\n${T}`);
      const t = await page(nav, vp); const pg = t.pg;
      // Comme sur Vinted : l'écran voit la série EN COURS, puis l'état de fin du vrai fond arrive (onChanged).
      await fauxChrome(pg, a.pendant);
      await injecter(pg, [UI, MOTS, ACTION]);
      await pg.waitForTimeout(500);
      await pg.evaluate((x) => window.__poser(x), a.final);
      await pg.waitForTimeout(600);
      const v = await pg.evaluate(() => {
        const o = document.getElementById('vrm-action') && document.getElementById('vrm-action').shadowRoot; if (!o) return null;
        const l = o.querySelector('[data-bilan-ligne="9101"]');
        const frise = l ? [...l.querySelectorAll('.vu-frise li')].map((x) => x.getAttribute('data-etape') + ':' + x.getAttribute('data-etat')).join(' ') : '';
        return { titre: (o.querySelector('[data-action-bilan] .titre') || {}).textContent || '', tete: (o.querySelector('[data-action-bilan] .h') || {}).textContent || '',
          tot: (o.querySelector('.vu-bl-tot') || {}).textContent || '', resume: l ? l.querySelector('summary').textContent : '', frise, texte: l ? l.textContent : '',
          reprendre: !!(l && l.querySelector('[data-modif-reprendre]')), voir: ((l && l.querySelector('[data-modif-voir]')) || {}).href || '', phrase: !!(l && l.querySelector('[data-bilan-verif]')) };
      });
      dit(v && v.titre.trim() === 'Republication terminée', `V1 ${T} titre « Republication terminée »`, JSON.stringify(v && v.titre));
      dit(v && /Faites : 1/.test(v.tot) && !/reprendre/i.test(v.tot) && /1 sur 1/.test(v.tete) && /Publiée · Vinted vérifie/.test(v.resume), `V2 ${T} « 1 sur 1 », « Faites : 1 », « Publiée · Vinted vérifie », jamais « à reprendre »`, JSON.stringify(v));
      dit(v && v.frise === 'coffre:faite brouillon:faite supprimee:faite enligne:verif' && !/arrêtée ici/.test(v.texte), `V3 ${T} frise : « En ligne » = « Vinted vérifie », jamais « arrêtée ici »`, v && v.frise);
      dit(v && v.phrase && !v.reprendre && /\/items\/88001$/.test(v.voir), `V4 ${T} la phrase (VRM la relit seul), aucun « Reprendre », « Voir sur Vinted » vers la nouvelle annonce`, JSON.stringify(v));
      const m = await pg.evaluate(() => { const o = document.getElementById('vrm-action').shadowRoot; const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const petits = [...o.querySelectorAll('[data-action-bilan] button, [data-action-bilan] a.vu-btn')].filter(vis).map((b) => Math.round(b.getBoundingClientRect().height)).filter((h) => h < 44);
        const deb = [...o.querySelectorAll('.vu-frise, .vu-bl')].filter(vis).some((el) => { const r = el.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; });
        return { petits, deb }; });
      dit(!m.petits.length && !m.deb && !t.erreurs.length, `T ${T} cibles ≥ 44 px, rien ne déborde, aucune erreur`, JSON.stringify({ m, e: t.erreurs }));
      try { await pg.evaluate(() => { const l = document.getElementById('vrm-action').shadowRoot.querySelector('[data-bilan-ligne="9101"]'); if (l) l.open = true; }); await pg.waitForTimeout(150); await pg.screenshot({ path: path.join(SORTIE, `${vp.largeur}-${vp.scheme}-bilan.png`) }); } catch (_) {}
      const c1 = await pg.evaluate(CHEVAUCHE);
      await pg.evaluate((x) => window.__poser(x), a.deux);
      await pg.waitForTimeout(600);
      const c2 = await pg.evaluate(CHEVAUCHE);
      dit(c1 && c1.n >= 1 && !c1.fautes.length && c2 && c2.n >= 2 && !c2.fautes.length, `C ${T} aucun chevauchement dans l'en-tête des lignes (vérifie ; refusée au titre long), rien coupé`, JSON.stringify({ c1, c2 }));
      try { await pg.screenshot({ path: path.join(SORTIE, `${vp.largeur}-${vp.scheme}-deux-etats.png`) }); } catch (_) {}
      await t.ctx.close();
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} republier-verif : ${ok} vert(s), ${ko} rouge(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
