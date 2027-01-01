// ════════════════════════════════════════════════════════════════════════
//  BANC « TOUTES LES LARGEURS, LES 5 LANGUES » (1er janv. 2027) — le vrai panneau (harnais `_pont-panneau.cjs`), une série de republication
//  EN COURS (la pastille de la tête est là) et des prix à centimes. 360 390 768 940 1012 1280 1512 × fr en es it de, chaque page :
//   W1 rien de coupé : ni texte rogné, ni « … » (sauf ce que le vendeur ou l'acheteur a écrit : titres, messages, pseudos, adresses) ;
//   W2 rien de recouvert : les commandes de la tête, des barres et des en-têtes ne se touchent pas, les textes de deux colonnes non plus ;
//   W3 la fenêtre de la pastille tient dans l'écran ;   W4 rien ne dépasse à droite.
//  Données INVENTÉES. LARGEURS=…  LANGUES=…  PAGES=…  BANC_CAPTURES=<dossier>  BANC_EXT=<extension d'avant> (rouge attendu).
// ════════════════════════════════════════════════════════════════════════
require('./_porte-banc.cjs');
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs'), { lignesDe, vrmDe, calme } = require('./ext-tour-complet.cjs'), { basketSvg } = require('./_basket-svg.cjs');
const LG = (process.env.LARGEURS || '360,390,768,940,1012,1280,1512').split(',').map(Number), LA = (process.env.LANGUES || 'fr,en,es,it,de').split(',');
const PAGES = (process.env.PAGES || 'accueil,annonces,ventes,achats,messages,automatisations,statistiques,comptabilite,stock,moncompte,abonnement,parrainage,parametres,activite').split(',');
const FAV = !process.env.PAGES || PAGES.includes('favoris'); if (PAGES.includes('favoris')) PAGES.splice(PAGES.indexOf('favoris'), 1);
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'ext-largeurs') : path.join(require('os').tmpdir(), 'banc-ext-largeurs');
let ok = 0, ko = 0; const dit = (b, q, d) => { if (b) ok++; else { ko++; console.log(`  ❌ ${q} — ${(Array.isArray(d) ? d.join(' | ') : String(d)).slice(0, 700)}`); } };

const MESURE = (donnees) => {
  const r = document.getElementById('vrm-badge').shadowRoot, main = r.querySelector('.main6'), bm = main.getBoundingClientRect(), corps = r.querySelector('.corps6');
  const coupe = new Set(), recouvre = new Set(), dehors = new Set(), net = (s) => s.replace(/\s+/g, ' ').trim();
  const aLui = (t) => { const x = net(t).toLowerCase(); return /^acheteu(r|se)_/.test(x) || donnees.includes(x) || x.length > 24 && donnees.includes(x.slice(0, 20)); };
  const w = document.createTreeWalker(main, NodeFilter.SHOW_TEXT), cellules = [];
  while (w.nextNode()) { const n = w.currentNode, t = net(n.nodeValue); if (!t) continue; const e = n.parentElement; if (!e || /^(STYLE|SCRIPT|OPTION)$/i.test(e.tagName)) continue;
    const df = e.closest('details:not([open])'); if (df && !e.closest('summary')) continue;
    const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || !Number(cs.opacity)) continue;
    const g = document.createRange(); g.selectNodeContents(n); const b = g.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
    let p = e, defile = false, cache = false, rogne = null;
    while (p && p !== main) { const c = getComputedStyle(p), q = p.getBoundingClientRect(); if (Number(c.opacity) === 0 || q.width < 4 || q.height < 4) cache = /hidden|clip/.test(c.overflowX) || Number(c.opacity) === 0 || cache;
      if (p !== corps && /auto|scroll/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 1) defile = true;
      if (/hidden|clip/.test(c.overflowX) && (b.right > q.right + 1.5 || b.left < q.left - 1.5)) { rogne = p; if (b.left >= q.right - 1 || b.right <= q.left + 1) cache = true; }   // entièrement dehors : pas à l'écran (un double caché)
      if (/hidden|clip/.test(c.overflowY) && p !== corps && (b.top >= q.bottom - 1 || b.bottom <= q.top + 1)) cache = true;   // la seconde ligne cachée d'une rangée de Favoris : son double est montré dessous
      if (/hidden|clip/.test(c.overflowY) && p !== corps && !/auto|scroll/.test(c.overflowY) && (b.bottom > q.bottom + 4) && p.contains(e) && q.height < 200) rogne = rogne || (c.webkitLineClamp !== 'none' ? p : rogne); p = p.parentElement; }
    if (cache || defile) continue;
    const m = `« ${t.slice(0, 44)} » .${String(e.className || e.parentElement.className).slice(0, 24)}`;
    if (rogne && !aLui(t)) coupe.add(m);
    if (!rogne && b.right > bm.right + 1) dehors.add(m);
    const c = e.closest('.cels6 > *'); if (c && !rogne) cellules.push([c, b, t]);
  }
  // deux colonnes d'une même ligne : leurs textes ne se touchent pas
  for (let i = 0; i < cellules.length; i++) for (let j = i + 1; j < cellules.length && j < i + 14; j++) { const [c, a, t] = cellules[i], [d, b, u] = cellules[j]; if (c === d || c.parentElement !== d.parentElement) continue;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) recouvre.add(`colonnes « ${t} » / « ${u} »`); }
  for (const a of r.querySelectorAll('.tr6 > .art6')) { if (!a.getClientRects().length) continue; const b = [...a.querySelectorAll('.ti6, .ti')].filter((x) => x.getClientRects().length && x.clientWidth).pop(); if (b && b.clientWidth < 90 && b.clientHeight < 34) coupe.add(`le titre « ${net(b.textContent).slice(0, 24)} » n'a que ${b.clientWidth} px`); }
  // les commandes de la tête, des barres, des en-têtes de tableau
  for (const z of r.querySelectorAll('.tete6, .barre5, .th6r, .ge-pt31, .mz-c > header, .barre6')) { if (!z.getClientRects().length) continue;
    const L = [...z.querySelectorAll('button, a, select, input, h1, h3, .per6')].filter((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden' && !(x.closest('.th6r') && getComputedStyle(x.closest('.th6r')).opacity === '0') && !x.closest('[data-pl-pop], .cpt7, [role=dialog], details:not([open]) > :not(summary)'))
      .map((x) => [x, x.getBoundingClientRect()]).filter(([x, b]) => b.width > 3 && b.height > 3);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const [x, a] = L[i], [y, b] = L[j]; if (x.contains(y) || y.contains(x)) continue;
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1.5 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1.5) recouvre.add(`« ${net(x.textContent || x.getAttribute('aria-label') || x.className).slice(0, 26)} » / « ${net(y.textContent || y.getAttribute('aria-label') || y.className).slice(0, 26)} »`); }
    const roule = (x) => { for (let q = x.parentElement; q && q !== corps && q !== main; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowX) && q.scrollWidth > q.clientWidth + 1) return true; return false; };
    for (const [x, b] of L) if (b.right > bm.right + 1 && !roule(x)) dehors.add(`commande « ${net(x.textContent || x.getAttribute('aria-label') || '').slice(0, 26)} »`);
    if (z.matches('.mz-c > header')) { const q = z.getBoundingClientRect(); for (const [x, b] of L) if (x.closest('.mz-choix') && (b.top - q.top < 5 || q.bottom - b.bottom < 5)) recouvre.add(`« ${net(x.textContent)} » touche le bord de sa carte`); }
  }
  return { coupe: [...coupe].slice(0, 8), recouvre: [...recouvre].slice(0, 8), dehors: [...dehors].slice(0, 8) };
};

async function un(nav, langue, larg, onglet) {
  const T0 = Date.now(), tel = larg[0] < 600, abo = await vrmDe('plein'); let m = null; const L = lignesDe('plein', T0);
  const prix = ['49.95', '127.50', '1249.90', '35.00', '89.99']; (L[`harvest_${P.UID}_listings`].payload.items || []).forEach((x, i) => { const v = prix[i % 5]; if (x.price && typeof x.price === 'object') x.price.amount = v; else x.price = v; });
  m = await P.monde({ vrm: async (q) => (q.mode === 'abonnement' ? abo : m ? m.sv.vrm(q) : null), lignes: L, store: { vrmApparence: 'sombre', ...(onglet ? { vrmCarteOnglet: onglet } : {}), vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } } } });
  const t = await P.ouvrir(nav, m, { largeur: larg[0], hauteur: 900, mobile: tel, orion: false, scheme: 'dark', langue, robot: true, complet: true, images: (u) => basketSvg(u) });
  const donnees = JSON.stringify([L, abo, m.base && m.base.lignes]).toLowerCase().replace(/\\n|\\"/g, ' ').replace(/\s+/g, ' ') + ' shop_sophie julien_kicks tabac du port, vannes';
  try {
    await t.pg.evaluate((T0) => { const a = window.chrome.runtime.sendMessage; window.chrome.runtime.sendMessage = function (q, f, ...x) { if (!(q && q.action === 'carteListes') || typeof f !== 'function') return a.call(this, q, f, ...x);
      return a.call(this, q, (r) => { try { const A = ((r && r.annonces && r.annonces.toutes) || []).slice(0, 6); if (A.length > 1) { const ids = A.map((y) => String(y.id)); r.atelier = { v: 1, uid: r.compte.id, ids, i: 1, etat: 'cours', lanceLe: T0 - 12e5, espacement: { mode: 'fixe', min: 8, max: 8 }, options: { delai: 2 }, noms: Object.fromEntries(A.map((y) => [String(y.id), { titre: y.titre, num: y.num, photo: y.photo }])),
        paires: { [ids[0]]: { etape: 'planifiee', at: T0 - 18e4, du: Date.now() + 6e4, nouvelId: '11363188001' }, [ids[1]]: { etape: 'cours', at: T0 - 2e4 } }, eta: { n: 5, aujourdhui: 5, demain: 0, resteMs: 3.1e6, finLe: T0 + 3.1e6, calculeLe: T0 } }; } } catch (_) {} f(r); }); }; }, T0);
    await t.montrer(); await calme(t.pg);
    await t.pg.evaluate(() => { const b = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-vx-maj]'); if (b) b.click(); }); await t.pg.waitForTimeout(1500); await calme(t.pg);   // la série vient d'arriver : la pastille est là
    for (const w of larg) { await t.pg.setViewportSize({ width: w, height: 900 }); await calme(t.pg);
      for (const p of onglet ? [onglet] : PAGES) { const X = `${langue} ${w} · ${p}`;
        const vu = onglet || await t.pg.evaluate(async (p) => { const r = document.getElementById('vrm-badge').shadowRoot, b = () => [...r.querySelectorAll(`[data-onglet-b="${p}"]`)].find((x) => x.getClientRects().length && x.closest('.side6')); let x = b(); if (!x) { const q = r.querySelector('[data-vx-plus]'); if (q && q.getClientRects().length) { q.click(); await new Promise((f) => setTimeout(f, 200)); x = b(); } } if (!x) return false; x.click(); return true; }, p);
        if (!vu) { dit(false, `${X} : la page s'ouvre depuis le menu`, 'pas dans le menu'); await t.pg.evaluate(() => { const v = document.getElementById('vrm-badge').shadowRoot.querySelector('[data-vx-plus-voile]'); if (v) v.click(); }); continue; }
        await calme(t.pg);
        if (process.env.BANC_CAPTURES) { fs.mkdirSync(SORTIE, { recursive: true }); await t.pg.screenshot({ path: path.join(SORTIE, `${langue}-${w}-${p}.png`) }); }
        const v = await t.pg.evaluate(MESURE, donnees);
        dit(!v.coupe.length, `W1 ${X} : rien de coupé`, v.coupe); dit(!v.recouvre.length, `W2 ${X} : rien de recouvert`, v.recouvre); dit(!v.dehors.length, `W4 ${X} : rien ne dépasse`, v.dehors);
        if (p === 'annonces') { const q = await t.pg.evaluate(async () => { const r = document.getElementById('vrm-badge').shadowRoot, b = r.querySelector('.pl-b'); if (!b) return null; b.click(); await new Promise((f) => setTimeout(f, 400)); const x = r.querySelector('.pl-pop'), c = x && x.getBoundingClientRect(), cp = r.querySelector('.carte').getBoundingClientRect(); const o = c && [c.left - Math.max(0, cp.left), Math.min(innerWidth, cp.right) - c.right, innerHeight - c.bottom].map(Math.round); return o; });
          if (process.env.BANC_CAPTURES) await t.pg.screenshot({ path: path.join(SORTIE, `${langue}-${w}-pastille.png`) });
          dit(q && q.every((x) => x >= 0), `W3 ${X} : la fenêtre de la pastille tient dans l'écran`, JSON.stringify(q)); await t.pg.evaluate(() => { const b = document.getElementById('vrm-badge').shadowRoot; if (b.querySelector('.pl-pop')) b.querySelector('.pl-b').click(); }); await t.pg.waitForTimeout(150); }
      } }
    dit(!t.erreurs.length, `${langue} ${larg.join('/')} : aucune erreur de page`, t.erreurs.slice(0, 2));
  } catch (e) { dit(false, `${langue} ${larg.join('/')} : le parcours tient`, e.message); } finally { await t.fermer(); }
}
(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const file = []; for (const l of LA) for (const g of [LG.filter((x) => x < 600), LG.filter((x) => x >= 600)]) if (g.length) { if (PAGES.length) file.push([l, g]); if (FAV) file.push([l, g, 'favoris']); }   // Favoris n'est pas dans le menu : le panneau rouvert dessus
  await Promise.all(Array.from({ length: Math.min(4, file.length) }, async () => { while (file.length) await un(nav, ...file.shift()); }));
  await nav.close(); console.log(`\n${ko ? '❌' : '✅'} ext-largeurs : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})();
