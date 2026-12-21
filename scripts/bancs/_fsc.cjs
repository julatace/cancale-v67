// ── scripts/bancs/_fsc.cjs — LA BARRE PLATEFORMES · COMPTES, vue par les bancs (5 déc.) ─────────────────────────────────────
// La barre partagée des listes d'articles (src/natif/FiltrePlateformes.jsx `BarreSitesComptes`) remplace, sur Ventes, la rangée
// de puces d'un seul site (`[data-fp] [data-fp-site]`) et l'entrée « Site » du menu du tableau. Ce que les bancs en lisent :
//   · lire(pg, ecran)  → { choix, sites: ['toutes', 'vinted', …], n: { toutes: '38', vinted: '32', ebay: '—' }, comptes } ou null ;
//   · choisirSite(pg, tel, ecran, site) : la puce « Toutes » de la rangée, puis la puce (logo) de CE site seul (« toutes » : rien coché) ;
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
  await require('./_ile-ecarter.cjs').ecarterIlesSur(pg, sel);   // (12 déc.) une notification qui couvre la cible : renvoyée d'un glisser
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
// (5 déc., Julien : « en haut de la page […] le logo de chaque plate-forme ») Les sites sont des PUCES de la rangée (plus de feuille).
// (12 déc., ci-sante) On attend un ÉTAT, jamais un délai (§6.5) : la racine qui porte le choix voulu (`data-fp-choix`), 10 s au plus.
// Avant : 450 + 500 ms fixes. En CI chargée (3 bancs à la fois, processeur à 88–94 %), le toucher n'était pas encore pris quand le banc
// relisait l'écran (iphone-reprise R1 : « avant: site toutes », rouge sur 7 PR sans rapport entre le 11 et le 12 déc.). Ce qui n'arrive
// pas en 10 s est lu tel quel par le banc et rougit comme avant : le jugement ne change pas.
const attendreChoix = (pg, ecran, v) => pg.waitForFunction(([e, v]) => {
  const r = [...document.querySelectorAll(`[data-fsc="${e}"]`)].find((x) => x.getClientRects().length && !x.closest('[hidden],[inert]'));
  return !!r && r.getAttribute('data-fp-choix') === v;
}, [ecran, v], { timeout: 10000 }).then(() => true).catch(() => false);
// (19 déc., onglets-sites — audit de design §1.6) Au téléphone, la rangée des sites peut être UNE puce en tête des statuts
// (`[data-fsc-fusion]`, « Tous ⌄ ») : ses choix sont dans la feuille `[data-fsc-feuille="sites"]` (mêmes repères). Les gestes
// ci-dessous l'ouvrent d'abord ; le jugement ne change pas (la racine `[data-fsc]` porte toujours `data-fp-choix`).
const estFusion = (pg, ecran) => pg.evaluate((e) => { const r = [...document.querySelectorAll(`[data-fsc="${e}"]`)].find((x) => x.getClientRects().length); return !!r && r.hasAttribute('data-fsc-fusion'); }, ecran);
async function ouvrirFusion(pg, tel, ecran) {
  if (!(await toucher(pg, tel, `[data-fsc="${ecran}"][data-fsc-fusion]`))) return false;
  await vu(pg, '[data-fsc-feuille="sites"]').waitFor({ timeout: 4000 }).catch(() => {});
  return true;
}
async function choisirSiteFusion(pg, tel, ecran, site) {
  if (!(await ouvrirFusion(pg, tel, ecran))) return false;
  const F = '[data-fsc-feuille="sites"]';
  const tout = vu(pg, `${F} [data-fsc-choix="toutes"]`);
  if ((await tout.getAttribute('aria-pressed').catch(() => null)) !== 'true') { await toucher(pg, tel, `${F} [data-fsc-choix="toutes"]`); await attendreChoix(pg, ecran, 'toutes'); }
  let ok = true;
  // Dans la feuille, une rangée (`Rangee`) porte ses repères sur son CADRE ; le bouton est dedans.
  const S = `${F} [data-fsc-site="${site}"] button, ${F} button[data-fsc-site="${site}"]`;
  if (site && site !== 'toutes') { await vu(pg, S).waitFor({ timeout: 10000 }).catch(() => {}); ok = await toucher(pg, tel, S); if (ok) await attendreChoix(pg, ecran, site); }
  await fermer(pg);
  return ok;
}
async function choisirSite(pg, tel, ecran, site) {
  const R = `[data-fsc="${ecran}"]`;
  if (!(await vu(pg, R).count())) return false;
  if (await estFusion(pg, ecran)) return choisirSiteFusion(pg, tel, ecran, site);
  const tout = vu(pg, `${R} [data-fsc-choix="toutes"]`);
  if ((await tout.getAttribute('aria-pressed').catch(() => null)) !== 'true') { await toucher(pg, tel, `${R} [data-fsc-choix="toutes"]`); await attendreChoix(pg, ecran, 'toutes'); }
  let ok = true;
  if (site && site !== 'toutes') {
    // La puce d'un site n'existe qu'une fois ses lignes lues (src/filtrePlateforme.js) : on l'attend avant de la toucher.
    await vu(pg, `${R} button[data-fsc-site="${site}"]`).waitFor({ timeout: 10000 }).catch(() => {});
    ok = await toucher(pg, tel, `${R} button[data-fsc-site="${site}"]`);
    if (ok) await attendreChoix(pg, ecran, site);
  }
  await pg.waitForTimeout(500);
  return ok;
}
async function cocherSite(pg, tel, ecran, site) {
  if (await estFusion(pg, ecran)) { if (!(await ouvrirFusion(pg, tel, ecran))) return false; const ok = await toucher(pg, tel, `[data-fsc-feuille="sites"] button[data-fsc-site="${site}"]`); await fermer(pg); return ok; }
  return toucher(pg, tel, `[data-fsc="${ecran}"] button[data-fsc-site="${site}"]`);
}
// Les puces de la rangée : [{ cle, n, pasLu, presse, logo, h }] (la première : « toutes »).
const puces = (pg, ecran) => pg.evaluate((ecran) => {
  const r = [...document.querySelectorAll(`[data-fsc="${ecran}"]`)].find((x) => x.getClientRects().length && !x.closest('[hidden],[inert]'));
  if (!r) return null;
  return [...r.querySelectorAll('[data-fsc-choix="toutes"], [data-fsc-site]')].map((e) => { const cle = e.getAttribute('data-fsc-site') || 'toutes'; const n = e.getAttribute('data-fsc-n');
    return { cle, n: n == null ? null : Number(n), pasLu: e.getAttribute('data-fsc-paslu') === '1', presse: e.getAttribute('aria-pressed') === 'true', bouton: e.tagName === 'BUTTON',
      logo: cle === 'toutes' || !!e.querySelector('.n-logo-site[data-site="' + cle + '"]'), h: Math.round(e.getBoundingClientRect().height), haut: Math.round(r.getBoundingClientRect().top) }; });
}, ecran);
async function choisirCompte(pg, tel, ecran, cle) {
  if (await estFusion(pg, ecran)) {
    if (!(await ouvrirFusion(pg, tel, ecran))) return false;
    if (!(await toucher(pg, tel, '[data-fsc-feuille="sites"] [data-fsc-ouvrir="comptes"]'))) { await fermer(pg); return false; }
    await vu(pg, '[data-fsc-feuille="comptes"]').waitFor({ timeout: 4000 }).catch(() => {});
    await toucher(pg, tel, '[data-fsc-feuille="comptes"] [data-fsc-choix="tous"]');
    let ok = true; if (cle && cle !== 'tous') ok = await toucher(pg, tel, `[data-fsc-feuille="comptes"] [data-fsc-compte="${cle}"]`);
    await fermer(pg); await pg.waitForTimeout(500); return ok;
  }
  return choisir(pg, tel, ecran, 'comptes', 'data-fsc-compte', 'tous', cle);
}
module.exports = { lire, choisirSite, cocherSite, puces, choisirCompte };
