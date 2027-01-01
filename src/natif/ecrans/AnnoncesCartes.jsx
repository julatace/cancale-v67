// ── src/natif/ecrans/AnnoncesCartes.jsx — Annonces en GRILLE de cartes (21 nov.) ─────────────────────────────────────────
// Julien, 21 nov. : « les annonces sont moches » — « toujours dans le style Vintex », inspiré du Dressing de Bleam (grille de
// cartes photo, 2 colonnes au téléphone), et la page « Articles » de Vintex pour la LISTE. Puis : « ça fait trop vibe codé,
// c'est dégueulasse sur téléphone » ⇒ calme : une carte = UNE photo, UN rond « ⋯ » (les gestes de l'article, dans une feuille),
// au plus un bandeau d'état et une étiquette de conseil, puis titre, « marque · taille », prix, vues · favoris · jours.
// Une VUE : aucune lecture, aucune règle. Les articles viennent de src/articles/modele.js ; le conseil « dort » est calculé par
// l'écran avec la règle du segment « Dorment » (`dortDe`) — jamais un conseil inventé : pas de donnée ⇒ pas d'étiquette.
// Aucun geste de plateforme ici : le « ⋯ » ouvre la feuille des gestes EXISTANTS de l'écran (les mêmes que « Actions »).
import NumeroEnPlace from '../../etiquetage/NumeroEnPlace.jsx';
import { annonceVintedDe } from '../../etiquetage/numeroManuelApp.js';   // (24 déc.) l'identité du lien de la tuile   // (24 déc., etiquetage-design) le N° se tape en place
import { BadgeCompte } from '../BadgeCompte.jsx';   // (1er janv. 2027) le compte d'une carte : sa photo, son nom
import { etatAMontrer, SigneEtat, MotEtat } from '../EtatAnnonce.jsx';   // (1er janv. 2027) l'état d'une annonce, d'un coup d'œil
import React from 'react';
import { VignetteV4, titreSansTaille } from '../v4.jsx';   // (9 déc.) « Modèle · taille »
import { tr, localeCourante } from '../../i18n/index.js';
import { Plaque } from '../Plaque.jsx';
import { useFrappe } from '../frappeNumero.js';   // (29 déc.) le N° donné tout seul se grave une fois
import { LogoSite } from '../LogoSite.jsx';
import { Glyphe } from '../icones.jsx';
import { cx, mouvementReduit } from '../outils.js';
import { MotCompte, LignesBrouillon } from './AnnoncesCase.jsx';   // (31 déc.) le compte de l'annonce, l'origine d'un brouillon
import { departPermis, sensGeste, xVisuel, baseReprise, relache } from '../balayage.js';   // (22 déc., finitions) la même règle que les rangées natives
import { MarqueNouveau } from '../../vu/Nouveaute.jsx';   // (21 déc.) « Nouveau » : une annonce lue pas encore vue
// (20 déc., repub-reconnu-20dec — src/filigraneAttente.js) Ce que la numérotation tient, dit sur la rangée (jamais muette).
const texteFiligrane = (f) => (!f || f.etat === 'lecture' ? '' : f.etat === 'ancienne' ? tr('egalite.filigraneAncienne', { n: f.numero }) : f.etat === 'reconnu' ? tr('egalite.filigraneReconnu', { n: f.numero }) : tr('egalite.filigranePasLu'));
const MotFiligrane = ({ f }) => (texteFiligrane(f) ? <span className="n-ar-v4-lieu" data-ar-filigrane={f.etat} data-ar-filigrane-n={f.numero || undefined}>{texteFiligrane(f)}</span> : null);
// (20 déc.) Le N° pas encore posé (`numPasSu`, 20 s au plus) : la ligne d'infos reste invisible en tenant sa place (cases-fixes :
// une place « 00 » visible à côté du logo poussait le logo et l'âge quand « 127 » arrivait). Une annonce que la numérotation
// TIENT (filigrane) n'a jamais `numPasSu` : elle dit son état, elle n'est pas muette.
import { TuilePaire, EtiquetteN } from '../Jeu.jsx';   // (24 nov., lot visuel-annonces) la tuile d'inventaire
import { AvatarsComptes, PontPhoto, PhotoPont, TaillePhoto } from '../visuel/Inventaire.jsx';

// La vue choisie au téléphone (`vrm_annonces_vue`, cet appareil seulement : une commodité d'affichage, jamais une donnée).
const CLE_VUE = 'vrm_annonces_vue_tel';
export function lireVueTel() { try { const v = localStorage.getItem(CLE_VUE); return v === 'grille' ? 'grille' : 'liste'; } catch (_) { return 'liste'; } }   // (21 nov., 2e passe) la LISTE par défaut
export function ecrireVueTel(v) { try { localStorage.setItem(CLE_VUE, v === 'grille' ? 'grille' : 'liste'); } catch (_) { /* navigation privée : le choix vit le temps de la page */ } }

// (21 nov., captures de Julien : « T. 40,5 » sous « … taille 40,5 ») La taille déjà écrite dans le titre ne se répète pas.
export function tailleDansTitre(titre, taille) {
  const t = String(taille == null ? '' : taille).trim().replace(/[.,]/g, '[.,]');
  if (!t) return false;
  try { return new RegExp('(^|[^0-9])' + t + '(?![0-9]|[.,][0-9])', 'i').test(String(titre || '')); } catch (_) { return false; }
}
export const marqueDe = (a) => { const x = (a && Array.isArray(a.annonces) ? a.annonces : []).find((y) => y && y.marque); return x ? String(x.marque) : ''; };
// L'état dit SUR la photo : seulement ce qui n'est pas « en ligne » (une même phrase sur chaque carte n'est pas répétée).
export const bandeauDe = (a) => (a && a.etat && a.etat !== 'enligne' ? a.etat : '');
// La trace d'un compte bloqué : la plus récente de ses annonces « bloque » (« Lu le 21 nov. », « N° posé le 3 sept. »).
export function traceDe(a) {
  const l = (a && Array.isArray(a.annonces) ? a.annonces : []).filter((x) => x && x.etat === 'bloque' && x.bloque);
  if (!l.length) return null;
  const t = l.slice().sort((x, y) => (y.bloque.le || 0) - (x.bloque.le || 0))[0].bloque;
  return { le: t.le, par: t.par };
}
const dateJour = (ms) => { try { return new Date(ms).toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); } catch (_) { return ''; } };
export const texteTrace = (t) => (!t ? '' : t.le == null ? tr('egalite.d.trace.inconnu') : tr('egalite.d.trace.' + (t.par === 'vu' ? 'vu' : t.par === 'numero' ? 'numero' : 'lecture'), { d: dateJour(t.le) }));
// (1er déc., ebay-parite) Une annonce eBay TERMINÉE sans vente (`ebay_inactives`), d'un article au N° connu que rien ne dit vendu :
// son seul geste est « Remettre en vente » (la règle complète : `relanceDansAnnonces`, src/ebayParite.js, jugée par l'action).
export const ebayTermineeSeule = (a) => !!(a && Array.isArray(a.annonces) && a.numero && !a.annonces.some((x) => x.etat === 'vendue')
  && a.annonces.some((x) => x.site === 'ebay' && x.etat === 'retiree' && x.inactive === true && !x.relancee));
export const seulementBloque = (a) => !!(a && Array.isArray(a.annonces) && a.annonces.length && a.annonces.every((x) => x.etat === 'bloque' || x.etat === 'vendue' || x.etat === 'retiree'));

// Vues · favoris · jours en ligne : chacun seulement s'il est LU (jamais « — » répété sur chaque carte).
export function Stats({ a, depuisTexte, Icon = null, className = '' }) {
  const ic = (n) => (Icon ? <Icon name={n} size={14}/> : null);
  const bouts = [];
  if (a.vues != null) bouts.push(<span key="v" className="n-ad-stat" data-ad-stat="vues" role="img" aria-label={tr('egalite.vues', { n: a.vues })}>{ic('eye')}<span aria-hidden="true">{a.vues}</span></span>);
  if (a.favoris != null) bouts.push(<span key="f" className="n-ad-stat" data-ad-stat="favoris" role="img" aria-label={tr('egalite.favoris', { n: a.favoris })}>{ic('heart')}<span aria-hidden="true">{a.favoris}</span></span>);
  if (a.depuis != null && a.etat !== 'bloque') bouts.push(<span key="j" className="n-ad-stat" data-ad-stat="jours">{ic('clock')}<span>{depuisTexte(a.depuis)}</span></span>);
  if (!bouts.length) return null;
  return <span className={cx('n-ad-stats', className)}>{bouts}</span>;
}

// La photo d'une carte ou d'une rangée : taille RÉSERVÉE par le cadre (rien ne saute), sinon l'icône calme.
function PhotoCadre({ a, Photo, taille = 28 }) {
  const [rate, setRate] = React.useState(false);
  return a.photo && !rate
    ? (Photo ? Photo(a.photo) : <img src={a.photo} alt="" width="300" height="300" loading="lazy" decoding="async" referrerPolicy="no-referrer" draggable="false" onError={() => setRate(true)}/>)
    : <span className="n-ad-sans-photo" aria-hidden="true"><Glyphe nom="image" taille={taille}/></span>;
}
const BoutonPlus = ({ a, onGestes, className }) => (
  <button type="button" className={className} data-n-famille="rond" data-ad-gestes={a.cle} aria-label={tr('egalite.d.gestes', { titre: a.titre || '' })}
    onClick={(e) => { e.stopPropagation(); onGestes(a); }}><Glyphe nom="more" taille={18}/></button>
);

// UNE carte de la grille — (24 nov., lot visuel-annonces : « toute l'application visuelle », Julien) une TUILE D'INVENTAIRE :
// la photo carrée en grand (TuilePaire, src/natif/Jeu.jsx : l'étiquette papier du N° en bas à gauche, la photo en fondu sur le
// gris, jamais un flash blanc), les ronds des comptes en haut à droite, vues et favoris en pastilles en bas à droite, l'état en
// pastille calme seulement s'il n'est pas « en ligne » ; dessous le titre (2 lignes) et UNE ligne : logos · prix · point d'état ·
// « ⋯ ». Hauteur FIXE (src/natif/visuel/inventaire.css) : la grille virtualisée connaît chaque case d'avance.
// La photo est CELLE DE L'ARTICLE (`a.photo`, trouvée par identité dans src/articles/modele.js) : rien n'est cherché ici.
// Un doublon de N° garde la Plaque rouge (le seul rouge, §7) à la place de l'étiquette.
// `selection` : { cochee, cochable, onBascule } (mode « Actions ») ; `onGestes` : le « ⋯ » (absent ⇒ pas de « ⋯ »).
const IconeGlyphe = ({ name, size }) => <Glyphe nom={name} taille={size}/>;
export const comptesDe = (a) => {
  const vus = new Map();
  for (const x of (a && Array.isArray(a.annonces) ? a.annonces : [])) {
    if (!x || x.etat === 'vendue' || x.etat === 'retiree') continue;
    const cle = (x.site || '') + ':' + (x.compte || '');
    if (!vus.has(cle) && (x.pseudo || x.compte)) vus.set(cle, { cle, pseudo: x.pseudo || x.compte });
  }
  return [...vus.values()];
};
// (25 nov., train #1388) L'IDENTITÉ de l'annonce Vinted d'un article (`data-carte-annonce`), posée sur sa carte et sa rangée :
// l'écran Annonces d'hier, monté caché (src/annoncesCachees.js), ne rend plus ses vignettes — c'est ici qu'une annonce est
// VUE (banc e2e-extension « ses annonces sont visibles dans Annonces », cible d'une notification : src/cibleNotif.js).
// Par identité seulement : la 1re annonce Vinted de l'article ; aucune ⇒ pas d'attribut.
export const idCarteAnnonce = (a) => { const v = a && Array.isArray(a.annonces) ? a.annonces.find((x) => x && x.site === 'vinted' && x.id != null) : null; return v ? String(v.id) : undefined; };
// (24 déc., etiquetage-depart — Julien : « un emplacement dédié pour chaque article, même s'il n'y a pas de numéro ; on peut le
// modifier à la main en cliquant dessus ») L'EMPLACEMENT N° : toujours là sur la rangée — le N°, ou « N° — » quand il n'en a pas
// encore. (24 déc., etiquetage-design — « directement cliquer dessus et modifier ») Le toucher le change EN PLACE en champ
// (src/etiquetage/NumeroEnPlace.jsx) : plus de feuille. `onNumero` = l'action { permis, clavier, poser, offre, fait }.
// En sélection (Actions) ou sans action : affiché seulement. Aucune invitation à « écrire » le N° (11 déc.) : un emplacement, pas un rappel.
export function EmplacementN({ a, selection = null, onNumero = null, enSaisie, onSaisie }) {
  const vide = !a.numero;
  const frappe = useFrappe(a.numero && !a.doublon ? a.numero : '', 'r');   // (29 déc.) avant tout retour : un crochet
  // (27 déc.) Pas de N° et rien en attente : rien d'écrit (« N° — » n'apprenait rien et serrait le titre). Le poser reste dans la fiche.
  if (vide && !a.filigrane && !enSaisie) return null;
  const corps = a.numero ? (a.doublon || selection ? <Plaque numero={a.numero} doublon={!!a.doublon}/> : <span className={'n-v3-n n-ar-etiq' + (frappe ? ' n-frappe' : '')} data-inv-n={a.numero} data-n-frappe={frappe ? '1' : undefined}>{a.numero}</span>)
    : <span className="n-v3-n n-ar-etiq n-ar-etiq-vide" data-ar-num-vide="" {...(a.filigrane ? { 'data-ar-num-attend': a.filigrane.etat, title: tr('natif.plaque.compare') } : {})} aria-hidden={a.filigrane ? undefined : 'true'}>{a.filigrane ? tr('natif.plaque.bientot') : <>{tr('natif.plaque.prefixe')} —</>}</span>;
  if (!onNumero || typeof onNumero !== 'object' || selection) return vide && selection ? null : corps;
  return <NumeroEnPlace a={a} action={onNumero} repos={corps} variante="rangee" enSaisie={enSaisie} onSaisie={onSaisie}/>;
}
export function CarteAnnonce({ a, onOuvrir, onGestes = null, selection = null, euros, nomSite, dort = null, plusVue = null, Photo = null, attrs = null, Icon = null, revele = null, taillePhoto = 360, groupe = false, etatDit = null, plus = null, compte = '', qui = null, case: caseCarte = null }) {   // (31 déc.) plus : le « ⋯ » du tableau de l'ordinateur ; compte : son nom, quand plusieurs sont mêlés   // (22 nov., choix 27) plusVue : jours mesurés (src/plusVue.js) ou null
  // (25 nov.) `etatDit` : l'état déjà dit par l'en-tête du groupe — la carte ne le répète pas (src/natif/ecrans/Annonces.jsx `etatGroupe`).
  const etatVu = etatAMontrer(a), dit = !!etatDit && etatVu === etatDit.cle;
  const bandeau = dit ? '' : etatVu;
  const trace = a.etat === 'bloque' ? traceDe(a) : null;
  const grise = selection && !selection.cochable;
  const clic = () => { if (selection) { if (selection.cochable) selection.onBascule(); return; } onOuvrir(a); };
  const ic = (n) => (Icon ? <Icon name={n} size={13}/> : null);
  const comptes = comptesDe(a);
  // (1er janv.) Un bouton ne contient pas d'autre bouton (WCAG 4.1.2, axe « nested-interactive ») : dès que la carte porte un « ⋯ » ou une
  // case, c'est son TITRE qui est le bouton au clavier et au lecteur d'écran ; la carte entière se touche comme avant. Sans rien dedans, la carte reste le bouton.
  const contient = !!caseCarte || (!selection && !!(onGestes || plus));
  const bouton = { role: 'button', tabIndex: 0, 'aria-pressed': selection ? (selection.cochee ? 'true' : 'false') : undefined, 'aria-disabled': grise ? 'true' : undefined,
    onKeyDown: (e) => { if (e.target !== e.currentTarget) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clic(); } } };
  // Toucher la photo ouvre aussi la fiche : le focus se pose d'abord sur le titre (le bouton), pour y revenir à la fermeture.
  const titreRef = React.useRef(null);
  const clicCarte = () => { if (contient && titreRef.current) try { titreRef.current.focus({ preventScroll: true }); } catch (_) {} clic(); };
  return (
    <div {...(revele || {})} className={cx('n-ad-carte n-inv', revele && revele.className)} style={revele ? revele.style : undefined} {...(contient ? {} : bouton)} data-ad-cochee={selection ? (selection.cochee ? '1' : '0') : undefined}
      data-ad-carte="" data-ad-sites={Array.isArray(a.sites) ? a.sites.join(',') : undefined} data-carte-annonce={idCarteAnnonce(a)} data-ad-etat={a.etat} data-ad-grise={grise ? '1' : undefined} data-inv-photo={a.photo || ''} data-inv-trace={trace ? '1' : undefined}
      onClick={clicCarte} {...(attrs || {})}>
      {/* (1er janv.) La photo EST la carte : la toucher fait le geste de la carte (ouvrir la fiche, cocher), jamais la photo en grand
          (src/visionneuse.js ne cédait qu'à un bouton entier, que la carte n'est plus). La photo en grand s'ouvre de la fiche. */}
      <span className="n-ad-photo n-inv-photo" data-sans-visionneuse="">
        <PontPhoto.Provider value={Photo}><TaillePhoto.Provider value={taillePhoto}>
          <TuilePaire photo={a.photo || ''} numero='' Photo={PhotoPont} Icon={IconeGlyphe} icone={a.photo ? '' : 'image'} taille="xl"
            attrsN={{ 'data-inv-n': a.numero || '' }}/>
        </TaillePhoto.Provider></PontPhoto.Provider>
        {/* (24 nov., retouches du coordinateur) Une BANDE claire en bas de la photo : l'étiquette du N° à gauche, vues et favoris à
            droite (texte + icône, pas de pastilles posées sur la chaussure). Le doublon garde la Plaque rouge à la place. */}
        {(a.numero || (!trace && (a.favoris != null || a.vues != null))) ? <span className="n-inv-bande">
          {a.numero ? (a.doublon ? <span className="n-inv-plaque"><Plaque numero={a.numero} doublon/></span> : <EtiquetteN numero={a.numero} attrs={{ 'data-inv-n': a.numero }}/>) : null}
          <span className="n-inv-espace"/>
          {!trace && (a.favoris != null || a.vues != null) ? <span className="n-inv-stats">
            {a.favoris != null ? <span className="n-inv-stat" data-ad-stat="favoris" role="img" aria-label={tr('egalite.favoris', { n: a.favoris })}>{ic('heart')}<span aria-hidden="true">{a.favoris}</span></span> : null}
            {a.vues != null ? <span className="n-inv-stat" data-ad-stat="vues" role="img" aria-label={tr('egalite.vues', { n: a.vues })}>{ic('eye')}<span aria-hidden="true">{a.vues}</span></span> : null}
          </span> : null}
        </span> : null}
        {bandeau ? <><SigneEtat etat={bandeau} voile/><MotEtat etat={bandeau} className="n-ad-bandeau n-etat-photo"/></> : etatVu ? <SigneEtat etat={etatVu} seul/> : null}
        {plusVue != null && !bandeau ? <span className="n-ad-conseil" data-ad-conseil="plusvue" data-ad-plusvue={String(plusVue)}><span className="n-ad-point" aria-hidden="true"/>{tr('af.pv.etiquette', { n: plusVue })}</span> : null}
        {dort != null && plusVue == null && !bandeau ? <span className="n-ad-conseil" data-ad-conseil="dort"><span className="n-ad-point" aria-hidden="true"/>{tr('egalite.d.conseil.dort', { n: dort })}</span> : null}
        {/* (31 déc., v19-onglets) à l'ordinateur, la case de la carte (la même que celle de la liste) : cocher plusieurs annonces sans quitter les photos. */}
        {caseCarte}
        {selection && !caseCarte ? <span className="n-ad-coche" data-ad-coche={selection.cochee ? '1' : '0'} aria-hidden="true">{selection.cochee ? <Glyphe nom="check" taille={18}/> : null}</span> : (groupe || caseCarte ? null : <AvatarsComptes comptes={comptes}/>)}
      </span>
      <span className="n-ad-corps">
        <span className="n-ad-titre" ref={titreRef} {...(contient ? bouton : {})}><MarqueNouveau genre="annonces" id={a.cle} t={a.depuis}/>{a.titre || tr('egalite.sansTitre')}</span>
        {trace ? <span className="n-ad-trace" data-ad-trace={trace.par}>{texteTrace(trace)}</span> : null}
        {grise && selection.raison ? <span className="n-ad-trace" data-ad-raison="">{selection.raison}</span> : null}
        <span className="n-ad-ligne">
          {(!groupe || a.sites.length > 1) && a.sites.map((x) => <LogoSite key={x} site={x} taille={16} nom={nomSite(x)}/>)}
          <span className="n-ad-prix" data-ad-prix={a.prix != null ? '1' : '0'} data-ad-prix-v={a.prix != null ? String(a.prix) : ''}>{a.prix != null ? euros(a.prix) : '—'}</span>
          <span className="n-ad-espace"/>
          {onGestes && !selection ? <BoutonPlus a={a} onGestes={onGestes} className="n-ad-plus"/> : null}
          {plus && !selection ? plus : null}
        </span>
        {compte ? <span className="px-carte-compte" data-px-compte={compte} title={compte}><BadgeCompte comptes={[qui || { login: compte }]} taille={18}/></span> : null}
      </span>
    </div>
  );
}

// UNE rangée de la LISTE au téléphone (21 nov., 2e passe, « comme la page Articles de Vintex ») : 64–72 px, vignette 52 arrondie,
// titre complet sur 2 lignes (15, graisse normale), une ligne méta grise 13, filets fins, fond plein, « ⋯ » discret (les gestes
// de l'article ; toucher la rangée ouvre sa fiche). Deux formes à comparer : 'a' = le prix à droite, en haut (et « mini »
// dessous) ; 'b' = le prix en gras DANS la méta, le titre a toute la largeur. L'état n'est dit (étiquette douce) que s'il n'est pas
// « en ligne » et pas déjà dit par l'en-tête du compte (« Compte bloqué »).
// « Modèle long · 42 » : le dernier mot, « · » et la taille ne se séparent pas (une boîte `nowrap`), le texte est inchangé.
export function RangeeArticle({ a, forme = 'a', onOuvrir, onGestes = null, selection = null, euros, depuisTexte, nomSite, Icon = null, Photo = null, plusVue = null, attrs = null, groupe = false, rapides = null, revele = null, etatDit = null, plusAuGlisse = false, v4 = false, sitesVendeur = null, onNumero = null, comptes = null, brouillon = null, siteFixe = '', sitesMeles = false }) {
  // (8 déc., maquette v3) `plusAuGlisse` : la maquette de Julien n'a pas de « ⋯ » sur la rangée — les gestes de l'article passent
  // dans le glissement (« Plus », à côté de Baisser et Republier) et par un appui long ; la feuille des gestes est la même.
  // (24 nov., lot visuel-annonces — Julien : « améliore le design et la praticité ») Une rangée plus nette : photo 60 (par identité),
  // l'étiquette papier du N°, le titre sur 2 lignes, le prix à droite ; ♡ et 👁 en petites icônes ; l'état seulement s'il diffère
  // de l'onglet ; le logo du site seulement si la liste n'est PAS rangée par compte (ou paire sur 2 sites). Hauteur FIXE (72).
  // `rapides` : [{ cle, libelle, icone, onClick }] — glisser la rangée vers la gauche les montre (≥ 44 px), sans quitter la liste.
  // (25 nov.) `etatDit` : l'état déjà dit UNE fois par l'en-tête du groupe (src/natif/ecrans/Annonces.jsx `etatGroupe`) — la rangée
  // n'en garde qu'un point discret, jamais la phrase répétée.
  const b0 = etatAMontrer(a);
  const dejaDit = !!b0 && !!etatDit && b0 === etatDit.cle;
  const signe = dejaDit && !etatDit.tous;   // toutes les rangées du compte le portent : l'en-tête suffit, aucun point
  const b = dejaDit ? '' : b0;
  const trace = a.etat === 'bloque' ? traceDe(a) : null;
  const grise = selection && !selection.cochable;
  const ic = (n) => (Icon ? <Icon name={n} size={13}/> : null);
  const prix = <span className="n-ar-prix" data-ad-prix={a.prix != null ? '1' : '0'} data-ad-prix-v={a.prix != null ? String(a.prix) : ''}>{a.prix != null ? euros(a.prix) : '—'}</span>;
  const bouts = [];
  if (trace) bouts.push(<span key="trace" className="n-ad-trace" data-ad-trace={trace.par}>{texteTrace(trace)}</span>);
  else {
    if (a.favoris != null) bouts.push(<span key="favoris" className="n-ad-stat" data-ad-stat="favoris" role="img" aria-label={tr('egalite.favoris', { n: a.favoris })}>{ic('heart')}<span aria-hidden="true">{a.favoris}</span></span>);
    if (a.vues != null) bouts.push(<span key="vues" className="n-ad-stat" data-ad-stat="vues" role="img" aria-label={tr('egalite.vues', { n: a.vues })}>{ic('eye')}<span aria-hidden="true">{a.vues}</span></span>);
    // (24 nov.) Moins d'un jour en ligne ⇒ « Aujourd'hui », jamais « 0 j » ; âge inconnu ⇒ aucune horloge.
    if (a.depuis != null) bouts.push(<span key="jours" className="n-ad-stat" data-ad-stat="jours">{ic('clock')}<span>{Date.now() - a.depuis < 864e5 ? tr('inv.age.jour') : depuisTexte(a.depuis)}</span></span>);
  }
  // La taille en dernier : si la ligne manque de place, c'est elle qui s'efface (jamais un mot coupé en deux).
  if (!trace && a.taille && !tailleDansTitre(a.titre, a.taille)) bouts.push(<span key="taille">{tr('egalite.taille', { t: a.taille })}</span>);
  // Le glissement : transform seulement, suivi au doigt, puis ouvert (largeur des boutons) ou fermé — jamais à moitié.
  const plusG = plusAuGlisse && onGestes && !selection ? { cle: 'plus', libelle: tr('tableau.plusActions'), icone: 'more', gestes: true, onClick: () => onGestes(a) } : null;
  const rap0 = !selection && Array.isArray(rapides) && rapides.length ? rapides : [];
  const rap = plusG ? [...rap0, plusG] : rap0.length ? rap0 : null;
  const W = rap ? rap.length * 84 : 0;
  const [ouvert, setOuvert] = React.useState(false);
  const corpsRef = React.useRef(null), geste = React.useRef(null), avale = React.useRef(false);
  // (24 déc., etiquetage-design) Le N° en saisie : la rangée cesse d'être un <button> (un champ n'entre pas dans un bouton) —
  // même classe, même place ; elle redevient un bouton à la fin de la saisie.
  const [saisieN, setSaisieN] = React.useState(false);
  // (30 déc., banc accessibilité 390 : nested-interactive) La plaque N° qui se touche (NumeroEnPlace, role=button) n'entre plus
  // DANS un <button> : le corps est une boîte, et le bouton qui ouvre la fiche (`n-ar-ouvrir`) la couvre en entier, posé à côté
  // de la plaque (frère, jamais parent). Même toucher partout sur la rangée, même clavier (Tab, Entrée), le nom lu = titre + prix.
  const idRangee = React.useId();
  // (24 déc., train ext 19 `numtuile` × etiquetage-design) Le lien de la tuile du panneau (`?annonce=<id>&numero=modifier`) : la
  // rangée de CETTE annonce (son identifiant Vinted, jamais un titre) passe EN SAISIE, sans feuille ; l'offre relue au moment.
  React.useEffect(() => {
    if (!onNumero || typeof onNumero !== 'object' || selection) return undefined;
    const f = (e) => {
      const id = e && e.detail ? String(e.detail.vinted || '') : '';
      if (!id || annonceVintedDe(a) !== id || !onNumero.permis) return;
      setSaisieN(true);
      try { if (corpsRef.current && corpsRef.current.scrollIntoView) corpsRef.current.scrollIntoView({ block: 'center' }); } catch (_) { /* rien */ }
    };
    window.addEventListener('vrm:numero-en-place', f);
    return () => window.removeEventListener('vrm:numero-en-place', f);
  }, [a, onNumero, selection]);
  React.useEffect(() => {
    if (!ouvert) return undefined;
    const fermer = (e) => { if (corpsRef.current && corpsRef.current.parentElement && !corpsRef.current.parentElement.contains(e.target)) setOuvert(false); };
    document.addEventListener('pointerdown', fermer, true); return () => document.removeEventListener('pointerdown', fermer, true);
  }, [ouvert]);
  // (22 déc., finitions-22dec) La règle de src/natif/balayage.js : jamais depuis le bord gauche (retour arrière d'iOS), le sens
  // décidé après 10 px (|dx| > 1,4 |dy|), reprise en plein vol (la rangée part de là où elle EST), un coup sec ouvre ou referme,
  // un `pointercancel` ne laisse jamais la rangée à moitié ; mouvement réduit : posée sans glissement animé.
  const pose = (x, anime) => { const el = corpsRef.current; if (!el) return; el.style.transition = anime && !mouvementReduit() ? '' : 'none'; el.style.transform = x ? `translateX(${x}px)` : ''; };
  React.useLayoutEffect(() => { pose(ouvert ? -W : 0, true); }, [ouvert, W]);
  const bas = (e) => { if (!rap || e.button > 0 || !departPermis(e.clientX, e.pointerType)) return; geste.current = { x: e.clientX, y: e.clientY, dx: 0, base: ouvert ? -W : 0, pris: false, id: e.pointerId, pts: [{ x: e.clientX, t: e.timeStamp }] }; };
  const bouge = (e) => {
    const g = geste.current; if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.pris) { const sens = sensGeste(dx, dy); if (!sens) return; if (sens === 'v') { geste.current = null; return; } g.pris = true; g.base = baseReprise(xVisuel(corpsRef.current), dx); try { e.currentTarget.setPointerCapture(g.id); } catch (_) {} }
    g.dx = dx; g.pts.push({ x: e.clientX, t: e.timeStamp }); if (g.pts.length > 5) g.pts.shift();
    pose(Math.max(-W - 24, Math.min(0, g.base + dx)), false);
  };
  const haut = (e) => {
    const g = geste.current; geste.current = null; if (!g || !g.pris) return; avale.current = true;
    const p0 = g.pts[0], p1 = g.pts[g.pts.length - 1]; const v = p1.t > p0.t ? (p1.x - p0.x) / (p1.t - p0.t) : 0;
    const o = relache({ x: Math.min(0, g.base + g.dx), w: W, total: W, v, annule: !!(e && e.type === 'pointercancel') }) === 'ouvrir';
    setOuvert(o); pose(o ? -W : 0, true);
  };
  const clic = () => { if (avale.current) { avale.current = false; return; } if (ouvert) { setOuvert(false); return; } if (selection) { if (selection.cochable) selection.onBascule(); return; } onOuvrir(a); };
  return (
    <div {...(revele || {})} className={cx('n-ar', revele && revele.className)} style={revele ? revele.style : undefined} data-ad-forme={forme} data-ad-rangee="" data-carte-annonce={idCarteAnnonce(a)} data-ad-etat={a.etat} data-ad-grise={grise ? '1' : undefined}
      data-inv-photo={a.photo || ''} data-ad-ouvert={ouvert ? '1' : undefined} data-ad-saisie={saisieN ? '1' : undefined} {...(attrs || {})}>
      {rap ? <span className="n-ar-rapides" aria-hidden={ouvert ? undefined : 'true'} style={{ width: W }}>
        {rap.map((x) => <button key={x.cle} type="button" className="n-ar-rapide" data-ad-rapide={x.cle} tabIndex={ouvert ? 0 : -1}
          {...(x.gestes ? { 'data-ad-gestes': a.cle } : {})}
          {...(x.porte ? { 'data-agir': 'lecture', 'data-agir-ligne': 'dedans', 'data-agir-raison': x.porte.code || '', 'aria-disabled': 'true', title: x.porte.long || x.porte.raison } : {})}
          onClick={(e) => { e.stopPropagation(); if (x.porte) return; setOuvert(false); x.onClick(); }}>{Icon && x.icone ? <Icon name={x.icone} size={20}/> : null}<span>{x.libelle}</span>{x.porte ? <small className="vrm-agir-pc" data-agir-pc="">{x.porte.raison}</small> : null}</button>)}
      </span> : null}
      <span className="n-ar-glisse" data-nouveau-hote="" ref={corpsRef} style={rap ? { touchAction: 'pan-y' } : undefined} onPointerDown={bas} onPointerMove={bouge} onPointerUp={haut} onPointerCancel={haut}>
        <div {...(saisieN ? { role: 'group', 'data-ar-saisie': '' } : { onClick: clic })} className="n-ar-corps" data-n-famille="rangee" data-ar-brouillon={brouillon ? '1' : undefined} data-ar-cochee={selection ? (selection.cochee ? '1' : '0') : undefined}
          onContextMenu={plusG ? (e) => { e.preventDefault(); setOuvert(false); onGestes(a); } : undefined}>
          {saisieN ? null : <button type="button" className="n-ar-ouvrir" aria-labelledby={idRangee + 't ' + idRangee + 'p'}
            aria-pressed={selection ? (selection.cochee ? 'true' : 'false') : undefined} aria-disabled={grise ? 'true' : undefined}/>}
          {selection ? <span className="n-ar-coche" data-ad-coche={selection.cochee ? '1' : '0'} aria-hidden="true">{selection.cochee ? <Glyphe nom="check" taille={16}/> : null}</span> : null}
          <span className="n-ar-photo">{v4 ? <VignetteV4 src={a.photo || ''} taille={50} rayon={14}/> : <PhotoCadre a={a} Photo={Photo} taille={20}/>}<SigneEtat etat={b0} seul={!b || !!brouillon}/></span>
          {/* (9 déc., maquette v4 02) « Modèle · taille » ; dessous la plaque N° puis « Site · 3 j » ; à droite le prix et « ♡ 4 ». Aucune
              étiquette d'état sur la rangée (Julien : « enlève les textes de merde ») ; la raison d'une case grisée reste (sélection). */}
          {v4 ? <>
            <span className="n-ar-texte">
              {/* (14 déc.) titre sur 2 lignes : « · 42 » reste collé au dernier mot du modèle (jamais en tête de ligne — banc
                  nouveau-vendeur), par une boîte insécable ; le TEXTE reste le même, espaces ordinaires (banc studio-photo) */}
              {/* (17 déc., revue des actions groupées) En sélection, le titre prend toute la largeur ; la taille descend en ligne 2, après la plaque
                  (« Adidas Samba blanche ·… » coupait la taille). */}
              <span className="n-ar-titre" id={idRangee + 't'}><MarqueNouveau genre="annonces" id={a.cle} t={a.depuis}/>{a.titre ? titreSansTaille(a.titre, a.taille) : tr(brouillon ? (a.photo ? 'va.br.sansTitre' : 'va.br.vide') : 'egalite.sansTitre')}</span>
              <span className="n-ar-meta" data-ar-attente={a.numPasSu && !brouillon ? '' : undefined} style={a.numPasSu && !brouillon ? { visibility: 'hidden' } : undefined}>
                <EmplacementN a={a} selection={selection} onNumero={onNumero} enSaisie={saisieN} onSaisie={setSaisieN}/>
                {/* (23 déc., offres-v3 — Julien : « le 37 jours, j'aime pas », « le 47 favoris, mets-le en filtre ») La petite carte dit
                    « N° · taille · logos » ; l'âge et les favoris sont des filtres et des tris (et la fiche, « Statistiques »). */}
                {brouillon && comptes ? <MotCompte comptes={comptes} sites={sitesMeles}/> : null}
                {a.taille ? <span className="n-ar-v4-lieu" data-ar-taille={String(a.taille)}>{tr('listes.phrase.taille', { v: a.taille })}</span> : null}
                {/* (14 déc., Julien : « laisse bien les logos… ces choses inutiles, tu les enlèves ») Le site est SON logo (le nom au lecteur
                    d'écran), puis l'âge : « 295 [logo] 13 j » — moins de mots, la même information. */}
                {grise && selection.raison ? <span className="n-ar-v4-lieu" data-ad-raison="">{selection.raison}</span> : trace ? <span className="n-ar-v4-lieu">{texteTrace(trace)}</span>
                  : <>{/* (1er janv. 2027, Julien : « je peux pas voir si elles sont masquées d'un coup d'œil ») L'état se dit sur la rangée, sauf si le
                        filtre le dit déjà (`etatDit`) ; un brouillon a sa 2e ligne (d'où il vient). Remplace « aucune étiquette » du 9 déc. */}
                    {b && !brouillon ? <MotEtat etat={b} sansIcone/> : null}
                    {!brouillon && comptes ? <MotCompte comptes={comptes} sites={sitesMeles}/> : null}
                    {/* (31 déc.) dans l'espace d'un site, SA marque seule ne dit rien de plus : la place va au nom du compte */}
                    {/* … ; plusieurs sites mêlés : la marque est sur l'avatar de chaque compte (un site sans compte lu garde son logo) */}
                    {/* (29 déc., coutures) les sites VRAIS de l'article (`sitesTous`, avant la restriction de l'espace d'un site) */}
                    {((vrais) => (siteFixe && vrais.length === 1 && vrais[0] === siteFixe && comptes ? [] : sitesMeles && comptes ? vrais.filter((x) => !comptes.some((c) => c.site === x)) : vrais))(Array.isArray(a.sitesTous) ? a.sitesTous : a.sites).map((x) => <span key={x} className="n-ar-site-plein" data-site-pastille={x + ':plein'} style={{ display: 'contents' }}><LogoSite site={x} taille={16} nom={nomSite(x)}/></span>)}
                    {/* (23 déc.) pastille CREUSE : un site du vendeur où cet article n'est pas (encore) — la pleine dit « en ligne là-bas » */}
                    {Array.isArray(sitesVendeur) ? sitesVendeur.filter((x) => !(Array.isArray(a.sitesTous) ? a.sitesTous : a.sites).includes(x)).map((x) => <span key={'creux-' + x} className="n-ar-site-creux" data-ar-site-creux={x} data-site-pastille={x + (Array.isArray(a.sitesEnCours) && a.sitesEnCours.includes(x) ? ':encours' : ':creux')} role="img" aria-label={tr('carteTel.pasSur', { site: nomSite(x) })}><LogoSite site={x} taille={16} nom=""/></span>) : null}
                    {a.filigrane ? <MotFiligrane f={a.filigrane}/> : null}</>}
                {/* (31 déc.) d'où vient ce brouillon et quand il a été vu : sa 2e ligne */}
                {brouillon ? <LignesBrouillon b={brouillon}/> : null}
              </span>
            </span>
            <span className="n-ar-v4-droite" id={idRangee + 'p'}>{prix}</span>
          </> : <span className="n-ar-texte">
            <span className="n-ar-haut">
              <span className="n-ar-titre" id={idRangee + 't'}>{a.titre || tr('egalite.sansTitre')}</span>
              <span className="n-ar-droite" id={idRangee + 'p'}>{prix}</span>
            </span>
            {/* (8 déc., cases-fixes-2) N° pas encore posé par la numérotation (`numPasSu`) : la ligne d'infos tient sa place, invisible — le N° qui arrive ne pousse rien. */}
            <span className="n-ar-meta" data-ar-attente={a.numPasSu ? '' : undefined} style={a.numPasSu ? { visibility: 'hidden' } : undefined}>
              {(!groupe || a.sites.length > 1) ? a.sites.map((x) => <LogoSite key={x} site={x} taille={16} nom={nomSite(x)}/>) : null}
              {/* (8 déc., onglets v3) La plaque N° de la v3 (le chiffre seul, sans l'étiquette à encoche — « le crochet bizarre »). */}
              <EmplacementN a={a} selection={selection} onNumero={onNumero} enSaisie={saisieN} onSaisie={setSaisieN}/>
              <MotFiligrane f={a.filigrane}/>
              {b && b !== 'bloque' ? <MotEtat etat={b} className="n-ad-etiquette" sansIcone/> : null}
              {grise && selection.raison ? <span className="n-ad-etiquette" data-ad-raison="">{selection.raison}</span> : null}
              {signe ? <span className="n-ad-point" data-ad-signe={b0} role="img" aria-label={tr('tableau.etat.' + b0)}/> : null}
              {plusVue != null ? <span className="n-ad-etiquette" data-ad-conseil="plusvue" data-ad-plusvue={String(plusVue)}>{tr('af.pv.etiquette', { n: plusVue })}</span> : null}
              <span className="n-ar-stats">{bouts}</span>
            </span>
          </span>}
        </div>
        {onGestes && !selection && !plusG ? <BoutonPlus a={a} onGestes={onGestes} className="n-ar-plus"/> : null}
      </span>
    </div>
  );
}

export default CarteAnnonce;
