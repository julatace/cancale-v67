// ── src/ebay/FicheGpsr.jsx — LA FICHE GPSR (22 déc., dropshipping-ecrans) ──────────────────────────────────────────────
// Le fabricant et, s'il est hors de l'UE, la personne responsable dans l'UE ; les avertissements de sécurité (ou SON choix
// « aucun »). Règle : src/ebay/outilsPlus.js (`ficheGpsr`, `manqueGpsr`) ; rangée par `gpsrecrire` (ligne `ebay_gpsr`).
// Ouverte depuis les Outils eBay et depuis le récapitulatif avant publication.
import React, { useState } from 'react';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Bouton, Feuille, Champ } from '../natif/index.js';
import { Pourquoi } from '../natif/Actions.jsx';
import { ficheGpsr, manqueGpsr, nouvelIdGpsr } from './outilsPlus.js';
import { ecrireEbay } from './outilsCommun.jsx';
import './espace-ebay.css';

const CHAMPS_ADRESSE = ['societe', 'rue1', 'ville', 'cp', 'pays', 'email', 'url'];
export function FeuilleGpsr({ compte, headers, fiche, onFermer, onRangee }) {
  const [f, setF] = useState(() => fiche || { id: nouvelIdGpsr(), nom: '', fabricant: {}, responsable: {}, avertissements: '', aucunAvertissement: false });
  const [issue, setIssue] = useState('');
  const pose = (bloc, k) => (v) => setF((x) => ({ ...x, [bloc]: { ...(x[bloc] || {}), [k]: v } }));
  const propre = ficheGpsr(f);
  const manque = manqueGpsr(propre);
  return (
    <Feuille titre={tr('edso.gpsr.fiche')} onFermer={onFermer} attrs={{ 'data-edso-feuille': 'gpsr' }}>
      <Champ libelle={tr('edso.gpsr.nom')} valeur={f.nom} onChange={(v) => setF((x) => ({ ...x, nom: v }))} attrs={{ 'data-edso-gpsr-champ': 'nom' }}/>
      {['fabricant', 'responsable'].map((bloc) => (
        <Groupe key={bloc} titre={tr('edso.gpsr.' + bloc)} attrs={{ 'data-edso-gpsr-bloc': bloc }}>
          <div className="edso-champs">{CHAMPS_ADRESSE.map((k) => <Champ key={k} libelle={tr('edso.gpsr.c.' + k)} valeur={(f[bloc] && f[bloc][k]) || ''} onChange={pose(bloc, k)} inputMode={k === 'email' ? 'email' : k === 'url' ? 'url' : 'text'} attrs={{ 'data-edso-gpsr-champ': bloc + '.' + k }}/>)}</div>
        </Groupe>
      ))}
      <label className="edso-texte"><span className="n-champ-libelle">{tr('edso.gpsr.avertissements')}</span>
        <textarea rows={3} maxLength={500} value={f.avertissements || ''} onChange={(e) => setF((x) => ({ ...x, avertissements: e.target.value }))} data-edso-gpsr-champ="avertissements"/></label>
      <Rangee titre={tr('edso.gpsr.aucun')} interrupteur={{ actif: !!f.aucunAvertissement, libelle: tr('edso.gpsr.aucun'), onChange: (v) => setF((x) => ({ ...x, aucunAvertissement: !!v })), attrs: { 'data-edso-gpsr-aucun': '' } }}/>
      <Groupe titre={tr(manque.length ? 'edso.gpsr.manque' : 'edso.gpsr.complete')} attrs={{ 'data-edso-gpsr-manque': manque.join(',') || 'aucun' }}>
        {manque.map((m) => <Rangee key={m} titre={tr('edso.gpsr.m.' + m)}/>)}
      </Groupe>
      <div className="edso-actions"><Bouton variante="plein" indisponible={!propre} onClick={async () => {
        const r = await ecrireEbay('gpsrecrire', { op: 'fiche', fiche: propre }, compte, headers);
        if (r && r.ok !== false) { onRangee && onRangee(r); onFermer(); } else setIssue((r && r.error) || tr('edso.refus'));
      }} attrs={{ 'data-edso-gpsr-ranger': '' }}>{tr('edso.ranger')}</Bouton></div>
      {issue ? <p className="edso-issue" role="status">{issue}</p> : null}
      <Pourquoi>{tr('edso.gpsr.pourquoi')}</Pourquoi>
    </Feuille>
  );
}
