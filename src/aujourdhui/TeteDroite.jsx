// ── src/aujourdhui/TeteDroite.jsx — la droite de l'en-tête d'Aujourd'hui à l'ordinateur (22 nov. soir, maquettes de Julien) ──
// « ● Mis à jour il y a 1 min » · relire · chercher · la cloche (avec son nombre). Rien de neuf n'est calculé :
//   · l'heure = celle des DONNÉES : la dernière lecture de Vinted (src/heureDonnees.js) ; sans compte Vinted, la dernière réponse de la
//     base (src/tempsReel.js `ecouterLue`) ; pas encore de réponse ⇒ rien d'écrit ;
//   · relire = la même relecture que « Rafraîchir » des tableaux (`vrm:relire-coque`) + un sondage de la veille ;
//   · chercher = LA recherche de la coque (`vrm:recherche-ouvrir`, ⌘K et « / » marchent toujours) ;
//   · la cloche = le centre de notifications (`vrm:centre-notifs`), son nombre publié par la cloche de la coque (src/notifsCompte.js).
import { useHorsLigneEtat } from '../horsLigneEtat.js';
import React from 'react';
import { tr, nombre } from '../i18n/index.js';
import { BoutonIcone } from '../natif/index.js';
import { ecouterLue, derniereLue } from '../tempsReel.js';
import { suivreNotifsNonLues, notifsNonLues } from '../notifsCompte.js';
import { activiteApp } from '../App.jsx';
import { useRienLu } from '../rienLu.js';
import { useHeureDonnees, quandLu, vendSurVinted } from '../heureDonnees.js';

// (31 déc., v19-vrai) Un compte Vinted relié : l'heure écrite est celle de la LECTURE DE VINTED (les chiffres de l'écran en viennent), jamais
// celle où l'app a interrogé la base (« Mis à jour à l'instant » à côté de ventes lues trois jours plus tôt).

const envoyer = (nom) => { try { window.dispatchEvent(new Event(nom)); } catch (_) { /* rien */ } };

export function ilYaLu(at, maintenant = Date.now()) {
  if (!Number.isFinite(at)) return '';
  const s = Math.max(0, Math.round((maintenant - at) / 1000));
  if (s < 45) return tr('tete.lu.instant');
  const m = Math.round(s / 60);
  if (m < 60) return tr('tete.lu.min', { n: m });
  return tr('tete.lu.h', { n: Math.round(m / 60) });
}

// (12 déc., premier-contact) `sansCompte` : aucun compte relié ⇒ ni « Mis à jour à l'instant » ni « Relire » (rien à lire).
// (24 déc., nouvel-utilisateur) Rien n'a jamais été lu (src/rienLu.js, PROUVÉ) : « Mis à jour à l'instant » disait une mise à jour
// qui n'a pas eu lieu (seule la veille avait répondu). L'heure et « Relire » se taisent, comme sans compte.
export const RELIRE_GARDE_MS = 20000;
export default function TeteDroite({ Icon, sansCompte: sansCompte0 = false, directIci = false }) {
  const rienLu = useRienLu();
  const sansCompte = sansCompte0 || rienLu === true;
  const [lue, setLue] = React.useState(() => derniereLue());
  const vintedLu = useHeureDonnees('ventes'), surVinted = vendSurVinted();
  const [n, setN] = React.useState(() => notifsNonLues());
  const [, tic] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => {
    const offL = ecouterLue((at) => setLue(at));
    const offN = suivreNotifsNonLues((v) => setN(v));
    const t = setInterval(tic, 30000);   // « il y a N min » avance sans relire
    return () => { offL(); offN(); clearInterval(t); try { document.documentElement.removeAttribute('data-tete-lu'); } catch (_) { /* rien */ } };
  }, []);
  const horsLigne = useHorsLigneEtat();
  // (29 déc., revue Aujourd'hui) UNE relecture à la fois : 4 touchers en 2 s lançaient 4 relectures complètes de tous les comptes (et
  // 4 sondages de la veille). Le bouton reste « en cours » jusqu'à la lecture suivante (`lue` change), 20 s au plus ; un toucher pendant
  // ce temps ne relance rien (RELIRE_GARDE_MS, src/aujourdhui/TeteDroite.jsx).
  const [relit, setRelit] = React.useState(false);
  const relitRef = React.useRef(0);
  const lueAuToucher = React.useRef(null);
  React.useEffect(() => { if (relitRef.current && lue !== lueAuToucher.current) { relitRef.current = 0; setRelit(false); } }, [lue]);
  const relire = () => {
    if (relitRef.current && Date.now() - relitRef.current < RELIRE_GARDE_MS) return;
    relitRef.current = Date.now(); lueAuToucher.current = lue; setRelit(true);
    setTimeout(() => { if (relitRef.current && Date.now() - relitRef.current >= RELIRE_GARDE_MS - 50) { relitRef.current = 0; setRelit(false); } }, RELIRE_GARDE_MS);
    envoyer('vrm:relire-coque');
    try { if (window.__vrmVeille) window.__vrmVeille.sonder(); } catch (_) { /* rien */ }
  };
  // L'en-tête dit l'heure : la pastille flottante « Mis à jour à » se tait sur cet écran (styles-temps-reel.css).
  React.useEffect(() => { try { if (lue) document.documentElement.setAttribute('data-tete-lu', '1'); } catch (_) { /* rien */ } }, [lue]);
  const nb = Number.isFinite(n) && n > 0 ? n : 0;
  return (
    <div className="n-tb-droite" data-tete-droite="">
      {/* (1er janv. 2027, v25-direct) « En direct » ; `directIci` : la carte de l'en-tête dit déjà CE navigateur, la pastille ne dit que les autres. */}
      {activiteApp(directIci ? 'journee' : 'barre')}
      {/* (8 déc., onglets v3 — « rien ne bouge ») Pas encore de réponse : la MÊME ligne, invisible, tient sa place (elle arrivait et
          poussait « Extension… » de 149 px vers la gauche). Rien n'est écrit tant que rien n'est lu (invisible, hors lecteurs d'écran).
          (1er janv.) La place est celle de la phrase qui vient (« Vinted lu à 02:28 ») : plus large, elle faisait glisser « Relire ». */}
      {/* (31 déc., v19) Hors ligne, rien n'est « à l'instant » : la ligne se tait, sa place reste ; la seule mention est celle du bas (src/horsLigneRegle.js §4). */}
      {sansCompte || horsLigne ? null : surVinted && vintedLu ? <span className="n-tb-lu" data-copie-vide="" data-tete-lu={String(vintedLu)} data-tete-lu-source="vinted" data-tete-lu-vieux={Date.now() - vintedLu >= 864e5 ? '1' : undefined}><span className="n-tb-lu-point" aria-hidden="true" style={Date.now() - vintedLu >= 864e5 ? { background: 'var(--n-v3-gris)' } : undefined}/>{/* (1er janv. 2027) vert = lu depuis moins de 24 h */}{tr('hd.vinted', { quand: quandLu(vintedLu) })}</span>
        : !surVinted && lue ? <span className="n-tb-lu" data-copie-vide="" data-tete-lu={String(lue)}><span className="n-tb-lu-point" aria-hidden="true"/>{tr('tete.lu', { quand: ilYaLu(lue) })}</span>
        : <span className="n-tb-lu" aria-hidden="true" data-tete-lu-place="" style={{ visibility: 'hidden' }}><span className="n-tb-lu-point"/>{surVinted ? tr('hd.vinted', { quand: quandLu(Date.now()) }) : tr('tete.lu', { quand: tr('tete.lu.instant') })}</span>}
      {sansCompte ? null : <BoutonIcone libelle={tr('tete.relire')} icone={<Icon name="sync" size={18}/>} onClick={relire} className="n-tb-rond" attrs={{ 'data-tete-relire': relit ? '1' : '0', 'aria-busy': relit ? 'true' : undefined }}/>}
      <BoutonIcone libelle={tr('tete.chercher')} icone={<Icon name="search" size={18}/>} onClick={() => envoyer('vrm:recherche-ouvrir')} className="n-tb-rond" attrs={{ 'data-tete-chercher': '' }}/>
      <BoutonIcone libelle={nb ? tr('tete.notifsN', { n: nb }) : tr('tete.notifs')} icone={<Icon name="bell2" size={18}/>} onClick={() => envoyer('vrm:centre-notifs')} className="n-tb-rond"
        pastille={nb ? <span className="n-tb-rond-n" aria-hidden="true">{nb > 9 ? '9+' : nombre(nb)}</span> : null} attrs={{ 'data-tete-cloche': String(nb) }}/>
    </div>
  );
}

