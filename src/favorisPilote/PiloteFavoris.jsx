// ── src/favorisPilote/PiloteFavoris.jsx — LES MESSAGES AUX FAVORIS, PILOTÉS DEPUIS VRM (5 déc., ext. 5.560.0 `favorispilote`) ──
// Julien : « je veux aussi pouvoir contrôler depuis VRM les envois de messages aux favoris » ; aucun texte d'explication.
// Choisir, envoyer, suivre en direct (le favori en cours, n/N, l'état de chaque rangée, la pause de Vinted et son compte à
// rebours), Pause / Reprendre, Tout arrêter, Relancer les « Pas parti ». La règle : ./pilote.js (pure).
//
// L'app n'écrit JAMAIS à Vinted : chaque geste est UNE commande de la file « À distance » (`envoyerGeste` → `cmd_dist_*`),
// exécutée par l'extension de CE compte (ce navigateur, ou son ordinateur allumé) par les chemins de la fenêtre de vinted.fr
// et toutes ses gardes (15/h, 50/h, pause 429/403, arrêt au captcha, compte de l'onglet). Lancer et Relancer gardent SA
// confirmation (`favoris` : ADIST_CONFIRMER). La porte (`peutAgir`, geste `favorisPilote`) dit non ⇒ boutons visibles,
// éteints, UNE pastille de raison ; rien n'est déposé. Lectures : la file du serveur (GET) et l'aperçu (POST `apercu`,
// lecture seule) — jamais `lancer`, `suivant` ni `terminer` (audit-favoris-sans-vente).
import { regleGeneraleApp } from '../plancherPrix.js';
import React from 'react';
import { noterUsage } from '../usage/noter.js';
import { tr, localeCourante } from '../i18n/index.js';
import { Icon, askConfirm, sbAuth, load, save, lireBaseRelue, SUPABASE_URL, AUTH, lireEbayTous, SEL_EBAY_ANNONCES, vmrCmd } from '../App.jsx';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe as GroupeNatif } from '../natif/Groupe.jsx';
import { Rangee as RangeeNatif } from '../natif/Rangee.jsx';
import { Actions } from '../natif/Actions.jsx';
import { useFaitsAgir, usePeutAgir, envoyerGeste, agirMaintenant, useSuiviCommande } from '../agir/porte.js';
import { issueTexte } from '../agir/Agir.jsx';   // (7 déc., revue n° 53) un geste refusé DIT pourquoi et quoi faire
import { requeteJsonBornee } from '../requeteJsonBornee.js';
import { relireSiVisible } from '../rythmeLectures.js';
import { vuePilote, rebours, heureCourte, triFavorisRecents } from './pilote.js';
import './pilote.css';
import { useOrdinateur } from '../natif/Coque.jsx';
import LotFavoris from './LotFavoris.jsx';   // (27 déc.) ses 30 messages, en lecture
import EnvoiAuto from './EnvoiAuto.jsx';   // (1er janv. 2027) l'interrupteur « Envoi automatique » et son suivi ; la barre du 27 déc. y est posée
import { suiviFavoris, autoAllume } from './suivi.js';
import { useEspacePage } from '../navigation/hooks.js';
import { parHeureAuto, AUTO_DEFAUT } from '../favorisAuto.js';
import { avanceApp } from './avanceApp.js';
import { copieDe, ecrireCopie, lireCopie } from './copieFavoris.js';   // (31 déc., favoris-iphone) l'onglet s'ouvre avec ce qui était lu
import { achatsProuves } from '../messages/favorisFil.js';
import RobotAgent from './RobotAgent.jsx';   // (15 déc., `robotfavoris`) la phrase du robot de vinted.fr, dite ici aussi
import { lazySur } from '../chargementSur.js';
import { prefixeLike } from '../motifLike.js';   // le `_` de LIKE est un joker (audit-like-joker)
import { useFeuilleEtat } from '../reprise/useReprise.js';   // (15 déc., reprise-partout)
// (17 déc., favoris-app-17dec — Julien : « voir absolument tout depuis l'application », « mieux sélectionner ») Le centre des favoris :
// filtres, personnes et articles, détail, sélection comme Mail, et la feuille « Écrire » (rythme, plafonds, offre au plancher DITS).
import Centre from './Centre.jsx';
import FeuilleEcrire from './FeuilleEcrire.jsx';
import { personnesVinted, personnesChoisies, FC_MAX } from './centre.js';
import { CLE_PREPARE } from '../favorisJournee.js';   // 29 déc. (revue favoris) la carte de Ma journée « Envoyer une offre » prépare CETTE sélection
import { cadenceDe } from '../reglagesAutoLigne.js';
// (21 déc., messages-favoris — Julien : « fusionner ça avec Messages », « la prochaine fois, tu envoies ce message si la personne n'a
// pas déjà envoyé de message entre-temps ») La vue « Nouveaux favoris · Message envoyé » de Messages, et la programmation.
import FavorisMessages from '../messages/FavorisMessages.jsx';
import { programmer as programmerFavoris, fusionnerProgrammes, passerProgramme } from '../messages/favorisMessages.js';
// 5.783 (`lotgroupe`) : les lots à proposer (la liste de l'extension, l'envoi par la file sur SON toucher), à la demande.
const LotsGroupes = lazySur(() => import('../lotsGroupes/LotsGroupes.jsx'));   // jamais un React.lazy nu (audit-ouverture)
import { tenirProgramme, CLE_PROGRAMME } from './programmesFond.js';
// Les conversations de CE compte, au moment de l'envoi programmé : l'identifiant de l'autre personne et l'instant du dernier
// mouvement, avec l'heure de la lecture (`capturedAt`). Ratée ⇒ null (« pas su » : rien ne part).
export async function lireConversationsCompte(uid) {
  try {
    const r = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.harvest_${encodeURIComponent(uid)}_inbox&select=at:data->>capturedAt,c:data->payload->conversations`);
    if (!Array.isArray(r)) return null;
    if (!r[0]) return null;
    const lueA = Date.parse(String(r[0].at || ''));
    const liste = (Array.isArray(r[0].c) ? r[0].c : []).map((c) => ({ personne: String((c && c.opposite_user && c.opposite_user.id) || ''), at: Date.parse(String((c && c.updated_at) || '')) || 0 })).filter((x) => x.personne);
    return Number.isFinite(lueA) ? { lueA, liste } : null;
  } catch (_) { return null; }
}
// (8 déc., ext. 5.580 `modelestirage`) SES modèles de messages (plusieurs, au hasard ; variables au curseur ; aperçu vrai).
const ModelesFavoris = lazySur(() => import('./ModelesFavoris.jsx'));
const ExclusFavoris = lazySur(() => import('../exclusion/ExclureMembre.jsx').then((m) => ({ default: m.ExclusFavoris })));   // (28 déc., lot exclus) exclure par pseudo   // un morceau qui rate : relancé, jamais un écran blanc (audit-ouverture)

const IcPause = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="3.6" height="14" rx="1.2"/><rect x="13.9" y="5" width="3.6" height="14" rx="1.2"/></svg>;
const IcStop = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.2"/></svg>;

export async function lireFile(uid) {
  try {
    const r = await requeteJsonBornee(`/api/compte?mode=favoris&uid=${encodeURIComponent(uid)}`, { headers: sbAuth(), cache: 'no-store' }, 12000);
    return r.ok && r.json && r.json.vue ? r.json.vue : null;
  } catch (_) { return null; }
}
// (17 déc.) Ce que l'extension publie des envois PARTIS (réponse, offre acceptée) — le résultat d'un contact, par identité.
export async function lireReponses(uid) {
  try { const r = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=like.${prefixeLike(`favoris_reponses_${uid}_`)}&select=id,e:data->e`); return Array.isArray(r) ? r : null; } catch (_) { return null; }
}
// (17 déc.) Les AUTRES sites, en nombres : Leboncoin et eBay par la lecture des annonces de l'écran Annonces (sans Vinted : `[]`),
// Vestiaire par ses « j'aime » comptés (`vc_aimes`, jamais qui). Rend { autres, lus } ; une lecture ratée ⇒ ce site `false`.
async function lireAutresSites() {
  const lus = { leboncoin: false, ebay: false, vestiaire: false };
  const autres = [];
  let annonces = [];
  try {
    const m = await import('../ecrans/AnnoncesEgalite.jsx');
    const r = await m.lireAnnoncesEgalite([]);
    if (r && Array.isArray(r.annonces)) {
      annonces = r.annonces;
      const manque = new Set(Array.isArray(r.manque) ? r.manque : []);
      lus.leboncoin = !manque.has('leboncoin'); lus.ebay = !manque.has('ebay');
      for (const a of annonces) if (a && (a.site === 'leboncoin' || a.site === 'ebay') && (a.etat === 'enligne' || a.etat === 'aconfirmer')) autres.push({ site: a.site, id: a.id, titre: a.titre, photo: a.photo, prix: Number(a.prix) > 0 ? Number(a.prix) : null, favoris: a.favoris, compte: a.compte, num: a.numero });
    }
  } catch (_) { /* rien lu : « pas lu », jamais 0 */ }
  try {
    const r = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_aimes&select=produits:data->produits`);
    if (Array.isArray(r)) {
      lus.vestiaire = true;
      const P = r[0] && r[0].produits && typeof r[0].produits === 'object' ? r[0].produits : {};
      const vc = new Map(annonces.filter((a) => a && a.site === 'vestiaire').map((a) => [String(a.id), a]));
      for (const x of Object.values(P)) {
        if (!x || !/^\d{3,15}$/.test(String(x.produit || ''))) continue;
        const a = vc.get(String(x.produit)) || {};
        const t = Date.parse(String(x.dernier || ''));
        autres.push({ site: 'vestiaire', id: String(x.produit), titre: a.titre || '', photo: a.photo || '', prix: Number(a.prix) > 0 ? Number(a.prix) : null, favoris: Number(x.n) || 0, prevenues: Number.isInteger(Number(x.prevenues)) ? Math.min(Number(x.n) || 0, Number(x.prevenues)) : null, compte: a.compte || '', num: a.numero || '', dernier: Number.isFinite(t) ? t : null });
      }
    }
  } catch (_) {}
  return { autres, lus };
}
export async function lireApercu(uid) {
  try {
    const r = await requeteJsonBornee(`/api/compte?mode=favoris&uid=${encodeURIComponent(uid)}`, { method: 'POST', headers: { ...sbAuth(), 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ action: 'apercu' }) }, 20000);
    return r.ok && r.json && r.json.apercu ? r.json.apercu : null;
  } catch (_) { return null; }
}

// Le 1er favori de SA liste (l'ordre de l'aperçu : du plus récent au plus ancien) pour l'aperçu des modèles ; null sinon.
function premierFavori(apercu) {
  const l = apercu && Array.isArray(apercu.tous) && apercu.tous.length ? triFavorisRecents(apercu.tous) : apercu && Array.isArray(apercu.lus) ? triFavorisRecents(apercu.lus) : [];   // 5.818 : le plus récent (l'ordre de la liste)
  const x = l.find((y) => y && (y.pseudo || y.titre));
  if (!x) return null;
  return { pseudo: String(x.pseudo || ''), titre: String(x.titre || ''), prix: Number(x.prix) > 0 ? Number(x.prix) : null, offre: Number(x.offre) > 0 ? Number(x.offre) : null, marque: String(x.marque || ''), taille: String(x.taille || '') };
}



// (29 déc., revue messages) La DERNIÈRE lecture de chaque compte (aperçu, file, réponses) et le compte pris d'office, gardés pour la
// page : revenir sur Favoris montre tout de suite ce qui était lu, puis relit (jamais un squelette ni 5 lectures de plus à chaque
// retour). Une lecture gardée n'est pas « lue maintenant » : le programme « la prochaine fois » attend une lecture fraîche (`luPour`).
const DERNIER = new Map();
const ESSAIS_MAX_MS = 8000;   // au-delà, l'écran dit ce qu'il sait du compte ouvert ; un compte trouvé plus tard s'ouvre quand même
let dernierUidLu = { pour: '', uid: '' };   // 29 déc. (revue favoris) le compte retenu ne vaut que pour LE MÊME compte d'onglet
// Rangé sous le compte VRM ET le compte Vinted : un autre compte VRM ouvert dans la même page ne voit jamais ce qui était lu.
const cleDernier = (uid) => String((AUTH && AUTH.user && AUTH.user.id) || '') + ':' + String(uid || '');
const moi = () => String((AUTH && AUTH.user && AUTH.user.id) || '');
// (31 déc.) Rien en mémoire (app rouverte) ⇒ la copie de l'appareil, avec l'heure de SA lecture (`at`).
const dernierDe = (uid) => { const k = cleDernier(uid); if (!DERNIER.has(k) && uid) { const c = lireCopie(moi(), uid); if (c) DERNIER.set(k, { apercu: c.apercu, vue: c.vue || undefined, reponses: c.reponses, at: c.at }); } return DERNIER.get(k) || {}; };
const aEcrire = new Map();
const garder = (uid, k, v) => {
  if (!uid || v == null) return;
  const d = { ...dernierDe(uid), [k]: v, ...(k === 'apercu' ? { at: Date.now() } : {}) }; DERNIER.set(cleDernier(uid), d);
  clearTimeout(aEcrire.get(uid)); const owner = moi();
  aEcrire.set(uid, setTimeout(() => { aEcrire.delete(uid); if (owner === moi()) ecrireCopie(copieDe({ owner, uid: String(uid), apercu: d.apercu, vue: d.vue, reponses: d.reponses, at: d.at })); }, 1200));
};
// L'extension relit SON réglage tout de suite : par le pont de CE navigateur, sinon par la file de l'ordinateur allumé. Un refus (ancienne
// extension, aucun ordinateur) ne change rien : le réglage est rangé, elle le lira à son tour suivant.
function prevenirExtension(uid) {
  try {
    const v = agirMaintenant('vinted', uid, 'favorisPilote', 'file');
    if (v && v.ok && v.voie === 'ici') { Promise.resolve(vmrCmd({ cmd: 'favorisRelire', uid: String(uid) })).catch(() => {}); return; }
    if (v && v.ok) envoyerGeste({ site: 'vinted', compte: uid, geste: 'favorisPilote', distGeste: 'favorisPilote', args: { quoi: 'relire' } }).catch(() => {});
  } catch (_) { /* rien */ }
}
export default function PiloteFavoris({ comptes = [], uidInitial = '', v4 = false, feuilleV4 = false, fermerFeuilleV4 = null, piedFeuille = null, vueMessages = false, offres = null, achatsDe = null }) {
  const idRaison = React.useId();   // la pilule « pourquoi » des gestes éteints (`eteint`, plus bas)
  const faits = useFaitsAgir();
  const presences = faits ? faits.presences : undefined;
  const liste = (comptes || []).filter((c) => c && /^\d{1,20}$/.test(String(c.uid)));
  const [uidChoisi, setUid] = React.useState('');
  // Le compte : SON choix, sinon celui de l'onglet (Messages), sinon celui que mène un ordinateur allumé, sinon le premier.
  // (27 déc.) Le compte pris d'office n'a aucun favori lu ⇒ le premier compte qui en a (5 essais au plus) ; SON choix passe toujours avant.
  const [uidLu, setUidLu] = React.useState(() => (dernierUidLu.pour === String(uidInitial || '') ? dernierUidLu.uid : ''));
  const essaiLu = React.useRef(dernierUidLu.pour === String(uidInitial || '') && !!dernierUidLu.uid);
  const [essaiFini, setEssaiFini] = React.useState(essaiLu.current);
  const uid = React.useMemo(() => {
    if (!uidChoisi && uidLu && liste.some((c) => String(c.uid) === uidLu)) return uidLu;
    if (uidChoisi && liste.some((c) => String(c.uid) === uidChoisi)) return uidChoisi;
    if (uidInitial && liste.some((c) => String(c.uid) === String(uidInitial))) return String(uidInitial);
    const p = Array.isArray(presences) ? presences.find((x) => x && x.allume && x.favoris && liste.some((c) => String(c.uid) === x.favoris.uid)) : null;
    if (p) return p.favoris.uid;
    return liste[0] ? String(liste[0].uid) : '';
  }, [uidChoisi, uidLu, uidInitial, liste.map((c) => c.uid).join(','), presences]);
  const porte = usePeutAgir('vinted', uid, 'favorisPilote', 'file');
  const [apercu, setApercu] = React.useState(() => dernierDe(uid).apercu);
  const [vue, setVue] = React.useState(() => dernierDe(uid).vue);
  const [choix, setChoix] = React.useState(() => new Set());
  const [maintenant, setMaintenant] = React.useState(Date.now());
  // (1er janv. 2027) L'envoi suivi appartient à UN compte : passé à un autre, l'écran ne dit jamais « en file » pour lui.
  const [nLots, setNLots] = React.useState({ uid: '', n: 0 });   // les lots de CE compte : un raccourci en haut (ils sont sous la liste)
  const [cmdDe, setCmdDe] = React.useState({ uid: '', id: '' });
  const cmd = cmdDe.uid === uid ? cmdDe.id : '', setCmd = (id, u = uid) => setCmdDe({ uid: String(u), id });
  const [modelesOuverts, setModelesOuverts] = React.useState(false);
  // (7 déc., tableaux-de-bord) À l'ordinateur, les favoris en TABLEAU (./FavorisTableau.jsx) ; « Mis à jour il y a N min » = la
  // dernière lecture de l'aperçu ARRIVÉE (undefined : on lit · null : pas su).
  const ordinateur = useOrdinateur();
  const [luLe, setLuLe] = React.useState(() => dernierDe(uid).at);
  const [rate, setRate] = React.useState(false);   // (31 déc.) la dernière lecture n'est pas arrivée : l'écran dit de quand date ce qu'il montre
  const [refus, setRefus] = React.useState(null);   // (7 déc., revue n° 53) le dernier geste REFUSÉ : sa raison, dite
  // (17 déc., favoris-app-17dec) La sélection du centre (clés `vinted:uid:id`), les envois publiés, les autres sites, « Écrire ».
  const [choixC, setChoixC] = React.useState(() => new Set());
  const [reponses, setReponses] = React.useState(() => dernierDe(uid).reponses);
  const [autresSites, setAutresSites] = React.useState(undefined);   // undefined · { autres, lus }
  const [ecrire, setEcrire] = React.useState(false);
  const avantSeul = React.useRef(null);   // 29 déc. : la sélection d'avant « À cette personne seule »
  const suivi = useSuiviCommande(cmd);
  // (15 déc., reprise-partout) Le compte choisi et l'envoi SUIVI reviennent après un rechargement : la commande est RELUE dans la
  // file (`useSuiviCommande`), jamais redéposée.
  const listeIds = liste.map((c) => String(c.uid)).join(',');
  useFeuilleEtat('favoris', uid && (uidChoisi || cmd) ? { uid: String(uid), cmd: cmd || '' } : null, (p) => {
    if (!listeIds.split(',').includes(p.uid)) return false;
    setUid(p.uid); if (p.cmd) setCmd(p.cmd, p.uid); return true; }, { pret: liste.length > 0 });

  // ⚠️ (7 déc., lot reglages-donnees) Le compte AFFICHÉ, lu après chaque attente : une réponse arrivée pour l'ANCIEN compte
  //    (il a touché une autre pastille entre-temps) est jetée — jamais les favoris d'un compte sous le nom d'un autre.
  const uidRef = React.useRef(uid);
  const enCommandeProg = React.useRef(false);
  uidRef.current = uid;
  const luPour = React.useRef({ apercu: null, vue: null });   // (29 déc.) le compte dont l'aperçu et la file affichés ont été LUS
  // 29 déc. (revue favoris) un jeton croissant par lecture : une réponse plus ANCIENNE arrivée après une plus récente est jetée
  //    (elle remettait « en cours » un favori déjà relu « envoyé »).
  const seqFile = React.useRef(0), seqApercu = React.useRef(0);
  const relireFile = React.useCallback(async () => { if (!uid) return; const pour = uid; const n = ++seqFile.current; const v = await lireFile(pour); if (uidRef.current !== pour || n !== seqFile.current) return; if (v !== null) { luPour.current.vue = pour; garder(pour, 'vue', v); } setVue((x) => (v === null && x ? x : v)); }, [uid]);
  const relireApercu = React.useCallback(async () => { if (!uid) return; const pour = uid; const n = ++seqApercu.current; const a = await lireApercu(pour); if (uidRef.current !== pour || n !== seqApercu.current) return; if (a !== null) { luPour.current.apercu = pour; garder(pour, 'apercu', a); } setApercu((x) => (a === null && x ? x : a)); setRate(a === null); setLuLe((t) => (a === null ? (t === undefined ? null : t) : Date.now())); }, [uid]);
  // ⚠️ (1er janv. 2027, Julien : « quand je sélectionne un nouveau compte, il y a un écran de chargement assez bizarre ») Le dernier contenu
  //    connu de CE compte est posé PENDANT le rendu, pas après : jamais une image des favoris du compte d'avant sous le nom du nouveau.
  const [pose, setPose] = React.useState(uid);
  if (pose !== uid) { const g = dernierDe(uid); setPose(uid); setApercu(g.apercu); setVue(g.vue); setReponses(g.reponses); setChoix(new Set()); setChoixC(new Set()); setLuLe(g.at); setRate(false); setRefus(null); }
  React.useEffect(() => { luPour.current = { apercu: null, vue: null }; relireFile(); relireApercu();
    if (uid) { const pour = uid; lireReponses(pour).then((r) => { if (uidRef.current === pour) { setReponses((x) => (r == null && x ? x : r)); garder(pour, 'reponses', r); } }); } }, [uid, relireFile, relireApercu]);
  React.useEffect(() => { noterUsage('fav-ouvert'); }, []);   // (18 déc., pilotage-admin) parcours des favoris : ouvert
  // (20 déc., demos-anim) la première ouverture propose sa démo une fois (src/demos/offrir.js, à la demande).
  React.useEffect(() => { const t = setTimeout(() => { import('../demos/offrir.js').then((m) => m.offrirDemo('favoris')).catch(() => {}); }, 1200); return () => clearTimeout(t); }, []);
  React.useEffect(() => { let vivant = true; lireAutresSites().then((r) => { if (vivant) setAutresSites(r); }, () => { if (vivant) setAutresSites(null); }); return () => { vivant = false; }; }, []);

  // (31 déc., favoris-iphone — Julien : Favoris = Vinted et eBay) Les annonces eBay de SES comptes et leur nombre d'observateurs LU.
  //    (1er janv. 2027) Sous l'onglet Vinted, aucun compte eBay : rien à lire non plus (ses observateurs sont dans l'onglet eBay).
  const espP = useEspacePage(), surVinted = !!(espP && espP.espace && espP.espace.site === 'vinted');
  const [ebay, setEbay] = React.useState(undefined);
  React.useEffect(() => { if (!vueMessages || ordinateur || surVinted) return undefined; let vivant = true; lireEbayTous('ebay_listings', SEL_EBAY_ANNONCES, 'items').then((r) => { if (vivant) setEbay(r || null); }, () => { if (vivant) setEbay(null); }); return () => { vivant = false; }; }, [vueMessages, ordinateur, surVinted]);
  const p = vuePilote({ apercu, vue, presences, uid, porte, choix, maintenant });
  // (17 déc.) Les personnes du centre (la règle de ./centre.js sur la vue ci-dessus) et SA sélection, d'UN compte.
  const nomCompte = ((liste.find((c) => String(c.uid) === uid) || {}).nom) || uid;
  // (29 déc.) lue quand l'aperçu ou la file changent, pas à chaque tic (une copie de toute la table des numéros)
  const nums = React.useMemo(() => { try { return load('vinted_annonce_numeros', {}) || {}; } catch (_) { return {}; } }, [apercu, vue]);   // eslint-disable-line react-hooks/exhaustive-deps
  const personnes = React.useMemo(() => personnesVinted({ p, apercu, vue, uid, compte: nomCompte, reponses, nums }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [apercu, vue, uid, reponses, p.lignes.map((l) => l.id + l.etat + (l.heure || '')).join('|')]);
  const choisisC = personnesChoisies(personnes, choixC);
  const photosLots = React.useMemo(() => new Map((personnes || []).filter((x) => x && x.itemId && x.photo).map((x) => [String(x.itemId), x.photo])), [personnes]);   // (1er janv. 2027) la photo d'un article aimé, par SON n° d'annonce
  React.useEffect(() => {
    // 29 déc. (revue favoris) une lecture RATÉE (`pasSu`) n'est pas « aucun favori » : on ne bascule jamais sur un autre compte.
    if (!vueMessages || uidChoisi || essaiLu.current || p.lecture || p.pasSu || personnes.length || liste.length < 2) return;
    essaiLu.current = true;
    const refuse = uid;
    const borne = setTimeout(() => setEssaiFini(true), ESSAIS_MAX_MS);
    (async () => {
      for (const c of liste.filter((x) => String(x.uid) !== refuse).slice(0, 5)) {
        const a = await lireApercu(String(c.uid));
        if (uidRef.current !== refuse) break;   // il a choisi entre-temps
        if (a && [a.tous, a.lus].some((l) => Array.isArray(l) && l.length)) { dernierUidLu = { pour: String(uidInitial || ''), uid: String(c.uid) }; garder(String(c.uid), 'apercu', a); setUidLu(dernierUidLu.uid); return; }
      }
      clearTimeout(borne); setEssaiFini(true);
    })();
  }, [vueMessages, uidChoisi, p.lecture, personnes.length, uid, liste.length]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (1er janv. 2027) UNE SEULE TRANSITION. Le compte ouvert n'a aucun favori et d'autres comptes sont en train d'être essayés : « aucun favori » se
  // montrait, redevenait gris, puis la liste arrivait. L'écran reste « en lecture » jusqu'au bout des essais (8 s au plus). Une lecture ratée
  // garde sa propre phrase (`pasSu`), et SON choix de compte passe toujours avant.
  React.useEffect(() => { if (!essaiFini && essaiLu.current && uidLu && uid === uidLu && luPour.current.apercu === uid && luPour.current.vue === uid) setEssaiFini(true); }, [essaiFini, uid, uidLu, apercu, vue]);
  const enEssai = vueMessages && !uidChoisi && !essaiFini && !p.pasSu && !personnes.length && liste.length >= 2;
  const enLecture = p.lecture || enEssai;
  // En direct : la file relue toutes les 8 s pendant un envoi (écran visible), 60 s sinon ; tout de suite quand la présence
  // de l'ordinateur change (un favori parti, une pause posée) ; l'aperçu relu à la fin d'un envoi.
  const actif = p.actif;
  React.useEffect(() => relireSiVisible(relireFile, actif ? 8000 : 60000), [relireFile, actif]);
  React.useEffect(() => relireSiVisible(relireApercu, 120000), [relireApercu]);
  // (28 déc., lot exclus) une personne exclue ou réintégrée : l'aperçu est relu tout de suite (« Exclu » à la place de « En file »).
  React.useEffect(() => { const f = () => { relireApercu(); }; window.addEventListener('vrm:exclus-change', f); return () => window.removeEventListener('vrm:exclus-change', f); }, [relireApercu]);
  const sigLive = p.live ? [p.live.maj, p.live.fait, p.live.cours, p.live.pause, p.live.actif, p.live.vintedJusqua].join('|') : '';
  React.useEffect(() => { if (sigLive) relireFile(); }, [sigLive, relireFile]);
  const avantActif = React.useRef(actif);
  React.useEffect(() => { if (avantActif.current && !actif) relireApercu(); avantActif.current = actif; }, [actif, relireApercu]);
  // (29 déc., revue messages) chaque seconde seulement pour un compte à rebours affiché ; un envoi sans rebours : toutes les 5 s (la fraîcheur
  //    de la présence), pas un rendu complet de l'écran par seconde.
  React.useEffect(() => { if (!p.jusqua && !actif) return undefined; const t = setInterval(() => setMaintenant(Date.now()), p.jusqua ? 1000 : 5000); return () => clearInterval(t); }, [p.jusqua, actif]);
  React.useEffect(() => { if (suivi && ['fait', 'refuse', 'incertain', 'perimee'].includes(suivi.etat)) { relireFile(); setTimeout(relireApercu, 1500); } }, [suivi && suivi.etat]);   // eslint-disable-line react-hooks/exhaustive-deps

  // UN geste = UNE commande (la porte relue au moment du geste, `envoyerGeste` ; un double toucher ne double rien).
  const deposer = async (distGeste, args, confirme = false) => {
    const r = await envoyerGeste({ site: 'vinted', compte: uid, geste: distGeste === 'favoris' ? 'favoris' : 'favorisPilote', distGeste, args, confirme });
    // (7 déc., revue n° 53) Refusé (extension partie, base qui refuse, déjà en file) : la raison et le geste DITS sous les
    // boutons — jamais un écran figé qui laisse croire que l'envoi (ou l'arrêt) est fait. « Déjà en file » ⇒ on suit CETTE commande.
    if (r && r.ok) { setRefus(null); setCmd(r.id); setTimeout(relireFile, 2500); }
    else if (r && r.raison === 'deja' && r.id) { setRefus(null); setCmd(r.id); }
    else setRefus({ ...(r || { ok: false, raison: 'base' }), quoi: distGeste === 'favoris' ? 'envoyer' : String((args && args.quoi) || '') });
    return r;
  };
  const lancer = async (ids, cle) => {
    const pour = uid;
    const ok = await askConfirm({ title: tr(cle, { n: ids.length }), ok: tr('fp.confirmer.oui'), cancel: tr('fp.confirmer.non') });
    if (!ok || uidRef.current !== pour) return;   // (7 déc.) le compte a changé pendant la question : rien ne part
    noterUsage('fav-lance');   // (18 déc., pilotage-admin) l'étape du parcours, un compte (src/usage/)
    const r = await deposer('favoris', { ids }, true);
    if (r && r.ok) setChoix(new Set());
  };
  const g = p.gestes;
  // (28 déc., v18-clics-app — banc app-chaque-clic) Un geste éteint dit POURQUOI : la raison de la porte (la pilule de l'état, une
  // seule fois à l'écran : le bouton la désigne par `aria-describedby`, et la redit au survol) ; sans porte, rien n'est en cours.
  const raisonEteint = p.porte ? tr('fp.raison.' + p.porte) : tr('fp.raison.rienEnCours');
  const eteint = (permis) => (permis ? {} : { title: raisonEteint, 'data-raison': raisonEteint, ...(p.porte ? { 'aria-describedby': idRaison } : {}) });
  const actions = [
    { cle: 'envoyer', plein: g.envoyer.permis, icone: <Icon name="send" size={18}/>, libelle: g.envoyer.n ? tr('fp.envoyerN', { n: g.envoyer.n }) : tr('fp.envoyer'), indisponible: !g.envoyer.permis,
      onClick: () => lancer(p.choisis, 'fp.confirmer.envoyer'), attrs: { 'data-fp-geste': 'envoyer', 'data-fp-permis': g.envoyer.permis ? 'oui' : 'non', ...eteint(g.envoyer.permis) } },
    g.reprendre.visible
      ? { cle: 'reprendre', icone: <Icon name="play" size={18}/>, libelle: tr('fp.reprendre'), indisponible: !g.reprendre.permis, onClick: () => deposer('favorisPilote', { quoi: 'reprendre' }), attrs: { 'data-fp-geste': 'reprendre', 'data-fp-permis': g.reprendre.permis ? 'oui' : 'non', ...eteint(g.reprendre.permis) } }
      : { cle: 'pause', icone: <IcPause/>, libelle: tr('fp.pause'), indisponible: !g.pause.permis, onClick: () => deposer('favorisPilote', { quoi: 'pause' }), attrs: { 'data-fp-geste': 'pause', 'data-fp-permis': g.pause.permis ? 'oui' : 'non', ...eteint(g.pause.permis) } },
    { cle: 'arreter', icone: <IcStop/>, libelle: tr('fp.arreter'), indisponible: !g.arreter.permis, onClick: () => deposer('favorisPilote', { quoi: 'arreter' }), attrs: { 'data-fp-geste': 'arreter', 'data-fp-permis': g.arreter.permis ? 'oui' : 'non', ...eteint(g.arreter.permis) } },
    g.relancer.visible ? { cle: 'relancer', icone: <Icon name="sync" size={18}/>, libelle: tr('fp.relancerN', { n: g.relancer.n }), indisponible: !g.relancer.permis,
      onClick: () => lancer(p.relance, 'fp.confirmer.relancer'), attrs: { 'data-fp-geste': 'relancer', 'data-fp-permis': g.relancer.permis ? 'oui' : 'non', ...eteint(g.relancer.permis) } } : null,
  ];
  const etatTexte = p.etat === 'vinted' ? <><IcPause/>{tr('fp.tete.vinted', { heure: heureCourte(p.jusqua) })}</>
    : p.etat === 'pause' ? <><IcPause/>{tr('fp.tete.pause')}</>
    : p.etat === 'pauseApres' ? <><IcPause/>{tr('fp.tete.pauseApres')}</>
    : p.etat === 'prochain' ? <><Icon name="clock" size={15}/>{tr('fp.tete.prochain')}</>
    : p.etat === 'rien' ? null : p.etat === 'attente' && p.live && p.live.attente === 'apres_repub' ? tr('favav.apres_repub') : tr('fp.tete.' + p.etat);
  const enCommande = suivi && ['attente', 'pris'].includes(suivi.etat);
  // ⚠️⚠️ (17 déc., favoris-app-17dec — Julien : « voir absolument tout », « mieux sélectionner », téléphone et ordinateur) LE CENTRE
  // des favoris remplace la liste « À écrire » du téléphone (v4 du 9 déc.) et le tableau de l'ordinateur (FavorisTableau, 7 déc.) :
  // filtres, personnes et articles (les quatre sites), détail, sélection comme Mail (« Tout sélectionner » dans le filtre, 15 au plus,
  // un compte), puis la feuille « Écrire » qui DIT le rythme, les plafonds et l'offre au plancher. L'envoi : la MÊME commande
  // (`deposer('favoris', …, confirme)`), la porte `peutAgir`, l'extension et toutes ses gardes — rien ne change dans les plafonds.
  // L'état de l'envoi (n/N relus, pause, compte à rebours, refus) reste au-dessus de la liste dès qu'un envoi existe.
  const poserChoixC = (s) => { setChoixC(s); setChoix(new Set(personnesChoisies(personnes, s).map((x) => x.id))); };
  // 29 déc. (revue favoris) « N annonces ont de nouveaux favoris depuis hier · Envoyer une offre » (Ma journée) et « Relancer au bon
  //    moment » écrivent `vrm_favoris_prepare` (src/favorisJournee.js) : la liste ouvre AVEC ces favoris cochés — ceux de moins de
  //    24 h (ou ceux de L'annonce de la relance), à écrire, 15 au plus — puis la clé est effacée. Même compte, moins de 10 min.
  React.useEffect(() => {
    if (!uid || p.lecture || p.pasSu || !personnes.length) return;
    let d = null; try { d = JSON.parse(sessionStorage.getItem(CLE_PREPARE) || 'null'); } catch (_) { d = null; }
    if (!d || String(d.uid) !== String(uid) || !(Date.now() - Number(d.at) < 10 * 60000)) return;
    try { sessionStorage.removeItem(CLE_PREPARE); } catch (_) {}
    const t = Date.now();
    const cibles = personnes.filter((x) => x.cochable && (d.item ? String(x.itemId) === String(d.item) : Number(x.recu) >= t - 864e5)).slice(0, FC_MAX);
    if (cibles.length) poserChoixC(new Set(cibles.map((x) => x.cle)));
  }, [uid, p.lecture, p.pasSu, personnes]);   // eslint-disable-line react-hooks/exhaustive-deps
  const envoyerCentre = async ({ ids, texte, taux }) => {
    const pour = uid;
    if (uidRef.current !== pour || !ids || !ids.length) return { ok: false, raison: 'base' };
    const r = await deposer('favoris', { ids, ...(texte ? { texte } : {}), ...(taux != null ? { taux } : {}) }, true);
    if (r && r.ok) { avantSeul.current = null; poserChoixC(new Set()); return { ok: true }; }
    // 29 déc. (revue favoris) `deja` : un envoi à CES personnes attend déjà l'ordinateur (la commande se reconnaît à ses ids, sans
    //    texte ni offre) — le nouveau message ne partira PAS : dit comme un refus, la sélection gardée.
    if (r && r.raison === 'deja') return { ok: false, raison: 'deja_attente' };
    return r || { ok: false, raison: 'base' };
  };
  // 29 déc. (revue favoris) les ANNONCES du site (sans section, Leboncoin et eBay ouvraient leurs ventes).
  const ouvrirSite = (site) => { const t = { vestiaire: 'plat_vestiaire', leboncoin: 'plat_leboncoin', ebay: 'plat_ebay' }[site]; if (t) { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + t + '&section=annonces' })); } catch (_) {} } };
  const cadence = (() => { try { return cadenceDe(load('vinted_cadence', null), uid); } catch (_) { return null; } })();
  const fiches = nums;
  const regle = regleGeneraleApp();   // (23 déc.) SA règle générale : le plancher sans prix minimum (l'achat + 10 % est retiré)
  // 29 déc. (revue favoris) la sélection s'est vidée feuille ouverte (envoyés ailleurs, exclus) : « Écrire » est remis à faux —
  //    sinon la feuille se rouvrait seule à la prochaine case cochée.
  React.useEffect(() => { if (ecrire && choisisC.length === 0) setEcrire(false); }, [ecrire, choisisC.length]);
  // 29 déc. (revue favoris) « ⋯ › À cette personne seule » : la sélection d'avant est gardée et RÉTABLIE si la feuille se ferme sans envoi.
  const feuilleEcrire = <FeuilleEcrire ouverte={!!ecrire && choisisC.length > 0} onFermer={() => { const seul = ecrire === 'seul'; setEcrire(false); if (avantSeul.current) { const a = avantSeul.current; avantSeul.current = null; poserChoixC(a); } else if (seul) poserChoixC(new Set()); }} choisis={choisisC} reglages={apercu && apercu.reglages} cadence={cadence}
    fiches={fiches} regle={regle} porte={p.porte} onEnvoyer={envoyerCentre} Icon={Icon}/>;
  const comptesNoeud = liste.length > 1 ? (
    <div className="vfp-comptes" role="group" aria-label={tr('fp.comptes')}>
      {liste.map((c) => (
        <button key={c.uid} type="button" className="vfp-compte" aria-pressed={String(c.uid) === uid} data-fp-compte={c.uid} onClick={() => setUid(String(c.uid))}>{c.nom || c.uid}</button>
      ))}
    </div>
  ) : null;
  // L'état de l'envoi : seulement s'il y en a un ; la raison d'un geste éteint, UNE fois.
  // ⚠️ TDZ : déclarés AVANT `barreDit` qui les lit (loi n° 6).
  const [toutVoir, setToutVoir] = React.useState(() => { try { return sessionStorage.getItem('vrm_fav_tout_voir') === '1'; } catch (_) { return false; } });
  const poserToutVoir = (v) => { setToutVoir(v); try { sessionStorage.setItem('vrm_fav_tout_voir', v ? '1' : '0'); } catch (_) {} };
  const enCours = !!(p.total || p.actif);
  // (28 déc., favoris-tel) Messages → Favoris, rien de choisi : la barre du bas DIT l'envoi en file (ce qu'il fait,
  //    « 0 sur 2 ») — le haut ne le répète pas (jamais le même nombre deux fois sur un écran).
  const barreDit = vueMessages && !toutVoir && !!(p.total && p.actif) && choixC.size === 0 && !enCommande;
  const etatNoeud = (
    <div className="vfp-tete" role="status" aria-live="polite" data-fp-etat-envoi={p.etat}>
      {/* (17 déc., revue) Deux pilules pour un fait : « 1 sur 3 envoyés » et « Prochain dans 0:44 » (le compte à rebours DANS sa pilule). */}
      {p.total && !barreDit ? <span className="vfp-pilule vfp-compteur" data-fp-compteur={`${p.fait}/${p.total}`}>{tr('fc.compteurSur', { fait: p.fait, n: p.total })}</span> : null}
      {barreDit ? null : p.etat === 'prochain' && p.jusqua > maintenant ? <span className="vfp-pilule" data-fp-tete={p.etat}><Icon name="clock" size={15}/><span className="vfp-rebours" data-fp-prochain="">{tr('fc.prochainDans') + '\u00a0' + rebours(p.jusqua - maintenant)}</span></span>
        : etatTexte || p.jusqua > maintenant ? <span className="vfp-pilule" data-fp-tete={p.etat}>{etatTexte}{etatTexte && p.jusqua > maintenant ? ' · ' : null}{p.jusqua > maintenant ? <span className="vfp-rebours" data-fp-rebours="">{rebours(p.jusqua - maintenant)}</span> : null}</span> : null}
      {enCommande ? <span className="vfp-pilule" data-fp-commande={suivi.etat}><span className="vfp-roue" aria-hidden="true"/>{tr('fp.commande.' + suivi.etat)}</span> : null}
      {suivi && suivi.etat === 'refuse' ? <span className="vfp-pilule" data-fp-commande="refuse">{tr('fp.commande.refuse')}</span> : null}
      {/* (26 déc.) Rien en cours et tout est prêt : la ligne le dit, elle ne reste pas vide. */}
      {ordinateur && !p.porte && !p.total && !etatTexte && !enCommande && !suivi ? <span className="vfp-pilule" data-fp-pret="">{tr('ro.fav.pret')}</span> : null}
      {/* 29 déc. (revue favoris) dans Messages → Favoris, le bandeau `vmf-porte` dit déjà la raison : pas une 2e fois ici. */}
      {p.porte && !((vueMessages || (v4 && !ordinateur)) && !toutVoir) ? <span className="vfp-pilule vfp-raison" id={idRaison} data-fp-raison={p.porte}><Icon name="alert" size={14}/>{tr('fp.raison.' + p.porte)}</span> : null}
    </div>
  );
  const gestesNoeud = <Actions elements={[...actions.filter((a) => a && a.cle !== 'envoyer'), { cle: 'modeles', icone: <Icon name="chat" size={18}/>, libelle: tr('fpm.ouvrir'), onClick: () => setModelesOuverts((o) => !o),
    attrs: { 'data-fpm-ouvrir': '', 'aria-expanded': modelesOuverts ? 'true' : 'false' } },
    // (1er janv. 2027) les lots sont sous le tableau : un toucher y mène.
    ordinateur && nLots.uid === uid && nLots.n ? { cle: 'lots', icone: <Icon name="tag" size={18}/>, libelle: tr('eva.lots', { n: nLots.n }), onClick: () => { const e = document.querySelector('[data-lotg]'); if (e) e.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, attrs: { 'data-vfi-lots': String(nLots.n) } } : null].filter(Boolean)} className="vfp-actions" attrs={{ 'data-fp-gestes': '' }}/>;
  const refusNoeud = refus ? <p className="vfp-refus" role="alert" data-fp-refus={refus.raison || 'non'} data-fp-refus-geste={refus.quoi}><Icon name="alert" size={14}/><span>{tr('popups.fp.refus.' + (['envoyer', 'pause', 'reprendre', 'arreter'].includes(refus.quoi) ? refus.quoi : 'envoyer'))}{issueTexte(refus) ? ' · ' + issueTexte(refus) : ''}</span></p> : null;
  // (28 déc., lot exclus) « Personnes exclues » : taper un pseudo, l'exclure (tous les comptes ou celui-ci), voir la liste, réintégrer.
  const exclusNoeud = <ExclusFavoris uid={uid} nomCompte={nomCompte} nomDe={(u) => ((liste.find((c) => String(c.uid) === String(u)) || {}).nom) || ''} resoudre={apercu && Array.isArray(apercu.resoudre) ? apercu.resoudre : null} headers={() => { const a = sbAuth() || {}; return a.Authorization ? { Authorization: a.Authorization } : {}; }}/>;
  // (1er janv. 2027) `key={uid}` : chaque compte ouvre SES messages gardés en mémoire (ModelesFavoris.jsx `MEMOIRE`), jamais un bloc d'attente.
  const modelesCorps = <div className="eva-messages"><React.Suspense fallback={<div className="vfm vfm-squelette" aria-hidden="true"/>}>
    <ModelesFavoris key={'m' + uid} uid={uid} favori={premierFavori(apercu)}/>
    <LotFavoris key={'l' + uid} uid={uid} favori={premierFavori(apercu)}/>
    {exclusNoeud}
  </React.Suspense></div>;
  const modelesNoeud = modelesOuverts ? modelesCorps : null;
  // (27 déc.) Allumés : la barre (envoyés, à venir, écartés, le prochain ou la raison de l'arrêt) remplace la phrase du robot.
  const avance = avanceApp({ auto: vue && vue.auto, presences, uid, maintenant: Date.now(), apercu });
  const reprendreAuto = async () => {
    const pour = uid;
    try { await requeteJsonBornee(`/api/compte?mode=favoris&uid=${encodeURIComponent(pour)}`, { method: 'POST', headers: { ...sbAuth(), 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ action: 'auto_pause', pause: false }) }, 15000); } catch (_) {}
    await relireFile();   // relu : la carte dit ce que VRM a vraiment rangé
  };
  const achats = React.useMemo(() => (typeof achatsDe === 'function' && uid ? achatsProuves(achatsDe(uid)) : null), [achatsDe, uid]);
  // ── « ENVOI AUTOMATIQUE » : le réglage du serveur, celui du panneau de l'extension. (2 janv. 2027, Julien : « dès que c'est appuyé, ça
  //    réfléchit même pas ») UN toucher : l'écran d'abord, l'écriture derrière ; son toucher EST l'accord (la phrase dessous dit ce qui part).
  //    Une écriture à la fois, la DERNIÈRE volonté est écrite ; un refus remet l'état relu et dit pourquoi. Allumé ⇒ l'extension est prévenue
  //    (elle relit SON réglage chez VRM et part), sinon elle ne l'apprenait qu'à sa relecture suivante. Éteindre : même sans extension.
  const [autoVeut, setAutoVeut] = React.useState(null), [autoErreur, setAutoErreur] = React.useState({ uid: '', t: '' }), autoVol = React.useRef({});
  const actifAuto = autoVeut && autoVeut.uid === uid ? autoVeut.v : autoAllume(vue), reglesAuto = { ...AUTO_DEFAUT, ...((vue && vue.auto && vue.auto.reglages) || {}) };
  const basculerAuto = async (sur) => {
    const pour = uid, V = autoVol.current; if (actifAuto === null || (sur && p.porte)) return;
    setAutoVeut({ uid: pour, v: sur }); setAutoErreur({ uid: '', t: '' });
    if (V[pour]) { V[pour].veut = sur; return; }
    const vol = V[pour] = { veut: sur, ecrit: null }; let r = null;
    while (vol.ecrit !== vol.veut) {
      const v = vol.veut; r = null;
      try { r = await requeteJsonBornee(`/api/compte?mode=favoris&uid=${encodeURIComponent(pour)}`, { method: 'POST', headers: { ...sbAuth(), 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify(v ? { action: 'auto_regler', reglages: { ...reglesAuto, actif: true }, confirme: true } : { action: 'auto_stop' }) }, 15000); } catch (_) { r = null; }
      if (!(r && r.ok)) { if (vol.veut === v) break; continue; }   // refusé : le dernier toucher est-il encore celui-là ?
      vol.ecrit = v;
    }
    delete V[pour];
    if (r && r.ok) {
      try { window.dispatchEvent(new CustomEvent('vrm:favoris-auto', { detail: {} })); } catch (_) { /* rien */ }
      prevenirExtension(pour);
    } else setAutoErreur({ uid: pour, t: (r && r.json && typeof r.json.message === 'string' && r.json.message) || tr('eva.refus') });
    if (uidRef.current === pour) await relireFile();   // relu : l'interrupteur dit ce que VRM a vraiment rangé
    if (!V[pour]) setAutoVeut((x) => (x && x.uid === pour ? null : x));
  };
  const autoVue = { actif: actifAuto, lecture: vue === undefined && actifAuto === null, porte: p.porte, erreur: autoErreur.uid === uid ? autoErreur.t : '', parHeure: parHeureAuto(reglesAuto), parJour: reglesAuto.parJour, basculer: basculerAuto };
  const suiviM = React.useMemo(() => suiviFavoris({ vue, personnes, lecture: p.lecture, pasSu: p.pasSu, reponses, maintenant: Date.now() }), [vue, personnes, p.lecture, p.pasSu, reponses]);
  const robotSeul = !avance && RobotAgent({ presences, uid, Icon }) ? <RobotAgent presences={presences} uid={uid} Icon={Icon}/> : null;
  const carteAuto = (o) => <EnvoiAuto auto={autoVue} suivi={suiviM} avance={avance} robot={robotSeul} maintenant={maintenant} onReprendre={reprendreAuto} {...(o || {})}/>;
  const robotNoeud = uid ? carteAuto({ compte: liste.length > 1 && ordinateur ? nomCompte : '' }) : null;
  // ── (21 déc.) LA VUE DE MESSAGES : « Nouveaux favoris » (cochables) · « Message envoyé » ; « Filtres et autres sites » rouvre le
  //    centre d'hier (rien de perdu). Le choix de la vue reste le temps de la session.
  // (toutVoir et poserToutVoir : plus haut, lus par la barre d'état de l'envoi)
  const [programmes, setProgrammes] = React.useState(() => { try { const v = load(CLE_PROGRAMME, {}); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } });
  const programme = programmes[uid] && Array.isArray(programmes[uid].cibles) && programmes[uid].cibles.length ? programmes[uid] : null;
  const ecrireProgrammes = (f) => setProgrammes((x) => { const n = f({ ...x }); try { save(CLE_PROGRAMME, n); } catch (_) {} return n; });
  const [issue, setIssue] = React.useState(null);
  const onProgrammer = async ({ choisis, texte }) => {
    const prog = programmerFavoris({ uid, texte, choisis, maintenant: Date.now() });
    if (!prog) return false;
    // Fusion avec un programme déjà posé (jamais deux fois la même personne) ; 15 au plus.
    ecrireProgrammes((x) => { x[uid] = fusionnerProgrammes(x[uid], prog); return x; });
    poserChoixC(new Set()); noterUsage('fav-programme'); return true;
  };
  const onAnnulerProgramme = () => { ecrireProgrammes((x) => { delete x[uid]; return x; }); setIssue(null); };
  // LA PROCHAINE FOIS : dès que la porte s'ouvre pour CE compte (extension connectée, ici ou sur l'ordinateur allumé), favoris lus,
  // aucun envoi en cours — une fois par ouverture (puis 5 min) : les conversations RELUES, puis SA commande (confirmée par
  // « Programmer ») pour ceux qui n'ont pas écrit ; « pas su » ⇒ rien ne part, c'est dit, le programme attend la suite.
  const dernierEssai = React.useRef(0);
  const [tourProg, setTourProg] = React.useState(0);
  React.useEffect(() => {
    if (!vueMessages || !programme || p.porte || p.lecture || p.actif || enCommandeProg.current) return;
    // (29 déc., revue messages) Favoris et file LUS pour CE compte (jamais « pas su », jamais ceux du compte d'avant au premier rendu
    // après un changement de pastille) : sinon le programme attend.
    if (p.pasSu || luPour.current.apercu !== uid || luPour.current.vue !== uid) return;
    if (Date.now() - dernierEssai.current < 5 * 60000) return;
    dernierEssai.current = Date.now();
    const pour = uid; enCommandeProg.current = true;
    (async () => {
      try {
        const conv = await lireConversationsCompte(pour);
        if (uidRef.current !== pour) return;
        const r = await passerProgramme({ programme, conversations: conv, cochables: new Set(personnes.filter((x) => x.cochable).map((x) => x.id)),
          deposer: (args) => deposer('favoris', args, true) });
        const partis = new Set(r.partis || []);
        ecrireProgrammes((x) => { const pr = x[pour]; if (!pr) return x; const reste = pr.cibles.filter((c) => !partis.has(c.id)); if (reste.length) x[pour] = { ...pr, cibles: reste }; else delete x[pour]; return x; });
        setIssue(r.issues);
      } finally { enCommandeProg.current = false; }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vueMessages, programme && programme.at, programme && programme.cibles.length, p.porte, p.lecture, p.actif, uid, tourProg]);
  // (28 déc., v18) « on réessaie » est vrai : un tour par minute tant qu'un programme attend (au plus un essai par 5 min). L'écran monté
  // garde SON compte ; les autres comptes, et cet écran fermé, passent par src/favorisPilote/programmesFond.js.
  React.useEffect(() => { if (!programme) return undefined; const t = setInterval(() => setTourProg((n) => n + 1), 60000); return () => clearInterval(t); }, [!!programme]);
  React.useEffect(() => { if (!vueMessages || !uid) return undefined; tenirProgramme(uid, true); return () => tenirProgramme(uid, false); }, [vueMessages, uid]);
  React.useEffect(() => { const f = (e) => { if (e && e.detail && e.detail.programmes) setProgrammes({ ...e.detail.programmes }); }; window.addEventListener('vrm:favoris-programmes', f); return () => window.removeEventListener('vrm:favoris-programmes', f); }, []);
  const vueMsg = () => <FavorisMessages comptes={liste} uid={uid} setUid={(u) => setUid(u)} personnes={personnes} lecture={enLecture} pasSu={p.pasSu} porte={p.porte}
    choix={choixC} poserChoix={poserChoixC} onEcrire={(seul) => setEcrire(seul === 'seul' ? 'seul' : true)} onEcrireSeul={(cle) => { avantSeul.current = choixC; poserChoixC(new Set([cle])); setEcrire(true); }} envoi={{ total: p.total, fait: p.fait, actif: p.actif, depot: !!enCommande,
      // (28 déc., favoris-tel) ce que fait l'envoi : présences lues ? un navigateur le MÈNE-t-il ? son état, le compte à rebours, la porte
      lu: Array.isArray(presences), mene: !!(p.live && p.live.actif), etat: p.etat, porte: p.porte, dans: p.etat === 'prochain' && p.jusqua > maintenant ? rebours(p.jusqua - maintenant) : '' }}
    programme={programme} onProgrammer={onProgrammer} onAnnulerProgramme={onAnnulerProgramme} issue={issue} onToutVoir={() => poserToutVoir(true)} Icon={Icon}
    tel={{ avance, auto: vue === undefined ? undefined : vue === null ? null : vue.auto || {}, maintenant, robot: robotSeul, onReprendre: reprendreAuto, autoVue, suivi: suiviM, carteAuto, modeles: () => modelesCorps, nLots: nLots.uid === uid ? nLots.n : 0, lots: () => <React.Suspense fallback={null}><LotsGroupes key={'f' + uid} uid={uid} photos={photosLots}/></React.Suspense>, reglages: piedFeuille, ebay, offres, achats, luLe: rate || (Number(luLe) > 0 && maintenant - luLe > 10 * 60000) ? Number(luLe) || 0 : 0,
      enteteSession: () => { const a = sbAuth() || {}; return a.Authorization ? { Authorization: a.Authorization } : {}; } }}/>;
  const centre0 = (haut) => <Centre personnes={personnes} autres={autresSites ? autresSites.autres : []} lecture={enLecture} pasSu={p.pasSu} autresLus={autresSites === undefined ? undefined : autresSites ? autresSites.lus : null}
    choix={choixC} poserChoix={poserChoixC} porte={p.porte} ordinateur={ordinateur} maintenant={maintenant} comptesNoeud={ordinateur ? comptesNoeud : null} compte={nomCompte}
    onEcrire={() => setEcrire(true)} ouvrirSite={ouvrirSite} Icon={Icon} haut={haut}/>;
  const retourVue = vueMessages && toutVoir ? <button type="button" className="sb-lien vmf-retour-vue" data-vmf-retour-vue="" onClick={() => poserToutVoir(false)} style={{ minHeight: 44, padding: '0 16px' }}>{'‹ ' + tr('mf.retourVue')}</button> : null;
  const centre = (haut) => (vueMessages && !toutVoir ? <>{haut}{vueMsg()}</> : <>{retourVue}{centre0(haut)}</>);
  const lotsNoeud = uid ? <React.Suspense fallback={null}><LotsGroupes key={uid} uid={uid} photos={photosLots} onN={(n) => setNLots({ uid, n })}/></React.Suspense> : null;
  if (v4 && !ordinateur) {
    // Au téléphone v4 : l'état de l'envoi (s'il y en a un) et le robot au-dessus du centre ; le compte, Pause, Arrêter, Relancer et les
    // modèles restent dans la feuille du « ⋯ » (9 déc.).
    return (
      <section className="vfp vfp-v4" data-favoris-pilote={uid} data-fp-etat={p.etat} data-fp-porte={p.porte || 'ok'} data-fp-lecture={enLecture ? 'oui' : 'non'} aria-busy={enLecture ? 'true' : undefined}>
        {/* (31 déc., favoris-iphone) la vue de Messages dit elle-même les messages automatiques et la porte, UNE fois (FilFavoris.jsx). */}
        {(enCours || (p.porte && toutVoir)) && !(barreDit && !(suivi && suivi.etat === 'refuse')) ? etatNoeud : null}
        {refusNoeud}
        {toutVoir ? robotNoeud : null}
        {centre(null)}
        {lotsNoeud}
        {feuilleEcrire}
        <Feuille ouverte={!!feuilleV4} onFermer={() => fermerFeuilleV4 && fermerFeuilleV4()} titre={tr('menu.favorisCourt')} detente="moitie" detentes={['moitie', 'pleine']} attrs={{ 'data-fp-v4-feuille': '' }}>
          {liste.length > 1 ? (
            <div className="vfp-comptes" role="group" aria-label={tr('fp.comptes')}>
              {liste.map((c) => <button key={c.uid} type="button" className="vfp-compte" aria-pressed={String(c.uid) === uid} data-fp-compte={c.uid} onClick={() => setUid(String(c.uid))}>{c.nom || c.uid}</button>)}
            </div>
          ) : null}
          <div className="vfp-tete" role="status" aria-live="polite">
            {/* (15 déc., revue parfaite C) Favoris pas lus (ou en lecture) : jamais « 0 à contacter » — « rien lu » ne vaut pas « rien » (§5). */}
            {p.total || !(p.pasSu || enLecture) ? <span className="vfp-pilule vfp-compteur" data-fp-compteur={`${p.fait}/${p.total}`}>{p.total ? tr('fp.compteur', { fait: p.fait, n: p.total }) : tr('fp.compteurVide', { n: p.cochables })}</span> : null}
            {etatTexte ? <span className="vfp-pilule" data-fp-tete={p.etat}>{etatTexte}</span> : null}
            {p.jusqua > maintenant ? <span className="vfp-pilule vfp-rebours" data-fp-rebours="">{rebours(p.jusqua - maintenant)}</span> : null}
            {enCommande ? <span className="vfp-pilule" data-fp-commande={suivi.etat}><span className="vfp-roue" aria-hidden="true"/>{tr('fp.commande.' + suivi.etat)}</span> : null}
            {suivi && suivi.etat === 'refuse' ? <span className="vfp-pilule" data-fp-commande="refuse">{tr('fp.commande.refuse')}</span> : null}
            {p.porte ? <span className="vfp-pilule" data-fp-raison={p.porte}>{tr('fp.raison.' + p.porte)}</span> : null}
          </div>
          <Actions elements={actions.filter((a) => a && a.cle !== 'envoyer')} className="vfp-actions"/>
          <button type="button" className="vfp-compte vfm-ouvrir" aria-expanded={modelesOuverts} aria-pressed={modelesOuverts} data-fpm-ouvrir="" onClick={() => setModelesOuverts((o) => !o)}>
            <Icon name="chat" size={16}/>{tr('fpm.ouvrir')}
          </button>
          {modelesNoeud}
          {piedFeuille}
          <GroupeNatif>
            <RangeeNatif titre={tr('v4.menu')} icone={<Icon name="grid" size={20}/>} fin="chevron" onClick={() => { if (fermerFeuilleV4) fermerFeuilleV4(); try { window.dispatchEvent(new CustomEvent('vrm:v4-menu')); } catch (_) {} }} attrs={{ 'data-fp-v4-menu': '' }}/>
          </GroupeNatif>
        </Feuille>
      </section>
    );
  }
  if (ordinateur) {
    return (
      <section className="vfp vfp-ordi" data-favoris-pilote={uid} data-fp-etat={p.etat} data-fp-porte={p.porte || 'ok'} data-fp-lecture={enLecture ? 'oui' : 'non'} aria-busy={enLecture ? 'true' : undefined}>
        {centre(<div className="vfp-sous-tete vfc-tete-envoi">{robotNoeud}{etatNoeud}{gestesNoeud}{refusNoeud}{modelesNoeud}</div>)}
        {lotsNoeud}
        {feuilleEcrire}
      </section>
    );
  }
  return (
    <section className="vfp" data-favoris-pilote={uid} data-fp-etat={p.etat} data-fp-porte={p.porte || 'ok'} data-fp-lecture={enLecture ? 'oui' : 'non'} aria-busy={enLecture ? 'true' : undefined}>
      {comptesNoeud}
      {etatNoeud}
      {robotNoeud}
      <div className="vfp-gestes">{gestesNoeud}{refusNoeud}</div>
      {modelesNoeud}
      {centre(null)}
      {lotsNoeud}
      {feuilleEcrire}
    </section>
  );
}
