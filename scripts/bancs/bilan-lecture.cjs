// ═════════════════════════════════════════════════════════════════
//  BANC « AJOUTÉ À VRM » ET LA LECTURE VUE (8 déc., ext. 5.584 `bilanlecture`)
//
//  Julien : « on doit voir en pop up les informations ajoutées à VRM afin de voir s'il y a des anomalies » ; « sur Kops on doit
//  voir une animation qui prend toutes les infos de Kops et qui vont dans l'extension ». Le VRAI vrm-bilan.js dans une FAUSSE
//  page de l'outil (kops.gg/purchases, tout est inventé), piloté par le message que le fond envoie (forme de
//  background.js <bilan-lecture>) ; le VRAI popup.js pour le panneau. L'ombre est fermée : on lit les data-* de l'hôte.
//   B1  rien ne bloque la page : pendant l'animation, un clic sur une rangée arrive à la page
//   B2  chaque rangée lue (identité exacte : lien, texte, photo) reçoit son contour ; les écartées la marque neutre
//   B3  le compteur monte jusqu'au nombre lu ; la pastille devient la carte (anomalies comptées, « Voir dans VRM » → Achats)
//   B4  « prefers-reduced-motion » ⇒ aucun jeton ne bouge, les contours et le compteur restent
//   B5  une passe identique (`montrer: false`) ⇒ aucune carte
//   B6  le panneau (popup.js) montre le dernier bilan par source
//  Captures 390 et 1512 px dans `captures/bilan-lecture` ; `BILAN_VIDEO=1` ⇒ la vidéo de 10 s (1512 px, échelle 2) et son GIF.
//  `BANC_EXT=<arbre d'avant>/vinted-sync-extension` ⇒ rouge attendu (5.583 : vrm-bilan.js n'existe pas).
// ═════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), cp = require('child_process');
let pw; try { require('./_porte-banc.cjs'); pw = require('playwright'); } catch (_) { pw = require(path.join(process.env.PW_RACINE || '/home/user/cancale-v67', 'node_modules', 'playwright')); }
const RACINE = path.join(__dirname, '..', '..');
const EXT = process.env.BANC_EXT || path.join(RACINE, 'vinted-sync-extension');
const SORTIE = process.env.BANC_CAPTURES ? path.join(process.env.BANC_CAPTURES, 'bilan-lecture') : path.join(__dirname, 'captures', 'bilan-lecture');
fs.mkdirSync(SORTIE, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };
const BILAN = lire('vrm-bilan.js');

// ── La fausse page de l'outil (valeurs inventées) ──
const MODELES = ['Air Max 90', 'Samba OG', 'Gel-Kayano 14', '550 White', 'Campus 00s', 'XT-6', 'Dunk Low', 'Superstar', 'Club C 85', 'Old Skool'];
const ACHATS = MODELES.map((m, i) => ({ tx: String(9100000101 + i), item: String(8100000101 + i), titre: m, compte: 'acheteur_banc_' + (1 + (i % 2)), prix: (22 + i * 3).toFixed(2).replace('.', ',') + ' €', statut: ['En livraison', 'À retirer', 'Terminée'][i % 3] }));
const ECARTES = [{ tx: '9100000201', titre: 'Vente — pas un achat', raison: 'vente', prix: '40,00 €' }, { tx: '9100000202', titre: 'Paire payée en livres', raison: 'autre-devise', prix: '£30.00' }];
const COULEURS = ['#c9d3dd', '#d8cfc4', '#cfd8cb', '#d6cbd6', '#cbd4d8', '#ddd3c4', '#c4cfdd', '#d3dccb', '#dccbcb', '#cbcfdc', '#d0d0d0', '#d8d8c8'];
const photo = (tx) => `https://img.banc.invalid/${tx}.svg`;
const PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kops (banc)</title>
<style>body{margin:0;font:14px/1.4 system-ui,-apple-system,sans-serif;background:#f6f7f9;color:#1b1e24}header{display:flex;align-items:center;gap:12px;padding:14px 20px;background:#fff;border-bottom:1px solid #e3e5e9}
header b{font-size:18px}.lay{display:flex;gap:20px;padding:20px}aside{width:220px;flex:none;background:#fff;border:1px solid #e3e5e9;border-radius:12px;padding:12px}aside h3{margin:0 0 8px;font-size:13px;color:#667}
aside div{padding:6px 4px;border-top:1px solid #f0f1f3;font-size:13px;display:flex;justify-content:space-between}main{flex:1;min-width:0}h1{margin:0 0 12px;font-size:22px}
table{width:100%;border-collapse:separate;border-spacing:0 6px}tr{background:#fff}td{padding:8px 10px;border-top:1px solid #e9ebee;border-bottom:1px solid #e9ebee}td:first-child{border-left:1px solid #e9ebee;border-radius:10px 0 0 10px;width:46px}
td:last-child{border-right:1px solid #e9ebee;border-radius:0 10px 10px 0}td img{width:40px;height:40px;border-radius:8px;display:block}a{color:#3355aa;text-decoration:none}.s{color:#667;font-size:12px}
@media (max-width:700px){aside{display:none}.lay{padding:12px}td:nth-child(4),td:nth-child(5){display:none}}</style></head><body>
<header><b>Kops</b><span class="s">Achats · comptes d'achat</span></header><div class="lay"><aside><h3>Comptes (7)</h3>${Array.from({ length: 7 }, (_, i) => `<div><span>acheteur_banc_${i + 1}</span><span class="s">${i < 2 ? (i ? 5 : 5) : 0}</span></div>`).join('')}</aside>
<main><h1>Achats</h1><table><tbody>
${ACHATS.map((a) => `<tr><td><img src="${photo(a.tx)}" alt=""></td><td><a href="/purchases/${a.tx}" data-rangee="${a.tx}">${a.titre}</a><div class="s">#${a.tx}</div></td><td>${a.compte}</td><td>${a.prix}</td><td>${a.statut}</td></tr>`).join('\n')}
${ECARTES.map((a) => `<tr><td><img src="${photo(a.tx)}" alt=""></td><td><a href="/purchases/${a.tx}" data-rangee="${a.tx}">${a.titre}</a><div class="s">#${a.tx}</div></td><td>acheteur_banc_1</td><td>${a.prix}</td><td>—</td></tr>`).join('\n')}
</tbody></table></main></div><script>window.__clics=0;document.addEventListener('click',(e)=>{if(e.target.closest('a[data-rangee]')){e.preventDefault();window.__clics++;}});</script></body></html>`;
const SVG = (tx) => { const i = Number(String(tx).slice(-2)) % COULEURS.length; return `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="${COULEURS[i]}"/><path d="M14 52c10-2 18-10 26-10s16 6 26 6v8H14z" fill="#3D4B5B" opacity=".55"/></svg>`; };
const VRM_PAGE = `<!doctype html><html><head><meta charset="utf-8"><title>VRM · Achats (banc)</title><style>body{margin:0;font:15px system-ui;background:#1C1C20;color:#F4F4F5}main{padding:32px 40px}h1{font-size:30px;margin:0 0 18px}
div.r{background:#2A2A2F;border-radius:12px;padding:12px 16px;margin:0 0 8px;display:flex;justify-content:space-between}span.k{color:#A9B7C6;font-size:12px}</style></head><body><main><h1>Achats</h1>
${ACHATS.slice(0, 9).map((a) => `<div class="r"><span>${a.titre} <span class="k">via Kops · ${a.compte}</span></span><span>${a.prix}</span></div>`).join('')}</main></body></html>`;

// Le message du fond (forme de background.js <bilan-lecture>) : les 10 achats écrits (9 nouveaux, 1 mis à jour), 2 écartés.
const LIGNES = ACHATS.map((a, i) => ({ v: i === 3 ? 'maj' : 'nouveau', tx: a.tx, items: [a.item], photo: photo(a.tx) })).concat(ECARTES.map((e) => ({ v: 'ecarte', tx: e.tx, raison: e.raison })));
const BIL = (o) => Object.assign({ source: 't3', compte: '', vue: 'achats', lus: 10, nouveaux: { achats: 9 }, maj: 1, comptes: 7, comptesZero: 5, ecartes: { vente: 1, 'autre-devise': 1 },
  anomalies: [{ code: 'ecartes', n: 2 }, { code: 'prix-non-pose', n: 1 }], pasSu: '', at: Date.now(), premier: true, montrer: true }, o || {});
const FAUX_CHROME = `(() => {
  const ec = []; window.__ouvert = [];
  window.chrome = { runtime: { id: 'banc', lastError: null, onMessage: { addListener: (f) => ec.push(f) }, sendMessage: (m, cb) => { if (cb) cb(undefined); } }, i18n: { getUILanguage: () => 'fr' } };
  window.__envoyer = (m) => { for (const f of ec) f(m, { id: 'banc' }); };
  window.open = (u) => { window.__ouvert.push(String(u)); if (window.__allerVrm) setTimeout(() => { location.href = String(u); }, 250); return null; };
})();`;

async function ouvrir(nav, { largeur = 1512, hauteur = 900, theme = 'light', mouvement = 'no-preference', echelle = 1, video = null } = {}) {
  const ctx = await nav.newContext(Object.assign({ viewport: { width: largeur, height: hauteur }, colorScheme: theme, reducedMotion: mouvement, deviceScaleFactor: echelle }, video ? { recordVideo: { dir: video, size: { width: largeur * echelle, height: hauteur * echelle } } } : {}));
  const pg = await ctx.newPage();
  await pg.route('https://kops.gg/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: PAGE }));
  await pg.route('https://img.banc.invalid/**', (r) => r.fulfill({ status: 200, contentType: 'image/svg+xml', body: SVG(r.request().url().replace(/\D+/g, '')) }));
  await pg.route('https://vrm.center/**', (r) => r.fulfill({ status: 200, contentType: 'text/html', body: VRM_PAGE }));
  await pg.addInitScript(FAUX_CHROME);
  // (8 déc.) Le banc garde une main sur l'ombre FERMÉE de la carte, pour lire ses textes (§7 : un nombre une fois) — la page, elle, n'y a pas accès.
  await pg.addInitScript(() => { const a = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { const r = a.call(this, o); window.__ombreBilan = r; return r; }; });
  await pg.goto('https://kops.gg/purchases');
  if (BILAN) await pg.addScriptTag({ content: BILAN });
  return { ctx, pg };
}
const hote = (pg) => pg.evaluate(() => { const h = document.querySelector('vrm-bilan'); if (!h) return null; const o = {}; for (const a of h.getAttributeNames()) if (a.startsWith('data-vrm-bilan-')) o[a.slice(15)] = h.getAttribute(a); o.pe = getComputedStyle(h).pointerEvents; return o; });
const envoyer = (pg, bilan, lignes) => pg.evaluate(({ b, l }) => window.__envoyer({ from: 'vrm-bilan-fond', action: 'bilan', bilan: b, lignes: l }), { b: bilan, l: lignes });
const attendreEtat = async (pg, e, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { const h = await hote(pg); if (h && h.etat === e) return h; await pg.waitForTimeout(100); } return hote(pg); };

(async () => {
  const nav = await pw.chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined), args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    dit(!!BILAN, 'vrm-bilan.js est livré', EXT);
    // ── B1–B3 : 1512 px, clair ──
    {
      const { ctx, pg } = await ouvrir(nav);
      await envoyer(pg, BIL(), LIGNES);
      await pg.waitForTimeout(1500);
      const pendant = await hote(pg);
      await pg.click('a[data-rangee="9100000105"]');
      const clics = await pg.evaluate(() => window.__clics);
      const auCentre = await pg.evaluate(() => { const r = document.querySelector('a[data-rangee="9100000102"]').getBoundingClientRect(); const x = document.elementFromPoint(r.left + 5, r.top + r.height / 2); return x && x.tagName; });
      await pg.screenshot({ path: path.join(SORTIE, '1-lecture-1512.png') });
      dit(pendant && pendant.etat === 'lecture' && pendant.pe === 'none' && clics === 1 && auCentre === 'A', 'B1 pendant la lecture, la page reste cliquable (hôte sans pointeur, le clic arrive à la rangée)', JSON.stringify({ pendant, clics, auCentre }));
      const h = await attendreEtat(pg, 'carte');
      dit(h && Number(h.contours) === 10 && Number(h.ecartes) === 2, 'B2 chaque rangée lue a son contour (10), les écartées leur marque neutre (2)', JSON.stringify(h));
      dit(h && Number(h.n) === 10 && Number(h.jetons) === 10, 'B3 le compteur monte jusqu’à 10, un jeton par rangée vers la pastille', JSON.stringify(h));
      dit(h && h.etat === 'carte' && h.anomalies === '2' && h.vue === 'achats', 'B3 la pastille devient la carte « Ajouté à VRM » (2 anomalies), « Voir dans VRM » → Achats', JSON.stringify(h));
      const TX = await pg.evaluate(() => { const o = window.__ombreBilan; if (!o) return null; const l = o.querySelector('[data-bilan-ligne="ecartes"]'); const a = o.querySelector('[data-bilan-anomalie="ecartes"]'); return { ligne: l ? l.textContent : null, puce: a ? a.textContent : null }; });
      dit(TX && /2/.test(TX.ligne || '') && TX.puce && !/\d/.test(TX.puce) && /vente/i.test(TX.puce), 'B3 « Écartés 2 » une fois : la puce ne redit pas le nombre, seulement les raisons (§7)', JSON.stringify(TX));
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(SORTIE, '2-carte-1512.png') });
      const h2 = await hote(pg);
      const [x, y, w, hh] = String(h2 && h2.voir || '0,0,0,0').split(',').map(Number);
      await pg.mouse.click(x + w / 2, y + hh / 2);
      const ouvert = await pg.evaluate(() => window.__ouvert);
      const apres = await hote(pg);
      dit(ouvert.length === 1 && ouvert[0] === 'https://vrm.center/?tab=achats' && apres.etat === 'ferme', '« Voir dans VRM » ouvre Achats et ferme la carte', JSON.stringify({ ouvert, e: apres && apres.etat }));
      await ctx.close();
    }
    // ── 390 px, sombre : la carte au doigt ──
    {
      const { ctx, pg } = await ouvrir(nav, { largeur: 390, hauteur: 844, theme: 'dark', echelle: 2 });
      await envoyer(pg, BIL(), LIGNES);
      await pg.waitForTimeout(1600);
      await pg.screenshot({ path: path.join(SORTIE, '3-lecture-390-sombre.png') });
      const h = await attendreEtat(pg, 'carte');
      await pg.waitForTimeout(400);
      await pg.screenshot({ path: path.join(SORTIE, '4-carte-390-sombre.png') });
      const h2 = await hote(pg);
      const [x, y, w, hh] = String(h2 && h2.fermer || '0,0,0,0').split(',').map(Number);
      dit(w >= 44 && hh >= 44, 'la croix de la carte se touche au doigt (≥ 44 px)', h2 && h2.fermer);
      await pg.mouse.click(x + w / 2, y + hh / 2);
      const apres = await hote(pg);
      dit(apres && apres.etat === 'ferme', 'la carte se ferme sur son toucher', JSON.stringify(apres));
      await ctx.close();
    }
    // ── B4 : mouvement réduit ──
    {
      const { ctx, pg } = await ouvrir(nav, { mouvement: 'reduce' });
      await envoyer(pg, BIL(), LIGNES);
      const h = await attendreEtat(pg, 'carte', 8000);
      dit(h && Number(h.jetons || 0) === 0 && Number(h.contours) === 10 && Number(h.n) === 10 && h.etat === 'carte', 'B4 mouvement réduit : aucun jeton, les contours et le compteur restent', JSON.stringify(h));
      await ctx.close();
    }
    // ── B7 (27 déc. soir, Julien : « elle n'a pas l'identité VRM », « un gros chiffre », « aucun « 1 listes » ») la carte, pour Kops ET V-Tools ──
    for (const [source, nom] of [['t3', 'Kops'], ['t2', 'V-Tools']]) for (const [cas, plus] of [['huit', { nouveaux: { achats: 8 }, maj: 1, comptes: 1, ecartes: {}, anomalies: [{ code: 'lecture-partielle', n: 1 }] }], ['un', { nouveaux: { achats: 1 }, maj: 0, comptes: 3, ecartes: {}, anomalies: [], complet: true }], ['muette', { nouveaux: { achats: null }, maj: null, pasSu: 'lecture-ratee', ecartes: {}, anomalies: [{ code: 'lecture-ratee' }] }]]) {
      const { ctx, pg } = await ouvrir(nav, { largeur: 390, hauteur: 844, theme: 'light', echelle: 2, mouvement: 'reduce' });
      await envoyer(pg, BIL({ source, premier: false, comptesZero: 0, ...plus }), []);
      await attendreEtat(pg, 'carte');
      const c = await pg.evaluate(() => { const o = window.__ombreBilan, k = o.querySelector('.boite.carte'), g = o.querySelector('[data-bilan-gros]'), cs = getComputedStyle(k), D = o.querySelector('[data-bilan-details]'), q = (e) => (e && e.getClientRects().length ? e.innerText : '');
        const vu = k.innerText.replace(/\s+/g, ' '); const avant = { cache: D ? D.hidden : null }; const b = o.querySelector('[data-bilan-details-ouvrir]'); if (b) b.click();
        return { gros: g && g.getAttribute('data-bilan-gros'), taille: g ? parseFloat(getComputedStyle(g.querySelector('b')).fontSize) : 0, h2: q(g && g.querySelector('h2')), phrases: [...o.querySelectorAll('[data-bilan-phrase]')].map((e) => e.textContent), logo: !!k.querySelector('.logo svg'), fond: cs.backgroundColor, rayon: parseFloat(cs.borderRadius), bord: cs.borderTopColor, vu, cache: avant.cache, ouvert: D ? !D.hidden : null, tout: k.innerText.replace(/\s+/g, ' ') }; });
      await pg.screenshot({ path: path.join(SORTIE, `6-carte-${source}-${cas}.png`) });
      dit(c.logo && c.fond === 'rgb(11, 11, 13)' && c.rayon <= 8 && c.bord === 'rgb(110, 214, 214)' && c.vu.includes(nom), `B7 ${nom} ${cas} : noir, carré, encadré de teal, la marque VRM`, JSON.stringify([c.fond, c.rayon, c.bord, c.logo]));
      dit(cas === 'muette' ? c.gros === 'g_pas_su' && !/\b0\b/.test(c.vu) : c.gros === (cas === 'un' ? '1' : '8') && c.taille >= 44 && c.h2 === (cas === 'un' ? 'nouvel achat dans VRM' : 'nouveaux achats dans VRM'), `B7 ${nom} ${cas} : un seul grand chiffre et son mot (pas su ⇒ dit, jamais 0)`, JSON.stringify([c.gros, c.taille, c.h2]));
      dit(c.phrases.length <= 2 && c.cache === true && c.ouvert === true, `B7 ${nom} ${cas} : le reste en deux lignes au plus, le détail sur son toucher`, JSON.stringify([c.phrases, c.cache, c.ouvert]));
      dit(!/(^|\D)1 (nouveaux|listes|comptes|achats|états|points|prix pas lus)\b/.test(c.tout), `B7 ${nom} ${cas} : jamais « 1 listes »`, c.tout.slice(0, 200));
      await ctx.close();
    }
    // ── B8 (29 déc., la photo de Julien : « Tout est à jour » au-dessus de « 2 points à regarder », « À regarder 2 » collé dessous) ──
    for (const [cas, an] of [['deux', [{ code: 'a-verifier', n: 1 }, { code: 'prix-pas-lu', n: 3 }]], ['un', [{ code: 'prix-pas-lu', n: 3 }]], ['zero', []]]) {
      const { ctx, pg } = await ouvrir(nav, { largeur: 1512, hauteur: 900, theme: 'light', echelle: 2, mouvement: 'reduce' });
      // un bloc des tâches et un logo VRM tiennent le coin bas à droite (formes de vrm-taches.js et vrm-badge.js : hôtes fixes)
      await pg.evaluate(() => { const t = document.createElement('div'); t.id = 'vrm-taches'; t.style.cssText = 'all:initial;position:fixed;left:1196px;top:812px;width:300px;height:44px;display:block;background:#fff;border:1px solid #ccc'; document.documentElement.appendChild(t);
        const b = document.createElement('div'); b.id = 'vrm-badge'; b.style.cssText = 'all:initial;position:fixed;right:16px;bottom:16px;width:44px;height:44px;display:block;background:#111'; document.documentElement.appendChild(b); });
      await envoyer(pg, BIL({ source: 'vinted', compte: 'boutique_banc', vue: 'ventes', nouveaux: { ventes: 0 }, maj: 0, comptes: null, comptesZero: 0, ecartes: {}, anomalies: an, premier: false }), []);
      await attendreEtat(pg, 'carte');
      await pg.waitForTimeout(700);
      const c = await pg.evaluate(() => { const o = window.__ombreBilan, k = o.querySelector('.boite.carte'), g = o.querySelector('[data-bilan-gros]'), q = k.getBoundingClientRect(), t = document.getElementById('vrm-taches').getBoundingClientRect(), x = o.querySelector('[data-bilan-fermer]'), xs = getComputedStyle(x);
        return { gros: g.getAttribute('data-bilan-gros'), b: g.querySelector('b').textContent, h2: (g.querySelector('h2') || {}).textContent || '', phrases: [...o.querySelectorAll('[data-bilan-phrase]')].map((e) => e.textContent), vu: k.innerText.replace(/\s+/g, ' '), bas: q.bottom, droite: q.right, tHaut: t.top, tDroite: t.right, xBord: xs.borderLeftWidth, xSvg: !!x.querySelector('svg'), xl: x.getBoundingClientRect().width }; });
      await pg.screenshot({ path: path.join(SORTIE, `8-carte-regarder-${cas}.png`) });
      if (cas === 'zero') dit(c.gros === 'g_ajour' && /Tout est à jour/.test(c.vu), 'B8 rien à regarder ⇒ « Tout est à jour »', JSON.stringify(c));
      else {
        dit(!/Tout est à jour/.test(c.vu) && c.gros === 'regarder' && c.b === String(an.length) && c.h2 === (an.length === 1 ? 'point à regarder' : 'points à regarder'), `B8 ${cas} : des points à regarder ⇒ le titre les dit, jamais « Tout est à jour » au-dessus`, JSON.stringify([c.gros, c.b, c.h2, c.vu.slice(0, 120)]));
        dit(c.phrases.length <= 2 && (an.length === 1 ? /prix pas lus/.test(c.phrases[0]) : c.phrases[0] === 'Le reste est à jour'), `B8 ${cas} : dessous, « Le reste est à jour » (ou le seul point)`, JSON.stringify(c.phrases));
      }
      dit(c.bas <= c.tHaut - 6 && Math.abs(c.droite - c.tDroite) <= 1, `B8 ${cas} : la carte se pose AU-DESSUS du bloc des tâches, bord droit aligné`, JSON.stringify([c.bas, c.tHaut, c.droite, c.tDroite]));
      dit(c.xSvg && c.xBord === '0px' && c.xl >= 44, `B8 ${cas} : la croix est une simple icône (aucune colonne encadrée), 44 px`, JSON.stringify([c.xSvg, c.xBord, c.xl]));
      await ctx.close();
    }
    // ── B5 : rien de neuf ⇒ aucune carte ──
    {
      const { ctx, pg } = await ouvrir(nav, { mouvement: 'reduce' });
      await envoyer(pg, BIL({ nouveaux: { achats: 0 }, maj: 0, anomalies: [], ecartes: {}, premier: false, montrer: false }), LIGNES.slice(0, 10).map((l) => Object.assign({}, l, { v: 'inchange' })));
      await pg.waitForTimeout(2500);
      const h = await hote(pg);
      dit(h && h.etat !== 'carte' && Number(h.n) === 10, 'B5 passe identique : les rangées lues se voient, aucune carte', JSON.stringify(h));
      await ctx.close();
    }
    // ── B6 : le panneau (popup.js) ──
    {
      const ctx = await nav.newContext({ viewport: { width: 390, height: 640 }, colorScheme: 'light', deviceScaleFactor: 2 });
      const pg = await ctx.newPage();
      await pg.route('https://ext.banc/**', (r) => { const f = path.join(EXT, new URL(r.request().url()).pathname.slice(1)); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, contentType: /\.html$/.test(f) ? 'text/html' : /\.js$/.test(f) ? 'text/javascript' : /\.png$/.test(f) ? 'image/png' : /\.woff2$/.test(f) ? 'font/woff2' : 'application/octet-stream', body: fs.readFileSync(f) }); });
      const BILANS = [BIL({ at: Date.now() - 60000 }), { source: 'vinted', compte: 'vendeuse_banc', vue: 'ventes', nouveaux: { ventes: 3, achats: 0, annonces: null }, maj: null, pasSu: 'premiere', anomalies: [{ code: 'a-verifier', n: 1 }], at: Date.now() - 3600000 }];
      await pg.addInitScript((bl) => {
        const rep = (m) => m.action === 'etatConnexion' ? { ok: true, etat: 'connecte', email: 'vendeur@banc.invalid', vinted: { uid: '1', login: 'vendeuse_banc' } } : m.action === 'bilanListe' ? { ok: true, bilans: bl } : undefined;
        window.chrome = { runtime: { id: 'banc', lastError: null, getManifest: () => ({ version: '5.584.0' }), getURL: (p) => 'https://ext.banc/' + p, sendMessage: (m, cb) => { setTimeout(() => cb && cb(rep(m)), 5); }, onMessage: { addListener() {} } },
          storage: { local: { get: (k, cb) => { cb && cb({}); return Promise.resolve({}); }, set: (o, cb) => { cb && cb(); return Promise.resolve(); } }, onChanged: { addListener() {} } },
          tabs: { query: (q, cb) => { cb && cb([]); return Promise.resolve([]); }, create() {}, update() {}, get() {}, getCurrent: (cb) => cb && cb(null), remove() {} }, i18n: { getUILanguage: () => 'fr' } };
      }, BILANS);
      await pg.goto('https://ext.banc/popup.html');
      await pg.waitForTimeout(1500);
      const lu = await pg.evaluate(() => Array.from(document.querySelectorAll('[data-bilan-source]')).map((e) => [e.getAttribute('data-bilan-source'), e.getAttribute('data-bilan-anomalies'), e.textContent]));
      await pg.screenshot({ path: path.join(SORTIE, '5-panneau-390.png'), fullPage: true });
      dit(lu.length === 2 && lu[0][0] === 't3' && /9 nouveaux · 1 mis à jour/.test(lu[0][2]) && /2 anomalie/.test(lu[0][2]) && lu[1][0] === 'vinted' && /— première lecture ici/.test(lu[1][2]), 'B6 le panneau montre le dernier bilan de chaque source (« pas su » dit « — » et sa raison)', JSON.stringify(lu));
      await ctx.close();
    }
    // ── La vidéo de 10 s (1512 px, échelle 2) ──
    if (process.env.BILAN_VIDEO) {
      const dir = path.join(SORTIE, 'video'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
      const { ctx, pg } = await ouvrir(nav, { echelle: 2, video: dir });
      await pg.evaluate(() => { window.__allerVrm = true; });
      await pg.waitForTimeout(400);
      await envoyer(pg, BIL(), LIGNES);
      const h = await attendreEtat(pg, 'carte');
      await pg.waitForTimeout(1100);
      const h2 = await hote(pg);
      const [x, y, w, hh] = String(h2 && h2.voir || '0,0,0,0').split(',').map(Number);
      await pg.mouse.move(x + w / 2, y + hh / 2, { steps: 8 });
      await pg.waitForTimeout(300);
      await pg.mouse.click(x + w / 2, y + hh / 2);
      await pg.waitForTimeout(1000);
      const vid = pg.video();
      await ctx.close();
      const webm = path.join(SORTIE, 'ajoute-a-vrm-1512.webm');
      fs.copyFileSync(await vid.path(), webm);
      const gif = path.join(SORTIE, 'ajoute-a-vrm-1512.gif');
      try {
        cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-vf', 'fps=12,scale=1200:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', gif]);
        console.log(`  🎞  ${gif} (${(fs.statSync(gif).size / 1e6).toFixed(1)} Mo) · ${webm}`);
      } catch (e) { console.log('  (ffmpeg absent : la vidéo reste en .webm) ' + webm); }
    }
  } finally { await nav.close(); }
  console.log(ko ? `❌ banc bilan-lecture : ${ko} rouge(s), ${ok} vert(s)` : `✅ banc bilan-lecture : ${ok} vert(s) — captures : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack)); process.exit(1); });
