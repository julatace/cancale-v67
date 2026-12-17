// ── « RÉCAP COMPTABLE » : CHOISIR UNE PÉRIODE, TÉLÉCHARGER LE PDF (17 déc., recap-pdf-17dec) ─────────────────────────────────
// Ouvert depuis Argent (le « ⋯ » : « Récap comptable »). Une feuille sobre : Mois · Trimestre · Année, la période (la plus récente
// d'abord), UN bouton plein « Télécharger le PDF ». Le document se fabrique DANS le navigateur (pdf-lib, chargé à ce moment-là) :
// aucune fonction serveur, aucune API payante. Les chiffres viennent des propriétaires (`recap.donnees(periode)`, src/ecrans/Compta.jsx
// → src/recapPeriode.js) : rien n'est recalculé ici. Chargé À PART avec ses textes (`ajouterTextes`, 5 langues).
import React from 'react';
import { tr, ajouterTextes, localeCourante } from '../../i18n/index.js';
import { Feuille, Bouton, Segmente, Groupe, Rangee } from '../index.js';
import { periodesRecap, TYPES_PERIODE, pdfRecapPeriode, nomFichierRecapPeriode } from '../../recapPeriode.js';
import fr from '../../i18n/langues/fr/recapPdf.js';
import en from '../../i18n/langues/en/recapPdf.js';
import es from '../../i18n/langues/es/recapPdf.js';
import it from '../../i18n/langues/it/recapPdf.js';
import de from '../../i18n/langues/de/recapPdf.js';

ajouterTextes({ fr, en, es, it, de });

const telecharger = (octets, nom) => {
  const url = URL.createObjectURL(new Blob([octets], { type: 'application/pdf' }));
  const a = document.createElement('a'); a.href = url; a.download = nom; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};

export default function RecapPdfFeuille({ recap, onFermer }) {
  const P = React.useMemo(() => periodesRecap(Date.now()), []);
  const [type, setType] = React.useState('mois');
  const [cle, setCle] = React.useState(P.mois[0].cle);
  const [etat, setEtat] = React.useState('');   // '' · 'prepare' · 'fait' · 'erreur'
  const liste = P[type] || P.mois;
  const choisie = liste.find((p) => p.cle === cle) || liste[0];
  const changerType = (t) => { setType(t); setCle((P[t] || P.mois)[0].cle); setEtat(''); };
  const lancer = async () => {
    if (etat === 'prepare' || !recap || typeof recap.donnees !== 'function') return;
    setEtat('prepare');
    try {
      const d = await recap.donnees(choisie);
      const octets = await pdfRecapPeriode(d);
      telecharger(octets, nomFichierRecapPeriode(d));
      setEtat('fait');
    } catch (_) { setEtat('erreur'); }
  };
  // Le nom de la période dans la langue de l'app (le PDF, lui, est en français : un document pour l'URSSAF).
  const maj = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const nomPeriode = (p) => {
    const d = new Date(p.de);
    if (p.type === 'annee') return String(d.getFullYear());
    if (p.type === 'trimestre') return tr('rcp.trim', { t: String(Math.floor(d.getMonth() / 3) + 1), a: String(d.getFullYear()) });
    return maj(d.toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' }));
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('rcp.titre')} detente="pleine" attrs={{ 'data-rcp-feuille': '' }}
      pied={<Bouton variante="plein" onClick={lancer} chargement={etat === 'prepare'} indisponible={!recap} attrs={{ 'data-rcp-telecharger': '', 'data-rcp-periode': choisie.cle }}>{tr('rcp.telecharger')}</Bouton>}>
      <Segmente libelle={tr('rcp.periode')} valeur={type} onChange={changerType}
        options={TYPES_PERIODE.map((t) => ({ cle: t, libelle: tr('rcp.type.' + t), attrs: { 'data-rcp-type': t } }))}/>
      <Groupe pied={etat === 'erreur' ? tr('rcp.erreur') : etat === 'fait' ? tr('rcp.fait') : tr('rcp.pied')}>
        {liste.map((p) => <Rangee key={p.cle} titre={nomPeriode(p)} fin={p.cle === choisie.cle ? 'coche' : null} onClick={() => { setCle(p.cle); setEtat(''); }}
          attrs={{ 'data-rcp-choix': p.cle, 'aria-current': p.cle === choisie.cle ? 'true' : undefined }}/>)}
      </Groupe>
    </Feuille>
  );
}
