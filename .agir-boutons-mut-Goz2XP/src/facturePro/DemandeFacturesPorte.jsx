// (11 déc., lot factures-pro-11dec) LA PORTE du pop-up « Envoyer la facture à l'acheteur ? » dans la coque : rien n'est chargé
// pour qui n'a pas de fiche « Ma facture » (une lecture partagée de la fiche, src/facturePro/fiche.js — la même que Ma journée) ;
// sinon le pop-up (src/facturePro/DemandeFactures.jsx), À LA DEMANDE, après le premier écran.
import React from 'react';
import { lireCfgPartagee } from './fiche.js';
import { lazySur } from '../chargementSur.js';

const DemandeFactures = lazySur(() => import('./DemandeFactures.jsx'));
export const ficheUtile = (f) => !!(f && typeof f === 'object' && (String(f.siret || '').trim() || String(f.nom || '').trim()));

export default function DemandeFacturesPorte({ deps, pret = false, silence = false }) {
  const [fiche, setFiche] = React.useState(undefined);
  React.useEffect(() => {
    if (!pret || fiche !== undefined) return undefined;
    let m = false;
    const t = setTimeout(() => { lireCfgPartagee(deps).then((f) => { if (!m) setFiche(ficheUtile(f)); }).catch(() => { if (!m) setFiche(false); }); }, 1500);
    return () => { m = true; clearTimeout(t); };
  }, [pret, fiche, deps]);
  if (!pret || !fiche) return null;
  return <React.Suspense fallback={null}><DemandeFactures deps={deps} pret={pret} silence={silence}/></React.Suspense>;
}
