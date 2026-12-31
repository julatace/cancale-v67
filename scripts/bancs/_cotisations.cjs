// (31 déc.) « Cotisations » (src/declare/EcranCotisations.jsx) est l'écran de Déclarer ; le pas-à-pas (montant, ce qui manque, où, « J'ai déclaré »)
// s'ouvre au toucher. Les bancs qui jugent le pas-à-pas passent par ici, comme lui : la période à déclarer, puis « Déclarer » (ou la ligne d'un compte quand le mois est en cours).
async function ouvrirPas(pg, { attendre = 15000 } = {}) {
  const vis = (s) => pg.locator(s).filter({ visible: true }).first(), toucher = async (s) => { const l = vis(s); await l.scrollIntoViewIfNeeded().catch(() => {}); await l.click({ timeout: 8000 }); await pg.waitForTimeout(350); };
  await pg.waitForFunction(() => [...document.querySelectorAll('[data-cot], [data-dg-question], [data-dg-ca]')].some((x) => x.getClientRects().length), null, { timeout: attendre }).catch(() => {});
  if (await vis('[data-dg-ca]').count() || !(await vis('[data-cot]').count())) return false;
  if (await vis('[data-cot-suivante]').count()) await toucher('[data-cot-suivante]');
  const g = ['[data-cot-geste="declarer"]', '[data-cot-groupe="autres"] button[data-cot-compte]', '[data-cot-toi="detail"]', '[data-cot-manque]', '[data-cot-zero-geste]']; let ok = false;
  for (const s of g) if (await vis(s).count()) { await toucher(s); ok = true; break; }
  if (!ok) return false;
  return pg.waitForFunction(() => [...document.querySelectorAll('[data-dg-ca]')].some((x) => x.getClientRects().length), null, { timeout: 10000 }).then(() => true, () => false);
}
module.exports = { ouvrirPas };
