process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ════════════════════════════════════════════════════════════════════════
//  « CE QUE L'IA A FAIT » — UNE GÉNÉRATION DU LOT DES FAVORIS = UNE LIGNE (29 déc., photo de Julien)
//  Avant : « 17 h 34 · Message à un favori · Préparé » quatre fois, les messages collés « ., », {pseudo} et "{article}" bruts.
//  Réglage « comme Julien » (données INVENTÉES), vrai `dist/`, le journal servi à SA forme (`vrm_ia_journal` : { l: [...] },
//  sorties `e: [[champ, texte]]` jointes par « , » comme api/_lib/ia-journal.js les range).
//    L1 les quatre paquets d'une génération (l'IA de Chrome) : UNE ligne « N messages préparés pour tes favoris », « Écrits par IA de Chrome » ;
//    L2 « Voir » ouvre la liste : un message par ligne, aucun « ., », aucun {…} brut, les variables en pastilles ;
//    L3 le vrai message parti à un favori reste SA ligne, avec son texte, sans {…} ;
//    L4 aucun compte n'a choisi d'IA : « Messages aux favoris : écrits par VRM, aucune IA ».
//  `LARGEURS=390,1512` (défaut), `THEMES=clair,sombre` (défaut), `SHOTS=<dossier>` (captures, à REGARDER).
// ════════════════════════════════════════════════════════════════════════
const path = require('path');
const fs = require('fs');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number).filter(Boolean);
const THEMES = String(process.env.THEMES || 'clair,sombre').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(d).slice(0, 400) : '')); };

// Le journal, inventé, à la forme rangée par le serveur : une génération de l'IA de Chrome en quatre paquets (1 min d'écart),
// puis un vrai message parti à un favori.
function journal() {
  const t = Date.now() - 20 * 60000;
  const paquet = (i, l) => ({ at: t + i * 60000, s: 'favori', m: 'chrome', r: 'ok', a: '', e: [['messages', l.join(', ')]] });
  return { l: [
    { at: t + 10 * 60000, s: 'favori', m: 'chrome', r: 'ok', a: 'annonce:7700001', t: 'Blazer bleu', e: [['message', 'Bonjour, merci d’avoir ajouté « Blazer bleu » en favori. Je peux l’expédier rapidement. Bonne journée.']] },
    paquet(3, ['Bonjour {pseudo}, merci pour le favori. Je peux l’expédier rapidement.', 'Salut {pseudo}, merci d’avoir ajouté "{article}" à tes favoris.']),
    paquet(2, ['Bonjour {pseudo}, « {article} » est toujours disponible. Bonne journée.', 'Merci {pseudo} pour votre favori, je reste disponible.']),
    paquet(1, ['Bonjour {pseudo}, merci d’avoir ajouté mon article en favori.', 'Bonjour, merci pour le favori sur "{article}". Je peux l’envoyer vite.']),
    paquet(0, ['Bonjour {pseudo}, merci pour votre intérêt pour {article}.', 'Bonjour {pseudo}, merci, je peux l’expédier rapidement. Bonne soirée.']),
  ], depuis: new Date(Date.now() - 20 * 86400000).toISOString() };
}

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    for (const W of LARGEURS) for (const theme of THEMES) {
      const sombre = theme === 'sombre', suf = `${W}-${theme}`;
      const b = J.base();
      b.rows = b.rows.filter((r) => r.id !== 'vrm_ia_journal' && !/^vrm_favoris_lot_/.test(r.id));
      b.rows.push({ id: 'vrm_ia_journal', data: journal() });
      const o = await P.ouvrir(nav, { W, sombre, dsf: 2, b, url: '/?tab=ia', api: B.apiVolume, ls: J.ls(), vignette: J.vignette, contexte: J.contexte(W) });
      const pg = o.pg;
      try {
        await pg.waitForSelector('[data-ecran-ia][data-ij-lu="lu"]', { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(1500);
        const lots = await pg.$$eval('[data-ij="favori-lot"]', (l) => l.map((x) => ({ n: Number(x.getAttribute('data-ij-lot')), t: x.innerText })));
        const favs = await pg.$$eval('.ij-a', (l) => l.map((x) => x.innerText).filter((t) => /favori/i.test(t)));
        dit(lots.length === 1 && lots[0].n === 8 && /8 messages préparés pour tes favoris/.test(lots[0].t) && /Écrits par IA de Chrome/.test(lots[0].t), `L1 ${suf} une génération = UNE ligne, qui l'a écrite`, JSON.stringify(lots));
        const lv = await pg.$('[data-ij-lot-voir]');
        if (lv) { await lv.scrollIntoViewIfNeeded().catch(() => {}); await lv.click(); }
        await pg.waitForSelector('[data-ij-lot-liste]', { timeout: 4000 }).catch(() => {});
        const L = await pg.$$eval('[data-ij-lot-liste] > li', (l) => l.map((x) => ({ t: x.innerText, v: x.querySelectorAll('[data-ij-var]').length })));
        const brut = L.filter((x) => /[{}]|\.,/.test(x.t));
        dit(L.length === 8 && !brut.length && L.filter((x) => x.v > 0).length >= 7, `L2 ${suf} « Voir » : un message par ligne, aucun {…} ni « ., », variables en pastilles`, JSON.stringify(L).slice(0, 400));
        const vrai = favs.find((t) => /Blazer bleu/.test(t));
        dit(!!vrai && !/[{}]/.test(vrai) && !favs.some((t) => /Préparé/.test(t) && /\.,/.test(t)), `L3 ${suf} le message parti reste sa ligne, sans {…}`, JSON.stringify(favs).slice(0, 300));
        const vrm = await pg.$eval('[data-ij-lot-vrm]', (x) => x.innerText).catch(() => '');
        dit(/écrits par VRM/.test(vrm), `L4 ${suf} aucun compte n'a choisi d'IA : « écrits par VRM » dit`, vrm);
        dit(!o.erreurs.length, `L0 ${suf} aucune erreur de page`, o.erreurs.join(' | '));
        if (SHOTS) { const l = await pg.$('[data-ij="favori-lot"]'); if (l) await l.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SHOTS, `journal-lot-${suf}.png`) }); }
      } finally { await pg.context().close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\nbanc journal-ia-lot : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
