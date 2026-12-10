// ════════════════════════════════════════════════════════════════════════════
//  Basculer le mode sombre depuis Paramètres (9 déc., maquette v4 40 VALIDÉE).
//  « Mode sombre » n'est plus une rangée à interrupteur : c'est la pilule « Sombre » du thème, en tête d'« Apparence »,
//  qui porte `data-reglage-sombre` (« on » quand l'app est en sombre, « off » sinon). Basculer = le même geste que
//  l'ancien interrupteur (`toggleDark` : sombre ⇒ « Clair », sinon ⇒ « Sombre »), un choix explicite, synchronisé
//  (`vinted_dark`).
//  Ouvre « Apparence » si la pilule n'est pas à l'écran (premier écran de Paramètres au téléphone).
//  Rend { ok, avant } ; ok = false si la pilule n'a pas été trouvée (un banc ne meurt pas, il rapporte).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
async function basculerSombre(pg, { attente = 20000 } = {}) {
  const vue = () => pg.locator('[data-reglage-sombre]:visible');
  const fin = Date.now() + attente;
  while (Date.now() < fin && !(await vue().count())) {
    const ouvrir = pg.locator('[data-categorie-ouvrir="apparence"]:visible').first();
    if (await ouvrir.count()) { await ouvrir.click({ timeout: 5000 }).catch(() => {}); }
    await pg.waitForTimeout(500);
  }
  if (!(await vue().count())) return { ok: false, avant: null };
  const avant = await vue().first().getAttribute('data-reglage-sombre');
  const cible = avant === 'on' ? pg.locator('[data-apparence="clair"]:visible').first() : vue().first();
  try { await cible.click({ timeout: 5000 }); } catch (_) { return { ok: false, avant }; }
  return { ok: true, avant };
}
module.exports = { basculerSombre };
