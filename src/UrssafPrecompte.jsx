// ════════════════════════════════════════════════════════════════════════════
//  « PRÉLEVÉ PAR TES SITES » (22 déc. 2026, refaite le 31 déc. pour les cotisations 2027)
// ════════════════════════════════════════════════════════════════════════════
// La règle : src/urssafPrecompte.js (pure) ; les faits : docs/passation/2026-12-31-cotisations-2027.md.
// UN mois à la fois : ce que Vinted ou eBay a déjà prélevé (LU ; l'ESTIMÉ est dit et écrit à part, jamais additionné), et UNE ligne par
// compte pro, où il répond une fois : « Prélève » (son taux, facultatif) · « Aucun taux ce mois-ci » · « Pas concerné ».
// Rien avant le 1er janvier 2027 (heure de Paris), rien sans compte pro : un compte particulier seul ne voit pas cette carte.
// (31 déc. au soir) Les deux chiffres sont NOMMÉS : des VENTES à déclarer, des COTISATIONS prélevées ; ceux du mois affiché, jamais de l'année.
// Tant qu'une réponse manque, les ventes sont dites « au moins ». Jamais « encaissé ».
import React from 'react';
import { load, fmt, useComptesEbay, useTypesVinted, useLigneSynchro, tauxUrssaf } from './App.jsx';
import { tr } from './i18n/index.js';
import { CLE_RELEVE_PRECOMPTE, CLE_RETENUES, DEBUT_PRECOMPTE, typesEbayDuRegistre, lireReleve, etatRetenue, retenueDeVente, moisAParis } from './urssafPrecompte.js';

const lireBrut = () => { const v = load(CLE_RELEVE_PRECOMPTE, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };

// Les comptes eBay (types LUS) et le relevé recopié — une lecture, pour la carte, la prévision et le registre.
const lireRetenues = () => { const v = load(CLE_RETENUES, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; };
// Sur UNE vente Vinted versée depuis 2027 : ce que Vinted a prélevé et ce qui arrive sur le solde. LU, ou « estimé » sur SA réponse ; sinon rien.
export function RetenueVente({ prix, tx, uid, versements }) {
  const verse = versements && tx != null ? versements[String(tx)] : null, t = verse ? Date.parse(verse) : NaN, ym = Number.isFinite(t) ? moisAParis(t) : '';
  if (prix == null || !ym || ym < DEBUT_PRECOMPTE.Vinted) return null;
  const lus = versements.__vrmRetenues, r = retenueDeVente({ prixC: Math.round(Number(prix) * 100), ym, plateforme: 'Vinted', lu: lus instanceof Map ? lus.get(String(tx)) || null : null, etat: etatRetenue(load(CLE_RETENUES, null), 'Vinted', uid == null ? null : String(uid), ym), tauxDefaut: tauxUrssaf(ym) });
  if (!r || r.cotC == null) return null;
  const e = r.source === 'estime' ? '≈ ' : '';
  return <>
    <div className="vrm-recap-ligne" data-retenue-vente={r.cotC} data-retenue-source={r.source}><dt>{tr('upc.v.preleve', { t: tauxTxt(r.taux) })}{e ? ` · ${tr('upc.estime')}` : ''}</dt><dd>{e}{eur(r.cotC)}</dd></div>
    <div className="vrm-recap-ligne" data-retenue-net={r.netC}><dt>{tr('upc.v.verse')}</dt><dd>{e}{eur(r.netC)}</dd></div>
  </>;
}
export function usePrecompte() {
  const comptes = useComptesEbay();
  const typesVinted = useTypesVinted();   // (22 déc., Vinted comme eBay) le type LU de chaque compte Vinted (src/comptePro.js)
  const [brut, pret] = useLigneSynchro(CLE_RELEVE_PRECOMPTE, lireBrut);
  // (23 déc., train app 5) des valeurs STABLES d'un rendu à l'autre : Comptabilité (toujours montée) ne recalcule pas son
  // précompte à chaque rendu (banc rendus-moteur M3).
  const types = React.useMemo(() => typesEbayDuRegistre(comptes), [comptes]);
  const b = pret ? brut : null;
  const releve = React.useMemo(() => lireReleve(b), [b]);
  // (31 déc., cotisations 2027) SA réponse par compte (« Vinted prélève », taux), relue à chaque réponse.
  const [retenues, pretR] = useLigneSynchro(CLE_RETENUES, lireRetenues);
  const reglage = pretR ? retenues : null;
  const ctx = React.useMemo(() => ({ types, typesVinted, releve, reglage, taux: tauxUrssaf }), [types, typesVinted, releve, reglage]);
  return React.useMemo(() => ({ ...ctx, ctx, comptesEbay: comptes, brut: b, pret: pret && pretR }), [ctx, comptes, b, pret, pretR]);
}

const eur = (c) => (c == null ? '—' : fmt(c / 100));
const tauxTxt = (t) => (t == null ? '' : String(Math.round(t * 1000) / 1000).replace('.', ','));
