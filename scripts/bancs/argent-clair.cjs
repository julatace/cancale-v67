require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ARGENT CLAIR (3 déc., lot argent-clair) — docs/passation/2026-12-03-argent-clair.md
//      npm run build && BANC_PORT=4798 node scripts/bancs/argent-clair.cjs
//  Julien : « c'est pas du tout clair […] une vraie évolution par mois avec l'argent qu'on a reçu et l'argent qu'on a
//  généré […] je ne sais pas du tout quoi déclarer ». Base INVENTÉE (`volume` d'aujourdhui-propre), 390 tactile et 1512,
//  clair et sombre. On juge la RÈGLE (data-*, boîtes rendues, couleurs calculées) :
//    H  en tête d'Argent (Mois) : le bloc `[data-ard]` est le PREMIER bloc visible de la partie, son chiffre
//       (`[data-ard-chiffre]`) tient dans le premier écran (≤ 50 % de 844 px à 390) ; le mois proposé est le dernier
//       mois FINI ; le chiffre n'écrit jamais « au moins 0 » ni « 0,00 € » quand il n'est pas su ;
//    G  le graphique : douze mois, deux séries (Reçu, Vendu) et leur légende, une vue tableau ; toucher un mois le choisit
//       (le titre du détail suit) ;
//    T  chaque bouton du bloc fait au moins 44 px de haut (cible au doigt) et a un nom accessible ;
//    C  ni orange, ni ambre, ni bleu, ni violet ; la page ne déborde pas ; aucune erreur JS ; jamais « encaissé ».
//  `SHOTS=dossier` garde les captures (regarde-les) ; `BANC_DIST=…` juge un autre build (le code d'avant doit rougir).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const P = require('./design-passe.cjs');
const { baseVolume } = require('./aujourdhui-propre.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-argent-clair');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const TAILLES = liste('TAILLES', '390,1512'), THEMES = liste('THEMES', 'clair,sombre');
const DSF = Number(process.env.DSF) || 2;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } return c; };

async function calme(pg) {
  let avant = '', egaux = 0;
  for (let k = 0; k < 18 && egaux < 2; k++) { await pg.waitForTimeout(1200); const s = await pg.evaluate(() => { const e = document.querySelector('.vrm-main'); return e ? e.innerText : ''; }); if (s && s === avant) egaux++; else egaux = 0; avant = s; }
  await pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {});
  await pg.waitForTimeout(400);
}

const MESURE = () => {
  const vu = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || x.hidden) return false; } return true; };
  const rgb = (s) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(s || ''); return m && (m[4] == null || +m[4] > 0.15) ? [+m[1], +m[2], +m[3]] : null; };
  const famille = (c) => { if (!c) return ''; const [r, g, b] = c.map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; const l = (mx + mn) / 2; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0; if (d) { if (mx === r) h = 60 * (((g - b) / d) % 6); else if (mx === g) h = 60 * ((b - r) / d + 2); else h = 60 * ((r - g) / d + 4); } if (h < 0) h += 360;
    if (s < 0.35 || l < 0.12 || l > 0.94) return ''; if (h >= 18 && h < 50) return 'orange/ambre'; if (h >= 195 && h < 255) return 'bleu'; if (h >= 255 && h < 320) return 'violet'; return ''; };
  const B = document.querySelector('[data-ard]');
  const partie = document.querySelector('[data-argent-vue="resume"]');
  const r = { existe: !!B, vu: vu(B) };
  if (!B) return r;
  const premier = partie ? [...partie.children].find(vu) : null;
  r.premier = !!(premier && (premier === B || premier.contains(B)));
  const ch = B.querySelector('[data-ard-chiffre]');
  r.chiffreBas = ch ? Math.round(ch.getBoundingClientRect().bottom + window.scrollY) : null;
  r.chiffreTexte = ch ? ch.innerText.trim() : '';
  r.choisi = B.getAttribute('data-ard-choisi');
  r.etat = (B.querySelector('[data-ard-etat]') || { getAttribute: () => '' }).getAttribute('data-ard-etat');
  const g = B.querySelector('[data-ard-graphe]');
  r.mois = g ? g.querySelectorAll('[data-ard-groupe]').length : 0;
  r.legende = g ? [...g.querySelectorAll('.n-ard-legende [data-ard-serie]')].map((x) => x.getAttribute('data-ard-serie')) : [];
  r.tableau = g ? g.querySelectorAll('[data-ard-tableau] tbody tr').length : 0;
  r.barresRecu = g ? g.querySelectorAll('rect[data-ard-serie="recu"]').length : 0;
  r.barresVendu = g ? g.querySelectorAll('rect[data-ard-serie="vendu"]').length : 0;
  const cib = g ? [...g.querySelectorAll('[data-ard-mois-bouton]')].map((b) => b.getBoundingClientRect()) : [];
  const zone = g ? g.querySelector('svg') : null, rz = zone ? zone.getBoundingClientRect() : null;
  r.cibles = { n: cib.length, hauts: [...new Set(cib.map((x) => Math.round(x.top)))].length, gauches: [...new Set(cib.map((x) => Math.round(x.left)))].length,
    dansLeGraphe: !!rz && cib.every((x) => x.left >= rz.left - 1 && x.right <= rz.right + 1),
    css: (() => { const c = g && g.querySelector('.n-ard-cibles'); if (!c) return null; const cs = getComputedStyle(c); const reg = []; const vis = (L) => { for (const x of L) { try { if (x.cssRules && !x.selectorText) vis(x.cssRules); else if (x.selectorText && x.style.display && c.matches(x.selectorText)) reg.push(x.selectorText.slice(-120) + ' => ' + x.style.display + (x.style.getPropertyPriority('display') ? '!' : '')); } catch (e) {} } }; for (const sh of document.styleSheets) { try { vis(sh.cssRules); } catch (e) {} } const rc = c.getBoundingClientRect(); return cs.display + ' ' + Math.round(rc.left) + '-' + Math.round(rc.right) + ' svg ' + (rz ? Math.round(rz.left) + '-' + Math.round(rz.right) : '?') + ' pad ' + cs.paddingLeft + '/' + cs.paddingRight + ' bouton ' + (() => { const b = c.querySelector('button'); if (!b) return '?'; const q = getComputedStyle(b); return q.position + ' ' + q.width + ' min ' + q.minWidth + ' pad ' + q.paddingLeft; })() + ' | ' + reg.join(' || '); })() };
  r.petits = [...B.querySelectorAll('button, summary')].filter(vu).filter((b) => b.getBoundingClientRect().height < 43.5).map((b) => (b.getAttribute('aria-label') || b.innerText || '').trim().slice(0, 30)).slice(0, 6);
  r.sansNom = [...B.querySelectorAll('button')].filter(vu).filter((b) => !((b.getAttribute('aria-label') || b.innerText || '').trim())).length;
  const interdits = [];
  for (const e of B.querySelectorAll('*')) { if (!vu(e) || e.closest('svg')) continue; const aTexte = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); const cs = getComputedStyle(e);
    for (const f of [aTexte ? famille(rgb(cs.color)) : '', famille(rgb(cs.backgroundColor))]) if (f) interdits.push(f + ' : ' + (e.innerText || e.className || '').toString().slice(0, 30)); }
  for (const e of B.querySelectorAll('svg rect[data-ard-serie]')) { const f = famille(rgb(getComputedStyle(e).fill)); if (f) interdits.push(f + ' : barre'); }
  r.interdits = [...new Set(interdits)].slice(0, 8);
  r.encaisse = /encaiss/i.test(B.innerText);
  r.deborde = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
  return r;
};

const DECLARER = () => {
  const vu = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false; for (let x = e; x; x = x.parentElement) { const cs = getComputedStyle(x); if (cs.display === 'none' || cs.visibility === 'hidden' || x.hidden) return false; } return true; };
  const rgb = (s) => { const m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(s || ''); return m && (m[4] == null || +m[4] > 0.15) ? [+m[1], +m[2], +m[3]] : null; };
  const famille = (c) => { if (!c) return ''; const [r, g, b] = c.map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; const l = (mx + mn) / 2; const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0; if (d) { if (mx === r) h = 60 * (((g - b) / d) % 6); else if (mx === g) h = 60 * ((b - r) / d + 2); else h = 60 * ((r - g) / d + 4); } if (h < 0) h += 360;
    if (s < 0.35 || l < 0.12 || l > 0.94) return ''; if (h >= 18 && h < 50) return 'orange/ambre'; if (h >= 195 && h < 255) return 'bleu'; if (h >= 255 && h < 320) return 'violet'; return ''; };
  const P = document.querySelector('[data-argent-vue="declarer"]');
  const r = { premierArd: false, pastilles: [], contours: [], pleins: 0, doubles: [], interdits: [] };
  if (!P) return r;
  const A = P.querySelector('[data-ard]');
  const autres = [...P.querySelectorAll('[data-cloture-annee], .vrm-compta-carte, .vrm-mb')].filter((e) => vu(e) && !(A && (A.contains(e) || e.contains(A))));
  r.premierArd = !!(A && vu(A) && autres.every((e) => e.getBoundingClientRect().top >= A.getBoundingClientRect().top));
  r.limite = A ? (A.querySelector('[data-ard-limite]') || { getAttribute: () => null }).getAttribute('data-ard-limite') : null;
  const C = P.querySelector('[data-cloture-annee]');
  if (C) {
    for (const e of C.querySelectorAll('*')) {
      if (!vu(e) || e.closest('details:not([open])')) continue;
      const cs = getComputedStyle(e), t = (e.innerText || '').trim();
      const pastille = parseFloat(cs.borderRadius) >= 8 && e.children.length === 0 && t && t.length < 40 && e.getBoundingClientRect().height < 30 && (rgb(cs.backgroundColor) || parseFloat(cs.borderTopWidth) > 0);
      if (pastille) r.pastilles.push(t);
      if (e.tagName === 'BUTTON' && parseFloat(cs.borderTopWidth) > 0 && cs.borderTopStyle !== 'none' && rgb(cs.borderTopColor)) r.contours.push(t.slice(0, 30));
    }
    const montants = (C.innerText.match(/\d[\d\u202f\u00a0 ]*,\d\d\s?€|\d[\d\u202f\u00a0 ]{2,}\s?€/g) || []).map((x) => x.replace(/[\s\u202f\u00a0]/g, ''));
    const vus = {}; for (const x of montants) vus[x] = (vus[x] || 0) + 1;
    r.doubles = Object.keys(vus).filter((k) => vus[k] > 1 && !/^0(,00)?€$/.test(k));
  }
  const pl = [...P.querySelectorAll('button')].filter(vu).filter((b) => b.matches('.sb-btn-plein, [data-n-variante="plein"]'));
  r.pleins = pl.length; r.nomsPleins = pl.map((b) => (b.innerText || '').trim().slice(0, 30));
  for (const e of P.querySelectorAll('*')) { if (!vu(e)) continue; const cs = getComputedStyle(e); for (const c of [cs.color, cs.backgroundColor, cs.borderTopColor, cs.fill]) { const f = famille(rgb(c)); if (f) { r.interdits.push(f + ' ' + (e.className || e.tagName).toString().slice(0, 40)); break; } } }
  r.interdits = [...new Set(r.interdits)].slice(0, 6);
  return r;
};

async function unTour(nav, taille, sombre) {
  const W = Number(taille) < 600 ? 390 : 1512;
  const ou = `${W} ${sombre ? 'sombre' : 'clair'}`;
  // Un micro-entrepreneur au rythme mensuel (SES réponses, inventées) : le mois à déclarer a sa date limite et « J'ai déclaré ».
  const b = baseVolume(); if (process.env.MICRO !== '0') { const main = b.main && b.main[0]; if (main) { main.data.vinted_regime = 'micro'; main.data.vinted_urssaf_freq = 'mensuel'; } }
  const { ctx, pg, erreurs } = await P.ouvrir(nav, { W, sombre, b, url: '/?tab=ventes', dsf: DSF });
  try {
    await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {});
    await calme(pg);   // Ventes publie la ligne du CA déclaré (vinted_urssaf_mois)
    await pg.goto(`http://localhost:${P.PORT}/?tab=argent`, { waitUntil: 'domcontentloaded' });
    await calme(pg);
    const m = await pg.evaluate(MESURE);
    const attendu = await pg.evaluate(() => { const d = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Paris' })); d.setDate(1); d.setMonth(d.getMonth() - 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; });
    dit(m.existe && m.vu, `H ${ou} : le bloc « ce que je déclare » est rendu`, m);
    if (m.existe) {
      dit(m.premier, `H ${ou} : c'est le premier bloc de la page Argent`);
      if (W === 390) dit(m.chiffreBas != null && m.chiffreBas <= 844 * 0.5 + 80, `H ${ou} : le chiffre est dans le premier écran (bas à ${m.chiffreBas} px)`);
      dit(m.choisi === attendu, `H ${ou} : le mois proposé est le dernier mois fini (${m.choisi})`, attendu);
      dit(!/au moins\s*0[,.]00/i.test(m.chiffreTexte) && !(m.etat !== 'lu' && /0[,.]00/.test(m.chiffreTexte)), `H ${ou} : ni « au moins 0 », ni 0 € pour un « pas su » (« ${m.chiffreTexte} »)`);
      dit(m.mois === 12 && m.tableau === 12, `G ${ou} : douze mois, et leur vue tableau`, m);
      dit(m.legende.join(',') === 'recu,vendu', `G ${ou} : deux séries légendées (Reçu, Vendu)`, m.legende);
      dit(m.cibles.n === 12 && m.cibles.hauts === 1 && m.cibles.gauches === 12 && m.cibles.dansLeGraphe, `G ${ou} : les douze mois en une rangée sous les barres`, m.cibles);
      dit(m.barresRecu + m.barresVendu > 0, `G ${ou} : des barres sont dessinées (reçu ${m.barresRecu}, vendu ${m.barresVendu})`);
      dit(!m.petits.length, `T ${ou} : chaque bouton fait 44 px au moins`, m.petits);
      dit(!m.sansNom, `T ${ou} : chaque bouton a un nom`);
      dit(!m.interdits.length, `C ${ou} : ni orange, ni ambre, ni bleu, ni violet`, m.interdits);
      dit(!m.encaisse, `C ${ou} : jamais « encaissé »`);
      await pg.evaluate(() => window.scrollTo(0, 0));
      const h = await pg.evaluate(() => { const b = document.querySelector('[data-ard]'); return b ? Math.ceil(b.getBoundingClientRect().bottom + window.scrollY + 24) : 900; });
      await pg.setViewportSize({ width: W, height: Math.min(Math.max(h, W < 600 ? 844 : 950), 4000) }); await pg.waitForTimeout(600);
      await pg.screenshot({ path: path.join(SHOTS, `argent-clair-${W}-${sombre ? 'sombre' : 'clair'}.png`) });
      await pg.setViewportSize({ width: W, height: W < 600 ? 844 : 950 });
      // Toucher un autre mois : il devient le mois choisi, le détail suit.
      const autre = await pg.evaluate(() => { const b = [...document.querySelector('[data-ard]').querySelectorAll('[data-ard-mois-bouton]')]; const x = b[b.length - 4]; if (x) { x.click(); return x.getAttribute('data-ard-mois-bouton'); } return null; });
      await pg.waitForTimeout(500);
      const apres = await pg.evaluate(() => { const b = document.querySelector('[data-ard]'); const d = document.querySelector('[data-ard-detail]'); return { choisi: b && b.getAttribute('data-ard-choisi'), detail: d && d.getAttribute('data-ard-detail') }; });
      dit(autre && apres.choisi === autre && apres.detail === autre, `G ${ou} : toucher ${autre} le choisit, le détail suit`, apres);
    }
    // L'onglet « Déclarer » (3 déc., Julien : « améliore ça c'est moche ») : capture pleine page + la règle.
    await pg.evaluate(() => { window.scrollTo(0, 0); window.dispatchEvent(new CustomEvent('vrm:argent-vue', { detail: 'declarer' })); });
    await pg.waitForTimeout(1500);
    const D = await pg.evaluate(DECLARER);
    if (process.env.DECLARER_AVANT !== '1') {
      dit(D.premierArd, `D ${ou} : « Déclarer » s'ouvre sur le chiffre du mois à déclarer`, D);
      dit(!D.pastilles.length, `D ${ou} : aucune pastille d'état ni de couverture dans « Clôturer »`, D.pastilles);
      dit(!D.contours.length, `D ${ou} : aucun bouton à contour dans « Clôturer »`, D.contours);
      dit(D.pleins <= 1, `D ${ou} : un bouton plein au plus`, D.nomsPleins);
      dit(!D.doubles.length, `D ${ou} : le même montant n'est pas écrit deux fois dans « Clôturer »`, D.doubles);
      dit(!D.interdits.length, `D ${ou} : ni orange, ni ambre, ni bleu, ni violet`, D.interdits);
      if (process.env.MICRO !== '0') dit(!!D.limite, `D ${ou} : micro mensuel ⇒ le mois à déclarer dit sa date limite`, D);
    }
    {
      const h = await pg.evaluate(() => { const b = document.querySelector('[data-argent-vue="declarer"]'); return b ? Math.ceil(b.getBoundingClientRect().bottom + window.scrollY + 24) : 900; });
      await pg.setViewportSize({ width: W, height: Math.min(Math.max(h, W < 600 ? 844 : 950), 6000) }); await pg.waitForTimeout(600);
      await pg.screenshot({ path: path.join(SHOTS, `argent-declarer-${W}-${sombre ? 'sombre' : 'clair'}${process.env.DECLARER_AVANT === '1' ? '-avant' : ''}.png`) });
      await pg.setViewportSize({ width: W, height: W < 600 ? 844 : 950 });
    }
    dit(!m.deborde, `C ${ou} : la page ne déborde pas en largeur`);
    dit(!erreurs.length, `C ${ou} : aucune erreur JS`, erreurs);
  } catch (e) { dit(false, `${ou} : le contrôle est allé au bout`, String(e && e.stack || e).slice(0, 500)); }
  await ctx.close();
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try { for (const taille of TAILLES) for (const t of THEMES) await unTour(nav, taille, t === 'sombre'); }
  catch (e) { ko++; console.log('  ❌ le banc s’est arrêté : ' + String(e && e.stack || e).slice(0, 1200)); }
  await nav.close(); P.srv.close();
  console.log(`\n${ko ? '❌' : '✅'} argent-clair : ${ok} verts, ${ko} rouges — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
