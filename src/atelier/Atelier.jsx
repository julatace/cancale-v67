// ══════════════════════════════════════════════════════════════════════════════
//  L'ATELIER DE MISE EN VENTE (9 déc., lot atelier-vente — maquettes A, M, V, O validées par Julien)
//
//  UN parcours plein écran, du « + » :
//   · PHOTOS « comme Vinted » : la grande photo, la BANDE de toutes les photos dessous (la 1re = la couverture, glisser pour
//     ranger, ×). « Photo » = l'appareil photo NATIF du téléphone (`<input capture>` : une photo à la fois, AUCUN voyant de
//     caméra allumé par VRM — plus de getUserMedia dans ce parcours) ; « Galerie » = plusieurs d'un coup.
//   · PLUSIEURS PAIRES d'un coup (100 photos, 10 articles) : le TRI en paquets (src/atelier/paquets.js : l'heure de prise +
//     la ressemblance calculée sur l'appareil) ; les paquets en désaccord en tête « à revoir » ; déplacer, fusionner, séparer,
//     retirer ; RIEN n'est créé avant SON « Valider » (§5 : une proposition, jamais une identité).
//   · MARQUAGE « n sur N » : SON « Continuer » réserve le N° (`creerArticleEnAttente` : `prochainLibre`, jamais un trou ni un
//     ancien) et pose la marque à clé du vendeur photo par photo (allumée par défaut : SON réglage « Marquer mes photos »).
//   · « Enregistrer dans la galerie » (`sortirPhotos` : la feuille de partage d'iOS « Enregistrer N images ») ⇒ il poste
//     lui-même ⇒ VRM reconnaît l'annonce et son N° par la marque (l'extension la lit, `marquelue`) ⇒ « Annonce reconnue ».
//   · LA FICHE : des puces d'un toucher (ses marques, ses tailles, les états) ; sur Chrome d'ORDINATEUR seulement, l'IA du
//     navigateur (src/atelier/iaFiche.js) — sur iPhone, AUCUNE mention d'IA.
// ══════════════════════════════════════════════════════════════════════════════
import { useFormatColis } from '../iaCinq/useFormatColis.js';   // (31 déc.) le réglage « Format de colis » posé quand le colis est vide
import { filigranePermis, filigraneIci } from '../abonnement/filigraneOffre.js';   // (21 déc.) le filigrane de VRM : Tout VRM seul
import { IaClair } from '../ia/IaClair.jsx';   // (27 déc.) ce que l'IA fait, dit partout pareil
import LigneFiligraneOffre from '../abonnement/LigneFiligraneOffre.jsx';
import React from 'react';
import { ouvrirPreparerPhotos } from '../enAttente/preparer.js';   // (23 déc.) « Créer une nouvelle annonce » avec les photos prises
import { MQ_ORDINATEUR } from '../coque.js';
import { createPortal } from 'react-dom';
import { tr } from '../i18n/index.js';
import { iaHorsOffreIci, BoutonIaHorsOffre } from '../abonnement/IaHorsOffre.jsx';   // (23 déc.) l'IA hors offre : visible, éteinte, la raison
import { Glyphe } from '../natif/icones.jsx';
import { Plaque } from '../natif/Plaque.jsx';
import { portailNatif, mouvementReduit, focusables } from '../natif/outils.js';
import { FermeAuRetourUi, retourDisponible } from '../ui/retour.jsx';
import { ETATS_DEPOT, COLIS_DEPOT, couleursDe, manquesDepot } from '../depot/regles.js';
// (16 déc., fiche-sites) La catégorie se CHOISIT dans l'arbre réel de chaque site (plus rien à écrire), et « Sur chaque site ».
import { FeuilleArbre, FeuilleValeurs } from '../publier/ChoixArbre.jsx';
import { FeuilleMarques, useChampsVinted, useMarquesVinted, useCouleursVinted, marqueDansListe } from '../publier/ChoixVinted.jsx';   // (20 déc.) les vrais choix de Vinted
import { champsFiche, idsVintedFiche, idsAvecLibelles } from '../publier/catalogueVinted.js';
import { formulaireCategorie } from '../publier/champsCategorie.js';   // (26 déc.) le formulaire suit la catégorie
import { MesuresCategorie } from '../publier/MesuresCategorie.jsx';
import { SectionSites, useArbreSite } from '../publier/FicheSites.jsx';
import { PropositionCategorie, usePropositionCategorie } from '../publier/PropositionCategorie.jsx';
import { choixFeuille, vintedDepuisChoix } from '../publier/arbres.js';
import { useCategoriesVinted, chercherCategories, normCategorie } from '../publier/categoriesVinted.js';   // (15 déc.) TOUTES les catégories de Vinted, et la grille de tailles de chacune
import { motsNavigateur } from '../navigateurExtension.js';
import { lazySur } from '../chargementSur.js';
import { regrouper, signatureCouleurs, heureExif, deplacerPhoto, separerPhoto, retirerPhoto, fusionner, accepter, aRevoir } from './paquets.js';
import PublierAtelier from './Publier.jsx';
import { useFeuilleReprise } from '../reprise/useReprise.js';   // (15 déc.) l'article en préparation revient après un rechargement
// (11 déc., studio-photo-11dec) LE STUDIO : le viseur, l'enregistrement du dossier, la gravure du filigrane, le choix d'un dossier.
import { Viseur, FeuilleEnregistrer, Gravure, Parcours, ChoixDossier, cameraPossible } from './Studio.jsx';
const MesArticles = lazySur(() => import('./Articles.jsx'));   // (14 déc.) « Mes articles », chargé à la demande
// (17 déc., studio-suite) « En préparation · N » : l'accueil du studio, les articles créés pas encore postés.
const EnPreparation = lazySur(() => import('./EnPreparation.jsx'));
// Les photos (filigranées) des articles de CETTE séance, par id de fiche : reprendre un article ne les attend pas sur le réseau.
const PHOTOS_SEANCE = new Map();
import { garderPrises, lirePrises, effacerPrises } from './reprise.js';
import { vendReel } from '../profilVendeur.js';   // ce qu'il vend : les catégories et tailles proposées d'abord
import { titreRegle, descriptionRegle } from '../enAttente/remplirFiche.js';   // (21 déc.) les règles partagées avec « Nouvel article »
import './atelier-vente.css';

const CLE_MARQUER = 'vrm_marquer_photos';
const CLE_IA_VUE = 'vrm_atelier_ia_vue';      // le guidage de l'IA déjà montré (une commodité de CET appareil)
const COULEURS = ['Blanc', 'Noir', 'Gris', 'Beige', 'Bleu', 'Rouge', 'Vert', 'Rose', 'Marron', 'Multicolore'];
const MARQUES_BASE = ['Nike', 'Adidas', 'New Balance', 'Asics', 'Jordan', 'Puma', 'Salomon'];
const TAILLES_BASE = ['42', '43', '41', '44', '40', '45', '39', '38', '46'];
// (14 déc., publier-article) Ce que Vinted demande aussi : la catégorie (le chemin de SES fiches d'abord), la matière. Des PROPOSITIONS :
// la catégorie exacte de chaque site se choisit dans l'arbre servi par CE site (« Catégorie à choisir · Choisir »), jamais devinée.
// VRM sert tous les vendeurs : hors Sneakers, aucune proposition de chaussure — SES chemins seulement, puis l'arbre de chaque site.
const categoriesBase = () => (vendReel() === 'sneakers' ? ['Hommes › Chaussures › Baskets', 'Femmes › Chaussures › Baskets', 'Hommes › Chaussures › Bottes', 'Femmes › Chaussures › Bottes', 'Enfants › Chaussures'] : []);
const MATIERES_BASE = ['Cuir', 'Daim', 'Toile', 'Synthétique', 'Mesh', 'Nubuck', 'Caoutchouc'];
const ETAPES_UNE = ['photos', 'marquage', 'marquees', 'fiche', 'fin'];

const CLE_NUMERO_ECRIT = 'vrm_numero_ecrit';
const modeNumero = (M) => { try { const r = M.load(CLE_NUMERO_ECRIT, null); return r && typeof r === 'object' && r.actif === true ? 'moi' : 'vrm'; } catch (_) { return 'vrm'; } };
const marquerActif = (M) => { if (!filigranePermis()) return false; try { const r = M.load(CLE_MARQUER, null); return r && typeof r === 'object' && 'actif' in r ? !!r.actif : true; } catch (_) { return true; } };
const nouvelleCle = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const estImage = (f) => f && (/^image\//.test(f.type || '') || /\.(jpe?g|png|heic|heif|webp)$/i.test(f.name || ''));
const lireLocal = (k) => { try { return localStorage.getItem(k); } catch (_) { return null; } };
const ecrireLocal = (k, v) => { try { localStorage.setItem(k, v); } catch (_) {} };
function useOrdinateur() {
  const q = MQ_ORDINATEUR;   // (17 déc.) la règle de coque, src/coque.js
  const [o, setO] = React.useState(() => (typeof matchMedia === 'function' ? matchMedia(q).matches : false));
  React.useEffect(() => { if (typeof matchMedia !== 'function') return undefined; const m = matchMedia(q); const f = () => setO(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return o;
}

// La SIGNATURE et l'HEURE d'une photo, sur l'appareil (aucun service) : { heure (ms | null), signature | null }.
async function lireIndices(f) {
  let heure = null, signature = null;
  try { if (/jpe?g/i.test(f.type || '') || /\.jpe?g$/i.test(f.name || '')) heure = heureExif(await f.slice(0, 131072).arrayBuffer()); } catch (_) { heure = null; }
  if (heure == null && Number.isFinite(f.lastModified) && f.lastModified > 0) heure = f.lastModified;
  try {
    const W = 96, H = 72;
    let src = null;
    if (typeof createImageBitmap === 'function') { try { src = await createImageBitmap(f, { resizeWidth: W, resizeHeight: H, resizeQuality: 'low' }); } catch (_) { src = null; } }
    if (!src) { const u = URL.createObjectURL(f); try { src = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = u; }); } finally { setTimeout(() => URL.revokeObjectURL(u), 0); } }
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, W, H);
    try { if (src.close) src.close(); } catch (_) {}
    signature = signatureCouleurs(g.getImageData(0, 0, W, H).data, W, H);
  } catch (_) { signature = null; }
  return { heure, signature };
}

// ── PIÈCES ──────────────────────────────────────────────────────────────────────────────────────────────────────────
function Tirets({ n, total = 5 }) {
  return <div className="atv-tirets" aria-hidden="true" data-atv-etape={String(n)}>{Array.from({ length: total }, (_, i) => 'etape-' + (i + 1)).map((id, i) => <i key={id} className={i < n ? 'on' : ''}/>)}</div>;
}
function Tete({ onFermer, retour = false, tirets = 0, droite = null }) {
  return (
    <div className="atv-haut">
      <button type="button" className="atv-rond" onClick={onFermer} aria-label={retour ? tr('atv.retour') : tr('atv.fermer')} data-atv-fermer="">
        <Glyphe nom={retour ? 'chevron' : 'close'} taille={18} className={retour ? 'atv-retour' : ''}/>
      </button>
      {tirets ? <Tirets n={tirets}/> : <span/>}
      <span className="atv-haut-droite">{droite}</span>
    </div>
  );
}
function Titre({ titre, sous, actions = null }) {
  return (
    <div className="atv-titres">
      <div className="atv-titres-texte"><h2 className="atv-titre" data-atv-titre="">{titre}</h2>{sous != null ? <p className="atv-sous">{sous}</p> : null}</div>
      {actions ? <div className="atv-titres-actions">{actions}</div> : null}
    </div>
  );
}
// Le bouton qui ouvre l'appareil photo NATIF (une photo à la fois) ou la galerie (plusieurs) : un <label> avec son <input>,
// pour que le choix parte du geste (iPhone).
function BoutonFichier({ appareil = false, plein = false, onFichiers, children, attrs = null }) {
  const choisir = (e) => { const l = [...((e.target && e.target.files) || [])]; e.target.value = ''; if (l.length) onFichiers(l); };
  return (
    <label className={plein ? 'atv-pilule atv-pilule-plein' : 'atv-pilule'} {...(attrs || {})}>
      {children}
      {appareil
        ? <input type="file" accept="image/*" capture="environment" className="atv-fichier" onChange={choisir} data-atv-appareil-input=""/>
        : <input type="file" accept="image/*" multiple className="atv-fichier" onChange={choisir} data-atv-galerie-input=""/>}
    </label>
  );
}
function Pilule({ plein = false, onClick, icone = null, children, desactive = false, attrs = null }) {
  return <button type="button" className={plein ? 'atv-pilule atv-pilule-plein' : 'atv-pilule'} onClick={onClick} disabled={desactive} {...(attrs || {})}>{icone}{children}</button>;
}
function Vignette({ src, className = '', children = null, attrs = null }) {
  return <span className={'atv-vig ' + className} {...(attrs || {})}>{src ? <img src={src} alt="" draggable="false"/> : null}{children}</span>;
}

// La BANDE de toutes les photos, sous la grande : la 1re « Couverture », toucher = la montrer, glisser = ranger, × = retirer.
function Bande({ photos, choisie, onChoisir, onRanger, onRetirer, onReessayer = null, plus = null, coches = null }) {
  const ref = React.useRef(null);
  const glisse = React.useRef(null);
  const [tire, setTire] = React.useState(null);   // { cle, dx }
  const debut = (e, i, cle) => {
    if (!onRanger || e.button > 0) return;
    glisse.current = { i, cle, x0: e.clientX, t0: Date.now(), actif: false, id: e.pointerId };
  };
  const bouge = (e) => {
    const g = glisse.current; if (!g || !ref.current) return;
    const dx = e.clientX - g.x0;
    if (!g.actif && Math.abs(dx) > 8) { g.actif = true; try { e.currentTarget.setPointerCapture(g.id); } catch (_) {} }
    if (g.actif) { e.preventDefault(); setTire({ cle: g.cle, dx }); }
  };
  const fin = () => {
    const g = glisse.current; glisse.current = null;
    if (!g || !g.actif) { setTire(null); return; }
    const pas = 68; const t = tire || { dx: 0 };
    const vers = Math.max(0, Math.min(photos.length - 1, g.i + Math.round(t.dx / pas)));
    setTire(null);
    if (vers !== g.i) onRanger(g.i, vers);
  };
  const clavier = (e, i) => {
    if (!onRanger) return;
    if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); onRanger(i, i - 1); }
    if (e.key === 'ArrowRight' && i < photos.length - 1) { e.preventDefault(); onRanger(i, i + 1); }
  };
  return (
    <div className="atv-bande" ref={ref} role="list" data-atv-bande={String(photos.length)}>
      {photos.map((p, i) => (
        <div key={p.cle} role="listitem" className={'atv-bande-place' + (tire && tire.cle === p.cle ? ' is-tiree' : '')}
          style={tire && tire.cle === p.cle ? { transform: `translateX(${tire.dx}px) scale(1.08)` } : undefined}>
          <button type="button" className={'atv-bande-photo' + (p.cle === choisie ? ' is-choisie' : '')} data-atv-photo={p.cle} data-etat={p.etat}
            aria-label={p.etat === 'erreur' ? tr('atv.rate', { n: i + 1 }) : p.etat === 'file' ? tr('atv.prepare', { n: i + 1 }) : i === 0 ? tr('atv.photoCouv', { n: i + 1 }) : tr('atv.photoN', { n: i + 1 })}
            onClick={() => { if (p.etat === 'erreur' && onReessayer) onReessayer(p.cle); if (onChoisir) onChoisir(p.cle); }} onKeyDown={(e) => clavier(e, i)}
            onPointerDown={(e) => debut(e, i, p.cle)} onPointerMove={bouge} onPointerUp={fin} onPointerCancel={fin}>
            <img src={p.img || p.apercu} alt="" draggable="false"/>
            {i === 0 ? <span className="atv-couv">{tr('atv.couverture')}</span> : null}
            {/* (10 déc., v4 « plus-photos ») L'état de CHAQUE photo à sa place, sans rien déplacer : un anneau qui tourne tant
                qu'elle se prépare (mise au format sur l'appareil), « Pas lue » + réessayer si elle a raté. */}
            {p.etat === 'file' ? <span className="atv-etat atv-etat-file" aria-hidden="true" data-atv-etat="file"><i/></span> : null}
            {p.etat === 'erreur' ? <span className="atv-etat atv-etat-erreur" aria-hidden="true" data-atv-etat="erreur"><Glyphe nom="sync" taille={16}/></span> : null}
            {coches ? (coches(p, i) ? <span className="atv-coche" data-atv-coche=""><Glyphe nom="check" taille={12}/></span> : null) : null}
          </button>
          {onRetirer && i > 0 ? <button type="button" className="atv-bande-x" onClick={() => onRetirer(p.cle)} aria-label={tr('atv.retirerN', { n: i + 1 })} data-atv-retirer={p.cle}><Glyphe nom="close" taille={10}/></button> : null}
        </div>
      ))}
      {plus}
    </div>
  );
}

// La feuille « Importer » (M1) : Galerie (plusieurs) · Appareil photo (une à la fois, sans voyant).
function Importer({ ouverte, onFermer, onFichiers }) {
  if (!ouverte) return null;
  const pris = (l) => { onFermer(); onFichiers(l); };
  return (
    <div className="atv-feuille-couche" data-atv-importer="">
      <div className="atv-voile" onClick={onFermer} aria-hidden="true"/>
      <div className="atv-feuille" role="dialog" aria-modal="true" aria-label={tr('atv.importer')}>
        <span className="atv-poignee" aria-hidden="true"/>
        <div className="atv-feuille-tete"><h3>{tr('atv.importer')}</h3><button type="button" className="atv-rond atv-rond-petit" onClick={onFermer} aria-label={tr('atv.fermer')}><Glyphe nom="close" taille={14}/></button></div>
        <div className="atv-liste">
          <label className="atv-ligne atv-ligne-geste" data-atv-imp="galerie">
            <span className="atv-ligne-ic"><Glyphe nom="image" taille={18}/></span>
            <span className="atv-ligne-txt"><b>{tr('atv.galerie')}</b><small>{tr('atv.galerieSous')}</small></span><Glyphe nom="chevron" taille={16}/>
            <input type="file" accept="image/*" multiple className="atv-fichier" onChange={(e) => { const l = [...(e.target.files || [])]; e.target.value = ''; if (l.length) pris(l); }}/>
          </label>
          <label className="atv-ligne atv-ligne-geste" data-atv-imp="appareil">
            <span className="atv-ligne-ic"><Glyphe nom="camera" taille={18}/></span>
            <span className="atv-ligne-txt"><b>{tr('atv.appareil')}</b><small>{tr('atv.appareilSous')}</small></span><Glyphe nom="chevron" taille={16}/>
            <input type="file" accept="image/*" capture="environment" className="atv-fichier" onChange={(e) => { const l = [...(e.target.files || [])]; e.target.value = ''; if (l.length) pris(l); }}/>
          </label>
        </div>
      </div>
    </div>
  );
}

// ── LA FICHE (A7 / A8 / O1 / O2) ────────────────────────────────────────────────────────────────────────────────────
function puces(M, champ, saisi, categorie = '') {
  let fiches = []; try { fiches = Object.values(M.load('vrm_fiches_neuves', {}) || {}); } catch (_) { fiches = []; }
  const freq = (l) => { const m = new Map(); for (const x of l) { const s = String(x || '').trim(); if (s) m.set(s, (m.get(s) || 0) + 1); } return [...m.entries()].sort((a, b) => b[1] - a[1]).map((x) => x[0]); };
  const filtre = (l) => { const q = String(saisi || '').trim().toLowerCase(); const u = [...new Set(l)]; return (q ? u.filter((x) => x.toLowerCase().startsWith(q) && x.toLowerCase() !== q) : u).slice(0, 6); };
  if (champ === 'marque') return filtre([...freq(fiches.map((f) => f.marque)), ...MARQUES_BASE]);
  if (champ === 'modele') return filtre(freq(fiches.map((f) => f.modele || '')));
  // (15 déc.) Les tailles proposées : celles de SES articles de la MÊME catégorie ; les pointures seulement pour des chaussures.
  if (champ === 'taille') { const c = normCategorie(categorie); if (!c) return vendReel() === 'sneakers' ? filtre([...freq(fiches.map((f) => f.taille)), ...TAILLES_BASE]) : []; return filtre([...freq(fiches.filter((f) => normCategorie(f.categorie) === c).map((f) => f.taille)), ...(/chaussure/.test(c) ? TAILLES_BASE : [])]); }
  if (champ === 'etat') return filtre(ETATS_DEPOT.slice());
  if (champ === 'couleur' || champ === 'couleur2') return filtre(COULEURS);
  if (champ === 'categorie') return filtre([...freq(fiches.map((f) => f.categorie)), ...categoriesBase()]);
  if (champ === 'matiere') return filtre([...freq(fiches.map((f) => (Array.isArray(f.matieres) ? f.matieres[0] : ''))), ...MATIERES_BASE]);
  return [];
}
// (21 déc., nouvel-article) Le titre et la description bâtis par règle : UNE règle, partagée avec « Nouvel article ».
function Fiche({ M, fiche, photo, ordinateur, onFermer, onFini }) {
  const f0 = fiche || {};
  // (14 déc., publier-article) La fiche COMPLÈTE, comme le formulaire de Vinted : titre, description, catégorie, marque, taille,
  // état, couleurs (deux au plus), matière, taille du colis. Un titre vide se bâtit (marque + modèle) ; rien n'est deviné ailleurs.
  const [v, setV] = React.useState(() => ({ titre: f0.titre || '', marque: f0.marque || '', modele: f0.modele || '', taille: f0.taille || '', etat: f0.etat || '', couleur: couleursDe(f0)[0] || '', couleur2: couleursDe(f0)[1] || '',
    categorie: f0.categorie || '', matiere: (Array.isArray(f0.matieres) && f0.matieres[0]) || '', colis: f0.colis || '', description: f0.description || '',
    // (16 déc., fiche-sites) L'identifiant Vinted de la catégorie choisie, et SES choix pour les autres sites (catégorie + champs).
    catalogId: f0.catalogId ? String(f0.catalogId) : '', sites: f0.sites && typeof f0.sites === 'object' && !Array.isArray(f0.sites) ? f0.sites : {},
    // (20 déc., catalogue-vinted) SES choix dans les listes de Vinted : la marque (id + nom) et les attributs propres à la catégorie.
    choixVinted: f0.choixVinted && typeof f0.choixVinted === 'object' && !Array.isArray(f0.choixVinted) ? f0.choixVinted : {}, mesuresCm: f0.mesuresCm && typeof f0.mesuresCm === 'object' ? f0.mesuresCm : null }));
  const [feuilleMarques, setFeuilleMarques] = React.useState(false);
  const [attrOuvert, setAttrOuvert] = React.useState('');
  const [marquesV, ajouterMarques] = useMarquesVinted(M);
  const couleursV = useCouleursVinted(M);
  const [arbreOuvert, setArbreOuvert] = React.useState(false);
  // (22 déc., ia-categories) L'arbre de Vinted est lu aussi quand la catégorie est vide : la catégorie complète est PROPOSÉE (à valider).
  const [arbreV, relireArbreV] = useArbreSite('vinted', M, arbreOuvert || !String(v.categorie || '').trim());
  const articleIA = { titre: v.titre, marque: v.marque, modele: v.modele, description: v.description, taille: v.taille, etat: v.etat, photo };
  const propCatV = usePropositionCategorie({ site: 'vinted', arbre: arbreV && arbreV.arbre, at: arbreV && arbreV.at, article: articleIA, actif: !String(v.categorie || '').trim() });
  const [incertains, setIncertains] = React.useState(() => new Set());
  const [ia, setIa] = React.useState({ etat: 'inconnu', image: false, guide: false, travail: false, dit: '' });
  const [texte, setTexte] = React.useState('');
  const [dit, setDit] = React.useState('');
  // (15 déc., publier-prepare-robot) TOUTES les catégories : les feuilles du catalogue servi par Vinted (femmes, hommes, enfants,
  // maison, électronique…) ; la taille se choisit dans la GRILLE de Vinted pour CETTE catégorie (S/M/L, pointures, aucune).
  const CV = useCategoriesVinted([v.categorie]);
  const poser = (k, x) => { setV((o) => ({ ...o, [k]: x })); setIncertains((s) => { if (!s.has(k)) return s; const n = new Set(s); n.delete(k); return n; }); };
  useFormatColis({ categorie: v.categorie, colis: v.colis, poser: (x) => setV((o) => ({ ...o, colis: x })) });
  // L'IA : seulement sur Chrome d'ordinateur, et seulement si l'API la dit disponible ici.
  React.useEffect(() => {
    if (!ordinateur) return undefined;
    let vivant = true;
    import('./iaFiche.js').then(async (m) => {
      // (22 déc. soir) la porte unique `etatIA` : l'IA de Chrome si elle est prête ici, sinon l'IA en ligne si le plan l'ouvre.
      const etat = await m.etatIA(); const image = etat === 'absente' ? false : m.iaProposable() ? await m.lectureImage() : true;
      if (vivant) setIa((o) => ({ ...o, etat, image, guide: etat !== 'absente' && !lireLocal(CLE_IA_VUE) }));
    }, () => { if (vivant) setIa((o) => ({ ...o, etat: 'absente' })); });
    return () => { vivant = false; };
  }, [ordinateur]);
  const lancerIA = async () => {
    ecrireLocal(CLE_IA_VUE, '1');
    setIa((o) => ({ ...o, guide: false, travail: true, dit: '' }));
    try {
      const m = await import('./iaFiche.js');
      let images = [];
      if (ia.image && photo) { try { images = [await (await fetch(photo)).blob()]; } catch (_) { images = []; } }
      const r = await m.remplirFiche({ texte: texte || [v.marque, v.modele, v.taille, v.etat, v.couleur].filter(Boolean).join(' '), images });
      if (!r.ok) { setIa((o) => ({ ...o, travail: false, dit: tr(r.raison === 'texte' ? 'atv.ia.ecris' : 'atv.ia.panne') })); return; }
      const inc = new Set();
      setV((o) => { const n = { ...o }; for (const [k, x] of Object.entries(r.fiche)) { if (String(o[k] || '').trim()) continue; if (x.valeur) { n[k] = x.valeur; if (!x.sur) inc.add(k); } } return n; });
      setIncertains(inc);
      setIa((o) => ({ ...o, travail: false, dit: '' }));
    } catch (_) { setIa((o) => ({ ...o, travail: false, dit: tr('atv.ia.panne') })); }
  };
  const plusTard = () => { ecrireLocal(CLE_IA_VUE, '1'); setIa((o) => ({ ...o, guide: false })); };
  const iaLa = ordinateur && ia.etat !== 'absente' && ia.etat !== 'inconnu';
  const enregistrer = () => {
    const desc = String(v.description || '').trim() || descriptionRegle(v);
    const titre = String(v.titre || '').trim() || titreRegle(v);
    const couleurs = [v.couleur, v.couleur2].map((c) => String(c || '').trim()).filter((c, i, l) => c && l.indexOf(c) === i).slice(0, 2);
    const gT = CV.grilleDe(v.categorie);
    const champs = { titre, modele: v.modele.trim(), marque: v.marque.trim(), taille: gT && gT.sansTaille ? '' : v.taille.trim(), etat: v.etat, couleurs, description: desc,
      categorie: String(v.categorie || '').trim(), matieres: v.matiere.trim() ? [v.matiere.trim()] : [], ...(Object.prototype.hasOwnProperty.call(COLIS_DEPOT, v.colis) ? { colis: v.colis } : {}),
      // (16 déc., fiche-sites) L'identifiant de la feuille de Vinted : celui du chemin EXACT (le même que le dépôt relira), jamais un autre.
      catalogId: catExacte ? String(catExacte.id) : (CV.feuilles === null && v.categorie === f0.categorie ? String(f0.catalogId || '') : ''), sites: v.sites || {}, choixVinted: v.choixVinted || {}, ...(v.mesuresCm ? { mesuresCm: v.mesuresCm } : {}) };
    // (20 déc., catalogue-vinted) Les identifiants que Vinted attend, seulement ceux qui sont SÛRS (choisis, ou libellé exact et unique
    // dans SA liste), avec les libellés d'où ils viennent : le dépôt de l'extension les envoie tels quels (`idsPourDepot`).
    champs.vintedIds = idsAvecLibelles(idsVintedFiche(champs, { champs: champsCat && champsCat.champs ? champsCat.champs : null, marques: marquesV && marquesV.marques ? marquesV.marques : null, couleurs: couleursV || null }), champs);
    const ok = f0.id && typeof M.modifierArticleEnAttente === 'function' ? M.modifierArticleEnAttente(f0.id, champs) : false;
    if (!ok) { setDit(tr('atv.fiche.pasEnregistree')); return; }
    onFini({ ...f0, ...champs });
  };
  // La catégorie : ce qu'il tape cherche dans TOUT le catalogue de Vinted (chaque mot dans le chemin) ; vide ⇒ ses habitudes.
  const catExacte = CV.feuilles ? CV.feuilleDe(v.categorie) : null;
  const catEtat = !String(v.categorie || '').trim() ? 'vide' : CV.feuilles === undefined ? 'lecture' : CV.feuilles === null ? 'pas-su' : catExacte ? 'exacte' : 'hors';
  // (20 déc., catalogue-vinted) LE SCHÉMA DE LA CATÉGORIE : exactement les champs que Vinted demandera (taille, état, matière, et chacun
  // des autres), avec SES valeurs. Pas encore capté ⇒ le geste ; les listes de repli restent, et le dépôt reconnaîtra ou demandera.
  const champsCat = useChampsVinted(M, catExacte ? String(catExacte.id) : '');
  const FV = champsCat && Array.isArray(champsCat.champs) ? champsFiche(champsCat.champs) : null;
  const choixV = v.choixVinted || {};
  const poserAttr = (code, ids) => setV((o) => { const c = { ...(o.choixVinted || {}) }; const a = { ...(c.attributs || {}) }; if (ids && ids.length) a[code] = ids; else delete a[code]; c.attributs = a; return { ...o, choixVinted: c }; });
  const optionsCouleur = FV && FV.couleur && FV.couleur.options.length ? FV.couleur.options.map((o) => o.t)
    : couleursV && Object.keys(couleursV).length >= 3 ? Object.entries(couleursV).sort((a, b) => Number(a[0]) - Number(b[0])).map((x) => String(x[1])) : COULEURS;
  const marqueV = marqueDansListe(marquesV, choixV, v.marque);
  const ligneMarqueVinted = () => (
    <div className="atv-champ" data-atv-champ="marqueVinted" data-cv-marque-id={marqueV ? String(marqueV.id) : ''}>
      <span className="atv-champ-lib" id="atv-marquev-lib">{tr('cv.marqueVinted')}</span>
      <div className="atv-champ-val">
        <button type="button" className={'atv-choix' + (marqueV ? '' : ' is-vide')} onClick={() => setFeuilleMarques(true)} aria-labelledby="atv-marquev-lib atv-marquev-val" data-cv-choisir-marque="">
          <span id="atv-marquev-val" className="atv-choix-val">{marqueV ? marqueV.t : tr('cv.choisirListe')}</span><Glyphe nom="chevron" taille={14}/>
        </button>
      </div>
    </div>);
  // Un attribut propre à la catégorie (« Classification », « Mesures »…) : SES valeurs ; aucune valeur servie ⇒ dit (à remplir sur Vinted).
  const ligneAttribut = (c) => {
    const choisis = Array.isArray((choixV.attributs || {})[c.code]) ? choixV.attributs[c.code] : [];
    const lib = c.nom || c.code.replace(/_/g, ' ');
    const id = 'atv-attr-' + c.code;
    const sous = c.requis ? tr('fs.obligatoire') : tr('fs.facultatif');
    if (!c.options.length) return (
      <div key={c.code} className="atv-champ" data-atv-champ={'attr:' + c.code} data-cv-attr={c.code} data-cv-requis={c.requis ? '1' : '0'}>
        <span className="atv-champ-lib">{lib}</span>
        <div className="atv-champ-val"><p className="atv-note atv-note-gauche" data-cv-sur-vinted="">{tr('cv.surVinted')}</p></div>
      </div>);
    if (c.options.length > 12) {
      const nom = choisis.map((x) => (c.options.find((o) => o.id === x) || {}).t).filter(Boolean).join(', ');
      return (
        <div key={c.code} className="atv-champ" data-atv-champ={'attr:' + c.code} data-cv-attr={c.code} data-cv-requis={c.requis ? '1' : '0'} data-cv-val={choisis.join(',')}>
          <span className="atv-champ-lib" id={id}>{lib}</span>
          <div className="atv-champ-val"><button type="button" className={'atv-choix' + (nom ? '' : ' is-vide')} onClick={() => setAttrOuvert(c.code)} aria-labelledby={id} data-cv-ouvrir={c.code}>
            <span className="atv-choix-val">{nom || sous}</span><Glyphe nom="chevron" taille={14}/></button></div>
        </div>);
    }
    return (
      <div key={c.code} className="atv-champ" data-atv-champ={'attr:' + c.code} data-cv-attr={c.code} data-cv-requis={c.requis ? '1' : '0'} data-cv-val={choisis.join(',')}>
        <span className="atv-champ-lib" id={id}>{lib}</span>
        <div className="atv-champ-val"><div className="atv-puces is-ligne" role={c.multi ? 'group' : 'radiogroup'} aria-labelledby={id}>
          {c.options.map((o) => { const oui = choisis.includes(o.id); return (
            <button key={o.id} type="button" role={c.multi ? undefined : 'radio'} aria-checked={c.multi ? undefined : oui} aria-pressed={c.multi ? oui : undefined} className={'atv-puce' + (oui ? ' is-choisie' : '')}
              onClick={() => poserAttr(c.code, c.multi ? (oui ? choisis.filter((x) => x !== o.id) : [...choisis, o.id].slice(0, c.max || 10)) : (oui && !c.requis ? [] : [o.id]))} data-cv-option={String(o.id)}>{o.t}</button>); })}
        </div>{!c.requis && !choisis.length ? <p className="atv-note atv-note-gauche">{tr('atv.facultatif')}</p> : null}</div>
      </div>);
  };
  const noteChamps = () => {
    if (!catExacte) return null;
    if (champsCat === undefined) return null;
    if (champsCat === null) return <p className="atv-note atv-note-gauche" data-cv-champs="pas-su">{tr('cv.champs.pasSu')}</p>;
    if (champsCat.jamais) return <p className="atv-note atv-note-gauche atv-geste-note" data-cv-champs="jamais">{tr('cv.champs.jamais')}</p>;
    return null;
  };
  const suggCategorie = () => {
    if (CV.feuilles && String(v.categorie || '').trim() && !catExacte) return chercherCategories(CV.feuilles, v.categorie, 8).map((f) => f.chemin);
    return catExacte ? [] : puces(M, 'categorie', v.categorie);
  };
  const ligne = (k, libelle, opts = {}) => {
    const sugg = opts.puces === false ? [] : k === 'categorie' ? suggCategorie() : puces(M, k, v[k], v.categorie);
    const inc = incertains.has(k);
    return (
      <div className={'atv-champ' + (inc ? ' is-incertain' : '')} data-atv-champ={k} data-atv-incertain={inc ? '1' : undefined}>
        <label className="atv-champ-lib" htmlFor={'atv-' + k}>{libelle}</label>
        <div className="atv-champ-val">
          {opts.long
            ? <textarea id={'atv-' + k} rows={4} value={v[k]} placeholder={descriptionRegle(v) || tr('atv.ph.description')} onChange={(e) => poser(k, e.target.value)}/>
            : <input id={'atv-' + k} value={v[k]} placeholder={k === 'titre' ? titreRegle(v) || tr('atv.choisir') : opts.facultatif ? tr('atv.facultatif') : tr('atv.choisir')} onChange={(e) => poser(k, e.target.value)} inputMode={k === 'taille' && /chaussure/.test(normCategorie(v.categorie)) ? 'decimal' : undefined} autoComplete="off" data-atv-saisie={k}/>}
          {inc ? <span className="atv-verifier" data-atv-a-verifier="">{tr('atv.aVerifier')}</span> : null}
          {sugg.length > 0 ? (
            <div className="atv-puces" role="group" aria-label={libelle}>
              {sugg.map((s) => <button key={s} type="button" className="atv-puce" onClick={() => poser(k, s)} data-atv-puce={k}>{s}</button>)}
            </div>) : null}
          {opts.note ? <p className="atv-note atv-note-gauche" data-atv-note={k}>{opts.note}</p> : null}
        </div>
      </div>
    );
  };
  // La taille : la GRILLE servie par Vinted pour cette catégorie — une de ses tailles, ou « pas de taille » ; pas encore lue
  // (l'extension la lit sur l'ordinateur, page « Vendre ») ⇒ saisie libre, que le dépôt reconnaîtra exactement ou demandera.
  const ligneTaille = () => {
    const g = catExacte ? CV.grilleDe(v.categorie) : null;
    const lib = tr('atv.champ.taille');
    if (g && g.sansTaille) return (
      <div className="atv-champ" data-atv-champ="taille" data-atv-taille="sans">
        <span className="atv-champ-lib">{lib}</span>
        <div className="atv-champ-val"><p className="atv-note atv-note-gauche atv-taille-sans">{tr('atv.taille.sans')}</p></div>
      </div>);
    if (g && Array.isArray(g.options) && g.options.length) return (
      <div className="atv-champ" data-atv-champ="taille" data-atv-taille="lue" data-atv-taille-n={g.options.length}>
        <span className="atv-champ-lib" id="atv-taille-lib">{lib}</span>
        <div className="atv-champ-val"><div className="atv-puces is-ligne" role="radiogroup" aria-labelledby="atv-taille-lib">
          {g.options.map((o) => { const oui = normCategorie(o.t) === normCategorie(v.taille); return (
            <button key={o.id + ':' + o.t} type="button" role="radio" aria-checked={oui} className={'atv-puce' + (oui ? ' is-choisie' : '')} onClick={() => poser('taille', o.t)} data-atv-taille-option={o.t}>{o.t}</button>); })}
        </div></div>
      </div>);
    const etat = catEtat === 'exacte' ? (g === undefined ? 'lecture' : 'pas-lue') : catEtat === 'hors' || catEtat === 'vide' ? 'categorie' : catEtat;
    return <div data-atv-taille={etat} style={{ display: 'contents' }}>{ligne('taille', lib, { note: etat === 'pas-lue' ? tr('atv.taille.pasLue') : etat === 'categorie' ? tr('atv.taille.categorie') : null })}</div>;
  };
  // (16 déc., fiche-sites) LA CATÉGORIE SE CHOISIT, ELLE NE S'ÉCRIT PLUS : une rangée qui ouvre l'arbre servi par Vinted (catégorie →
  // sous-catégorie → …, recherche dans tout l'arbre). Ses catégories récentes (des feuilles EXACTES du catalogue) restent en puces.
  const ligneCategorie = () => {
    const lib = tr('atv.champ.categorie');
    const recentes = !catExacte && CV.feuilles ? puces(M, 'categorie', '').filter((c) => CV.feuilleDe(c)).slice(0, 4) : [];
    return (
      <div data-atv-cat={catEtat} style={{ display: 'contents' }}>
        <div className="atv-champ" data-atv-champ="categorie">
          <span className="atv-champ-lib" id="atv-categorie-lib">{lib}</span>
          <div className="atv-champ-val">
            <button type="button" className={'atv-choix' + (v.categorie ? '' : ' is-vide')} onClick={() => setArbreOuvert(true)} aria-labelledby="atv-categorie-lib atv-categorie-val" data-atv-choisir="categorie">
              <span id="atv-categorie-val" className="atv-choix-val">{v.categorie ? String(v.categorie).replace(/\s*>\s*/g, ' › ') : tr('atv.choisir')}</span><Glyphe nom="chevron" taille={14}/>
            </button>
            {recentes.length ? <div className="atv-puces" role="group" aria-label={lib}>{recentes.map((c) => <button key={c} type="button" className="atv-puce" onClick={() => { const f = CV.feuilleDe(c); poser('categorie', f.chemin); setV((o) => ({ ...o, catalogId: String(f.id) })); }} data-atv-puce="categorie">{c}</button>)}</div> : null}
            {catEtat === 'hors' ? <p className="atv-note atv-note-gauche" data-atv-note="categorie">{tr('atv.cat.hors')}</p> : null}
            {catEtat === 'vide' ? <PropositionCategorie site="vinted" proposition={propCatV} onChoisir={(c) => choisirVinted(c.id)}/> : null}
          </div>
        </div>
      </div>);
  };
  // (16 déc., fiche-sites) L'état, les couleurs, la matière : un toucher dans la liste (plus rien à écrire). Une valeur posée
  // avant (l'IA, une ancienne fiche) qui n'est pas dans la liste reste montrée, choisie, pour qu'il la remplace d'un toucher.
  const lignePuces = (k, lib, options, { facultatif = false } = {}) => {
    const inc = incertains.has(k);
    const l = v[k] && !options.some((o) => normCategorie(o) === normCategorie(v[k])) ? [v[k], ...options] : options;
    return (
      <div className={'atv-champ' + (inc ? ' is-incertain' : '')} data-atv-champ={k} data-atv-incertain={inc ? '1' : undefined}>
        <span className="atv-champ-lib" id={'atv-' + k + '-lib'}>{lib}</span>
        <div className="atv-champ-val"><div className="atv-puces is-ligne" role="radiogroup" aria-labelledby={'atv-' + k + '-lib'}>
          {l.map((o) => { const oui = normCategorie(o) === normCategorie(v[k]); return (
            <button key={o} type="button" role="radio" aria-checked={oui} className={'atv-puce' + (oui ? ' is-choisie' : '')} onClick={() => poser(k, oui && facultatif ? '' : o)} data-atv-puce={k} data-atv-valeur={o}>{o}</button>); })}
        </div>
        {inc ? <span className="atv-verifier atv-verifier-puces" data-atv-a-verifier="">{tr('atv.aVerifier')}</span> : null}
        {facultatif && !v[k] ? <p className="atv-note atv-note-gauche">{tr('atv.facultatif')}</p> : null}</div>
      </div>);
  };
  // « Sur chaque site » : l'état de Vinted (la règle du dépôt, la grille de SA catégorie) et le premier champ qui manque.
  const nPh = (f0.depot && Array.isArray(f0.depot.photos) ? f0.depot.photos.length : 0) || (Array.isArray(f0.vignettes) ? f0.vignettes.length : 0) || (Array.isArray(f0.empreintes) ? f0.empreintes.length : 0) || 1;
  const ficheVue = { ...f0, titre: String(v.titre || '').trim() || titreRegle(v), description: String(v.description || '').trim() || descriptionRegle(v), categorie: v.categorie, marque: v.marque, taille: v.taille, etat: v.etat,
    couleurs: [v.couleur, v.couleur2].filter(Boolean), colis: v.colis };
  const mV = manquesDepot(ficheVue, nPh, 'publier', (catExacte && CV.grilleDe(v.categorie)) || null).manque;
  // (20 déc., catalogue-vinted) + ce que SA catégorie exige en plus (matière, classification…), nommé par Vinted.
  const mX = FV ? [...(FV.matiere && FV.matiere.requis && !String(v.matiere || '').trim() ? [FV.matiere] : []), ...FV.autres.filter((c) => c.requis && c.options.length && !((choixV.attributs || {})[c.code] || []).length)] : [];
  const mTous = [...mV, ...mX.map((c) => 'vinted:' + c.code)];
  const vintedEtat = { pret: !mTous.length, manque: mTous, nom: mV.length ? tr('atvp.champ.' + mV[0]) : mX.length ? (mX[0].nom || mX[0].code) : '', chemin: v.categorie ? String(v.categorie).replace(/\s*>\s*/g, ' › ') : '' };
  const versVinted = () => {
    const k = mV[0];
    if (!k || k === 'categorie') { setArbreOuvert(true); return; }
    const champ = k === 'couleurs' ? 'couleur' : k === 'vinted:material' ? 'matiere' : k.startsWith('vinted:') ? 'attr:' + k.slice(7) : k;
    try { const e = document.querySelector(`[data-atv-champ="${champ}"]`); if (e) { e.scrollIntoView({ block: 'center', behavior: 'smooth' }); const i = e.querySelector('input, textarea, button'); if (i) i.focus({ preventScroll: true }); } } catch (_) {}
  };
  const choisirVinted = (id) => {
    const c = arbreV && arbreV.arbre ? choixFeuille(arbreV.arbre, id, arbreV.at) : null;
    const vd = vintedDepuisChoix(c);
    if (!vd) return;
    poser('categorie', vd.categorie); setV((o) => ({ ...o, catalogId: vd.catalogId, choixVinted: o.choixVinted || {} }));   // (26 déc.) ce qu'il a déjà choisi reste en mémoire : `idsVintedFiche` n'envoie que ce que LA catégorie propose
    setArbreOuvert(false);
  };
  const titreSous = v.modele ? [v.modele, v.taille].filter(Boolean).join(' · ') : tr('atv.fiche.touche');
  return (
    <div className="atv-ecran atv-ecran-fiche" data-atv-ecran="fiche">
      <div className="atv-defile">
        <Tete onFermer={onFermer} tirets={ordinateur ? 0 : 4}/>
        <Titre titre={ordinateur ? tr('atv.nouvelArticle') : tr('atv.fiche')} sous={ordinateur ? null : titreSous}
          actions={ordinateur ? <Tirets n={4}/> : null}/>
        <div className={ordinateur ? 'atv-fiche-cols' : ''}>
          {ordinateur ? <div className="atv-fiche-photo">{photo ? <img src={photo} alt=""/> : null}{f0.numero ? <span className="atv-fiche-marquees"><Glyphe nom="check" taille={12}/>{tr('atv.marqueesCourt')}</span> : null}</div> : null}
          <div className="atv-fiche-champs">
            {iaLa ? (
              <div className="atv-ia" data-atv-ia={ia.etat} data-atv-ia-image={ia.image ? '1' : '0'}>
                <p className="atv-ia-ligne"><Glyphe nom="spark" taille={12}/>{ia.travail ? tr('atv.ia.remplit', { nav: motsNavigateur().nom }) : ia.image ? tr('atv.ia.lit', { nav: motsNavigateur().nom }) : tr('atv.ia.texteSeul')}</p>
                <div className="atv-ia-saisie">
                  <input value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={tr('atv.ia.ph')} aria-label={tr('atv.ia.ph')} data-atv-ia-texte=""/>
                  <Pilule onClick={lancerIA} desactive={ia.travail} icone={<Glyphe nom="spark" taille={14}/>} attrs={{ 'data-atv-ia-remplir': '' }}>{tr('atv.ia.remplir')}</Pilule>
                </div>
                <IaClair lieu="annonce"/>
                {ia.dit ? <p className="atv-dit" role="status">{ia.dit}</p> : null}
              </div>) : ordinateur && ia.etat === 'absente' && iaHorsOffreIci() ? (
              <div className="atv-ia" data-atv-ia="hors-offre"><BoutonIaHorsOffre ecran="atelier"/></div>) : null}
            {!ordinateur ? (
              <div className="atv-mini-bande" aria-hidden="true">{(f0.vignettes || []).slice(0, 6).map((s) => <Vignette key={String(s).slice(-48)} src={s}/>)}</div>) : null}
            <div className="atv-carte atv-champs">
              {ligne('marque', tr('atv.champ.marque'))}
              {ligneMarqueVinted()}
              {ligne('modele', tr('atv.champ.modele'))}
              {ligne('titre', tr('atv.champ.titre'), { puces: false })}
              {ligneCategorie()}
              <div data-cv-schema={FV ? 'lu' : champsCat && champsCat.jamais ? 'jamais' : champsCat === null ? 'pas-su' : ''} data-cv-codes={FV && champsCat ? champsCat.champs.map((c) => c.code).join(',') : ''} style={{ display: 'contents' }}>
              {noteChamps()}
              {/* (26 déc.) DANS L'ORDRE DE VINTED, et seulement SES champs ; pas encore lus ⇒ marque, état, couleur (jamais une liste devinée). */}
              {/* Champs pas encore lus : SA taille reste saisissable (son texte, ses tailles récentes), comme avant — rien n'est deviné. */}
              {!FV ? ligneTaille() : null}
              {formulaireCategorie(FV ? champsCat.champs : null).champs.map((c) => (
                <React.Fragment key={c.cle}>{c.cle === 'taille' ? ligneTaille()
                  : c.cle === 'etat' ? lignePuces('etat', tr('atv.champ.etat'), c.options.length ? c.options.map((o) => o.t) : ETATS_DEPOT.slice())
                  : c.cle === 'couleur' ? <>{lignePuces('couleur', tr('atv.champ.couleur'), optionsCouleur)}{lignePuces('couleur2', tr('atv.champ.couleur2'), optionsCouleur.filter((x) => x !== v.couleur), { facultatif: true })}</>
                  : c.cle === 'matiere' ? lignePuces('matiere', c.nom || tr('atv.champ.matiere'), c.options.map((o) => o.t), { facultatif: !c.requis })
                  : c.cle === 'mesures' ? <MesuresCategorie proposees={formulaireCategorie(champsCat.champs).mesures} valeur={v.mesuresCm} requis={c.requis} onChange={(m) => setV((o) => ({ ...o, mesuresCm: m }))}/>
                  : c.cle.startsWith('attr:') ? ligneAttribut(c) : null}</React.Fragment>))}
              {/* … et la matière, facultative : la fiche complète reste enregistrable avant la première lecture de Vinted. */}
              {!FV ? lignePuces('matiere', tr('atv.champ.matiere'), MATIERES_BASE, { facultatif: true }) : null}
              </div>
              <div className="atv-champ" data-atv-champ="colis">
                <span className="atv-champ-lib" id="atv-colis-lib">{tr('atv.champ.colis')}</span>
                <div className="atv-champ-val"><div className="atv-puces is-ligne" role="radiogroup" aria-labelledby="atv-colis-lib">
                  {Object.keys(COLIS_DEPOT).map((c) => <button key={c} type="button" role="radio" aria-checked={v.colis === c} className={'atv-puce' + (v.colis === c ? ' is-choisie' : '')} onClick={() => poser('colis', c)} data-atv-colis={c}>{tr('atvp.colis.' + c)}</button>)}
                </div></div>
              </div>
              {ligne('description', tr('atv.champ.description'), { long: true, puces: false })}
            </div>
            <SectionSites M={M} article={articleIA} sites={v.sites} onSites={(site, part) => setV((o) => ({ ...o, sites: { ...(o.sites || {}), [site]: part } }))} vinted={vintedEtat} onVinted={versVinted}/>
            {dit ? <p className="atv-dit" role="status">{dit}</p> : null}
          </div>
        </div>
      </div>
      <div className="atv-pied"><Pilule plein onClick={enregistrer} attrs={{ 'data-atv-continuer': 'fiche' }}>{tr('atv.continuer')}</Pilule></div>
      {feuilleMarques ? <FeuilleMarques M={M} etat={marquesV} ajouter={ajouterMarques} choisie={marqueV ? marqueV.id : 0} depart={v.marque || ''} onFermer={() => setFeuilleMarques(false)}
        onChoisir={(x) => { setV((o) => ({ ...o, marque: x.t, choixVinted: { ...(o.choixVinted || {}), brand_id: Number(x.id), brand: x.t } })); setFeuilleMarques(false); }}/> : null}
      {attrOuvert && FV ? (() => { const c = FV.autres.find((x) => x.code === attrOuvert); if (!c) return null; const ch = ((choixV.attributs || {})[c.code] || []).map(String); return (
        <FeuilleValeurs quoi={'vinted:' + c.code} titre={c.nom || c.code} sous={'Vinted' + (c.requis ? ' · ' + tr('fs.obligatoire') : '')} valeurs={c.options.map((o) => ({ v: String(o.id), t: o.t }))} choisie={ch[0] || ''} facultatif={!c.requis}
          onChoisir={(x) => { poserAttr(c.code, x ? [Number(x)] : []); setAttrOuvert(''); }} onFermer={() => setAttrOuvert('')}/>); })() : null}
      {arbreOuvert ? <FeuilleArbre site="vinted" etat={arbreV} choisi={catExacte && arbreV && arbreV.arbre ? choixFeuille(arbreV.arbre, String(catExacte.id), arbreV.at) : null} onChoisir={choisirVinted} onFermer={() => setArbreOuvert(false)} onReessayer={relireArbreV}/> : null}
      {ia.guide ? (
        <div className="atv-feuille-couche atv-centre" data-atv-ia-guide="">
          <div className="atv-voile" aria-hidden="true"/>
          <div className="atv-guide" role="dialog" aria-modal="true" aria-labelledby="atv-guide-t">
            <span className="atv-guide-ic"><Glyphe nom="spark" taille={20}/></span>
            <h3 id="atv-guide-t">{tr('atv.ia.guide.titre')}</h3>
            <p className="atv-sous">{tr('atv.ia.guide.sous')}</p>
            <p className="atv-lab">{tr('atv.ia.guide.remplit')}</p>
            <div className="atv-puces">{['marque', 'modele', 'taille', 'etat', 'couleur', 'description'].map((k) => <span key={k} className="atv-puce is-statique">{tr('atv.champ.' + k)}</span>)}</div>
            <div className="atv-liste atv-liste-guide">
              <div className="atv-ligne"><span className="atv-ligne-ic"><Glyphe nom="pencil" taille={14}/></span><span className="atv-ligne-txt"><b>{tr('atv.ia.guide.relis')}</b><small>{tr('atv.ia.guide.relisSous')}</small></span></div>
              <div className="atv-ligne"><span className="atv-ligne-ic"><Glyphe nom="save" taille={14}/></span><span className="atv-ligne-txt"><b>{ia.etat === 'disponible' ? tr('atv.ia.guide.prete', { nav: motsNavigateur().nom }) : tr('atv.ia.guide.telecharge', { nav: motsNavigateur().nom })}</b><small>{ia.image ? tr('atv.ia.guide.horsLigne') : tr('atv.ia.texteSeul')}</small></span></div>
            </div>
            <Pilule plein onClick={lancerIA} icone={<Glyphe nom="spark" taille={14}/>} attrs={{ 'data-atv-ia-activer': '' }}>{tr('atv.ia.activer')}</Pilule>
            <button type="button" className="atv-lien" onClick={plusTard} data-atv-ia-plus-tard="">{tr('atv.ia.plusTard')}</button>
          </div>
        </div>) : null}
    </div>
  );
}

// ── L'ATELIER ───────────────────────────────────────────────────────────────────────────────────────────────────────
export default function AtelierVente({ M, ouverte, onFermer, depart = null }) {
  const ordinateur = useOrdinateur();
  const [etape, setEtape] = React.useState('photos');
  const [photos, setPhotos] = React.useState([]);          // [{ cle, source, apercu, etat, img, empreinte, heure, signature }]
  const refPhotos = React.useRef([]); refPhotos.current = photos;
  const [choisie, setChoisie] = React.useState('');
  const [importer, setImporter] = React.useState(false);
  const [cree, setCree] = React.useState(null);              // { fiche, numero, finales, marquees }
  const [marque, setMarque] = React.useState({ fait: 0, total: 0 });
  const [sortie, setSortie] = React.useState('');            // '' | 'partage' | 'telecharge' | 'annule' | 'rate'
  const [paquets, setPaquets] = React.useState([]);
  const [tri, setTri] = React.useState({ lus: 0, total: 0 });
  const [deplacer, setDeplacer] = React.useState(null);      // la clé de la photo touchée (V8)
  const [creation, setCreation] = React.useState({ fait: 0, total: 0 });
  const [creees, setCreees] = React.useState([]);            // [{ fiche, n, couv }]
  const [ficheOuverte, setFicheOuverte] = React.useState(null);   // la fiche à remplir (et d'où l'on vient)
  // (15 déc., publier-prepare-robot) L'article en préparation (l'écran « fiche ») est noté par SON id : un rechargement le
  // rouvre (src/reprise/, App.jsx `HoteAtelierVente`) ; fermé, il est oublié. Rien n'est rejoué, rien n'est deviné.
  useFeuilleReprise('atelier-article', ouverte && etape === 'fiche' && ficheOuverte && ficheOuverte.fiche && ficheOuverte.fiche.id ? { id: String(ficheOuverte.fiche.id) } : null);
  const [raison, setRaison] = React.useState('');
  const [glisseVers, setGlisseVers] = React.useState('');    // (ordinateur) le paquet survolé pendant un glisser
  // (11 déc., studio-photo-11dec) le viseur, la feuille « Enregistrer », les photos filigranées au fil des poses (la gravure).
  const [viseur, setViseur] = React.useState(false);
  const [feuilleEnr, setFeuilleEnr] = React.useState(false);
  const [raisonEnr, setRaisonEnr] = React.useState('');
  const [poses, setPoses] = React.useState([]);
  const [repris, setRepris] = React.useState(0);             // le nombre de photos reprises de la dernière séance (app fermée)
  const urls = React.useRef(new Set());
  const file = React.useRef([]); const tourne = React.useRef(false); const finAnalyse = React.useRef(null);
  const refBoite = React.useRef(null);
  // (17 déc., studio-suite) La SÉANCE : « Plus tard » ou le retour de la fiche remettent l'accueil du studio ; le rangement des photos
  // encore en cours d'un article (le retour de `creerArticleEnAttente`) ne touche plus l'écran d'une séance passée.
  const seance = React.useRef(0);
  const vigLocales = React.useRef({});
  const [champVise, setChampVise] = React.useState('');

  const libererTout = () => { for (const u of urls.current) { try { URL.revokeObjectURL(u); } catch (_) {} } urls.current.clear(); };
  const vider = () => { seance.current += 1; setChampVise(''); libererTout(); file.current = []; setViseur(false); setFeuilleEnr(false); setRaisonEnr(''); setPoses([]); setRepris(0); setEtape('photos'); setPhotos([]); refPhotos.current = []; setChoisie(''); setCree(null); setMarque({ fait: 0, total: 0 }); setSortie(''); setPaquets([]); setTri({ lus: 0, total: 0 }); setDeplacer(null); setCreation({ fait: 0, total: 0 }); setCreees([]); setFicheOuverte(null); setRaison(''); setImporter(false); };
  React.useEffect(() => { if (!ouverte) vider(); }, [ouverte]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => libererTout(), []);

  // La mise au format (1200 px, JPEG, empreinte) — une photo après l'autre, en mémoire seulement : rien n'est écrit.
  const analyser = () => { if (tourne.current) return finAnalyse.current; tourne.current = true; finAnalyse.current = (async () => {
    try {
      const { preparerPhoto } = await import('../enAttente/photos.js');
      while (file.current.length) {
        const cle = file.current.shift();
        const p = refPhotos.current.find((x) => x.cle === cle); if (!p) continue;
        let r = null; try { r = await preparerPhoto(p.source); } catch (_) { r = null; }
        const maj = (x) => (x.cle !== cle ? x : r ? { ...x, etat: 'pret', img: r.img, empreinte: r.empreinte } : { ...x, etat: 'erreur' });
        refPhotos.current = refPhotos.current.map(maj); setPhotos((o) => o.map(maj));
      }
    } finally { tourne.current = false; }
  })(); return finAnalyse.current; };

  const ajouter = async (liste, { unArticle = false } = {}) => {
    const fichiers = [...(liste || [])].filter((f) => estImage(f) || (f instanceof Blob && /^image\//.test(f.type || '')));
    if (!fichiers.length) return;
    setRaison('');
    const neuves = fichiers.map((f) => { const u = URL.createObjectURL(f); urls.current.add(u); return { cle: nouvelleCle(), source: f, apercu: u, etat: 'file', img: '', empreinte: null, heure: null, signature: null }; });
    const avant = refPhotos.current.length;
    refPhotos.current = [...refPhotos.current, ...neuves]; setPhotos(refPhotos.current);
    if (!avant) setChoisie(neuves[0].cle);
    file.current.push(...neuves.map((p) => p.cle));
    // Plusieurs photos d'un coup dans un atelier vide : le TRI (heure + ressemblance). Une seule paire ⇒ la bande, telle quelle.
    if (!unArticle && !avant && neuves.length >= 2 && etape === 'photos') {
      setEtape('tri'); setTri({ lus: 0, total: neuves.length });
      const indices = {};
      for (let i = 0; i < neuves.length; i++) {
        indices[neuves[i].cle] = await lireIndices(neuves[i].source);
        if (i % 4 === 3 || i === neuves.length - 1) {
          setTri({ lus: i + 1, total: neuves.length });
          setPaquets(regrouper(neuves.slice(0, i + 1).map((p) => ({ cle: p.cle, ...indices[p.cle] }))));
        }
      }
      const maj = (x) => (indices[x.cle] ? { ...x, ...indices[x.cle] } : x);
      refPhotos.current = refPhotos.current.map(maj); setPhotos(refPhotos.current);
      const pq = regrouper(neuves.map((p) => ({ cle: p.cle, ...indices[p.cle] })));
      if (pq.length <= 1) { setPaquets([]); setEtape('photos'); } else { setPaquets(pq); setEtape('paquets'); }
    }
    analyser();
  };

  // « Depuis mes photos » du « + » : les photos arrivent avec l'ouverture (une fois).
  const vus = React.useRef(null);
  React.useEffect(() => { if (ouverte && depart && Array.isArray(depart.fichiers) && depart.fichiers.length && vus.current !== depart.fichiers) { vus.current = depart.fichiers; ajouter(depart.fichiers); } }, [ouverte, depart]); // eslint-disable-line react-hooks/exhaustive-deps
  // (11 déc., studio-photo) L'appareil de VRM s'ouvre tout de suite (« + » → Photos) ; sinon l'appareil du téléphone reste.
  React.useEffect(() => { if (ouverte && depart && depart.appareil && cameraPossible()) setViseur(true); }, [ouverte, depart]);
  // La REPRISE : les photos d'une séance interrompue (app fermée) reviennent dans le studio, telles quelles.
  React.useEffect(() => {
    if (!ouverte || (depart && (depart.fichiers || depart.ficheId || depart.publier || depart.articles))) return undefined;
    let vivant = true;
    lirePrises().then((l) => { if (vivant && Array.isArray(l) && l.length && !refPhotos.current.length) { setRepris(l.length); ajouter(l.map((x) => x.blob), { unArticle: true }); } }, () => {});
    return () => { vivant = false; };
  }, [ouverte]); // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { if (ouverte && etape === 'photos') garderPrises(photos.map((p) => ({ cle: p.cle, blob: p.source }))); }, [photos, etape, ouverte]);
  // « Publier » (le « + ») : il CHOISIT un dossier enregistré ; la fiche se remplit là, et seulement là.
  React.useEffect(() => { if (ouverte && depart && depart.publier) setEtape('dossiers'); }, [ouverte, depart]);
  // (14 déc., filigrane-dossiers) « Mes articles » (le « + ») : les dossiers du studio, par article, et où chacun est publié.
  React.useEffect(() => { if (ouverte && depart && depart.articles) setEtape('articles'); }, [ouverte, depart]);
  // « Remplir » d'une fiche déjà créée.
  React.useEffect(() => {
    if (!ouverte || !depart || !depart.ficheId || !M || depart.articles) return;   // (14 déc.) « Voir le dossier » : Mes articles, la rangée amenée en vue
    const f = (M.load('vrm_fiches_neuves', {}) || {})[depart.ficheId];
    if (f && (depart.vue === 'publication' || depart.vue === 'ou-vendre')) { setCree({ fiche: f, numero: f.numero, finales: [], marquees: !!f.marquees, photosOk: true }); setEtape(depart.vue === 'publication' ? 'publication' : 'fin'); return; }   // (9 déc.) la reprise d'une publication
    // (14 déc., publier-article) « Publier » d'un article pas encore posté : la fiche COMPLÈTE (ses photos du dossier), puis « Où vendre ».
    if (f && depart.vue === 'publier') {
      setCree({ fiche: f, numero: f.numero, finales: [], marquees: !!f.marquees, photosOk: true });
      setFicheOuverte({ fiche: f, photo: '', retour: 'fin' }); setEtape('fiche');
      import('../studioPhoto.js').then((m) => m.lireStudioTout(M.STUDIO_BASE, M.cleNum(f.numero))).then((x) => {
        const finales = x && Array.isArray(x.photos) ? x.photos.map((p) => p && p.img).filter((u) => typeof u === 'string') : [];
        if (!finales.length) return;
        setCree((c) => (c && c.fiche && c.fiche.id === f.id ? { ...c, finales } : c));
        setFicheOuverte((o) => (o && o.fiche && o.fiche.id === f.id ? { ...o, fiche: { ...o.fiche, vignettes: finales }, photo: finales[0] } : o));
      }, () => {});
      return;
    }
    if (f) { setFicheOuverte({ fiche: f, photo: '', retour: 'fermer' }); setEtape('fiche'); }
  }, [ouverte, depart, M]);
  // (15 déc., publier-prepare-robot) « Il manque : la taille » : la fiche s'ouvre SUR ce champ (amené en vue, le curseur dedans).
  React.useEffect(() => {
    const k = ouverte && depart && depart.ficheId ? String(depart.champ || '') : '';
    if (!k) return undefined;
    const t = setTimeout(() => { try {
      const el = document.querySelector(`[data-atv-champ="${k === 'couleurs' ? 'couleur' : k}"]`) || document.querySelector(`[data-atv-champ^="${k}"]`) || document.querySelector(`[data-atvp-${k}]`);
      if (!el) return; el.scrollIntoView({ block: 'center' }); el.setAttribute('data-atv-vise', '');
      const c = el.querySelector('input, select, textarea, button'); if (c) c.focus({ preventScroll: true });
    } catch (_) {} }, 450);
    return () => clearTimeout(t);
  }, [ouverte, depart]);

  React.useEffect(() => {
    if (!ouverte || etape !== 'fiche' || !champVise) return undefined;
    const k = champVise;
    const t = setTimeout(() => { try {
      const el = document.querySelector(`[data-atv-champ="${k === 'couleurs' ? 'couleur' : k}"]`) || document.querySelector(`[data-atv-champ^="${k}"]`);
      if (!el) return; el.scrollIntoView({ block: 'center' }); el.setAttribute('data-atv-vise', '');
    } catch (_) {} }, 350);
    return () => clearTimeout(t);
  }, [ouverte, etape, champVise]);

  const ranger = (de, vers) => setPhotos((o) => { const l = o.slice(); const [x] = l.splice(de, 1); l.splice(vers, 0, x); refPhotos.current = l; return l; });
  // (10 déc., plus-photos) Une photo ratée se relance d'un toucher ; « Reprendre » remplace la photo montrée À SA PLACE (même rang,
  // la couverture reste la couverture). Rien n'est écrit : la mise au format reste en mémoire, comme à l'ajout.
  const reessayer = (cle) => {
    const maj = (x) => (x.cle === cle ? { ...x, etat: 'file' } : x);
    refPhotos.current = refPhotos.current.map(maj); setPhotos((o) => o.map(maj));
    if (!file.current.includes(cle)) file.current.push(cle);
    analyser();
  };
  const remplacer = (cle, liste) => {
    const f = [...(liste || [])].filter(estImage)[0]; if (!f) return;
    const u = URL.createObjectURL(f); urls.current.add(u);
    const neuve = { cle: nouvelleCle(), source: f, apercu: u, etat: 'file', img: '', empreinte: null, heure: null, signature: null };
    refPhotos.current = refPhotos.current.map((x) => (x.cle === cle ? neuve : x)); setPhotos(refPhotos.current);
    setChoisie(neuve.cle); file.current.push(neuve.cle); analyser();
  };
  const retirer = (cle) => setPhotos((o) => { const l = o.filter((p) => p.cle !== cle); refPhotos.current = l; if (choisie === cle) setChoisie(l[0] ? l[0].cle : ''); return l; });

  // « Enregistrer » (11 déc., studio-photo-11dec) : la feuille (N° par VRM ou par lui, note facultative), puis SON geste réserve
  // le N° (ou pose le sien), pose le filigrane photo par photo — la GRAVURE suit chaque vraie pose — et range le dossier.
  const continuerPhotos = () => { setRaison(''); setRaisonEnr(''); setFeuilleEnr(true); };
  const enregistrerDossier = async ({ numeroSaisi = '', note = '' } = {}) => {
    setRaisonEnr('');
    try { await analyser(); } catch (_) {}
    if (refPhotos.current.some((p) => p.etat === 'erreur')) { setFeuilleEnr(false); setRaison(tr('atv.photoAReprendre')); return; }
    const prets = refPhotos.current.filter((p) => p.etat === 'pret');
    const marquer = marquerActif(M);
    setFeuilleEnr(false); setPoses([]); setCree(null);
    setEtape('marquage'); setMarque({ fait: 0, total: prets.length, numero: numeroSaisi || '' });
    const s0 = seance.current;
    // (17 déc., studio-suite) `surFiche` : la fiche existe (N° réservé, marque posée) ⇒ la suite se montre TOUT DE SUITE ; le
    // rangement des photos continue (`envoi`) et son issue arrive avec le retour. Une séance passée (« Plus tard ») n'est plus touchée.
    const poser = (r, enCours) => {
      if (seance.current !== s0 || !r || !r.fiche) return;
      const finales = Array.isArray(r.finales) && r.finales.length ? r.finales : prets.map((p) => p.img);
      const marquees = !!r.fiche.marquees;
      PHOTOS_SEANCE.set(String(r.fiche.id), finales);
      if (finales[0]) vigLocales.current[M.cleNum(r.numero)] = finales[0];
      setMarque({ fait: marquees ? finales.length : 0, total: finales.length, numero: r.numero });
      setCree((c) => (c && c.fiche && c.fiche.id === r.fiche.id
        ? { ...c, fiche: { ...r.fiche, ...c.fiche, ...(r.fiche.registre ? { registre: r.fiche.registre } : {}), ...(r.fiche.numeroPar ? { numeroPar: r.fiche.numeroPar } : {}) }, finales, photosOk: enCours ? c.photosOk : r.photosOk !== false, envoi: enCours }
        : { fiche: r.fiche, numero: r.numero, finales, marquees, marquer, photosOk: enCours ? true : r.photosOk !== false, envoi: enCours }));
      effacerPrises();
      // Sans filigrane (SON réglage « Marquer mes photos » éteint) : aucune gravure à montrer — jamais une animation d'une marque absente.
      if (!marquees) setEtape((e) => (e === 'marquage' ? 'marquees' : e));
    };
    const r = await M.creerArticleEnAttente({ titre: '', marque: '', description: note, numeroSaisi, photos: prets.map((p) => p.img), empreintes: prets.map((p) => p.empreinte).filter(Boolean),
      marquer, photosDe: () => null, atelier: 'article', surMarque: (fait, total, img, numero) => { if (seance.current !== s0) return; setMarque({ fait, total, numero }); if (typeof img === 'string') setPoses((l) => [...l, img]); },
      surFiche: (x) => poser(x, true) });
    if (seance.current !== s0) return;
    if (!r || !r.ok) { setEtape('photos'); setRaisonEnr(tr('ea.refus.' + ((r && r.raison) || 'numeros'))); setFeuilleEnr(true); return; }
    poser(r, false);
  };
  // (17 déc., studio-suite) Ouvrir la FICHE d'un article (« Préparer l'annonce », une rangée « En préparation ») ; le retour ramène
  // à l'accueil du studio, où il le retrouve. `champ` : ce qui manque, amené en vue.
  const ouvrirFiche = (f, finales, { champ = '', garder = false } = {}) => {
    if (!garder) setCree({ fiche: f, numero: f.numero, finales, marquees: !!f.marquees, photosOk: true });
    setFicheOuverte({ fiche: { ...f, vignettes: finales }, photo: finales[0] || '', retour: 'studio' });
    setChampVise(champ); setEtape('fiche');
  };
  const preparer = () => {
    if (!cree || !cree.fiche) return;
    const f = ((typeof M.chargerPublie === 'function' ? M.chargerPublie : M.load)('vrm_fiches_neuves', {}) || {})[cree.fiche.id] || cree.fiche;
    ouvrirFiche({ ...cree.fiche, ...f }, cree.finales, { garder: true });
  };
  const reprendre = async (x) => {
    const f = x && x.fiche; if (!f) return;
    let finales = PHOTOS_SEANCE.get(String(f.id)) || [];
    if (!finales.length) {
      try { const { lireStudioTout } = await import('../studioPhoto.js'); const lu = M.STUDIO_BASE ? await lireStudioTout(M.STUDIO_BASE, M.cleNum(f.numero)) : null; finales = lu && Array.isArray(lu.photos) ? lu.photos.map((p) => p && p.img).filter((u) => typeof u === 'string') : []; } catch (_) { finales = []; }
    }
    // « Prête » (ou seul le prix manque : il se pose dans « Où vendre ») ⇒ « Où vendre », là où il s'était arrêté. Sinon la fiche, sur ce qui manque.
    if (x.prete || x.manque === 'prix') { setCree({ fiche: f, numero: f.numero, finales, marquees: !!f.marquees, photosOk: true }); setEtape('fin'); return; }
    ouvrirFiche(f, finales, { champ: x.manque === 'photos' ? '' : x.manque });
  };
  const enregistrerGalerie = async () => {
    if (!cree) return;
    // (12 déc., studio-qualite) Chaque photo qui sort porte la marque de SA fiche, relue (src/sortieMarquee.js) ; ratée ⇒ rien ne sort, dit.
    const { sortirPhotosMarquees } = await import('../enAttente/photos.js');
    const r = await sortirPhotosMarquees(M, cree.finales, cree.numero, 'N' + cree.numero);
    if (r.sortie === 'sansMarque') { setSortie('sansMarque'); return; }
    const x = r.sortie;
    setSortie(x || 'rate');
    if (x === 'partage' || x === 'telecharge') setEtape('galerie');
  };

  // ── LE TRI : Valider ⇒ N fiches (une par paquet), dans l'ordre, chacune son N° ─────────────────────────────────────
  const valider = async () => {
    const liste = paquets.slice();
    setEtape('creation'); setCreation({ fait: 0, total: liste.length });
    try { await analyser(); } catch (_) {}
    const marquer = marquerActif(M);
    const faites = [];
    for (let i = 0; i < liste.length; i++) {
      const prets = liste[i].photos.map((k) => refPhotos.current.find((p) => p.cle === k)).filter((p) => p && p.etat === 'pret');
      if (!prets.length) { setCreation({ fait: i + 1, total: liste.length }); continue; }
      const r = await M.creerArticleEnAttente({ titre: '', marque: '', description: '', photos: prets.map((p) => p.img), empreintes: prets.map((p) => p.empreinte).filter(Boolean), marquer, photosDe: () => null, atelier: 'vrac' });
      if (!r || !r.ok) { setRaison(tr('ea.refus.' + ((r && r.raison) || 'numeros'))); break; }
      faites.push({ fiche: r.fiche, n: prets.length, couv: (r.finales && r.finales[0]) || prets[0].img, vignettes: (r.finales || prets.map((p) => p.img)).slice(0, 6) });
      setCreation({ fait: i + 1, total: liste.length });
    }
    setCreees(faites);
    setEtape('creees');
  };

  const fermer = () => { if (onFermer) onFermer(); };
  const clavier = (e) => {
    if (e.key === 'Escape' && !retourDisponible()) { e.stopPropagation(); if (deplacer) setDeplacer(null); else if (importer) setImporter(false); else fermer(); return; }
    if (e.key !== 'Tab' || ordinateur) return;   // (20 déc.) à l'ordinateur, une page à côté de la barre latérale : Tab n'est pas piégé
    const f = focusables(refBoite.current); if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  };
  React.useEffect(() => { if (ouverte && refBoite.current) { try { refBoite.current.focus({ preventScroll: true }); } catch (_) {} } }, [ouverte]);
  // (20 déc., autre-site — Julien, à l'ordinateur : « je peux plus appuyer nulle part, sauf sur Continuer… ») L'atelier se posait en
  // fenêtre MODALE (`aria-modal`, portail hors de la coque) : src/natif/fondInerte.js rendait TOUTE la coque inerte — la barre
  // latérale, pourtant visible à côté (la couche commence après elle), ne répondait plus. À l'ordinateur, l'atelier est une PAGE à
  // côté de la barre latérale : pas modale ; un toucher sur la barre latérale mène à son écran et range l'atelier (l'article en
  // préparation reste « En préparation », ses photos rangées). Au téléphone, rien ne change (feuille plein écran, FermeAuRetour).
  React.useEffect(() => {
    if (!ouverte || !ordinateur) return undefined;
    const f = (e) => { const t = e.target; try { if (t && t.closest && t.closest('[data-rail-natif]')) setTimeout(() => fermer(), 0); } catch (_) {} };
    document.addEventListener('click', f, true);
    return () => document.removeEventListener('click', f, true);
  }, [ouverte, ordinateur]);   // eslint-disable-line react-hooks/exhaustive-deps

  if (!ouverte || !M) return null;
  const cible = portailNatif(); if (!cible) return null;
  const vue = photos.find((p) => p.cle === choisie) || photos[0] || null;
  const n = photos.length;
  let corps = null;

  // L'ARTICLE en haut de chaque écran du studio : son N° (ou « N° à l'enregistrement »), et ce qu'il deviendra.
  const etiquette = cree && cree.numero ? tr('stu.numeroN', { n: cree.numero }) : tr('stu.nouvel');
  const ouvrirViseur = () => { if (cameraPossible()) setViseur(true); };
  // (23 déc., créer-une-annonce) Les photos prises ⇒ « Créer une nouvelle annonce » : elles partent dans la création (le robot remplit),
  // la séance du Studio est rangée (rien en double).
  const creerAnnonce = () => {
    const l = refPhotos.current.map((p) => p && p.source).filter(Boolean); if (!l.length) return;
    try { effacerPrises(); } catch (_) {}
    fermer(); setTimeout(() => ouvrirPreparerPhotos({ fichiers: l }), 0);
  };
  // Un dossier enregistré ⇒ SA fiche (« Publier »).
  const choisirDossier = async (f) => {
    setRaison('');
    let finales = [];
    try { const { lireStudioTout } = await import('../studioPhoto.js'); const x = await lireStudioTout(M.STUDIO_BASE, M.cleNum(f.numero)); finales = x && Array.isArray(x.photos) ? x.photos.map((p) => p && p.img).filter((u) => typeof u === 'string') : []; } catch (_) { finales = []; }
    setCree({ fiche: f, numero: f.numero, finales, marquees: !!f.marquees, photosOk: true });
    setFicheOuverte({ fiche: { ...f, vignettes: finales }, photo: finales[0] || '', retour: 'fin' }); setEtape('fiche');
  };
  if (etape === 'photos') {
    const nPretes = photos.filter((p) => p.etat === 'pret').length;
    const sous = !n ? tr('stu.videSous') : nPretes < n && photos.some((p) => p.etat === 'file') ? tr('atv.prete', { n: nPretes, t: n }) : n === 1 ? tr('atv.uneSous') : tr('atv.plusieursSous', { n });
    const appareilBouton = (plein) => (cameraPossible()
      ? <Pilule plein={plein} onClick={ouvrirViseur} icone={<Glyphe nom="camera" taille={16}/>} attrs={{ 'data-atv-photo-bouton': '', 'data-stu-ouvrir': '' }}>{tr('stu.appareil')}</Pilule>
      : <BoutonFichier appareil plein={plein} onFichiers={(l) => ajouter(l, { unArticle: true })} attrs={{ 'data-atv-photo-bouton': '' }}><Glyphe nom="camera" taille={16}/>{tr('atv.photo')}</BoutonFichier>);
    const enregistrer = <Pilule plein onClick={continuerPhotos} icone={<Glyphe nom="save" taille={16}/>} attrs={{ 'data-atv-continuer': 'photos', 'data-stu-enregistrer-bouton': '' }}>{tr('stu.enregistrerN', { n })}</Pilule>;
    corps = (
      <div className="atv-ecran stu-ecran" data-atv-ecran="photos" data-atv-n={String(n)}>
        <div className="atv-defile">
          <Tete onFermer={fermer} droite={<span className="stu-puce-article" data-stu-article-tete="">{etiquette}</span>}/>
          <Titre titre={tr('stu.titre')} sous={sous} actions={ordinateur && n >= 1 ? enregistrer : null}/>
          {/* (23 déc., Julien : « Studio n'apparaît que quand je fais Annuler ») Le Studio s'ouvre D'ABORD (jamais l'appareil seul) :
              en haut, deux gestes clairs — « Prendre des photos », « Importer de la galerie » — et, dès qu'il y a des photos,
              « Créer une nouvelle annonce » avec elles (la création, src/enAttente/EnAttente.jsx). */}
          <div className="stu-gestes" data-stu-gestes="">
            {/* (28 déc., finitions) Au téléphone, studio vide : la grande case EST « Prendre les photos » (un vrai bouton, plus bas) ;
                la pilule du haut n'est pas répétée — UNE entrée vers l'appareil (banc studio-qualite). */}
            {!n && !ordinateur ? null : cameraPossible() ? <Pilule onClick={ouvrirViseur} icone={<Glyphe nom="camera" taille={16}/>} attrs={{ 'data-stu-geste': 'prendre' }}>{tr('na.src.prendre')}</Pilule>
              : <BoutonFichier appareil onFichiers={(l) => ajouter(l, { unArticle: true })} attrs={{ 'data-stu-geste': 'prendre' }}><Glyphe nom="camera" taille={16}/>{tr('na.src.prendre')}</BoutonFichier>}
            <BoutonFichier onFichiers={ajouter} attrs={{ 'data-stu-geste': 'importer' }}><Glyphe nom="image" taille={16}/>{tr('stu.importer')}</BoutonFichier>
            {n ? <Pilule onClick={creerAnnonce} icone={<Glyphe nom="plus" taille={16}/>} attrs={{ 'data-stu-geste': 'creer', 'data-na-creer': 'studio' }}>{tr('ea.nouveau')}</Pilule> : null}
          </div>
          {repris ? <p className="stu-repris" role="status" data-stu-repris={String(repris)}><Glyphe nom="restore" taille={14}/>{tr('stu.repris', { n: repris })}
            <button type="button" className="atv-lien" onClick={() => { effacerPrises(); setRepris(0); libererTout(); refPhotos.current = []; setPhotos([]); setChoisie(''); }} data-stu-effacer="">{tr('stu.effacer')}</button></p> : null}
          {!n ? <React.Suspense fallback={null}><EnPreparation M={M} vigLocales={vigLocales.current} onReprendre={reprendre} onToutVoir={() => setEtape('articles')}/></React.Suspense> : null}
          {!n && ordinateur ? (
            /* (24 déc.) UNE entrée vers la galerie : « Importer de la galerie » en haut (data-stu-geste="importer", la demande de Julien du
               23 déc.). Le grand dépôt n'est plus qu'une zone où GLISSER des photos (aucun second sélecteur) — banc studio-qualite. */
            <div className="atv-depot" data-atv-depot="glisser"
              onDragOver={(e) => { e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); ajouter([...(e.dataTransfer.files || [])]); }}>
              <span className="atv-depot-ic"><Glyphe nom="image" taille={34}/></span>
              <b>{tr('atv.depot.titre')}</b><small>{tr('atv.depot.sous')}</small>
            </div>
          ) : (
            <div className="atv-grande" data-atv-grande="" data-atv-grande-etat={vue ? vue.etat : 'vide'}>
              {vue ? <img src={vue.img || vue.apercu} alt=""/> : (
                /* (28 déc., finitions — « Prendre les photos » ressemblait à un bouton et ne faisait rien) La grande case vide EST le geste
                   « Prendre des photos » : elle ouvre l'appareil (le viseur du Studio), sinon le sélecteur de l'appareil photo. La pilule
                   du haut n'est alors pas montrée : UNE entrée vers l'appareil (banc studio-qualite). */
                cameraPossible() ? (
                  <button type="button" className="atv-grande-vide stu-grande-vide" data-atv-vide="" data-stu-geste="prendre" onClick={ouvrirViseur}>
                    <span className="atv-grande-vide-ic"><Glyphe nom="camera" taille={26}/></span>
                    <b>{tr('stu.videTitre')}</b>
                  </button>
                ) : (
                  <label className="atv-grande-vide stu-grande-vide" data-atv-vide="" data-stu-geste="prendre">
                    <span className="atv-grande-vide-ic"><Glyphe nom="camera" taille={26}/></span>
                    <b>{tr('stu.videTitre')}</b>
                    <input type="file" accept="image/*" capture="environment" className="atv-fichier" aria-label={tr('stu.videTitre')} data-atv-appareil-input=""
                      onChange={(e) => { const l = [...(e.target.files || [])]; e.target.value = ''; if (l.length) ajouter(l, { unArticle: true }); }}/>
                  </label>
                ))}
              {vue && vue.etat === 'erreur' ? (
                <button type="button" className="atv-grande-rate" onClick={() => reessayer(vue.cle)} data-atv-reessayer={vue.cle}>
                  <Glyphe nom="sync" taille={18}/><span>{tr('atv.rate.court')} · {tr('atv.reessayer')}</span>
                </button>) : null}
              {vue ? (
                <span className="atv-grande-gestes">
                  <label className="atv-grande-geste" data-atv-reprendre={vue.cle}>
                    <Glyphe nom="camera" taille={16}/><span>{tr('atv.reprendre')}</span>
                    <input type="file" accept="image/*" capture="environment" className="atv-fichier" aria-label={tr('atv.reprendre')}
                      onChange={(e) => { const l = [...(e.target.files || [])]; e.target.value = ''; remplacer(vue.cle, l); }}/>
                  </label>
                  {n > 1 ? <button type="button" className="atv-grande-geste" onClick={() => retirer(vue.cle)} data-atv-retirer-grande={vue.cle}>
                    <Glyphe nom="trash" taille={16}/><span>{tr('atv.retirer')}</span></button> : null}
                </span>) : null}
            </div>)}
          {n ? (
            <Bande photos={photos} choisie={vue ? vue.cle : ''} onChoisir={setChoisie} onRanger={n > 1 ? ranger : null} onRetirer={retirer} onReessayer={reessayer}
              plus={<button type="button" className="atv-bande-plus" onClick={() => setImporter(true)} aria-label={tr('atv.ajouter')} data-atv-plus=""><Glyphe nom="plus" taille={18}/></button>}/>) : null}
          {raison ? <p className="atv-dit" role="status">{raison}</p> : null}
        </div>
        {n >= 1 && !ordinateur ? (
          <div className={'atv-pied stu-pied' + (n ? '' : ' stu-pied-seul')}>
            {/* (12 déc., revue) UNE entrée vers l'appareil photo, UNE vers la galerie : à vide, au téléphone la grande case EST
                l'appareil (le pied garde la galerie) ; à l'ordinateur le dépôt EST la galerie (le pied garde l'appareil). */}
            {n ? <>
              {cameraPossible() ? <button type="button" className="atv-rond stu-pied-rond" onClick={ouvrirViseur} aria-label={tr('stu.appareil')} data-stu-pied-appareil=""><Glyphe nom="camera" taille={18}/></button> : null}
              {enregistrer}</> : ordinateur ? appareilBouton(true)
              : <BoutonFichier onFichiers={ajouter} attrs={{ 'data-atv-galerie-bouton': '' }}><Glyphe nom="image" taille={16}/>{tr('atv.galerie')}</BoutonFichier>}
          </div>) : null}
      </div>);
  } else if (etape === 'marquage') {
    // LA GRAVURE : chaque photo, au moment où SON filigrane est réellement posé (`surMarque`), se grave sous ses yeux.
    corps = (
      <div className="atv-ecran stu-ecran stu-ecran-sombre" data-atv-ecran="marquage" data-atv-marque={`${marque.fait}/${marque.total}`}>
        <div className="atv-defile">
          <Tete onFermer={fermer} droite={<span className="stu-puce-article">{marque.numero ? tr('stu.numeroN', { n: marque.numero }) : tr('stu.nouvel')}</span>}/>
          <Titre titre={tr('stu.gravure')} sous={<><b>{marque.fait}</b> {tr('atv.surN', { n: marque.total })}</>}/>
          <Gravure poses={poses} total={marque.total} numero={marque.numero || ''} fini={!!cree} onFini={() => setEtape('marquees')} attente={tr('stu.range')}/>
        </div>
      </div>);
  } else if (etape === 'marquees') {
    const imgs = cree ? cree.finales : [];
    const quand = cree && cree.fiche ? cree.fiche.creeAt : '';
    corps = (
      <div className="atv-ecran stu-ecran" data-atv-ecran="marquees" data-atv-marque={`${marque.fait}/${marque.total}`} data-stu-dossier-enregistre={cree ? cree.numero : ''}>
        <div className="atv-defile">
          <Tete onFermer={fermer}/>
          <div className="stu-enregistre">
            <span className="atv-fait-rond stu-fait-rond" aria-hidden="true"><Glyphe nom="check" taille={26}/></span>
            <h2 className="atv-titre" data-atv-titre="">{tr('stu.dossierN', { n: cree ? cree.numero : '' })}</h2>
            <p className="atv-sous">{tr('atv.nPhotos', { n: imgs.length })}</p>
            {/* (17 déc., studio-suite) Le rangement des photos continue : dit, sans rien bloquer. */}
            {cree && cree.envoi ? <p className="stu-attente-range" role="status" data-stu-envoi=""><i aria-hidden="true"/>{tr('stu.range')}</p> : null}
          </div>
          <div className={'atv-grille stu-grille' + (ordinateur ? ' atv-grille-ligne' : '')} data-atv-grille={String(imgs.length)}>
            {imgs.map((src, i) => (
              <span key={String(src).slice(-48) + i} className="atv-case is-fait" data-atv-case="fait">
                <img src={src} alt="" draggable={ordinateur ? 'true' : 'false'} data-stu-finale={String(i)}/>
                {cree && cree.marquees ? <span className="stu-mini-plaque" aria-hidden="true">{cree.numero}</span> : null}
              </span>))}
          </div>
          <Parcours numero={cree ? cree.numero : ''} par={cree && cree.fiche && cree.fiche.numeroPar === 'moi' ? 'moi' : (cree && cree.fiche && cree.fiche.numeroPar) || 'vrm'} faites={cree && cree.marquees ? imgs.length : 0} total={imgs.length} quand={quand}
            filigrane={!cree || cree.marquees || !imgs.length ? '' : cree.marquer === false ? (filigraneIci().ok ? 'eteint' : 'offre') : 'rate'}/>
          {cree && !cree.marquees ? (cree.marquer === false && !filigraneIci().ok ? <LigneFiligraneOffre raison={filigraneIci().raison}/> : <p className="atv-dit" role="status" data-atv-sans-marque="">{tr('atv.sansMarque')}</p>) : null}
          {cree && cree.photosOk === false ? <p className="atv-dit" role="status" data-stu-photos-pas-ecrites="">{tr('stu.photosPasEcrites')}</p> : null}
          {sortie === 'pretes' ? <p className="atv-dit" role="status" data-atv-sortie-pretes="">{tr('ea.photosTouche')}</p> : null}
          {sortie === 'rate' ? <p className="atv-dit" role="status">{tr('ea.photosPasSorties')}</p> : null}
          {sortie === 'sansMarque' ? <p className="atv-dit" role="status" data-atv-sortie-sans-marque="">{tr('stu.sortie.sansMarque')}</p> : null}
        </div>
        {/* (17 déc., studio-suite — Julien : « après le filigrane, on ne me propose plus rien ») UNE suite : « Préparer l'annonce »
            (la fiche de CET article, ses photos) ; « Plus tard » ramène à l'accueil du studio, où l'article attend « En préparation ». */}
        <div className="atv-pied stu-pied stu-suite" data-stu-suite="">
          <button type="button" className="atv-rond stu-pied-rond" onClick={enregistrerGalerie} aria-label={tr('stu.galerie')} data-atv-enregistrer=""><Glyphe nom="image" taille={18}/></button>
          <Pilule plein onClick={preparer} desactive={!cree || !cree.fiche} icone={<Glyphe nom="pencil" taille={16}/>} attrs={{ 'data-stu-preparer': '' }}>{tr('stu.preparer')}</Pilule>
          <button type="button" className="atv-lien stu-plus-tard" onClick={vider} data-stu-plus-tard="">{tr('stu.plusTard')}</button>
        </div>
      </div>);
  } else if (etape === 'dossiers') {
    const choisir = choisirDossier;
    corps = (
      <div className="atv-ecran stu-ecran" data-atv-ecran="dossiers">
        <div className="atv-defile">
          <Tete onFermer={fermer}/>
          <Titre titre={tr('stu.publierTitre')} sous={tr('stu.publierSous')}/>
          <ChoixDossier M={M} onChoisir={choisir} onAutreSite={() => { fermer(); setTimeout(() => { try { window.dispatchEvent(new CustomEvent('vrm:publier-ailleurs', { detail: {} })); } catch (_) {} }, 0); }}/>
          {raison ? <p className="atv-dit" role="status">{raison}</p> : null}
        </div>
      </div>);
  } else if (etape === 'articles') {
    const ouvrirArticle = async (f) => {
      let finales = [];
      try { const { lireStudioTout } = await import('../studioPhoto.js'); const x = await lireStudioTout(M.STUDIO_BASE, M.cleNum(f.numero)); finales = x && Array.isArray(x.photos) ? x.photos.map((p) => p && p.img).filter((u) => typeof u === 'string') : []; } catch (_) { finales = []; }
      setCree({ fiche: f, numero: f.numero, finales, marquees: !!f.marquees, photosOk: true }); setEtape('publication');
    };
    corps = (
      <div className="atv-ecran stu-ecran" data-atv-ecran="articles">
        <div className="atv-defile">
          <Tete onFermer={fermer}/>
          <Titre titre={tr('ata.titre')} sous={tr('ata.sous')}/>
          <React.Suspense fallback={null}><MesArticles M={M} onOuvrir={ouvrirArticle} enVue={(depart && depart.articles && depart.ficheId) || ''}/></React.Suspense>
        </div>
      </div>);
  } else if (etape === 'galerie') {
    corps = (
      <div className="atv-ecran atv-ecran-centre" data-atv-ecran="galerie">
        <div className="atv-defile">
          <Tete onFermer={fermer}/>
          <div className="atv-fait"><span className="atv-fait-rond"><Glyphe nom="check" taille={30}/></span>
            <h2 className="atv-titre atv-titre-moyen">{sortie === 'telecharge' ? tr('atv.telecharges') : tr('atv.dansGalerie')}</h2>
            <p className="atv-sous">{tr('atv.posteOu')}</p></div>
          <SitesPoster M={M}/>
          <p className="atv-note">{tr('atv.reconnaitra')}</p>
        </div>
        <div className="atv-pied"><Pilule plein onClick={fermer} attrs={{ 'data-atv-termine': '' }}>{tr('atv.termine')}</Pilule></div>
      </div>);
  } else if (etape === 'fiche' && ficheOuverte) {
    corps = <Fiche M={M} fiche={ficheOuverte.fiche} photo={ficheOuverte.photo} ordinateur={ordinateur} onFermer={() => { if (ficheOuverte.retour === 'creees') setEtape('creees'); else if (ficheOuverte.retour === 'studio') vider(); else fermer(); }}
      onFini={(f) => {
        if (ficheOuverte.retour === 'creees') { setCreees((l) => l.map((x) => (x.fiche.id === f.id ? { ...x, fiche: f, rempli: true } : x))); setEtape('creees'); return; }
        if (ficheOuverte.retour === 'fermer') { fermer(); return; }
        setCree((c) => (c ? { ...c, fiche: f } : c)); setEtape('fin');
      }}/>;
  } else if ((etape === 'fin' || etape === 'publication') && cree && cree.fiche && cree.fiche.id) {
    // (9 déc., atelier-publier) « OÙ VENDRE » puis « PUBLICATION » (maquettes A9, A10, A11, O4) : src/atelier/Publier.jsx.
    corps = <PublierAtelier M={M} ficheId={cree.fiche.id} numero={cree.numero} photo={cree.finales[0] || ''} photos={cree.finales} nPhotos={cree.finales.length} ordinateur={ordinateur}
      vue={etape === 'publication' ? 'publication' : 'ou-vendre'} onVue={(v) => setEtape(v === 'publication' ? 'publication' : 'fin')} onFermer={fermer}
      onGalerie={cree.finales.length ? enregistrerGalerie : null} ui={{ Tete, Pilule }}/>;
  } else if (etape === 'tri' || etape === 'paquets') {
    const enTri = etape === 'tri';
    const revoir = paquets.filter(aRevoir), prets = paquets.filter((p) => !aRevoir(p));
    const numero = new Map(); { let k = 0; const ordre = paquets.slice().sort((a, b) => photos.findIndex((p) => p.cle === a.photos[0]) - photos.findIndex((p) => p.cle === b.photos[0])); for (const p of ordre) numero.set(p.id, ++k); }
    const src = (k) => { const p = photos.find((x) => x.cle === k); return p ? (p.img || p.apercu) : ''; };
    const carte = (p) => {
      const maxVig = ordinateur ? 99 : p.photos.length > 6 ? 5 : 6;   // une seule rangée à 390 px : 5 + « +N »
      const nom = tr('atv.article', { n: numero.get(p.id) });
      const autre = p.semblableA ? numero.get(p.semblableA) : null;
      return (
        <div key={p.id} className={'atv-carte atv-paquet' + (glisseVers === p.id ? ' is-survol' : '')} data-atv-paquet={p.id} data-atv-raison={p.raison || 'pret'} data-atv-nb={String(p.photos.length)}
          onDragOver={ordinateur && !enTri ? (e) => { e.preventDefault(); setGlisseVers(p.id); } : undefined} onDragLeave={ordinateur ? () => setGlisseVers('') : undefined}
          onDrop={ordinateur && !enTri ? (e) => { e.preventDefault(); setGlisseVers(''); const k = e.dataTransfer.getData('text/vrm-photo'); if (k) setPaquets((l) => deplacerPhoto(l, k, p.id)); } : undefined}>
          <div className="atv-paquet-tete">
            <b>{nom}</b>
            {p.raison === 'desaccord' || p.raison === 'heure' ? <span className="atv-badge">{tr('atv.aVerifier')}</span> : p.raison === 'semblable' ? <span className="atv-badge">{tr('atv.semblable')}</span> : null}
            <span className="atv-paquet-nb">{tr('atv.nPhotos', { n: p.photos.length })}</span>
          </div>
          {p.raison ? <p className="atv-paquet-pourquoi">{p.raison === 'desaccord' ? tr('atv.pq.desaccord') : p.raison === 'heure' ? tr('atv.pq.heure') : tr('atv.pq.semblable', { n: autre })}</p> : null}
          <div className="atv-paquet-photos">
            {p.photos.slice(0, maxVig).map((k) => (
              <button key={k} type="button" className={'atv-vig atv-vig-bouton' + ((p.intrus || []).includes(k) ? ' is-intrus' : '')} disabled={enTri}
                draggable={ordinateur && !enTri ? 'true' : 'false'} onDragStart={(e) => { e.dataTransfer.setData('text/vrm-photo', k); e.dataTransfer.effectAllowed = 'move'; }}
                onClick={() => setDeplacer(k)} aria-label={tr('atv.deplacerDe', { a: nom })} data-atv-vig={k} data-atv-intrus={(p.intrus || []).includes(k) ? '1' : undefined}>
                <img src={src(k)} alt="" draggable="false"/>
              </button>))}
            {p.photos.length > maxVig ? <button type="button" className="atv-vig atv-vig-plus" onClick={() => setDeplacer(p.photos[maxVig])} aria-label={tr('atv.nPhotos', { n: p.photos.length })}>+{p.photos.length - maxVig}</button> : null}
          </div>
          {!enTri && p.raison ? (
            <div className="atv-paquet-gestes">
              {p.raison === 'semblable' && p.semblableA ? <button type="button" className="atv-mini" onClick={() => setPaquets((l) => fusionner(l, p.id, p.semblableA))} data-atv-fusionner={p.id}><Glyphe nom="link" taille={13}/>{tr('atv.fusionner')}</button> : null}
              <button type="button" className="atv-mini" onClick={() => setPaquets((l) => accepter(l, p.id))} data-atv-accepter={p.id}><Glyphe nom="check" taille={13}/>{tr('atv.cestBon')}</button>
            </div>) : null}
        </div>);
    };
    const titre = enTri ? tr('atv.triDe', { n: tri.total }) : tr('atv.nArticles', { n: paquets.length });
    const sous = enTri ? <><b>{tri.lus}</b> {tr('atv.surN', { n: tri.total })}</> : revoir.length ? <><b>{revoir.length}</b> {tr('atv.aRevoirSous')}</> : tr('atv.touchePhoto');
    corps = (
      <div className="atv-ecran atv-ecran-vrac" data-atv-ecran={etape} data-atv-paquets={String(paquets.length)} data-atv-revoir={String(revoir.length)}>
        <div className="atv-defile">
          <Tete onFermer={fermer}/>
          <Titre titre={titre} sous={sous} actions={ordinateur && !enTri ? <Pilule plein onClick={valider} attrs={{ 'data-atv-valider': String(paquets.length) }}>{tr('atv.valider', { n: paquets.length })}</Pilule> : null}/>
          {enTri ? <div className="atv-progres" role="progressbar" aria-valuemin={0} aria-valuemax={tri.total} aria-valuenow={tri.lus}><i style={{ width: (tri.total ? (100 * tri.lus) / tri.total : 0) + '%' }}/></div> : null}
          {enTri && ordinateur ? <p className="atv-note atv-note-gauche">{tr('atv.triComment')}</p> : null}
          {!enTri && revoir.length ? <p className="atv-lab">{tr('atv.aRevoir')}</p> : null}
          <div className="atv-paquets">{(enTri ? paquets : revoir).map(carte)}</div>
          {!enTri && prets.length ? <><p className="atv-lab">{tr('atv.prets', { n: prets.length })}</p><div className="atv-paquets">{prets.map(carte)}</div></> : null}
          {raison ? <p className="atv-dit" role="status">{raison}</p> : null}
        </div>
        {!enTri && !ordinateur ? <div className="atv-pied"><Pilule plein onClick={valider} attrs={{ 'data-atv-valider': String(paquets.length) }}>{tr('atv.valider', { n: paquets.length })}</Pilule></div> : null}
        {deplacer ? (() => {
          const de = paquets.find((p) => p.photos.includes(deplacer));
          const autres = paquets.filter((p) => p !== de);
          return (
            <div className="atv-feuille-couche" data-atv-deplacer={deplacer}>
              <div className="atv-voile" onClick={() => setDeplacer(null)} aria-hidden="true"/>
              <div className="atv-feuille" role="dialog" aria-modal="true" aria-label={tr('atv.deplacer')}>
                <span className="atv-poignee" aria-hidden="true"/>
                <div className="atv-deplacer-tete"><Vignette src={src(deplacer)} className="atv-vig-grande"/><div><h3>{tr('atv.deplacer')}</h3><p className="atv-sous">{de ? tr('atv.dansArticle', { n: numero.get(de.id) }) : ''}</p></div></div>
                <div className="atv-liste atv-liste-defile">
                  {autres.map((p) => (
                    <button key={p.id} type="button" className="atv-ligne atv-ligne-bouton" onClick={() => { setPaquets((l) => deplacerPhoto(l, deplacer, p.id)); setDeplacer(null); }} data-atv-vers={p.id}>
                      <Vignette src={src(p.photos[0])} className="atv-vig-petite"/>
                      <span className="atv-ligne-txt"><b>{tr('atv.article', { n: numero.get(p.id) })}</b></span>
                      <span className="atv-ligne-val">{tr('atv.nPhotos', { n: p.photos.length })}</span>
                    </button>))}
                </div>
                <div className="atv-liste">
                  <button type="button" className="atv-ligne atv-ligne-bouton" onClick={() => { setPaquets((l) => separerPhoto(l, deplacer)); setDeplacer(null); }} data-atv-separer="" disabled={!de || de.photos.length < 2}>
                    <span className="atv-ligne-ic"><Glyphe nom="plus" taille={14}/></span><span className="atv-ligne-txt"><b>{tr('atv.nouvelAvecElle')}</b></span><Glyphe nom="chevron" taille={14}/></button>
                  <button type="button" className="atv-ligne atv-ligne-bouton" onClick={() => { setPaquets((l) => retirerPhoto(l, deplacer)); setDeplacer(null); }} data-atv-retirer-photo="">
                    <span className="atv-ligne-ic"><Glyphe nom="trash" taille={14}/></span><span className="atv-ligne-txt"><b>{tr('atv.retirerPhoto')}</b></span><Glyphe nom="chevron" taille={14}/></button>
                </div>
              </div>
            </div>);
        })() : null}
      </div>);
  } else if (etape === 'creation') {
    corps = (
      <div className="atv-ecran" data-atv-ecran="creation" data-atv-creation={`${creation.fait}/${creation.total}`}>
        <div className="atv-defile">
          <Tete onFermer={fermer}/>
          <Titre titre={tr('atv.creation')} sous={<><b>{creation.fait}</b> {tr('atv.surN', { n: creation.total })}</>}/>
          <div className="atv-progres" role="progressbar" aria-valuemin={0} aria-valuemax={creation.total} aria-valuenow={creation.fait}><i style={{ width: (creation.total ? (100 * creation.fait) / creation.total : 0) + '%' }}/></div>
        </div>
      </div>);
  } else if (etape === 'creees') {
    const nums = creees.map((x) => x.fiche.numero);
    const remplir = (x) => { setFicheOuverte({ fiche: { ...x.fiche, vignettes: x.vignettes }, photo: x.couv, retour: 'creees' }); setEtape('fiche'); };
    const premiere = creees.find((x) => !x.rempli);
    corps = (
      <div className="atv-ecran" data-atv-ecran="creees" data-atv-creees={String(creees.length)}>
        <div className="atv-defile">
          <Tete onFermer={fermer}/>
          <Titre titre={tr('atv.creees', { n: creees.length })} sous={nums.length ? (nums.length > 1 ? tr('atv.reserves', { a: nums[0], b: nums[nums.length - 1] }) : tr('atv.reserve', { a: nums[0] })) : ''}
            actions={ordinateur && premiere ? <Pilule plein onClick={() => remplir(premiere)} attrs={{ 'data-atv-remplir-premiere': '' }}>{tr('atv.remplirPremiere')}</Pilule> : null}/>
          <div className={'atv-carte atv-liste' + (ordinateur ? ' atv-liste-deux' : '')}>
            {creees.map((x, i) => (
              <div key={x.fiche.id} className="atv-ligne" data-atv-creee={x.fiche.numero}>
                <Vignette src={x.couv} className="atv-vig-petite"/>
                <span className="atv-ligne-txt"><b>{x.fiche.modele ? [x.fiche.modele, x.fiche.taille].filter(Boolean).join(' · ') : tr('atv.article', { n: i + 1 })}</b>
                  <small><span className="atv-num">{x.fiche.numero}</span>{tr('atv.nPhotos', { n: x.n })} · {x.rempli ? tr('atv.remplie') : tr('atv.aRemplir')}</small></span>
                <button type="button" className="atv-mini atv-mini-plein" onClick={() => remplir(x)} data-atv-remplir={x.fiche.numero}>{tr('atv.remplir')}</button>
              </div>))}
          </div>
          {raison ? <p className="atv-dit" role="status">{raison}</p> : null}
        </div>
        {!ordinateur ? <div className="atv-pied">{premiere ? <Pilule plein onClick={() => remplir(premiere)} attrs={{ 'data-atv-remplir-premiere': '' }}>{tr('atv.remplirPremiere')}</Pilule> : <Pilule plein onClick={fermer} attrs={{ 'data-atv-termine': '' }}>{tr('atv.termine')}</Pilule>}</div> : null}
      </div>);
  }

  return createPortal(
    <div className="atv-couche" data-atv="" data-atv-ordi={ordinateur ? '1' : '0'} data-n-feuille-couche="">
      <FermeAuRetourUi fermer={fermer}/>
      <div ref={refBoite} className="atv-boite" role={ordinateur ? 'region' : 'dialog'} aria-modal={ordinateur ? undefined : 'true'} aria-label={tr('atv.nom')} tabIndex={-1} onKeyDown={clavier}>
        {corps}
      </div>
      <Importer ouverte={importer} onFermer={() => setImporter(false)} onFichiers={ajouter}/>
      <FeuilleEnregistrer ouverte={feuilleEnr} nPhotos={photos.length} modeInitial={modeNumero(M)} raison={raisonEnr} onFermer={() => setFeuilleEnr(false)} onEnregistrer={enregistrerDossier}/>
      {viseur ? <Viseur ouvert={viseur} etiquette={etiquette} onFermer={() => setViseur(false)}
        onPrise={(l) => garderPrises([...refPhotos.current.map((p) => ({ cle: p.cle, blob: p.source })), ...l])}
        onTerminer={(l) => { setViseur(false); if (l && l.length) ajouter(l.map((x) => x.blob), { unArticle: true }); }}/> : null}
    </div>,
    cible,
  );
}

// Les comptes où il peut poster (Vinted lus ; Leboncoin, eBay, Vestiaire nommés) : « App ou VRM » / « Pas vue ».
function SitesPoster({ M, etat = '' }) {
  const [comptes, setComptes] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; import('../enAttente/sites.js').then((m) => m.lireComptesVintedEA(M)).then((l) => { if (vivant) setComptes(Array.isArray(l) ? l : null); }, () => { if (vivant) setComptes(null); }); return () => { vivant = false; }; }, [M]);
  const lignes = [...(comptes || []).slice(0, 4).map((c) => ({ cle: 'v' + c.uid, nom: c.nom, site: 'Vinted' })), { cle: 'lbc', nom: 'Leboncoin', site: '' }, { cle: 'ebay', nom: 'eBay', site: '' }, { cle: 'vc', nom: 'Vestiaire', site: '' }];
  return (
    <div className="atv-carte atv-liste" data-atv-sites={comptes === undefined ? '' : String(lignes.length)}>
      {lignes.map((l) => (
        <div key={l.cle} className="atv-ligne">
          <span className="atv-avatar" aria-hidden="true">{l.nom.slice(0, 1).toUpperCase()}</span>
          <span className="atv-ligne-txt"><b>{l.nom}</b>{l.site ? <small>{l.site}</small> : null}</span>
          <span className="atv-ligne-val">{etat || tr('atv.appOuVrm')}</span>
        </div>))}
    </div>
  );
}
