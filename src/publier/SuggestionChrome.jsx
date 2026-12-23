// « Tu publies beaucoup : sur ordinateur, avec Chrome… » (22 déc., annonce-complete) — la carte discrète au moment de publier.
// La règle : src/publier/suggestionChrome.js. La vue est notée UNE fois à l'affichage (au plus 2 en tout, 30 jours entre deux) ;
// « Plus tard » la cache ; la croix la ferme pour toujours. Mémoire synchronisée (`vrm_suggestion_chrome`, SYNC_KEYS).
import React from 'react';
import { Glyphe } from '../natif/icones.jsx';
import { tr } from '../i18n/index.js';
import { CLE_SUGGESTION_CHROME, LIEN_ORDINATEUR, suggestionChrome, noterVue, fermerPourToujours } from './suggestionChrome.js';
import '../enAttente/fiche-guidee.css';

export default function SuggestionChrome({ M, attrs = null }) {
  const [montrer, setMontrer] = React.useState(false);
  const [copie, setCopie] = React.useState(false);
  React.useEffect(() => {
    let vivant = true;
    (async () => {
      if (!M || typeof M.load !== 'function') return;
      // (23 déc., parcours 9,99 €) « Avec Chrome, l'IA de VRM écrit tes annonces » ne se promet pas à une offre sans IA.
      try { const H = await import('../abonnement/IaHorsOffre.jsx'); if (H.iaHorsOffre()) return; } catch (_) {}
      let iaIci = false; try { const m = await import('../atelier/iaFiche.js'); iaIci = (await m.etatIA()) !== 'absente'; } catch (_) { iaIci = false; }
      let fiches = []; try { fiches = Object.values(M.load('vrm_fiches_neuves', {}) || {}); } catch (_) { fiches = []; }
      const memo = M.load(CLE_SUGGESTION_CHROME, null);
      const r = suggestionChrome({ fiches, memo, iaIci });
      if (!vivant || !r.montrer) return;
      try { if (typeof M.save === 'function') M.save(CLE_SUGGESTION_CHROME, noterVue(memo)); } catch (_) {}
      setMontrer(true);
    })();
    return () => { vivant = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!montrer) return null;
  const copier = async () => { try { await navigator.clipboard.writeText(LIEN_ORDINATEUR); setCopie(true); } catch (_) { setCopie(false); } };
  const croix = () => { try { if (M && typeof M.save === 'function') M.save(CLE_SUGGESTION_CHROME, fermerPourToujours(M.load(CLE_SUGGESTION_CHROME, null))); } catch (_) {} setMontrer(false); };
  return (
    <div className="na-carte na-sc" role="note" data-sc="" {...(attrs || {})}>
      <p className="na-sc-txt"><Glyphe nom="spark" taille={14}/><span>{tr('sc.texte')}</span></p>
      <div className="na-sc-gestes">
        <button type="button" className="na-prop-modifier" onClick={copier} data-sc-copier="">{copie ? <Glyphe nom="check" taille={16}/> : <Glyphe nom="link" taille={16}/>}<span>{tr(copie ? 'sc.copie' : 'sc.copier')}</span></button>
        <button type="button" className="na-prop-modifier" onClick={() => setMontrer(false)} data-sc-plustard="">{tr('sc.plusTard')}</button>
      </div>
      <button type="button" className="na-sc-croix" onClick={croix} aria-label={tr('sc.fermer')} data-sc-croix=""><Glyphe nom="close" taille={16}/></button>
    </div>
  );
}
