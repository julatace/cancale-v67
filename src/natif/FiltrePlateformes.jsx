// ── src/natif/FiltrePlateformes.jsx — le filtre « Toutes · Vinted · Leboncoin · eBay · Vestiaire » d'un onglet (25 nov.) ──
// Julien : « On doit avoir un filtre avec toutes les plateformes et par plateforme dans les onglets. » — « laisse le design
// de l'app actuel ». Aucune forme neuve :
//   · au téléphone, LA RANGÉE DE PUCES d'Annonces (`.n-ad-puces` / `.n-ad-puce`, src/natif/visuel/inventaire.css : défile de
//     côté, 44 au doigt, la pilule 32), chaque puce avec le VRAI logo du site (`LogoSite`) et son nombre ;
//   · à l'ordinateur, une entrée du menu de filtres EXISTANT du tableau de travail (`filtreTableau`, le logo dans le menu).
// La règle (quelle ligne est de quel site, quelles entrées, le choix retenu) : src/filtrePlateforme.js — une seule.
// `useFiltrePlateforme(ecran)` : [choix, choisir] — le choix de CET appareil pour CET écran, partagé entre les morceaux d'un
// même écran (Ventes : À envoyer, En route, Terminées), relu au retour sur l'écran ; il ne touche à aucune donnée.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { Puce } from './Puce.jsx';
import { LogoSite } from './LogoSite.jsx';
import { AvatarCompte, cleAvatar, useComptesConnectes } from './CompteV4.jsx';   // (26 déc.) la photo carrée du compte à l'ordinateur
import { useOrdinateur } from './Coque.jsx';
import { nomPlateforme } from '../plateformes.js';
import { TOUTES, lireChoixPlateforme, ecrireChoixPlateforme, lireChoixCompte, ecrireChoixCompte, lireChoixComptes, ecrireChoixComptes, sitesDuChoix, choixDesSites, lireRangement, ecrireRangement, nomSiteOuOutil, OUTILS_ACHAT } from '../filtrePlateforme.js';
import { Feuille } from './Feuille.jsx';
import { montrerChoix, suivreBords } from './defileChoisi.js';   // (15 déc., ventes-iphone)
import { Groupe } from './Groupe.jsx';
import { Rangee } from './Rangee.jsx';
import BientotLigne from './BientotLigne.jsx';   // (31 déc.) la feuille « Plateformes » annonce une fois les sites cachés
import './visuel/inventaire.css';
import { useRelusVinted } from '../etatExtension/relus.js';   // (21 déc., niveau Revolut) « Relu il y a … » sous chaque compte Vinted

const EVT = 'vrm:filtre-plateforme';

// (4 déc., lot reprise-ecrans-natif) LE CHOIX SUIT AUSSI LE COMPTE VRM (Julien, 11 nov. : « chaque écran se rouvre comme on
// l'a laissé, sur n'importe quel appareil ») : la coque (src/App.jsx) pose ici comment lire et noter le choix retenu pour le
// compte (`vrm_reprise_ecrans`, `filtre_<écran>`, src/repriseSynchro.js). Celui du compte d'abord, sinon celui de cet appareil ;
// le nuage relu (ou l'autre appareil) ne remplace qu'un choix pas touché ici depuis l'ouverture.
let synchro = null;
const touches = new Set();
export function poserSynchroFiltrePlateforme(s) { synchro = s && typeof s.lire === 'function' ? s : null; }
const choixRetenu = (ecran) => { try { const v = synchro ? synchro.lire(ecran) : null; return v === TOUTES || (typeof v === 'string' && v) ? v : null; } catch (_) { return null; } };

// (14 déc.) LE RANGEMENT DES ONGLETS (Paramètres : « Ranger par site » · « Tout ensemble », src/filtrePlateforme.js) : lu par
// chaque rangée et chaque écran ; changé ⇒ tous les écrans montés le suivent tout de suite (événement), rien d'autre ne change.
const EVT_R = 'vrm:rangement-sites';
export function poserRangement(v) {
  if (!ecrireRangement(v)) return false;
  try { window.dispatchEvent(new CustomEvent(EVT_R, { detail: { v } })); } catch (_) { /* rien : relu au prochain montage */ }
  return true;
}
export function useRangement() {
  const [v, setV] = React.useState(lireRangement);
  React.useEffect(() => {
    const f = () => setV(lireRangement());
    window.addEventListener(EVT_R, f); window.addEventListener('storage', f);
    return () => { window.removeEventListener(EVT_R, f); window.removeEventListener('storage', f); };
  }, []);
  return v;
}

export function useFiltrePlateforme(ecran) {
  const rangement = useRangement();
  const [choixR, setChoix] = React.useState(() => choixRetenu(ecran) || lireChoixPlateforme(ecran));
  // « Tout ensemble » : chaque liste montre tout ; le choix retenu reste rangé (il revient avec « Ranger par site »).
  const choix = rangement === 'ensemble' ? TOUTES : choixR;
  React.useEffect(() => {
    const f = (e) => { const d = e && e.detail; if (d && d.ecran === ecran) setChoix(d.choix); };
    window.addEventListener(EVT, f);
    const adopter = () => { if (touches.has(ecran)) return; const v = choixRetenu(ecran); if (v) setChoix(v); };
    const off = synchro && typeof synchro.ecouter === 'function' ? synchro.ecouter(adopter) : null;
    return () => { window.removeEventListener(EVT, f); if (typeof off === 'function') off(); };
  }, [ecran]);
  const choisir = React.useCallback((c) => { setChoix(c); choisirPlateformeDe(ecran, c); }, [ecran]);
  return [choix, choisir];
}
// (9 déc., Aujourd'hui v4 « Par site ») Le même choix, posé d'AILLEURS (le toucher d'un site sur Aujourd'hui ouvre Ventes filtré) :
// retenu comme un choix fait sur l'écran, et l'écran monté le suit par l'événement.
export function choisirPlateformeDe(ecran, c) {
  touches.add(ecran);
  ecrireChoixPlateforme(ecran, c);
  try { if (synchro && typeof synchro.noter === 'function') synchro.noter(ecran, c); } catch (_) { /* rien : le choix reste posé sur cet appareil */ }
  try { window.dispatchEvent(new CustomEvent(EVT, { detail: { ecran, choix: c } })); } catch (_) { /* rien : le choix reste posé ici */ }
}

// (27 nov.) Le choix du filtre « Compte » d'un écran, retenu PAR VENDEUR (`vendeur` : l'identifiant de sa session VRM) sur
// cet appareil, comme le choix du site (src/filtrePlateforme.js). Sans vendeur connu : rien n'est retenu, « Tous les comptes ».
export function useFiltreCompte(ecran, vendeur) {
  const [choix, setChoix] = React.useState(() => lireChoixCompte(ecran, vendeur));
  React.useEffect(() => { setChoix(lireChoixCompte(ecran, vendeur)); }, [ecran, vendeur]);
  const choisir = React.useCallback((c) => { setChoix(c); ecrireChoixCompte(ecran, vendeur, c); }, [ecran, vendeur]);
  return [choix, choisir];
}

// (3 déc., lot gestes-partout) LES SITES PAS LUS d'un écran, posés par celui qui SAIT (la coque : la lecture d'un site a raté,
// `null`) et lus par le filtre du même écran. Mémoire de la page seulement ; rien n'est écrit.
const pasLusEcrans = new Map();
const EVT_PL = 'vrm:filtre-pas-lus';
export function poserPasLus(ecran, sites) {
  const v = (Array.isArray(sites) ? sites : []).filter(Boolean).join(',');
  if ((pasLusEcrans.get(ecran) || '') === v) return;
  if (v) pasLusEcrans.set(ecran, v); else pasLusEcrans.delete(ecran);
  try { window.dispatchEvent(new CustomEvent(EVT_PL, { detail: { ecran } })); } catch (_) { /* rien */ }
}
export const lirePasLus = (ecran) => { const v = pasLusEcrans.get(ecran); return v ? v.split(',') : []; };
export function usePasLus(ecran) {
  const [v, setV] = React.useState(() => pasLusEcrans.get(ecran) || '');
  React.useEffect(() => {
    const f = (e) => { if (e && e.detail && e.detail.ecran === ecran) setV(pasLusEcrans.get(ecran) || ''); };
    window.addEventListener(EVT_PL, f); setV(pasLusEcrans.get(ecran) || '');
    return () => window.removeEventListener(EVT_PL, f);
  }, [ecran]);
  return React.useMemo(() => (v ? v.split(',') : []), [v]);
}

const nom = (cle) => (cle === TOUTES ? tr('fp.toutes') : nomPlateforme(cle));

// La rangée du téléphone. `options` : optionsPlateformes(…) ; vide ⇒ rien (moins de deux sites : rien à filtrer).
export function FiltrePlateformes({ ecran, options, valeur, onChange, className = '' }) {
  const rangement = useRangement();
  if (rangement === 'ensemble' || !Array.isArray(options) || options.length < 3) return null;
  return (
    <div className={'n-ad-puces n-fp' + (className ? ' ' + className : '')} role="toolbar" aria-label={tr('fp.libelle')} data-fp={ecran} data-fp-choix={valeur}>
      {options.map((o) => {
        // (3 déc.) Un site PAS LU : son nom et « — pas lu », jamais 0 ; ce n'est pas un bouton (rien à montrer).
        if (o.pasLu) return (
          <span key={o.cle} className="n-ad-puce n-fp-paslu" data-fp-site={o.cle} data-fp-paslu="1" role="note" aria-label={nom(o.cle) + ' ' + tr('fp.pasLu')}>
            <span className="n-ad-puce-pilule">
              <LogoSite site={o.cle} taille={16} serree/>
              {o.cle === 'ebay' ? null : nom(o.cle)}{' '}<span className="n-ad-puce-n">{tr('fp.pasLu')}</span>
            </span>
          </span>
        );
        const choisi = o.cle === valeur;
        const n = Number.isFinite(o.n) ? o.n : null;
        return (
          <Puce key={o.cle} className="n-ad-puce" presse={choisi} onClick={() => { if (!choisi) onChange(o.cle); }}
            attrs={{ 'data-fp-site': o.cle, 'data-fp-n': n != null ? String(n) : undefined, 'aria-label': n != null ? nom(o.cle) + ' · ' + n : nom(o.cle) }}>
            <span className="n-ad-puce-pilule">
              {o.cle === TOUTES ? null : <LogoSite site={o.cle} taille={16} serree/>}
              {o.cle === 'ebay' ? null : nom(o.cle)}
              {/* (26 nov.) Un espace entre le nom et le compte : le texte VU se lit « Toutes 5 », comme le nom « Toutes · 5 »
                  (axe label-content-name-mismatch : « Toutes5 » collé n'était pas dans le nom ; banc accessibilite, 390 px). */}
              {n != null ? <>{' '}<span className="n-ad-puce-n">{n}</span></> : null}
            </span>
          </Puce>
        );
      })}
    </div>
  );
}

// L'entrée du menu de filtres du tableau de travail (ordinateur) : la MÊME liste, le logo devant chaque site.
// Une entrée de ce menu : son nom et son logo (le nombre, l'écran le pose de SA règle).
export const optionTableau = (cle) => ({ cle, libelle: nom(cle), icone: cle === TOUTES ? null : <LogoSite site={cle} taille={16}/> });
export function filtreTableau(options, valeur, onChange) {
  if (lireRangement() === 'ensemble') return null;
  if (!Array.isArray(options) || options.filter((o) => !o.pasLu).length < 3) return null;
  return { cle: 'site', libelle: tr('tableau.col.site'), valeur, onChange,
    // (3 déc.) Une entrée « — pas lu » n'est pas un choix : elle reste hors du menu (la rangée du téléphone la dit).
    options: options.filter((o) => !o.pasLu).map((o) => ({ ...optionTableau(o.cle), n: Number.isFinite(o.n) ? o.n : undefined })) };
}

// « Leboncoin seulement » : la phrase d'un nombre filtré (un total partiel ne se présente jamais comme complet, §5).
export const phraseFiltre = (choix) => (choix && choix !== TOUTES ? tr('fp.seulement', { site: nomPlateforme(choix) }) : '');

// ── (5 déc., Julien : « On ne peut sélectionner par plate-forme nulle part » ; « on ne voit pas en fonction du compte ou de la
// plateforme ») LA BARRE PLATEFORMES · COMPTES, partagée par les listes d'articles. Deux boutons VISIBLES (jamais une étiquette)
// qui ouvrent chacun une feuille à cases : plusieurs plateformes, plusieurs comptes. Chaque entrée dit SON nombre (celui de la
// liste montrée) ; un site dont la lecture a manqué dit « — pas lu » (jamais 0) et ne se coche pas. Un compte exclu du bilan
// n'a aucune ligne (l'écran l'écarte avant) : il n'apparaît jamais. « Tout voir » rend tout d'un toucher.
// La règle (quelle ligne, quel site, quel compte, l'identité du compte) : src/filtrePlateforme.js — une seule.
//   · `sites` : optionsSites(…) ; `choixSites` : les sites cochés ([] = toutes) ; `onSites(liste)`.
//   · `comptes` : optionsComptes(…) ; `choixComptes` : les comptes cochés ([] = tous) ; `onComptes(liste)`.
// Les choix sont retenus comme avant (le site : `useFiltrePlateforme`, sur cet appareil et pour le compte VRM ; les comptes :
// `useFiltreComptes`, par vendeur, sur cet appareil).
export function useFiltreSites(ecran) {
  const [choix, choisir] = useFiltrePlateforme(ecran);
  const sites = React.useMemo(() => sitesDuChoix(choix), [choix]);
  const poser = React.useCallback((liste) => choisir(choixDesSites(liste)), [choisir]);
  return [sites, poser];
}
const EVT_C = 'vrm:filtre-comptes';
export function useFiltreComptes(ecran, vendeur) {
  const [choix, setChoix] = React.useState(() => lireChoixComptes(ecran, vendeur));
  React.useEffect(() => {
    setChoix(lireChoixComptes(ecran, vendeur));
    const f = (e) => { const d = e && e.detail; if (d && d.ecran === ecran) setChoix(lireChoixComptes(ecran, vendeur)); };
    window.addEventListener(EVT_C, f);
    return () => window.removeEventListener(EVT_C, f);
  }, [ecran, vendeur]);
  const choisir = React.useCallback((liste) => {
    const l = (Array.isArray(liste) ? liste : []).filter((k) => typeof k === 'string' && k);
    setChoix(l); ecrireChoixComptes(ecran, vendeur, l);
    try { window.dispatchEvent(new CustomEvent(EVT_C, { detail: { ecran } })); } catch (_) { /* rien : le choix reste posé ici */ }
  }, [ecran, vendeur]);
  return [choix, choisir];
}

// Le texte court d'un filtre posé (« Vinted, eBay · julie_s ») : pour le bouton d'impression et les phrases d'un nombre filtré.
export function texteFiltre(choixSites, choixComptes, comptes) {
  const s = (choixSites || []).map((x) => nomPlateforme(x)).join(', ');
  const c = !choixComptes || !choixComptes.length ? '' : choixComptes.length === 1 ? (((comptes || []).find((x) => x.cle === choixComptes[0]) || {}).libelle || '') : tr('fsc.nComptes', { n: choixComptes.length });
  return [s, c].filter(Boolean).join(' · ');
}

// (5 déc.) Ouvrir la feuille « Plateformes » ou « Comptes » de la barre MONTRÉE de cet écran, depuis un autre bouton (le
// « Tous les comptes » de la tête du tableau). Une barre montée mais cachée (Ventes garde sa liste montée) ne répond pas.
const EVT_O = 'vrm:fsc-ouvrir';
export function ouvrirFiltreSitesComptes(ecran, quoi) { try { window.dispatchEvent(new CustomEvent(EVT_O, { detail: { ecran, quoi } })); } catch (_) { /* rien */ } }

const basculer = (liste, cle) => (liste.includes(cle) ? liste.filter((x) => x !== cle) : [...liste, cle]);

// (15 déc., rendu-sites) Les nombres de la rangée s'écrivent comme ceux des segments (« En ligne 1 073 ») : séparateur des
// milliers français (espace fine insécable). Les `data-*` gardent le nombre brut.
const nFr = (n) => (Number.isFinite(Number(n)) ? Number(n).toLocaleString(localeCourante()) : String(n));
const FUSION_POSEE = new Set();   // les écrans dont la puce « Tous » est déjà posée depuis l'ouverture
export function BarreSitesComptes({ ecran, sites = [], choixSites = [], onSites, comptes = [], choixComptes = [], onComptes, total = null, className = '', seulSansToutes = false, seulSansNombre = false, seulCache = false, sansComptes = false, plusieursFixe = null, fusion = false }) {
  // (5 déc., Julien : « je veux que ça soit en haut de la page à chaque fois, vu qu'on voit bien le logo de chaque plate-forme »)
  // UNE rangée de puces : « Toutes », puis le LOGO de chaque site (son nombre ; plusieurs se cochent), puis « Comptes » à droite
  // (un menu à cases). Elle défile de côté si elle déborde ; l'écran la pose tout en haut, collée au défilement.
  const [ouverte, setOuverte] = React.useState(null);   // 'comptes' · null
  const ref = React.useRef(null);
  React.useEffect(() => {
    const f = (e) => { const d = e && e.detail; const el = ref.current; if (d && d.ecran === ecran && d.quoi === 'comptes' && el && el.getClientRects().length) setOuverte('comptes'); };
    window.addEventListener(EVT_O, f);
    return () => window.removeEventListener(EVT_O, f);
  }, [ecran]);
  // (14 déc.) « Tout ensemble » (Paramètres) : pas de sites dans la rangée, « Comptes » seul reste (le filtre des comptes n'est pas un
  // rangement par site). Un vendeur d'UN seul site (Vinted seul) : sa pilule seule, jamais « Tous » qui redirait le même nombre.
  const rangement = useRangement();
  const ensemble = rangement === 'ensemble';
  if (ensemble) { sites = []; choixSites = []; }
  // (20 déc., logo-extension-sites — Julien : « je peux trier par compte 2 fois au même endroit ») La plateforme D'ABORD : la feuille
  // « Comptes » ne montre que les comptes des plateformes cochées (toutes quand aucune ne l'est), et cocher une autre plateforme
  // retire les comptes qui n'y sont pas — un compte n'est jamais choisi hors de sa plateforme.
  const comptesVus = choixSites.length ? comptes.filter((c) => !c.site || choixSites.includes(c.site)) : comptes;
  const choisirSites = (l) => {
    onSites(l);
    if (!onComptes || !choixComptes.length || !l.length) return;
    const garder = choixComptes.filter((k) => { const c = comptes.find((x) => x.cle === k); return !c || !c.site || l.includes(c.site); });
    if (garder.length !== choixComptes.length) onComptes(garder);
  };
  // (15 déc. soir, ventes-iphone — revue A #2109 : « Comptes Tous ») Sans choix, la pastille dit « Comptes » seul (« Tous » est le
  // repos, dit dans `aria-label`) ; un choix posé se lit à côté (« Comptes vendeur_1 », « Comptes 2 comptes »).
  const valComptes = !choixComptes.length ? tr('fsc.tous') : choixComptes.length === 1 ? (((comptes || []).find((x) => x.cle === choixComptes[0]) || {}).libelle || tr('fsc.nComptes', { n: 1 })) : tr('fsc.nComptes', { n: choixComptes.length });
  // (12 déc., onglets-justes P11) Un total de 0 alors qu'AUCUN site n'est lu n'est pas un 0 : « pas su » (le nombre se tait).
  const toutPasLu = Array.isArray(sites) && sites.length > 0 && sites.every((o) => o && o.pasLu);
  const nT = Number.isFinite(total) && !(toutPasLu && total === 0) ? total : null;
  // (22 déc.) Un OUTIL (Kops) lit des achats déjà comptés sous Vinted : il n'entre ni dans la somme ni dans « un article sur deux sites ».
  const sommeSites = sites.reduce((n, o) => n + (!o.pasLu && !OUTILS_ACHAT.includes(o.cle) && Number.isFinite(Number(o.n)) ? Number(o.n) : 0), 0);
  // (17 déc., annonces-filtres) `plusieursFixe` : l'écran décide sur ses nombres SANS filtre, pour que la ligne ne vienne ni ne parte
  // quand une marque est cochée (la liste ne bouge pas).
  const plusieurs = typeof plusieursFixe === 'boolean' && !ensemble ? plusieursFixe : Number.isFinite(nT) && sites.filter((o) => !o.pasLu && !OUTILS_ACHAT.includes(o.cle)).length > 1 && sommeSites > nT;
  // La ligne s'aligne sur les pilules : elle reprend le retrait de la rangée (il change d'un écran à l'autre).
  const [retrait, setRetrait] = React.useState(null);
  React.useLayoutEffect(() => {
    if (!plusieurs || !ref.current) return;
    try { const r = getComputedStyle(ref.current).paddingLeft; if (r !== retrait) setRetrait(r); } catch (_) { /* rien */ }
  });
  const unSeul = sites.length === 1 && !sites[0].pasLu && (seulSansToutes || !choixSites.length || choixSites[0] === sites[0].cle);
  // (8 déc., onglets v3 — « rien ne bouge ») Achats : tant que les nombres ne sont pas lus, la rangée garde sa place mais ne se montre pas
  // (« Toutes » puis la pilule seule, le nombre qui arrive : « Comptes » glissait de côté).
  // Aucun site encore lu (« Toutes 0 » puis la pilule du site : 37 px de glissement) compte aussi comme l'attente ; au plus 4 s
  // (un vendeur sans achat voit sa rangée : la montrer n'est pas un décalage, elle était déjà à sa place).
  const [attenteFinie, setAttenteFinie] = React.useState(false);
  // (8 déc. soir, CI « rien ne bouge ») Achats : 20 s au plus (4 avant ; les autres écrans gardent 4 s) : sur une machine lente la lecture arrive vers 15 s, la rangée se
  // montrait à 4 s (« Toutes 0 », le total vaut 0 avant la lecture) puis « Vinted 240 » prenait sa place et « Comptes » glissait
  // de 20 px. Un vendeur sans achat voit sa rangée au bout des 20 s (aucun site ne se lit chez lui).
  // (30 déc., banc onglets-v3 V1 à 1512) Ventes aussi : sur une machine chargée « Vinted 30 » arrivait 4,5 s après la rangée (le total des
  // ventes se lit avec les ventes) et la rangée s'élargissait sous le doigt.
  React.useEffect(() => { const t = setTimeout(() => setAttenteFinie(true), ecran === 'achats' || ecran === 'ventes' ? 20000 : 4000); return () => clearTimeout(t); }, [ecran]);
  const attente = !attenteFinie && (!Number.isFinite(total) || !sites.length) && !sites.some((o) => !o.pasLu);
  // (11 déc., vestiaire-finitions — coordinateur : « la pilule “Vestiai” coupée ») Quand la rangée des sites déborde, chaque site
  // se dit par son LOGO et son nombre (le nom reste dans `aria-label`), « Tous les sites » se dit court ; si elle déborde encore,
  // un fondu à droite dit qu'elle défile (jamais une pilule tranchée net). Le mode serré garde la largeur qui l'a déclenché : il
  // ne se défait que si cette largeur revient (pas d'aller-retour sous le doigt).
  // (14 déc., revue des captures : « clair, net, précis ») La rangée des sites est SECONDAIRE : toujours le LOGO et le nombre (le nom
  // dans `aria-label` et `title` — le logo d'eBay est déjà le mot « ebay », « eBay 2 » le disait deux fois), « Tous » court. Le
  // mode serré n'est plus un repli : c'est la forme de la rangée (`n-fsc-sec`, src/natif/visuel/inventaire.css).
  const refDefile = React.useRef(null);
  const serre = true; const setSerre = () => {};
  const [deborde, setDeborde] = React.useState('');   // '' · 'milieu' (encore à droite) · 'fin'
  const largeurPleine = React.useRef(0);
  // La pilule CHOISIE est toujours entière et jamais sous le fondu de droite. À l'ouverture (un choix retenu, hors de vue) la
  // rangée défile jusqu'à elle, fondu compris (rien n'est sous le doigt). Après un toucher, seulement ce qui dépasse du bord
  // (quelques px : le doigt reste sur la même pilule) ; le fondu, lui, commence après elle (`mesurer`).
  const ouverturePosee = React.useRef(false);
  React.useLayoutEffect(() => {
    const d = refDefile.current; if (!d || !sites.length) return;
    const ouverture = !ouverturePosee.current; ouverturePosee.current = true;
    const choisie = d.querySelector('[aria-pressed="true"]');
    if (!choisie || d.scrollWidth <= d.clientWidth + 1) return;
    const rd = d.getBoundingClientRect(), rc = choisie.getBoundingClientRect(), marge = ouverture ? 32 : 2;
    if (rc.right > rd.right - marge) d.scrollLeft += rc.right - (rd.right - marge);
    else if (rc.left < rd.left) d.scrollLeft -= rd.left - rc.left;
  }, [choixSites.join(','), sites.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (28 déc., vitesse-ventes) La mesure du fondu lisait la mise en page (`scrollWidth`, `getBoundingClientRect`) à CHAQUE rendu de la
  // barre — et la barre se rend à chaque rendu de l'écran : une mise en page forcée par rendu (1 s mesurée au retour sur Achats, processeur
  // ×4). Elle se refait quand ce que la rangée MONTRE change (pilules, nombres, choix) ; une taille qui change (police, largeur, nombre
  // plus long) est suivie par l'observateur de tailles, le défilement par son écouteur — comme avant.
  const sigRangee = [rangement, total, attente ? 1 : 0, unSeul ? 1 : 0, seulSansNombre ? 1 : 0, seulCache ? 1 : 0, choixSites.join(','), choixComptes.join(','),
    sites.map((o) => o.cle + ':' + (o.pasLu ? '—' : o.n)).join(',')].join('|');
  React.useLayoutEffect(() => {
    const d = refDefile.current; if (!d) return undefined;
    const mesurer = () => {
      const trop = d.scrollWidth > d.clientWidth + 1;
      if (!serre && trop) { largeurPleine.current = d.scrollWidth; setSerre(true); return; }
      if (serre && largeurPleine.current && d.clientWidth >= largeurPleine.current) { setSerre(false); return; }
      // Le fondu (28 px à droite) ne couvre jamais la pilule choisie : il commence APRÈS elle (`--n-fsc-fondu`), rien ne bouge.
      const ch = d.querySelector('[aria-pressed="true"]');
      const rd = d.getBoundingClientRect();
      const finChoisie = ch ? ch.getBoundingClientRect().right - rd.left : 0;
      d.style.setProperty('--n-fsc-fondu', Math.round(Math.min(rd.width, Math.max(rd.width - 28, finChoisie))) + 'px');
      setDeborde(trop ? (d.scrollLeft + d.clientWidth >= d.scrollWidth - 2 ? 'fin' : 'milieu') : '');
    };
    mesurer();
    // La pilule choisie s'épaissit (600) une image plus tard : le fondu se relit à l'image suivante.
    const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(mesurer) : 0;
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(mesurer) : null;
    if (ro) { ro.observe(d); for (const c of d.children) ro.observe(c); }
    d.addEventListener('scroll', mesurer, { passive: true });
    return () => { if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); d.removeEventListener('scroll', mesurer); };
  }, [sigRangee]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (15 déc., ventes-iphone — capture iPhone de Julien : sous « Terminées », la pilule Vestiaire COCHÉE était sous le fondu, hors de
  // l'écran : « Terminées 2 173 » (Vinted + Vestiaire) semblait ne pas valoir « Vinted 2 172 ») Une pilule cochée est à l'écran : la
  // rangée se pose sur les cochées (toutes si elles tiennent, sinon la première) quand le choix (ou les sites) change — jamais pendant que le doigt la fait défiler.
  const cleChoix = choixSites.join(',') + '|' + sites.map((o) => o.cle).join(',') + '|' + (serre ? 1 : 0);
  React.useLayoutEffect(() => {
    const d = refDefile.current; if (!d || !choixSites.length) return;
    montrerChoix(d, choixSites.map((c) => d.querySelector('[data-fsc-site="' + c + '"]')).filter(Boolean), 0);
  }, [cleChoix]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useLayoutEffect(() => suivreBords(refDefile.current), []);
  // (15 déc., ventes-iphone) « Tous » = la somme des sites : une ligne qu'aucun site ne porte (site pas lu sur la ligne) n'est jamais
  // un écart muet — elle a sa note « Sans site N » (non choisissable), comme « — pas lu ».
  // (16 déc., fusion) `sommeSites` est celle de main, plus haut (la même somme des sites lus).
  const sansSite = ecran === 'ventes' && nT != null && sites.length && !sites.some((o) => o.pasLu) && nT > sommeSites ? nT - sommeSites : 0;
  // ⚠️ (19 déc., onglets-sites — audit de design §1.6, transmis par le coordinateur : « fusionner les puces des sites et celles des
  // statuts ») AU TÉLÉPHONE, `fusion` : la rangée des sites devient UNE puce (« Tous ⌄ », ou le logo et le nom du site choisi,
  // ou « 2 sites ⌄ ») posée EN TÊTE de la ligne des statuts (StatutsChoix `avant`, Segmente d'Annonces) ; elle ouvre la feuille des
  // sites (les mêmes choix, les mêmes repères `data-fsc-site`, plusieurs se cochent) et, s'il y a plusieurs comptes, « Comptes › ».
  // Rien à choisir (un seul site lu, un seul compte) ⇒ aucune puce : la ligne des statuts reste seule.
  if (fusion) {
    const vusSites = ensemble ? [] : sites;
    // (20 déc., onglets-v3 V1 « rien ne bouge ») Les comptes de la liste arrivent avec les VENTES (~10 s sur une machine lente) : la
    // puce, posée alors en tête, poussait toute la ligne des statuts de 86 px. Tant que la liste n'est pas lue (`total` pas su), les
    // comptes liés de la dernière lecture de `vinted_accounts` sur cet appareil (`vrm_comptes_lies`, écrit par la coque dès le
    // démarrage) disent déjà s'il y en aura plusieurs : la puce prend sa place dès la première image, « Tous » (aucun choix posé),
    // et la garde (un vendeur à plusieurs comptes a toujours de quoi choisir ; la liste vide d'avant la lecture vaut 0, pas « pas su »).
    // Rien de mémorisé (`null`, première ouverture sur cet appareil) tant que la liste n'est pas lue : la place est gardée aussi (une
    // seule fois, au pire, elle repart pour un vendeur d'un seul compte et d'un seul site) ; « 1 compte » mémorisé ⇒ aucune puce d'avance.
    const indice = (() => { try { const m = JSON.parse(localStorage.getItem('vrm_comptes_lies') || 'null'); return m && Array.isArray(m.uids) ? m.uids.length : null; } catch (_) { return null; } })();
    const pasLue = nT == null || !sites.length;
    const aComptes = !sansComptes && ((comptes || []).length > 1 || (indice != null && indice > 1) || (indice == null && pasLue));
    // (27 déc., Julien : « rien ne doit bouger au chargement ») Posée une fois, la puce garde sa place jusqu'à la prochaine ouverture : elle
    // ne part plus sous les yeux quand la lecture dit « un seul compte » (toute la ligne reculait de 80 px).
    // La forme d'avant l'app (public/demarrage-titres.js) l'a montrée (« pas encore su ») ⇒ elle est posée, elle aussi.
    const montree = (() => { try { return window.__vrmPuceSites === true; } catch (_) { return false; } })();
    if (!aComptes && vusSites.length <= 1 && !montree && !FUSION_POSEE.has(ecran)) return null;
    FUSION_POSEE.add(ecran);
    const lib = !choixSites.length ? tr('fsc.toutesCourt') : choixSites.length === 1 ? nomSiteOuOutil(choixSites[0]) : tr('fsc.nSites', { n: choixSites.length });
    const filtre = choixSites.length > 0 || choixComptes.length > 0;
    return (
      <>
        <Puce className={'n-ad-puce n-fsc-fusion' + (filtre ? ' is-actif' : '')} onClick={() => setOuverte('sites')}
          attrs={{ ref,   /* (31 déc.) sans repère, « Tous les comptes » posé ailleurs (`ouvrirFiltreSitesComptes`) n'ouvrait rien dans cette forme */
            'data-fsc': ecran, 'data-fp': ecran, 'data-fsc-fusion': '', 'data-fsc-ouvrir': 'sites', 'data-fp-choix': choixDesSites(choixSites), 'data-fsc-sites': choixSites.join(','), 'data-fsc-comptes': choixComptes.join(','),
            'data-fsc-options': ['toutes:' + (nT == null ? '' : nT), ...vusSites.map((o) => o.cle + ':' + (o.pasLu ? '—' : o.n))].join('|'), 'aria-haspopup': 'dialog', 'aria-label': tr('fsc.libelle') + ' : ' + lib + (choixComptes.length ? ' · ' + valComptes : '') }}>
          <span className="n-ad-puce-pilule">
            {choixSites.length === 1 ? <LogoSite site={choixSites[0]} taille={16} serree/> : null}
            <span className="n-fsc-l">{lib}</span>{choixComptes.length ? <span className="n-fsc-v">{' · ' + valComptes}</span> : null}
            <svg className="n-fsc-chevron n-contour-menu" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>
          </span>
        </Puce>
        <Feuille ouverte={ouverte === 'sites'} onFermer={() => setOuverte(null)} titre={tr('fsc.plateformes')} detente="moitie" detentes={['moitie', 'pleine']} attrs={{ 'data-fsc-feuille': 'sites' }}>
          {/* (31 déc., capture iPhone de Julien : la feuille « Plateformes » de Ventes VIDE — un titre, la croix, rien dessous) La puce
              garde sa place une fois posée (« rien ne doit bouger », 27 déc.) ; Leboncoin et Vestiaire sont cachés (« Bientôt »,
              src/plateformesVisibles.js) : un vendeur Vinted d'UN compte n'avait plus aucune rangée. La feuille n'est JAMAIS vide : le
              site seul avec son nombre (déjà choisi : il n'y a rien d'autre), sinon « Tous » ou « Chargement… », puis la ligne « Bientôt ». */}
          {vusSites.length === 1 ? <Groupe attrs={{ 'data-fsc-seul-site': vusSites[0].cle }}>
            <Rangee icone={<LogoSite site={vusSites[0].cle} taille={18}/>} titre={nomSiteOuOutil(vusSites[0].cle)} valeur={vusSites[0].pasLu ? '—' : nFr(vusSites[0].n)} sousTitre={vusSites[0].pasLu ? tr('fp.pasLu') : ''}
              fin={vusSites[0].pasLu ? null : 'coche'} attrs={{ 'data-fsc-site': vusSites[0].cle, 'data-fp-site': vusSites[0].cle, 'data-fsc-n': vusSites[0].pasLu ? undefined : String(vusSites[0].n), 'aria-pressed': 'true' }}/>
          </Groupe> : null}
          {!vusSites.length ? <Groupe attrs={{ 'data-fsc-seul-site': '' }}>
            {nT == null && !ensemble
              ? <Rangee titre={tr('panne.enCours')} indisponible attrs={{ 'data-fsc-lecture': '' }}/>
              : <Rangee titre={tr('fsc.toutes')} valeur={nT == null ? '' : nFr(nT)} fin="coche" attrs={{ 'data-fsc-choix': 'toutes', 'data-fp-site': 'toutes', 'aria-pressed': 'true' }}/>}
          </Groupe> : null}
          {vusSites.length > 1 ? <Groupe>
            <Rangee titre={tr('fsc.toutes')} valeur={nT == null ? '' : nFr(nT)} fin={!choixSites.length ? 'coche' : null} onClick={() => { if (choixSites.length) onSites([]); }}
              attrs={{ 'data-fsc-choix': 'toutes', 'data-fp-site': 'toutes', 'aria-pressed': !choixSites.length ? 'true' : 'false' }}/>
            {vusSites.map((o) => o.pasLu
              ? <Rangee key={o.cle} icone={<LogoSite site={o.cle} taille={18}/>} titre={nomSiteOuOutil(o.cle)} valeur="—" sousTitre={tr('fp.pasLu')} attrs={{ 'data-fsc-site': o.cle, 'data-fp-site': o.cle, 'data-fsc-paslu': '1' }}/>
              : <Rangee key={o.cle} icone={<LogoSite site={o.cle} taille={18}/>} titre={nomSiteOuOutil(o.cle)} valeur={nFr(o.n)} fin={choixSites.includes(o.cle) ? 'coche' : null} onClick={() => onSites(basculer(choixSites, o.cle))}
                attrs={{ 'data-fsc-site': o.cle, 'data-fp-site': o.cle, 'data-fsc-n': String(o.n), 'data-fp-n': String(o.n), 'aria-pressed': choixSites.includes(o.cle) ? 'true' : 'false' }}/>)}
          </Groupe> : null}
          {aComptes ? <Groupe><Rangee titre={tr('fsc.comptes')} valeur={valComptes} fin="chevron" onClick={() => setOuverte('comptes')} attrs={{ 'data-fsc-ouvrir': 'comptes', 'aria-haspopup': 'dialog' }}/></Groupe> : null}
          <BientotLigne/>
        </Feuille>
        {aComptes ? <FeuilleComptes ouverte={ouverte === 'comptes'} onFermer={() => setOuverte(null)} comptes={comptes} choixComptes={choixComptes} onComptes={onComptes} attente={attente}/> : null}
      </>
    );
  }
  return (
    <>
      <div ref={ref} className={'n-fsc n-fsc-sec' + (className ? ' ' + className : '')} role="toolbar" aria-label={tr('fsc.libelle')} data-fsc={ecran} data-fp={ecran} data-fp-choix={choixDesSites(choixSites)}
        data-fsc-options={['toutes:' + (nT == null ? '' : nT), ...sites.map((o) => o.cle + ':' + (o.pasLu ? '—' : o.n))].join('|')}
        data-fsc-sites={choixSites.join(',')} data-fsc-comptes={choixComptes.join(',')} data-fsc-attente={attente ? '' : undefined}
        data-fsc-serre={serre ? '' : undefined} data-fsc-deborde={deborde || undefined}>
        {/* Les sites défilent de côté ; « Comptes » reste FIXE à droite (jamais caché derrière un défilement). */}
        <div ref={refDefile} className="n-ad-puces n-fsc-defile" data-fsc-rangement={rangement}>
        {/* (8 déc., Achats v3 — coordinateur) Un SEUL site lu : sa pilule seule (allumée), « Toutes » ne double pas le même nombre. */}
        {/* (17 déc., revue UX n° 28) AUCUN site encore (compte neuf) : « Tous » seul sur sa rangée ne choisit rien — il n'est pas posé ;
            la rangée garde sa place (le bouton Comptes à droite), rien ne bouge quand le premier site arrive (sa pilule vient à cette place). */}
        {unSeul || ensemble || !sites.length ? null : <>
        <Puce className="n-ad-puce" presse={!choixSites.length} onClick={() => { if (choixSites.length) onSites([]); }}
          attrs={{ 'data-fsc-choix': 'toutes', 'data-fp-site': 'toutes', 'data-fsc-n': nT == null ? undefined : String(nT), 'data-fp-n': nT == null ? undefined : String(nT), 'aria-label': (serre ? tr('fsc.toutesCourt') : tr('fsc.toutes')) + (nT == null ? '' : ' · ' + nT) }}>
          {/* (8 déc., cases-fixes-2) Le nombre de « Toutes » a sa place dès la première image (3 chiffres, `n-fsc-n-toutes`) : il
              arrivait avec la lecture et élargissait la puce de 24 px sous le doigt (banc cases-fixes, Annonces, Ventes, Achats). */}
          {/* serrée : le nom accessible COMMENCE par le mot affiché (« Tous »), WCAG 2.5.3 — la barre dit déjà « sites » */}
          <span className="n-ad-puce-pilule"><span className="n-fsc-nom">{tr('fsc.toutes')}</span><span className="n-fsc-court" aria-hidden="true">{tr('fsc.toutesCourt')}</span>{' '}<span className="n-ad-puce-n n-fsc-n-toutes" aria-hidden={nT == null && !toutPasLu ? 'true' : undefined}>{nT != null ? nFr(nT) : toutPasLu ? '—' : '\u00a0'}</span></span>
        </Puce>
        </>}
        {sites.map((o) => {
          if (o.pasLu) return (
            <span key={o.cle} className="n-ad-puce n-fp-paslu" data-fsc-site={o.cle} data-fsc-paslu="1" data-fp-site={o.cle} data-fp-paslu="1" role="note" aria-label={nomSiteOuOutil(o.cle) + ' ' + tr('fp.pasLu')}>
              <span className="n-ad-puce-pilule" title={nomSiteOuOutil(o.cle) + ' ' + tr('fp.pasLu')}><LogoSite site={o.cle} taille={16} serree/><span className="n-fsc-nom">{nomSiteOuOutil(o.cle)}</span>{' '}<span className="n-ad-puce-n">—</span></span>
            </span>
          );
          // (21 déc., niveau Revolut — « le même nombre deux fois ») `seulCache` : un SEUL site, sa pilule ne filtre rien et redit le
          // total de l'écran ⇒ elle se tait (le choix des comptes reste à sa place).
          if (unSeul && seulCache) return null;
          const on = choixSites.includes(o.cle) || (unSeul && !choixSites.length);
          return (
            <Puce key={o.cle} className="n-ad-puce" presse={on} onClick={() => choisirSites(basculer(choixSites, o.cle))}
              attrs={{ 'data-fsc-site': o.cle, 'data-fp-site': o.cle, 'data-fsc-n': String(o.n), 'data-fp-n': String(o.n), 'aria-label': nomSiteOuOutil(o.cle) + ' · ' + nFr(o.n), title: nomSiteOuOutil(o.cle), 'data-fsc-seul': unSeul && seulSansNombre ? '' : undefined }}>
              {/* (13 déc., chiffres incohérents n° 22) `seulSansNombre` : un SEUL site, sa pilule ne redit pas le total que l'écran écrit déjà. */}
              <span className="n-ad-puce-pilule"><LogoSite site={o.cle} taille={16} serree/><span className="n-fsc-nom">{nomSiteOuOutil(o.cle)}</span>{unSeul && seulSansNombre ? null : <>{' '}<span className="n-ad-puce-n n-fsc-n-site">{nFr(o.n)}</span></>}</span>
            </Puce>
          );
        })}
        {sansSite > 0 ? <span className="n-ad-puce n-fp-paslu n-fsc-sans-site" data-fsc-sans-site={String(sansSite)} role="note" aria-label={tr('fsc.sansSite', { n: sansSite })}>
          <span className="n-ad-puce-pilule"><span className="n-ad-puce-n">{tr('fsc.sansSite', { n: sansSite })}</span></span>
        </span> : null}
        </div>
        {/* (17 déc., achats-comptes) `sansComptes` : l'écran pose « Comptes » ailleurs, en rangée (`RangeeComptes`, la feuille du « ⋯ » d'Achats). */}
        {sansComptes ? null : <Puce className={'n-ad-puce n-fsc-b' + (choixComptes.length ? ' is-actif' : '')} onClick={() => setOuverte('comptes')}
          attrs={{ 'data-fsc-ouvrir': 'comptes', 'data-fsc-actif': choixComptes.length ? '1' : '0', 'aria-haspopup': 'dialog', 'aria-label': tr('fsc.comptes') + ' : ' + valComptes }}>
          <span className="n-ad-puce-pilule">
            <svg className="n-fsc-ic" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.6"/><path d="M15.8 14.2c2.4-.2 4.2 1.4 4.7 4.3"/></svg>
            <span className="n-fsc-l">{tr('fsc.comptes')}</span>{choixComptes.length ? <>{' '}<span className="n-fsc-v">{valComptes}</span></> : null}
            <svg className="n-fsc-chevron n-contour-menu" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>
          </span>
        </Puce>}
      </div>
      {/* (15 déc., rendu-sites) Les nombres des sites dépassent celui de « Tous » quand un article est en ligne sur plusieurs
          sites (il compte pour chacun ; « Tous » le compte une fois, `compterArticles`) : la rangée le dit, jamais un écart muet. */}
      {plusieurs ? <p className="n-fsc-plusieurs" data-fsc-plusieurs={String(sommeSites - nT)} style={retrait ? { paddingInlineStart: retrait } : undefined}>{tr('site.plusieurs')}</p> : null}
      {sansComptes ? null : <FeuilleComptes ouverte={ouverte === 'comptes'} onFermer={() => setOuverte(null)} comptes={comptesVus} choixComptes={choixComptes} onComptes={onComptes} attente={attente} logos={choixSites.length !== 1}/>}
    </>
  );
}

// LE GARDE-FOU (coordination, 5 déc.) : quand un filtre CACHE des gestes à faire, une ligne neutre sous la liste le dit, avec
// « Tout voir » — un oubli de filtre ne fait jamais rater un envoi. `n` : combien la liste ENTIÈRE en a de plus ; 0 ⇒ rien.
export function CachesParFiltre({ n, cle = 'envoyer', onToutVoir }) {
  if (!Number.isFinite(n) || n <= 0) return null;
  return (
    <Groupe attrs={{ 'data-fsc-caches': String(n), 'data-fsc-caches-quoi': cle }}>
      <Rangee titre={tr('fsc.caches.' + cle, { n })} fin="chevron" onClick={onToutVoir} attrs={{ 'data-fsc-caches-tout': '' }} valeur={tr('fsc.toutVoir')}/>
    </Groupe>
  );
}

export default FiltrePlateformes;

// (17 déc., achats-comptes) LA FEUILLE « Comptes » : « Tous les comptes », puis chaque compte (son nombre) ; pendant la lecture,
// « Lecture en cours… » (jamais « aucun compte » : rien lu ne vaut pas rien, §5). Partagée par la rangée de pilules et `RangeeComptes`.
function FeuilleComptes({ ouverte, onFermer, comptes = [], choixComptes = [], onComptes, attente = false, logos = true }) {
  // (21 déc., niveau Revolut) Sous chaque compte Vinted, discrète, l'heure de sa dernière lecture (la ligne d'Annonces qui le disait est partie).
  const relus = useRelusVinted();
  const ordinateur = useOrdinateur(), connectes = useComptesConnectes();   // (26 déc.) la photo carrée, le compte connecté en surbrillance
  const compteDe = (c) => ({ uid: String(c.uid != null ? c.uid : String(c.cle || '').split(':').pop()).replace(/^nom:/, ''), login: c.libelle, site: c.site });
  // `logos` : une seule plateforme cochée ⇒ ses comptes sans sa marque répétée sur chaque rangée (elle est dite au-dessus).
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('fsc.comptes')} detente="moitie" detentes={['moitie', 'pleine']} attrs={{ 'data-fsc-feuille': 'comptes' }}>
      <Groupe>
        <Rangee titre={tr('fsc.tousComptes')} fin={!choixComptes.length ? 'coche' : null} onClick={() => onComptes([])} attrs={{ 'data-fsc-choix': 'tous', 'aria-pressed': !choixComptes.length ? 'true' : 'false' }}/>
        {comptes.map((c) => <Rangee key={c.cle} icone={ordinateur && c.site ? <AvatarCompte compte={compteDe(c)} taille={32}/> : c.avatar || (c.site && logos ? <LogoSite site={c.site} taille={22}/> : null)} titre={c.libelle} sousTitre={[ordinateur && connectes.has(cleAvatar(compteDe(c))) ? tr('aj.co.connecte') : '', c.site === 'vinted' ? relus.get(String(c.uid != null ? c.uid : String(c.cle || '').split(':').pop())) || '' : ''].filter(Boolean).join(' · ')} valeur={nFr(c.n)} fin={choixComptes.includes(c.cle) ? 'coche' : null}
          onClick={() => onComptes(basculer(choixComptes, c.cle))} attrs={{ 'data-fsc-compte': c.cle, 'data-compte-connecte': ordinateur && connectes.has(cleAvatar(compteDe(c))) ? '1' : undefined, 'data-fsc-n': String(c.n), 'aria-pressed': choixComptes.includes(c.cle) ? 'true' : 'false' }}/>)}
        {!comptes.length ? (attente ? <Rangee titre={tr('panne.enCours')} indisponible attrs={{ 'data-fsc-lecture': '' }}/> : <Rangee titre={tr('fsc.aucunCompte')} indisponible attrs={{ 'data-fsc-aucun': '' }}/>) : null}
      </Groupe>
    </Feuille>
  );
}

// (17 déc., achats-comptes — coordinateur : « une rangée normale de la feuille, comme Chercher et Trier par ») « Comptes » en RANGÉE :
// icône, « Comptes », la valeur (« Tous », le compte, « 2 comptes ») à droite, chevron ; elle ouvre la même feuille. Partie fixe :
// montrée et touchable dès la première image, sa feuille dit « Lecture en cours… » tant que les comptes ne sont pas lus (`attente`,
// au plus 20 s, comme la rangée de pilules d'Achats).
export function RangeeComptes({ ecran, comptes = [], choixComptes = [], onComptes, attente = false, icone = null }) {
  const [ouverte, setOuverte] = React.useState(false);
  const [attenteFinie, setAttenteFinie] = React.useState(false);
  React.useEffect(() => { const t = setTimeout(() => setAttenteFinie(true), 20000); return () => clearTimeout(t); }, []);
  const valeur = !choixComptes.length ? tr('fsc.tous') : choixComptes.length === 1 ? (((comptes || []).find((x) => x.cle === choixComptes[0]) || {}).libelle || tr('fsc.nComptes', { n: 1 })) : tr('fsc.nComptes', { n: choixComptes.length });
  return (
    <>
      <Rangee icone={icone} titre={tr('fsc.comptes')} valeur={valeur} fin="chevron" onClick={() => setOuverte(true)}
        attrs={{ 'data-fsc-ouvrir': 'comptes', 'data-fsc-rangee': ecran, 'data-fsc-actif': choixComptes.length ? '1' : '0', 'aria-haspopup': 'dialog' }}/>
      <FeuilleComptes ouverte={ouverte} onFermer={() => setOuverte(false)} comptes={comptes} choixComptes={choixComptes} onComptes={onComptes} attente={attente && !attenteFinie}/>
    </>
  );
}
