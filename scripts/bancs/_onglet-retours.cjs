// (27 déc., Julien : les retours « dans un onglet exprès ») Sur Achats, les cartes de retour vivent dans l'onglet « Retours » : un banc qui les
// regarde l'ouvre comme lui, d'un toucher. Au téléphone comme à l'ordinateur ; l'onglet absent ⇒ rien (le contrôle qui suit le dira).
'use strict';
module.exports.ouvrirRetours = async (pg) => {
  const s = '[data-av-pastille="retours"]';
  const b = await pg.waitForSelector(s, { timeout: 45000 }).catch(() => null);
  if (!b) return false;
  await pg.click(s).catch(() => {});
  await pg.waitForSelector('[data-av3="retours"]', { timeout: 10000 }).catch(() => {});
  return true;
};
