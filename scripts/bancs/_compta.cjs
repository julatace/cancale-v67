// Comptabilité (29 octobre, puis 2 novembre) : l'écran répond à trois questions
// (combien j'ai gagné · combien je dois déclarer · le détail). « Le détail » est
// une liste de REPLIS fermés : vendu et reçu, dépenses, déclarations passées,
// micro-entreprise, et « Documents et réglages » (l'ancien « Avancé » : résultat
// de l'année, récap mensuel, packs, ton entreprise, factures, facturation
// électronique, ton statut). Un banc qui lit ou remplit ces cartes les ouvre
// comme Julien : un toucher sur leur titre. Ce n'est pas un raccourci — sans ce
// geste, rien de tout ça n'est à l'écran.
// (10 nov., Argent — src/argent.js) Compta est devenue « Argent » à quatre segments :
// Résumé (le détail replié), Statistiques, Déclarer (URSSAF, DAC7, comptable,
// statut — l'ancien « Documents et réglages »), Factures. Un banc va au segment
// comme Julien : un toucher sur le segment (`allerSegment`).
// Sur un code d'avant (pas de repli, pas de segment), ne fait rien.
// (9 déc., v4 au téléphone, maquettes 12-15) Plus de barre de segments : les pilules Mois · Année · Déclarer
// (`[data-arg-pilules="v4"]`) ; Statistiques et Factures sont dans la feuille du « ⋯ » de Mois ; ce que Déclarer et Factures
// montraient en entier (URSSAF, DAC7, comptable, registres, statut ; facturation électronique, banque) est dans LEUR feuille,
// ouverte par le « ⋯ » de la barre. Un banc y va comme Julien : la pilule, puis le « ⋯ » (ou la rangée de la feuille).
const V4_PILULES = '[data-arg-pilules="v4"]';
async function toucherVisible(pg, sel, timeout = 15000) {
  const l = pg.locator(sel).filter({ visible: true }).first();
  await l.waitFor({ state: 'visible', timeout });
  await l.click({ timeout: 20000 });
}
async function ouvrirFeuilleV4(pg, feuille) {
  if (await pg.locator(`${feuille}:visible`).count()) return true;
  // Le « ⋯ » de la barre ; sans lui (base sans le nouveau design), le même signal que le « ⋯ » envoie.
  if (await pg.locator('[data-v4-rond="menu"]:visible').count()) await toucherVisible(pg, '[data-v4-rond="menu"]').catch(() => {});
  else await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:v4-plus', { cancelable: true, detail: { tab: 'argent' } })));
  return pg.waitForSelector(feuille, { state: 'visible', timeout: 15000 }).then(() => pg.waitForTimeout(500)).then(() => true, () => false);
}
async function fermerFeuillesV4(pg) {
  for (let i = 0; i < 3 && await pg.locator('.n-feuille-couche:visible, [data-arg-v4-feuille]:visible, [data-arg-v4-detail]:visible').count(); i++) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(500); }
}
async function allerSegmentV4(pg, seg, { electronique = false } = {}) {
  await fermerFeuillesV4(pg);
  // (31 déc., dessin de Julien) « ‹ Cotisations » remplace les pilules sur Déclarer : on revient à Argent par sa flèche (deux fois depuis le pas-à-pas).
  for (let i = 0; i < 2 && await pg.locator('[data-cot-retour]:visible').count(); i++) { await pg.locator('[data-cot-retour]:visible').first().click({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(500); }
  if (seg === 'declarer') {
    await toucherVisible(pg, `${V4_PILULES} [data-section="declarer"]`);
    await pg.waitForSelector('[data-arg-v4dec]', { state: 'visible', timeout: 15000 }).catch(() => {});
    return ouvrirFeuilleV4(pg, '[data-arg-v4-dec-detail]');
  }
  await toucherVisible(pg, `${V4_PILULES} [data-section="resume"]`).catch(() => {});
  if (seg === 'resume') return true;
  await ouvrirFeuilleV4(pg, '[data-arg-v4-feuille]');
  await toucherVisible(pg, `[data-arg-v4-feuille] [data-arg-page-v3="${seg}"]`);
  if (seg !== 'stats') await pg.waitForFunction((seg) => { const p = document.querySelector(`[data-argent-vue="${seg}"]`); return !p || !p.hidden; }, seg, { timeout: 15000 }).catch(() => {});
  await pg.waitForTimeout(500);
  if (seg === 'factures' && electronique) return ouvrirFeuilleV4(pg, '[data-fac-v4-electronique-feuille]');
  return true;
}
async function allerSegment(pg, seg, { attendre = 15000, electronique = false } = {}) {
  const sel = `[data-argent-nav] [data-section="${seg}"]`;
  // (12 déc., chiffres-alignes) Le temps d'attente demandé, plus le plafond de 6 s : sur une machine chargée Argent se montait
  // après 6 s, le segment n'était jamais touché et le banc jugeait le Résumé (« introuvable dans le rendu »).
  try { await pg.waitForSelector(`${sel}, ${V4_PILULES}`, { state: 'attached', timeout: attendre }); } catch (_) { return false; }
  // (9 déc.) La page v4 : une feuille ouverte (le détail de Déclarer) couvre la page — elle se ferme d'abord, comme Julien.
  // (17 déc., urssaf-accompagne) Déclarer n'a plus ses pilules (une seule rangée de navigation) : la feuille se ferme quand même.
  await fermerFeuillesV4(pg);
  if (!(await pg.$(sel)) && await pg.locator(`${V4_PILULES}:visible`).count()) return allerSegmentV4(pg, seg, { electronique });
  if (!(await pg.$(sel))) return false;
  const deja = await pg.evaluate((sel) => { const b = document.querySelector(sel); return !!(b && b.getAttribute('aria-current') === 'page'); }, sel);
  if (!deja) {
    await pg.click(sel, { timeout: 20000 });
    await pg.waitForFunction((sel) => { const b = document.querySelector(sel); return !!(b && b.getAttribute('aria-current') === 'page'); }, sel, { timeout: 15000 }).catch(() => {});
    if (seg !== 'stats') await pg.waitForFunction((seg) => { const p = document.querySelector(`[data-argent-vue="${seg}"]`); return !p || !p.hidden; }, seg === 'resume' ? 'resume' : seg, { timeout: 15000 }).catch(() => {});
  }
  // (9 déc.) La page v4 du téléphone peut suivre l'ancienne barre de segments (base sans le nouveau design) : son détail reste
  // dans SA feuille, ouverte comme Julien.
  await pg.waitForTimeout(400);
  if (seg === 'declarer' && await pg.locator('[data-arg-v4dec]:visible').count()) await ouvrirFeuilleV4(pg, '[data-arg-v4-dec-detail]');
  if (seg === 'factures' && electronique && await pg.locator('[data-fac-v4]:visible').count()) await ouvrirFeuilleV4(pg, '[data-fac-v4-electronique-feuille]');
  return true;
}
async function ouvrirReplis(pg, sel, attendre) {
  try { await pg.waitForSelector(sel, { state: 'attached', timeout: attendre }); } catch (_) { return false; }
  // Seulement les replis du segment montré (un repli d'un segment caché ne se touche pas).
  const ids = await pg.evaluate((sel) => [...document.querySelectorAll(sel)].filter((d) => !d.open && !d.closest('[data-argent-vue][hidden]')).map((d) => d.id), sel);
  for (const id of ids) {
    // Délais explicites : certains bancs posent un délai par défaut de 5 s, trop court sur une machine chargée.
    await pg.click(`#${id} > summary`, { timeout: 20000 });
    await pg.waitForFunction((id) => { const d = document.getElementById(id); return !!(d && d.open); }, id, { timeout: 15000 });
  }
  return true;
}
// Ouvre « Documents et réglages » — depuis Argent, le segment « Déclarer » (où vivent
// résultat, récap, export, registres, statut, entreprise) et ses replis.
async function ouvrirAvanceCompta(pg, { attendre = 15000 } = {}) {
  if (await allerSegment(pg, 'declarer', { attendre })) {
    await ouvrirReplis(pg, 'details[data-compta-repli]', 3000);
    return true;
  }
  const ok = await ouvrirReplis(pg, '[data-compta-avance]', attendre);
  if (!ok) return false;
  await ouvrirReplis(pg, 'details[data-compta-repli]', 3000);
  return true;
}
// Ouvre les replis de « Le détail » seulement (vendu et reçu, dépenses, packs) — le Résumé.
async function ouvrirDetailCompta(pg, { attendre = 15000 } = {}) {
  await allerSegment(pg, 'resume', { attendre });
  return ouvrirReplis(pg, 'details[data-compta-repli]', attendre);
}
// (27 nov., bancs-compta) Amène à l'écran la carte que désigne `sel` comme Julien : le segment d'Argent qui
// la porte (un toucher), puis SES replis fermés seulement (un toucher sur chaque titre) — les autres replis
// restent comme il les trouve. Rien trouvé ⇒ false (le contrôle qui suit le dira).
async function ouvrirCarte(pg, sel, { attendre = 15000 } = {}) {
  try { await pg.waitForSelector(sel, { state: 'attached', timeout: attendre }); } catch (_) { return false; }
  const seg = await pg.evaluate((sel) => { const e = document.querySelector(sel); const v = e && e.closest('[data-argent-vue]'); return v ? v.getAttribute('data-argent-vue') : ''; }, sel);
  if (seg) await allerSegment(pg, seg, { attendre, electronique: true });
  await pg.waitForSelector(sel, { state: 'attached', timeout: attendre }).catch(() => {});   // (v4) la feuille ouverte remonte la carte
  // (17 déc., urssaf-accompagne) Au téléphone, une carte du GUIDE de Déclarer (montant, rythme…) est à l'avant de la page, pas dans la
  // feuille du détail : la feuille ouverte par le segment la couvrirait — elle se ferme, comme Julien.
  if (seg === 'declarer' && await pg.evaluate((sel) => { const e = document.querySelector(sel); return !!(e && e.closest('[data-arg-v4dec]')); }, sel)) await fermerFeuillesV4(pg);
  for (let i = 0; i < 4; i++) {
    const id = await pg.evaluate((sel) => { const e = document.querySelector(sel); let d = e && e.parentElement && e.parentElement.closest('details:not([open])'); if (!d) return ''; if (!d.id) d.id = 'banc-repli-' + Math.random().toString(36).slice(2, 8); return d.id; }, sel);
    if (!id) break;
    await pg.click(`#${id} > summary`, { timeout: 20000 });
    await pg.waitForFunction((id) => { const d = document.getElementById(id); return !!(d && d.open); }, id, { timeout: 15000 }).catch(() => {});
  }
  return true;
}
// (2 déc., lot argent-v2) « Facturation électronique » est UNE rangée qui ouvre sa feuille pas à pas : un banc qui lit
// la carte (récap, Factur-X, Super PDP) va au segment « Factures » puis touche la rangée, comme Julien. Code d'avant
// (pas de rangée) : ne fait rien, la carte est déjà à l'écran.
async function ouvrirFacturationElectronique(pg, { attendre = 20000 } = {}) {
  await allerSegment(pg, 'factures', { attendre, electronique: true });
  try { await pg.waitForSelector('[data-fe-ouvrir], [data-fe-carte]', { state: 'attached', timeout: attendre }); } catch (_) { return false; }
  const rangee = await pg.evaluate(() => !!document.querySelector('[data-fe-ouvrir]') && !document.querySelector('[data-fe-feuille]'));
  if (rangee) {
    await pg.click('[data-fe-ouvrir]', { timeout: 20000 });
    await pg.waitForSelector('[data-fe-feuille] [data-fe-carte]', { timeout: 15000 }).catch(() => {});
  }
  return true;
}
module.exports = { ouvrirFacturationElectronique, ouvrirAvanceCompta, ouvrirDetailCompta, allerSegment, ouvrirCarte };
