// ════════════════════════════════════════════════════════════════════════════
//  LES ALERTES D'AUJOURD'HUI, EN UNE LIGNE (30 nov., décision de Julien : « ok fais tout »)
//  Récit : docs/passation/2026-11-30-apparition-fluide.md
//
//  Les cartes d'alerte de tête (annonces disparues, forme de Vinted, extension ancienne, vérification demandée, gestes
//  automatiques arrêtés, ordinateur éteint, site pas lu depuis N jours) apparaissaient et disparaissaient APRÈS l'écran,
//  chacune à sa lecture : l'écran sautait de 70 px (2e vidéo de Julien). Elles sont REGROUPÉES : UNE ligne fixe, toujours
//  à la même place, « N choses à régler › », qui ouvre une feuille avec chaque alerte, son texte et son geste INCHANGÉS
//  (rien n'est supprimé, chaque composant reste le même). Rien à régler : la ligne garde sa place, « Tout va bien ».
//
//  Comment : chaque alerte est rendue par `<AlerteGroupee cle>` dans UN conteneur hors de l'écran (portail) ; elle compte
//  quand elle dessine quelque chose (une ligne d'information seule — `data-info-seule`, « ordinateur allumé » — ne compte
//  pas). La feuille montre ce même conteneur (déplacé dedans le temps qu'elle est ouverte) : les gestes sont ceux des cartes.
//  Un geste qui mène ailleurs change d'écran : la feuille, qui vit sur Aujourd'hui, part avec lui.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Feuille, Vide } from '../natif/index.js';
import { useARegler } from '../aRegler.js';   // (14 déc.) le nombre « à régler » de « Tout va bien ? » (UN propriétaire, src/aRegler.js)
import { useHorsLigneEtat } from '../horsLigneEtat.js';
import { useAucunCompte } from '../aucunCompte.js';
import { LigneHorsLigne } from '../LigneHorsLigne.jsx';   // (9 déc., hors ligne propre) la même ligne que la cloche
import { useBaseKO } from '../baseJoignable.js';   // (12 déc., lot « pannes ») « Tout va bien » jamais sur une base qui ne répond pas
import { designV2Actif } from '../designV2/reglage.js';   // (17 déc.) le lien « À trancher » n'ouvre cette feuille que dans le vrai design (l'échafaudage des bancs garde l'ancienne)

let conteneur = null, parking = null;
function hotes() {
  if (typeof document === 'undefined') return null;
  if (!parking) {
    parking = document.createElement('div');
    parking.setAttribute('data-alertes-parking', '');
    parking.setAttribute('aria-hidden', 'true');
    parking.style.display = 'none';
    conteneur = document.createElement('div');
    conteneur.className = 'vrm-alertes-groupees';
    conteneur.setAttribute('data-alertes-groupees', '');
    parking.appendChild(conteneur);
    (document.body || document.documentElement).appendChild(parking);
  }
  return conteneur;
}

const presentes = new Map();
const abonnes = new Set();
const publier = () => { for (const f of abonnes) { try { f(); } catch (_) {} } };
// (9 déc.) Par instance : deux rendus de la MÊME alerte (Aujourd'hui et son secours sur Messages) comptent une fois, et le départ de
// l'un n'efface pas l'autre.
function noter(cle, oui, qui = 'un') {
  const avant = presentes.has(cle);
  const s = presentes.get(cle) || new Set();
  if (oui) s.add(qui); else s.delete(qui);
  if (s.size) presentes.set(cle, s); else presentes.delete(cle);
  if (presentes.has(cle) !== avant) publier();
}
// (9 déc.) UNE alerte = UNE ligne, quel que soit le nombre de rendus montés (Aujourd'hui, son secours sur Messages, un écran gardé
// monté) : par clé, un seul rendu dessine — un rendu principal d'abord, sinon le premier monté (banc aujourdhui-portes 3 : deux
// « pas lu depuis 5 jours » dans la feuille).
const rendus = new Map();   // cle -> [{ qui, principal }]
const abonnesR = new Set();
const sAbonnerR = (f) => { abonnesR.add(f); return () => abonnesR.delete(f); };
const publierR = () => { for (const f of abonnesR) { try { f(); } catch (_) {} } };
function inscrire(cle, qui, principal) { const l = (rendus.get(cle) || []).filter((x) => x.qui !== qui); l.push({ qui, principal }); rendus.set(cle, l); publierR(); }
function desinscrire(cle, qui) { const l = (rendus.get(cle) || []).filter((x) => x.qui !== qui); if (l.length) rendus.set(cle, l); else rendus.delete(cle); publierR(); }
function dessinateur(cle) { const l = rendus.get(cle) || []; const p = l.find((x) => x.principal) || l[0]; return p ? p.qui : null; }
export function nombreAlertes() { return presentes.size; }
export function clesAlertes() { return [...presentes.keys()]; }
const sAbonner = (f) => { abonnes.add(f); return () => abonnes.delete(f); };

// Une alerte : rendue dans le conteneur commun, comptée quand elle dessine quelque chose qui n'est pas une information seule.
// (9 déc., v4) Chaque rendu dessine dans SA boîte, que l'alerte pose dans le conteneur ou en retire ELLE-MÊME (par le DOM, à chaque
// changement de dessinateur) : un écran gardé monté est GELÉ (il ne se re-rend plus) et son ancien rendu restait dans la feuille —
// deux « Vinted pas lu depuis 5 jours » (banc aujourdhui-portes-27nov 3, CI de e0f4c3b71). React ne gère que l'intérieur de la
// boîte : la poser ou la retirer ne touche à rien de ce qu'il tient.
export function AlerteGroupee({ cle, children, secours = false }) {
  const [hote] = React.useState(hotes);
  const [boite] = React.useState(() => (typeof document === 'undefined' ? null : document.createElement('div')));
  const [qui] = React.useState(() => Math.random().toString(36).slice(2));
  React.useLayoutEffect(() => { inscrire(cle, qui, !secours); return () => desinscrire(cle, qui); }, [cle, qui, secours]);
  React.useLayoutEffect(() => {
    const el = boite; if (!el || !hote) return undefined;
    el.setAttribute('data-alerte-groupee', cle);
    // (4 déc., Julien : « 2 choses à régler » et UNE seule dans la feuille) Un enfant VIDE (rien à lire, rien à toucher — ex.
    // `<div data-verifications-journee="0">`) n'est pas une chose à régler : il n'est plus compté (une liste vide n'est jamais une réponse).
    const plein = (c) => !!((c.textContent || '').trim() || c.querySelector('button, a, input, img, svg, [role="button"]'));
    const voir = () => {
      const moi = dessinateur(cle) === qui;
      let oui = false;
      if (moi) for (const c of el.children) if (!c.hasAttribute('data-info-seule') && !c.querySelector('[data-info-seule]') && plein(c)) { oui = true; break; }
      noter(cle, oui, qui);
    };
    // Un seul rendu par clé dans le conteneur : celui que `dessinateur` désigne (le principal d'abord), relu à chaque inscription
    // ou départ — même quand le rendu qui se tait appartient à un écran gelé.
    const placer = () => {
      if (dessinateur(cle) === qui) { if (el.parentNode !== hote) hote.appendChild(el); }
      else if (el.parentNode) el.parentNode.removeChild(el);
      voir();
    };
    placer();
    const off = sAbonnerR(placer);
    let mo = null; try { mo = new MutationObserver(voir); mo.observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-info-seule'] }); } catch (_) {}
    return () => { off(); if (mo) mo.disconnect(); if (el.parentNode) el.parentNode.removeChild(el); noter(cle, false, qui); };
  }, [cle, qui, hote, boite]);
  if (!hote || !boite) return null;
  return createPortal(children, boite);
}

// La feuille montre le conteneur (déplacé dedans tant qu'elle est ouverte, rendu au parking à la fermeture).
function HoteFeuille() {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const c = hotes(); const ici = ref.current;
    if (!c || !ici) return undefined;
    ici.appendChild(c);
    return () => { try { if (parking) parking.appendChild(c); } catch (_) {} };
  }, []);
  // (Un geste qui change d'écran referme la feuille de lui-même : elle vit sur Aujourd'hui seulement. La fermer AVANT, de
  // force, rendait la main à l'historique — le retour défaisait le changement d'écran : banc tout-va-bien-sondes.)
  return <div ref={ref} data-alertes-feuille-corps=""/>;
}

// L'état « feuille ouverte » vit HORS de la ligne : la feuille est montée par la coque (`FeuilleAlertes`, toujours là), pas par
// la ligne — une feuille démontée avec l'écran qui change restait sinon dans la page, vide, par-dessus l'écran d'arrivée
// (vu au banc tout-va-bien-sondes : « Voir » d'une alerte mène à « Tout va bien ? »).
let ouverteG = false;
const abonnesF = new Set();
function poserOuverte(v) { if (ouverteG === !!v) return; ouverteG = !!v; for (const f of abonnesF) { try { f(); } catch (_) {} } }
const sAbonnerF = (f) => { abonnesF.add(f); return () => abonnesF.delete(f); };
const lireOuverte = () => ouverteG;

// (14 déc., finition-vieux-ecrans — audit visuel #2) « Tout va bien » / « Aucune alerte » ici pendant que l'Aide disait « 1 chose à
// régler » : deux comptes. La ligne d'ici ne comptait que les CARTES d'alerte d'Aujourd'hui ; « N choses à régler » est le
// nombre de « Tout va bien ? » (src/aRegler.js, son seul propriétaire). Sans alerte ici, la ligne et la feuille LISENT ce
// nombre-là (jamais recompté) : « 1 chose à régler › » mène à « Tout va bien ? ». « Tout va bien » n'est dit que si lui aussi
// dit 0 — ou s'il n'a encore rien publié (comme avant : pas su n'est pas une alerte).
const aReglerAilleurs = (pub) => (pub && Number.isFinite(pub.n) && pub.n > 0 ? pub.n : 0);
const ouvrirToutVaBien = () => { poserOuverte(false); try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=settings&section=toutvabien' })); } catch (_) {} };

// LA ligne : toujours là, à la même place, la même hauteur.
// (1er janv. 2027, iphone) Sur Favoris, la ligne n'est en tête que s'il y a une alerte : elle arrivait une fois l'écran montré et le poussait de
// 54 px. Il y en avait une à la dernière visite (cet appareil) ⇒ sa place est tenue dès l'ouverture, quatre secondes au plus.
const CLE_ALERTE_FAV = 'vrm_place_favoris-alerte';
function usePlaceAlerte() {
  const n = React.useSyncExternalStore(sAbonner, nombreAlertes, () => 0);
  const [tenue, setTenue] = React.useState(() => { try { return localStorage.getItem(CLE_ALERTE_FAV) === '1'; } catch (_) { return false; } });
  const noter = (v) => { try { if (localStorage.getItem(CLE_ALERTE_FAV) !== v) localStorage.setItem(CLE_ALERTE_FAV, v); } catch (_) { /* rien gardé */ } };
  React.useEffect(() => { if (n > 0) { noter('1'); setTenue(false); return undefined; } const t = setTimeout(() => { noter('0'); setTenue(false); }, 4000); return () => clearTimeout(t); }, [n]);
  return tenue && !n;
}
export function PlaceAlerteFavoris() { return usePlaceAlerte() ? <div className="vfi-place-alerte" aria-hidden="true"><span className="n-os"/></div> : null; }
// La même ligne au pied de Favoris : elle se tait tant que l'alerte attendue en tête n'est pas arrivée (sinon elle part et la suite remonte).
export function LigneAlertesPied({ Icon = null }) { return usePlaceAlerte() ? null : <LigneAlertes Icon={Icon}/>; }
export function LigneAlertes({ Icon = null }) {
  const n = React.useSyncExternalStore(sAbonner, nombreAlertes, () => 0);
  // (1er janv.) En a-t-elle compté, la dernière fois, sur cet appareil : Favoris garde alors sa place en haut dès l'ouverture (src/messages/FilFavoris.jsx).
  React.useEffect(() => { const t = setTimeout(() => { try { localStorage.setItem('vrm_alertes_vue', n > 0 ? '1' : '0'); } catch (_) { /* rien */ } }, 3000); return () => clearTimeout(t); }, [n]);
  const pub = useARegler();
  const ailleurs = aReglerAilleurs(pub);
  // (15 déc., revue-parfaite-c) « Tout va bien ? » n'a pas publié son nombre (jamais ouvert, plus vieux que 24 h) : on NE SAIT PAS
  // s'il y a quelque chose à régler (l'extension peut n'avoir jamais été vue). « Tout va bien » serait un oui sur un pas su (§5) :
  // la ligne dit « À vérifier » et mène à « Tout va bien ? », qui vérifie et publie.
  const inconnu = pub === null;
  // (12 déc., premier-contact) Un compte NEUF, aucun site relié (prouvé, src/aucunCompte.js) : « Tout va bien » mentait (rien
  // n'est relu) — la ligne dit « Aucun compte relié », à la même place, de la même hauteur.
  const aucun = useAucunCompte() === true;
  // (12 déc., lot « pannes ») La base ne répond pas : « Tout va bien » serait un oui sur un « pas su » (§5). Le bandeau
  // « Je n'arrive pas à joindre tes données » le dit déjà, une fois : la ligne se tait (banc pannes-balayage).
  const pasSu = useBaseKO();
  // (12 déc., revue) …et la ligne se TAIT : l'état vide de l'écran (« Relie ton premier compte ») le dit déjà, une seule fois.
  if (!n && aucun) return null;
  if (pasSu && n === 0) return null;
  const versTvb = !n && !aucun && (ailleurs > 0 || inconnu);
  // (29 déc., revue Aujourd'hui) Des alertes ICI et des choses à régler dans « Tout va bien ? » : les DEUX nombres, chacun de son
  // propriétaire (« 1 alerte · 4 choses à régler ») — la ligne ne taisait plus le nombre de l'Aide dès qu'une carte était là.
  const titre = n > 0 ? tr('alertesG.n', { n }) + (ailleurs > 0 ? ' · ' + tr('tvb.resume.points', { n: ailleurs }) : '') : aucun ? tr('tvb.resume.aucun') : ailleurs > 0 ? tr('tvb.resume.points', { n: ailleurs }) : inconnu ? tr('uv.aVerifier') : tr('alertesG.rien');
  return (
    <Groupe attrs={{ 'data-alertes-ligne': String(n), 'data-alertes-ailleurs': String(ailleurs), 'data-v2-bloc': 'alertes', ...(aucun && !n ? { 'data-alertes-aucun': '' } : {}), ...(versTvb ? { 'data-alertes-tvb': inconnu && !ailleurs ? 'passu' : String(ailleurs) } : {}) }}>
      <Rangee icone={Icon ? <Icon name={n > 0 || ailleurs > 0 ? 'alert' : inconnu && !aucun ? 'help' : aucun ? 'link' : 'check'} size={22}/> : null} titre={titre} ton={n > 0 || ailleurs > 0 ? 'ambre' : 'neutre'} fin="chevron"
        onClick={versTvb ? ouvrirToutVaBien : () => poserOuverte(true)} attrs={versTvb ? { 'data-alertes-vers-tvb': '', 'aria-label': titre + ' · ' + tr('parametres.alerte.voir') } : { 'data-alertes-ouvrir': '', 'aria-haspopup': 'dialog', 'aria-label': titre + ' · ' + tr('alertesG.voir') }}/>
    </Groupe>
  );
}

// LA feuille, montée par la coque. `actif` : Aujourd'hui est l'écran montré — un geste d'une alerte qui mène ailleurs change
// d'écran, et la feuille se referme alors d'elle-même (l'historique a déjà pris le nouvel écran : rien n'est défait).
export function FeuilleAlertes({ actif = true }) {
  const n = React.useSyncExternalStore(sAbonner, nombreAlertes, () => 0);
  const ouverte = React.useSyncExternalStore(sAbonnerF, lireOuverte, () => false);
  React.useEffect(() => { if (!actif && ouverte) poserOuverte(false); }, [actif, ouverte]);
  // (17 déc., accessibilite-17dec) Le lien « À trancher » (`?tab=trancher`, SMS et notifications ⇒ `vrm:trancher-ouvrir`, App.jsx)
  // ouvrait la feuille de l'ANCIENNE Ma journée, que le v4 ne rend plus : il n'ouvrait plus rien. Il ouvre ICI la feuille de ce qui
  // est à régler — tout de suite si Aujourd'hui est montré, sinon dès qu'il l'est (le lien change d'écran juste après l'évènement).
  const [demandee, setDemandee] = React.useState(() => { try { return sessionStorage.getItem('vrm_trancher_ouvrir') === '1'; } catch (_) { return false; } });
  React.useEffect(() => { const f = () => setDemandee(true); window.addEventListener('vrm:trancher-ouvrir', f); return () => window.removeEventListener('vrm:trancher-ouvrir', f); }, []);
  React.useEffect(() => { if (demandee && actif && designV2Actif()) { setDemandee(false); try { sessionStorage.removeItem('vrm_trancher_ouvrir'); } catch (_) {} poserOuverte(true); } }, [demandee, actif]);
  const hl = useHorsLigneEtat();
  const ailleurs = aReglerAilleurs(useARegler());
  return (
    <Feuille ouverte={ouverte && actif} onFermer={() => poserOuverte(false)} titre={tr('alertesG.titre')} detente="moitie" detentes={['moitie', 'pleine']} className="n-v4a-feuille" attrs={{ 'data-alertes-feuille': String(n), 'data-feuille-plus': 'alertes' }}>
      {hl ? <LigneHorsLigne/> : null}
      {/* (29 déc., revue Aujourd'hui) le chemin vers « Tout va bien ? » dès qu'il a quelque chose, même avec des alertes ici. */}
      {ailleurs > 0 ? (
        <Groupe attrs={{ 'data-alertes-tvb': String(ailleurs) }}>
          <Rangee titre={tr('tvb.resume.points', { n: ailleurs })} sousTitre={tr('alertesG.voirTvb')} ton="ambre" fin="chevron" onClick={ouvrirToutVaBien}
            attrs={{ 'data-alertes-vers-tvb': '' }}/>
        </Groupe>
      ) : null}
      {n === 0 && !ailleurs ? <Vide className="vrm-alertes-vide" phrase={tr('alertesG.vide')}/> : null}
      <HoteFeuille/>
    </Feuille>
  );
}
