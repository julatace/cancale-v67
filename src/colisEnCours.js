// (31 déc., réunion — poids) Partie LÉGÈRE, chargée au démarrage ; le reste du module ne part qu'à l'ouverture de son écran.
const nombreOk = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
// `aExpedier` : le résultat de `aExpedierPourCarte` ({ n, auMoins }) ; `retirer` : la ligne
// `vrm_colis_retirer` publiée. Pas publié ⇒ `null` (« — »), jamais 0.
export function colisEnCours(aExpedier, retirer) {
  const ex = aExpedier && nombreOk(aExpedier.n) ? { n: aExpedier.n, auMoins: !!aExpedier.auMoins } : { n: null, auMoins: false };
  const re = retirer && typeof retirer === 'object' && nombreOk(Number(retirer.total)) && retirer.total !== null
    ? { n: Math.round(Number(retirer.total)), auMoins: Number(retirer.enVerification) > 0 } : { n: null, auMoins: false };
  return { aExpedier: ex, aRetirer: re };
}
