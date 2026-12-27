// ══════════════════════════════════════════════════════════════════════════════
//  L'APP INTELLIGENTE — LA PIÈCE QUI VOIT (19 déc. 2026, app-intelligente)
// ══════════════════════════════════════════════════════════════════════════════
//  Montée UNE fois par la coque (App.jsx `IntelligenceLazy`), chargée à la demande (rien au démarrage). Elle ne rend RIEN
//  dans l'écran : elle LIT ce que l'app a déjà (Mes sites, les dates de lecture des comptes, les publications des colis, la
//  couverture du bénéfice, le profil Vinted projeté, le suivi de Kops / VTools) et en fait deux choses :
//   1. LE COMPTE RENDU DE FIABILITÉ, pour Julien seul (src/fiabilite/verdict.js → src/fiabilite/rapport.js, SA ligne
//      `vrm_fiabilite`) — rien n'est montré au vendeur ;
//   2. LE ROBOT QUI GUIDE (src/robot/profil.js, guide.js, anomalies.js) : au plus UN message, au calme, par l'île du haut
//      (src/natif/Ile.jsx, la notification d'iPhone que Julien a choisie le 12 déc.), avec « Pourquoi je te dis ça » (un
//      toucher déplie la preuve), UN geste, « Plus tard » / « Non merci » (ou « Ignorer » pour ce qui ne va pas).
//  Il APPREND : chaque écran ouvert est compté dans SA mémoire synchronisée (`vrm_robot_guide`, SYNC_KEYS).
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, langueCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { load, save, lireTout, lireCapturesDetail, AUTH, lireSuiviTiers, isCloudReady, onCloudReady, SUPABASE_URL, sbAuth, withOwner, beneficeDesJours, typeCompteVinted, faitsExtensionApp } from '../App.jsx';
import { useMesSites } from '../mesSites/MesSites.jsx';
import { etatSuiviOutil } from '../outilSuivi.js';
import { lirePlateformes, CLE_PLATEFORMES } from '../plateformesAffichage.js';
import { montrerIle, abonnerIle } from '../natif/ile.js';
import { jourParis } from '../dateParis.js';
import { verdictColisEnvoyer, verdictColisRetirer, verdictTransporteur, verdictRetrait, verdictBenefice, verdictsLectures, verdictSites, verdictExtension, photoDuJour } from '../fiabilite/verdict.js';
import { brancherRapport, envoyerRapport } from '../fiabilite/rapport.js';
import { profilVendeur } from './profil.js';
import { memo, poserMemo, vider, lireMemoire } from './memoire.js';
import { ileDuMessage } from './ileMessage.js';
export { texteMessage, ileDuMessage } from './ileMessage.js';
import { candidats, choisir, repondre, noterVu, noterEcran } from './guide.js';
import { publierVus } from './parole.js';
import { texteMessage } from './ileMessage.js';
import { estBientotIci, estPropose } from '../plateformesOuvertesApp.js';
import { poserComptesDits } from './dits.js';
import { lireProfilsComptes } from '../lectureProfils.js';
import { relireSiVisible } from '../rythmeLectures.js';   // (20 déc.) LA lecture partagée avec le bravo du compte pro

const T0 = Date.now();
const DEPART_MS = 15000;            // rien dans les 15 premières secondes (les lectures arrivent, le parcours parle)
const CALME_ILE_MS = 20000;         // 20 s sans aucune autre notification
const CALME_GESTE_MS = 4000;        // il ne tape, ne fait défiler, ne touche rien depuis 4 s
const TOUR_MS = 15000;
const COUVRANT = '[role="dialog"][aria-modal="true"], [data-n-poussee]:not([data-n-volet]), .vrm-fp';

// ── LES FAITS (déjà lus par l'app, relus ici sans rien de lourd : des projections) ──────────────────────────────────
function useFaits({ comptesVinted, ecarte }) {
  const ms = useMesSites({ comptesVinted, ecarte });
  const [captures, setCaptures] = React.useState(undefined);
  const [profils, setProfils] = React.useState(undefined);
  const [suivi, setSuivi] = React.useState(undefined);
  const [tick, setTick] = React.useState(0);
  React.useEffect(() => {
    let vivant = true;
    const lire = () => {
      lireCapturesDetail().then((d) => { if (vivant) setCaptures(d || null); }).catch(() => { if (vivant) setCaptures(null); });
      lireSuiviTiers().then((s) => { if (vivant) setSuivi(s === undefined ? null : s); }).catch(() => { if (vivant) setSuivi(null); });
    };
    lire();
    lireProfilsComptes(lireTout).then((l) => { if (vivant) setProfils(Array.isArray(l) ? l : null); }, () => { if (vivant) setProfils(null); });
    // (20 déc., suite-trains) Onglet caché ⇒ rien lu (banc charge-navigateur) : la règle commune des minuteurs (relireSiVisible).
    const arreter = relireSiVisible(() => { setTick((x) => x + 1); lire(); }, 10 * 60000);
    const f = () => setTick((x) => x + 1);
    window.addEventListener('vrm:colis', f);
    return () => { vivant = false; arreter(); window.removeEventListener('vrm:colis', f); };
  }, []);
  const vinted = React.useMemo(() => {
    if (comptesVinted === undefined) return undefined;
    if (!Array.isArray(comptesVinted)) return null;
    const pro = new Map();
    if (Array.isArray(profils)) for (const r of profils) {
      const uid = String((r && r.uid) || ((String((r && r.id) || '').match(/^harvest_(\d+)_profile$/) || [])[1]) || '');
      if (uid) pro.set(uid, { login: r.login, pro: typeCompteVinted({ user: { business: r.business, business_account_id: r.business_account_id, business_account: r.business_account } }) });
    }
    return comptesVinted.filter((a) => a && a.vinted_user_id != null && !ecarte(String(a.vinted_user_id))).map((a) => {
      const uid = String(a.vinted_user_id); const p = pro.get(uid);
      return { uid, login: String(a.login || a.username || (p && p.login) || ''), pro: profils === undefined ? undefined : p ? p.pro : null };
    });
  }, [comptesVinted, profils]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...ms, captures, suivi, vinted, tick };
}

const couvertureDe = (pub, maintenant) => {
  if (!pub || !pub.jours || typeof pub.jours !== 'object') return pub === null ? null : undefined;
  try {
    const r = beneficeDesJours(pub.jours, new Date(maintenant - 30 * 864e5), new Date(maintenant + 864e5));
    return r && Number.isInteger(r.n) ? { connus: Math.min(r.n, Number(r.nCout) || 0), total: r.n } : null;
  } catch (_) { return null; }
};

// ── 1. LE COMPTE RENDU DE FIABILITÉ (Julien seul) ─────────────────────────────────────────────────────────────────────
let branche = false;
function useRapport(faits) {
  React.useEffect(() => {
    if (branche) return;
    branche = true;
    brancherRapport({ url: SUPABASE_URL, auth: () => sbAuth(), withOwner: (r) => withOwner(r), owner: () => (AUTH.user && AUTH.user.id) || '' });
  }, []);
  const maintenant = Date.now();
  const pret = isCloudReady();
  const verdicts = React.useMemo(() => {
    if (!pret) return [];
    const aposter = load('vrm_colis_aposter', null), retirer = load('vrm_colis_retirer', null);
    const L = verdictsLectures(faits.captures, faits.vinted, { maintenant });
    return [
      verdictColisEnvoyer(aposter, { pret, maintenant }), verdictColisRetirer(retirer, { pret, maintenant }),
      verdictTransporteur(retirer, { pret, maintenant }), verdictRetrait(retirer, { pret, maintenant }),
      verdictBenefice(couvertureDe(load('vrm_benefice_jours', null), maintenant)),
      L.annonces, L.ventes, L.achats, verdictSites(faits.etats), verdictExtension(faits.ext, { telephone: faits.telephone }),
    ].filter(Boolean);
  }, [pret, faits.captures, faits.vinted, faits.etats, faits.ext, faits.telephone, faits.tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const photo = React.useMemo(() => photoDuJour(verdicts), [verdicts]);
  const photoRef = React.useRef(photo); photoRef.current = photo;
  const cle = JSON.stringify(photo);
  React.useEffect(() => {
    if (!pret || cle === '{}' || !AUTH.user) return undefined;
    // Les lectures arrivent l'une après l'autre : 20 s de calme d'abord (une photo à moitié lue ne part pas).
    // (20 déc., train 4 — banc charge-navigateur « temps réel coupé ») Le compte rendu ne part JAMAIS en plein repos : après le calme,
    // au premier geste du vendeur (ou quand il quitte l'onglet) — une lecture et une écriture de moins quand personne n'y touche.
    let parti = false, arme = false, geste = false;
    const envoyer = () => { if (parti) return; parti = true; oter(); envoyerRapport(jourParis(Date.now()), photoRef.current).catch(() => {}); };
    const surGeste = () => { if (arme) envoyer(); else geste = true; };
    const surCache = () => { if (arme && document.visibilityState === 'hidden') envoyer(); };
    const oter = () => { for (const ev of ['pointerdown', 'keydown', 'click']) window.removeEventListener(ev, surGeste, true); document.removeEventListener('visibilitychange', surCache); };
    for (const ev of ['pointerdown', 'keydown', 'click']) window.addEventListener(ev, surGeste, true); document.addEventListener('visibilitychange', surCache);
    const t = setTimeout(() => { arme = true; if (geste) envoyer(); }, Math.max(20000, DEPART_MS - (Date.now() - T0)));
    return () => { clearTimeout(t); oter(); };
  }, [cle, pret]);
}

// ── 2. LE ROBOT QUI GUIDE ─────────────────────────────────────────────────────────────────────────────────────────────
let ileOuverte = false, derniereIle = 0, dernierGeste = Date.now();

function calme(maintenant) {
  try {
    if (document.visibilityState !== 'visible') return false;
    if (document.querySelector(COUVRANT)) return false;               // une feuille, une page poussée, un dialogue : il est occupé
  } catch (_) { return false; }
  if (ileOuverte) return false;
  if (maintenant - T0 < DEPART_MS) return false;
  if (maintenant - derniereIle < CALME_ILE_MS) return false;          // une autre notification vient de passer
  if (maintenant - dernierGeste < CALME_GESTE_MS) return false;       // il tape, il fait défiler : jamais pendant un geste
  return true;
}

function useGuide({ ecran, faits }) {
  // Ce qu'il utilise : l'écran ouvert, compté (la mémoire se vide sur la base chaque minute et quand il quitte la page).
  // (20 déc., train 4 — banc charge-navigateur « temps réel coupé ») L'écran compté part AUSSITÔT avec l'écriture de l'ouverture (`tout`) :
  // gardé une minute, il réécrivait la ligne `main` (et sa sauvegarde) en plein repos, sans aucun geste.
  React.useEffect(() => { if (isCloudReady()) poserMemo(noterEcran(memo(), ecran), true); else onCloudReady(() => poserMemo(noterEcran(lireMemoire(), ecran), true)); }, [ecran]);
  React.useEffect(() => {
    const geste = () => { dernierGeste = Date.now(); };
    const off = abonnerIle((f) => { if (f.length) derniereIle = Date.now(); });
    window.addEventListener('pointerdown', geste, { capture: true, passive: true });
    window.addEventListener('keydown', geste, { capture: true, passive: true });
    window.addEventListener('scroll', geste, { capture: true, passive: true });
    const t = setInterval(vider, 60000);
    window.addEventListener('pagehide', vider);
    return () => { off(); clearInterval(t); vider(); window.removeEventListener('pointerdown', geste, { capture: true }); window.removeEventListener('keydown', geste, { capture: true }); window.removeEventListener('scroll', geste, { capture: true }); window.removeEventListener('pagehide', vider); };
  }, []);
  const ref = React.useRef({}); ref.current = { ecran, faits };
  React.useEffect(() => {
    const tour = () => {
      if (!isCloudReady() || !AUTH.user) return;
      if (typeof window !== 'undefined' && window.__vrmBancSansConseils) return;   // les bancs qui ne jugent pas le robot
      if (typeof document !== 'undefined' && document.hidden) return;   // (20 déc.) onglet caché : personne à guider, rien noté ni écrit
      const { ecran: e, faits: f } = ref.current;
      const maintenant = Date.now();
      const sansSouris = !!f.telephone;
      let orion;
      try { orion = sansSouris ? !!(faitsExtensionApp(true).ext || {}).present : undefined; } catch (_) { orion = undefined; }
      const outils = f.suivi === undefined ? undefined : f.suivi === null ? null : { kops: etatSuiviOutil({ suivi: f.suivi, code: 't3', maintenant }), vtools: etatSuiviOutil({ suivi: f.suivi, code: 't2', maintenant }) };
      const plat = lirePlateformes(load(CLE_PLATEFORMES, null));
      const m0 = memo();
      const profil = profilVendeur({
        vinted: f.vinted, sites: f.etats, outils: outils === undefined ? undefined : outils || { kops: null, vtools: null }, ext: f.ext, telephone: sansSouris, orion,
        inscritLe: Date.parse(String((AUTH.user && AUTH.user.created_at) || '')) || null,
        prixAchat: couvertureDe(load('vrm_benefice_jours', null), maintenant), plateformes: plat ? plat.sites : null, fermes: ['leboncoin', 'vestiaire', 'ebay'].filter((s) => { try { return estBientotIci(s) || !estPropose(s); /* (27 déc., Julien) « Tu vends aussi sur … ? » : jamais un site qui n'est plus proposé */ } catch (_) { return true; } }), langue: langueCourante(), usage: m0.u.f,
      }, maintenant);
      const comptes = Array.isArray(f.vinted) && f.captures ? f.vinted.map((c) => ({ uid: c.uid, login: c.login, lu: f.captures.by && f.captures.by[c.uid], achats: f.captures.achats && f.captures.achats[c.uid], ventes: f.captures.ventes && f.captures.ventes[c.uid] })) : undefined;
      const cs = candidats({ profil, anomaliesEntree: { retirer: load('vrm_colis_retirer', null), aposter: load('vrm_colis_aposter', null), comptes }, maintenant });
      const m1 = noterVu(m0, cs, maintenant);
      if (m1 !== m0) poserMemo(m1);
      // Vinted plus lu DU TOUT (dit ici une fois) : la ligne du robot qui conseille ne redit pas chaque compte.
      poserComptesDits(cs.some((x) => x.id === 'lecture-arretee') ? (comptes || []).map((c) => c.uid) : []);
      // Tout ce qu'il voit, dit ou pas : lisible dans « Demander au robot » (src/robot/parole.js).
      publierVus('guide', cs.map((x) => { const t = texteMessage(x); return { id: x.id, titre: t.t0, texte: t.t1, pourquoi: t.p, geste: x.geste ? { libelle: t.g, sante: x.geste } : null }; }));
      const msg = choisir({ candidats: cs, memoire: m1, ecran: e, maintenant, calme: calme(maintenant) });
      if (!msg) return;
      // DIT avant d'être montré (un rechargement ne le ramène pas) ; écrit sur la base tout de suite.
      poserMemo(repondre(m1, msg, 'dit', maintenant), true);
      ileOuverte = true;
      montrerIle(ileDuMessage(msg, { surReponse: (x, etat) => poserMemo(repondre(memo(), x, etat, Date.now()), true), onFin: () => { ileOuverte = false; derniereIle = Date.now(); } }));
    };
    const t = setInterval(tour, TOUR_MS);
    const t1 = setTimeout(tour, DEPART_MS + 500);
    return () => { clearInterval(t); clearTimeout(t1); };
  }, []);
}

export default function Intelligence({ ecran = 'journee', comptesVinted, ecarte = () => false }) {
  useLangue();
  const faits = useFaits({ comptesVinted, ecarte });
  useRapport(faits);
  useGuide({ ecran, faits });
  return null;
}
