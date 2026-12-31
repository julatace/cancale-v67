// (31 déc.) « Cotisations » (src/declare/EcranCotisations.jsx) est l'écran de Déclarer ; le pas-à-pas (montant, ce qui manque, où, « J'ai déclaré »)
// s'ouvre au toucher. Les bancs qui jugent le pas-à-pas passent par ici, comme lui : la période à déclarer, puis « À déclarer toi-même ».
async function ouvrirPas(pg, { attendre = 15000 } = {}) {
  const vis = (s) => pg.locator(s).filter({ visible: true }).first(), toucher = async (s) => { const l = vis(s); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 8000 }); await pg.waitForTimeout(350); };
  await pg.waitForFunction(() => [...document.querySelectorAll('[data-cot], [data-dg-question], [data-dg-ca]')].some((x) => x.getClientRects().length), null, { timeout: attendre }).catch(() => {});
  if (await vis('[data-dg-ca]').count() || !(await vis('[data-cot]').count())) return false;
  if (await vis('[data-cot-suivante]').count()) await toucher('[data-cot-suivante]');
  for (let i = 0; i < 6 && await vis('[data-cot-choix="nsp"]').count(); i++) await toucher('[data-cot-choix="nsp"]');
  if (!(await vis('[data-cot-toi="reste"]').count())) return false;
  await toucher('[data-cot-toi="reste"]');
  return pg.waitForFunction(() => [...document.querySelectorAll('[data-dg-ca]')].some((x) => x.getClientRects().length), null, { timeout: 10000 }).then(() => true, () => false);
}
module.exports = { ouvrirPas };
