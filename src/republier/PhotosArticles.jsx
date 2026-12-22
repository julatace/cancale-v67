// ═══════════════════════════════════════════════════════════════════════════
// LES PHOTOS DE CHAQUE ARTICLE, AVANT DE REPUBLIER (20 déc., repub-photos)
// ═══════════════════════════════════════════════════════════════════════════
// Dans la confirmation de « Republier » (src/agir/ChoixRepublier.jsx), sous l'ordre des gestes : pour CHAQUE article, la bande de
// SES photos telles qu'elles partiront (SON ordre, la couverture marquée, une retouche montrée telle quelle, une photo retirée
// voilée). Toucher une photo ouvre l'éditeur plein écran (src/republier/EditeurRetouche.jsx) sur elle. Une ligne courte dit ce
// qu'il a changé ; « Tout remettre » revient aux photos de l'annonce, intactes.
// Rien n'est modifié sans qu'il le voie : sans geste de sa part, rien ne voyage (toutes les photos partent telles que lues).
// Photos pas lues ⇒ c'est dit (« Photos pas lues : elles partiront telles quelles »), jamais une bande vide qui ferait croire
// qu'il n'y en a pas. Extension trop ancienne ⇒ la bande se voit, la retouche est éteinte avec SON geste (la mettre à jour).
import React from 'react';
import { lazySur } from '../chargementSur.js';
import { tr } from '../i18n/index.js';
import { Plaque } from '../natif/index.js';
import { VignetteRetouche, chargerSource } from './EditeurRetouche.jsx';
import { CouvertureProposee } from '../iaConseils/IaConseils.jsx';   // (22 déc., ia-trois-idees) « Mettre celle-ci en premier ? »
import { ordreAvecEnPremier } from '../iaConseils/meilleurePhoto.js';
import { reconcilier, resumeEtat, cleArticle } from './photosRepub.js';
import './retouche.css';

const EditeurParesseux = lazySur(() => import('./EditeurRetouche.jsx'));   // (21 déc.) lazySur, jamais React.lazy nu (audit-ouverture)

// `articles` : [{ compte, id, titre, numero }] · `listes` : { cle: [{k,u}] | null (pas lues) | undefined (en cours) } ·
// `etats` : { cle: etat } · `onEtat(cle, etat|null)` · `lirePixels(u)` · `retoucheOk` : l'extension sait l'envoyer (5.740).
export function PhotosArticles({ articles = [], listes = {}, etats = {}, onEtat, lirePixels = null, retoucheOk = true, autonome = false }) {
  const [ouvert, setOuvert] = React.useState(null);   // { cle, k }
  // (22 déc., ia-trois-idees) Les pixels LISIBLES (la boîte de l'app) : sans eux, rien n'est mesuré, rien n'est proposé (pas su).
  const charger = React.useCallback((u) => (lirePixels && u ? chargerSource(u, lirePixels, 256) : Promise.resolve(null)), [lirePixels]);
  const l = (Array.isArray(articles) ? articles : []).filter(Boolean);
  if (!l.length) return null;
  const art = ouvert ? l.find((a) => cleArticle(a) === ouvert.cle) : null;
  return (
    <section className="vrm-rq-articles" data-rt-articles={String(l.length)} aria-label={tr('rt.section')}>
      <h3 className="vrm-rq-section">{tr('rt.section')}</h3>
      {l.map((a) => {
        const cle = cleArticle(a), liste = listes[cle], e = liste ? reconcilier(etats[cle], liste) : null;
        const res = liste ? resumeEtat(etats[cle], liste) : null;
        const touche = !!(res && (res.retouchees || res.retirees || res.deplacees));
        const urlDe = new Map((liste || []).map((p) => [p.k, p.u]));
        const gardees = e ? e.ordre.filter((k) => !e.retirees.includes(k)) : [];
        const morceaux = res ? [res.retouchees ? tr('rt.resume.retouchees', { n: res.retouchees }) : '', res.retirees ? tr('rt.resume.retirees', { n: res.retirees }) : '', res.deplacees ? tr('rt.resume.ordre') : ''].filter(Boolean) : [];
        return (
          <div key={cle} className="vrm-rq-article" data-rt-article={cle} data-rt-article-etat={liste === undefined ? 'attente' : liste === null ? 'pasLues' : touche ? 'retouche' : 'intact'}>
            {l.length > 1 ? <div className="vrm-rq-article-tete">{a.numero ? <Plaque numero={String(a.numero)}/> : null}<span className="vrm-rq-article-titre">{a.titre || tr('rs.sansTitre')}</span></div> : null}
            {liste === undefined ? <div className="vrm-rq-bande" aria-hidden="true">{[0, 1, 2, 3].map((i) => <span key={i} className="vrm-rq-tuile vrm-rq-tuile-vide"/>)}</div> : null}
            {liste === null ? <p className="vrm-rq-ligne" data-rt-pas-lues="">{tr('rt.pasLues')}</p> : null}
            {liste && liste.length ? (
              <ol className="vrm-rq-bande" data-rt-bande={e.ordre.join(',')}>
                {e.ordre.map((k, j) => {
                  const ret = e.retirees.includes(k), rg = gardees.indexOf(k);
                  return (
                    <li key={k} className="vrm-rq-tuile" data-rt-tuile={k} data-rt-tuile-retiree={ret ? '1' : undefined} data-rt-tuile-retouchee={e.r[k] ? '1' : undefined}>
                      <button type="button" className="vrm-rq-tuile-b" disabled={!retoucheOk} onClick={() => setOuvert({ cle, k })}
                        aria-label={tr(ret ? 'rt.filmRetiree' : 'rt.toucher', { i: j + 1 })}>
                        <VignetteRetouche u={urlDe.get(k)} r={e.r[k]} lirePixels={lirePixels} largeur={72} hauteur={90}/>
                        {!ret && rg === 0 ? <span className="vrm-rq-badge" aria-hidden="true">{tr('rt.couverture')}</span> : null}
                        {!ret && rg > 0 ? <span className="vrm-rq-rang" aria-hidden="true">{rg + 1}</span> : null}
                        {ret ? <span className="vrm-rq-tuile-voile" aria-hidden="true">{tr('rt.retiree')}</span> : null}
                        {e.r[k] && !ret ? <span className="vrm-rq-point" aria-hidden="true"/> : null}
                      </button>
                    </li>);
                })}
              </ol>) : null}
            {liste && liste.length > 1 && retoucheOk && lirePixels ? (
              <CouvertureProposee liste={liste} ordre={gardees} charger={charger} autonome={autonome}
                onOrdre={(k) => onEtat && onEtat(cle, { ...(etats[cle] || {}), ordre: ordreAvecEnPremier(e.ordre, k), retirees: e.retirees, r: e.r })}/>) : null}
            {liste && liste.length ? (
              <div className="vrm-rq-pied">
                <span className="vrm-rq-ligne" data-rt-resume={touche ? 'retouche' : 'intact'}>{!retoucheOk ? tr('rt.majExt') : touche ? morceaux.join(' · ') : tr('rt.intactes', { n: gardees.length })}</span>
                {touche ? <button type="button" className="vrm-rq-lien" onClick={() => onEtat && onEtat(cle, null)} data-rt-tout-remettre="">{tr('rt.toutRemettre')}</button> : null}
              </div>) : null}
          </div>);
      })}
      {ouvert && art && Array.isArray(listes[ouvert.cle]) ? (
        <React.Suspense fallback={null}>
          <EditeurParesseux titre={l.length > 1 ? (art.numero ? `N° ${art.numero}` : '') : ''} liste={listes[ouvert.cle]} etat={etats[ouvert.cle]} depart={ouvert.k} lirePixels={lirePixels}
            onAnnuler={() => setOuvert(null)} onValider={(n) => { if (onEtat) onEtat(ouvert.cle, n); setOuvert(null); }}/>
        </React.Suspense>) : null}
    </section>);
}
export default PhotosArticles;
