// (11 nov., temps réel) La veille qui fait arriver ce que l'extension capte SANS
// recharger (src/tempsReel.js), et sa pastille discrète « Mis à jour à hh:mm ».
// La pastille flotte (position fixe) : elle ne pousse rien, aucun écran ne saute.
// Neutre (ni ambre ni rouge : aucun geste à faire) ; elle s'efface seule.
import React from 'react';
import { montrerIle } from './natif/ile.js';
import { creerVeille, ouvrirCanal, noterNeuf, noterLue, ecouterNeuf, oublierNeuf, EVENEMENT, PERIODE_MS, PERIODE_REALTIME_MS, REPRISE_FORCEE_MS, REVEIL_MIN_MS, periodeVeille, noterRealtimeVivant, tempsReelIndisponible } from './tempsReel.js';
import { rythme } from './rythmeLectures.js';
import { heureVu } from './copieLignes.js';
import { trj } from './i18n/react.js';
import { installerPasserelleVeille } from './passerelleVeille.js';

// ⚠️ (14 nov., refonte de la coque — Julien, capture : « Mis à jour à 08:19 » posé EN PERMANENCE sur la
// liste) La veille relit toutes les 5 à 30 s ; chaque lecture qui trouvait du neuf rallumait la pastille
// pour 6 s : elle ne quittait plus l'écran. Désormais elle se montre 2 s, puis se TAIT au moins une
// minute (l'heure affichée change à la minute : la redire plus tôt n'apprend rien). Le neuf arrive
// quand même à l'écran à chaque lecture : seule la pastille se tait.
const AFFICHAGE_MS = 2000;
const SILENCE_MS = 60000;
// Les lignes qui ne font que compter (jauge, journal) ne disent pas « mis à jour ».
// (16 nov.) Messages, Leboncoin, Vestiaire : leurs écrans relisent (src/passerelleVeille.js) ; un e-mail
// rangé ne fait que montrer « Actualiser » (rien n'est relu sans son geste) : pas de pastille.
const VISIBLES = new Set(['ventes', 'achats', 'annonces', 'suivi', 'import', 'transp', 'messages', 'lbc', 'vestiaire']);

export default function VeilleTempsReel({ uid, lireDepuis, urlBase, cleApi, jeton, cache, realtimePret }) {
  const lire = React.useRef(lireDepuis); lire.current = lireDepuis;
  const jt = React.useRef(jeton); jt.current = jeton;
  const estCache = React.useRef(cache); estCache.current = cache;
  const pret = React.useRef(realtimePret); pret.current = realtimePret;
  React.useEffect(() => {
    if (!uid || typeof window === 'undefined') return undefined;
    const veille = creerVeille({
      uid,
      lireDepuis: (x) => lire.current(x),
      surLue: (at) => noterLue(at),
      diffuser: (d) => {
        try { window.dispatchEvent(new CustomEvent(EVENEMENT, { detail: d })); } catch (_) {}
        if ((d.quoi || []).some((q) => VISIBLES.has(q.quoi))) noterNeuf(d.at);
      },
    });
    try { window.__vrmVeille = veille; } catch (_) {}
    // Leboncoin et Vestiaire : le signal de l'extension rejoué pour leurs écrans (src/passerelleVeille.js).
    const offPasserelle = installerPasserelleVeille(window);
    // Realtime seulement si la base le dit prête (`vrm_temps_reel()`, migration 040) : avant
    // la migration, ou dans un banc, aucune prise n'est ouverte — le sondage suffit.
    let canal = { fermer() {}, reprendre() {}, etat: () => 'absent', essais: () => 0 }, mort = false, dejaJoint = false;
    Promise.resolve().then(() => (pret.current ? pret.current() : false)).then((oui) => {
      if (mort || oui !== true) return;
      try {
        canal = ouvrirCanal({ url: urlBase, cleApi, uid, jeton: () => (jt.current ? jt.current() : null), surLigne: (r) => { veille.recu(r); try { window.dispatchEvent(new CustomEvent('vrm:ligne', { detail: { id: String(r.id || '') } })); } catch (_) {} },   // (22 nov., à distance) l'identifiant seul, tout de suite (sans le budget de la veille)
          surEtat: (e) => {
            try { document.documentElement.setAttribute('data-temps-reel', e); } catch (_) {}
            // (25 nov.) Une prise qui se RE-joint (coupée, rouverte) n'a rien reçu pendant la coupure : une sonde rattrape.
            if (e === 'joint') { if (dejaJoint) reveil(); dejaJoint = true; } else noterRealtimeVivant(false);
          } });
      } catch (_) {}
    }).catch(() => {});
    const R = rythme();
    let ecart = Math.random();
    // (25 nov., Julien : « je dois fermer l'app et la rouvrir pour avoir les nouvelles infos ») Le sondage ne ralentit
    // à 2 min que si Realtime a prouvé qu'il apporte ET que sa prise est jointe MAINTENANT : une prise coupée (iPhone en
    // arrière-plan, réseau changé) remet la sonde à 15 s.
    const tic = () => {
      if (estCache.current && estCache.current()) return;
      const rt = !!(veille.realtimeProuve() && canal && canal.etat() === 'joint');
      noterRealtimeVivant(rt);
      // (24 déc., capacité) Prise refusée ou pleine : 60 s ± 20 % (écart retiré à chaque sonde), 15 s juste après un geste.
      const periode = periodeVeille({ realtime: rt, depuisGeste: R.depuisGeste ? R.depuisGeste() : 0, indisponible: !rt && tempsReelIndisponible(canal), alea: ecart });
      if (R.doitLire('veille-temps-reel', periode)) { ecart = Math.random(); veille.sonder(); }
    };
    // La première lecture laisse d'abord les écrans faire la leur (rien à comparer avant).
    const premier = setTimeout(() => { R.noter('veille-temps-reel'); veille.sonder(); }, 4000);
    const t = setInterval(tic, 5000);
    // AU RÉVEIL, TOUT DE SUITE (25 nov.) : retour au premier plan (`visibilitychange`, `pageshow` d'une page gardée en
    // mémoire — l'app de l'écran d'accueil de l'iPhone ne se recharge pas), focus, réseau revenu, prise Realtime rejointe,
    // ou signal du service worker (une notification push vient d'arriver : vente, offre, message, e-mail). Une sonde des
    // VERSIONS (jamais une ligne entière), au plus une toutes les `REVEIL_MIN_MS` ; ce qui a changé est relu par l'écran
    // qui le montre (`vrm:neuf`). Rien pour une page cachée : elle sondera à son retour.
    let dernierReveil = 0, cacheDepuis = null;
    const reveil = () => {
      if (mort || (estCache.current && estCache.current())) return;
      try { if (document.visibilityState === 'hidden') return; } catch (_) {}
      const at = Date.now();
      if (at - dernierReveil < REVEIL_MIN_MS) return;
      dernierReveil = at;
      R.noter('veille-temps-reel'); veille.sonder();
    };
    const vis = () => {
      let cachee = false; try { cachee = document.visibilityState === 'hidden'; } catch (_) {}
      if (cachee) { if (cacheDepuis == null) cacheDepuis = Date.now(); return; }
      const longtemps = cacheDepuis != null && Date.now() - cacheDepuis >= REPRISE_FORCEE_MS;
      cacheDepuis = null;
      try { canal.reprendre({ force: longtemps }); } catch (_) {}
      reveil();
    };
    const pageshow = (e) => { if (e && e.persisted) { try { canal.reprendre({ force: true }); } catch (_) {} } reveil(); };
    const enLigne = () => { try { canal.reprendre(); } catch (_) {} reveil(); };
    const sw = (m) => { const d = m && m.data; if (d && (d.type === 'vrm-signal' || d.type === 'vrm-evenement')) reveil(); };
    try {
      document.addEventListener('visibilitychange', vis); window.addEventListener('pageshow', pageshow);
      window.addEventListener('focus', reveil); window.addEventListener('online', enLigne);
      if (navigator.serviceWorker && navigator.serviceWorker.addEventListener) navigator.serviceWorker.addEventListener('message', sw);
    } catch (_) {}
    const offReveil = R.surReveil(() => { R.noter('veille-temps-reel'); veille.sonder(); });
    // (9 déc.) Tirer pour actualiser : une sonde des VERSIONS tout de suite (ce qui a changé est relu par son écran, `vrm:neuf`).
    const actualiser = (e) => { if (mort) return; const d = e && e.detail; dernierReveil = Date.now(); R.noter('veille-temps-reel'); const p = Promise.resolve(veille.sonder()).catch(() => null); if (d && Array.isArray(d.attendre)) d.attendre.push(p); };
    window.addEventListener('vrm:actualiser', actualiser);
    return () => { noterRealtimeVivant(false);
      mort = true; window.removeEventListener('vrm:actualiser', actualiser); try { offPasserelle(); } catch (_) {} clearTimeout(premier); clearInterval(t); offReveil(); veille.arreter(); try { canal.fermer(); } catch (_) {} oublierNeuf(); try { if (window.__vrmVeille === veille) delete window.__vrmVeille; } catch (_) {}
      try {
        document.removeEventListener('visibilitychange', vis); window.removeEventListener('pageshow', pageshow);
        window.removeEventListener('focus', reveil); window.removeEventListener('online', enLigne);
        if (navigator.serviceWorker && navigator.serviceWorker.removeEventListener) navigator.serviceWorker.removeEventListener('message', sw);
      } catch (_) {}
    };
  }, [uid, urlBase, cleApi]);
  return <PastilleNeuf/>;
}

// ⚠️ (12 déc., onglets-justes — regard extérieur : « Aujou… » caché sous « Mis à jour à 18:58 », la pastille 9 aussi) Une
// confirmation de lecture que personne n'a demandée ne cache JAMAIS le titre ni un contrôle du haut. L'île compacte (src/natif/
// ile.css : zone fixe en haut, centrée sur ce qui reste à droite de la barre latérale, ~46 px de haut) a sa place mesurée
// AVANT d'être montrée : si elle tomberait sur un titre, un bouton, un lien ou un champ visible du haut de l'écran, elle se tait.
// Au téléphone le grand titre et les ronds occupent toute la ligne : elle se tait ; à l'ordinateur, le milieu est libre.
const ILE_LARGEUR = 240, ILE_HAUTEUR = 56;
const boiteDuTexte = (el) => { if (!/^H[12]$/.test(el.tagName)) return el.getBoundingClientRect(); const g = document.createRange(); g.selectNodeContents(el); return g.getBoundingClientRect(); };
export function ileCouvreLeHaut() {
  try {
    if (typeof document === 'undefined') return false;
    const z = document.querySelector('.n-ile-zone');
    const rz = z ? z.getBoundingClientRect() : { left: 0, right: window.innerWidth, top: 10 };
    const cx = (rz.left + rz.right) / 2;
    const ile = { l: cx - ILE_LARGEUR / 2, r: cx + ILE_LARGEUR / 2, t: rz.top, b: rz.top + ILE_HAUTEUR };
    for (const el of document.querySelectorAll('h1, h2, button, a[href], [role="button"], input')) {
      if (z && z.contains(el)) continue;
      // (1er janv.) Un titre est un bloc aussi large que l'écran : c'est son TEXTE qu'il ne faut pas cacher. Mesuré par sa boîte, « Annonces »
      // et « Ventes », écrits à gauche, faisaient taire l'île partout à l'ordinateur.
      const r = boiteDuTexte(el);
      if (!r.width || !r.height || r.top > ile.b || r.bottom < ile.t || r.right < ile.l || r.left > ile.r) continue;
      const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || Number(cs.opacity) === 0) continue;
      return true;
    }
    return false;
  } catch (_) { return false; }
}

// (11 déc., lot decisions-expliquees — Julien : « tous les autres pop-up d'information » dans le style des petits pop-up du
// haut qu'il adore) « Mis à jour à hh:mm » n'est plus une pastille à part : c'est l'ÎLE du haut (src/natif/Ile.jsx), la petite
// (`compact`), avec son animation ; même rythme (2 s, puis silence d'au moins une minute), même clé (jamais deux à la fois).
function PastilleNeuf() {
  React.useEffect(() => {
    let dernier = 0;
    const off = ecouterNeuf((x) => {
      const maintenant = Date.now();
      if (maintenant - dernier < SILENCE_MS) return;
      const h = heureVu(x); if (!h || ileCouvreLeHaut()) return;
      // L'en-tête d'Aujourd'hui dit déjà l'heure (src/aujourdhui/TeteDroite.jsx) : l'île se tait là, comme la pastille d'avant.
      try { const r = document.documentElement; if (r.hasAttribute('data-tete-lu') || r.hasAttribute('data-sb-eventail')) return; } catch (_) {}
      // (18 déc., chasse-defauts-suite) … et dès que cet en-tête est MONTÉ (sa place gardée, `.n-tb-lu`), avant même sa première heure :
      // à l'ordinateur, le premier « neuf » arrivait avant `data-tete-lu` et l'île redisait « Mis à jour à 15:56 » à côté de
      // « ● Mis à jour à l'instant » (capture 1512 d'Aujourd'hui).
      try { if ([...document.querySelectorAll('.n-tb-lu')].some((e) => e.getClientRects().length)) return; } catch (_) {}
      // (12 déc., revue d'Argent) Sur Argent (Mois, Statistiques, Déclarer, Factures), l'île tombait SUR le titre et le rond « retour »
      // (captures 390) et ne disait rien d'utile : chaque chiffre de ces écrans porte déjà son état. Elle se tait là.
      try { const c = document.getElementById('vrm-contenu'); if (c && c.getAttribute('data-espace') === 'argent') return; } catch (_) {}
      // (19 déc., audit design §7) Sur la Communauté, l'heure des données Vinted ne dit rien (et tombait au-dessus d'une panne
      // de la carte, « Mis à jour à 20:00 » contre « la carte n'a pas chargé ») : l'île se tait là.
      try { if ([...document.querySelectorAll('section.vrm-communaute')].some((e) => e.getClientRects().length)) return; } catch (_) {}
      // (12 déc., une-verite) Au téléphone, l'île du haut couvrait le TITRE de l'écran (Ventes, Annonces) pour dire une heure : elle s'y
      // tait (les données se rafraîchissent quand même, sans bruit). À l'ordinateur elle reste, dans la zone de contenu.
      try { if (window.matchMedia && window.matchMedia('(max-width: 743px)').matches) return; } catch (_) {}
      // (14 déc., simplifier 2 — « un seul état discret, jamais les deux ») Une ligne d'état de lecture se voit (« Favoris en cours de
      // lecture · Pourquoi ») : « Mis à jour à 13:36 » la contredirait à côté. L'île se tait ; les données se rafraîchissent quand même.
      try { if ([...document.querySelectorAll('[data-etat-lecture]')].some((e) => e.getClientRects().length)) return; } catch (_) {}
      // (31 déc.) La minute de silence part de l'île MONTRÉE : avant, un « neuf » arrivé pendant qu'une ligne « en cours de lecture » la taisait
      // faisait taire aussi le suivant, lecture finie (elle ne se voyait que sur un écran sur huit, par chance).
      dernier = maintenant;
      montrerIle({ cle: 'temps-reel-neuf', sorte: 'info', compact: true, icone: 'check', t1: trj('coque.misAJour', { h }), duree: AFFICHAGE_MS - 200, attrs: { 'data-temps-reel-neuf': String(x) } });
    });
    return () => { off(); };
  }, []);
  return null;
}
