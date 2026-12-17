// ════════════════════════════════════════════════════════════════════════════
// « À RÉGLER » DANS LE VRAI DESIGN — aides de banc (17 déc., lot ci-vrai-design)
// ════════════════════════════════════════════════════════════════════════════
// Depuis le 19 nov. (Julien : « ça doit être rangé dans les onglets dédiés »), Ma journée n'a plus de liste « à faire »
// (`[data-job]` n'existe que dans le DOM d'avant le 17 nov., que plus aucun vendeur ne voit) : Aujourd'hui (src/natif/
// ecrans/Aujourdhui.jsx) PUBLIE ses groupes (src/designV2/aRegler.js, `vrm_a_regler_v1:<uid>` sur l'appareil) une fois ses
// lectures arrivées (`pret`), et chaque onglet les montre en tête (`<ARegler onglet=…>` : `[data-v2-regler="<onglet>"]
// [data-v2-regler-groupe="<id>"]`). Au téléphone (v4), celui d'Argent vit dans la feuille du « ⋯ » d'Argent.
// Un banc qui jugeait « Ma journée dit X » juge donc : X est PUBLIÉ (la publication existe — jamais un vide pris pour
// « rien ») et X se VOIT dans l'onglet où il est rangé.
'use strict';

// La publication d'Aujourd'hui : le tableau des groupes (résumés), ou null si rien n'est publié dans le délai.
async function publicationARegler(pg, ms = 30000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const g = await pg.evaluate(() => {
      try {
        const k = Object.keys(localStorage).find((x) => x.startsWith('vrm_a_regler_v1'));
        const v = k ? JSON.parse(localStorage.getItem(k) || 'null') : null;
        return v && Array.isArray(v.g) ? v.g : null;
      } catch (_) { return null; }
    }).catch(() => null);
    if (g) return g;
    await pg.waitForTimeout(250);
  }
  return null;
}
const racine = (id) => String(id == null ? '' : id).split(':')[0];
const groupePublie = (g, id) => (Array.isArray(g) ? g.filter((x) => x && racine(x.id) === id) : []);

// Les rangées VISIBLES « <id> » du bloc « À régler » de l'onglet montré. Au téléphone, Argent range son bloc dans la
// feuille de son « ⋯ » : on l'ouvre comme le vendeur (le rond de la barre, sinon le même signal que ce rond envoie).
async function rangeesARegler(pg, onglet, id, { telephone = false, ms = 15000 } = {}) {
  const sel = `[data-v2-regler="${onglet}"] [data-v2-regler-groupe]`;
  if (telephone && onglet === 'argent' && !(await pg.locator(`${sel}:visible`).count())) {
    const rond = pg.locator('[data-n-coque-plus]:visible, [data-v4-rond="menu"]:visible').first();
    if (await rond.count()) await rond.click({ timeout: 10000 }).catch(() => {});
    else await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { cancelable: true, detail: { tab: 'argent' } })));
  }
  await pg.waitForFunction((s) => [...document.querySelectorAll(s)].some((x) => x.getClientRects().length), sel, { timeout: ms }).catch(() => {});
  await pg.waitForTimeout(300);
  return pg.evaluate(([s, id]) => [...document.querySelectorAll(s)].filter((x) => x.getClientRects().length && String(x.getAttribute('data-v2-regler-groupe')).split(':')[0] === id)
    .map((x) => ({ id: x.getAttribute('data-v2-regler-groupe'), n: x.getAttribute('data-n'), texte: (x.innerText || '').replace(/\s+/g, ' ').trim() })), [sel, id]);
}

// Le vrai design, posé par le banc lui-même (scripts/bancs/_garde-reseau.cjs : `vrm_design_v2` = '1' ou `banc_defaut_v2` = '1'
// ⇒ le défaut de l'app, jamais l'échafaudage du DOM d'avant) — vert dans la CI d'aujourd'hui comme après la bascule du défaut.
// L'ordre des scripts d'initialisation du contexte (la garde) et de la page (ce banc) n'est pas garanti par Playwright :
// l'échafaudage `vrm_banc_dom_ancien` est retiré ICI aussi (l'app ne le lit qu'à son import, après tous ces scripts).
const VRAI_DESIGN = () => { try { sessionStorage.setItem('banc_defaut_v2', '1'); localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} };

module.exports = { publicationARegler, groupePublie, rangeesARegler, VRAI_DESIGN };
