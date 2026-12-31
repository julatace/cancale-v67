// ══════════════════════════════════════════════════════════════════════════════
//  « CLÔTURER L'ANNÉE » (11 nov.) — Argent → Déclarer, de décembre à mai
//  Les DONNÉES seulement : chaque état vient de src/clotureAnnee.js, qui RANGE les
//  règles des propriétaires (aucun chiffre recalculé ici). La FORME est dans
//  src/ClotureVue.jsx (1er déc., lot cloture-simple : anneau, groupes, une étiquette
//  et un verbe par étape, le détail sous « Pourquoi ? »). Rien n'est écrit, sauf
//  « J'ai fini » (SON clic, confirmé) et « Rouvrir la liste ».
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { clotureAnnee, anneeACloturer, enregistrementCloture, CLE_CLOTURE, DEMANDE_CLOTURE } from './clotureAnnee.js';
import { caAnnee, declarationRevenus, jaugeSeuils, optionsMicro } from './microEntreprise.js';
import { dac7ParPlateforme } from './seuilsAnnee.js';
import { moisCouvertParPublication } from './beneficeNoms.js';
import { useInventaireAnnuel } from './InventaireAnnuel.jsx';
import { AUTH, Icon, askConfirm, beneficeDesJours, cleNum, lireBeneficeJours, lireDeclarations, load, montantAPayerUrssaf, moisDeclare, save, tauxUrssaf, useLigneSynchro, useLigneUrssaf, useRegimeFiscal } from './App.jsx';
import { tr } from './i18n/index.js';
import ClotureVue from './ClotureVue.jsx';
import './styles-mois-boucle.css';
import './styles-cloture-annee.css';

// (31 déc., cotisations 2027) `montantAPayerUrssaf` : `montantPeriodeUrssaf` sans ce que Vinted ou eBay a déjà prélevé.
export const REGLES_CLOTURE = { caAnnee, declarationRevenus, jaugeSeuils, dac7ParPlateforme, montantPeriodeUrssaf: montantAPayerUrssaf, moisDeclare, beneficeDesJours, moisCouvert: moisCouvertParPublication };

const lireCloture = () => { const v = load(CLE_CLOTURE, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
const lireFreq = () => (load('vinted_urssaf_freq', 'trimestriel') === 'mensuel' ? 'mensuel' : 'trimestriel');
const lireOptions = () => optionsMicro(load('vrm_micro_options', null));

export default function ClotureAnnee({ portes = {}, maintenant: maintenantProp }) {
  const maintenant = maintenantProp || Date.now();
  const annee = anneeACloturer(maintenant);
  const regime = useRegimeFiscal();
  const ligneU = useLigneUrssaf();
  const [pub, pret] = useLigneSynchro('vrm_benefice_jours', lireBeneficeJours);
  const [reg, regPret] = useLigneSynchro('vrm_urssaf_declare', lireDeclarations);
  const [cloture, cloPret] = useLigneSynchro(CLE_CLOTURE, lireCloture);
  const [freq] = useLigneSynchro('vinted_urssaf_freq', lireFreq);
  const [opts] = useLigneSynchro('vrm_micro_options', lireOptions);
  const inv = useInventaireAnnuel(AUTH.user?.id || '', cleNum);
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (!DEMANDE_CLOTURE.at || Date.now() - DEMANDE_CLOTURE.at > 30000) return;
    DEMANDE_CLOTURE.at = 0;
    try { if (ref.current) ref.current.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (_) {}
  });
  if (annee == null || regime === 'particulier') return null;
  const K = clotureAnnee({ annee, maintenant, ligne: pret ? ligneU : undefined, joursBenef: pret ? pub : undefined, inventaire: inv,
    declare: regPret ? reg : undefined, regime, freq, taux: tauxUrssaf(), liberatoire: opts.liberatoire, activite: opts.activite || 'vente',
    cloture: cloPret ? cloture : undefined, R: REGLES_CLOTURE });
  if (!K) return null;
  const finir = async () => {
    const reste = K.aFaire + K.passu;
    const ok = await askConfirm({ title: tr('clo.confTitre', { annee: String(K.annee) }),
      desc: reste ? tr('clo.confReste', { n: reste }) : tr('clo.confNet'),
      ok: tr('clo.fini'), cancel: tr('clo.annuler') });
    if (!ok) return;
    save(CLE_CLOTURE, { ...lireCloture(), [String(K.annee)]: enregistrementCloture(K, Date.now()) });
  };
  const rouvrir = () => { const c = { ...lireCloture() }; delete c[String(K.annee)]; save(CLE_CLOTURE, c); };
  return <ClotureVue K={K} portes={portes} Icon={Icon} onFinir={finir} onRouvrir={rouvrir} sectionRef={ref}/>;
}
