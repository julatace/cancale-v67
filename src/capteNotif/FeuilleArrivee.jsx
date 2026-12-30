// ── « DEPUIS TA DERNIÈRE VISITE » : LA FEUILLE D'ARRIVÉE (19 nov., ext. 5.409) ─────────────
// Julien : « je veux que quand je rentre sur l'app, et que l'extension a capté quelque chose,
// on est informé avec un pop up ».
// Montée une fois par la coque (App.jsx, à côté du toast `CapteNotif`). À l'ouverture de VRM
// (session prête) et quand il REVIENT sur l'app (onglet de nouveau visible après 2 min au moins),
// elle lit les lignes `capte_journal_*` (une par Chrome, projection `e` seulement) et dit EN UNE
// FOIS ce que l'extension a rangé depuis le marqueur « vu » : par sorte, une rangée par élément
// (5 au plus, puis « Voir les N autres »). Chaque rangée mène à l'élément (`lienDe`, identité).
//   · rien de neuf, lecture ratée, marqueur inconnu (premier passage : posé en silence),
//     réglage « Dire ce que l'extension capte » coupé ⇒ rien ne s'affiche ;
//   · jamais par-dessus une autre feuille (elle attend qu'elle se ferme) ;
//   · « vu » = la plus récente entrée montrée, posée ICI (localStorage) ET synchronisée
//     (`vrm_capte_vu`, SYNC_KEYS) : vu sur l'iPhone, vu sur le Mac ;
//   · un lot montré en direct par le toast (app ouverte, au premier plan) avance le marqueur :
//     il n'est pas redit à l'arrivée suivante.
// (25 nov., Julien : « change l'affichage du pop up message, ça doit faire mieux, jeu vidéo ») L'écran de RETOUR d'un jeu :
//   · en tête, une médaille et le nombre de nouveautés qui « tombe » de 0 à N ;
//   · chaque nouveauté est une CARTE avec ce que VRM sait DÉJÀ, par identité (./details.js) : pseudo et photo de profil de
//     qui écrit, photo de l'article, extrait du message (conversation non lue seulement), titre et prix d'une commande ;
//     une info absente ne s'affiche pas ; plusieurs nouveautés dont on ne sait rien de plus, même site, même compte ⇒ UNE
//     ligne (« 3 messages »), jamais trois lignes identiques ; pastille « NOUVEAU » ;
//   · la feuille entre sur un ressort, les cartes en cascade (40 ms, 120 ms au plus, un petit « pop »), une carte touchée
//     s'enfonce ; « Tout vu » éclate (coche + confettis discrets) puis la feuille se ferme. Transform et opacité seulement,
//     ≤ 400 ms ; `prefers-reduced-motion` ⇒ aucune animation, même contenu.
// (30 nov., capture iPhone de Julien : « Améliore ces design c'est de la merde ») Sobre, comme une feuille d'iOS :
//   · plus de médaille ni de compteur géant : une ligne « 3 nouveautés » sous le titre ; plus de pastille « NOUVEAU » (la
//     feuille entière est nouvelle) ; plus de confettis ;
//   · une liste groupée par sorte (rangées séparées d'un filet), la photo de l'article PROPRE (coins réguliers, rien posé
//     dessus : la photo de profil de Vinted — un rond de lettre violet — n'est plus dessinée ; le pseudo reste écrit) ;
//   · une offre dit son montant ; un message se lit en entier sur deux lignes (jamais coupé dès la première) ;
//   · « Tout vu » : la touche neutre (jamais un aplat vert : le plein de la nuit est vert).
// Rien d'autre ne change : déclenchement, ce qui est compté, « vu » posé comme avant.
// (3 déc., capte-en-direct — Julien : « je veux que on soit informé des infos captées en plus à chaque nouvelle session »)
// MESURÉ avant : la feuille ne relisait le journal qu'à l'ouverture et au retour après 2 min ; la ligne `capte_journal_*`
// n'était dans aucune famille de la veille (src/tempsReel.js) et, sans date `capturedAt`, la veille ne la voyait de toute
// façon qu'une fois. VRM ouvert sur le téléphone pendant qu'il est sur Vinted à l'ordinateur : rien n'était dit ; revenu
// sur l'onglet VRM 1 min après une visite de Vinted : rien non plus. Désormais (`vrm:neuf`, famille `capte`) :
//   · VRM visible : ce qui vient d'être capté est dit EN DIRECT par le toast d'une ligne (`vrm:capte-direct`, CapteNotif),
//     par compte, et le marqueur avance (pas redit à l'arrivée suivante) — une sorte que le toast ne sait pas dire (refus,
//     numéros) reste pour la feuille ;
//   · VRM caché : rien ne s'affiche ; au RETOUR, la feuille s'ouvre même avant 2 min ;
//   · l'en-tête dit depuis quand (« 3 nouveautés depuis 09:12 » : l'heure du marqueur « vu »).
// Les règles : ./arrivee.js et ./details.js (pures). Les textes : `tr()` (capte.arrivee.*).
import React from 'react';
import { SELECT_JOURNAL_CAPTE, CLE_VU_NUAGE, CLE_VU_ICI, fusionner, marqueur, depuis, vuJusqua } from './arrivee.js';
import { capteCoupe, SORTES_CAPTE } from './regle.js';
import { localeCourante } from '../i18n/index.js';
import { poserJournalCapte } from '../vu/Nouveaute.jsx';
import { demoOuverte, surFinDemo } from '../demos/enCours.js';   // (30 déc.) page démo ouverte ⇒ le marqueur « vu » attend   // (23 déc.) le nombre « Nouveau » du menu compte aussi ce que l'extension a rangé

const DIRECT_APRES_MS = 3000;   // le toast de l'extension (même navigateur) pose « vu » 2 s après son lot : il passe d'abord
// L'heure du marqueur, dans la langue de l'app : « 09:12 » le jour même, « 2 déc. » avant.
export function depuisQuand(vu, maintenant = Date.now()) {
  if (!(Number(vu) > 0)) return '';
  const d = new Date(Number(vu)), m = new Date(maintenant);
  try {
    if (d.toDateString() === m.toDateString()) return d.toLocaleTimeString(localeCourante(), { hour: '2-digit', minute: '2-digit' });
    return d.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' });
  } catch (_) { return ''; }
}
// Les nouveautés d'une vérification en direct ⇒ UN lot (la forme des lots de l'extension, ./regle.js) : un seul toast à la
// fois, donc tout y est compté (jamais un compte perdu derrière un autre) ; il nomme le compte, ou les deux comptes.
export function lotsDirect(neuves, nomCompte = () => '') {
  const n = {}, comptes = new Map(); let t = 0;
  for (const e of neuves || []) {
    n[e.s] = (n[e.s] || 0) + 1; if (e.t > t) t = e.t;
    comptes.set(e.p + '|' + e.c, e);
  }
  if (!comptes.size) return [];
  const liste = [...comptes.values()];
  const noms = liste.map((e) => nomCompte(e.p, e.c) || '').filter(Boolean);
  const p = new Set(liste.map((e) => e.p)).size === 1 ? liste[0].p : 'vinted';
  return [{ lot: 'j' + Math.round(t).toString(36), p, compte: liste.length === 1 ? liste[0].c : '*', nom: noms.length === liste.length && noms.length <= 2 ? noms.join(', ') : '', relie: false, n, at: t, maj: Date.now() }];
}
const rien = () => () => {};
const lireIci = () => { try { const v = Number(localStorage.getItem(CLE_VU_ICI)); return Number.isFinite(v) && v > 0 ? v : null; } catch (_) { return null; } };
const ecrireIci = (t) => { try { localStorage.setItem(CLE_VU_ICI, String(Math.round(t))); } catch (_) {} };


// (4 déc., Julien, mot pour mot : « J'avais demandé d'arrêter les pop-up de merde comme ça. ») LA FEUILLE EST RETIRÉE :
// plus rien ne s'ouvre seul à l'ouverture de VRM ni au retour sur l'onglet (banc `sans-feuille-seule`). Ce que l'extension
// a rangé est à sa place dans chaque écran (Ventes, Messages, Achats…). Reste, VRM visible et au premier plan, le toast
// d'une ligne de ce qui vient d'être capté À L'INSTANT (`vrm:capte-direct`, CapteNotif) — jamais à l'arrivée : à
// l'ouverture et au retour, le marqueur « vu » est avancé EN SILENCE, pour que le toast ne redise jamais le passé.
// Props (toutes données par App.jsx — ce module n'importe pas App.jsx) :
//   lire(query) → Promise<rows|null> · load(k, d) · save(k, v) · onCloudReady(f) → off
//   pret : la session est là · nomCompte(p, c) → '' | nom · exclu(p, c) → vrai si compte retiré
//   feuilleOuverte(), abonnerFeuilles(f) : les autres feuilles de l'app
//   lireCopie(compte, ou) → Promise<liste | null> : les copies DÉJÀ captées d’un compte Vinted (`ou` = 'inbox' : ses conversations ;
//     'sold' / 'purchased' : ses commandes) ⇒ `detailsDepuis` (./details.js), par identité ; absent, lent (> 1,5 s) ou raté ⇒ lignes nues.
export default function FeuilleArrivee({ pret = false, lire, load, save, onCloudReady = rien, nomCompte = () => '', exclu = () => false }) {
  const neufCache = React.useRef(false);   // la veille a vu le journal changer pendant que VRM était caché
  const directT = React.useRef(0);
  const enCours = React.useRef(false);
  // Les fonctions de l'app changent à chaque rendu de la coque : lues par référence (l'effet ne repart pas).
  const ref = React.useRef({});
  ref.current = { lire, load, save, onCloudReady, exclu, nomCompte };
  // (23 déc.) Le journal lu (comptes retirés écartés) nourrit le nombre « Nouveau » du menu (src/vu/Nouveaute.jsx) — y compris ce
  // qui est arrivé pendant que VRM était fermé ou ouvert ailleurs. Lecture ratée ⇒ rien n'est donné (rien ne s'éteint ni ne s'allume).
  const donnerAuMenu = React.useCallback((toutes) => { const ex = ref.current.exclu || (() => false); try { poserJournalCapte(toutes.filter((e) => !ex(e.p, e.c))); } catch (_) {} }, []);
  const vuLu = React.useCallback(() => { const l = ref.current.load; return marqueur(lireIci(), l ? l(CLE_VU_NUAGE, null) : null); }, []);
  const poserVu = React.useCallback((t) => {
    if (!(t > 0)) return;
    const avant = vuLu() || 0;
    if (t <= avant) return;
    // (30 déc., banc espace-demo D4) Une page démo ouverte : le marqueur avance à sa fermeture (src/demos/enCours.js),
    // jamais pendant — rien ne s'écrit en base ni sur l'appareil tant qu'elle est montée.
    if (demoOuverte()) { const fin = surFinDemo(() => { fin(); poserVuRef.current(t); }); return; }
    ecrireIci(t);
    try { const sv = ref.current.save; if (sv) sv(CLE_VU_NUAGE, { at: Math.round(t) }); } catch (_) {}
  }, [vuLu]);
  const poserVuRef = React.useRef(poserVu); poserVuRef.current = poserVu;

  // À l'ouverture et au retour : ce qui a été capté pendant l'absence est DÉJÀ dans les écrans ; rien ne s'affiche,
  // le marqueur avance en silence (lecture ratée ⇒ rien, le marqueur ne bouge pas).
  const enSilence = React.useCallback(async () => {
    const lireF = ref.current.lire;
    if (!pret || !lireF || enCours.current) return;
    enCours.current = true;
    try {
      let rows = null; try { rows = await lireF(SELECT_JOURNAL_CAPTE); } catch (_) { rows = null; }
      const toutes = fusionner(rows);
      if (!toutes) return;
      donnerAuMenu(toutes);
      poserVu(vuJusqua(toutes, Date.now()));
    } finally { enCours.current = false; }
  }, [pret, poserVu, donnerAuMenu]);

  // EN DIRECT, VRM visible : le journal vient de changer (`vrm:neuf`, famille `capte`). Ce qui est né depuis le marqueur
  // et que le toast sait dire est dit par lui, par compte ; le marqueur avance. Lecture ratée, rien de neuf, marqueur
  // inconnu, réglage coupé ⇒ rien. VRM caché ⇒ rien (au retour : en silence).
  const verifierDirect = React.useCallback(async () => {
    const lireF = ref.current.lire;
    if (!pret || !lireF || enCours.current) return;
    try { if (document.visibilityState === 'hidden') { neufCache.current = true; return; } } catch (_) {}
    enCours.current = true;
    try {
      let rows = null; try { rows = await lireF(SELECT_JOURNAL_CAPTE); } catch (_) { rows = null; }
      const toutes = fusionner(rows);
      if (!toutes) return;
      donnerAuMenu(toutes);
      if (capteCoupe()) return;   // le réglage coupe le toast, jamais la surbrillance
      const vu = vuLu();
      if (!vu) { poserVu(vuJusqua(toutes, Date.now())); return; }
      const ex = ref.current.exclu || (() => false);
      const neuves = depuis(toutes, vu).filter((e) => !ex(e.p, e.c));
      if (!neuves.length) return;
      const ditesParToast = neuves.filter((e) => SORTES_CAPTE.includes(e.s));
      if (ditesParToast.length) {
        const nc = ref.current.nomCompte || (() => '');
        const lots = lotsDirect(ditesParToast, nc);
        const entrees = ditesParToast.slice().sort((a, b) => b.t - a.t).slice(0, 20).map((e) => Object.assign({}, e, { nom: nc(e.p, e.c) || '' }));
        try { window.dispatchEvent(new CustomEvent('vrm:capte-direct', { detail: { lots, entrees } })); } catch (_) {}
      }
      poserVu(vuJusqua(neuves, 0));
    } finally { enCours.current = false; }
  }, [pret, vuLu, poserVu, donnerAuMenu]);

  React.useEffect(() => {
    if (!pret) return undefined;
    const surNeuf = (e) => {
      const d = e && e.detail;
      if (!d || !Array.isArray(d.quoi) || !d.quoi.some((q) => q && q.quoi === 'capte')) return;
      let cachee = false; try { cachee = document.visibilityState === 'hidden'; } catch (_) {}
      if (cachee) { neufCache.current = true; return; }
      clearTimeout(directT.current);
      directT.current = setTimeout(() => { verifierDirect(); }, DIRECT_APRES_MS);
    };
    window.addEventListener('vrm:neuf', surNeuf);
    return () => { window.removeEventListener('vrm:neuf', surNeuf); clearTimeout(directT.current); };
  }, [pret, verifierDirect]);

  React.useEffect(() => {
    if (!pret) return undefined;
    let mort = false;
    const t = setTimeout(() => { if (!mort) enSilence(); }, 1200);
    const ocr = ref.current.onCloudReady || rien;
    const off = ocr(() => { if (!mort) enSilence(); });
    const auRetour = () => { if (document.visibilityState === 'visible' && neufCache.current) { neufCache.current = false; enSilence(); } };
    document.addEventListener('visibilitychange', auRetour);
    // Un lot dit EN DIRECT par le toast de l'extension (app au premier plan) : déjà vu.
    const surExt = (e) => { const d = e && e.detail; if (d && d.type === 'capte' && document.visibilityState === 'visible' && !capteCoupe()) setTimeout(() => poserVu(Date.now()), 2000); };
    window.addEventListener('vrm:ext', surExt);
    return () => { mort = true; clearTimeout(t); if (typeof off === 'function') off(); document.removeEventListener('visibilitychange', auRetour); window.removeEventListener('vrm:ext', surExt); };
  }, [pret, enSilence, poserVu]);

  return null;
}
