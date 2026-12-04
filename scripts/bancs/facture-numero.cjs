// ═════════════════════════════════════════════════════════════════════════════
//  BANC « LE N° D'UNE FACTURE ACCEPTE LES LETTRES » (4 déc., audit-site-3 — robot chaque-bouton, Argent → Factures →
//  « Créer une facture » / « + Nouvelle facture » : le champ « N° d'étiquetage » était `type="number"` ; il refusait « B125 » (un N° d'archive,
//  migration 013, §5) et avalait la virgule).
//  Vrai `dist/`, vendeur inventé (`_base-volume.cjs`). 390 tactile et 1512 : ouvrir la feuille, taper « B125 », puis « 1280 »
//  ⇒ le champ garde exactement ce qui est tapé ; la date de vente est celle du jour, au format du champ (« 04/12/2026 »
//  le laissait vide). `BANC_DIST=<dist d'avant>` : rouge sur origin/main.
// ═════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const B = require('./_bt-commun.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'facture-numero');
fs.mkdirSync(SORTIE, { recursive: true });
const VUES = String(process.env.VUES || 'tel,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
const { dit, fin } = B.journal('facture-numero');

async function main() {
  const { srv, ICI } = await B.serveur();
  const nav = await B.navigateur();
  try {
    for (const vue of VUES) {
      const { ctx, pg, J } = await B.ouvrir(nav, vue, B.fabriquer());
      try {
        await B.demarrer(pg, ICI, 'argent');
        // Le segment « Factures » d'Argent (comme un toucher).
        const seg = await pg.$('button[role="radio"]:has-text("Factures")');
        if (seg) { await seg.click().catch(() => {}); await pg.waitForTimeout(2500); }
        const bouton = await pg.waitForSelector('button:has-text("Créer une facture"):visible', { timeout: 20000 }).catch(() => null);
        dit(vue, 'Argent → Factures : « Créer une facture » est là', !!bouton);
        if (!bouton) continue;
        await bouton.click();
        const champ = await pg.waitForSelector('[role="dialog"] input >> nth=0', { timeout: 10000 }).catch(() => null);
        dit(vue, 'la feuille « Nouvelle facture » s’ouvre avec son premier champ (le N°)', !!champ);
        if (!champ) continue;
        for (const texte of ['B125', '1280']) {
          await champ.fill('').catch(() => {});
          await champ.click(); await pg.keyboard.type(texte, { delay: 20 });
          const v = await champ.inputValue().catch(() => null);
          dit(vue, `taper « ${texte} » dans le N° ⇒ le champ garde « ${texte} »`, v === texte, JSON.stringify(v));
        }
        // La date de vente : le jour même, au format du champ (sinon il s'affiche vide).
        const date = await pg.evaluate(() => { const i = document.querySelector('[role="dialog"] input[type="date"]'); return i ? i.value : null; });
        const d = new Date(), jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        dit(vue, 'la date de vente est pré-remplie (le jour même, lisible par le champ date)', date === jour, JSON.stringify({ date, jour }));
        await pg.screenshot({ path: path.join(SORTIE, `facture-${vue}.png`) }).catch(() => {});
        const err = J.erreurs.filter((x) => !/Service Worker registration blocked/.test(x));
        dit(vue, 'aucune erreur de page', err.length === 0, err.join(' ¦ '));
      } finally { await ctx.close().catch(() => {}); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exitCode = fin(SORTIE) ? 1 : 0;
}
main().catch((e) => { console.error('facture-numero : ' + (e && e.stack || e)); process.exitCode = 2; });
