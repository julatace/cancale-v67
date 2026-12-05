// ── scripts/bancs/_fsc.cjs — LA BARRE PLATEFORMES · COMPTES, vue par les bancs (5 déc.) ─────────────────────────────────────
// La barre partagée des listes d'articles (src/natif/FiltrePlateformes.jsx `BarreSitesComptes`) remplace, sur Ventes, la rangée
// de puces d'un seul site (`[data-fp] [data-fp-site]`) et l'entrée « Site » du menu du tableau. Ce que les bancs en lisent :
//   · lire(pg, ecran)  → { choix, sites: ['toutes', 'vinted', …], n: { toutes: '38', vinted: '32', ebay: '—' }, comptes } ou null ;
//   · choisirSite(pg, tel, ecran, site) : la feuille « Plateformes », « Toutes » puis CE site seul (« toutes » : rien coché) ;
//   · choisirCompte(pg, tel, ecran, cle) : la feuille « Comptes », « Tous » puis CE compte seul.
// La racine porte le choix (`data-fp-choix`, la même valeur retenue qu'avant : « toutes », « leboncoin », « vinted,ebay »).
'use strict';
const vu = (pg, sel) => pg.locator(sel).filter({ visible: true }).first();
async function lire(pg, ecran) {
  return pg.evaluate((ecran) => {
    const r = [...document.querySelectorAll(`[data-fsc="${ecran}"]`)].find((x) => x.getClientRects().length && !x.closest('[hidden],[inert]'));
    if (!r) return null;
    const opts = String(r.getAttribute('data-fsc-options') || '').split('|').filter(Boolean).map((x) => { const i = x.indexOf(':'); return [x.slice(0, i), x.slice(i + 1)]; });
    return { choix: r.getAttribute('data-fp-choix'), sites: opts.map((x) => x[0]), n: Object.fromEntries(opts), comptes: r.getAttribute('data-fsc-comptes') || '' };
  }, ecran);
}
async function toucher(pg, tel, sel) {
  const l = vu(pg, sel);
  if (!(await l.count())) return false;
  await (tel ? l.tap({ timeout: 5000 }) : l.click({ timeout: 5000 })).catch(() => {});
  await pg.waitForTimeout(450);
  return true;
}
async function fermer(pg) {
  await pg.keyboard.press('Escape').catch(() => {});
  await pg.waitForTimeout(450);
}
async function choisir(pg, tel, ecran, quoi, attr, tout, cle) {
  if (!(await toucher(pg, tel, `[data-fsc="${ecran}"] [data-fsc-ouvrir="${quoi}"]`))) return false;
  await vu(pg, `[data-fsc-feuille="${quoi}"]`).waitFor({ timeout: 4000 }).catch(() => {});
  await toucher(pg, tel, `[data-fsc-feuille="${quoi}"] [data-fsc-choix="${tout}"]`);
  let ok = true;
  if (cle && cle !== tout) ok = await toucher(pg, tel, `[data-fsc-feuille="${quoi}"] [${attr}="${cle}"]`);
  await fermer(pg);
  await pg.waitForTimeout(500);
  return ok;
}
const choisirSite = (pg, tel, ecran, site) => choisir(pg, tel, ecran, 'sites', 'data-fsc-site', 'toutes', site);
const choisirCompte = (pg, tel, ecran, cle) => choisir(pg, tel, ecran, 'comptes', 'data-fsc-compte', 'tous', cle);
module.exports = { lire, choisirSite, choisirCompte };
