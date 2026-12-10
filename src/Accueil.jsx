// ══════════════════════════════════════════════════════════════════════════
// LA PAGE D'ACCUEIL PUBLIQUE — ce que voit quelqu'un qui ne connaît pas VRM
// ══════════════════════════════════════════════════════════════════════════
// (8 nov., refaite pour VENDRE ; 11 nov., pour TOUT revendeur ; 15 nov., au studio.)
// (1er déc. 2026, lot accueil-public — Julien : « commence à faire l'écran d'accueil ».)
// Refaite à l'identité EN SERVICE de l'app (src/natif/jetons.css, 26 nov. : CLAIR = monochrome,
// blanc pur, cartes #F3F3F3, encre noire ; SOMBRE = graphite #22262B, cartes #2E3339, accent vert) :
//   1. le PREMIER ÉCRAN : pour qui, la phrase, ce qu'elle couvre, UN bouton plein
//      (« Essayer gratuitement · 7 jours »), « Voir en exemple » (la vraie app, données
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
import { lazySur } from './chargementSur.js';   // (15 nov.) un morceau qui rate : relancé, puis rechargement propre ou « Mettre à jour VRM »
import { tr, listeDansLaLangue, monnaie } from './i18n/index.js';
import { useLangue } from './i18n/react.js';
import ChoixLangue from './i18n/ChoixLangue.jsx';
import { contactEmail, CONTACT_A_VENIR } from './contact.js';
import { ACCES_OFFERT, SANS_CARTE_BANCAIRE, EXTENSION_SUR_LE_STORE, VESTIAIRE_BRANCHE, PRIX_MOIS, PRIX_PRO_MOIS, PRO_OUVERT, ESSAI_JOURS, PARRAINAGE_PUBLIC, VIDEO_ACCUEIL, SIMULATIONS_ACCUEIL, MOUVEMENT_ACCUEIL } from './accueil-reglages.js';
// (9 nov.) Deux offres : Solo (un compte vendeur par plateforme + comptes d'achat) et Pro (les ventes de tous les comptes).
import { OFFRES, prixCompteSupTexte } from '../api/_lib/plan-offres.js';   // (16 nov.) le petit module des offres (plan-regle.js les ré-exporte)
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
const Simulations = lazySur(() => import('./accueil/Simulations.jsx'));
// (3 déc.) Pas d'Inter sur la page publique : la police du système (src/accueil/accueil.css, `--police`).
import './accueil/accueil.css';               // le style de la page (1er déc. : l'identité en service)
const SERVIS = navigateursServis();

// ── Les captures (public/accueil/, scripts/accueil-captures.cjs) ────────────
// Taille réelle des fichiers : téléphone 780 × 1688 (390 px affichés, ×2),
// ordinateur 1600 × 1000 (1440 × 900 réduits).
const TEL = { w: 780, h: 1688 }, BUREAU = { w: 1600, h: 1000 };
// (7 déc., accueil-design) Un écran n'est JAMAIS un rectangle noir : tant que la capture n'est pas là (pas encore
// demandée, en route sur un réseau lent), on voit l'esquisse de l'app (barres grises, décor) ; si elle ne se charge
// pas, on le DIT et on propose l'app en exemple. `data-ecran` = attente · ok · rate (lu par le banc accueil-design).
function Capture({ nom, alt, taille = TEL, paresseuse = true, prioritaire = false, pret = true }) {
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
          <source srcSet={`/accueil/${nom}-sombre.webp`} media="(prefers-color-scheme: dark)" type="image/webp" />
          <img ref={img} src={`/accueil/${nom}-clair.webp`} alt={alt} width={taille.w} height={taille.h}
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

// Les pictogrammes des plateformes : un masque CSS (les fichiers SVG de public/brands, la couleur du texte).
// Décor : le NOM est toujours écrit à côté (lecteurs d'écran, usage nominatif).
const PLATEFORMES = ['vinted', 'leboncoin', 'ebay', 'vestiaire'];
const NOMS_SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective' };
const Picto = ({ site }) => <i className={`av-picto av-picto-${site}`} aria-hidden="true" />;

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
const PLATEFORMES_MOMENT = MOMENTS.find((m) => m.id === 'comptes');
const texteMoment = (id, champ) => tr(`accueil.moment.${id}.${champ}`);
// (1er déc.) Une coche fine (décor), et les trois peurs levées sous le héros.
const Coche = () => <svg className="av-coche" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" /></svg>;
const ASSURANCES = ['compte', 'donnees', 'appareils'];
const ICONES_ASSURANCE = {
  compte: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6zM9 12l2 2 4-4',
  donnees: 'M7 11V8a5 5 0 0110 0v3M6 11h12v9H6zM12 15v2',
  appareils: 'M3 5h13v9H3zM1 17h17M19 8h3v11h-3z',
};

// ── Les questions : une question (h3), sa réponse. Une réponse ne promet que
//    ce que le code fait ; `si` cache une question quand elle n'a plus lieu d'être.
// (11 nov., lot traduction) Les questions : `accueil.faq.<id>.q` et ses réponses dans les dictionnaires.
const FAQ = [
  // (1er déc., passe conversion) Dans l'ordre des peurs : le blocage, les données, le prix, l'ordinateur, les comptes, l'arrêt.
  // (7 déc., accueil-design) Sept questions au lieu de dix : « Pourquoi une extension ? » est dite dans la section des
  // plateformes (avec son lien), « Une autre question ? » dans le pied (Aide, État du service).
  { id: 'blocage', r: () => [tr('accueil.faq.blocage.r1'), tr('accueil.faq.blocage.r2'), <a key="r" href="/aide/compte-vinted" data-lien-risque="">{tr('accueil.faq.blocage.lien')}</a>] },
  // (10 déc., nouveau-vendeur — Julien : « des personnes qui prennent VRM juste pour eBay ») eBay seul, sans extension.
  { id: 'ebay', r: () => [tr('accueil.faq.ebay.r1'), tr('accueil.faq.ebay.r2')] },
  // (13 nov., lot 50) + la page publique « Ce que VRM fait — et ne fait jamais » (public/confiance.html).
  { id: 'securite', r: () => [tr('accueil.faq.securite.r1'), <a key="f" href="/confiance" data-lien-confiance="">{tr('legal.confiance')}</a>, <a key="c" href="/legal/confidentialite.html">{tr('accueil.faq.securite.lien')}</a>] },
  { id: 'prix', r: (prixLu) => [<>{tr('accueil.faq.prix.solo')}{prixLu(PRIX_MOIS)} {tr('accueil.prix.parMois')}. {tr('accueil.faq.prix.pro')}{prixLu(PRIX_PRO_MOIS)} {tr('accueil.prix.parMois')}{PRO_OUVERT ? '' : tr('accueil.offres.bientot')}.</>, tr('accueil.faq.prix.essai', { n: ESSAI_JOURS })] },
  { id: 'ordinateur', r: () => [tr('accueil.faq.ordinateur.r'), tr('accueil.faq.telephone.r2')] },
  { id: 'comptes', r: () => [tr('accueil.faq.comptes.r1'), tr('accueil.faq.comptes.r2'), tr('accueil.faq.comptes.r3')] },
  { id: 'arret', r: () => [tr('accueil.faq.arret.r1'), tr('accueil.faq.arret.r2')] },
  { id: 'baskets', r: () => [tr('accueil.faq.baskets.r')] },
  { id: 'vestiaire', si: () => !VESTIAIRE_BRANCHE, r: () => [tr('accueil.faq.vestiaire.r')] },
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

  // Les captures des tuiles ne se demandent qu'à l'approche de leur section (sinon le chargement
  // paresseux du navigateur, qui anticipe de plusieurs écrans, les tirerait au premier affichage).
  const [fonctionsPretes, setFonctionsPretes] = React.useState(false);
  // (1er déc.) Les simulations : un morceau à part, demandé quand leur zone approche.
  const zoneSimulations = React.useRef(null);
  const [simulationsPretes, setSimulationsPretes] = React.useState(false);
  React.useEffect(() => {
    const obs = [];
    try {
      // (7 déc., accueil-design) La page resserrée met les idées à 1 000 px du haut : on guette la PREMIÈRE idée (plus la
      // section, qui commence par son titre), un tiers d'écran avant qu'elle n'arrive — rien n'est tiré au premier affichage,
      // et l'esquisse tient la place pendant le chargement (jamais un cadre vide).
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setFonctionsPretes(true); io.disconnect(); } }, { rootMargin: '0px 0px 35% 0px' });
      const f = document.querySelector('[data-idee]') || document.querySelector('[data-section="plateformes"]'); if (f) { io.observe(f); obs.push(io); }
      const sim = SIMULATIONS_ACCUEIL && new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setSimulationsPretes(true); sim.disconnect(); } }, { rootMargin: '0px 0px 30% 0px' });
      if (sim && zoneSimulations.current) { sim.observe(zoneSimulations.current); obs.push(sim); }
    } catch (_) { setFonctionsPretes(true); setSimulationsPretes(true); }
    return () => obs.forEach((o) => { try { o.disconnect(); } catch (_) {} });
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
  const entrer = (mode) => (e) => { if (!onEntrer || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); onEntrer(mode); };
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
  const connexion = (extra) => (
    <a href={hrefConnexion} className="av-lien" onPointerEnter={prepare} onFocus={prepare} onClick={entrer('in')} {...extra}>{tr('auth.titre.in')}<span aria-hidden="true">›</span></a>
  );
  const ligneEssai = tr('accueil.essai', { n: ESSAI_JOURS });
  // La liste des navigateurs : la phrase française de la règle (« … ou Vivaldi ») ; ailleurs, la
  // même liste jointe dans la langue (Intl.ListFormat), les noms jamais traduits.
  const navsOrdi = langue === 'fr' ? NAVS_ORDI : listeDansLaLangue(SERVIS.ordinateur, langue);
  // Le prix : la valeur des CGV (« 16,99 », src/accueil-reglages.js) écrite telle quelle en
  // français, et dans le format de la langue ailleurs (« €16.99 ») — jamais une autre valeur.
  const prixLu = (p) => (langue === 'fr' ? <>{p}&nbsp;€</> : monnaie(Number(String(p).replace(',', '.'))));
  return (
    <div className="av" data-accueil="" data-mouvement={MOUVEMENT_ACCUEIL ? 'oui' : 'non'}>
      <div className="av-sentinelle" ref={sentinelle} />
      <header className={`av-nav${defile ? ' defile' : ''}`}>
        <div className="av-in">
          <a className="av-marque" href="/" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: moins ? 'auto' : 'smooth' }); }} aria-label={tr('accueil.hautDePage')}>
            <img className="vrm-brand-asset" src="/vrm-logo-v5-96.png" alt="" width="28" height="28" />
            <b>VRM</b>
          </a>
          <nav className="av-liens" aria-label={tr('accueil.nav.sections')}>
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
              <p className="av-sous">{tr('accueil.hero.sous')}</p>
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
                {/* (10 déc., nouveau-vendeur) Les deux offres en une ligne, ce que chacune comprend (montants des CGV ; Pro « bientôt » tant
                    qu'il est fermé). Elle REMPLACE « puis 16,99 €/mois » : le même prix ne s'écrit jamais deux fois. */}
                <p className="av-prix-puis" data-prix-offres="">{tr('accueil.prix.soloPro', {
                  solo: langue === 'fr' ? `${PRIX_MOIS}\u00a0€` : monnaie(Number(String(PRIX_MOIS).replace(',', '.'))),
                  pro: langue === 'fr' ? `${PRIX_PRO_MOIS}\u00a0€` : monnaie(Number(String(PRIX_PRO_MOIS).replace(',', '.'))),
                  bientot: PRO_OUVERT ? '' : tr('accueil.offres.bientot') })}</p>
              </div>
              {/* (1er déc., Julien : « mets les logos des plateformes ») « Marche avec » — usage nominatif : les marques telles
                  quelles, UNE règle : monochromes, gris clair, même hauteur, même ligne de base (Vinted : le V de Simple Icons, CC0,
                  avec son nom ; eBay : le mot de Simple Icons, CC0 ; Leboncoin et Vestiaire Collective : leur nom écrit — aucun logo
                  officiel propre disponible, jamais un faux logo). Les tracés : public/marques/*.svg, cadrés serrés depuis src/plateformes/marques.js. */}
              <div className="av-marques" data-marques="">
                <span className="av-marques-label">{tr('accueil.marques.label')}</span>
                <span className="av-marque-site av-marque-vinted"><i aria-hidden="true" />Vinted</span>
                <span className="av-marque-site">Leboncoin</span>
                <span className="av-marque-site av-marque-ebay" role="img" aria-label="eBay"><i aria-hidden="true" /></span>
                <span className="av-marque-site">Vestiaire Collective</span>
              </div>
            </div>
            <figure className="av-scene" data-scene-haut="">
              <span className="av-scene-plateau">
                <span className="av-ecran-bureau"><span className="av-ecran-barre" aria-hidden="true"><i /><i /><i /></span><Capture nom="bureau" taille={BUREAU} paresseuse={sansSouris} alt={tr('accueil.capture.bureau')} /></span>
                <span className="av-tel av-tel-haut"><Capture nom="journee" paresseuse={false} prioritaire alt={tr('accueil.capture.iphone')} /></span>
              </span>
              <figcaption className="av-legende">{tr('accueil.capture.legende')}</figcaption>
            </figure>
          </div>
        </section>

        {/* 2 · LES TROIS PEURS — chacune vraie (CLAUDE.md §3) : aucune suppression sans son accord, 50 actions/heure au plus ;
            aucun autre vendeur ne voit ses données ; l'extension sur l'ordinateur, tout se consulte sur iPhone. */}
        <section className="av-assure" data-section="assurances">
          <ul className="av-in av-assure-liste">
            {ASSURANCES.map((a) => (
              <li key={a} data-assurance={a} data-reveil="">
                <svg className="av-ic" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONES_ASSURANCE[a]} /></svg>
                <div><h2 className="av-assure-titre">{tr(`accueil.assure.${a}.titre`)}</h2><p>{tr(`accueil.assure.${a}.texte`)}</p></div>
              </li>
            ))}
          </ul>
        </section>

        {/* 3 · LA VIDÉO (éteinte : VIDEO_ACCUEIL) — ni la section ni son morceau ne sont demandés. */}
        {VIDEO_ACCUEIL && <React.Suspense fallback={<section className="av-video av-video-attente" data-section="video" />}><AccueilVideo /></React.Suspense>}

        {/* 4 · TROIS BÉNÉFICES, montrés en grand (7 déc., accueil-design) : le texte d'un côté, l'app réelle de l'autre,
            en alternance. Simulations rallumées ⇒ les quatre simulations animées à la place (un morceau à part). */}
        <section className="av-fonctions" id="fonctions" data-section="fonctions">
          <div className="av-in">
            <div className="av-tete av-tete-centre" data-reveil="">
              <h2 className="av-h2">{tr('accueil.journee.titre')}</h2>
              <p className="av-chapo">{tr(SIMULATIONS_ACCUEIL ? 'accueil.journee.chapo' : 'accueil.idees.chapo')}</p>
            </div>
            {SIMULATIONS_ACCUEIL ? (
              <div className="av-simulations-zone" ref={zoneSimulations}>
                {simulationsPretes
                  ? <React.Suspense fallback={<div className="av-simulations-attente" />}><Simulations /></React.Suspense>
                  : <div className="av-simulations-attente" />}
              </div>
            ) : (
              <div className="av-idees">
                {IDEES.map(({ id, capture }) => (
                  <article key={id} className="av-idee" data-idee={id} data-reveil="">
                    <div className="av-idee-texte">
                      <h3 className="av-idee-titre">{texteMoment(id, 'titre')}</h3>
                      <p>{texteMoment(id, 'texte')}</p>
                    </div>
                    <div className="av-idee-image">
                      <span className="av-tel av-tel-idee"><Capture nom={capture} pret={fonctionsPretes} alt={texteMoment(id, 'alt')} /></span>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* 5 · LES PLATEFORMES — les quatre sites, nommés (usage nominatif, pictogrammes monochromes), la capture d'Annonces
            (Vinted et Leboncoin dans une liste), et l'extension qui les lit (le prérequis, dit sans détour). */}
        <section className="av-plateformes" id="plateformes" data-section="plateformes">
          <div className="av-in">
            <article className="av-idee av-idee-plateformes" data-moment="comptes" data-reveil="">
              <div className="av-idee-texte">
                <h2 className="av-idee-titre">{texteMoment('comptes', 'titre')}</h2>
                <p>{texteMoment('comptes', 'texte')}</p>
                <ul className="av-sites" data-sites="">
                  {PLATEFORMES.map((p) => <li key={p} data-site={p}><Picto site={p} /><span>{NOMS_SITES[p]}</span></li>)}
                </ul>
                <p className="av-extension" data-moment="extension">
                  <b>{tr('accueil.moment.extension.titre')}</b> {tr('accueil.moment.extension.texte', { navigateurs: navsOrdi })}{' '}
                  <a className="av-lien" href="/aide/extension">{tr('accueil.faq.extension.lien')}<span aria-hidden="true">›</span></a>
                </p>
              </div>
              <div className="av-idee-image">
                <span className="av-tel av-tel-idee"><Capture nom={PLATEFORMES_MOMENT.capture} pret={fonctionsPretes} alt={texteMoment('comptes', 'alt')} /></span>
              </div>
            </article>
          </div>
        </section>

        {/* 6 · PRÊT EN TROIS ÉTAPES — et l'appel répété avant les prix (un seul plein à l'écran). */}
        <section className="av-etapes-section" id="comment" data-section="comment">
          <div className="av-in">
            <div className="av-tete" data-reveil="">
              <h2 className="av-h2" data-prerequis-ordinateur="">{tr('accueil.etapes.titre')}</h2>
            </div>
            <ol className="av-etapes" data-reveil="">
              <li><span className="n">1</span><div><h3>{tr('accueil.etape1.titre')}</h3><p>{tr('accueil.etape1.texte')}{ACCES_OFFERT && <span data-sans-carte="">{tr('accueil.etape1.sansCarte')}</span>}</p></div></li>
              <li><span className="n">2</span><div><h3>{tr('accueil.etape2.titre')}</h3><p>{tr(EXTENSION_SUR_LE_STORE ? 'accueil.etape2.store' : 'accueil.etape2.guide', { navigateurs: navsOrdi })}</p></div></li>
              <li><span className="n">3</span><div><h3>{tr('accueil.etape3.titre')}</h3><p>{tr('accueil.etape3.texte')}</p></div></li>
            </ol>
            <div className="av-actions av-actions-etapes">
              {creer({ ref: ctaMilieu, 'data-cta': 'inscription-milieu' })}
              {exemple({ 'data-cta': 'exemple-milieu' })}
            </div>
            <div className="av-notes">
              {/* Ce qui est VRAI (1er et 5 nov.) : VRM lit Vinted par l'extension, dans le navigateur de l'ordinateur ;
                  le téléphone consulte et commande. Pas « Chrome obligatoire » : la liste des navigateurs SERVIS.
                  (1er déc.) Descendu du premier écran dans les étapes, à la demande de Julien. */}
              <div className="av-note av-prereq" data-prerequis="" data-variante={sansSouris ? 'tactile' : 'souris'} data-navigateurs={SERVIS.ordinateur.join(',')} data-lecture-telephone={SERVIS.lectureTelephone ? 'oui' : 'non'}>
                {sansSouris
                  ? tr('accueil.prereq.tactile', { navigateurs: navsOrdi })
                  : tr('accueil.prereq.souris', { navigateurs: navsOrdi })}
              </div>
              <p className="av-note" data-ordinateur-necessaire="">{tr('accueil.note.ordinateur')}</p>
              {/* (1er déc., revue) « Le téléphone consulte… » retiré d'ici : il redisait la note du dessus et la FAQ « Faut-il un ordinateur ? ». */}
              {SERVIS.essai.length > 0 && <p className="av-note" data-navigateurs-essai={SERVIS.essai.join(',')}>{tr('accueil.note.essai', { essai: SERVIS.essai.join(', '), pasEncore: SERVIS.pasEncore.join(', ') })}</p>}
            </div>
          </div>
        </section>

        {/* 7 · « Ils utilisent VRM » : seulement de VRAIS avis, choisis par Julien et acceptés par leur auteur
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

        {/* 8 · LES OFFRES (+ l'estimation du temps gagné, repliée : elle ne se charge qu'à l'ouverture). */}
        <section className="av-prix" id="prix" data-section="prix">
          <div className="av-in">
            <div className="av-tete" data-reveil="">
              <h2 className="av-h2">{tr('accueil.offres.titre')}</h2>
              <p className="av-chapo">{tr('accueil.offres.chapo')}</p>
            </div>
            <div className="av-offres" data-reveil="">
              {/* Les noms et les phrases : OFFRES (api/_lib/plan-regle.js, la phrase
                  des Paramètres et du serveur). Les montants : PRIX_MOIS / PRIX_PRO_MOIS
                  (src/accueil-reglages.js), comparés aux CGV et au serveur par
                  scripts/audit-plans-solo-pro.cjs et le banc accueil. */}
              {[['solo', PRIX_MOIS, true], ['pro', PRIX_PRO_MOIS, PRO_OUVERT]].map(([cle, prix, ouvert]) => (
                <article key={cle} className={`av-offre av-offre-${cle}`} data-offre={cle} data-prix-offre={prix}>
                  {cle === 'solo' && <span className="av-recommande" data-recommande="">{tr('accueil.offres.recommande')}</span>}
                  <h3>{OFFRES[cle].nom}</h3>
                  <div className="av-montant"><b>{prixLu(prix)}</b><span>{tr('accueil.prix.parMois')}{ouvert ? '' : tr('accueil.offres.bientot')}</span></div>
                  {/* La phrase : en français CELLE du serveur (OFFRES) ; ailleurs sa traduction
                      (audit-traduction D9 : la clé française = la phrase du serveur). */}
                  <p data-offre-phrase={cle}>{langue === 'fr' ? OFFRES[cle].phrase : tr(`accueil.offre.${cle}.phrase`)}{ouvert ? '' : tr('accueil.offres.ouverture')}</p>
                  {cle === 'solo' && <ul className="av-inclus" data-inclus="">{[1, 2, 3, 4].map((k) => <li key={k}><Coche />{tr(`accueil.offres.inclus${k}`)}</li>)}</ul>}
                  {/* (13 nov., lot 56) Plusieurs comptes Vinted dès Solo : le supplément (une valeur, plan-regle.js). */}
                  {cle === 'solo' && <p className="av-supplement" data-solo-supplement="">{langue === 'fr' ? OFFRES.solo.supplement : tr('accueil.offre.solo.supplement').replace('{prix}', prixCompteSupTexte())}</p>}
                </article>
              ))}
            </div>
            <div className="av-prix-pied" data-reveil="">
              {ACCES_OFFERT && <p className="av-offert" data-acces-offert="">{tr('accueil.offres.gratuitLong')}</p>}
              <p><span data-essai={ESSAI_JOURS}>{ligneEssai}</span>{tr('accueil.offres.essai')}</p>
              {/* (1er déc.) Le parrainage : la règle d'api/_lib/parrainage-regle.js (−10 % sur le 1er mois
                  payé du filleul), seulement tant que le programme est ouvert (PARRAINAGE_PUBLIC). */}
              {PARRAINAGE_PUBLIC && <p className="petit" data-parrainage="">{tr('accueil.parrain.ligne')}</p>}
              <p className="petit">{tr('accueil.offres.sansAbonnement')}</p>
              <p className="petit">{tr('accueil.offres.paiement')}<a href="/legal/cgv.html">{tr('accueil.offres.cgv')}</a>.</p>
              {/* (14 nov., n° 144) Tout le détail : la page publique des tarifs. */}
              <p className="petit"><a href="/tarifs" data-lien-tarifs="">{tr('accueil.offres.tarifs')}</a></p>
            </div>
            {/* (11 nov., lot temps-gagne ; 1er déc. : replié sous les offres) Une ESTIMATION à partir des chiffres du
                visiteur, geste par geste — jamais un résultat de client (src/accueil/tempsGagne.js). Le calculateur ne se
                télécharge qu'à l'ouverture (souris, doigt ou clavier : c'est un vrai <details>). */}
            <details className="av-temps" id="temps" data-section="temps" onToggle={(e) => { if (e.currentTarget.open) setTempsPret(true); }}>
              <summary className="av-temps-resume"><span className="av-h3">{tr('accueil.temps.titre')}</span><span className="av-temps-badge" data-estimation-badge="">{tr('accueil.temps.badge')}</span><span className="av-temps-plus" aria-hidden="true">+</span></summary>
              <p className="av-chapo">{tr('accueil.temps.chapo')}</p>
              <React.Suspense fallback={<div className="av-temps-attente" />}>
                {tempsPret ? <TempsGagne /> : <div className="av-temps-attente" />}
              </React.Suspense>
            </details>
          </div>
        </section>

        {/* 9 · LES QUESTIONS — dans l'ordre des objections ; la confiance (automatismes éteints) vit dans la 1re. */}
        <section className="av-faq" id="faq" data-section="faq" data-faq="">
          <div className="av-in av-faq-grille">
            <h2 className="av-h2">{tr('accueil.faq.titre')}</h2>
            <div className="av-faq-texte">
              {FAQ.filter((q) => !q.si || q.si()).map((q) => (
                // (4 déc., Julien : « l'écran d'accueil n'est pas bien du tout ») Les questions REPLIÉES : on lit les titres d'un
                // coup d'œil, la réponse s'ouvre d'un toucher (elle reste dans la page, lisible par un moteur et un lecteur d'écran).
                <details key={q.id} className="av-faq-q" data-question="" {...(q.id === 'blocage' ? { 'data-confiance': '' } : {})}>
                  <summary><h3>{tr(`accueil.faq.${q.id}.q`)}</h3><span className="av-faq-signe" aria-hidden="true" /></summary>
                  <div className="av-faq-r">
                    {q.r(prixLu).map((x, i) => <p key={i}>{x}</p>)}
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

        {/* 10 · LA FIN — qui l'a fait (vrai, sans nom ni photo) et l'appel : « Voir en exemple » est l'essai sans inscription. */}
        <section className="av-fin" data-section="fin">
          <div className="av-in" data-reveil="">
            <div className="av-fin-plaque">
              <h2 className="av-h2">{tr('accueil.fondateur.titre')}</h2>
              <p className="av-chapo">{tr('accueil.fondateur.texte')}</p>
              <div className="av-actions">
                {creer({ ref: ctaFin })}
                {exemple({ 'data-cta': 'exemple-fin' })}
              </div>
              <p className="av-fin-connexion">{connexion({ 'data-cta': 'connexion' })}</p>
            </div>
          </div>
        </section>
      </main>

      {/* (1er déc., « aucune friction ») Sur téléphone, le bouton principal reste sous le pouce dès que
          celui du haut est sorti — et s'efface quand celui de la fin arrive (un seul plein à l'écran). */}
      <div className={`av-collant${collant ? ' la' : ''}`} data-cta-collant="" aria-hidden={collant ? undefined : 'true'}>
        <a href={hrefInscription} className="av-btn" data-cta="inscription-collant" tabIndex={collant ? 0 : -1} onPointerEnter={prepare} onFocus={prepare} onClick={entrer('up')}>{texteEssayer}</a>
      </div>

      <footer className="av-pied">
        <div className="av-in">
          <div>
            <span className="marque">VRM</span>
            <span className="av-affiliation" data-affiliation="">© {new Date().getFullYear()} VRM · {tr('accueil.pied.affiliation')}</span>
            <span className="av-affiliation" data-audience="">{tr('accueil.pied.audience')}</span>
          </div>
          <nav aria-label={tr('accueil.pied.informations')}>
            <a href="/aide">{tr('accueil.nav.aide')}</a>
            <a href="/tarifs">{tr('accueil.nav.prix')}</a>
            <a href="/statut" data-statut="">{tr('accueil.pied.statut')}</a>
            <a href="/nouveautes" data-lien-nouveautes="">{tr('accueil.pied.nouveautes')}</a>
            <a href="/confiance" data-lien-confiance="">{tr('legal.confiance')}</a>
            {LEGAL.map(([l, h]) => <a key={h} href={h}>{tr(l)}</a>)}
            {/* CONTACT — une seule source (src/contact.js) ; vide ⇒ on le DIT (§2.3). */}
            {contactEmail()
              ? <a data-contact="" href={`mailto:${contactEmail()}`}>{tr('accueil.pied.contact')}</a>
              : <span data-contact="" data-contact-absent="">{tr('accueil.pied.contact')}{tr('commun.deuxPoints')}{CONTACT_A_VENIR}</span>}
          </nav>
          {/* (11 nov., lot traduction) La langue de la page : celle du navigateur par défaut, ou choisie ici. */}
          <ChoixLangue className="av-langue" />
        </div>
      </footer>
    </div>
  );
}
