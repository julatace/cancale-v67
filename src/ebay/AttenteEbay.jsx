// ── src/ebay/AttenteEbay.jsx — LES ONGLETS EBAY PENDANT LA LECTURE (27 déc. 2026) ─────────────────────────────────────────────────
// Au téléphone, rien ne bouge pendant qu'eBay répond : des rangées à la taille des vraies (src/ebay/refonte-tel-ebay.css) tiennent la
// place. À l'ordinateur elles ne se montrent pas (`hidden`, levé par la feuille du téléphone) : sa phrase « Lecture… » reste.
//   <AttenteLignes n={5} forme="annonce|message|offre|demande" recherche/>
//   <LecturesEbay> … useLectureEbay('retours', enCours) … : l'écran « Retours et litiges » lit quatre choses ; il se montre d'un coup
//   quand les quatre ont répondu (lu, vide ou refusé : une panne se dit, elle ne tient pas l'écran).
import React from 'react';
import { tr } from '../i18n/index.js';

export function AttenteLignes({ n = 5, forme = 'annonce', recherche = false, titre = false }) {
  return (
    <div className="ebt-sq" hidden data-ebt-attente={forme} role="status" aria-label={tr('etel.lecture')}>
      {recherche ? <i className="ebt-os ebt-sq-champ" aria-hidden="true"/> : null}
      {titre ? <i className="ebt-os ebt-sq-titre" aria-hidden="true"/> : null}
      {Array.from({ length: n }, (_, i) => (
        <div key={'os-' + i} className="ebt-sq-ligne" aria-hidden="true">
          {forme === 'demande' || forme === 'offre' ? null : <i className="ebt-os ebt-sq-photo"/>}
          <span className="ebt-sq-textes"><i className="ebt-os" style={{ width: ['72%', '58%', '66%'][i % 3] }}/><i className="ebt-os" style={{ width: ['44%', '52%', '38%'][i % 3] }}/></span>
        </div>
      ))}
    </div>
  );
}

const Lectures = React.createContext(null);
export function useLectureEbay(nom, enCours) {
  const poser = React.useContext(Lectures);
  React.useEffect(() => { if (poser) poser(nom, !!enCours); }, [poser, nom, enCours]);
}
// `noms` : les lectures attendues. Rend [premiereAttente, uneLectureEnCours, Fournisseur].
export function useLecturesEbay(noms) {
  const [etat, setEtat] = React.useState({});
  const poser = React.useCallback((nom, enCours) => setEtat((e) => {
    const a = e[nom] || {}, b = { vue: a.vue || !enCours, enCours };
    return a.vue === b.vue && a.enCours === b.enCours ? e : { ...e, [nom]: b };
  }), []);
  const premiere = noms.some((x) => !(etat[x] && etat[x].vue));
  const enCours = noms.some((x) => etat[x] && etat[x].enCours);
  return [premiere, enCours, poser];
}
export const LecturesEbay = ({ poser, children }) => <Lectures.Provider value={poser}>{children}</Lectures.Provider>;
