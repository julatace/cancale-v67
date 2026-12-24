// ── src/ebay/GpsrEbay.jsx — « SÉCURITÉ DES PRODUITS (UE) » DANS LE RÉCAPITULATIF AVANT « PUBLIER » (24 déc. 2026, n° 69) ──
// Une rangée : ce qui partira pour la MARQUE de l'article (fabricant, personne responsable dans l'UE, avertissements),
// ou « non renseignée ». Elle se touche : une feuille où il tape ces informations UNE fois pour la marque (gardées,
// src/ebay/gpsr.js) ; les annonces suivantes de la même marque les emportent seules. Facultatif pour un particulier,
// exigé par eBay pour un vendeur pro de l'UE (c'est dit, jamais bloquant ici : eBay répond à la vérification).
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Bouton, Champ, Pourquoi } from '../natif/index.js';
import { gpsrDeMarque, enregistrerGpsr, marqueDesLignes } from './gpsr.js';

const VIDE = { nom: '', rue: '', ville: '', codePostal: '', pays: '', email: '', telephone: '' };
const CHAMPS = ['nom', 'rue', 'codePostal', 'ville', 'pays', 'email', 'telephone'];
// Une partie est-elle utilisable par eBay ? (la même exigence que la route, api/_lib/ebay-gpsr.js)
export const partieComplete = (p) => !!(p && String(p.nom || '').trim() && ((p.rue && p.ville && p.codePostal && /^[A-Za-z]{2}$/.test(String(p.pays || '').trim())) || String(p.email || '').trim() || String(p.telephone || '').trim()));

function useGpsr(marque) {
  const [, setT] = React.useState(0);
  React.useEffect(() => { const f = () => setT((t) => t + 1); window.addEventListener('vrm:gpsr', f); return () => window.removeEventListener('vrm:gpsr', f); }, []);
  return marque ? gpsrDeMarque(marque) : null;
}

export default function GpsrEbay({ recap }) {
  const lAsp = recap && Array.isArray(recap.lignes) ? recap.lignes.find((l) => l.cle === 'aspects') : null;
  const marque = marqueDesLignes(lAsp && lAsp.vars ? lAsp.vars.liste : []);
  const g = useGpsr(marque);
  const [ouvert, setOuvert] = React.useState(false);
  const resume = g ? [g.fabricant && g.fabricant.nom ? tr('gpsr.fabricantDe', { nom: g.fabricant.nom }) : '', g.responsable && g.responsable.nom ? tr('gpsr.responsableDe', { nom: g.responsable.nom }) : '', g.avertissements ? tr('gpsr.avecAvert') : ''].filter(Boolean).join(' · ') : '';
  return (
    <Groupe titre={tr('gpsr.titre')} pied={tr('gpsr.pied')} attrs={{ 'data-ebay-recap-groupe': 'gpsr' }}>
      <Rangee titre={marque ? tr('gpsr.pourMarque', { marque }) : tr('gpsr.sansMarque')} sousTitre={marque ? (resume || tr('gpsr.vide')) : tr('gpsr.sansMarque.geste')} sousLignes={2} lignes={2}
        fin={marque ? 'chevron' : null} onClick={marque ? () => setOuvert(true) : null} attrs={{ 'data-ebay-gpsr': g ? 'rempli' : marque ? 'vide' : 'sans-marque' }}/>
      {ouvert ? <FeuilleGpsr marque={marque} g={g} onFermer={() => setOuvert(false)}/> : null}
    </Groupe>
  );
}

function FeuilleGpsr({ marque, g, onFermer }) {
  const [f, setF] = React.useState({ ...VIDE, ...((g && g.fabricant) || {}) });
  const [r, setR] = React.useState({ ...VIDE, ...((g && g.responsable) || {}) });
  const [a, setA] = React.useState((g && g.avertissements) || '');
  const remplie = (p) => Object.values(p).some((x) => String(x || '').trim());
  const fOk = !remplie(f) || partieComplete(f), rOk = !remplie(r) || partieComplete(r);
  const ok = fOk && rOk && a.length <= 120 && (remplie(f) || remplie(r) || a.trim());
  const partie = (p, set, cle) => CHAMPS.map((k) => (
    <Champ key={cle + k} libelle={tr('gpsr.champ.' + k)} valeur={p[k] || ''} inputMode={k === 'email' ? 'email' : k === 'telephone' ? 'tel' : 'text'}
      onChange={(v) => set((x) => ({ ...x, [k]: k === 'pays' ? v.toUpperCase().slice(0, 2) : v }))} attrs={{ 'data-gpsr-champ': cle + '.' + k }}/>
  ));
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('gpsr.feuille', { marque })} detente="pleine" attrs={{ 'data-gpsr-feuille': '1' }}
      pied={<Bouton variante="plein" large indisponible={!ok} raison={!ok ? tr('gpsr.incomplet') : ''} attrs={{ 'data-gpsr-enregistrer': ok ? '1' : '0' }}
        onClick={() => { enregistrerGpsr(marque, { fabricant: remplie(f) ? f : null, responsable: remplie(r) ? r : null, avertissements: a.trim() }); onFermer(); }}>{tr('gpsr.enregistrer')}</Bouton>}>
      <Groupe titre={tr('gpsr.fabricant')} pied={fOk ? tr('gpsr.fabricant.pied') : tr('gpsr.partieIncomplete')}>{partie(f, setF, 'fabricant')}</Groupe>
      <Groupe titre={tr('gpsr.responsable')} pied={rOk ? tr('gpsr.responsable.pied') : tr('gpsr.partieIncomplete')}>{partie(r, setR, 'responsable')}</Groupe>
      <Groupe titre={tr('gpsr.avertissements')} pied={tr('gpsr.avertissements.pied', { n: a.length })}>
        <label className="n-champ" data-gpsr-champ="avertissements">
          <span className="n-champ-libelle">{tr('gpsr.avertissements.libelle')}</span>
          <textarea className="n-champ-saisie" rows={2} maxLength={120} value={a} onChange={(e) => setA(e.target.value)}/>
        </label>
      </Groupe>
      <Pourquoi>{tr('gpsr.pourquoi')}</Pourquoi>
    </Feuille>
  );
}
