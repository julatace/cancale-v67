// ── LE ROBOT QUI CONSEILLE : LA LIGNE (11 déc. 2026, robot-conseiller) ────────────────────────────────────────────────
// ⚠️ (12 déc., notifs-iphone — Julien : « Le robot, ce n'est pas du tout ce que je veux. Les pop-up ne sont pas comme ça
// d'habitude. C'est un peu comme quand je reçois un message ») PLUS DE LIGNE NI DE ROBOT : ce que le moteur a à dire arrive
// comme une NOTIFICATION D'IPHONE (l'île du haut, src/natif/Ile.jsx : icône de VRM, « VRM · maintenant », un titre, une ligne),
// UNE FOIS par fait (la mémoire `vrm_robot_conseils` : dite = écartée, elle ne revient que si son fait change, jamais le jour
// même), puis elle part seule. Plusieurs à la fois : UN groupe (« 3 notifications ») qui se déplie. Aucune place réservée dans
// l'écran : ce composant ne rend qu'un repère invisible (hauteur 0, `data-robot-*` pour les bancs et la bulle d'accompagnement).
// Ce qui demande un geste reste trouvable après son départ : chaque règle CONSOMME une chose que son écran (ou la cloche) dit déjà.
// Le contenu (règles, tri, « pas su », une seule voix avec la note de Ventes) ne change pas.
// Julien : « fais un robot qui conseille » — « Oui sur toute l'app ». UNE ligne sobre, le petit robot de l'extension en
// tête (src/robot/Robot.jsx), UN conseil à la fois, son geste, « Pas maintenant », et « +N » discret pour les autres.
// Chargée À LA DEMANDE (App.jsx : `RobotConseilLazy`) : aucun octet de plus avant le service worker ; la place est
// RÉSERVÉE par la coque (`.vrm-rc-place`, même hauteur) — rien ne saute au chargement.
//  · Ma journée : tous les sites mêlés (§2.11) ; ailleurs, filtré sur l'écran (`ecrans` de chaque règle).
//  · Le nombre que l'écran écrit déjà n'est pas répété (§7) : `phraseSansN` (SANS_N).
//  · Sans abonnement (aperçu flouté, `lectureSeuleActive`) : rien d'actionnable ⇒ la ligne se tait.
//  · La mémoire des « Pas maintenant » : SA ligne `vrm_robot_conseils` (synchronisée, comparer-et-échanger), recopiée sur
//    cet appareil pour que la ligne juste soit là dès la première image. Lecture ratée ⇒ rien n'est écrit (§5).
import React from 'react';
import { tr, date } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { montrerIle, dureeIle } from '../natif/ile.js';
import { REGLES } from './regles.js';
import { conseiller, ecarter, normaliserMemoire, modifierMemoire, LIGNE_ROBOT } from './moteur.js';
import { donneesRobot } from './sources.js';
import { lireChiffres, ecouterChiffres } from '../accompagnement.js';
import { lirePublications, CLE_A_TRANCHER } from '../aTrancher.js';
import { ecouterSauvegarde } from '../ecouteCles.js';
import { lectureSeuleActive } from '../abonnement/etatAbonnement.js';
import './conseils.css';
import { pasReluesPublies } from '../ventes/ventesPasRelues.js';   // (11 déc.) une seule voix sur la fraîcheur d'un compte
import { conseilADire, noterSujet, publierVus } from '../robot/parole.js';   // (26 déc., <robot-parle-vrai>) la porte unique de sa parole
import { memo as memoGuide, poserMemo as poserGuide } from '../robot/memoire.js';
import { comptesDitsParGuide } from '../robot/dits.js';   // (19 déc., app-intelligente) la coupure déjà dite par le robot qui guide

// Les règles d'un site écrites ailleurs (eBay : src/ebay/conseils.js, `REGLES_EBAY` et, si besoin, `donneesEbay(ing, maintenant)`).
// `import.meta.glob` : présent ⇒ chargé avec la ligne ; absent ⇒ rien (aucune erreur).
const SITES = import.meta.glob('../ebay/conseils.js');
let reglesSites = null;
const chargerSites = () => (reglesSites || (reglesSites = Promise.all(Object.values(SITES).map((f) => f().catch(() => null)))
  .then((mods) => mods.filter(Boolean)).catch(() => [])));

// L'écran écrit déjà ces nombres : la phrase sans nombre (§7).
export const SANS_N = { journee: '*', ventes: ['colis-envoyer'], achats: ['colis-retirer'] };
const sansN = (ecran, id) => SANS_N[ecran] === '*' || (Array.isArray(SANS_N[ecran]) && SANS_N[ecran].includes(id));

const T0 = Date.now();
const POSE_EXTENSION_MS = 5000;   // la coque a entendu l'extension (sinon « absente » n'est pas encore su)

// ── LA MÉMOIRE ─────────────────────────────────────────────────────────────────────────────────────────────────────
// `ligne` : la dernière ligne LUE ou ÉCRITE (avec sa `rev`) — la 1re tentative de comparer-et-échanger part d'elle, sans relire
// (12 déc. : « dite une fois » écrit seul ; relire avant chaque écriture lisait la ligne deux fois au démarrage). Périmée ⇒ la
// base refuse l'échange, la tentative suivante relit.
const MEM = { m: undefined, lecture: null, abonnes: new Set(), ligne: null };
const cleCopie = (uid) => `vrm_robot_conseils_copie:${uid || ''}`;
const poser = (m, uid) => { MEM.m = m; try { if (m && uid) localStorage.setItem(cleCopie(uid), JSON.stringify(m)); } catch (_) {} for (const f of [...MEM.abonnes]) { try { f(m); } catch (_) {} } };
function lecteurs(o) {
  const filtre = () => { try { return o.filtre ? o.filtre() : ''; } catch (_) { return ''; } };
  const lire = async () => {
    if (!o.connecte || !o.connecte()) return null;
    try {
      const r = await fetch(`${o.url}/rest/v1/app_data?id=eq.${LIGNE_ROBOT}${filtre()}&select=data`, { headers: o.entetes(), cache: 'no-store' });
      if (!r.ok) return null;
      const j = await r.json();
      if (!Array.isArray(j) || j.length > 1) return null;
      if (!j[0]) return { existe: false, data: {} };
      return { existe: true, data: j[0].data && typeof j[0].data === 'object' ? j[0].data : {} };
    } catch (_) { return null; }
  };
  const ecrire = async ({ existe, rev, data }) => {
    if (!o.connecte || !o.connecte()) return 'ko';
    try {
      if (!existe) {
        const r = await fetch(`${o.url}/rest/v1/app_data`, { method: 'POST', headers: { ...o.entetes(), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify([o.withOwner({ id: LIGNE_ROBOT, data })]) });
        return r.ok ? 'ok' : r.status === 409 ? 'conflit' : 'ko';
      }
      const garde = rev == null ? 'data->>rev=is.null' : `data->>rev=eq.${rev}`;
      const r = await fetch(`${o.url}/rest/v1/app_data?id=eq.${LIGNE_ROBOT}${filtre()}&${garde}&select=id`, { method: 'PATCH', headers: { ...o.entetes(), 'Content-Type': 'application/json', Prefer: 'return=representation' }, body: JSON.stringify({ data, updated_at: new Date().toISOString() }) });
      if (!r.ok) return 'ko';
      const j = await r.json().catch(() => null);
      return Array.isArray(j) && j.length === 1 ? 'ok' : Array.isArray(j) && j.length === 0 ? 'conflit' : 'ko';
    } catch (_) { return 'ko'; }
  };
  return { lire, ecrire };
}
function useMemoire(o) {
  const uid = (o.uid && o.uid()) || '';
  const [m, setM] = React.useState(() => {
    if (MEM.m !== undefined) return MEM.m;
    try { const t = localStorage.getItem(cleCopie(uid)); return t ? normaliserMemoire(JSON.parse(t)) : undefined; } catch (_) { return undefined; }
  });
  React.useEffect(() => {
    const f = (x) => setM(x);
    MEM.abonnes.add(f);
    if (MEM.m === undefined && !MEM.lecture) {
      const { lire } = lecteurs(o);
      MEM.lecture = lire().then((l) => { MEM.ligne = l && typeof l === 'object' ? l : null; poser(l ? normaliserMemoire(l.data) : null, uid); }).finally(() => { MEM.lecture = null; });
    } else if (MEM.m !== undefined) setM(MEM.m);
    return () => { MEM.abonnes.delete(f); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);
  const ecarterConseil = React.useCallback(async (c) => {
    // Tout de suite sur l'écran (« Pas maintenant » est un geste sans risque) ; la ligne synchronisée suit.
    poser(ecarter(MEM.m || null, c, Date.now()), uid);
    const { lire, ecrire } = lecteurs(o);
    const r = await modifierMemoire(lire, ecrire, (x) => ecarter(x, c, Date.now()));
    if (r.etat === 'ok') poser(r.data, uid);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);
  // (12 déc.) Dites ensemble : UNE écriture pour toutes (comparer-et-échanger), jamais une par notification.
  const ecarterConseils = React.useCallback(async (cs) => {
    if (!cs || !cs.length) return;
    const t = Date.now();
    poser(cs.reduce((x, c) => ecarter(x, c, t), MEM.m || null), uid);
    const { lire, ecrire } = lecteurs(o);
    let connue = MEM.ligne; MEM.ligne = null;
    const lireUneFois = () => { if (connue) { const l = connue; connue = null; return Promise.resolve(l); } return lire(); };
    const r = await modifierMemoire(lireUneFois, ecrire, (x) => cs.reduce((y, c) => ecarter(y, c, t), x));
    if (r.etat === 'ok') { MEM.ligne = { existe: true, data: r.data }; poser(r.data, uid); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);
  return [m, ecarterConseil, ecarterConseils];
}

// ── LES DONNÉES (relues à chaque publication de leur écran propriétaire, et chaque minute) ─────────────────────────────
const CLES = ['vrm_colis_aposter', 'vrm_colis_retirer', CLE_A_TRANCHER];
function useIngredients(o, notifs, comptes) {
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    const maj = () => setTick((t) => t + 1);
    const offs = CLES.map((k) => ecouterSauvegarde(k, maj));
    const offC = ecouterChiffres(maj);
    const g = (e) => { if (e && CLES.includes(e.key)) maj(); };
    window.addEventListener('storage', g);
    const t = setInterval(maj, 60000);
    const tExt = setTimeout(maj, Math.max(0, POSE_EXTENSION_MS - (Date.now() - T0)) + 50);
    return () => { offs.forEach((f) => { try { f(); } catch (_) {} }); offC(); window.removeEventListener('storage', g); clearInterval(t); clearTimeout(tExt); };
  }, []);
  return React.useMemo(() => {
    const uid = (o.uid && o.uid()) || '';
    let pubs = {};
    try { pubs = lirePublications(localStorage, uid); } catch (_) { pubs = {}; }
    return {
      pret: !!(o.pret && o.pret()), aposter: o.load('vrm_colis_aposter', null), retirer: o.load('vrm_colis_retirer', null),
      notifs, pubs, comptes, chiffres: lireChiffres(), extensionPosee: Date.now() - T0 >= POSE_EXTENSION_MS,
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick, notifs, comptes]);
}

const estOrdinateur = () => { try { return window.matchMedia('(hover: hover) and (pointer: fine)').matches; } catch (_) { return true; } };

// Le texte d'un conseil (« au plus tard demain », « le 14 déc. ») — la phrase vient de SA clé.
function texte(p) {
  if (!p || !p.cle) return '';
  const v = { ...(p.v || {}) };
  if (v.quand) {
    const d = v.jour ? date(String(v.jour).slice(0, 10) + 'T12:00:00', { day: 'numeric', month: 'short' }) : '';
    v.quand = tr('rc.quand.' + v.quand, { date: d });
  }
  // (28 déc.) Un mois abrégé (« 31 déc. ») en fin de phrase ne double pas le point : « au plus tard le 31 déc.. » ⇒ « … 31 déc. ».
  return String(tr(p.cle, v)).replace(/([^.])\.\.$/, '$1.');
}

// Le titre en gras de la notification : ce dont il s'agit (une clé par règle ; un site ou l'urgence sinon).
const TITRES = { 'colis-envoyer': 'rc.titre.envoyer', 'colis-retirer': 'rc.titre.retirer', 'numeros-double': 'rc.titre.double', 'vendu-en-ligne': 'rc.titre.vendu',
  urssaf: 'rc.titre.urssaf', 'offres-attente': 'rc.titre.offres', 'prix-mini': 'rc.titre.prixMini', 'prix-achat': 'rc.titre.achat',
  'repub-interrompue': 'rc.titre.repub', 'compte-a-relire': 'rc.titre.compte', extension: 'rc.titre.extension' };
const titreDe = (c) => tr(TITRES[c.id] || (c.site === 'ebay' ? 'rc.titre.ebay' : c.urgence === 'presse' ? 'rc.titre.presse' : 'rc.titre.conseil'));
const phraseDe = (c, ecran) => texte(sansN(ecran, c.id) && c.phraseSansN ? c.phraseSansN : c.phrase);
// Dites une fois par session ici aussi (la mémoire synchronisée suit) : un rendu de plus ne redit rien.
const DITS = new Set();

// La notification d'un conseil (ou le groupe de plusieurs) — le geste au toucher (la navigation des « à trancher »).
export function notificationConseils(cs, ecran, aller) {
  const ouvrir = (c) => (c.geste && aller ? () => aller({ geste: c.geste }) : undefined);
  if (cs.length === 1) {
    const c = cs[0]; const dit = phraseDe(c, ecran);
    return { cle: 'rc:' + c.id, sorte: 'conseil', t0: titreDe(c), t1: dit, ouvrir: ouvrir(c), attendre: true, duree: Math.max(5000, dureeIle(dit, { action: true })),
      attrs: { 'data-robot-conseil': c.id, 'data-robot-urgence': c.urgence, 'data-robot-site': c.site || 'tous', 'data-robot-doublon': c.doublon ? '1' : '' } };
  }
  return { cle: 'rc:groupe:' + cs.map((c) => c.id).join(','), sorte: 'conseil', t0: tr('rc.titre.groupe', { n: cs.length }), t1: cs.map(titreDe).join(' · '), attendre: true, duree: 7000,   // (revue du 12 déc.) la ligne NOMME les articles, jamais la 1re redite
   
    detail: cs.map((c) => ({ cle: c.id, icone: c.doublon ? 'alert' : 'bell2', t0: titreDe(c), t1: phraseDe(c, ecran), ouvrir: ouvrir(c), attrs: { 'data-robot-conseil': c.id } })),
    attrs: { 'data-robot-conseils': cs.map((c) => c.id).join(' '), 'data-robot-urgence': cs[0].urgence } };
}

export default function LigneConseil({ ecran = 'journee', notifs, comptes, aller, outils }) {
  useLangue();
  const ing = useIngredients(outils, notifs, comptes);
  const [memoire, , ecarterConseils] = useMemoire(outils);
  // Les règles des sites (eBay) : tant qu'elles ne sont pas chargées, rien n'est dit (un conseil eBay arrivé après coup ferait deux notifications).
  const [sites, setSites] = React.useState(undefined);
  React.useEffect(() => { let vivant = true; chargerSites().then((m) => { if (vivant) setSites(m); }); return () => { vivant = false; }; }, []);
  // (24 déc., ebay-quota) Le quota eBay de tout VRM (/api/sante, gardé 5 min) : publié sous `ebay.quota`, lu par la règle eBay.
  React.useEffect(() => { import('../ebay/quotaEbay.js').then((m) => m.chargerQuotaEbay(outils && outils.url ? { url: outils.url, entetes: outils.entetes } : null)).catch(() => {}); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  // (11 déc.) Les comptes que la note « Ventes de X lues le … » nomme déjà (publiés par l'écran Ventes) : le robot ne les redit pas.
  const [pasRelues, setPasRelues] = React.useState(pasReluesPublies);
  React.useEffect(() => { const f = () => setPasRelues(pasReluesPublies()); f(); window.addEventListener('vrm:ventes-pas-relues', f); return () => window.removeEventListener('vrm:ventes-pas-relues', f); }, []);
  const [guideComptes, setGuideComptes] = React.useState(comptesDitsParGuide);
  React.useEffect(() => { const f = () => setGuideComptes(comptesDitsParGuide()); f(); window.addEventListener('vrm:guide-comptes', f); return () => window.removeEventListener('vrm:guide-comptes', f); }, []);
  const maintenant = Date.now();
  const calc = React.useMemo(() => {
    let donnees = donneesRobot(ing, maintenant);
    let regles = REGLES;
    for (const m of sites || []) {
      if (m && typeof m.donneesEbay === 'function') { try { donnees = { ...donnees, ...m.donneesEbay(ing, maintenant) }; } catch (_) {} }
      if (m && Array.isArray(m.REGLES_EBAY)) regles = regles.concat(m.REGLES_EBAY.map((r) => ({ site: 'ebay', ...r })));
    }
    const contexte = { appareil: estOrdinateur() ? 'ordinateur' : 'telephone', pasRelues, guideComptes };
    // `tout` : sans la mémoire (ce qui est vrai ici) — la bulle d'accompagnement s'en tait ; `res` : ce qui n'a pas encore été dit.
    return { res: conseiller({ donnees, regles, ecran, memoire: memoire === undefined ? null : memoire, maintenant, contexte }), tout: conseiller({ donnees, regles, ecran, memoire: null, maintenant, contexte }) };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ing, memoire, sites, ecran, pasRelues, guideComptes]);
  const { res, tout } = calc;
  // Prêt à parler : abonné, règles des sites et mémoire lues (un conseil déjà dit ne doit pas repartir).
  const pret = !lectureSeuleActive() && sites !== undefined && memoire !== undefined;
  // (26 déc., <robot-parle-vrai>) UN seul message, celui qui presse le plus, et seulement s'il passe LA PORTE (utile, frais, pas déjà
  // dit par une autre voix aujourd'hui, deux par jour au plus). « Prix d'achat manquants », « 12 annonces sans prix mini », « compte à
  // relire », « extension pas à jour »… : lisibles dans « Demander au robot », plus jamais poussés.
  let guide = null; try { guide = pret ? memoGuide() : null; } catch (_) { guide = null; }
  const neuf = pret ? conseilADire(res.liste.filter((c) => !DITS.has(c.id + '|' + c.fait)), { memoire: guide, maintenant }) : null;
  const neufs = neuf ? [neuf] : [];
  const cleNeufs = neufs.map((c) => c.id + '|' + c.fait).join(',');
  // 1,2 s de calme d'abord : les sources publient l'une après l'autre ; ce qui arrive ensemble part en UN groupe.
  const neufsRef = React.useRef(neufs); neufsRef.current = neufs;
  React.useEffect(() => {
    if (!cleNeufs) return undefined;
    const t = setTimeout(() => {
      const l = neufsRef.current.filter((c) => !DITS.has(c.id + '|' + c.fait)); if (!l.length) return;
      for (const c of l) DITS.add(c.id + '|' + c.fait);
      // Crochet de banc (comme `__VRM_BANC_PLANTE`) : posé par scripts/bancs/_porte-banc.cjs sauf `BANC_CONSEILS=1`, pour que
      // les bancs qui ne jugent pas ces notifications ne les voient pas couvrir le haut de l'écran. Jamais posé par l'app.
      if (typeof window === 'undefined' || !window.__vrmBancSansConseils) montrerIle(notificationConseils(l, ecran, aller));
      try { poserGuide(l.reduce((m, c) => noterSujet(m, c.id, Date.now()), memoGuide()), true); } catch (_) { /* dit ici, retenu par la mémoire du conseiller */ }
      ecarterConseils(l);
    }, 1200);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cleNeufs]);
  // Tout ce qui est vrai ici, dit ou pas : la feuille « Demander au robot » le montre (src/robot/parole.js).
  React.useEffect(() => { publierVus('conseils:' + ecran, pret ? tout.liste.map((c) => ({ id: c.id, titre: titreDe(c), texte: texte(c.phrase), geste: c.geste ? { libelle: tr(c.geste.cle), aller: () => aller && aller({ geste: c.geste }) } : null })) : []); });
  // Le repère : invisible, AUCUNE hauteur (rien n'est réservé dans l'écran). La bulle d'accompagnement s'y tait (`data-robot-dit`).
  const dit = tout.liste.map((c) => c.bulle).filter(Boolean).join(' ');
  const etat = !pret ? 'encours' : res.etat === 'ailleurs' || tout.etat === 'ailleurs' ? 'ailleurs' : tout.liste.length ? 'conseils' : tout.etat;
  return <div className="vrm-rc-place" data-robot-ligne="" data-robot-etat={etat} data-robot-n={String(tout.liste.length)}
    data-robot-ids={tout.liste.map((c) => c.id).join(' ') || undefined} data-robot-dit={dit || undefined} aria-hidden="true"/>;
}
