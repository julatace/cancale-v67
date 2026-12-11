// ── src/ebay/ConseilEbay.jsx — LE ROBOT QUI CONSEILLE, en tête de l'espace eBay (11 déc., Julien : « fais un robot qui conseille ») ──
// UNE ligne v4 : le robot (src/robot/Robot.jsx, le dessin de l'extension — jamais un second robot), UNE phrase courte, la rangée
// entière mène au geste en un toucher, « Pas maintenant » (×) l'écarte jusqu'à ce que son fait change (src/ebay/conseils.js).
// Le moteur commun (src/conseils/LigneConseil.jsx) montre ces MÊMES conseils sur Ma journée : cette ligne les publie
// (`publier`, l'espace eBay seulement) sous `ebay.conseils` (src/ebay/conseils.js `aPublier`, `donneesEbay`).
// Rien ne se montre tant que les faits ne sont pas lus (« pas su » ⇒ le robot se tait) ; « tout est à jour » seulement quand c'est vrai.
import React from 'react';
import { tr, date as dateTr, heure as heureTr } from '../i18n/index.js';
import Robot from '../robot/Robot.jsx';
import { conseilAMontrer, ecarter, aPublier, SOURCE_EBAY } from './conseils.js';
import { publierChiffre } from '../accompagnement.js';
import './conseil-ebay.css';

const CLE = 'vrm_ebay_conseils_ecartes';
const lireEcartes = () => { try { const v = JSON.parse(window.localStorage.getItem(CLE) || '{}'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };

// La phrase d'un conseil (pluriel {one, other} choisi par `tr` sur `n`, resté un NOMBRE).
export function phraseConseil(c) {
  const v = { ...(c.phrase.v || {}) };
  if (v.limite) v.date = dateTr(v.limite, { weekday: 'long' }) + ' ' + heureTr(v.limite);
  if (v.plus == null) v.plus = '';
  return tr(c.phrase.cle, v);
}

export default function ConseilEbay({ donnees, onGeste = null, maintenant, publier = false }) {
  const [ecartes, setEcartes] = React.useState(lireEcartes);
  const choix = conseilAMontrer(donnees, ecartes, maintenant || Date.now());
  // Ma journée relit ce que l'espace a jugé (jamais les données brutes) ; republié seulement quand les conseils changent.
  const pub = publier ? aPublier(donnees) : null;
  const cle = pub ? JSON.stringify(pub.conseils) : '';
  React.useEffect(() => { if (pub) publierChiffre(SOURCE_EBAY, pub); }, [cle]);   // eslint-disable-line react-hooks/exhaustive-deps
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
      <button type="button" className="econ-corps" onClick={onGeste ? () => onGeste(c.geste, c) : undefined} data-econ-geste={c.geste.ecran} data-econ-ouvrir={c.id}>
        <Robot attitude="afaire" taille={28}/>
        <span className="econ-textes"><span className="econ-phrase">{phraseConseil(c)}</span><span className="econ-geste">{tr(c.geste.cle)}</span></span>
      </button>
      <button type="button" className="econ-ecarter" aria-label={tr('econ.pasMaintenant')} title={tr('econ.pasMaintenant')} onClick={pasMaintenant} data-econ-ecarter="">
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
    </div>
  );
}
