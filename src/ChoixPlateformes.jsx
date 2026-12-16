import React from 'react';
import { PLATEFORMES } from './plateformes.js';
import { MarqueSite } from './plateformes/MarqueSite.jsx';   // (15 déc., rendu-sites) la marque unique
import './styles-choix-plateformes.css';
import { BoutonBase } from './composants/Bouton.jsx';
import { tr } from './i18n/index.js';   // (20 nov.) le bouton natif (src/natif/Bouton.jsx) par son relais
export default function ChoixPlateformes({ valeur, relies = {}, pret, onChoix, initial = false }) {
  const [choix, setChoix] = React.useState(valeur);
  const [modifie, setModifie] = React.useState(false);
  const enCours = React.useRef(false);
  const [occupe, setOccupe] = React.useState(false);
  const [erreur, setErreur] = React.useState('');
  React.useEffect(() => { if (!modifie) setChoix(valeur); }, [valeur.join('|'), modifie]);
  const basculer = id => { setModifie(true); setErreur(''); setChoix(c => c.includes(id) ? c.filter(x => x !== id) : [...c, id]); };
  return <section className="vrm-choix-plateformes" data-choix-plateformes={initial ? 'demarrage' : 'reglages'} aria-label={tr('parametres.cat.plateformes')}>
    <div className="vrm-cp-tete"><div>{initial ? <h2>{tr('l13.cp.ouVends')}</h2> : null}<p>{tr('l13.cp.phrase')}</p></div></div>
    <div className="vrm-cp-grille">{PLATEFORMES.map(p => <button type="button" key={p.id} aria-pressed={choix.includes(p.id) || relies[p.id] === true} data-choix-plateforme={p.id} onClick={() => basculer(p.id)} disabled={!pret || occupe || relies[p.id] === true} title={relies[p.id] === true ? tr('l13.cp.dejaRelie') : undefined}>
      <MarqueSite site={p.id} taille={24} className="vrm-cp-logo"/><span><b>{p.nom}</b><small>{relies[p.id] === true ? tr('l13.cp.compteRelie') : choix.includes(p.id) ? tr('l13.cp.affichee') : tr('l13.cp.masquee')}</small></span><span className="vrm-cp-coche" aria-hidden="true">{choix.includes(p.id) || relies[p.id] === true ? '✓' : '+'}</span>
    </button>)}</div>
    {/* (13 déc., fix-liens-13dec) Le chemin vers cette page ne se dit qu'au démarrage : dans Paramètres, on y EST déjà. */}
    <p className="vrm-cp-note" data-cp-note={initial ? 'demarrage' : 'reglages'}>{initial ? tr('cp.note.ou') + ' ' : ''}{tr('cp.note.reste')}</p>
    {erreur ? <p role="alert">{erreur}</p> : null}
    <BoutonBase variante="primaire" disabled={!pret || occupe} aria-busy={occupe || undefined} onClick={async () => {
      if (enCours.current) return;
      if (!choix.length && !Object.values(relies).some(v => v === true)) { setErreur(tr('l13.cp.auMoinsUne')); return; }
      enCours.current = true; setOccupe(true);
      try { await onChoix(choix); setModifie(false); setErreur(''); }
      catch (_) { setErreur(tr('l13.cp.pasEnregistre')); }
      finally { enCours.current = false; setOccupe(false); }
    }}>{occupe ? tr('l13.cp.enregistrement') : pret ? initial ? tr('l13.cp.continuer') : tr('l13.cp.enregistrer') : tr('l13.cp.chargement')}</BoutonBase>
  </section>;
}
