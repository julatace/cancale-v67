// ── « VRM PROPOSE UN N° », L'HÔTE (31 déc., réunion — poids) : au démarrage, l'interrupteur seul ; la feuille
// (src/numeros/PropositionsNumeros.jsx) se charge au premier toucher.
import React from 'react';
import { lazySur } from '../chargementSur.js';
import { usePropositionsNum } from './propositionsPub.js';
const Feuille = lazySur(() => import('./PropositionsNumeros.jsx'));

let _ouvrir = null;
export const ouvrirPropositionsNum = () => { if (_ouvrir) _ouvrir(); };

export function PropositionsNumerosHost({ load, save }) {
  const [ouverte, setOuverte] = React.useState(false);
  const l = usePropositionsNum();
  React.useEffect(() => { _ouvrir = () => setOuverte(true); return () => { _ouvrir = null; }; }, []);
  React.useEffect(() => { if (ouverte && Array.isArray(l) && !l.length) setOuverte(false); }, [ouverte, l]);
  if (!ouverte || !Array.isArray(l) || !l.length) return null;
  return <React.Suspense fallback={null}><Feuille load={load} save={save} liste={l} onFermer={() => setOuverte(false)}/></React.Suspense>;
}
