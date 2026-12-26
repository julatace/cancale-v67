// ══════════════════════════════════════════════════════════════════════════
// LA PAGE D'ACCUEIL PUBLIQUE — ce que voit quelqu'un qui ne connaît pas VRM
// ══════════════════════════════════════════════════════════════════════════
// (8 nov., refaite pour VENDRE ; 11 nov., pour TOUT revendeur ; 15 nov., au studio.)
// (1er déc. 2026, lot accueil-public — Julien : « commence à faire l'écran d'accueil ».)
// Refaite à l'identité EN SERVICE de l'app (src/natif/jetons.css, 26 nov. : CLAIR = monochrome,
// blanc pur, cartes #F3F3F3, encre noire ; SOMBRE = graphite #22262B, cartes #2E3339, accent vert) :
//   1. le PREMIER ÉCRAN : pour qui, la phrase, ce qu'elle couvre, UN bouton plein
//      (« Essayer gratuitement · 3 jours » — durée : ESSAI_JOURS), « Voir en exemple » (la vraie app, données
//      inventées, sans compte), le prix, le prérequis — et l'app d'aujourd'hui (mode
//      exemple) à l'écran, au téléphone comme à l'ordinateur, avec un mouvement léger ;
//   2. SIX BÉNÉFICES, courts, chacun montré : numéros, bordereaux, retraits, bénéfice réel,
//      compta/URSSAF, plusieurs comptes ;
//   3. trois étapes, le temps gagné (estimation), la confiance, les deux offres (montants des
//      CGV), les questions, la fin, le pied légal.
//   Sans friction (Julien, 1er déc.) : sur iPhone, le bouton principal reste joignable en bas
//   dès que celui du haut est sorti (jamais deux pleins à l'écran).
//
// ⚠️ AUCUNE PREUVE INVENTÉE (§2.3) : ni témoignage, ni nombre de vendeurs, ni note,
//    ni logo de presse ou de client. Les avis : ceux de l'API (src/accueil/avis.js), vide ou erreur ⇒ rien n'est rendu.
//    Chaque image est l'app réelle sur des données INVENTÉES et le dit (« Données d'exemple »).
// ⚠️ Le prix et l'essai viennent de src/accueil-reglages.js, comparés par le banc
//    aux CGV et au serveur (scripts/bancs/accueil.cjs).
// ⚠️ LÉGÈRE : cette page se charge AVANT l'app ; elle ne télécharge ni l'app ni le
//    film. Les captures sont en WebP (~40 Ko), au double de leur taille affichée,
//    chargées paresseusement sauf celles du premier écran. Le style vit dans
//    src/accueil/accueil.css. Le mouvement est en CSS seul (aucune bibliothèque).
// ⚠️ Les contrats `data-*` (prérequis, navigateurs, ordinateur nécessaire, accès
//    offert, contact, confiance) sont lus par les audits et les bancs : ne pas les retirer.
import React from 'react';
import { MentionTva } from './abonnement/MentionTva.jsx';   // (24 déc.) « TTC » ou « TVA non applicable, art. 293 B du CGI »
import { lazySur } from './chargementSur.js';   // (15 nov.) un morceau qui rate : relancé, puis rechargement propre ou « Mettre à jour VRM »
import { tr, listeDansLaLangue, monnaie } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import ChoixLangue from './i18n/ChoixLangue.jsx';
import { contactEmail, CONTACT_A_VENIR } from './contact.js';
import { ACCES_OFFERT, SANS_CARTE_BANCAIRE, PRIX_MOIS, PRIX_PRO_MOIS, PRIX_EXTENSION_MOIS, PRIX_PRO_AN, PRIX_EXTENSION_AN, PRIX_PRO_JOUR, MOIS_OFFERTS_AN, ESSAI_JOURS, PARRAINAGE_PUBLIC, VIDEO_ACCUEIL, SIMULATIONS_ACCUEIL, MOUVEMENT_ACCUEIL, FILM_ACCUEIL, ACCUEIL_MIS_A_JOUR, PRIX_ILLIMITE_MOIS } from './accueil-reglages.js';
// (21 déc., landing-seo) Les questions : une liste, la même que les données structurées du build (src/seo/pagesPubliques.js).
import { FAQ_IDS, reponsesFaq } from './accueil/faq.js';
// (21 déc., landing-seo) La mesure des parcours (Clarity / PostHog) : préparée, ÉTEINTE, jamais sans consentement.
import { mesureParcoursPrevue, mesureChargee } from './accueil/mesureParcours.js';
// (9 nov.) Deux offres : Solo (un compte vendeur par plateforme + comptes d'achat) et Pro (les ventes de tous les comptes).
import { OFFRES_VENDUES, LIMITES_OFFRES, inclusDe, lignesComparaison } from './abonnement/offresInclus.js';   // (21 déc.) les trois offres et ce qu'elles comprennent (api/_lib/plan-offres.js)   // (16 nov.) le petit module des offres (plan-regle.js les ré-exporte)
import { phraseEssaiPrix } from './offrePublique.js';   // (18 déc., B4) l'essai et le prix : UNE phrase pour toutes les pages publiques
import { useMoinsDeMouvement, useSansSouris } from './accueil-media.js';
// (15 nov.) Les liens d'entrée portent la suite de l'adresse (code d'un partenaire, utm…) jusqu'au formulaire.
import { lienEntree } from './accueil/lienEntree.js';
import { lireAvis } from './accueil/avis.js';   // (1er déc.) les VRAIS avis (api/compte ?mode=avis&vue=publics), sinon rien
// (11 nov., lot temps-gagne) Le calculateur « le temps que VRM te fait gagner » : un morceau à
// part, demandé à l'approche de sa section (le fichier d'entrée a un budget de poids).
const TempsGagne = lazySur(() => import('./accueil/TempsGagne.jsx'));
// (5 nov.) Les navigateurs où l'extension SERVIE s'installe : une source, la même
// que l'app — jamais « Chrome obligatoire ». Module léger.
import { navigateursServis, NAVS_ORDINATEUR_TEXTE as NAVS_ORDI } from './navigateursServis.js';
// (14 nov., idée d'accueil 146 ; 1er déc. : la section vidéo) Un morceau à part, sous la ligne de flottaison :
// il ne pèse rien dans le fichier d'entrée ; la vidéo elle-même n'est demandée qu'au toucher.
const AccueilVideo = lazySur(() => import('./accueil/AccueilVideo.jsx'));
// (21 déc., landing-seo) Le bandeau de consentement : un morceau à part, demandé SEULEMENT si une mesure est configurée.
const ConsentementMesure = lazySur(() => import('./accueil/ConsentementMesure.jsx'));
const Simulations = lazySur(() => import('./accueil/Simulations.jsx'));
// (23 déc., accueil-parcours) « Regarde VRM travailler » : cinq scènes animées, un morceau à part demandé à l'approche.
const Demonstration = lazySur(() => import('./accueil/Demonstration.jsx'));
// (23 déc.) « Installer l'extension » : la fiche du Chrome Web Store quand elle est posée (src/extensionLien.js), sinon le zip.
import { lienAjouterExtension, ajoutParBoutique } from './extensionLien.js';
// (22 déc., lot accueil-iphone) Le film de 30 s : un morceau à part, demandé à l'approche de sa section (rien avant de défiler).
const FilmVente = lazySur(() => import('./accueil/FilmVente.jsx'));
// (3 déc.) Pas d'Inter sur la page publique : la police du système (src/accueil/accueil.css, `--police`).
import { PLATEFORMES_BIENTOT_PUBLIC } from './plateformesOuvertesApp.js';   // (22 déc.) Leboncoin, eBay, Vestiaire « Bientôt »
import './accueil/accueil.css';               // le style de la page (1er déc. : l'identité en service)
import './abonnement/choixForfait.css';   // (21 déc. soir) les cartes d'offres à la VTools, portée `data-offres-vtools`
const SERVIS = navigateursServis();

// ── Les captures (public/accueil/, scripts/accueil-captures.cjs) ────────────
// Taille réelle des fichiers : téléphone 780 × 1688 (390 px affichés, ×2),
// ordinateur 1600 × 1000 (1440 × 900 réduits).
const TEL = { w: 780, h: 1688 };
// (7 déc., accueil-design) Un écran n'est JAMAIS un rectangle noir : tant que la capture n'est pas là (pas encore
// demandée, en route sur un réseau lent), on voit l'esquisse de l'app (barres grises, décor) ; si elle ne se charge
// pas, on le DIT et on propose l'app en exemple. `data-ecran` = attente · ok · rate (lu par le banc accueil-design).
function Capture({ nom, alt, taille = TEL, paresseuse = true, prioritaire = false, pret = true, sombre = false }) {
  const [etat, setEtat] = React.useState('attente');
  const img = React.useRef(null);
  // Une image déjà en cache peut être prête avant que React n'écoute : on la lit une fois montée. « Ratée » ne se
  // décide QUE sur l'erreur du navigateur (une image paresseuse pas encore demandée peut se dire « complète » sans pixels).
  React.useEffect(() => { const i = img.current; if (i && i.complete && i.naturalWidth > 0) setEtat('ok'); }, [pret]);
  return (
    <span className="av-ecran" data-ecran={pret ? etat : 'attente'} style={{ aspectRatio: `${taille.w} / ${taille.h}` }}>
      <span className="av-esquisse" aria-hidden="true"><i /><i /><i /><i /><i /><i /></span>
      {pret && etat !== 'rate' && (
        <picture data-capture={nom}>
          {!sombre && <source srcSet={`/accueil/${nom}-sombre.webp`} media="(prefers-color-scheme: dark)" type="image/webp" />}
          <img ref={img} src={`/accueil/${nom}-${sombre ? 'sombre' : 'clair'}.webp`} alt={alt} width={taille.w} height={taille.h}
            loading={paresseuse ? 'lazy' : 'eager'} decoding="async" {...(prioritaire ? { fetchpriority: 'high' } : {})}
            onLoad={() => setEtat('ok')} onError={() => setEtat('rate')} />
        </picture>
      )}
      {pret && etat === 'rate' && (
        <span className="av-ecran-rate" data-capture-rate={nom}>
          <span className="av-cache">{alt}</span>
          <span>{tr('accueil.capture.rate')}</span>
          <a className="av-lien" href="/?exemple">{tr('accueil.cta.voirExemple')}<span aria-hidden="true">›</span></a>
        </span>
      )}
    </span>
  );
}

// ── Les bénéfices, montrés ──────────────────────────────────────────────────
// Les textes vivent dans les dictionnaires (src/i18n/langues/fr-accueil.js et ses quatre traductions)
// (`accueil.moment.<id>.titre|texte|alt`) : ici, l'ordre et les captures.
// (7 déc., accueil-design — « quelque chose de parfait qui va convertir ») La page resserrée : TROIS bénéfices montrés
// en grand (le bordereau tamponné de son N°, le N° jamais redonné, la compta datée au versement), puis les plateformes
// (la capture d'Annonces). Les tuiles « L'app telle qu'elle est » et l'« avant / avec » sont retirées : elles redisaient
// les bénéfices et allongeaient la page de 2 000 px au téléphone. Simulations rallumées ⇒ elles remplacent les trois idées.
const MOMENTS = [
  { id: 'expedier', capture: 'expedier' },
  { id: 'numeros', capture: 'numeros' },
  { id: 'compta', capture: 'compta' },
  { id: 'comptes', capture: 'comptes' },
];
const IDEES = SIMULATIONS_ACCUEIL ? [] : MOMENTS.filter((m) => m.id !== 'comptes');
const texteMoment = (id, champ) => tr(`accueil.moment.${id}.${champ}`);
// (1er déc.) Une coche fine (décor), et les trois peurs levées sous le héros.
const Coche = () => <svg className="av-coche" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>;
// (21 déc., landing-seo) « Paiement sécurisé » : un cadenas au même trait que la coche (décor).
const Cadenas = () => <svg className="av-coche" viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 7.5h7v6h-7zM6 7.5V5.5a2 2 0 0 1 4 0v2" /></svg>;
// (10 déc., revue du coordinateur) Les trois bénéfices : une icône au trait (décor), un titre, une ligne. Plus de capture d'avant.
const ICONES_BENEF = {
  expedier: 'M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z',
  numeros: 'M4 7h16M4 17h16M9 3L7 21M17 3l-2 18',
  compta: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
};

// ── Les questions : une question (h3), sa réponse. Une réponse ne promet que
//    ce que le code fait ; `si` cache une question quand elle n'a plus lieu d'être.
// (11 nov., lot traduction) Les questions : `accueil.faq.<id>.q` et ses réponses dans les dictionnaires.
// (10 déc., revue du coordinateur) TROIS questions : le risque pour mon compte, eBay seul, l'arrêt. Le reste vit dans l'aide
// et les pages du pied (Aide, Tarifs, État du service, Confiance, confidentialité).
// (21 déc., landing-seo — conseils GEO #98, #125) NEUF questions FACTUELLES, toujours repliées (seule la question se lit) :
// ce que c'est, le prix, le gratuit, les sites, le risque, eBay seul, l'ordinateur, l'URSSAF, l'arrêt. Le texte des réponses vient
// de src/accueil/faq.js, le MÊME que le bloc `FAQPage` des données structurées (le build les écrit de la même fonction).
// Ici, seulement les liens que la page ajoute après le texte.
const LIENS_FAQ = {
  blocage: () => [<a key="r" href="/aide/compte-vinted" data-lien-risque="">{tr('accueil.faq.blocage.lien')}</a>, <a key="f" href="/confiance" data-lien-confiance="">{tr('legal.confiance')}</a>],
  urssaf: () => [<a key="d" href="/combien-je-declare" data-lien-declare="">{tr('accueil.faq.urssaf.lien')}</a>],
  ordinateur: () => [<a key="x" href="/aide/extension">{tr('accueil.faq.extension.lien')}</a>],
  // (23 déc., accueil-parcours) les données : le lien vers la politique de confidentialité.
  securite: () => [<a key="c" href="/legal/confidentialite.html">{tr('accueil.faq.securite.lien')}</a>],
};
const FAQ = FAQ_IDS.map((id) => ({ id, r: (prixTexte) => [...reponsesFaq(id, tr, prixTexte), ...(LIENS_FAQ[id] ? LIENS_FAQ[id]() : [])] }));
// (23 déc., accueil-parcours) La confiance, montrée : trois engagements que le code tient (CLAUDE.md §3 « garde-fous »).
const CONFIANCE = [
  { id: 'donnees', ic: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z' },
  { id: 'plafonds', ic: 'M4 20h16M7 16V9M12 16V5M17 16v-4' },
  { id: 'captcha', ic: 'M6 6h12v12H6zM10 10h4v4h-4z' },
];

const LEGAL = [
  ['legal.cgv', '/legal/cgv.html'], ['legal.cgu', '/legal/cgu.html'], ['legal.confidentialite', '/legal/confidentialite.html'],
  ['legal.mentions', '/legal/mentions-legales.html'], ['legal.cookies', '/legal/cookies.html'],
];

export default function Accueil({ onEntrer }) {
  const langue = useLangue();
  const moinsSysteme = useMoinsDeMouvement();
  // (1er déc., Julien : « aucun mouvement pour l'instant ») MOUVEMENT_ACCUEIL éteint ⇒ la page se comporte comme sous
  // « Réduire les animations » : rien n'apparaît, ne glisse ni ne flotte (src/accueil-reglages.js).
  const moins = moinsSysteme || !MOUVEMENT_ACCUEIL;
  const sansSouris = useSansSouris();
  // (5 déc.) Le trafic de l'accueil pour l'Administration : une vue, « Essayer », « Se connecter » — rien d'autre.
  // Chargé à part (le fichier d'entrée ne grossit pas) ; un morceau qui rate ⇒ rien n'est compté, rien ne casse.
  React.useEffect(() => {
    let fin = () => {}, mort = false;
    import('./accueil/visite.js').then((m) => { if (!mort) fin = m.suivreVisites('accueil'); }).catch(() => {});
    return () => { mort = true; fin(); };
  }, []);
  // Le fond du DOCUMENT suit la page (sinon iOS peint un autre fond au rebond).
  React.useEffect(() => {
    const avant = document.body.style.background, titre = document.title;
    let mq = null;
    const poser = () => { document.body.style.background = mq && mq.matches ? '#22262B' : '#FFFFFF'; };
    try { mq = window.matchMedia('(prefers-color-scheme: dark)'); mq.addEventListener && mq.addEventListener('change', poser); } catch (_) {}
    poser();
    document.title = tr('accueil.titrePage');
    return () => { try { mq && mq.removeEventListener && mq.removeEventListener('change', poser); } catch (_) {} document.body.style.background = avant; document.title = titre; };
  }, [langue]);

  // La barre : le verre dès 8 px ; « Essayer gratuitement » n'y paraît (ordinateur) — ou en bas
  // de l'écran (téléphone) — que quand le bouton du haut est sorti, et plus quand celui de la fin
  // est à l'écran (un seul bouton plein à la fois).
  const sentinelle = React.useRef(null), ctaHaut = React.useRef(null), ctaFin = React.useRef(null), ctaMilieu = React.useRef(null);
  const [defile, setDefile] = React.useState(false);
  const [hautSorti, setHautSorti] = React.useState(false);
  const [finVue, setFinVue] = React.useState(false);
  const [milieuVu, setMilieuVu] = React.useState(false);
  React.useEffect(() => {
    const obs = [];
    try {
      const a = new IntersectionObserver((es) => setDefile(!es[es.length - 1].isIntersecting));
      if (sentinelle.current) { a.observe(sentinelle.current); obs.push(a); }
      const b = new IntersectionObserver((es) => setHautSorti(!es[es.length - 1].isIntersecting), { rootMargin: '-56px 0px 0px 0px' });
      if (ctaHaut.current) { b.observe(ctaHaut.current); obs.push(b); }
      const c = new IntersectionObserver((es) => setFinVue(es[es.length - 1].isIntersecting));
      if (ctaFin.current) { c.observe(ctaFin.current); obs.push(c); }
      const m = new IntersectionObserver((es) => setMilieuVu(es[es.length - 1].isIntersecting));
      if (ctaMilieu.current) { m.observe(ctaMilieu.current); obs.push(m); }
    } catch (_) {}
    return () => obs.forEach((o) => { try { o.disconnect(); } catch (_) {} });
  }, []);
  // (1er déc.) Un seul plein à l'écran : le bouton répété au milieu de la page et celui de la fin effacent ceux de la barre.
  const ctaNav = hautSorti && !milieuVu && !finVue;
  const collant = ctaNav;

  // (1er déc.) Les simulations : un morceau à part, demandé quand leur zone approche.
  const zoneSimulations = React.useRef(null);
  const [simulationsPretes, setSimulationsPretes] = React.useState(false);
  // (22 déc.) Le film : demandé quand sa zone approche (même règle que les simulations).
  const zoneFilm = React.useRef(null);
  const [filmPret, setFilmPret] = React.useState(false);
  React.useEffect(() => {
    if (!FILM_ACCUEIL) return undefined;
    let io = null;
    try {
      io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setFilmPret(true); io.disconnect(); } }, { rootMargin: '0px 0px 40% 0px' });
      if (zoneFilm.current) io.observe(zoneFilm.current);
    } catch (_) { setFilmPret(true); }
    return () => { try { io && io.disconnect(); } catch (_) {} };
  }, []);
  React.useEffect(() => {
    const obs = [];
    try {
      const sim = SIMULATIONS_ACCUEIL && new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSimulationsPretes(true); sim.disconnect(); } }, { rootMargin: '0px 0px 30% 0px' });
      if (sim && zoneSimulations.current) { sim.observe(zoneSimulations.current); obs.push(sim); }
    } catch (_) { setSimulationsPretes(true); }
    return () => obs.forEach((o) => { try { o.disconnect(); } catch (_) {} });
  }, []);

  // (23 déc.) La démonstration : demandée quand sa zone approche (le fichier d'entrée ne grossit pas).
  const zoneDemo = React.useRef(null);
  const [demoPrete, setDemoPrete] = React.useState(false);
  React.useEffect(() => {
    let io = null;
    try {
      io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setDemoPrete(true); io.disconnect(); } }, { rootMargin: '0px 0px 60% 0px' });
      if (zoneDemo.current) io.observe(zoneDemo.current);
    } catch (_) { setDemoPrete(true); }
    return () => { try { io && io.disconnect(); } catch (_) {} };
  }, []);

  // Le calculateur du temps gagné ne se télécharge qu'à l'ouverture de son repli (sous les offres).
  const [tempsPret, setTempsPret] = React.useState(false);

  // (1er déc.) Les avis : demandés à l'approche des offres (jamais au premier affichage) ; vide ou erreur ⇒ rien.
  const [avis, setAvis] = React.useState([]);
  React.useEffect(() => {
    let io = null, vivant = true;
    const lire = () => lireAvis().then((l) => { if (vivant) setAvis(l); });
    try {
      io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); lire(); } }, { rootMargin: '0px 0px 40% 0px' });
      const t = document.getElementById('prix'); if (t) io.observe(t);
    } catch (_) { lire(); }
    return () => { vivant = false; try { io && io.disconnect(); } catch (_) {} };
  }, []);

  // Apparition au défilement — seulement si le mouvement est permis ET qu'un
  // observateur existe ; sinon tout reste visible.
  React.useEffect(() => {
    if (moins || typeof IntersectionObserver !== 'function') return;
    const blocs = Array.from(document.querySelectorAll('[data-reveil]'));
    let io = null;
    try {
      io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('vu'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
      blocs.forEach((b) => { b.classList.add('av-reveil'); io.observe(b); });
    } catch (_) { blocs.forEach((b) => b.classList.remove('av-reveil')); }
    return () => { try { io && io.disconnect(); } catch (_) {} };
  }, [moins]);

  const vers = (id) => (e) => { const el = document.getElementById(id); if (!el) return; e.preventDefault(); el.scrollIntoView({ behavior: moins ? 'auto' : 'smooth', block: 'start' }); };
  // L'app ne se télécharge que quand on montre l'intention d'entrer.
  const prepare = () => { try { import('./App.jsx'); } catch (_) {} };
  // De vrais liens (`/?inscription`, `/?connexion`, avec la suite de l'adresse) : ils marchent
  // sans script ; avec, l'app s'ouvre sans recharger la page.
  // (21 déc., landing-seo) Une mesure de parcours qui tourne (consentie) ⇒ un VRAI chargement : elle ne suit jamais dans l'app.
  const entrer = (mode) => (e) => { if (!onEntrer || e.metaKey || e.ctrlKey || e.shiftKey || mesureChargee()) return; e.preventDefault(); onEntrer(mode); };
  const hrefInscription = lienEntree('inscription'), hrefConnexion = lienEntree('connexion');
  // (1er déc., passe conversion) Le bouton dit le bénéfice ; l'essai et « sans carte » sont dits juste dessous.
  const texteEssayer = tr('accueil.cta.essayer');
  // ⚠️ Des fonctions qui RENDENT un bouton, pas des composants déclarés ici
  //    (un composant redéfini à chaque rendu perdrait le focus clavier).
  const creer = (extra) => (
    <a href={hrefInscription} className="av-btn" data-cta="inscription" onPointerEnter={prepare} onFocus={prepare} onClick={entrer('up')} {...extra}>{texteEssayer}</a>
  );
  // (13 nov., lot 48) VRM rempli de données INVENTÉES, sans compte : un vrai lien
  // (`/?exemple`, src/modeExemple.js) — rien n'est enregistré, rien n'est envoyé ; le bandeau
  // « Exemple » de l'app propose « Créer mon compte » (exempleSansCompte). Une TOUCHE, jamais un second plein.
  const exemple = (extra) => (
    <a href="/?exemple" className="av-btn av-btn-exemple" data-cta="exemple" onPointerEnter={prepare} onFocus={prepare} {...extra}>{tr('accueil.cta.voirExemple')}</a>
  );
  // (23 déc., accueil-parcours) « Installer l'extension » : une TOUCHE (jamais un second plein). La fiche du Chrome Web Store
  // quand elle est posée et valide (src/extensionLien.js, EXTENSION_STORE_URL) ; sinon le zip, téléchargé.
  const lienExt = lienAjouterExtension();
  const extension = (extra) => (
    <a href={lienExt} className="av-btn av-btn-exemple" data-cta="extension" data-extension-lien={ajoutParBoutique() ? 'boutique' : 'zip'}
      {...(ajoutParBoutique() ? { target: '_blank', rel: 'noopener' } : { download: '' })} {...extra}>{tr('accueil.cta.extension')}</a>
  );
  const connexion = (extra) => (
    <a href={hrefConnexion} className="av-lien" onPointerEnter={prepare} onFocus={prepare} onClick={entrer('in')} {...extra}>{tr('auth.titre.in')}<span aria-hidden="true">›</span></a>
  );
  // La liste des navigateurs : la phrase française de la règle (« … ou Vivaldi ») ; ailleurs, la
  // même liste jointe dans la langue (Intl.ListFormat), les noms jamais traduits.
  const navsOrdi = langue === 'fr' ? NAVS_ORDI : listeDansLaLangue(SERVIS.ordinateur, langue);
  // Le prix : la valeur des CGV (« 16,99 », src/accueil-reglages.js) écrite telle quelle en
  // français, et dans le format de la langue ailleurs (« €16.99 ») — jamais une autre valeur.
  const prixLu = (p) => (langue === 'fr' ? <>{p}&nbsp;€</> : monnaie(Number(String(p).replace(',', '.'))));
  const prixTexte = (p) => (langue === 'fr' ? `${p} €` : monnaie(Number(String(p).replace(',', '.'))));
  return (
    <div className="av" data-accueil="" data-mouvement={MOUVEMENT_ACCUEIL ? 'oui' : 'non'}>
      <div className="av-sentinelle" ref={sentinelle} />
      <header className={`av-nav${defile ? ' defile' : ''}`}>
        <div className="av-in">
          <a className="av-marque" href="/" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: moins ? 'auto' : 'smooth' }); }} aria-label={tr('accueil.hautDePage')}>
            <img className="vrm-brand-asset" src="/vrm-icon-v5-96.png" alt="" width="28" height="28" />
            <b>VRM</b>
          </a>
          <nav className="av-liens" aria-label={tr('accueil.nav.sections')}>
            <a href="#demo" onClick={vers('demo')}>{tr('accueil.nav.demo')}</a>
            <a href="#fonctions" onClick={vers('fonctions')}>{tr('accueil.nav.fonctions')}</a>
            <a href="#prix" onClick={vers('prix')}>{tr('accueil.nav.prix')}</a>
            <a href="#faq" onClick={vers('faq')}>{tr('accueil.nav.questions')}</a>
            <a href="/aide">{tr('accueil.nav.aide')}</a>
          </nav>
          <div className="av-droite">
            <a href={hrefConnexion} className="av-lien" data-cta-nav="connexion" onPointerEnter={prepare} onFocus={prepare} onClick={entrer('in')}>{tr('auth.titre.in')}</a>
            <a href={hrefInscription} className={`av-btn${ctaNav ? ' la' : ''}`} data-cta-nav="inscription" tabIndex={ctaNav ? 0 : -1} aria-hidden={ctaNav ? undefined : 'true'} onPointerEnter={prepare} onFocus={prepare} onClick={entrer('up')}>{tr('accueil.cta.essayer')}</a>
          </div>
        </div>
      </header>

      <main>
        {/* 1 · LE HÉROS — direction 1 choisie par Julien (1er déc.) : graphite, le texte à gauche, l'iPhone en perspective
            devant l'ordinateur, un halo vert discret. */}
        <section className="av-hero" data-section="hero">
          <div className="av-in av-hero-grille">
            <div className="av-hero-texte">
              <p className="av-pour" data-pour-qui=""><span>{tr('accueil.hero.pour')}</span></p>
              {/* (1er déc., titre choisi par Julien : « Vends. VRM s'occupe du reste. ») La 1re phrase seule sur sa ligne, la
                  suite en bloc équilibré (aucune ligne orpheline) ; le texte lu reste la phrase entière. */}
              {/* (1er déc., Julien : « le titre monte en fondu, mot par mot ») chaque mot dans son <span> (le texte lu reste
                  la phrase entière, espaces compris) ; « Réduire les animations » ⇒ posé d'emblée. */}
              <h1 className="av-h1" data-definition="">{(() => {
                const t = tr('accueil.hero.titre'); const i = t.indexOf('. ');
                let n = 0; const mots = (x) => x.split(' ').map((m, k, l) => <React.Fragment key={`${n}-${m}`}><span className={`av-mot${m === 'VRM' ? ' av-vrm' : ''}`} style={{ '--i': n++ }}>{m}</span>{k < l.length - 1 ? ' ' : ''}</React.Fragment>);
                return i > 0 ? <>{mots(t.slice(0, i + 1))} <span className="av-h1-suite">{mots(t.slice(i + 2))}</span></> : mots(t);
              })()}</h1>
              <p className="av-sous">{tr('accueil.hero.sousCourt')}</p>
              <div className="av-actions">
                {creer({ ref: ctaHaut })}
                {exemple()}
              </div>
              {/* (1er déc., passe conversion) Lever le risque sous le bouton : sans carte (tant que l'abonnement n'est pas exigé,
                  SANS_CARTE_BANCAIRE — audit-sans-carte), l'essai, la résiliation ; puis le prix des CGV, sans engagement. */}
              <div className="av-prix-ligne" data-prix-ligne="">
                <ul className="av-risque">
                  {SANS_CARTE_BANCAIRE && <li data-sans-carte-haut=""><Coche />{tr('accueil.risque.carte')}</li>}
                  <li data-essai={ESSAI_JOURS}><Coche />{tr('accueil.risque.essai', { n: ESSAI_JOURS })}</li>
                  <li><Coche />{tr('accueil.risque.resiliable')}</li>
                </ul>
                {/* (21 déc., décision finale de Julien) TROIS lignes courtes : Gratuit, Extension 10 €, Tout VRM 20 € — les montants
                    viennent d'api/_lib/plan-offres.js (par src/accueil-reglages.js). */}
                <p className="av-prix-puis" data-prix-offres="">
                  {OFFRES_VENDUES.map((cle) => (
                    <span key={cle} data-prix-ligne-offre={cle}><b>{tr('offres.nom.' + cle)} {cle === 'gratuit' ? tr('offres.prixGratuit') : tr('offres.prixMois', { prix: prixTexte(cle === 'pro' ? PRIX_PRO_MOIS : cle === 'illimite' ? PRIX_ILLIMITE_MOIS : PRIX_EXTENSION_MOIS) })}</b>{tr('offres.court.' + cle, { n: LIMITES_OFFRES[cle].comptesVinted })}</span>
                  ))}
                  {' '}<MentionTva/>
                </p>
              </div>
              {/* (1er déc., Julien : « mets les logos des plateformes ») « Marche avec » — usage nominatif : les marques telles
                  quelles, UNE règle : monochromes, gris clair, même hauteur, même ligne de base (Vinted : le V de Simple Icons, CC0,
                  avec son nom ; eBay : le mot de Simple Icons, CC0 ; Leboncoin et Vestiaire Collective : leur nom écrit — aucun logo
                  officiel propre disponible, jamais un faux logo). Les tracés : public/marques/*.svg, cadrés serrés depuis src/plateformes/marques.js. */}
              <div className="av-marques" data-marques="">
                <span className="av-marques-label">{tr('accueil.marques.label')}</span>
                <span className="av-marque-site av-marque-vinted"><i aria-hidden="true" />Vinted</span>
                {/* (22 déc., Julien) Leboncoin, eBay et Vestiaire Collective : « Bientôt » (api/_lib/plateformes-ouvertes.js, la vue
                    d'un client) — jamais présentés comme déjà disponibles. */}
                <span className="av-marques-bientot" data-marques-bientot={PLATEFORMES_BIENTOT_PUBLIC.join(',')}>
                  <span className="av-marques-bientot-mot">{tr('accueil.marques.bientot')}</span>
                  {PLATEFORMES_BIENTOT_PUBLIC.includes('leboncoin') ? <span className="av-marque-site" data-plateforme-bientot="leboncoin">Leboncoin</span> : null}
                  {PLATEFORMES_BIENTOT_PUBLIC.includes('ebay') ? <span className="av-marque-site av-marque-ebay" role="img" aria-label="eBay" data-plateforme-bientot="ebay"><i aria-hidden="true" /></span> : null}
                  {PLATEFORMES_BIENTOT_PUBLIC.includes('vestiaire') ? <span className="av-marque-site" data-plateforme-bientot="vestiaire">Vestiaire Collective</span> : null}
                </span>
              </div>
            </div>
            <figure className="av-scene" data-scene-haut="">
              {/* (10 déc., revue du coordinateur) L'aperçu : UN téléphone droit, entier, avec le vrai Aujourd'hui v4 (mode exemple,
                  scripts/accueil-captures.cjs). Ni inclinaison, ni ordinateur derrière, rien de rogné. */}
              <span className="av-scene-plateau">
                <span className="av-tel av-tel-haut"><Capture nom="journee" sombre paresseuse={false} prioritaire alt={tr('accueil.capture.iphone')} /></span>
              </span>
              <figcaption className="av-legende">{tr('accueil.capture.legende')}</figcaption>
            </figure>
          </div>
        </section>

        {/* 2 · LA VIDÉO (éteinte : VIDEO_ACCUEIL) — ni la section ni son morceau ne sont demandés. */}
        {VIDEO_ACCUEIL && <React.Suspense fallback={<section className="av-video av-video-attente" data-section="video" />}><AccueilVideo /></React.Suspense>}
        {/* 2 bis · LE FILM DE 30 S (22 déc.) : une vente, le bordereau, le robot qui fête — fausses données, sur SON toucher. */}
        {FILM_ACCUEIL && <div className="av-film-zone" ref={zoneFilm} data-film-zone="">{filmPret ? <React.Suspense fallback={<div className="av-film-attente" />}><FilmVente /></React.Suspense> : <div className="av-film-attente" />}</div>}

        {/* 2 bis · « REGARDE VRM TRAVAILLER » (23 déc., accueil-parcours) : cinq scènes animées, données d'exemple dites. */}
        <section className="av-demo" id="demo" data-section="demo" ref={zoneDemo}>
          <div className="av-in">
            <div className="av-tete" data-reveil="">
              <h2 className="av-h2">{tr('accueil.demo.titre')}</h2>
              <p className="av-chapo">{tr('accueil.demo.chapo')}</p>
            </div>
            {demoPrete
              ? <React.Suspense fallback={<div className="av-demo-attente" />}><Demonstration /></React.Suspense>
              : <div className="av-demo-attente" />}
          </div>
        </section>

        {/* 3 · TROIS BÉNÉFICES (10 déc., revue du coordinateur — Julien : « trop d'écriture ») : une icône, un titre, UNE ligne
            grise de 8 mots au plus. Aucun paragraphe, aucune capture d'avant. Simulations rallumées ⇒ elles à la place. */}
        <section className="av-fonctions" id="fonctions" data-section="fonctions">
          <div className="av-in">
            <div className="av-tete av-tete-centre" data-reveil="">
              <h2 className="av-h2">{tr('accueil.benef.titre')}</h2>
            </div>
            {SIMULATIONS_ACCUEIL ? (
              <div className="av-simulations-zone" ref={zoneSimulations}>
                {simulationsPretes
                  ? <React.Suspense fallback={<div className="av-simulations-attente" />}><Simulations /></React.Suspense>
                  : <div className="av-simulations-attente" />}
              </div>
            ) : (
              <ul className="av-benefs">
                {IDEES.map(({ id }) => (
                  <li key={id} className="av-benef" data-idee={id} data-reveil="">
                    <svg className="av-ic" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONES_BENEF[id]} /></svg>
                    <h3 className="av-benef-titre">{texteMoment(id, 'titre')}</h3>
                    <p className="av-benef-ligne">{tr(`accueil.benef.${id}`)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* 4 · COMMENT ÇA MARCHE — trois étapes, une ligne chacune (eBay se relie sans extension) ; ce qu'il faut (l'extension,
            l'ordinateur, les navigateurs servis) derrière un « ? ». Puis l'appel répété (un seul plein à l'écran). */}
        <section className="av-etapes-section" id="comment" data-section="comment">
          <div className="av-in">
            <div className="av-tete" data-reveil="">
              <h2 className="av-h2" data-prerequis-ordinateur="">{tr('accueil.comment.titre')}</h2>
            </div>
            <ol className="av-etapes" data-reveil="">
              <li><span className="n">1</span><div><h3>{tr('accueil.etape1.titre')}</h3><p>{tr('accueil.comment.1')}{ACCES_OFFERT && <span data-sans-carte="">{tr('accueil.etape1.sansCarte')}</span>}</p></div></li>
              {/* (23 déc., Julien : « il faut que la personne crée le compte d'abord ») 1 compte, 2 l'extension, 3 VRM fait le reste. */}
              <li data-etape="extension"><span className="n">2</span><div><h3>{tr('accueil.comment.ext.titre')}</h3><p>{tr('accueil.comment.ext', { navs: navsOrdi })}</p></div></li>
              <li data-etape="reste"><span className="n">3</span><div><h3>{tr('accueil.comment.reste.titre')}</h3><p>{tr('accueil.comment.reste')}</p></div></li>
            </ol>
            <details className="av-besoin" data-besoin="">
              <summary><span className="av-besoin-q" aria-hidden="true">?</span>{tr('accueil.comment.besoin')}</summary>
              <div className="av-notes">
                {/* Ce qui est VRAI (1er et 5 nov.) : VRM lit Vinted par l'extension, dans le navigateur de l'ordinateur ;
                    le téléphone consulte et commande. Pas « Chrome obligatoire » : la liste des navigateurs SERVIS. */}
                <div className="av-note av-prereq" data-prerequis="" data-variante={sansSouris ? 'tactile' : 'souris'} data-navigateurs={SERVIS.ordinateur.join(',')} data-lecture-telephone={SERVIS.lectureTelephone ? 'oui' : 'non'}>
                  {sansSouris
                    ? tr('accueil.prereq.tactile', { navigateurs: navsOrdi })
                    : tr('accueil.prereq.souris', { navigateurs: navsOrdi })}
                </div>
                <p className="av-note" data-ordinateur-necessaire="">{tr('accueil.note.ordinateur')}</p>
                {SERVIS.essai.length > 0 && <p className="av-note" data-navigateurs-essai={SERVIS.essai.join(',')}>{tr('accueil.note.essai', { essai: SERVIS.essai.join(', '), pasEncore: SERVIS.pasEncore.join(', ') })}</p>}
                <p className="av-note"><a className="av-lien" href="/aide/extension">{tr('accueil.faq.extension.lien')}<span aria-hidden="true">›</span></a></p>
              </div>
            </details>
            <div className="av-actions av-actions-etapes">
              {creer({ ref: ctaMilieu, 'data-cta': 'inscription-milieu' })}
              {extension({ 'data-cta': 'extension-milieu' })}
            </div>
          </div>
        </section>

        {/* 5 · « Ils utilisent VRM » : seulement de VRAIS avis, choisis par Julien et acceptés par leur auteur
            (src/accueil/avis.js ⇐ api/compte ?mode=avis&vue=publics). Vide ou erreur ⇒ la section n'existe pas (§2.3). */}
        {avis.length > 0 && (
          <section className="av-avis" data-section="avis" data-avis={avis.length}>
            <div className="av-in">
              <h2 className="av-h2">{tr('accueil.avis.titre')}</h2>
              <div className="av-avis-grille">
                {avis.map((a) => <figure key={a.prenom + a.texte} className="av-avis-carte" data-avis-carte=""><p>{a.texte}</p><figcaption>{a.prenom}{a.mois ? ` · ${new Intl.DateTimeFormat(langue, { month: 'long', year: 'numeric' }).format(new Date(a.mois + '-15'))}` : ''}</figcaption></figure>)}
              </div>
            </div>
          </section>
        )}

        {/* 5 bis · LA CONFIANCE (23 déc., accueil-parcours) : trois engagements tenus par le code, une ligne chacun. */}
        <section className="av-confiance" id="confiance" data-section="confiance">
          <div className="av-in">
            <div className="av-tete" data-reveil="">
              <h2 className="av-h2">{tr('accueil.confiance.titre')}</h2>
            </div>
            <ul className="av-confiance-grille" data-reveil="">
              {CONFIANCE.map((c) => (
                <li key={c.id} className="av-confiance-tuile" data-confiance-tuile={c.id}>
                  <svg className="av-ic" viewBox="0 0 24 24" aria-hidden="true"><path d={c.ic} /></svg>
                  <h3>{tr(`accueil.confiance.${c.id}.titre`)}</h3>
                  <p>{tr(`accueil.confiance.${c.id}.texte`)}</p>
                </li>
              ))}
            </ul>
            <p className="av-confiance-lien"><a className="av-lien" href="/confiance" data-lien-confiance="">{tr('legal.confiance')}<span aria-hidden="true">›</span></a></p>
          </div>
        </section>

        {/* 6 · LES OFFRES (10 déc., revue du coordinateur) : le nom, le prix, ce que chacune comprend en UNE ligne. Le détail
            (comptes d'achat, aperçu sans abonnement, paiement) vit sur /tarifs et dans les CGV, à un toucher. */}

        <section className="av-prix" id="prix" data-section="prix">
          <div className="av-in">
            <div className="av-tete" data-reveil="">
              <h2 className="av-h2">{tr('accueil.offres.titre')}</h2>
            </div>
            <div className="av-offres" data-reveil="" data-offres-vtools="">
              {/* (21 déc., décision finale de Julien) LES TROIS OFFRES, aucune autre : Gratuit, Extension, Tout VRM. Les noms et ce
                  qu'elles comprennent : tr('offres.*') ; les nombres et les montants : api/_lib/plan-offres.js (src/abonnement/offresInclus.js) ;
                  audit-offres-finales et le banc accueil les comparent aux CGV et au serveur. Rayon 12, aucune pastille. */}
              {OFFRES_VENDUES.map((cle) => {
                const prix = cle === 'pro' ? PRIX_PRO_MOIS : cle === 'illimite' ? PRIX_ILLIMITE_MOIS : cle === 'extension' ? PRIX_EXTENSION_MOIS : null;   // (22 déc.) Illimité AU prix de la source (il s'affichait « 0 € »)
                return (
                  <article key={cle} className={`av-offre av-offre-${cle}`} data-offre={cle} data-prix-offre={prix || '0'}>
                    {cle === 'pro' ? <span className="vf-reco" data-plus-choisi="">{tr('offres.recommande')}</span> : null}
                    <h3>{tr('offres.nom.' + cle)}</h3>
                    <div className="av-montant"><b>{prix ? prixLu(prix) : prixLu('0')}</b>{prix ? <span>{tr('accueil.prix.parMois')}</span> : null}{prix ? <> <MentionTva/></> : null}</div>
                    <ul className="av-inclus" data-inclus={cle}>
                      {inclusDe(cle).map(([k, p]) => <li key={k} data-inclus-ligne={k}><Coche />{tr(k, p)}</li>)}
                    </ul>
                  </article>
                );
              })}
            </div>
            {/* (21 déc., landing-seo — conseils #67, #24, #27, #60) Sous les cartes, sans toucher à leur style (portée VTools) :
                la réassurance (vraie : Stripe encaisse, le mois est sans engagement, la résiliation se fait dans l'app — aide
                « Résilier »), l'année (MOIS_PAYES_ANNUEL × le mois, CGV « Formule annuelle ») et le prix ramené au jour (Tout VRM,
                arrondi au centime SUPÉRIEUR). Puis le tableau « côte à côte », replié, le même que /tarifs (lignesComparaison). */}
            <ul className="av-rassure" data-rassure="">
              <li data-rassure-ligne="paiement"><Cadenas />{tr('accueil.rassure.paiement')}</li>
              <li data-rassure-ligne="engagement"><Coche />{tr('accueil.rassure.engagement')}</li>
              <li data-rassure-ligne="resilier"><Coche />{tr('accueil.risque.resiliable')}</li>
            </ul>
            <p className="av-prix-an" data-prix-an="">
              {tr('accueil.offres.an', { n: MOIS_OFFERTS_AN, nomExt: tr('offres.nom.extension'), ext: prixTexte(PRIX_EXTENSION_AN), nomPro: tr('offres.nom.pro'), pro: prixTexte(PRIX_PRO_AN) })}
              {' '}<span data-prix-jour={PRIX_PRO_JOUR}>{tr('accueil.offres.jour', { nom: tr('offres.nom.pro'), prix: prixTexte(PRIX_PRO_JOUR) })}</span>
              {' '}<MentionTva/>
            </p>
            <details className="av-comparer" data-comparer="">
              <summary><span>{tr('accueil.offres.comparer')}</span><span className="av-temps-plus" aria-hidden="true">+</span></summary>
              <div className="av-comparer-cadre">
                <table className="av-tableau" data-comparaison="">
                  <caption className="av-cache">{tr('accueil.offres.comparer')}</caption>
                  <thead><tr><td />{OFFRES_VENDUES.map((c) => <th key={c} scope="col" data-cmp-tete={c}>{tr('offres.nom.' + c)}</th>)}</tr></thead>
                  <tbody>
                    {(() => { const courtes = lignesComparaison(tr, { court: true }); return lignesComparaison(tr).map(([k, ...v], j) => (
                      <tr key={k} data-cmp={k}><th scope="row">{tr(`offres.cmp.${k}`)}</th>{v.map((x, i) => <td key={OFFRES_VENDUES[i]} data-cmp-offre={OFFRES_VENDUES[i]}><span className="av-cmp-long">{x}</span><span className="av-cmp-court" aria-hidden="true">{courtes[j][i + 1]}</span></td>)}</tr>
                    )); })()}
                  </tbody>
                </table>
              </div>
            </details>
            <div className="av-prix-pied" data-reveil="">
              <p><span data-essai={ESSAI_JOURS} data-offre-essai="">{phraseEssaiPrix(tr, prixTexte)}</span></p>
              {/* (1er déc.) Le parrainage : la règle d'api/_lib/parrainage-regle.js, seulement tant que le programme est ouvert. */}
              {PARRAINAGE_PUBLIC && <p className="petit" data-parrainage="">{tr('accueil.parrain.ligne')}</p>}
              <p className="petit"><a href="/tarifs" data-lien-tarifs="" data-lien-comparatif="">{tr('accueil.offres.comparer')}</a> · <a href="/tarifs">{tr('accueil.offres.tarifs')}</a> · <a href="/legal/cgv.html">{tr('legal.cgv')}</a></p>
            </div>
            {/* (11 nov., lot temps-gagne ; 1er déc. : replié sous les offres) Une ESTIMATION à partir des chiffres du
                visiteur — jamais un résultat de client. Le calculateur ne se télécharge qu'à l'ouverture (un vrai <details>). */}
            <details className="av-temps" id="temps" data-section="temps" onToggle={(e) => { if (e.currentTarget.open) setTempsPret(true); }}>
              <summary className="av-temps-resume"><span className="av-h3">{tr('accueil.temps.titre')}</span><span className="av-temps-badge" data-estimation-badge="">{tr('accueil.temps.badge')}</span><span className="av-temps-plus" aria-hidden="true">+</span></summary>
              <React.Suspense fallback={<div className="av-temps-attente" />}>
                {tempsPret ? <TempsGagne /> : <div className="av-temps-attente" />}
              </React.Suspense>
            </details>
          </div>
        </section>

        {/* 7 · TROIS QUESTIONS, repliées : le risque pour son compte (la confiance vit dans la réponse), eBay seul, l'arrêt. */}
        <section className="av-faq" id="faq" data-section="faq" data-faq="">
          <div className="av-in av-faq-grille">
            <h2 className="av-h2">{tr('accueil.faq.titre')}</h2>
            <div className="av-faq-texte">
              {FAQ.map((q) => (
                <details key={q.id} className="av-faq-q" data-question="" {...(q.id === 'blocage' ? { 'data-confiance': '' } : {})}>
                  <summary><h3>{tr(`accueil.faq.${q.id}.q`)}</h3><span className="av-faq-signe" aria-hidden="true" /></summary>
                  <div className="av-faq-r">
                    {q.r(prixTexte).map((x, i) => <p key={i}>{x}</p>)}
                    {q.id === 'blocage' && (
                      <>
                        <p>{tr('accueil.confiance.2')}</p>
                        <ul className="av-auto">
                          <li data-automatisme="">{tr('accueil.confiance.auto1')}</li>
                          <li data-automatisme="">{tr('accueil.confiance.auto2')}</li>
                        </ul>
                        <p>{tr('accueil.confiance.3')} {tr('accueil.confiance.4')}</p>
                      </>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* 8 · LA FIN — un titre vrai (sans nom ni photo) et l'appel : « Voir en exemple » est l'essai sans inscription. */}
        <section className="av-fin" data-section="fin">
          <div className="av-in" data-reveil="">
            <div className="av-fin-plaque">
              <h2 className="av-h2">{tr('accueil.fondateur.titre')}</h2>
              <div className="av-actions">
                {creer({ ref: ctaFin })}
                {extension({ 'data-cta': 'extension-fin' })}
              </div>
              <p className="av-fin-connexion">{exemple({ 'data-cta': 'exemple-fin', className: 'av-lien' })} · {connexion({ 'data-cta': 'connexion' })}</p>
            </div>
          </div>
        </section>
      </main>

      {/* (1er déc., « aucune friction ») Sur téléphone, le bouton principal reste sous le pouce dès que
          celui du haut est sorti — et s'efface quand celui de la fin arrive (un seul plein à l'écran). */}
      <div className={`av-collant${collant ? ' la' : ''}`} data-cta-collant="" aria-hidden={collant ? undefined : 'true'}>
        <a href={hrefInscription} className="av-btn" data-cta="inscription-collant" tabIndex={collant ? 0 : -1} onPointerEnter={prepare} onFocus={prepare} onClick={entrer('up')}>{texteEssayer}</a>
      </div>

      {/* (21 déc., landing-seo) La mesure des parcours : rien tant qu'elle n'est pas configurée (src/accueil-reglages.js). */}
      {mesureParcoursPrevue() && <React.Suspense fallback={null}><ConsentementMesure /></React.Suspense>}

      <footer className="av-pied">
        <div className="av-in">
          <div>
            <span className="marque">VRM</span>
            <span className="av-affiliation" data-affiliation="">© {new Date().getFullYear()} VRM · {tr('accueil.pied.affiliation')}</span>
            <span className="av-affiliation" data-audience="">{tr('accueil.pied.audience')}</span>
            {/* (21 déc., landing-seo — conseil #73) La date du CONTENU de la page (src/accueil-reglages.js), la même que les
                données structurées (`dateModified`) et le plan du site (`lastmod`). */}
            <time className="av-affiliation" data-mis-a-jour={ACCUEIL_MIS_A_JOUR} dateTime={ACCUEIL_MIS_A_JOUR}>{tr('accueil.pied.maj', { date: new Intl.DateTimeFormat(langue, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(ACCUEIL_MIS_A_JOUR + 'T12:00:00Z')) })}</time>
          </div>
          <nav aria-label={tr('accueil.pied.informations')}>
            <a href="/aide">{tr('accueil.nav.aide')}</a>
            <a href="/tarifs">{tr('accueil.nav.prix')}</a>
            <a href="/statut" data-statut="">{tr('accueil.pied.statut')}</a>
            <a href="/nouveautes" data-lien-nouveautes="">{tr('accueil.pied.nouveautes')}</a>
            <a href="/confiance" data-lien-confiance="">{tr('legal.confiance')}</a>
            {LEGAL.map(([l, h]) => <a key={h} href={h}>{tr(l)}</a>)}
            {mesureParcoursPrevue() && <button type="button" className="av-pied-bouton" data-mesure-gerer="" onClick={() => window.dispatchEvent(new Event('vrm-mesure-choisir'))}>{tr('accueil.mesure.gerer')}</button>}
            {/* CONTACT — une seule source (src/contact.js) ; vide ⇒ on le DIT (§2.3). */}
            {contactEmail()
              ? <a data-contact="" href={`mailto:${contactEmail()}`}>{tr('accueil.pied.contact')}</a>
              : <span data-contact="" data-contact-absent="">{tr('accueil.pied.contact')}{tr('commun.deuxPoints')}{CONTACT_A_VENIR}</span>}
          </nav>
          {/* (23 déc., international-ebay) Les documents légaux sont en français : hors du français, on le dit (traduit). */}
          {langue !== 'fr' ? <p className="petit" data-legal-fait-foi="">{tr('legal.francaisFaitFoi')}</p> : null}
          {/* (11 nov., lot traduction) La langue de la page : celle du navigateur par défaut, ou choisie ici. */}
          <ChoixLangue className="av-langue" />
        </div>
      </footer>
    </div>
  );
}
