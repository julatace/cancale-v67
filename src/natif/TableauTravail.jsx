// ── src/natif/TableauTravail.jsx — LE tableau de travail des listes (19 nov. soir, NATIF.md §2 bis) ───────────────
// Julien (19 nov. soir, captures d'un outil de vendeur) : « je veux que tu fasses les mêmes fonctionnalités, même rendu
// grosso modo, même dans l'app, j'aime bien ce style, les options proposées ». On reprend la STRUCTURE (barre de titre,
// barre d'outils, « N articles », tableau, sélection), pas la marque ni les couleurs : accent bleu VRM, étiquettes douces
// neutres, ambre = un geste à faire, jamais de rouge (le rouge est le doublon de N°, la Plaque le porte).
//
// PRÉSENTATIONNEL : il ne lit aucune donnée et ne porte aucune règle métier. L'écran lui passe des lignes déjà faites
// (mêmes sources, mêmes règles qu'avant : c'est la DISPOSITION qui change) et des fonctions. Ce qu'il fait lui-même :
//   · la recherche dans le texte des lignes (`texte`), le filtre Statut (cases + compteurs), le tri d'une colonne,
//     les colonnes montrées (mémorisées PAR ÉCRAN sur cet appareil), liste ⇄ grille, la sélection.
//   · LES COMPTEURS DU FILTRE STATUT SONT CEUX DES LIGNES QU'IL AFFICHERAIT : comptés sur les lignes reçues après la
//     recherche, avant le filtre Statut lui-même. Cocher « Vendu » seul ⇒ « N articles » = le compteur de « Vendu ».
//
// Props :
//   id            identité de l'écran (mémoire des colonnes / de la vue : `vrm_tableau_{id}`, cet appareil seulement)
//   titre         le titre (dessiné par la coque quand elle le porte)
//   compte        le compte montré dans la pastille (« vendeur_1 ») ; vide ⇒ « Tous les comptes »
//   majLe         ms de la dernière lecture (undefined : en cours · null : pas su) ; onRafraichir() relance la lecture EXISTANTE
//   lignes        undefined (lecture) · null (pas su) · [{ cle, titre, sous?, photo?, texte?, statut, plaque?, grise? … }]
//   statuts       [{ cle, libelle, ton: 'neutre'|'ambre'|'accent' }] — l'ordre du menu ; statutsDefaut [cle] cochés au départ
//   filtres       [{ cle, libelle, valeur, options: [{ cle, libelle, n?, icone? }], onChange }] — les filtres de l'écran (un choix ;
//                 `icone` : le logo d'une plateforme, dans le menu et sur le bouton quand elle est choisie — 25 nov.)
//   colonnes      [{ cle, libelle, num?, tri?(l), rendu?(l), defaut? (true), titreCourt? }] — 'article' et 'statut' sont posées
//   triDefaut     { cle, sens: 'asc'|'desc' } — sans : l'ordre reçu (le plus récent d'abord, la règle de l'écran)
//   actions       [{ cle, libelle, pour?(l) → bool, juger?(lignes) → { ok, raison } }] — « Choisir une action ▾ »
//   onAction(cle, lignes)          lance le chemin EXISTANT de l'action
//   menuLigne(l)  [{ cle, libelle, onClick }] — le « ⋯ » d'une ligne (rien ⇒ pas de ⋯)
//   onOuvrir(l)   toucher une ligne (la fiche)
//   ligneTel(l)   { sousTitre, valeur, detailValeur, plaque, ton } — la rangée de 72 au téléphone
//   unite         (n) → « 54 articles » ; uniteSur (n, total) → « 246 sur 2 044 achats » quand un filtre cache des lignes (29 nov.,
//                 Achats ; sans : `unite` seul, comme avant) ; placeholder ; plein (le plein de l'écran quand rien n'est sélectionné)
//   haut          nœud posé sous la barre d'outils (« À régler », un état de lecture) ; pied (phrase)
//   vide / videRecherche / pasSu   les phrases d'un tableau vide · grille (vrai ⇒ liste ⇄ grille) · Icon
//   outilsPlus    nœud posé au bout de la barre d'outils (un lien vers un écran voisin : « Automatisations »)
// Clavier : ↑ ↓ d'une ligne à l'autre, Entrée ouvre, Espace coche, Échap ferme le menu ou vide la sélection, ⌘K « / » cherche.
import { ListeChoixCompte } from './ChoixCompte.jsx';   // (4 déc., lot selecteur-comptes)
import GrilleInventaire from './visuel/GrilleInventaire.jsx';   // (24 nov., lot visuel-annonces)
import React from 'react';
import { useBaseKO } from '../baseJoignable.js';   // (17 déc., etats-erreur) base injoignable : « — », jamais « Lecture en cours… »
import { tr } from '../i18n/index.js';
import { useAucunCompte } from '../aucunCompte.js';   // (16 déc., onboarding) aucun site relié : le tableau vide mène à « Relier un compte »
import { Page, ChampRecherche } from './Page.jsx';
import { Groupe } from './Groupe.jsx';
import { Rangee, Vignette, photoParApp } from './Rangee.jsx';
import { Bouton } from './Bouton.jsx';
import { Puce } from './Puce.jsx';
import { Feuille } from './Feuille.jsx';
import { Vide } from './Vide.jsx';
import { AttenteListe } from './panneau/AttenteListe.jsx';
import { Attente } from './Attente.jsx';
import { useOrdinateur } from './Coque.jsx';
import { cx } from './outils.js';
import './jetons.css';
import './natif.css';
import './tableau.css';
import { EtapesVide } from '../premiersPas/VideAccompagne.jsx';   // (31 déc., revue) la suite, pour un compte neuf
import { IconeCompte } from './RangeeArticle.jsx';   // (18 déc., rangees-articles)
import './encre-tableaux.css';   // (22 nov. soir) design noir encre, tranche 2

const PAR_PAGE = 100;
const MEMO = (id) => 'vrm_tableau_' + id;
const lireMemo = (id) => { try { const v = JSON.parse(localStorage.getItem(MEMO(id)) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };
const ecrireMemo = (id, v) => { try { localStorage.setItem(MEMO(id), JSON.stringify(v)); } catch (_) { /* navigation privée : rien gardé */ } };
const sansAccent = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// (31 déc., vitesse ressentie) Le texte d'une ligne, sans accents, se calcule une fois par texte (pas à chaque lettre tapée) :
// mesuré 123 ms de recherche pour « samba 42 » sur 3 000 ventes à 1512, CPU ×1 — chaque lettre renormalisait chaque ligne.
// Même texte ⇒ même réponse ; la mémoire est bornée (vidée au-delà de 30 000 textes).
const TEXTES_NUS = new Map();
const texteNu = (t) => { if (typeof t !== 'string') return sansAccent(t); let v = TEXTES_NUS.get(t); if (v === undefined) { if (TEXTES_NUS.size > 30000) TEXTES_NUS.clear(); v = sansAccent(t); TEXTES_NUS.set(t, v); } return v; };
// (28 déc., vitesse-listes) LE MÊME ORDRE que `a.localeCompare(b, 'fr', { numeric: true })`, sans refaire un comparateur à chaque
// comparaison : trier 1 500 ventes par titre en appelait ~16 000 (chacun reconstruit les règles du français). Un seul, gardé.
let _collateur = null;
const comparerTexte = (a, b) => { if (!_collateur) { try { _collateur = new Intl.Collator('fr', { numeric: true }); } catch (_) { _collateur = { compare: (x, y) => x.localeCompare(y, 'fr', { numeric: true }) }; } } return _collateur.compare(a, b); };
const saisie = (t) => { const g = t && t.tagName; return g === 'INPUT' || g === 'TEXTAREA' || g === 'SELECT' || !!(t && t.isContentEditable); };

// Les statuts cochés sont-ils exactement ceux du départ (`statutsDefaut`) ?
const memeStatuts = (sel, defaut) => { const d = new Set(defaut || []); if (!sel || sel.size !== d.size) return false; for (const x of sel) if (!d.has(x)) return false; return true; };

// « Mis à jour il y a 3 min » — la phrase de la fraîcheur, recalculée toutes les 30 s.
// (28 déc., vitesse-listes) L'horloge de 30 s vit DANS la phrase (`DepuisMaj`) : avant, elle re-rendait le tableau entier
// (100 lignes, recherche, filtres, tri) toutes les 30 s pour changer trois mots.
function DepuisMaj({ majLe, phrase = false }) {
  const [maintenant, setMaintenant] = React.useState(() => Date.now());
  React.useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 30000); return () => clearInterval(t); }, []);
  React.useEffect(() => { setMaintenant(Date.now()); }, [majLe]);
  // (31 déc., v19-onglets) dans la barre du haut de l'ordinateur, la même phrase que sur tous les écrans : « Mis à jour il y a 5 min ».
  const s = phrase && majLe != null && Number.isFinite(Number(majLe)) ? Math.max(0, Math.round((maintenant - Number(majLe)) / 1000)) : null;
  if (s != null && s < 86400) return tr('tete.lu', { quand: s < 60 ? tr('tete.lu.instant') : s < 3600 ? tr('tete.lu.min', { n: Math.floor(s / 60) }) : tr('tete.lu.h', { n: Math.floor(s / 3600) }) });
  return depuisMaj(majLe, maintenant);
}
export function depuisMaj(majLe, maintenant = Date.now()) {
  if (majLe === undefined) return tr('tableau.maj.lecture');
  if (majLe == null || !Number.isFinite(Number(majLe))) return tr('tableau.maj.passu');
  const s = Math.max(0, Math.round((maintenant - Number(majLe)) / 1000));
  if (s < 60) return tr('tableau.maj.instant');
  if (s < 3600) return tr('tableau.maj.min', { n: Math.floor(s / 60) });
  if (s < 86400) return tr('tableau.maj.h', { n: Math.floor(s / 3600) });
  return tr('tableau.maj.j', { n: Math.floor(s / 86400) });
}

// (18 déc., rangees-articles) le moment d'une ligne et la silhouette du compte : ./RangeeArticle.jsx (partagés avec Achats v3).
export { quandRelatif, CelluleQuand, quandOuRien, IconeCompte } from './RangeeArticle.jsx';

// Le menu déroulant d'un bouton de la barre d'outils (à l'ordinateur) : posé sous le bouton, fermé par Échap, un clic
// dehors ou un choix. Au téléphone, le même contenu passe dans une <Feuille>.
// ↓ ↑ Début Fin dans le menu « Filtres » unique : chaque contrôle visible et actif, dans l'ordre du menu (un champ de texte garde ses flèches).
function flechesUnis(e) {
  if (e.altKey || e.ctrlKey || e.metaKey || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const t = e.target; if (t && t.matches && t.matches('input[type="text"], input[type="search"], textarea, select')) return;
  const xs = [...e.currentTarget.querySelectorAll('input:not([type="hidden"]), button, [role^="menuitem"]')]
    .filter((x, i, a) => a.indexOf(x) === i && x.getClientRects().length && !x.disabled && x.getAttribute('aria-disabled') !== 'true');
  if (!xs.length) return;
  e.preventDefault(); e.stopPropagation();
  const i = xs.indexOf(document.activeElement);
  const j = e.key === 'Home' ? 0 : e.key === 'End' ? xs.length - 1 : e.key === 'ArrowDown' ? (i + 1) % xs.length : (i <= 0 ? xs.length - 1 : i - 1);
  try { xs[j].focus(); } catch (_) {}
}
// (1er janv. 2027) `flottant` : le menu d'une CARTE de la grille. La carte est coupée à ses bords (`content-visibility`, liste infinie) et la
// barre d'outils passe au-dessus d'elle : « Ouvrir la fiche », « Prix mini » et « Relier un achat » étaient invisibles et intouchables. Le
// menu passe dans la couche du dessus du navigateur (attribut `popover`), sans quitter sa place dans la page (focus, Échap, clic dehors
// inchangés) ; il se pose au-dessus ou au-dessous du bouton, là où il tient. Un navigateur sans `popover` garde le menu d'avant.
function poserFlottant(el) {
  const b = el && el.parentElement && el.parentElement.querySelector('button'); if (!b) return;
  const r = b.getBoundingClientRect(), W = document.documentElement.clientWidth, H = window.innerHeight, s = el.style;
  const bas = H - r.bottom - 14, haut = r.top - 14;
  s.maxHeight = ''; const h = el.scrollHeight + 12, dessous = h <= bas || bas >= haut;
  const zone = el.closest('.vrm-main'), bord = (zone ? Math.max(0, zone.getBoundingClientRect().left) : 0) + 8;   // jamais sur la colonne de gauche
  s.left = 'auto'; s.right = Math.max(8, Math.min(W - r.right, W - el.offsetWidth - bord)) + 'px';
  s.top = dessous ? r.bottom + 6 + 'px' : 'auto'; s.bottom = dessous ? 'auto' : H - r.top + 6 + 'px';
  s.maxHeight = Math.max(120, dessous ? bas : haut) + 'px';
}
function Deroulant({ ouvert, onFermer, libelle, droite = false, large = false, haut = false, flottant = false, children, attrs = null }) {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const el = ref.current; if (!ouvert || !flottant || !el || !el.showPopover) return undefined;
    el.setAttribute('popover', 'manual'); try { el.showPopover(); } catch (_) { el.removeAttribute('popover'); return undefined; }
    const poser = (e) => { if (!(e && e.target === el)) poserFlottant(el); };
    poser(); window.addEventListener('scroll', poser, true); window.addEventListener('resize', poser);
    return () => { window.removeEventListener('scroll', poser, true); window.removeEventListener('resize', poser); };
  }, [ouvert, flottant]);
  React.useEffect(() => {
    if (!ouvert) return undefined;
    const dehors = (e) => { if (ref.current && !ref.current.contains(e.target) && !(e.target.closest && e.target.closest('[data-tt-ancre]') === ref.current.parentElement)) onFermer(); };
    const echap = (e) => { if (e.key === 'Escape') { e.stopPropagation(); onFermer(); const b = ref.current && ref.current.parentElement && ref.current.parentElement.querySelector('button'); if (b) b.focus(); } };
    document.addEventListener('pointerdown', dehors, true); document.addEventListener('keydown', echap, true);
    const premier = ref.current && ref.current.querySelector('input, button');
    if (premier) { try { premier.focus({ preventScroll: true }); } catch (_) {} }
    // (12 déc., lot accessibilite) Le menu fermé par un CHOIX : le focus, qui était dans le menu, tombait sur <body> (WCAG 2.4.3,
    // mesuré : Annonces → « Ancienneté » → « À republier » au clavier). Il revient au bouton qui l'a ouvert ; si l'écran a changé de
    // vue et que ce bouton n'existe plus, au même bouton de la nouvelle vue, sinon au titre de l'écran. Fermé par un clic ailleurs,
    // le focus reste où il est allé.
    const ouvreur = ref.current && ref.current.parentElement && ref.current.parentElement.querySelector('button');
    const cle = ouvreur && ouvreur.getAttribute('data-tt-ouvre');
    return () => {
      document.removeEventListener('pointerdown', dehors, true); document.removeEventListener('keydown', echap, true);
      setTimeout(() => {
        const ici = document.activeElement;
        if (ici && ici !== document.body) return;
        const memes = cle ? [...document.querySelectorAll('[data-tt-ouvre]')].filter((x) => x.getAttribute('data-tt-ouvre') === cle && x.getClientRects().length) : [];
        const zone = document.getElementById('vrm-contenu');
        const titre = zone ? [...zone.querySelectorAll('h1, h2')].find((x) => x.getClientRects().length && x.textContent.trim()) : null;
        const cible = ouvreur && ouvreur.isConnected && ouvreur.getClientRects().length ? ouvreur : memes[0] || titre || zone;
        if (!cible) return;
        if (cible === titre || cible === zone) { if (!cible.hasAttribute('tabindex')) cible.setAttribute('tabindex', '-1'); }
        try { cible.focus({ preventScroll: true }); } catch (_) {}
      }, 0);
    };
  }, [ouvert, onFermer]);
  if (!ouvert) return null;
  return <div ref={ref} className="n-tt-pop" data-tt-droite={droite ? '1' : undefined} data-tt-large={large ? '1' : undefined} data-tt-haut={haut ? '1' : undefined} role="dialog" aria-label={libelle} {...(attrs || {})}>{children}</div>;
}

// Une case du menu : une case à cocher et son nombre (Statut, Colonnes), ou un choix (filtre, action).
function CaseMenu({ coche, onChange, libelle, n = null, attrs = null, indisponible = false, raison = '' }) {
  return (
    <label className="n-tt-case" data-tt-coche={coche ? '1' : '0'} title={raison || undefined} {...(attrs || {})}>
      <input type="checkbox" className="n-tt-case-boite" checked={!!coche} disabled={indisponible} title={raison || undefined} onChange={onChange}/>
      <span className="n-tt-case-libelle">{libelle}</span>
      {n != null ? <span className="n-tt-case-n" data-tt-n={String(n)}>{n}</span> : null}
    </label>
  );
}
function ChoixMenu({ choisi, onClick, libelle, n = null, attrs = null, indisponible = false, raison = '', icone = null }) {
  return (
    <button type="button" className="n-tt-choix" role="menuitemradio" aria-checked={choisi ? 'true' : 'false'} aria-disabled={indisponible ? 'true' : undefined} title={raison || undefined}
      onClick={indisponible ? undefined : onClick} {...(attrs || {})}>
      {icone}<span className="n-tt-choix-libelle">{libelle}{raison ? <span className="n-tt-choix-raison">{raison}</span> : null}</span>
      {n != null ? <span className="n-tt-case-n">{n}</span> : null}
      <span className="n-tt-choix-coche" aria-hidden="true">{choisi ? '✓' : ''}</span>
    </button>
  );
}

// (4 déc., lot selecteur-comptes) Les choix d'un filtre « Compte » (forme `filtres` : la 1re option = « Tous ») → des comptes
// pour LA liste du choix de compte. Le site : `o.site`, sinon le préfixe d'identité de la clé (`vinted:123`, `leboncoin:…`,
// `plateforme:compte` des fils) ; sans préfixe connu, Vinted (les achats d'Argent sont des achats Vinted).
const SITES_CLE = /^(vinted|leboncoin|vestiaire|ebay):/;
export const optionsEnComptes = (options) => (Array.isArray(options) ? options.slice(1) : []).map((o) => ({
  id: String(o.cle), valeur: String(o.cle), nom: o.nom || o.libelle, n: o.n != null ? o.n : null, actif: o.actif,
  site: o.site || (SITES_CLE.exec(String(o.cle)) || [])[1] || 'vinted' }));

// (27 nov.) UN filtre du tableau, seul, hors du tableau (au téléphone, la liste de « Terminées » de Ventes n'est pas un
// TableauTravail) : le MÊME bouton de la barre d'outils, les MÊMES choix, la MÊME feuille qu'au téléphone dans le tableau,
// les MÊMES `data-tt-*`. `filtre` : { cle, libelle, valeur, onChange, options: [{ cle, libelle, n? }] } (la forme de `filtres`).
export function FiltreSeul({ filtre: f, attrs = null }) {
  const [ouvert, setOuvert] = React.useState(false);
  if (!f || !Array.isArray(f.options) || f.options.length < 2) return null;
  const o = f.options.find((x) => x.cle === f.valeur);
  const actif = !!(o && f.options[0] && o.cle !== f.options[0].cle);
  return (
    <span className="n-tt-ancre n-tt-filtre-seul" data-tt-ancre="" {...(attrs || {})}>
      <button type="button" data-n-famille="second" className="n-tt-bouton" data-tt-ouvre={'filtre:' + f.cle} data-tt-actif={actif ? '1' : undefined} aria-haspopup="true" aria-expanded={ouvert ? 'true' : 'false'}
        aria-label={actif ? f.libelle + ' · ' + o.libelle : f.libelle} onClick={() => setOuvert(true)} data-tt-filtre={f.cle} data-tt-filtre-valeur={f.valeur}>
        <span className="n-tt-bouton-libelle">{actif ? o.libelle : (f.options[0] || {}).libelle || f.libelle}</span><span className="n-tt-chevron" aria-hidden="true"/>
      </button>
      <Feuille ouverte={ouvert} onFermer={() => setOuvert(false)} titre={f.libelle} attrs={{ 'data-tt-feuille': 'filtre:' + f.cle }}>
        {f.cle === 'compte' ? <div className="n-tt-pop-liste n-tt-pop-comptes" aria-label={f.libelle}>
          <ListeChoixCompte comptes={optionsEnComptes(f.options)} valeur={f.valeur === (f.options[0] || {}).cle ? '' : f.valeur} libelleTous={(f.options[0] || {}).libelle}
            onChoisir={(v) => { f.onChange(v === '' ? (f.options[0] || {}).cle : v); setOuvert(false); }}
            attrsChoix={(c) => ({ 'data-tt-filtre-choix': f.cle + ':' + c.valeur })} attrsTous={{ 'data-tt-filtre-choix': f.cle + ':' + (f.options[0] || {}).cle }}/>
        </div> : <div className="n-tt-pop-liste" role="menu" aria-label={f.libelle}>
          {f.options.map((x) => <ChoixMenu key={x.cle} choisi={f.valeur === x.cle} libelle={x.libelle} n={x.n != null ? x.n : null} onClick={() => { f.onChange(x.cle); setOuvert(false); }} attrs={{ 'data-tt-filtre-choix': f.cle + ':' + x.cle }}/>)}
        </div>}
      </Feuille>
    </span>
  );
}

function Etiquette({ ton = 'neutre', titre = '', children }) {
  if (!children) return <span className="n-tt-vide-cellule">—</span>;
  return <span className="n-tt-etiquette" data-tt-ton={ton} title={titre || undefined} aria-label={titre || undefined}>{children}</span>;
}

export function TableauTravail({ id, titre = '', compte = '', onCompte = null, majLe = undefined, onRafraichir = null, rafraichit = false,
  lignes, statuts = [], statutsDefaut = null, filtres = [], colonnes = [], triDefaut = null,
  actions = [], onAction = null, menuLigne = null, onOuvrir = null, ligneTel = null,
  unite = (n) => tr('tableau.articles', { n }), uniteSur = null, placeholder = '', plein = null, haut = null, pied = '',
  vide = '', actionVide = null, videRecherche = '', pasSu = '', grille = true, Icon = null, attrs = null, enfants = null, outilsPlus = null, groupe = null, avantOutils = null, ligneChoisie = '', cases = true, coches = null, onCocher = null, iconeVide = 'search', actionPasSu = null, carteGrille = null, carteCorps = 0,
  menusPlus = [], directesMax = 3, directesPossibles = false, videVisibles = false, menuTri = false, apresOutils = null, carteTel = null, menuStatut = true,
  recherche: rechercheVue = undefined, onRecherche = null, triVue = undefined, onTriVue = null, statutsVue = undefined, onStatutsVue = null,
  tetiere = null, ongletsStatut = null, zeroPasSu = false, rangements = null, vueDefaut = 'liste', cacheesAvant = null,
  actionsSurCoches = false, statutsPilules = false, actionsPlus = null, gestesLigne = null, grouperActions = null, filtresUnis = null }) {
  // (21 déc., niveau Revolut — Julien : « c'est quoi ces filtres », une barre d'outils sur deux lignes, coupée à droite) `filtresUnis`
  // { n, libellePlus, onPlus } : à l'ordinateur, Statut et les `filtres` de l'écran vont dans UN menu « Filtres · N » (une section
  // chacun, les MÊMES choix, les MÊMES data-tt-*), plus une entrée vers la feuille de l'écran (Plateforme · Comptes · Marque…).
  // N = les statuts cochés + les filtres posés ici + `n` (ceux de la feuille). Le téléphone ne change pas.
  const baseKOTT = useBaseKO();   // (17 déc., etats-erreur #2176)
  // (8 déc., prix mini à l'ordinateur) `actionsPlus({ fermer, Choix })` : un bloc posé EN TÊTE du menu « Choisir une action » (une chose à faire : vue sans défiler)
  // (l'écran en donne le contenu ; `Choix` = la même rangée de menu ; `fermer` referme le menu).
  // (7 déc., tableaux-de-bord, maquettes « style Vintex ») `statutsPilules` : à l'ordinateur, le filtre Statut est une rangée de PILULES
  // à compteurs (« Non traitées 2 · Traitées 3 · Tous 7 ») au lieu du menu ; un choix à la fois, les MÊMES compteurs (lignes montrées).
  // (7 déc., tableaux-de-bord — Julien : « même en termes de design, fais comme Vintex ») `actionsSurCoches` : les cases sont celles de
  // l'écran (`coches`) et « Choisir une action ▾ » LANCE l'action choisie sur ce qui est coché (la même règle `pour` / `juger`, le même
  // `onAction` ; un choix dont le jugement dit non reste éteint avec sa raison). Sans lui : le choix arme l'action (barre de sélection).
  // (2 déc., lot achats-kops) `apresOutils` : un nœud posé sous la barre d'outils, dans la tête collante (les onglets de statut d'Achats) ;
  // `carteTel(l, { coche, selection, ouvrir, vignette })` : au téléphone, l'écran dessine SA carte à la place de la rangée ;
  // `menuStatut={false}` : les statuts servent aux étiquettes, sans menu « Statut » (l'écran a ses onglets).
  // `menuTri` (1er déc.) : un menu « Trier » dans la barre d'outils — les colonnes marquées `trierMenu` (même cachées), dans les deux
  // sens, plus « Ordre de l'écran » (aucun tri : l'ordre reçu et ses intertitres). Le choix est gardé avec le reste (`vrm_tableau_{id}`).
  // (1er déc., lot achats-colis) `menusPlus` : [{ cle, libelle, corps, actif?, icone?, attrs? }] — des menus de l'écran posés dans la barre
  // d'outils (« Filtres · 2 », « Trier ») ; à l'ordinateur un déroulant, au téléphone une feuille. Le contenu (et la règle) est à l'écran.
  // `directesMax` : combien d'actions de la barre de sélection sont des boutons directs (les autres sous « ⋯ »).
  // `videVisibles` : une colonne `replieVide` se replie quand elle est vide sur les lignes MONTRÉES (après recherche et filtres),
  // pas seulement sur toutes les lignes reçues (Julien, 1er déc. : deux colonnes de « — » sur ce qu'il regardait).
  // `iconeVide` : l'icône d'un tableau vide sans filtre (Ventes : le carton) ; `actionPasSu` : le geste d'une lecture ratée (« Réessayer »).
  // `cases={false}` : pas de colonne de cases (une liste sans geste en série : Ventes · En route).
  // `coches` (Set) + `onCocher(cles[], on)` : les cases sont CELLES DE L'ÉCRAN (Ventes · À envoyer : le lot d'impression, cochées
  // d'office là où le bordereau est prêt) — le tableau ne tient alors aucune sélection à lui et ne montre pas sa barre de sélection.
  // `avantOutils` (20 nov., Ventes en tableau) : un nœud posé entre la barre de titre et la barre d'outils (le segmenté de Ventes).
  // `ligneChoisie` : la clé de la ligne dont le détail est ouvert à côté (teintée, `aria-current`).
  // `groupe(l)` (20 nov., « divise par comptes ») ⇒ { cle, titre } : sans tri choisi, un INTERTITRE à chaque nouveau groupe
  // (les lignes arrivent déjà rangées par groupe). Un tri par colonne mélange les groupes : plus d'intertitre.
  // (4 déc., lot reprise-ecrans-natif) `recherche`/`onRecherche`, `triVue`/`onTriVue` ({ cle, sens } | null), `statutsVue`/`onStatutsVue`
  // ([cle]) : la recherche, le tri, le filtre Statut TENUS PAR L'ÉCRAN (ses vues retenues pour le compte, `useVueSession` —
  // « chaque écran se rouvre comme on l'a laissé, sur n'importe quel appareil », 11 nov.). Sans eux, le tableau les tient seul.
  // ── (31 déc., v19-onglets — Julien : « plus visuel, tout simplifié » ; « tri par marque, taille, compte ») À L'ORDINATEUR SEULEMENT :
  // `tetiere({ onglet, nOnglet })` : LE grand chiffre de l'écran, au-dessus de tout (src/natif/panneau/HerosListe.jsx) ;
  // `ongletsStatut` : [{ cle, libelle, statuts: [cle] }] — les statuts en ONGLETS de page (un à la fois), avec les MÊMES compteurs que le
  //   menu « Filtres », qui garde ses cases ; `statuts: []` = tous ; un onglet à 0 se tait, sauf celui de départ ;
  // `rangements` : [{ cle, libelle, groupe(l) ⇒ { cle, titre } | null }] — « Ranger par » dans le menu « Trier » : les lignes par groupe
  //   (la valeur LUE de l'annonce, « Sans … » à la fin), le tri choisi DANS chaque groupe, en liste comme en grille ;
  // `vueDefaut` : la vue tant qu'il n'a pas touché liste ⇄ grille ; `cacheesAvant` : les colonnes cachées d'office AVANT (un choix d'hier
  //   égal à elles n'est pas un choix : les nouvelles valeurs de départ s'appliquent).
  const ordinateur = useOrdinateur();
  const memo0 = React.useMemo(() => lireMemo(id), [id]);
  const [qPropre, setQPropre] = React.useState('');
  const q = onRecherche ? (typeof rechercheVue === 'string' ? rechercheVue : '') : qPropre;
  const setQ = onRecherche || setQPropre;
  const [statutsPropres, setStatutsPropres] = React.useState(() => new Set(statutsDefaut || []));
  const cleStatutsVue = onStatutsVue && Array.isArray(statutsVue) ? statutsVue.join(',') : null;
  const statutsPilotes = React.useMemo(() => (cleStatutsVue != null ? new Set(cleStatutsVue ? cleStatutsVue.split(',') : []) : null), [cleStatutsVue]);
  const statutsSel = statutsPilotes || statutsPropres;
  const setStatutsSel = statutsPilotes ? (next) => onStatutsVue([...(typeof next === 'function' ? next(statutsPilotes) : next)]) : setStatutsPropres;
  const [triPropre, setTriPropre] = React.useState(() => (memo0.tri && memo0.tri.cle && colonnes.some((c) => c.cle === memo0.tri.cle) ? memo0.tri : triDefaut));
  const triPilote = !!onTriVue;
  const tri = triPilote ? (triVue && triVue.cle && colonnes.some((c) => c.cle === triVue.cle) ? triVue : null) : triPropre;
  const setTri = triPilote ? (next) => onTriVue(typeof next === 'function' ? next(tri) : next) : setTriPropre;
  const [cachees, setCachees] = React.useState(() => {
    if (Array.isArray(memo0.cachees) && !(cacheesAvant && [...memo0.cachees].map(String).sort().join() === [...cacheesAvant].sort().join())) return new Set(memo0.cachees.map(String));
    return new Set(colonnes.filter((c) => c.defaut === false).map((c) => c.cle));
  });
  const [vue, setVue] = React.useState(() => (!grille ? 'liste' : memo0.vueChoisie === 'grille' || memo0.vueChoisie === 'liste' ? memo0.vueChoisie : memo0.vue === 'grille' ? 'grille' : vueDefaut));
  const [vueChoisie, setVueChoisie] = React.useState(() => (memo0.vueChoisie === 'grille' || memo0.vueChoisie === 'liste' ? memo0.vueChoisie : ''));
  const choisirVue = (v) => { setVueChoisie(v); setVue(v); };
  const [rangePar, setRangePar] = React.useState(() => (rangements && rangements.some((x) => x.cle === memo0.range) ? memo0.range : ''));
  const rangement = ordinateur && rangements ? rangements.find((x) => x.cle === rangePar) || null : null;
  const [selPropre, setSel] = React.useState(() => new Set());
  const pilote = !!(coches && onCocher);
  const surCoches = !!(pilote && actionsSurCoches);
  const sel = pilote ? coches : selPropre;
  const [action, setAction] = React.useState(null);
  const [menu, setMenu] = React.useState('');            // 'action' · 'statut' · 'colonnes' · 'filtre:<cle>' · 'ligne:<cle>'
  const [max, setMax] = React.useState(PAR_PAGE);
  const refRacine = React.useRef(null);
  const refChamp = React.useRef(null);
  // (21 nov., Julien à l'ordinateur : « on doit glisser de gauche à droite pour tout voir ») Les colonnes montrées sur SON choix
  // malgré le repli automatique (`forcees`, mémorisées comme les cachées).
  const [forcees, setForcees] = React.useState(() => new Set(Array.isArray(memo0.forcees) ? memo0.forcees.map(String) : []));
  React.useEffect(() => { ecrireMemo(id, { cachees: [...cachees], forcees: [...forcees], vue, tri, ...(vueChoisie ? { vueChoisie } : {}), ...(rangePar ? { range: rangePar } : {}) }); }, [id, cachees, forcees, vue, tri, vueChoisie, rangePar]);
  // (29 déc., revue « ventes ») « Voir plus » ne se replie que si la LISTE change vraiment (ses clés), jamais à chaque nouveau tableau
  // de mêmes lignes (un rendu du parent) : la liste ne rétrécit plus sous le curseur.
  const sigLignes = React.useMemo(() => (Array.isArray(lignes) ? lignes.map((l) => (l && l.cle != null ? String(l.cle) : '')).join('|') : String(lignes)), [lignes]);
  React.useEffect(() => { setMax(PAR_PAGE); }, [q, statutsSel, sigLignes]);

  const liste = Array.isArray(lignes) ? lignes : [];
  // 1) la recherche ; 2) les compteurs ; 3) le filtre Statut ; 4) le tri.
  // (28 déc., vitesse-listes) Recherche et filtre ne se refont que si la liste, le texte cherché ou les statuts changent (un menu
  // ouvert, une case cochée ne relisent plus les 1 500 lignes). Mêmes règles, mêmes lignes.
  const cherchees = React.useMemo(() => { const mots = sansAccent(q).split(/\s+/).filter(Boolean);
    return mots.length ? liste.filter((l) => { const t = texteNu(l.texte != null ? l.texte : [l.titre, l.sous].join(' ')); return mots.every((m) => t.includes(m)); }) : liste; }, [liste, q]);
  const comptes = React.useMemo(() => { const c = {}; for (const s of statuts) c[s.cle] = 0; for (const l of cherchees) if (l.statut in c) c[l.statut] += 1; return c; }, [cherchees, statuts]);
  const filtrees = React.useMemo(() => (statutsSel.size ? cherchees.filter((l) => statutsSel.has(l.statut)) : cherchees), [cherchees, statutsSel]);
  const colTri = tri ? colonnes.find((c) => c.cle === tri.cle) : null;
  // (28 déc., vitesse-listes) L'écran refait ses `colonnes` à chaque rendu (un volet qui s'ouvre, une case cochée) : le tri de
  // 1 500 lignes se refaisait à chaque fois. Il ne se refait que si la liste, la colonne, le sens OU le texte de sa règle de tri
  // changent (la même comparaison que les écrans gardés, `egalRendu` : une fonction se juge à son texte).
  const regleTri = colTri ? String(colTri.tri || '') : '';
  const colTriRef = React.useRef(colTri); colTriRef.current = colTri;
  const triees = React.useMemo(() => {
    const colTri = colTriRef.current;
    if (!colTri) return filtrees;
    const val = colTri.tri || ((l) => l[colTri.cle]);
    const s = tri.sens === 'asc' ? 1 : -1;
    return filtrees.map((l, i) => ({ l, i, v: val(l) })).sort((a, b) => {
      const av = a.v, bv = b.v;
      const an = av == null || av === '', bn = bv == null || bv === '';
      if (an || bn) return an && bn ? a.i - b.i : an ? 1 : -1;        // « pas su » toujours en bas, l'ordre reçu gardé
      const r = typeof av === 'number' && typeof bv === 'number' ? av - bv : comparerTexte(String(av), String(bv));
      return r ? r * s : a.i - b.i;
    }).map((x) => x.l);
  }, [filtrees, tri && tri.cle, tri && tri.sens, !!colTri, regleTri]);   // eslint-disable-line react-hooks/exhaustive-deps
  // « Ranger par » : les groupes dans l'ordre de leur valeur (39 avant 40, A avant B), « Sans … » à la fin ; le tri reste dans chaque groupe.
  const affichees = React.useMemo(() => { if (!rangement) return triees; const gs = new Map();
    for (const l of triees) { const g = rangement.groupe(l), k = g ? String(g.cle) : ''; if (!gs.has(k)) gs.set(k, { k, o: g && g.ordre != null ? String(g.ordre) : k, ls: [] }); gs.get(k).ls.push(l); }
    return [...gs.values()].sort((a, b) => (!a.k || !b.k ? (a.k ? -1 : b.k ? 1 : 0) : comparerTexte(a.o, b.o))).flatMap((x) => x.ls); }, [triees, rangement && rangement.cle]);   // eslint-disable-line react-hooks/exhaustive-deps
  const grouperVu = rangement ? (l) => { const g = rangement.groupe(l); return g ? { ...g, cle: 'r:' + g.cle } : { cle: 'r:', titre: rangement.sans || '—' }; } : null;
  const groupeActif = grouperVu || (colTri ? null : groupe);
  const visibles = affichees.slice(0, max);
  // (23 nov., revue UX P2) Le nombre d'un intertitre de groupe = ses lignes AFFICHÉES (après recherche et filtres), sur le même
  // compte que « N annonces » en tête : une seule règle de comptage. `g.titre` peut être une fonction (n, total) ⇒ nœud.
  const groupe0 = groupe;
  const nGroupe = React.useMemo(() => { const groupe = grouperVu || groupe0; if (!groupe) return null; const m = new Map(), t = new Map();
    for (const l of affichees) { const g = groupe(l); if (g) m.set(g.cle, (m.get(g.cle) || 0) + 1); }
    for (const l of liste) { const g = groupe(l); if (g) t.set(g.cle, (t.get(g.cle) || 0) + 1); }
    return { n: (k) => m.get(k) || 0, total: (k) => t.get(k) || 0 }; }, [affichees, liste, groupe, rangement && rangement.cle]);
  const titreGroupe = (g) => (typeof g.titre === 'function' ? g.titre(nGroupe ? nGroupe.n(g.cle) : 0, nGroupe ? nGroupe.total(g.cle) : 0) : g.titre);
  // ── LE TABLEAU TIENT DANS SA LARGEUR (21 nov.) ────────────────────────────────────────────────────────────────────────
  // 1) Une colonne `replieVide` vide sur TOUTES les lignes (`vide(l)`, sinon sa valeur de tri absente) ne se montre pas : un
  //    « — » répété 82 fois ne dit rien (elle reste dans « Colonnes », où son choix la rend).
  // 2) Il manque de la place (le cadre défile, ou la colonne Article passe sous 260 px) : les colonnes `priorite` se replient,
  //    la plus petite priorité d'abord, jusqu'à ce que tout tienne — mesuré après le rendu, avant l'affichage ; recalculé quand
  //    la largeur change. Jamais de défilement horizontal. Une colonne forcée par lui ne se replie pas.
  const baseVide = videVisibles ? filtrees : liste;
  const videPartout = (c) => !!c.replieVide && baseVide.length > 0 && baseVide.every((l) => { if (c.vide) return !!c.vide(l); const v = c.tri ? c.tri(l) : l[c.cle]; return v == null || v === ''; });
  const autoVides = new Set(colonnes.filter((c) => !forcees.has(c.cle) && videPartout(c)).map((c) => c.cle));
  const candidats = colonnes.filter((c) => !cachees.has(c.cle) && !autoVides.has(c.cle) && !forcees.has(c.cle) && Number.isFinite(c.priorite)).sort((a, b) => a.priorite - b.priorite).map((c) => c.cle);
  const [serrees, setSerrees] = React.useState(0);
  const serreesSet = new Set(candidats.slice(0, serrees));
  const colsVues = colonnes.filter((c) => !cachees.has(c.cle) && !autoVides.has(c.cle) && !serreesSet.has(c.cle));
  const refCadre = React.useRef(null);
  const [largeur, setLargeur] = React.useState(0);
  React.useEffect(() => {
    const r = refRacine.current; if (!r || typeof ResizeObserver === 'undefined') return undefined;
    const o = new ResizeObserver((e) => { const w = Math.round(e[0].contentRect.width); setLargeur((x) => (x === w ? x : w)); });
    o.observe(r); return () => o.disconnect();
  }, []);
  const cleCols = colonnes.map((c) => c.cle).join(',') + '|' + [...cachees].join(',') + '|' + [...forcees].join(',') + '|' + [...autoVides].join(',');
  React.useLayoutEffect(() => { setSerrees(0); }, [largeur, cleCols, vue]);
  React.useLayoutEffect(() => {
    if (!ordinateur || vue !== 'liste') return;
    const c = refCadre.current; if (!c) return;
    const th = c.querySelector('[data-tt-th="article"]');
    const trop = c.scrollWidth > c.clientWidth + 1 || (th && th.getBoundingClientRect().width < 260);
    if (trop && serrees < candidats.length) setSerrees(serrees + 1);
  });

  // La sélection : seulement ce que l'action choisie accepte (une ligne grisée ne se coche pas).
  const A = action ? actions.find((x) => x.cle === action) || null : null;
  const cochable = (l) => !l.grise && !l.nonCochable && (!A || !A.pour || A.pour(l));
  const choisies = liste.filter((l) => sel.has(l.cle) && cochable(l));
  const jugement = A ? (A.juger ? A.juger(choisies) : { ok: choisies.length > 0, raison: '' }) : { ok: false, raison: '' };
  // (1er déc., lot achats-colis) Maj + clic : toute la plage depuis la dernière case touchée, dans l'ordre MONTRÉ, prend l'état de la case.
  const refDerniere = React.useRef('');
  const basculer = (l, e = null) => {
    if (!cochable(l)) return;
    const on = !sel.has(l.cle);
    if (e && e.shiftKey && refDerniere.current && refDerniere.current !== l.cle) {
      const i = affichees.findIndex((x) => x.cle === refDerniere.current), j = affichees.findIndex((x) => x.cle === l.cle);
      if (i >= 0 && j >= 0) {
        const plage = affichees.slice(Math.min(i, j), Math.max(i, j) + 1).filter(cochable).map((x) => x.cle);
        refDerniere.current = l.cle;
        if (pilote) { onCocher(plage, on); return; }
        setSel((s) => { const n = new Set(s); for (const k of plage) { if (on) n.add(k); else n.delete(k); } return n; });
        return;
      }
    }
    refDerniere.current = l.cle;
    if (pilote) { onCocher([l.cle], on); return; } setSel((s) => { const n = new Set(s); if (n.has(l.cle)) n.delete(l.cle); else n.add(l.cle); return n; }); };
  const toutChoisir = () => { if (pilote) { onCocher(cochables.filter((l) => !sel.has(l.cle)).map((l) => l.cle), true); return; } setSel(new Set(cochables.map((l) => l.cle))); };
  const cochables = affichees.filter(cochable);
  const toutCoche = cochables.length > 0 && cochables.every((l) => sel.has(l.cle));
  const toutBasculer = () => { if (pilote) { onCocher(cochables.filter((l) => sel.has(l.cle) === toutCoche).map((l) => l.cle), !toutCoche); return; } setSel(toutCoche ? new Set() : new Set(cochables.map((l) => l.cle))); };
  const quitter = () => { setSel(new Set()); setAction(null); };
  const lancer = () => { if (!A || !jugement.ok || !onAction) return; const c = choisies; quitter(); onAction(A.cle, c); };
  // (23 nov., revue UX #13) À l'ordinateur, la barre de sélection porte les actions COURANTES en boutons directs : un toucher lance
  // l'action sur ce qui est coché (la même règle `pour` / `juger`, le même `onAction`) ; les autres sous « ⋯ ». Plus de « Lancer ».
  const jugerPour = (X) => { const c = liste.filter((l) => sel.has(l.cle) && !l.grise && !l.nonCochable && (!X.pour || X.pour(l)));
    const j = X.juger ? X.juger(c) : { ok: c.length > 0, raison: '' }; return { c, ok: !!(j && j.ok) && c.length > 0, raison: (j && j.raison) || (c.length ? '' : (X.aucune || tr('tableau.actionAucune'))) }; };
  const lancerDirect = (X) => { const j = jugerPour(X); if (!j.ok || !onAction) return; quitter(); onAction(X.cle, j.c); };
  const choisirAction = (cle) => { setAction(cle); setMenu(''); const X = actions.find((x) => x.cle === cle); if (X && X.pour) setSel((s) => new Set([...s].filter((k) => { const l = liste.find((y) => y.cle === k); return l && !l.grise && X.pour(l); }))); };
  const ouvrir = (l) => { if (A && !ordinateur) { basculer(l); return; } if (onOuvrir) onOuvrir(l); };

  // ⌘K et « / » : la recherche DE CE TABLEAU, tant qu'il est montré (la coque garde la sienne ailleurs).
  React.useEffect(() => {
    const f = (e) => {
      const r = refRacine.current; if (!r || !r.getClientRects().length) return;
      const k = (e.key || '').toLowerCase();
      const cmd = (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && k === 'k';
      const barre = k === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !saisie(e.target);
      if (!cmd && !barre) return;
      const c = r.querySelector('[data-tt-recherche] input'); if (!c) return;
      e.preventDefault(); e.stopPropagation(); c.focus(); try { c.select(); } catch (_) {}
    };
    window.addEventListener('keydown', f, true);
    return () => window.removeEventListener('keydown', f, true);
  }, []);
  // ↑ ↓ entre les lignes, Entrée ouvre, Espace coche, Échap vide la sélection.
  const surLigne = (e, l) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const tous = [...e.currentTarget.parentElement.querySelectorAll('[data-tt-ligne]')];
      const i = tous.indexOf(e.currentTarget); const j = Math.max(0, Math.min(tous.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
      if (tous[j]) tous[j].focus();
    } else if (e.key === 'Enter') { e.preventDefault(); ouvrir(l); }
    else if (e.key === ' ') { e.preventDefault(); basculer(l); }
    else if (e.key === 'Escape' && sel.size) { e.preventDefault(); quitter(); }
  };
  const fermerMenu = React.useCallback(() => setMenu(''), []);
  const basculerStatut = (cle) => setStatutsSel((s) => { const n = new Set(s); if (n.has(cle)) n.delete(cle); else n.add(cle); return n; });
  // Montrée ⇒ cachée ; repliée (vide partout, ou faute de place) ou cachée ⇒ montrée sur SON choix (`forcees`).
  const basculerColonne = (cle) => {
    const montree = colsVues.some((c) => c.cle === cle);
    setCachees((s) => { const n = new Set(s); if (montree) n.add(cle); else n.delete(cle); return n; });
    setForcees((s) => { const n = new Set(s); if (montree) n.delete(cle); else if (autoVides.has(cle) || serreesSet.has(cle)) n.add(cle); return n; });
  };
  const trier = (c) => setTri((t) => (t && t.cle === c.cle ? { cle: c.cle, sens: t.sens === 'desc' ? 'asc' : 'desc' } : { cle: c.cle, sens: c.num ? 'desc' : 'asc' }));
  const ic = (nom, t = 18) => (Icon ? <Icon name={nom} size={t}/> : null);
  const nStatuts = statutsSel.size;
  // (1er janv. 2027) `o.unite` : ce que l'onglet COMPTE quand ce n'est pas la rangée (Annonces : un article en ligne sur deux comptes a deux rangées).
  const nDe = (o) => (o.unite ? new Set(cherchees.filter((l) => !o.statuts.length || o.statuts.includes(l.statut)).map(o.unite)).size : o.statuts.length ? o.statuts.reduce((x, k) => x + (comptes[k] || 0), 0) : cherchees.length);
  // (1er janv., banc attente-fixe — Annonces à 1512) LES ONGLETS PENDANT LA LECTURE : « Vendues » n'arrivait qu'avec son nombre et poussait « Toutes » de
  // 104 px sous la souris. Tant que rien n'est lu, les onglets vus la dernière fois sur cet appareil (jamais vus : les courants) tiennent leur place, sans nombre.
  const cleOnglets = 'vrm_tt_onglets:' + id;
  const lusOnglets = Array.isArray(lignes) && !!ongletsStatut;
  const ongletsAttendus = React.useMemo(() => { if (lusOnglets) return new Set(); let v = null; try { v = JSON.parse(localStorage.getItem(cleOnglets) || 'null'); } catch (_) {} return new Set(Array.isArray(v) ? v : ['enligne', 'vendues', 'retirees', 'toutes'])   /* (1er janv. 2027) + « Retirées » : lue après coup, elle poussait « Toutes » de 110 px la première fois */; }, [lusOnglets, cleOnglets]);
  // Un onglet montré le reste tant que l'écran est ouvert : quitter « Vendues » (0) ne fait plus glisser « Toutes » qu'on vient de toucher.
  // (1er janv. 2027) … et jusqu'à la fin de la session du navigateur : rouvrir l'écran ne fait pas disparaître un onglet qu'on vient de voir.
  const ongletsMontres = React.useRef(null);
  if (ongletsMontres.current === null) { let v = null; try { v = JSON.parse(sessionStorage.getItem(cleOnglets) || 'null'); } catch (_) {} ongletsMontres.current = new Set(Array.isArray(v) ? v : []); }
  if (ongletsStatut) ongletsStatut.forEach((o) => { if (ongletsAttendus.has(o.cle) || nDe(o) > 0 || memeStatuts(statutsSel, o.statuts)) ongletsMontres.current.add(o.cle); });
  // La case de chaque nombre : autant de chiffres que le plus long déjà vu (ici, puis la dernière fois), deux au moins — un nombre qui arrive ou qui change
  // (les lectures se complètent) ne déplace plus l'onglet d'à côté.
  const [chiffresAvant] = React.useState(() => { try { const v = JSON.parse(localStorage.getItem(cleOnglets + ':n') || 'null'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } });
  const chiffresVus = React.useRef({});
  const chiffresDe = (cle, n) => { const k = Math.min(6, Math.max(!lusOnglets && !chiffresAvant[cle] ? 3 : 2, Number(chiffresAvant[cle]) || 0, chiffresVus.current[cle] || 0, lusOnglets ? String(n).length : 0)); chiffresVus.current[cle] = k; return k; };
  const chiffresPoses = lusOnglets && lignes.length ? ongletsStatut.map((o) => o.cle + ':' + String(o.statuts.length ? lignes.filter((l) => o.statuts.includes(l.statut)).length : lignes.length).length).join(',') : '';
  React.useEffect(() => { if (chiffresPoses) { try { localStorage.setItem(cleOnglets + ':n', JSON.stringify(Object.fromEntries(chiffresPoses.split(',').map((x) => [x.split(':')[0], Math.max(Number(x.split(':')[1]), chiffresVus.current[x.split(':')[0]] || 0)])))); } catch (_) {} } }, [chiffresPoses, cleOnglets]);
  const montresTxt = lusOnglets && lignes.length ? [...ongletsMontres.current].join(',') : '';
  React.useEffect(() => { if (montresTxt) { try { sessionStorage.setItem(cleOnglets, JSON.stringify(montresTxt.split(','))); } catch (_) {} } }, [montresTxt, cleOnglets]);
  const clesOnglets = lusOnglets && lignes.length && !ongletsStatut.some((o) => o.su === 'lecture') /* les ventes se lisent encore : « Vendues » sortait de la liste gardée, puis revenait en poussant « Toutes » */ ? ongletsStatut.filter((o) => !o.statuts.length || lignes.some((l) => o.statuts.includes(l.statut))).map((o) => o.cle).join(',') : '';
  React.useEffect(() => { if (clesOnglets) { try { localStorage.setItem(cleOnglets, JSON.stringify(clesOnglets.split(','))); } catch (_) {} } }, [clesOnglets, cleOnglets]);
  const aucunSite = useAucunCompte() === true;
  const statutDe = (l) => statuts.find((s) => s.cle === l.statut) || null;
  // (28 déc., vitesse-listes) Les colonnes d'une ligne, triées UNE fois par rendu (avant : refiltrées sur chacune des 100 lignes).
  const colsLigneAvant = colsVues.filter((c) => c.cle !== 'statut' && !c.apresStatut);
  const colsLigneApres = colsVues.filter((c) => c.apresStatut);
  const statutLigne = colonnes.some((c) => c.cle === 'statut') && !cachees.has('statut');
  // (18 déc., rangees-articles) SOUS LE TITRE, comme Kops : le prix (à l'encre) puis le compte (silhouette + pseudo), puis le reste de
  // la ligne (`sous`, en gris). Le compte ne s'écrit que si les lignes reçues en portent PLUSIEURS : un seul compte sur chaque ligne
  // serait la même phrase répétée (CLAUDE.md §7). `prixArticle` / `compteArticle` : facultatifs (sans eux, la ligne d'avant).
  const comptesVus = React.useMemo(() => { const k = new Set(); for (const l of liste) if (l && l.compteArticle) k.add(String(l.compteArticle)); return k.size; }, [liste]);
  const metaArticle = (l) => {
    const prix = l.prixArticle || '';
    // (31 déc.) l'intertitre dit déjà le compte (rangé par compte) : pas une seconde fois sur la ligne ; rangé autrement, chaque ligne le dit.
    const qui = comptesVus > 1 && !(groupe && groupeActif === groupe && !l.compteToujours) && !(rangement && rangement.cle === 'compte') ? (l.compteArticle || '') : '';
    if (!prix && !qui && !l.marqueArticle) return l.sous ? <span className="n-tt-article-sous" title={typeof l.sous === 'string' ? l.sous : undefined}>{l.sous}</span> : null;
    return <span className="n-tt-article-sous n-tt-article-meta" data-tt-meta="">
      {prix ? <span className="n-tt-article-prix" data-tt-prix-article="">{prix}</span> : null}
      {qui ? <span className="n-tt-article-qui" data-tt-compte-article={qui} title={qui}><IconeCompte/><span className="n-tt-article-qui-nom">{qui}</span></span> : null}
      {l.marqueArticle || null}
      {l.sous ? <span className="n-tt-article-reste" title={typeof l.sous === 'string' ? l.sous : undefined}>{l.sous}</span> : null}
    </span>;
  };


  // ── la barre de titre (sous le titre que porte la coque) ───────────────────────────────────────────────────────────
  // (7 déc., tableaux-de-bord) « Mis à jour il y a N min » ⟳ : à l'ordinateur sans pastille de compte (l'écran pose sa barre Plateformes ·
  // Comptes), la fraîcheur vit au bout de la ligne « N articles » — plus de ligne entière pour elle seule (Vintex : titre, outils, nombre).
  const majDansNombre = !!(ordinateur && compte === null);
  // (21 déc., niveau Revolut — moment « lecture de Vinted », validé par Julien) La relecture se VOIT : pendant, une ligne de
  // progression à tête lumineuse sous la barre ; à la fin, le ⟳ devient une coche et « À jour » le dit 1,6 s. Rien d'inventé :
  // la coche ne vient QUE d'une lecture qui finit (rafraichit vrai → faux) ET qui a rendu une date (`majLe` lue).
  const [aJour, setAJour] = React.useState(false);
  const etaitEnLecture = React.useRef(false);
  React.useEffect(() => {
    if (rafraichit) { etaitEnLecture.current = true; setAJour(false); return undefined; }
    if (!etaitEnLecture.current) return undefined;
    etaitEnLecture.current = false;
    if (typeof majLe !== 'number') return undefined;
    setAJour(true);
    const t = setTimeout(() => setAJour(false), 1600);
    return () => clearTimeout(t);
  }, [rafraichit, majLe]);
  const majBloc = (
    <>
      {/* (14 déc., simplifier 2) Rien lu (`lignes === null`) : l'état vide le DIT déjà (« Favoris pas lus. ») — la fraîcheur se tait, une
          seule phrase ; « Colonnes » se tait aussi (aucun tableau à régler). Le ⟳ reste. */}
      {/* (17 déc., etats-erreur — audit F4) Base injoignable : rien n'est en lecture, « — » (le bloc de la coque dit pourquoi). */}
      {lignes === null ? null : <span className="n-tt-maj" data-copie-vide="" data-tt-maj={majLe === undefined ? (baseKOTT ? 'base' : 'lecture') : majLe == null ? 'passu' : 'lu'}>{majLe === undefined && baseKOTT ? '—' : <DepuisMaj majLe={majLe} phrase={ordinateur && majDansNombre}/>}</span>}
      {onRafraichir ? <button type="button" data-n-famille="rond" className="n-tt-bouton n-tt-bouton-icone" data-tt-rafraichir="" aria-label={tr('tableau.rafraichir')} title={tr('tableau.rafraichir')}
        disabled={rafraichit} aria-busy={rafraichit ? 'true' : undefined} data-tt-ajour={aJour ? '' : undefined} onClick={() => onRafraichir()}>{aJour ? <svg className="n-tt-coche" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M5 12.5l4.2 4.2L19 7"/></svg> : ic('sync', 18)}</button> : null}
      {aJour ? <span className="n-tt-ajour" role="status">{tr('tableau.aJour')}</span> : null}
    </>
  );
  const tete = majDansNombre ? null : (
    <div className="n-tt-tete" data-tt-tete="">
      {/* (5 déc., Julien ne voyait pas ce « Tous les comptes » comme un filtre : c'était une étiquette) `compte === null` : l'écran
          pose la barre Plateformes · Comptes (src/natif/FiltrePlateformes.jsx), qui se touche — l'étiquette se tait. */}
      {compte === null ? null : onCompte
        ? <button type="button" className="n-tt-compte n-tt-compte-b" data-tt-compte={compte || ''} data-tt-compte-ouvrir="" aria-haspopup="dialog" aria-label={tr('fsc.comptes') + ' : ' + (compte || tr('tableau.tousComptes'))} onClick={onCompte}>
            <span className="n-tt-compte-point" aria-hidden="true"/>{compte || tr('tableau.tousComptes')}
            <svg className="n-fsc-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>
          </button>
        : <span className="n-tt-compte" data-tt-compte={compte || ''}><span className="n-tt-compte-point" aria-hidden="true"/>{compte || tr('tableau.tousComptes')}</span>}
      <span className="n-tt-espace"/>
      {majBloc}
    </div>
  );

  // ── le contenu des menus (le même à l'ordinateur et dans la feuille du téléphone) ─────────────────────────────────
  // (20 déc., Julien : « il y a beaucoup de choses […] mieux le trier ») `grouperActions(actions)` ⇒ [{ cle, titre, items, plus }] :
  // le menu se range en groupes titrés (Créer · Plusieurs annonces · Prix · Plus) ; dans un groupe, ce qui peut servir d'abord, ce qui
  // ne s'y prête pas après (grisé) ; `actionsPlus` (le prix mini) reste EN TÊTE, sur toute la largeur du panneau. Sans lui : la liste d'avant.
  const nPourAction = (x) => (x.pour ? liste.filter((l) => !l.grise && x.pour(l)).length : null);
  const disponiblesDabord = (l) => (surCoches ? l : [...l.filter((x) => nPourAction(x) !== 0), ...l.filter((x) => nPourAction(x) === 0)]);
  const raisonAucune = (x) => x.aucune || tr('tableau.actionAucune');
  // (20 déc., §7 : la même phrase sur chaque ligne est UNE phrase) Dans un groupe, les actions qui ne s'y prêtent pas pour la MÊME raison
  // sont grisées sans elle, et la raison est dite UNE fois en pied du groupe (`data-tt-groupe-raison`) ; des raisons différentes restent sur leur ligne.
  const raisonCommune = (l) => { if (surCoches) return ''; const r = [...new Set(l.filter((x) => nPourAction(x) === 0).map(raisonAucune))]; return r.length === 1 && l.filter((x) => nPourAction(x) === 0).length > 1 ? r[0] : ''; };
  const choixAction = (x, taire = '') => { const n = nPourAction(x);
    if (surCoches) { const j = jugerPour(x); const nC = j.c.length;
      return <ChoixMenu key={x.cle} choisi={false} libelle={nC ? x.libelle + ' · ' + nC : x.libelle} indisponible={!j.ok} raison={j.ok ? '' : j.raison}
        onClick={() => { setMenu(''); if (j.ok && onAction) onAction(x.cle, j.c); }} attrs={{ 'data-tt-action': x.cle, 'data-tt-action-n': String(nC), 'data-tt-action-permis': j.ok ? 'oui' : 'non' }}/>; }
    return <ChoixMenu key={x.cle} choisi={action === x.cle} libelle={x.libelle} indisponible={n === 0} raison={n === 0 && raisonAucune(x) !== taire ? raisonAucune(x) : ''}
      onClick={() => choisirAction(x.cle)} attrs={{ 'data-tt-action': x.cle }}/>; };
  const grouper = typeof grouperActions === 'function' ? (grouperActions(actions) || []).filter((g) => g && ((g.items && g.items.length) || (typeof g.avant === 'function' && !surCoches))) : null;
  const corpsActions = (
    <div className="n-tt-pop-liste" role="menu" aria-label={tr('tableau.choisirAction')} data-tt-groupes={grouper ? String(grouper.length) : undefined}>
      {actionsPlus && !surCoches ? actionsPlus({ fermer: () => setMenu(''), Choix: ChoixMenu }) : null}
      {grouper ? grouper.map((g) => <div key={g.cle} className="n-tt-pop-groupe" role="group" aria-label={g.titre} data-tt-action-groupe={g.cle}>
          <p className="n-tt-pop-titre" aria-hidden="true">{g.titre}</p>
          {typeof g.avant === 'function' && !surCoches ? g.avant({ fermer: () => setMenu(''), Choix: ChoixMenu }) : null}
          {(() => { const taire = raisonCommune(g.items); return <>
            {disponiblesDabord(g.items).map((x) => choixAction(x, taire))}
            {taire ? <p className="n-tt-pop-raison" data-tt-groupe-raison="">{taire}</p> : null}
          </>; })()}
        </div>) : actions.map((x) => choixAction(x))}
      {action ? <ChoixMenu choisi={false} libelle={tr('tableau.actionAnnuler')} onClick={() => { setAction(null); setMenu(''); }} attrs={{ 'data-tt-action-annuler': '' }}/> : null}
    </div>
  );
  const corpsStatut = (
    <div className="n-tt-pop-liste" data-tt-statuts="">
      {/* (21 déc., niveau Revolut) Dans le menu « Filtres » unique, un statut à 0 qui n'est pas coché n'est pas un choix : il se tait. */}
      {statuts.filter((s) => !(filtresUnis && ordinateur) || (comptes[s.cle] || 0) > 0 || statutsSel.has(s.cle)).map((s) => <CaseMenu key={s.cle} coche={statutsSel.has(s.cle)} onChange={() => basculerStatut(s.cle)} libelle={s.libelle} n={comptes[s.cle] || 0} attrs={{ 'data-tt-statut': s.cle }}/>)}
      {nStatuts ? <button type="button" className="n-tt-lien" data-tt-statuts-tous="" onClick={() => setStatutsSel(new Set())}>{tr('tableau.statutTous')}</button> : null}
    </div>
  );
  const corpsColonnes = (
    <div className="n-tt-pop-liste" data-tt-colonnes="">
      <CaseMenu coche indisponible raison={tr('tableau.colArticleToujours')} libelle={tr('tableau.colArticle')} attrs={{ 'data-tt-colonne': 'article' }}/>
      {colonnes.map((c) => <CaseMenu key={c.cle} coche={colsVues.some((x) => x.cle === c.cle)} onChange={() => basculerColonne(c.cle)}
        libelle={c.libelle + (autoVides.has(c.cle) ? ' · ' + tr('tableau.colVide') : serreesSet.has(c.cle) ? ' · ' + tr('tableau.colSerree') : '')} attrs={{ 'data-tt-colonne': c.cle, 'data-tt-colonne-repli': autoVides.has(c.cle) ? 'vide' : serreesSet.has(c.cle) ? 'place' : undefined }}/>)}
    </div>
  );
  // (4 déc., lot selecteur-comptes) Le filtre « Compte » : LA liste du choix de compte (src/natif/ChoixCompte.jsx) — groupée
  // par site, un compte une fois sous son pseudo, triée, recherche dès 8 ; les MÊMES `data-tt-filtre-choix`.
  const corpsFiltre = (f) => (f.cle === 'compte' ? <div className="n-tt-pop-liste n-tt-pop-comptes" aria-label={f.libelle}>
    <ListeChoixCompte comptes={optionsEnComptes(f.options)} valeur={f.valeur === (f.options[0] || {}).cle ? '' : f.valeur} libelleTous={(f.options[0] || {}).libelle}
      onChoisir={(v) => { f.onChange(v === '' ? (f.options[0] || {}).cle : v); setMenu(''); }}
      attrsChoix={(c) => ({ 'data-tt-filtre-choix': f.cle + ':' + c.valeur })} attrsTous={{ 'data-tt-filtre-choix': f.cle + ':' + (f.options[0] || {}).cle }}/>
  </div> :
    <div className="n-tt-pop-liste" role="menu" aria-label={f.libelle}>
      {f.options.map((o) => <ChoixMenu key={o.cle} choisi={f.valeur === o.cle} libelle={o.libelle} icone={o.icone || null} n={o.n != null ? o.n : null} onClick={() => { f.onChange(o.cle); setMenu(''); }} attrs={{ 'data-tt-filtre-choix': f.cle + ':' + o.cle }}/>)}
    </div>);
  // (21 déc., niveau Revolut) LE menu « Filtres » de l'ordinateur (`filtresUnis`) : une section par filtre, rien d'autre de neuf.
  const unis = !!(filtresUnis && ordinateur);
  const avecStatut = statuts.length && menuStatut && !statutsPilules;
  // (21 déc., niveau Revolut — coordinateur) les statuts cochés PAR DÉFAUT ne comptent pas : « Filtres » sans nombre tant que rien
  // n'a changé ; sinon, le nombre de statuts cochés (le choix du vendeur).
  const statutsAuDefaut = avecStatut && statutsDefaut && statutsSel.size === statutsDefaut.length && statutsDefaut.every((k) => statutsSel.has(k));
  const surUnOnglet = ordinateur && !!ongletsStatut && ongletsStatut.some((o) => memeStatuts(statutsSel, o.statuts));   // (31 déc.) l’onglet dit déjà le statut : ce n’est pas un filtre de plus
  const nUnis = unis ? (avecStatut && !statutsAuDefaut && !surUnOnglet ? nStatuts : 0) + filtres.filter((f) => f.options[0] && f.valeur !== f.options[0].cle).length + (Number(filtresUnis.n) || 0) : 0;
  const corpsUnis = unis ? (
    // (21 déc., accessibilité — banc accessibilite-contrat I) Le menu « Filtres » réunit des cases (statuts) et des menus (un par filtre) :
    // ↓ ↑ Début Fin parcourent TOUT le menu, d'une section à l'autre (sinon le clavier restait sur la première case).
    <div className="n-tt-unis" data-tt-unis="" onKeyDown={flechesUnis}>
      {avecStatut ? <section className="n-tt-unis-section" data-tt-unis-section="statut"><p className="n-tt-unis-titre">{tr('tableau.statut')}</p>{corpsStatut}</section> : null}
      {filtres.map((f) => <section key={f.cle} className="n-tt-unis-section" data-tt-unis-section={f.cle} data-tt-filtre={f.cle} data-tt-filtre-valeur={f.valeur}><p className="n-tt-unis-titre">{f.libelle}</p>{corpsFiltre(f)}</section>)}
      {filtresUnis.onPlus ? <button type="button" data-n-famille="lien" className="n-tt-unis-plus" data-tt-unis-plus="" onClick={() => { setMenu(''); filtresUnis.onPlus(); }}>
        <span>{filtresUnis.libellePlus || tr('tableau.filtresPlus')}</span>{filtresUnis.n ? <b className="n-tt-unis-n">{filtresUnis.n}</b> : null}<span className="n-tt-unis-chevron" aria-hidden="true">›</span></button> : null}
    </div>) : null;
  const colsTri = colonnes.filter((c) => c.trierMenu);
  const corpsTri = (
    <div className="n-tt-pop-liste" role="menu" aria-label={tr('tableau.trier')} data-tt-tris="">
      {ordinateur && rangements ? <><p className="n-tt-pop-titre">{tr('px.ranger')}</p>
        <ChoixMenu choisi={!rangement} libelle={tr('px.ranger.aucun')} onClick={() => { setRangePar(''); setMenu(''); }} attrs={{ 'data-tt-ranger': '' }}/>
        {rangements.map((x) => <ChoixMenu key={'r' + x.cle} choisi={!!rangement && rangement.cle === x.cle} libelle={x.libelle} onClick={() => { setRangePar(x.cle); setMenu(''); }} attrs={{ 'data-tt-ranger': x.cle }}/>)}
        <p className="n-tt-pop-titre">{tr('tableau.trier')}</p></> : null}
      <ChoixMenu choisi={!tri} libelle={tr('tableau.ordreEcran')} onClick={() => { setTri(null); setMenu(''); }} attrs={{ 'data-tt-tri-choix': 'ecran' }}/>
      {colsTri.map((c) => ['desc', 'asc'].map((sens) => <ChoixMenu key={c.cle + sens} choisi={!!(tri && tri.cle === c.cle && tri.sens === sens)} libelle={c.libelle + ' ' + (sens === 'asc' ? '↑' : '↓')}
        onClick={() => { setTri({ cle: c.cle, sens }); setMenu(''); }} attrs={{ 'data-tt-tri-choix': c.cle + ':' + sens }}/>))}
    </div>
  );
  const libFiltre = (f) => { const o = f.options.find((x) => x.cle === f.valeur); return o && f.options[0] && o.cle !== f.options[0].cle ? o.libelle : f.libelle; };

  // Un bouton de la barre d'outils + son menu (à l'ordinateur) ; au téléphone, le menu est une feuille (plus bas).
  const outil = (cle, libelle, corps, { icone = null, droite = false, large = false, haut: versHaut = false, actif = false, attrs: a = null, chevron = true } = {}) => (
    <span className="n-tt-ancre" data-tt-ancre="">
      <button type="button" data-n-famille="second" className="n-tt-bouton" data-tt-ouvre={cle} data-tt-actif={actif ? '1' : undefined} aria-haspopup="true" aria-expanded={menu === cle ? 'true' : 'false'}
        onClick={() => setMenu((m) => (m === cle ? '' : cle))} {...(a || {})}>
        {icone}<span className="n-tt-bouton-libelle">{libelle}</span>{chevron ? <span className="n-tt-chevron" aria-hidden="true"/> : null}
      </button>
      {ordinateur ? <Deroulant ouvert={menu === cle} onFermer={fermerMenu} libelle={libelle} droite={droite} large={large} haut={versHaut}>{corps}</Deroulant> : null}
    </span>
  );

  const recherche = <ChampRecherche valeur={q} onChange={setQ} placeholder={placeholder || tr('tableau.chercher')} libelle={placeholder || tr('tableau.chercher')} attrs={{ 'data-tt-champ': '' }}/>;
  const outils = (
    <div className="n-tt-outils" data-tt-outils="" data-tt-lecture={rafraichit ? '' : undefined}>
      {/* (7 déc., tableaux-de-bord) « Choisir une action ▾ » en tête de la barre d'outils, à l'ordinateur aussi (comme Vintex) : la barre de
          sélection garde ses boutons directs. */}
      {actions.length ? outil('action', A && !surCoches ? A.libelle : tr('tableau.choisirAction'), corpsActions, { large: !!grouper && ordinateur, actif: !!A && !surCoches, attrs: { 'data-tt-action-choisie': A && !surCoches ? A.cle : '' } }) : null}
      <div className="n-tt-recherche" data-tt-recherche="" ref={refChamp}>{recherche}</div>
      {unis ? outil('filtres', nUnis ? tr('tableau.filtresN', { n: nUnis }) : tr('tableau.filtres'), corpsUnis, { icone: ic('filter', 16), actif: nUnis > 0, large: true, attrs: { 'data-tt-filtres-unis': String(nUnis), 'data-tt-filtres-valeurs': filtres.map((f) => f.cle + ':' + f.valeur).join(','), ...(filtresUnis.attrs || {}) } }) : null}
      {!unis && statuts.length && menuStatut && !(ordinateur && statutsPilules) ? outil('statut', nStatuts ? tr('tableau.statutN', { n: nStatuts }) : tr('tableau.statut'), corpsStatut, { icone: ic('filter', 16), actif: nStatuts > 0 }) : null}
      {!unis && filtres.map((f) => outil('filtre:' + f.cle, libFiltre(f), corpsFiltre(f), { icone: (f.options.find((x) => x.cle === f.valeur) || {}).icone || null, actif: f.options[0] && f.valeur !== f.options[0].cle, attrs: { 'data-tt-filtre': f.cle, 'data-tt-filtre-valeur': f.valeur } }))}
      {menuTri && colsTri.length ? outil('tri', rangement ? tr('px.rangePar', { quoi: rangement.libelle }) : colTri ? tr('tableau.trierPar', { col: colTri.libelle }) : tr('tableau.trier'), corpsTri, { icone: ic('trier', 16), actif: !!colTri || !!rangement, attrs: { 'data-tt-trier-menu': colTri ? colTri.cle + ':' + tri.sens : '' } }) : null}
      {(menusPlus || []).filter(Boolean).map((m) => <React.Fragment key={m.cle}>{outil('plus:' + m.cle, m.libelle, m.corps, { icone: m.icone || null, actif: !!m.actif, large: true, droite: !!m.droite, attrs: { 'data-tt-menu-plus': m.cle, ...(m.attrs || {}) } })}</React.Fragment>)}
      {outilsPlus ? <><span className="n-tt-espace"/>{outilsPlus}</> : null}
    </div>
  );
  const ongletVu = ordinateur && tetiere && ongletsStatut ? ongletsStatut.find((o) => memeStatuts(statutsSel, o.statuts)) : null;
  const dejaDit = !!ongletVu && nDe(ongletVu) === affichees.length;
  const nombre = (
    <div className="n-tt-nombre" data-tt-nombre={Array.isArray(lignes) ? String(affichees.length) : undefined}>
      {/* (24 nov., lot visuel-annonces) pendant la lecture de la grille : la ligne est là (rien ne saute), le nombre pas encore su */}
      {/* (8 déc., onglets-v3 V1) Le nombre qui CHANGE (« 0 annonce » → « 36 annonces ») est un NOUVEAU texte, posé à sa place (clé = le
          texte) : le même nœud réécrit comptait comme un déplacement (l'encre des chiffres n'a pas la même boîte), rien d'autre ne bouge. */}
      {/* (31 déc., v19-onglets) le grand chiffre et l’onglet disent déjà ce nombre : il ne s’écrit pas une troisième fois (il revient dès qu’on filtre). */}
      {Array.isArray(lignes) && dejaDit ? null : Array.isArray(lignes) ? <span key={'n' + affichees.length + '/' + liste.length} className="n-tt-nombre-texte" data-tt-nombre-total={uniteSur ? String(liste.length) : undefined}>{uniteSur && affichees.length !== liste.length ? uniteSur(affichees.length, liste.length) : unite(affichees.length)}</span> : lignes === null ? null : baseKOTT ? null : <span className="n-os n-tt-nombre-os" aria-hidden="true"/>}
      <span className="n-tt-espace"/>
      {majDansNombre ? <span className="n-tt-maj-bloc" data-tt-maj-bloc="">{majBloc}</span> : null}
      {ordinateur && grille ? <span className="n-tt-vues" role="group" aria-label={tr('tableau.vue')}>
        <button type="button" data-n-famille="rond" className="n-tt-bouton n-tt-bouton-icone" aria-pressed={vue === 'liste'} aria-label={tr('tableau.vueListe')} title={tr('tableau.vueListe')} data-tt-vue="liste" onClick={() => choisirVue('liste')}>{ic('menu', 18)}</button>
        <button type="button" data-n-famille="rond" className="n-tt-bouton n-tt-bouton-icone" aria-pressed={vue === 'grille'} aria-label={tr('tableau.vueGrille')} title={tr('tableau.vueGrille')} data-tt-vue="grille" onClick={() => choisirVue('grille')}>{ic('grid', 18)}</button>
      </span> : null}
      {ordinateur && vue === 'liste' && colonnes.length && lignes !== null ? outil('colonnes', tr('tableau.colonnes'), corpsColonnes, { icone: ic('gabarit', 16), droite: true }) : null}
    </div>
  );

  // ── le tableau (ordinateur) ───────────────────────────────────────────────────────────────────────────────────────
  // (24 nov., main-vert) `titreCourt: true` = une colonne SANS titre visible (les logos parlent d'eux-mêmes) : avant, `true`
  // se rendait vide et le bouton de tri n'avait AUCUN nom (axe button-name, colonne Site). Son nom est alors `libelle`.
  const titreVu = (c) => (c.titreCourt === true ? '' : (c.titreCourt || c.libelle));
  const enTete = (c) => {
    const actif = tri && tri.cle === c.cle;
    return (
      <th key={c.cle} scope="col" className="n-tt-th" data-tt-th={c.cle} data-tt-num={c.num ? '1' : undefined} aria-sort={actif ? (tri.sens === 'asc' ? 'ascending' : 'descending') : undefined}>
        {c.tri !== false ? <button type="button" data-n-famille="lien" className="n-tt-tri" data-tt-trier={c.cle} onClick={() => trier(c)} aria-label={titreVu(c) ? undefined : c.libelle} title={titreVu(c) ? undefined : c.libelle}>
          <span>{titreVu(c)}</span><span className="n-tt-tri-signe" data-tt-sens={actif ? tri.sens : ''} aria-hidden="true">{actif ? (tri.sens === 'asc' ? '↑' : '↓') : '↕'}</span>
        </button> : <span className="n-tt-th-texte">{titreVu(c) || <span className="vrm-sr">{c.libelle}</span>}</span>}   {/* (2 déc., main-vert) aria-label interdit sur un <span> sans rôle (axe aria-prohibited-attr) : le nom en texte masqué */}
      </th>
    );
  };
  const celluleVal = (c, l) => { const v = c.rendu ? c.rendu(l) : l[c.cle]; return v == null || v === '' ? <span className="n-tt-vide-cellule">—</span> : v; };
  // (12 déc., lot annonces-suite) `gestesLigne` : les clés des actions que le « ⋯ » d'UNE ligne porte aussi (Modifier, Baisser,
  // Republier…), sous le MÊME nom que « Choisir une action ». Le geste part par le MÊME chemin que la sélection d'une seule ligne
  // (`pour` puis `juger` sur [l], puis `onAction(cle, [l])`) : la même porte (peutAgir), les mêmes confirmations ; une raison de
  // refus reste dite sur l'entrée, éteinte. Avant : « ⋯ » → Ouvrir la fiche → « ⋯ » de la fiche → le geste (3 clics).
  const gestesDe = (l) => (Array.isArray(gestesLigne) && onAction && !l.grise ? gestesLigne.map((cle) => actions.find((x) => x.cle === cle)).filter((X) => X && (!X.pour || X.pour(l))).map((X) => {
    const j = X.juger ? X.juger([l]) : { ok: true, raison: '' }; const ok = !!(j && j.ok);
    return { cle: 'geste:' + X.cle, libelle: X.libelle, indisponible: !ok, raison: ok ? '' : ((j && j.raison) || X.aucune || tr('tableau.actionAucune')), onClick: () => { if (ok) onAction(X.cle, [l]); } };
  }) : []);
  const menuDe = (l) => [...(menuLigne ? menuLigne(l) || [] : []), ...gestesDe(l)];
  const tableau = (
    <div className="n-tt-cadre" data-tt-tableau="" ref={refCadre}>
      <table className="n-tt-table">
        <thead><tr>
          {cases ? <th scope="col" className="n-tt-th n-tt-th-case"><label className="n-tt-cible-case"><input type="checkbox" className="n-tt-coche" checked={toutCoche} aria-label={tr('tableau.toutCocher')} data-tt-tout="" onChange={toutBasculer} disabled={!cochables.length}/></label></th> : null}
          <th scope="col" className="n-tt-th n-tt-th-article" data-tt-th="article">{tr('tableau.colArticle')}</th>
          {colsVues.filter((c) => c.cle !== 'statut' && !c.apresStatut).map(enTete)}
          {colonnes.some((c) => c.cle === 'statut') && !cachees.has('statut') ? enTete(colonnes.find((c) => c.cle === 'statut')) : null}
          {colsVues.filter((c) => c.apresStatut).map(enTete)}
          {menuLigne ? <th scope="col" className="n-tt-th n-tt-th-menu"><span className="n-tt-sr">{tr('tableau.plusDActions')}</span></th> : null}
        </tr></thead>
        <tbody>
          {visibles.map((l, i) => {
            const g = groupeActif ? groupeActif(l) : null;
            const gAvant = g && i > 0 ? groupeActif(visibles[i - 1]) : null;
            const inter = g && (!gAvant || gAvant.cle !== g.cle) ? <tr key={'g:' + g.cle} className="n-tt-intertitre" data-tt-groupe={g.cle}>
              <th scope="colgroup" colSpan={(cases ? 2 : 1) + colsVues.length + (menuLigne ? 1 : 0)} className="n-tt-intertitre-th">{titreGroupe(g)}</th></tr> : null;
            const coche = sel.has(l.cle); const grise = !cochable(l) && (A || l.grise); const m = menuDe(l); const st = statutDe(l);
            return (<React.Fragment key={l.cle}>{inter}
              <tr className="n-tt-tr" tabIndex={0} data-tt-ligne={l.cle} data-tt-statut-ligne={l.statut || ''} data-tt-coche={coche && !pilote ? '1' : undefined} data-tt-grise={grise ? '1' : undefined}
                aria-selected={coche ? 'true' : 'false'} aria-current={ligneChoisie && ligneChoisie === l.cle ? 'true' : undefined} data-tt-choisie={ligneChoisie && ligneChoisie === l.cle ? '1' : undefined} onClick={() => ouvrir(l)} onKeyDown={(e) => surLigne(e, l)} {...(l.attrs || {})}>
                {/* (7 déc., tableaux-de-bord) `l.sansCase` : une ligne qu'aucun geste ne peut prendre n'a PAS de case (un favori déjà contacté). */}
                {cases ? <td className="n-tt-td n-tt-td-case" onClick={(e) => e.stopPropagation()}>{l.sansCase ? null : <label className="n-tt-cible-case"><input type="checkbox" className="n-tt-coche" checked={coche} disabled={!cochable(l)} aria-label={tr('tableau.cocher', { titre: l.titre || '' })} onChange={() => {}} onClick={(e) => basculer(l, e)}/></label>}</td> : null}
                <td className="n-tt-td n-tt-td-article" data-tt-col="article">
                  <span className="n-tt-article">
                    {l.icone ? <span className="n-tt-avatar" aria-hidden="true">{l.icone}</span> : l.vignetteNoeud ? l.vignetteNoeud : <Vignette src={l.photo || ''} alt="" taille={48} image={l.image || null}/>}
                    <span className="n-tt-article-texte">
                      <span className="n-tt-article-titre" title={l.titre || ''}>{l.avantTitre || null}{l.titreNoeud || l.titre || tr('tableau.sansTitre')}</span>
                      {metaArticle(l)}
                      {/* (29 déc., vente-lot) facultatif : ce qui se déplie SOUS l'article (les articles d'un lot, src/natif/ArticlesLot.jsx) */}
                      {l.dessous || null}
                    </span>
                  </span>
                </td>
                {colsLigneAvant.map((c) => <td key={c.cle} className="n-tt-td" data-tt-col={c.cle} data-tt-num={c.num ? '1' : undefined}>{celluleVal(c, l)}</td>)}
                {statutLigne ? <td className="n-tt-td" data-tt-col="statut"><Etiquette ton={st ? st.ton : 'neutre'} titre={l.statutTitre || ''}>{l.statutLibelle || (st ? st.libelle : '')}</Etiquette></td> : null}
                {colsLigneApres.map((c) => <td key={c.cle} className="n-tt-td" data-tt-col={c.cle} data-tt-num={c.num ? '1' : undefined}>{celluleVal(c, l)}</td>)}
                {menuLigne ? <td className="n-tt-td n-tt-td-menu" onClick={(e) => e.stopPropagation()}>
                  {m.length ? <span className="n-tt-ancre" data-tt-ancre="">
                    <button type="button" data-n-famille="rond" className="n-tt-bouton n-tt-bouton-icone n-tt-plus" aria-label={tr('tableau.actionsDe', { titre: l.titre || '' })} aria-haspopup="true" aria-expanded={menu === 'ligne:' + l.cle ? 'true' : 'false'}
                      data-tt-plus={l.cle} onClick={() => setMenu((x) => (x === 'ligne:' + l.cle ? '' : 'ligne:' + l.cle))}>{ic('more', 18)}</button>
                    <Deroulant ouvert={menu === 'ligne:' + l.cle} onFermer={fermerMenu} libelle={tr('tableau.actionsDe', { titre: l.titre || '' })} droite>
                      <div className="n-tt-pop-liste" role="menu">{m.map((x) => <ChoixMenu key={x.cle} choisi={false} libelle={x.libelle} indisponible={!!x.indisponible} raison={x.raison || ''} onClick={() => { setMenu(''); x.onClick(); }} attrs={{ 'data-tt-plus-choix': x.cle, 'data-tt-plus-permis': x.indisponible ? 'non' : undefined }}/>)}</div>
                    </Deroulant>
                  </span> : null}
                </td> : null}
              </tr></React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  // (21 nov., Annonces « Dressing ») `carteGrille(l, { coche, cochable, basculer, ouvrir, selection })` : l'écran dessine SA carte
  // dans la grille (mêmes lignes, même sélection, même ouverture) ; sans elle, la carte générique d'ici.
  // (24 nov., lot visuel-annonces) Une grille d'inventaire VIRTUALISÉE (src/natif/visuel/GrilleInventaire.jsx) quand l'écran donne la
  // hauteur de sa carte (`carteCorps`) : des centaines de cartes, seules celles près de l'écran sont montées, rien ne saute.
  // (31 déc.) Le compte sur chaque carte dès que plusieurs comptes sont mêlés ; le « ⋯ » de la ligne aussi en grille (mêmes gestes).
  const caseCarte = (l) => (ordinateur && tetiere ? <label className="px-carte-case" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}><input type="checkbox" className="n-tt-coche" checked={sel.has(l.cle)} disabled={!cochable(l)} aria-label={tr('tableau.cocher', { titre: l.titre || '' })} onChange={(e) => basculer(l, e.nativeEvent)}/></label> : null);
  const menuCarte = (l) => { const m = ordinateur && menuLigne ? menuDe(l) : []; return m.length ? <span className="n-tt-ancre px-carte-plus" data-tt-ancre="" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
    <button type="button" data-n-famille="rond" className="n-tt-bouton n-tt-bouton-icone n-tt-plus" aria-label={tr('tableau.actionsDe', { titre: l.titre || '' })} aria-haspopup="true" aria-expanded={menu === 'ligne:' + l.cle ? 'true' : 'false'} data-tt-plus={l.cle} onClick={() => setMenu((x) => (x === 'ligne:' + l.cle ? '' : 'ligne:' + l.cle))}>{ic('more', 18)}</button>
    <Deroulant ouvert={menu === 'ligne:' + l.cle} onFermer={fermerMenu} libelle={tr('tableau.actionsDe', { titre: l.titre || '' })} droite haut flottant>
      <div className="n-tt-pop-liste" role="menu">{m.map((x) => <ChoixMenu key={x.cle} choisi={false} libelle={x.libelle} indisponible={!!x.indisponible} raison={x.raison || ''} onClick={() => { setMenu(''); x.onClick(); }} attrs={{ 'data-tt-plus-choix': x.cle, 'data-tt-plus-permis': x.indisponible ? 'non' : undefined }}/>)}</div>
    </Deroulant></span> : null; };
  const compteCarte = (l) => (comptesVus > 1 ? l.compteArticle || '' : '');
  const paquetsGrille = grouperVu ? (() => { const ps = []; for (const l of affichees) { const g = grouperVu(l); const d = ps[ps.length - 1]; if (d && d.g.cle === g.cle) d.ls.push(l); else ps.push({ g, ls: [l] }); } return ps; })() : null;
  const grilleVue = paquetsGrille && carteGrille && carteCorps ? <>{paquetsGrille.map((p) => <section key={p.g.cle} className="px-paquet" data-tt-groupe={p.g.cle}><h2 className="px-paquet-t">{titreGroupe(p.g)} <span>{p.ls.length}</span></h2>
    <GrilleInventaire items={p.ls} cle={(l) => l.cle} corps={carteCorps} min={200} gap={16} className="n-tt-grille-ecran" attrs={{ 'data-tt-grille': '' }}
      rendu={(l, i, rv) => carteGrille(l, { coche: sel.has(l.cle), cochable: cochable(l), basculer, ouvrir, selection: !!A || sel.size > 0, revele: rv, plus: menuCarte(l), compte: compteCarte(l), case: caseCarte(l) })}/></section>)}</>
  : carteGrille ? (carteCorps ? (
    <GrilleInventaire items={affichees} cle={(l) => l.cle} corps={carteCorps} min={200} gap={16} className="n-tt-grille-ecran" attrs={{ 'data-tt-grille': '' }}
      rendu={(l, i, rv) => carteGrille(l, { coche: sel.has(l.cle), cochable: cochable(l), basculer, ouvrir, selection: !!A || sel.size > 0, revele: rv, plus: menuCarte(l), compte: compteCarte(l), case: caseCarte(l) })}/>
  ) : (
    <div className="n-tt-grille n-tt-grille-ecran" data-tt-grille="">
      {visibles.map((l) => <React.Fragment key={l.cle}>{carteGrille(l, { coche: sel.has(l.cle), cochable: cochable(l), basculer, ouvrir, selection: !!A || sel.size > 0 })}</React.Fragment>)}
    </div>
  )) : (
    <div className="n-tt-grille" data-tt-grille="">
      {visibles.map((l) => { const coche = sel.has(l.cle); const st = statutDe(l); const prix = l.prixGrille;
        return (
          <div key={l.cle} className="n-tt-carte" role="button" tabIndex={0} data-tt-ligne={l.cle} data-tt-coche={coche ? '1' : undefined} onClick={() => ouvrir(l)} onKeyDown={(e) => surLigne(e, l)}>
            <span className="n-tt-carte-photo">{l.photo ? (l.image || photoParApp(l.photo) || <img src={l.photo} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer"/>) : <Vignette src="" alt="" taille={56}/>}</span>
            <label className="n-tt-carte-case" onClick={(e) => e.stopPropagation()}><input type="checkbox" className="n-tt-coche" checked={coche} disabled={!cochable(l)} aria-label={tr('tableau.cocher', { titre: l.titre || '' })} onChange={() => basculer(l)}/></label>
            <span className="n-tt-carte-titre" title={l.titre || ''}>{l.titre || tr('tableau.sansTitre')}</span>
            <span className="n-tt-carte-pied">{prix ? <span className="n-tt-carte-prix">{prix}</span> : null}<Etiquette ton={st ? st.ton : 'neutre'}>{l.statutLibelle || (st ? st.libelle : '')}</Etiquette></span>
          </div>
        );
      })}
    </div>
  );
  // ── la liste du téléphone (rangées de 72, §4 NATIF) ──────────────────────────────────────────────────────────────
  const listeTel = carteTel ? (
    <div className="n-tt-cartes-tel" data-tt-liste="" data-tt-cartes="">
      {visibles.map((l, i) => { const g = groupe && !colTri ? groupe(l) : null; const gAvant = g && i > 0 ? groupe(visibles[i - 1]) : null;
        return <React.Fragment key={l.cle}>{g && (!gAvant || gAvant.cle !== g.cle) ? <div className="n-tt-intertitre-tel" data-tt-groupe={g.cle}>{titreGroupe(g)}</div> : null}
          {carteTel(l, { coche: sel.has(l.cle), selection: !!A, ouvrir, plusieursComptes: comptesVus > 1, vignette: l.icone ? l.icone : <Vignette src={l.photo || ''} alt="" taille={48} image={l.image || null}/> })}</React.Fragment>; })}
    </div>
  ) : (
    <Groupe attrs={{ 'data-tt-liste': '' }}>
      {visibles.map((l) => { const t = ligneTel ? ligneTel(l) : {}; const st = statutDe(l); const coche = sel.has(l.cle);
        return <Rangee key={l.cle} vignette={l.icone ? null : <Vignette src={l.photo || ''} alt="" image={l.image || null}/>} icone={l.icone || null} titre={l.titre || tr('tableau.sansTitre')} lignes={2}
          plaque={t.plaque || null} sousTitre={t.sousTitre != null ? t.sousTitre : (typeof l.sous === 'string' ? l.sous : '')} ton={t.ton || (st && st.ton === 'ambre' ? 'ambre' : 'neutre')}
          valeur={t.valeur != null ? t.valeur : null} valeurForte detailValeur={t.detailValeur != null ? t.detailValeur : (l.statutLibelle || (st ? st.libelle : ''))}
          fin={A ? (coche ? 'coche' : <span className="n-tt-rond" aria-hidden="true"/>) : (onOuvrir ? 'chevron' : null)} selectionnee={A ? coche : false}
          indisponible={!!(A && !cochable(l))} raison={A && !cochable(l) ? tr('tableau.pasPourCetteAction') : ''}
          onClick={onOuvrir || A ? () => ouvrir(l) : null} attrs={{ 'data-tt-ligne': l.cle, 'data-tt-statut-ligne': l.statut || '', 'data-tt-coche': coche ? '1' : undefined }}/>; })}
    </Groupe>
  );

  // ── la barre de sélection : « N sélectionnés · {Action} » (LE plein de l'écran tant qu'elle est là) ──────────────
  const nSel = choisies.length;
  // Les actions courantes : celles que l'écran marque `courante` (sinon les trois premières) ; les autres dans « ⋯ ».
  const marquees = actions.filter((x) => x.courante);
  // (1er déc.) `directesPossibles` : la PREMIÈRE action reste toujours un bouton (éteint avec sa raison s'il le faut) ; les autres boutons
  // directs ne montrent que ce qui est possible pour la sélection — ce qui ne l'est pas va sous « Plus », éteint, avec sa raison.
  const directes = directesPossibles && actions.length
    ? [actions[0], ...actions.slice(1).filter((X) => jugerPour(X).ok)].slice(0, directesMax)
    : (marquees.length ? marquees : actions.slice(0, directesMax)).slice(0, directesMax);
  const autres = actions.filter((x) => !directes.includes(x));
  const corpsAutres = (
    <div className="n-tt-pop-liste" role="menu" aria-label={tr('tableau.plusActions')}>
      {autres.map((X) => { const j = jugerPour(X);
        return <ChoixMenu key={X.cle} choisi={false} libelle={tr('tableau.lancer', { action: X.libelle, n: j.c.length })} indisponible={!j.ok} raison={j.ok ? '' : j.raison}
          onClick={() => { setMenu(''); lancerDirect(X); }} attrs={{ 'data-tt-action': X.cle, 'data-tt-action-directe': X.cle }}/>; })}
    </div>
  );
  const barreSel = !pilote && (nSel > 0 || A) ? (
    <div className="n-tt-barre-sel" data-tt-barre-sel={String(nSel)} role="region" aria-label={tr('tableau.selection', { n: nSel })}>
      <span className="n-tt-barre-texte" data-tt-n-sel={String(nSel)}>{tr('tableau.selection', { n: nSel })}</span>
      {!pilote && cochables.length > nSel && actions.length ? <button type="button" className="n-tt-lien" data-tt-tout-choisir={String(cochables.length)} onClick={toutChoisir}>{tr('tableau.toutChoisir', { n: cochables.length })}</button> : null}
      <button type="button" className="n-tt-lien" data-tt-deselect="" onClick={quitter}>{tr('tableau.deselect')}</button>
      <span className="n-tt-espace"/>
      {ordinateur && !A ? <>
        {directes.map((X, i) => { const j = jugerPour(X);
          return <Bouton key={X.cle} variante={i === 0 ? 'plein' : 'teinte'} icone={X.icone && Icon ? <Icon name={X.icone} size={18}/> : null} indisponible={!j.ok} raison={j.ok ? '' : j.raison} onClick={() => lancerDirect(X)} ajuste={i === 0 && !!X.icone}
            attrs={{ 'data-tt-action-directe': X.cle, 'data-tt-lancer-n': String(j.c.length), ...(i === 0 ? { 'data-v2-principal': 'tableau' } : {}) }}>{X.court ? X.libelle : tr('tableau.lancer', { action: X.libelle, n: j.c.length })}</Bouton>; })}
        {autres.length ? outil('action-bas', tr('tableau.plusActions'), corpsAutres, { haut: true, droite: true, attrs: { 'data-tt-action-bas': '' } }) : null}
      </> : ordinateur ? outil('action-bas', A.libelle, corpsActions, { haut: true, droite: true, actif: true, attrs: { 'data-tt-action-bas': A.cle } })
        : <Bouton variante="teinte" onClick={() => setMenu('action')} attrs={{ 'data-tt-action-bas': A ? A.cle : '' }}>{A ? A.libelle : tr('tableau.choisirAction')}</Bouton>}
      {ordinateur && !A ? null : <Bouton variante="plein" indisponible={!A || !jugement.ok} raison={!A ? tr('tableau.choisisAction') : !jugement.ok ? (jugement.raison || tr('tableau.cocheDAbord')) : ''} onClick={lancer}
        attrs={{ 'data-tt-lancer': A ? A.cle : '', 'data-tt-lancer-n': String(nSel), 'data-v2-principal': 'tableau' }}>{A ? tr('tableau.lancer', { action: A.libelle, n: nSel }) : tr('tableau.lancerSans', { n: nSel })}</Bouton>}
    </div>
  ) : null;

  // (24 nov., lot visuel-annonces) En grille d'inventaire, le squelette a la FORME des cartes (rien ne saute à l'arrivée).
  const corps = lignes === undefined ? (ordinateur && vue === 'grille' && carteGrille && carteCorps
      ? <GrilleInventaire items={undefined} attente={12} corps={carteCorps} min={200} gap={16} className="n-tt-grille-ecran" attrs={{ 'data-tt-grille': '' }}/>
      : baseKOTT ? <p className="n-tt-pas-su" data-tt-pas-su="base"><b aria-hidden="true">—</b>{' '}{tr('ee.liste.pasLue')}</p>   /* (17 déc., audit F2) rien n'arrivera */
      : ordinateur && tetiere ? <AttenteListe tete={false} photos={vue === 'grille'}/> : <Attente forme="rangees" n={6} vignette={ordinateur ? 0 : 56} titre/>)
    : lignes === null ? <Vide icone={ic('cloudOff', 40)} phrase={pasSu || tr('tableau.pasSu')} action={actionPasSu}/>
    // (16 déc., onboarding) AUCUNE ligne du tout : ce n'est pas la recherche ni le filtre (les statuts cochés par défaut
    // faisaient dire « Rien ne correspond à ta recherche ou à ton filtre » à un compte neuf). La phrase du tableau vide.
    //   Aucun site relié (prouvé, src/aucunCompte.js) : LE geste « Relier un compte », comme au téléphone.
    : !lignes.length ? <div data-tt-vide={aucunSite ? 'relier' : 'aucune'}><Vide icone={ic(aucunSite ? 'link' : iconeVide, 40)} phrase={vide || tr('tableau.vide')}
        action={aucunSite ? <Bouton variante={ordinateur ? "plein" : "teinte"} onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=messites' })); } catch (_) {} }} attrs={{ 'data-tt-relier': '' }}>{tr('commun.relierCompte')}</Bouton> : actionVide}/>{aucunSite && ordinateur ? <EtapesVide centre arrive={tr('va.a.tout')}/> : null}</div>
    // (12 déc., onglets-justes P11 — « Rien ne correspond à ta recherche » alors que personne n'a rien tapé) Les statuts cochés AU
    // DÉPART ne sont pas un filtre de l'utilisateur, et une liste VIDE n'est jamais la faute d'un filtre : la phrase du vide.
    : !affichees.length ? (() => { const filtreLui = lignes.length > 0 && (!!q || (nStatuts > 0 && !memeStatuts(statutsSel, statutsDefaut)));
      return <Vide icone={ic(filtreLui ? 'search' : iconeVide, 40)} phrase={filtreLui ? (videRecherche || tr('tableau.videRecherche')) : (vide || tr('tableau.vide'))}
        action={filtreLui ? <Bouton variante="texte" onClick={() => { setQ(''); setStatutsSel(new Set()); }} attrs={{ 'data-tt-effacer': '' }}>{tr('tableau.effacerFiltres')}</Bouton> : null}/>; })()
    : !ordinateur ? listeTel : vue === 'grille' ? grilleVue : tableau;

  const feuilleTel = (cle, titreF, contenu) => <Feuille ouverte={!ordinateur && menu === cle} onFermer={fermerMenu} titre={titreF} attrs={{ 'data-tt-feuille': cle }}>{contenu}</Feuille>;
  return (
    <div className={cx('n-tt', ordinateur ? 'n-tt-ordi' : 'n-tt-tel')} ref={refRacine} data-tt={id} data-tt-vue={ordinateur ? vue : 'tel'} data-tt-etat={lignes === undefined ? 'lecture' : lignes === null ? 'passu' : 'lu'} data-tt-groupes={groupeActif ? '1' : undefined} data-px={tetiere ? '1' : undefined} {...(attrs || {})}>
      <Page titre={titre} plein={barreSel || plein}>
        {/* (20 nov., capture de Julien : « Tous les comptes » coupé, le segmenté caché sous l'en-tête, des rangées qui passent
            au-dessus) La tête du tableau est UN bloc collant, opaque, sous la barre de titre : rien ne la recouvre, rien ne passe dessus. */}
        {ordinateur && tetiere ? tetiere({ lignes: liste, lu: Array.isArray(lignes) ? true : lignes === null ? null : undefined, nOnglet: (cle) => { const o = (ongletsStatut || []).find((x) => x.cle === cle); return o ? liste.filter((l) => !o.statuts.length || o.statuts.includes(l.statut)).length : null; } }) : null}
        <div className="n-tt-colle" data-tt-colle="" data-tt-panne={lignes === undefined && baseKOTT ? '' : undefined}>
          {tete}
          {ordinateur && ongletsStatut ? <div className="n-vt-segment px-onglets" data-px-onglets=""><div className="n-segmente" role="tablist" aria-label={tr('tableau.statut')}>
            {ongletsStatut.map((o) => ({ o, n: nDe(o), on: memeStatuts(statutsSel, o.statuts) })).filter((x, i) => x.on || i === 0 || x.n > 0 || ongletsAttendus.has(x.o.cle) || ongletsMontres.current.has(x.o.cle)).map(({ o, n, on }) => <button key={o.cle} type="button" role="tab" className="n-segmente-choix" aria-selected={on ? 'true' : 'false'}
              data-px-onglet={o.cle} data-px-onglet-n={Array.isArray(lignes) && o.su !== 'lecture' && (n || !(zeroPasSu || o.su === 'passu')) ? String(n) : ''} onClick={() => setStatutsSel(new Set(o.statuts))}><span className="n-segmente-libelle">{o.libelle}</span><span className="n-segmente-n" data-n-seg-cale={'0'.repeat(chiffresDe(o.cle, n))} aria-hidden={lusOnglets && o.su !== 'lecture' ? undefined : 'true'}><span>{lusOnglets && o.su !== 'lecture' ? (!n && (zeroPasSu || o.su === 'passu') ? '—' : n) : ''}</span></span></button>)}
          </div></div> : null}
          {avantOutils}
          {outils}
          {/* (14 déc., simplifier 2) Les pilules ne se posent que s'il y a un CHOIX : « Tous 0 » seule ne filtre rien. */}
          {ordinateur && statutsPilules && statuts.some((x) => (comptes[x.cle] || 0) > 0 || statutsSel.has(x.cle)) ? (
            <div className="n-tt-pilules" role="group" aria-label={tr('tableau.statut')} data-tt-pilules="">
              {statuts.filter((x) => (comptes[x.cle] || 0) > 0 || statutsSel.has(x.cle)).map((x) => (
                <Puce key={x.cle} className="n-tt-pilule" presse={statutsSel.size === 1 && statutsSel.has(x.cle)} onClick={() => setStatutsSel(new Set(statutsSel.size === 1 && statutsSel.has(x.cle) ? [] : [x.cle]))}
                  attrs={{ 'data-tt-statut': x.cle, 'data-tt-pilule': x.cle }}><span>{x.libelle}</span><span className="n-tt-pilule-n" data-tt-n={String(comptes[x.cle] || 0)}>{comptes[x.cle] || 0}</span></Puce>
              ))}
              <Puce className="n-tt-pilule" presse={statutsSel.size === 0} onClick={() => setStatutsSel(new Set())} attrs={{ 'data-tt-pilule': 'tous' }}>
                <span>{tr('tableau.pilule.tous')}</span><span className="n-tt-pilule-n" data-tt-n={String(cherchees.length)}>{cherchees.length}</span></Puce>
            </div>) : null}
          {apresOutils}
          {/* (21 nov.) À l'ordinateur, « N articles » · liste ⇄ grille · « Colonnes » font partie de la tête collante : rien ne passe dessous. */}
          {ordinateur && !(lignes === null && actionPasSu) && (majDansNombre || Array.isArray(lignes) || (lignes === undefined && vue === 'grille' && carteGrille && carteCorps)) ? nombre : null}
        </div>
        {haut}
        {!ordinateur && Array.isArray(lignes) ? nombre : null}
        {corps}
        {affichees.length > max && !(ordinateur && vue === 'grille' && carteGrille && carteCorps) ? <div className="n-tt-plus-bas"><Bouton variante="texte" onClick={() => setMax((m) => m + PAR_PAGE)} attrs={{ 'data-tt-voir-plus': '' }}>{tr('tableau.voirPlus', { n: Math.min(PAR_PAGE, affichees.length - max) })}</Bouton></div> : null}
        {pied ? <p className="n-tt-pied" data-tt-pied="">{pied}</p> : null}
        {enfants}
      </Page>
      {feuilleTel('action', tr('tableau.choisirAction'), corpsActions)}
      {feuilleTel('statut', tr('tableau.statut'), corpsStatut)}
      {filtres.map((f) => <React.Fragment key={f.cle}>{feuilleTel('filtre:' + f.cle, f.libelle, corpsFiltre(f))}</React.Fragment>)}
      {menuTri ? feuilleTel('tri', tr('tableau.trier'), corpsTri) : null}
      {(menusPlus || []).filter(Boolean).map((m) => <React.Fragment key={'f' + m.cle}>{feuilleTel('plus:' + m.cle, m.libelle, m.corps)}</React.Fragment>)}
    </div>
  );
}

export default TableauTravail;
