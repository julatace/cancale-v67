// ════════════════════════════════════════════════════════════════════════════
//  BANC « LE TOUR COMPLET DU PANNEAU » (1er janv. 2027, vérification avant les premiers paiements — Julien : « tout doit être parfait »)
//
//  Le VRAI panneau avec TOUS ses fichiers (`complet: true`), relié au VRAI fond (`_pont-panneau.cjs`) ; tout est inventé, rien ne sort.
//  Chaque écran de la colonne (1512) ou de la barre et de « Plus » (390), dans chaque MONDE : plein · vide · paslu · gros (1 000
//  annonces) · panne (la base ne répond pas). Il photographie (page haute : l'écran entier) et juge des mesures :
//   L1 rien ne dépasse à droite, aucun texte coupé hors de sa carte ;
//   L2 aucun texte collé au bord (marge ≥ 8 px du bord du contenu) ;
//   L3 aucun texte par défaut du navigateur (une classe sans feuille : police à empattement ou `em` en italique) ;
//   L4 (un même fait dit le même nombre partout) : `ext-verite-panneau.cjs` ;
//   L5 aucune erreur de page, aucun message muet ;
//   L6 texte ≥ 12 px ;
//   L7 aucun texte sous une étiquette, un bouton ou un autre texte ;
//   L8 un seul trait entre deux lignes.
//  Usage : node scripts/bancs/ext-tour-complet.cjs [--mondes=plein,vide] [--tailles=1512,390] [--themes=sombre,clair] [--ecrans=ventes] [--bas]
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` : la preuve sur le code d'avant. Captures : $BANC_CAPTURES/ext-tour-complet/.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./_pont-panneau.cjs');
const { basketSvg } = require('./_basket-svg.cjs');
const arg = (n, d) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return (a ? a.slice(n.length + 3) : d).split(',').filter(Boolean); };
const MONDES = arg('mondes', 'plein,starter,gratuit,vide,paslu,gros,panne,captcha,pause'), TAILLES = arg('tailles', '1512,390').map(Number), THEMES = arg('themes', 'sombre'), ECRANS = arg('ecrans', '');
const HAUT = process.argv.includes('--bas') ? 0 : 1;   // --bas : la hauteur d'un vrai écran
const SORTIE = path.join(process.env.BANC_CAPTURES || os.tmpdir(), 'ext-tour-complet');
if (require.main === module) fs.mkdirSync(SORTIE, { recursive: true });
let ok = 0, ko = 0;
const dit = (b, q, d) => { if (b) ok++; else { ko++; console.log(`  ❌ ${q}${d ? ' — ' + String(d).slice(0, 600) : ''}`); } };
const iso = (t) => new Date(t).toISOString();

function lignesDe(monde, T0) {
  const b = P.baseInventee(T0).lignes, U = P.UID, k = (x) => `harvest_${U}_${x}`;
  const v = b[k('orders_sold')].payload.my_orders, lim = new Date(T0 + 4 * P.J).toLocaleDateString('fr-FR');
  for (const x of v) if (typeof x.status === 'string') x.status = x.status.replace(/\d\d\/\d\d\/\d{4}/, lim);
  // des ventes sur plusieurs jours, à la forme de Vinted (la première il y a cinq minutes)
  v.forEach((x, i) => { x.date = iso(T0 - (i === 0 ? 5 * P.MIN : (i * i + 1) * 9 * P.H)); });
  if (monde !== 'vide' && monde !== 'paslu') {
    const a = require('./_onglet-achats-donnees.cjs').donnees(T0).lignes; for (const c of Object.keys(a)) b[c] = a[c];
    const g = require('./_gestion-donnees.cjs').base('moyen'); b.main = Object.assign({}, g.main, b.main);
    b.vrm_gestion = Object.assign({}, g.pub, { s: g.s }); b.vrm_gestion_ext = g.ext;
    b[k('billing')] = { type: 'billing', capturedAt: iso(T0 - 10 * P.MIN), payload: { balance: { amount: '148.5', currency_code: 'EUR' }, pending_balance: { amount: '210.0', currency_code: 'EUR' } } };
  }
  if (monde === 'vide') { b[k('listings')].payload = { items: [], pagination: { total_entries: 0 } }; b[k('listings')].nItems = 0; b[k('orders_sold')].payload = { my_orders: [] }; b[k('orders_sold')].nItems = 0; b[k('inbox')].payload = { conversations: [] }; b[k('inbox')].nItems = 0; b[k('notifications')].payload = { notifications: [] }; delete b[k('label_11100000')]; b.main = {}; }
  if (monde === 'paslu') { for (const c of Object.keys(b)) if (c.startsWith(`harvest_${U}_`)) b[c] = null; b.main = {}; }
  if (monde === 'gros') { const m = b[k('listings')].payload.items, l = Array.from({ length: 1000 }, (_, i) => Object.assign({}, m[i % 5], { id: 111000 + i, title: `${m[i % 5].title} ${i % 9 === 0 ? 'édition collector très longue à lire avec sa boîte d’origine' : ''}`.trim(), photo: { url: `https://images1.vinted.net/banc/g${i}.jpg` } })); b[k('listings')].payload = { items: l, pagination: { total_entries: 1000 } }; b[k('listings')].nItems = 1000; }
  return b;
}
const PLAN = { starter: 'extension', gratuit: 'gratuit' };
async function vrmDe(monde) {   // la vraie règle des offres (api/_lib/plan-regle.js), la réponse à la forme de `mode=abonnement`
  const R = await import(require('url').pathToFileURL(path.join(P.RACINE, 'api', '_lib', 'plan-regle.js')).href), plan = PLAN[monde] || 'pro';
  return { status: 200, body: { ok: true, connecte: true, actif: plan !== 'gratuit', statut: plan === 'gratuit' ? null : 'active', plan, obligatoire: true, droits: R.droitsDuPlan(plan), ouvertes: ['vinted', 'ebay'], comptesVinted: { plafond: plan === 'gratuit' ? 1 : 5, utilises: plan === 'gratuit' ? 1 : 2 },
    quotas: plan === 'gratuit' ? Object.fromEntries(['republication', 'favori', 'offre'].map((k) => [k, { plafond: 5, utilise: 2, periode: 'mois', cle: new Date().toISOString().slice(0, 7) }])) : null } };
}
async function calme(pg, max = 5000) { let a = ''; const f = Date.now() + max; let n = 0; while (Date.now() < f) { await pg.waitForTimeout(200); const e = await pg.evaluate(() => { const h = document.getElementById('vrm-badge'); return h && h.shadowRoot ? h.shadowRoot.innerHTML.length : 0; }); if (e === a) { if (++n >= 2) return; } else n = 0; a = e; } }

const MESURE = () => {
  const r = document.getElementById('vrm-badge').shadowRoot, main = r.querySelector('.main6') || r;
  const bm = main.getBoundingClientRect ? main.getBoundingClientRect() : { left: 0, right: innerWidth };
  const vus = [], out = { deborde: [], bord: [], brut: [], petit: [], coupe: [] };
  const w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) { const n = w.currentNode, t = n.nodeValue.trim(); if (!t) continue; const e = n.parentElement; if (!e || /STYLE|SCRIPT|OPTION/.test(e.tagName)) continue;
    const df = e.closest('details:not([open])'); if (df && !e.closest('summary')) continue;   // un menu fermé n'est pas à l'écran
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const b = rg.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
    // un défilement horizontal voulu (puces, tableau) n'est pas un débordement ; un parent qui coupe (ellipsis) non plus
    let p = e, coupe = null, defile = false, cache = false; while (p && p !== main) { const c = getComputedStyle(p), q = p.getBoundingClientRect(); if (/auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 1) defile = true; if (/hidden|clip/.test(c.overflowX)) { if (q.width < 4 || q.height < 4) cache = true; if (b.right > q.right + 1 && c.textOverflow !== 'ellipsis' && cs.textOverflow !== 'ellipsis' && !coupe) coupe = p; } if (c.clip !== 'auto' || (c.clipPath !== 'none' && q.width < 4)) cache = true; p = p.parentElement; }
    if (cache || defile) continue;
    const m = `« ${t.slice(0, 40)} » <${e.tagName.toLowerCase()}.${String(e.className).slice(0, 24)}>`;
    const tronque = (() => { let q = e; for (let i = 0; i < 3 && q; i++, q = q.parentElement) if (getComputedStyle(q).textOverflow === 'ellipsis') return true; return false; })();
    // ligne par ligne, telle qu'on la VOIT : la partie qu'un parent coupe (titre à deux lignes, « … ») n'est pas à l'écran
    const cad = []; for (let x = e; x && x !== main; x = x.parentElement) if (/hidden|clip/.test(getComputedStyle(x).overflowY)) cad.push(x.getBoundingClientRect());
    if (!e.closest('.th6r')) for (const q of rg.getClientRects()) { const v = { left: q.left, right: q.right, top: Math.max(q.top, ...cad.map((c) => c.top)), bottom: Math.min(q.bottom, ...cad.map((c) => c.bottom)) }; if (q.width > 2 && v.bottom - v.top > 2) vus.push({ e, b: v, m }); }
    if (b.right > bm.right + 1 && !tronque) out.deborde.push(m);
    if (coupe && !tronque) out.coupe.push(m);
    if (b.left < bm.left + 8 && b.left >= bm.left - 1) out.bord.push(m + ' ' + Math.round(b.left - bm.left));
    if (/^(EM|CITE|ADDRESS)$/.test(e.tagName) && cs.fontStyle === 'italic' || /^"?Times/.test(cs.fontFamily)) out.brut.push(m);
    const m0 = e.ownerSVGElement && e.getScreenCTM ? e.getScreenCTM() : null;   // un texte de dessin : sa taille À L'ÉCRAN
    if (parseFloat(cs.fontSize) * (m0 ? Math.hypot(m0.a, m0.b) : 1) < 11.9) out.petit.push(m + ' ' + cs.fontSize);
  }
  // L7 : aucun texte sous une étiquette ou un bouton d'à côté (le N° posé sur le titre)
  out.dessus = []; const boites = Array.from(main.querySelectorAll('button, a, input, [class]')).filter((x) => { const q = x.getBoundingClientRect(), c = getComputedStyle(x); return q.height > 8 && q.height < 60 && q.width > 8 && q.width < 320 && parseFloat(c.borderTopWidth) > 0 && Number(c.opacity) > 0 && !/^(checkbox|radio)$/.test(x.type || '') && c.borderTopStyle !== 'none' && c.visibility !== 'hidden' && c.position !== 'fixed'; });
  for (const { e, b, m } of vus) { const x = boites.find((q) => { if (q.contains(e) || e.contains(q)) return false; const r2 = q.getBoundingClientRect(); return Math.min(b.right, r2.right) - Math.max(b.left, r2.left) > 3 && Math.min(b.bottom, r2.bottom) - Math.max(b.top, r2.top) > 1; }); if (x) out.dessus.push(m + ' ⨯ ' + x.tagName.toLowerCase() + '.' + String(x.className).slice(0, 24) + ' « ' + String(x.value || x.textContent || '').trim().slice(0, 20) + ' »'); }
  for (let i = 0; i < vus.length; i++) for (let j = i + 1; j < Math.min(vus.length, i + 12); j++) { const A = vus[i], B = vus[j]; if (A.e.contains(B.e) || B.e.contains(A.e)) continue;
    if (Math.min(A.b.right, B.b.right) - Math.max(A.b.left, B.b.left) > 3 && Math.min(A.b.bottom, B.b.bottom) - Math.max(A.b.top, B.b.top) > 1) out.dessus.push(A.m + ' ⨯ ' + B.m); }
  // L8 : un seul trait entre deux lignes (le bas de l'une ET le haut de la suivante : deux traits collés)
  const trait = (x, c, v) => parseFloat(getComputedStyle(x)[c]) > 0 && !/, 0\)$|transparent|\/ 0\)$/.test(getComputedStyle(x)[v]);
  out.double = Array.from(main.querySelectorAll('li + li')).filter((x) => { const a = x.previousElementSibling, q = x.getBoundingClientRect(), p = a.getBoundingClientRect(); if (!q.height || q.top - p.bottom > 3 || q.top < p.bottom - 1) return false;
    const f = x.firstElementChild, av = f && getComputedStyle(f, '::before'); return trait(a, 'borderBottomWidth', 'borderBottomColor') && (trait(x, 'borderTopWidth', 'borderTopColor') || (av && av.content !== 'none' && av.display !== 'none' && av.position === 'absolute' && av.height === '1px')); }).map((x) => x.textContent.trim().slice(0, 30));
  for (const k of Object.keys(out)) out[k] = Array.from(new Set(out[k])).slice(0, 6);
  return out;
};

module.exports = { lignesDe, vrmDe, calme };   // `ext-verite-panneau` joue les mêmes données
if (require.main === module) (async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const travaux = []; for (const monde of MONDES) for (const w of TAILLES) for (const th of THEMES) travaux.push({ monde, w, th });
  const un = async ({ monde, w, th }) => {
    const T0 = Date.now(), tel = w < 600;
    let m = null; const abo = await vrmDe(monde), dresse = lignesDe(monde, T0);
    const etatStore = monde === 'captcha' ? { vrmCaptcha: { [P.UID]: { depuis: T0 - 6e4, quoi: 'captcha' } } } : monde === 'pause' ? { vrmPauseVinted: { jusqua: T0 + 9e5, statut: 429, depuis: T0, niveau: 1 } } : {};
    m = await P.monde({ vrm: async (q) => (q.mode === 'abonnement' ? (monde === 'panne' ? { reseau: true } : abo) : m ? m.sv.vrm(q) : null), lignes: dresse, lectureKO: monde === 'panne' ? () => true : undefined, store: { ...etatStore, vrmApparence: th, vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } } });
    if (monde === 'paslu') for (const c of Object.keys(m.base.lignes)) if (m.base.lignes[c] === null) delete m.base.lignes[c];
    const t = await P.ouvrir(nav, m, { largeur: w, hauteur: HAUT ? (tel ? 1900 : 1700) : tel ? 844 : 900, mobile: tel, orion: false, scheme: th === 'sombre' ? 'dark' : 'light', robot: true, complet: true, images: (u) => basketSvg(u) });
    const nom = `${monde}-${w}-${th}`;
    try {
      await t.montrer(); await calme(t.pg); if (process.env.DEBUG) await t.pg.screenshot({ path: path.join(SORTIE, nom + '-debut.png') });
      const pages = await t.pg.evaluate(async () => { const r = document.getElementById('vrm-badge').shadowRoot; const lire = () => Array.from(r.querySelectorAll('[data-vx-nav] [data-onglet-b], nav [data-onglet-b], [data-vx-plus-feuille] [data-onglet-b]')).filter((x) => x.getClientRects().length).map((x) => x.getAttribute('data-onglet-b')); const l = lire(); const p = r.querySelector('[data-vx-plus]'); if (p && p.getClientRects().length) { p.click(); await new Promise((f) => setTimeout(f, 300)); l.push(...lire()); const v = r.querySelector('[data-vx-plus-voile]'); if (v) v.click(); } return Array.from(new Set(l)); });
      if (!ECRANS.length) console.log(`· ${nom} : ${pages.join(' ')}`);
      for (const p of pages.filter((x) => !ECRANS.length || ECRANS.includes(x))) {
        const vu = await t.pg.evaluate(async (p) => { const r = document.getElementById('vrm-badge').shadowRoot; const b = () => Array.from(r.querySelectorAll(`[data-onglet-b="${p}"]`)).find((x) => x.getClientRects().length); let x = b(); if (!x) { const q = r.querySelector('[data-vx-plus]'); if (q) { q.click(); await new Promise((f) => setTimeout(f, 250)); x = b(); } } if (!x) return false; x.click(); return true; }, p);
        if (!vu) { dit(false, `${nom} · ${p} : l'écran s'ouvre`); continue; }
        await calme(t.pg);
        await t.pg.screenshot({ path: path.join(SORTIE, `${nom}-${p}.png`) });
        const v = await t.pg.evaluate(MESURE);
        dit(!v.deborde.length && !v.coupe.length, `L1 ${nom} · ${p} : rien ne dépasse, rien de coupé`, [...v.deborde, ...v.coupe].join(' | '));
        dit(!v.bord.length, `L2 ${nom} · ${p} : aucun texte collé au bord`, v.bord.join(' | '));
        dit(!v.brut.length, `L3 ${nom} · ${p} : aucun texte sans mise en forme`, v.brut.join(' | '));
        dit(!v.double.length, `L8 ${nom} · ${p} : un seul trait entre deux lignes`, v.double.join(' | '));
        dit(!v.dessus.length, `L7 ${nom} · ${p} : aucun texte sous une étiquette ou un bouton`, v.dessus.join(' | '));
        if (process.env.BANC_HTML) fs.writeFileSync(path.join(process.env.BANC_HTML, `${nom}-${p}.html`), await t.pg.evaluate(() => document.getElementById('vrm-badge').shadowRoot.querySelector('.main6').innerHTML));
        dit(!v.petit.length, `L6 ${nom} · ${p} : texte ≥ 12 px`, v.petit.join(' | '));
      }
      dit(!t.erreurs.length, `L5 ${nom} : aucune erreur de page`, t.erreurs.slice(0, 3).join(' | '));
      const muets = Array.from(new Set(t.messages.filter((x) => x.muet || x.leve).map((x) => x.msg.action + (x.leve ? ' LEVÉ ' + x.leve : ''))));
      dit(!muets.length, `L5 ${nom} : aucun message sans réponse`, muets.join(' | '));
    } catch (e) { dit(false, `${nom} : le parcours tient`, e.message); }
    await t.fermer();
  };
  const file = travaux.slice(); await Promise.all(Array.from({ length: Math.min(3, file.length) }, async () => { while (file.length) await un(file.shift()); }));
  await nav.close();
  console.log(`\n${ko ? '❌' : '✅'} ext-tour-complet : ${ok} vert(s), ${ko} rouge(s) — captures ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
