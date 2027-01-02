// ════════════════════════════════════════════════════════════════════════════
//  BANC « TOUR VISUEL » (1er janv. 2027) — Julien veut l'affichage sans défaut : TOUS les écrans, à 390 tactile et 1512, clair et
//  sombre, avec un monde CHARGÉ (celui de clic-partout, INVENTÉ, plus des titres de 100 signes, un pseudo de 31 signes, des montants à
//  cinq chiffres) et un monde VIDE (rien de relié). À chaque écran, en haut puis plus bas (mesure de finition-ecrans) :
//    D rien ne déborde de côté · C aucun chevauchement (boutons, textes) · T cibles ≥ 44 px au doigt ;
//    K (coupé) aucun texte rogné SANS points de suspension : une ligne de texte dépasse la boîte qui la cache ;
//    P le pseudo de 31 signes est lisible EN ENTIER au téléphone (tous les écrans), coupé à ses « _ » seulement ;
//    X aucune erreur de page, aucun « NaN », « undefined », « null », « [object Object] » écrit.
//  `SHOTS=dossier` : une capture haute par écran (à REGARDER). `ECRANS=regex` `LARGEURS=390` `THEMES=sombre` `MONDES=charge` `BANC_DIST=…`
//  `BANC_SHARD=1/3`. Les défauts ACCEPTÉS (expliqués) sont dans `ADMIS`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const P = require('./design-passe.cjs'), C = require('./clic-partout.cjs'), F = require('./finition-ecrans.cjs');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number), THEMES = liste('THEMES', 'clair,sombre'), MONDES = liste('MONDES', 'charge,vide');
const FILTRE = process.env.ECRANS ? new RegExp(process.env.ECRANS) : null, OUT = process.env.SHOTS || '';
const [PART, SUR] = (process.env.BANC_SHARD || '1/1').split('/').map(Number);
const LONG = 'Baskets montantes en cuir retourné beige, édition limitée, semelle gomme, avec boîte, lacets, facture';
const PSEUDO = 'atelier_vintage_de_marie_claire';
// Le monde chargé : la même base, des valeurs LONGUES (un titre sur sept, un prix sur onze, un des trois comptes).
function charger(b0) {
  const b = { ...b0, accounts: JSON.parse(JSON.stringify(b0.accounts)), main: JSON.parse(JSON.stringify(b0.main)), rows: JSON.parse(JSON.stringify(b0.rows)) };
  const ancien = b.accounts[1] && b.accounts[1].login; let t = 0, p = 0;
  const voir = (o) => { if (!o || typeof o !== 'object') return; for (const [k, v] of Object.entries(o)) {
    if (typeof v === 'string') { if (ancien && v === ancien) o[k] = PSEUDO; else if ((k === 'title' || k === 'titre') && v.length > 12 && ++t % 7 === 3) o[k] = LONG; else if (k === 'amount' && Number(v) > 0 && ++p % 11 === 5) o[k] = '12345.67'; } else voir(v); } };
  voir(b.accounts); voir(b.main); voir(b.rows);
  return b;
}
const toucher = (sel) => async (o) => { const l = o.pg.locator(sel + ':visible').first(); await l.waitFor({ timeout: 12000 }); await (o.tel ? l.tap() : l.click()); await o.pg.waitForTimeout(1200); };
// Chaque rangée de Paramètres, lue dans la source (src/parametres/categories.js) : une rangée ajoutée demain est regardée aussi.
const REGLAGES = (() => { const t = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'parametres', 'categories.js'), 'utf8'); const l = (/LIENS_PROFONDS = \[([\s\S]*?)\n\];/.exec(t) || [])[1] || ''; return [...new Set([...l.replace(/\/\/.*$/gm, '').matchAll(/'([a-z-]+)'/g)].map((m) => m[1]))]; })();
// [nom, adresse, geste facultatif, mondes]
const ECRANS = [
  ['journee', 'journee'], ['menu', 'menu'], ['annonces', 'annonces'], ['annonces-ebay', 'annonces&site=ebay'], ['annonces-lbc', 'annonces&site=leboncoin'], ['annonces-vc', 'annonces&site=vestiaire'],
  ['republier', 'republier'], ['ventes', 'ventes'], ['ventes-vinted', 'ventes&site=vinted'], ['ventes-ebay', 'ventes&site=ebay'], ['ventes-lbc', 'ventes&site=leboncoin'], ['ventes-vc', 'ventes&site=vestiaire'],
  ['ebay-agent', 'plat_ebay&section=agent'], ['ebay-offres', 'plat_ebay&section=offres'], ['ebay-promo', 'plat_ebay&section=promo'], ['messages', 'messages'], ['messages-ebay', 'messages&site=ebay'],
  ['favoris', 'messages&site=vinted&vue=favoris'], ['achats', 'achats'], ['stock', 'garage'], ['stats', 'dashboard'], ['stats-prix', 'dashboard&section=prix'], ['argent', 'argent'], ['argent-declarer', 'argent_declarer'],
  ['compta', 'compta'], ['factures', 'compta&section=factures'], ['communaute', 'communaute'], ['comptes', 'vintedaccounts'], ['achats-masques', 'masques'], ['organisation', 'organisation'], ['emails', 'emails'],
  ['semaine', 'semaine'], ['automatisations', 'automatisations'], ['messites', 'messites'], ['premierspas', 'premierspas'], ['parrainage', 'parrainage'], ['extension', 'extension'], ['connexions', 'connexions'],
  ['serveur', 'serveur'], ['adistance', 'adistance'], ['ia', 'ia'], ['etiquetage', 'etiquetage'], ['administration', 'administration'], ['cloud', 'cloud'], ['stockvinted', 'stockvinted'], ['litiges', 'litiges'], ['trancher', 'trancher'], ['catalog', 'catalog'], ['sales', 'sales'],
  ['espace-vinted', 'espace_vinted'], ['espace-ebay', 'espace_ebay'],
  ['settings', 'settings'],
...REGLAGES.map((c) => ['reglage-' + c, 'settings&reglage=' + c, null, 'charge']),
  ...['route', 'retirer', 'confirmer', 'termines', 'retours', 'annules'].map((c) => ['achats-' + c, 'achats', toucher(`[data-av3-tuile="${c}"]`), 'charge']),
  ['fiche-article', 'journee', async (o) => { await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: '1203' }))); await o.pg.locator('[data-fiche-paire]').first().waitFor({ timeout: 12000 }); await o.pg.waitForTimeout(1200); }, 'charge'],
];
const ADMIS = [
  [/span\.dpb-e « [+−-]/, 'Achats au téléphone : « vs avant » passe exprès à la ligne cachée, l’écart (+12 325 €) reste entier (bande-montants)'],
];
// K : une ligne de texte rognée par une boîte qui cache (overflow hidden/clip), sans points de suspension ni coupe à N lignes.
const coupesNettes = () => {
  const out = []; const vh = innerHeight;
  for (const e of document.querySelectorAll('.vrm-main *, [role=dialog] *, nav *')) {
    if (e.closest('svg, [aria-hidden="true"], [inert], .vrm-sr-seul, .sr-only, .vrm-sr-only')) continue;
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const g = document.createRange(); g.selectNodeContents(e); const l = [...g.getClientRects()].filter((q) => q.width > 1 && q.height > 1); if (!l.length) continue;
    const L = Math.min(...l.map((q) => q.left)), R = Math.max(...l.map((q) => q.right)), f = parseFloat(getComputedStyle(e).fontSize), gros = f >= 28 ? f * 0.18 : 0, T = Math.min(...l.map((q) => q.top)) + gros, B = Math.max(...l.map((q) => q.bottom)) - gros;   // (un grand chiffre : son encre, pas l'interligne de sa police)
    if (B < 0 || T > vh) continue;
    for (let p = e; p && p !== document.body; p = p.parentElement) {
      const c = getComputedStyle(p), q = p.getBoundingClientRect(); if (c.position === 'fixed') break;
      if (c.textOverflow === 'ellipsis' || (c.webkitLineClamp && c.webkitLineClamp !== 'none')) break;
      if (q.width < 3 || q.height < 3) break;   // (repli fermé, texte de lecteur d'écran)
      const x = /hidden|clip/.test(c.overflowX) && (L < q.left - 2 || R > q.right + 2), y = /hidden|clip/.test(c.overflowY) && (T < q.top - 4 || B > q.bottom + 4) && T < q.bottom && B > q.top;
      if (/auto|scroll/.test(c.overflowX + c.overflowY)) break;
      if (x || y) { out.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ').slice(0, 2).join('.')} « ${e.textContent.trim().slice(0, 40)} » par .${String(p.className).split(' ').slice(0, 2).join('.')} (${x ? 'x ' + Math.round(Math.max(q.left - L, R - q.right)) : 'y ' + Math.round(Math.max(q.top - T, B - q.bottom))} px)`); break; }
    }
  }
  return [...new Set(out)];
};
// B : un texte ou un bouton posé à moins de 4 px du bord gauche ou droit de SA carte (un cadre ou un fond à elle, coins ronds), ou contre le bord
// de l'écran au téléphone — « collé » : la mesure que ni le débordement ni le chevauchement ne voient.
const colles = () => {
  const out = [], vw = innerWidth, vh = innerHeight;
  const peint = (c) => c && !/rgba\(\d+, \d+, \d+, 0\)|transparent|\/ 0\)/.test(c);
  const dessous = (p) => { for (let q = p.parentElement; q; q = q.parentElement) { const b = getComputedStyle(q).backgroundColor; if (peint(b)) return b; } return ''; };   // (une ligne de la couleur de sa carte n'est pas un cadre)
  for (const e of document.querySelectorAll('.vrm-main *, [role=dialog] *')) {
    if (e.closest('svg, [aria-hidden="true"], .sr-only, .vrm-sr, [inert], td, th')) continue;
    const t = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()); if (!t.length) continue;
    if (e.checkVisibility && !e.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
    const g = document.createRange(); g.selectNodeContents(t[0]); const r = g.getBoundingClientRect(); if (r.width < 4 || r.bottom < 0 || r.top > vh || r.left < -50 || r.right > vw + 50) continue;
    const f = getComputedStyle(e); if (f.clipPath !== 'none' || f.position === 'absolute') continue;
    if (vw < 600 && r.left >= 0 && r.left < 6) { out.push(`« ${e.textContent.trim().slice(0, 36)} » à ${Math.round(r.left)} px du bord de l'écran`); continue; }
    for (let p = e; p && !p.matches('.vrm-main, [role=dialog]'); p = p.parentElement) {
      const c = getComputedStyle(p), q = p.getBoundingClientRect();
      if (/auto|scroll/.test(c.overflowX)) break;
      if (c.display === 'inline' || q.width < 90 || q.height < 26 || parseFloat(c.borderTopLeftRadius) < 4) continue;
      const cadre = parseFloat(c.borderLeftWidth) > 0 && peint(c.borderLeftColor) && parseFloat(c.borderTopWidth) > 0;
      const fond = peint(c.backgroundColor) && c.backgroundColor !== dessous(p);
      if (!cadre && !fond) continue;
      const g1 = r.left - q.left, d1 = q.right - r.right;
      if ((g1 > -4 && g1 < 4) || (d1 > -4 && d1 < 4)) out.push(`« ${e.textContent.trim().slice(0, 36)} » à ${Math.round(Math.min(g1 > -4 ? g1 : 99, d1 > -4 ? d1 : 99))} px du bord de ${p.tagName.toLowerCase()}.${String(p.className).split(' ').slice(0, 2).join('.')}`);
      break;
    }
  }
  return [...new Set(out)];
};
const pseudoCoupe = (mot) => { const out = []; for (const e of document.querySelectorAll('.vrm-main *')) {
  const t = e.textContent.trim(); if (t !== mot || [...e.children].some((c) => c.tagName !== 'WBR') || !e.getClientRects().length) continue;
  for (let p = e, k = 0; p && k < 3; p = p.parentElement, k++) { const c = getComputedStyle(p); if (c.display !== 'inline' && /hidden|clip/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 1) { if (!e.closest('.ens-cpt')) out.push('tronqué dans ' + p.className); break; } }
  const g = document.createRange(), n = []; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); while (w.nextNode()) n.push(w.currentNode);
  for (const x of n) for (const m of x.data.matchAll(/[^_]+/g)) { g.setStart(x, m.index); g.setEnd(x, m.index + m[0].length); if (new Set([...g.getClientRects()].map((r) => Math.round(r.top))).size > 1) out.push(`« ${m[0]} » coupé dans ${e.className}`); } }
  return [...new Set(out)]; };
const motsInterdits = () => { const t = [...document.querySelectorAll('.vrm-main, [role=dialog]')].map((e) => e.innerText).join('\n'); return [...new Set(t.match(/.{0,25}(\bNaN\b|\bundefined\b|\[object Object\]|Invalid Date|\bnull\b).{0,15}/g) || [])]; };
const defiler = (pg, y) => pg.evaluate((y) => { const l = [document.scrollingElement, ...document.querySelectorAll('.vrm-main, .vrm-main *, [role=dialog] *')].filter((e) => e && e.scrollHeight > e.clientHeight + 40 && e.clientHeight > innerHeight * 0.5 && (e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowY))); const d = l[l.length - 1]; if (!d) return false; const a = d.scrollTop; d.scrollTop = y; return Math.abs(d.scrollTop - a) > 20; }, y);

module.exports = { coupesNettes, colles, motsInterdits };   // les mêmes mesures pour nouveau-client-visuel.cjs
if (require.main === module) (async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  await new Promise((ok) => P.srv.listen(P.PORT, ok));
  const lancer = () => P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  let nav = await lancer(), v = 0, r = 0, k = 0; const rouges = [];
  const BASES = {}; const baseDe = (m) => BASES[m] || (BASES[m] = m === 'vide' ? C.base('vide') : charger(C.base('')));
  const dit = (ok, quoi, d) => { if (ok) { v++; return; } r++; rouges.push(quoi); console.log('❌', quoi, '—', (Array.isArray(d) ? d.slice(0, 6).join(' · ') : String(d)).slice(0, 900)); };
  for (const monde of MONDES) for (const W of LARGEURS) for (const t of THEMES) for (const [nom, tab, geste, seul] of ECRANS) {
    if (FILTRE && !FILTRE.test(nom)) continue; if (seul && seul !== monde) continue; if (k++ % SUR !== PART - 1) continue;
    const tag = `${nom}-${monde}-${W}-${t}`; let o;
    try {
      if (!nav.isConnected()) nav = await lancer();
      o = await P.ouvrir(nav, { W, sombre: t === 'sombre', b: baseDe(monde), url: '/?tab=' + tab, api: require('./_base-messages-stock.cjs').apiVolume });
      await P.pret(o.pg); await C.attendreCharge(o.pg);
      if (geste) await geste(o);
      const vu = { D: new Set(), C: new Set(), T: new Set(), K: new Set(), X: new Set(), B: new Set(), P: new Set() };
      for (let pas = 0; pas < 3; pas++) {
        if (pas) { if (!(await defiler(o.pg, pas === 1 ? 620 : 1e6))) break; await o.pg.waitForTimeout(600); }
        const m = await o.pg.evaluate(F.mesurerPage, { tactile: o.tel, zone: ['.vrm-main', '[role=dialog]', '.vrm-hdr', 'nav[data-n-onglets]', '[data-n-laterale]'], surveilles: [], vraieBoite: true });
        if (!pas) dit(m.racines > 0, `${tag} : l'écran est rendu`, 'rien');
        if (m.debordePage) vu.D.add(m.debordePage); m.deborde.forEach((x) => vu.D.add(x)); m.chevauche.forEach((x) => vu.C.add(x)); if (o.tel) m.cibles.forEach((x) => vu.T.add(x));
        (await o.pg.evaluate(coupesNettes)).forEach((x) => vu.K.add(x)); (await o.pg.evaluate(colles)).forEach((x) => vu.B.add(x)); if (o.tel && monde === 'charge') (await o.pg.evaluate(pseudoCoupe, PSEUDO)).forEach((x) => vu.P.add(x));
        (await o.pg.evaluate(motsInterdits)).forEach((x) => vu.X.add(x));
      }
      o.erreurs.filter((e) => !/ResizeObserver|WebSocket/.test(e)).forEach((x) => vu.X.add(x));
      const net = (s) => [...s].filter((x) => !ADMIS.some(([re]) => re.test(tag + ' ' + x)));
      dit(!net(vu.D).length, `${tag} D déborde`, net(vu.D)); dit(!net(vu.C).length, `${tag} C se chevauche`, net(vu.C)); if (o.tel) dit(!net(vu.T).length, `${tag} T cible < 44`, net(vu.T));
      dit(!net(vu.K).length, `${tag} K texte rogné`, net(vu.K)); dit(!net(vu.B).length, `${tag} B collé au bord`, net(vu.B)); if (o.tel && nom === 'annonces' && monde === 'charge') {
          // La rangée d'Annonces est dense (une ligne de détail, hauteur fixe) : un nom trop long y est abrégé, et la fiche qu'elle ouvre l'écrit EN ENTIER.
          await defiler(o.pg, 0); const r = o.pg.locator('.vrm-main [data-ens-compte]').filter({ hasText: PSEUDO }).filter({ visible: true }).first();
          const la = await r.waitFor({ timeout: 4000 }).then(() => true, () => false);
          if (la) { await r.evaluate((e) => e.closest('.n-ar, .g3, li').querySelector('.n-ar-ouvrir').click()); await o.pg.waitForTimeout(1500); const f = await o.pg.evaluate((m) => [...document.querySelectorAll('[role=dialog], .n-fiche, .vrm-main')].some((d) => d.checkVisibility() && /[Pp]ublier|N° ?\d/.test(d.innerText) && [...d.querySelectorAll('*')].some((e) => e.textContent.trim() === m && !e.closest('.ens-cpt') && e.checkVisibility() && e.scrollWidth <= e.clientWidth + 1)), PSEUDO); dit(f, `${tag} P la fiche dit le pseudo en entier`, 'pas lu'); } else dit(false, `${tag} P une rangée au pseudo long est là`); }
        if (o.tel) dit(!net(vu.P).length, `${tag} P pseudo coupé`, net(vu.P)); dit(!net(vu.X).length, `${tag} X erreur`, net(vu.X));
      if (OUT) { await defiler(o.pg, 0); await o.pg.setViewportSize({ width: W, height: W < 600 ? 1900 : 1500 }); await o.pg.waitForTimeout(700); await o.pg.screenshot({ path: path.join(OUT, tag + '.png') }); }
    } catch (e) { dit(false, `${tag} : l'écran s'ouvre`, String(e && e.message || e).split('\n')[0]); } finally { if (o) await o.ctx.close().catch(() => {}); }
  }
  await nav.close().catch(() => {}); P.srv.close();
  console.log(`\n${v} ✅ · ${r} ❌`); process.exitCode = r ? 1 : 0;
})();
