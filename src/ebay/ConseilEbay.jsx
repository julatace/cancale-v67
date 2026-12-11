// ── src/ebay/ConseilEbay.jsx — LE ROBOT QUI CONSEILLE, en tête de l'espace eBay (11 déc., Julien : « fais un robot qui conseille ») ──
// UNE ligne v4 : le robot (src/robot/Robot.jsx, le dessin de l'extension — jamais un second robot), UNE phrase courte, la rangée
// entière mène au geste en un toucher, « Pas maintenant » (×) l'écarte jusqu'à ce que son fait change (src/ebay/conseils.js).
// Point d'accroche du lot robot-conseiller : quand `src/conseils/LigneConseil.jsx` existera, cette ligne se remplace par elle
// (mêmes conseils, même contrat) — rien d'autre à changer ici.
// Rien ne se montre tant que les faits ne sont pas lus (« pas su » ⇒ le robot se tait) ; « tout est à jour » seulement quand c'est vrai.
import React from 'react';
import { tr, date as dateTr, heure as heureTr, nombre } from '../i18n/index.js';
import Robot from '../robot/Robot.jsx';
import { conseilAMontrer, ecarter } from './conseils.js';
import './conseil-ebay.css';

const CLE = 'vrm_ebay_conseils_ecartes';
const lireEcartes = () => { try { const v = JSON.parse(window.localStorage.getItem(CLE) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };

// La phrase d'un conseil (pluriel : une clé `.un` pour 1).
export function phraseConseil(c) {
  const v = { ...(c.phrase.v || {}) };
  if (v.limite) v.date = dateTr(v.limite, { weekday: 'long' }) + ' ' + heureTr(v.limite);
  if (v.n != null) v.n = nombre(v.n) + (v.plus || '');
  const un = c.phrase.v && c.phrase.v.n === 1 ? tr(c.phrase.cle + '.un', v) : null;
  return un && un !== c.phrase.cle + '.un' ? un : tr(c.phrase.cle, v);
}

export default function ConseilEbay({ donnees, onGeste = null, maintenant }) {
  const [ecartes, setEcartes] = React.useState(lireEcartes);
  const choix = conseilAMontrer(donnees, ecartes, maintenant || Date.now());
  if (!choix) return null;
  if (choix.sorte === 'bien') return (
    <div className="econ" data-econ="bien" role="status">
      <Robot attitude="bien" taille={28}/>
      <span className="econ-phrase">{tr('econ.bien')}</span>
    </div>
  );
  const c = choix.conseil;
  const pasMaintenant = () => { const n = ecarter(ecartes, c, Date.now()); setEcartes(n); try { window.localStorage.setItem(CLE, JSON.stringify(n)); } catch (_) {} };
  return (
    <div className="econ" data-econ={c.id} data-econ-urgence={c.urgence} data-econ-n={c.preuve.n}>
      <button type="button" className="econ-corps" onClick={onGeste ? () => onGeste(c.geste, c) : undefined} data-econ-geste={c.geste.ecran}>
        <Robot attitude="afaire" taille={28}/>
        <span className="econ-textes"><span className="econ-phrase">{phraseConseil(c)}</span><span className="econ-geste">{tr(c.geste.cle)}</span></span>
      </button>
      <button type="button" className="econ-ecarter" aria-label={tr('econ.pasMaintenant')} title={tr('econ.pasMaintenant')} onClick={pasMaintenant} data-econ-ecarter="">
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </div>
  );
}
