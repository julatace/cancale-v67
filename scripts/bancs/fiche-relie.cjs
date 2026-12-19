// ════════════════════════════════════════════════════════════════════════════
//  BANC « N° · RELIÉ PAR … » DANS LA FICHE DU N° (16 déc. 2026, repub-reconnu — src/reconnu/pourquoi.js <pourquoi-regle>)
//  Julien : « quand on va sur les annonces, le robot nous dit qu'il a relié l'annonce avec le numéro grâce à quoi ». Côté app,
//  la fiche du N° porte la même ligne que le robot de la page : la raison ÉCRITE par la numérotation sur la fiche de l'annonce
//  (`relie.par`), jamais re-devinée ; « Recharge la page pour confirmer » seulement quand c'est vrai.
//   R1 le N°3102 (relié par le filigrane, lecture fraîche) : « N° 3102 · relié par le filigrane de la photo », aucun conseil ;
//   R2 le N°3103 (relié par l'e-mail de vente APRÈS la dernière lecture complète) : la raison + « À confirmer : ouvre ton dressing Vinted » (dans l'app, recharger VRM ne confirmerait rien) ;
//   la ligne est SOUS LE TITRE, au premier écran (390 comme 1512), jamais derrière « ⋯ » ;
//   R3 le N°3104 (numéroté avant ce lot, aucune raison écrite) : jamais une raison inventée.
//   (17 déc., tablette — relecture) La fiche montre le N° sur sa PLAQUE : la ligne dit la raison SANS le chiffre (« Relié par le
//   filigrane de la photo », clés `rel.f.*`), rien pour un N° d'avant ce lot ; N1 le chiffre de la plaque ne s'écrit qu'UNE fois
//   sur la fiche (texte visible), à 390 comme à 1512 (CLAUDE.md §7).
//  Base INVENTÉE (`baseDirecte()` du banc fiche-directe). 390 tactile et 1512, clair et sombre. `BANC_DIST=<dist>` : l'arbre
//  d'avant (ROUGE). Captures : `SHOTS=<dossier>` (défaut : /tmp/banc-fiche-relie).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const { baseDirecte } = require('./fiche-directe.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-fiche-relie');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, q, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${q}${!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : ''}`); };

function base() {
  const b = baseDirecte();
  const num = b.main[0].data.vinted_annonce_numeros;
  const maintenant = Date.now();
  for (const [id, f] of Object.entries(num)) {
    if (String(f.numero) === '3102') f.relie = { par: 'filigrane', at: new Date(maintenant - 3 * 86400e3).toISOString() };
    if (String(f.numero) === '3103') f.relie = { par: 'email', at: new Date(maintenant + 3600e3).toISOString() };   // après toute lecture
    if (String(f.numero) === '3104') { delete f.relie; delete f.manuelAt; }
    void id;
  }
  return b;
}
async function ouvrirParNum(pg, n) {
  await pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: x })), n);
  await pg.waitForSelector(`[data-fiche-paire="${n}"]`, { timeout: 12000 }).catch(() => {});
  await pg.waitForFunction(() => !document.querySelector('[data-fd-propose="lecture"], [data-fiche-lecture-en-cours="1"]'), null, { timeout: 12000 }).catch(() => {});
  await pg.waitForSelector(`[data-fiche-paire="${n}"] [data-pourquoi]`, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(900);
}
const lire = (n) => {
  const f = document.querySelector(`[data-fiche-paire="${n}"]`);
  if (!f) return null;
  const l = [...f.querySelectorAll('[data-pourquoi]')].filter((e) => e.getClientRects().length);
  return l.map((e) => ({ id: e.getAttribute('data-pourquoi'), raison: e.getAttribute('data-pourquoi-raison'), conseil: e.getAttribute('data-pourquoi-conseil'), txt: e.innerText.replace(/\s+/g, ' ').trim(),
    r: (() => { const x = e.getBoundingClientRect(); return { l: Math.round(x.left), r: Math.round(x.right), vu: x.top >= 0 && x.bottom <= innerHeight }; })() }));
};

// Combien de fois le chiffre du N° s'écrit sur la fiche : textes VISIBLES seulement (pas le texte réservé au lecteur d'écran).
const compter = (n) => {
  const f = document.querySelector(`[data-fiche-paire="${n}"]`) || document.querySelector('.n-poussee.n-fiche');
  if (!f) return -1;
  const cache = (el) => { for (let e = el; e && e !== f.parentElement; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || /inset\(50%\)/.test(cs.clipPath) || (cs.position === 'absolute' && parseFloat(cs.width) <= 1)) return true; } return false; };
  let k = 0; const tw = document.createTreeWalker(f, NodeFilter.SHOW_TEXT);
  const re = new RegExp('(^|[^0-9])' + n + '(?![0-9])', 'g');
  while (tw.nextNode()) { const t = tw.currentNode; if (!t.data.includes(n) || cache(t.parentElement)) continue; const rg = document.createRange(); rg.selectNodeContents(t); if (![...rg.getClientRects()].some((r) => r.width > 1 && r.height > 1)) continue; k += (t.data.match(re) || []).length; }
  return k;
};

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const [W, sombre] of [[1512, false], [390, false], [390, true]]) {
      const suf = `${W}-${sombre ? 'sombre' : 'clair'}`;
      let o;
      try {
        o = await P.ouvrir(nav, { W, sombre, b: base(), url: '/?tab=annonces', api: B.apiVolume });
        await P.pret(o.pg); await o.pg.waitForTimeout(2500);
        await o.pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {});
        await ouvrirParNum(o.pg, '3102');
        const a = await o.pg.evaluate(lire, '3102');
        await o.pg.screenshot({ path: path.join(SHOTS, `r1-3102-${suf}.png`) });
        dit(a && a.length === 1 && a[0].raison === 'filigrane' && /^Relié par le filigrane de la photo$/.test(a[0].txt) && a[0].conseil === '' && !/3102/.test(a[0].txt),
          `R1 ${suf} : N°3102 « Relié par le filigrane de la photo » sans le chiffre, aucun conseil (lecture fraîche)`, a);
        const n1 = await o.pg.evaluate(compter, '3102');
        dit(n1 === 1, `N1 ${suf} : le chiffre de la plaque (3102) ne s'écrit qu'une fois sur la fiche`, `${n1} fois`);
        await o.pg.keyboard.press('Escape'); await o.pg.waitForTimeout(500);
        await ouvrirParNum(o.pg, '3103');
        const b = await o.pg.evaluate(lire, '3103');
        await o.pg.screenshot({ path: path.join(SHOTS, `r2-3103-${suf}.png`) });
        dit(b && b.length === 1 && b[0].raison === 'email' && /Relié par l.e-mail de vente/.test(b[0].txt) && !/3103/.test(b[0].txt) && b[0].conseil === 'recharger' && /À confirmer : ouvre ton dressing Vinted/.test(b[0].txt) && !/Recharge/.test(b[0].txt),
          `R2 ${suf} : N°3103 « Relié par l’e-mail de vente » (sans le chiffre) + « À confirmer : ouvre ton dressing Vinted » (aucune lecture depuis)`, b);
        await o.pg.keyboard.press('Escape'); await o.pg.waitForTimeout(500);
        await ouvrirParNum(o.pg, '3104');
        const c = await o.pg.evaluate(lire, '3104');
        dit(c && c.length === 0, `R3 ${suf} : N°3104 numéroté avant ce lot : aucune ligne (ni raison inventée, ni le chiffre déjà sur la plaque)`, c);
        const n3 = await o.pg.evaluate(compter, '3104');
        dit(n3 === 1, `N1 ${suf} : le chiffre de la plaque (3104) ne s'écrit qu'une fois sur la fiche`, `${n3} fois`);
        const d = await o.pg.evaluate(() => document.scrollingElement.scrollWidth - innerWidth);
        dit([a, b].every((x) => x && x.length && x.every((y) => y.r.vu)), `${suf} : la ligne est au premier écran, sous le titre`, [a, b].map((x) => x && x.map((y) => y.r)));
        dit(d <= 0 && [a, b, c].every((x) => !x || x.every((y) => y.r.l >= 0 && y.r.r <= W)), `${suf} : rien ne déborde`, d);
        dit(o.erreurs.length === 0, `${suf} : aucune erreur de page`, o.erreurs.slice(0, 2).join(' | '));
      } catch (e) { dit(false, `${suf} : ouverture`, String(e.message || e).slice(0, 200)); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s) · captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
