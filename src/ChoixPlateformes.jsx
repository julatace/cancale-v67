import React from 'react';
import { PLATEFORMES } from './plateformes.js';
import { MarqueSite } from './plateformes/MarqueSite.jsx';   // (15 déc., rendu-sites) la marque unique
import './styles-choix-plateformes.css';
import { BoutonBase } from './composants/Bouton.jsx';
import { tr } from './i18n/index.js';
import { Pourquoi } from './natif/Actions.jsx';   // (26 déc.) une explication se lit derrière « Pourquoi ? »
import { plateformeCachee } from './plateformesVisibles.js';   // (30 déc., lancement) Leboncoin et Vestiaire : la seule ligne « Bientôt »
import BientotLigne from './natif/BientotLigne.jsx';
import { usePlateformesOuvertes } from './plateformesOuvertesApp.js';   // (22 déc.) Leboncoin, Vestiaire et eBay « Bientôt » pour les clients   // (20 nov.) le bouton natif (src/natif/Bouton.jsx) par son relais
export default function ChoixPlateformes({ valeur, relies = {}, pret, onChoix, initial = false }) {
  const [choix, setChoix] = React.useState(valeur);
  const [modifie, setModifie] = React.useState(false);
  const enCours = React.useRef(false);
  const [occupe, setOccupe] = React.useState(false);
  const [erreur, setErreur] = React.useState('');
  const pf = usePlateformesOuvertes();
  React.useEffect(() => { if (!modifie) setChoix(valeur); }, [valeur.join('|'), modifie]);
  // (12 déc., parametres-propres) Dans Paramètres, tout s'enregistre seul : un toucher = le choix enregistré (plus de bouton
  // « Enregistrer mes plateformes »). Au démarrage (`initial`), le bouton « Continuer » reste tel quel.
  const enregistrer = async (n) => {
    if (enCours.current) return;
    enCours.current = true; setOccupe(true);
    try { await onChoix(n); setModifie(false); setErreur(''); }
    catch (_) { setErreur(tr('pp.plateformes.rate')); }
    finally { enCours.current = false; setOccupe(false); }
  };
  const basculer = id => {
    setErreur('');
    const n = choix.includes(id) ? choix.filter(x => x !== id) : [...choix, id];
    if (!initial && !n.length && !Object.values(relies).some(v => v === true)) { setErreur(tr('pp.plateformes.auMoinsUne')); return; }
    setModifie(true); setChoix(n);
    if (!initial) enregistrer(n);
  };
  return <section className="vrm-choix-plateformes" data-choix-plateformes={initial ? 'demarrage' : 'reglages'} aria-label={tr('v4.pm.cat.plateformes')}>
    <div className="vrm-cp-tete"><div>{initial ? <h2>{tr('l13.cp.ouVends')}</h2> : null}{initial ? <p>{tr('l13.cp.phrase')}</p> : null}</div></div>
    {/* (22 déc., Julien) Une plateforme FERMÉE à ce compte (src/plateformesOuvertesApp.js) : sa marque, « Bientôt », AUCUN geste. */}
    <div className="vrm-cp-grille">{PLATEFORMES.filter(p => !plateformeCachee(p.id)).map(p => pf.estBientot(p.id) ? <div key={p.id} className="vrm-cp-bientot" data-choix-plateforme={p.id} data-plateforme-bientot="">
      <MarqueSite site={p.id} taille={24} className="vrm-cp-logo"/><span><b>{p.nom}</b><small>{tr('pf.bientot')}</small></span>
    </div> : <button type="button" key={p.id} aria-pressed={choix.includes(p.id) || relies[p.id] === true} data-choix-plateforme={p.id} onClick={() => basculer(p.id)} disabled={!pret || occupe || relies[p.id] === true} title={relies[p.id] === true ? tr('l13.cp.dejaRelie') : undefined}>
      <MarqueSite site={p.id} taille={24} className="vrm-cp-logo"/><span><b>{p.nom}</b><small>{relies[p.id] === true ? tr('l13.cp.compteRelie') : choix.includes(p.id) ? tr('l13.cp.affichee') : tr('l13.cp.masquee')}</small></span><span className="vrm-cp-coche" aria-hidden="true">{choix.includes(p.id) || relies[p.id] === true ? '✓' : '+'}</span>
    </button>)}</div>
    <BientotLigne/>
    {/* (13 déc., fix-liens-13dec) Le chemin vers cette page ne se dit qu'au démarrage : dans Paramètres, on y EST déjà. */}
    {initial ? <p className="vrm-cp-note" data-cp-note="demarrage">{tr('cp.note.ou') + ' '}{tr('cp.note.reste')}</p>
      : <Pourquoi attrs={{ 'data-cp-note': 'reglages', 'data-choix-plateformes-auto': '' }}>{tr('l13.cp.phrase')} {tr('pp.plateformes.note')}</Pourquoi>}
    {erreur ? <p role="alert">{erreur}</p> : null}
    {initial ? <BoutonBase variante="primaire" disabled={!pret || occupe} aria-busy={occupe || undefined} onClick={async () => {
      if (enCours.current) return;
      if (!choix.length && !Object.values(relies).some(v => v === true)) { setErreur(tr('l13.cp.auMoinsUne')); return; }
      enCours.current = true; setOccupe(true);
      try { await onChoix(choix); setModifie(false); setErreur(''); }
      catch (_) { setErreur(tr('l13.cp.pasEnregistre')); }
      finally { enCours.current = false; setOccupe(false); }
    }}>{occupe ? tr('l13.cp.enregistrement') : pret ? tr('l13.cp.continuer') : tr('l13.cp.chargement')}</BoutonBase> : null}
  </section>;
}
