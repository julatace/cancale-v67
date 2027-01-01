// ═══════════════════════════════════════════════════════════════════════════
// « MES COMPTES » — À DISTANCE (22 nov., ext. 5.436, capacité `adistance`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien veut ses comptes à distance, « comme Bleam Cloud mais sans risque de ban » : le relais est SON
// ordinateur (Chrome + l'extension) ; d'ici (iPhone, n'importe où) on VOIT et on COMMANDE. La règle est dans
// src/aDistance.js (pure, exécutée par scripts/audit-a-distance.cjs) ; ici : lire, appeler la règle, dessiner.
//   · « Ton ordinateur » : chaque navigateur et son état (allumé · comptes ouverts · éteint depuis 21:40), le
//     temps réel (instantané, ou sondage DIT), et comment le garder joignable ;
//   · « Tes gestes à distance » : En attente · En cours · Fait · Refusé (raison), « Annuler » tant qu'il attend ;
//   · « Comptes » : une rangée par compte (Vinted, Leboncoin, Vestiaire) — où il est ouvert, relu quand, non lus,
//     à envoyer ; pas relu depuis 48 h ⇒ ambre et « Relire » (une commande) ;
//   · un compte Vinted ouvert : sa boîte (20 conversations, projetées), un fil (messages, offres) et la réponse
//     tapée ici — un toucher pour envoyer ; accepter une offre (elle VEND la paire) demande SA confirmation.
// Écritures : seulement SES commandes (`cmd_dist_*`, RLS) sur son toucher, et leur annulation tant qu'elles attendent.
// Instantané : la veille temps réel de l'app relaie chaque ligne changée (`vrm:ligne`, src/VeilleTempsReel.jsx) ;
// sans elle, l'écran relit toutes les 2 s pendant qu'un geste est en vol — et le DIT.
// ═══════════════════════════════════════════════════════════════════════════
import { nomSecable } from '../nomSecable.jsx';
import { manqueVinted } from '../colisCouverture.js';
import { regleGeneraleApp, PRIX_REF_LIGNE } from '../plancherPrix.js';   // (23 déc.) règle générale, prix de référence
import React from 'react';
import { tr, heure as heureLoc, date as dateLoc, dateRelative, monnaie } from '../i18n/index.js';
import { Page, Groupe, Rangee, Vignette, Bouton, Attente, Segmente, Feuille, Toast, PagePoussee, Champ, LogoSite, poserIcone, iconePosee, AvatarCompte, useOrdinateur } from '../natif/index.js';
import { cleAvatar, useComptesConnectes } from '../natif/CompteV4.jsx';
import { Pourquoi } from '../natif/Actions.jsx';
import LienEntreprise from '../vu/LienEntreprise.jsx';   // (23 déc.) relier un compte pro à son entreprise, dans Paramètres du compte
import { Pilule } from '../natif/v3.jsx';   // (8 déc., v3) « Ajouter un compte » : le grand bouton de la v3, à la même place (le bas de l'écran)
import { useBrancher } from '../brancher/useBrancher.js';   // (1er déc., brancher-vrm) l'état de chaque compte : la règle de « Brancher VRM »
import { Etiquette } from '../brancher/Brancher.jsx';
import '../extension/extension.css';
import { lazySur } from '../chargementSur.js';
import { useCleSynchro, lireMasquesVinted, useComptesExclus, Icon, SUPABASE_URL, sbAuth, withOwner, SB_CONFLICT, AUTH, CLOISONNE, load, save, lireCapturesDetail, useComptesAutresSites, aExpedier, lirePdfLigne, lireTout, lireLignesTiers, lireLecteurKops, lireComptesTiers, resumeTiers, lireSuiviTiers, lireAchatsTiersRelies } from '../App.jsx';
import { KopsResume } from '../kops/KopsResume.jsx';
import { publierNombreComptes } from './comptesTotal.js';
import { servirDemandeCompte } from './demandeCompte.js';   // (13 déc., constat 35) « ouvre CE compte » depuis Mode ordinateur allumé   // (13 déc., constat 30) le total de « Mes comptes », un seul propriétaire   // (7 déc., ext. 5.577) « Kops : N comptes, N achats lus, N à relier »
import { SuiviOutil } from '../kops/SuiviOutil.jsx';   // (7 déc., ext. 5.578 `outilsuivi`) le suivi de connexion de Kops
import { OUTILS } from '../outilSuivi.js';
import { NOTE_SELECT, notesDesLignes, phraseNote } from '../noteCompteLue.js';
import { MIROIR_N, selectAnnoncesVinted, annoncesVintedDe, selectVentesVinted, ventesVintedDe, annoncesLbcDe, annoncesVcDe, filsLbcDe, filsVcDe, filAutreDe, prixVoulu } from './miroir.js';
import { nomCompteLie, aPseudoLu } from '../comptesLies.js';
import { rangsSansPseudo } from './comptesParSite.js';   // (17 déc., sites-suite #2180) « Compte Leboncoin 1 », jamais un identifiant
import { nomMarqueSite } from '../plateformes/MarqueSite.jsx';
import { usePeutAgir } from '../agir/porte.js';
import { PasConnectee, attrsPorte } from '../agir/Agir.jsx';
// (1er déc., agir-connecte-partout — Julien : « je peux agir que si l'extension est connectée dessus ») Chaque geste d'ici passe la
// PORTE (par la file, au nom de CE compte) : l'ordinateur qui a ce compte dans son onglet est allumé, à jour. Sinon le bouton est
// éteint d'avance, la ligne courte dessous — rien n'est déposé pour « plus tard ».
const GESTE_DIST_AGIR = { repondre: 'repondre', accepter: 'accepter', refuser: 'offre', contreOffre: 'contre', prix: 'baisser', masquer: 'masquer', afficher: 'masquer', republier: 'republier', bordereau: 'bordereau' };
const useDist = (site, compte, g) => usePeutAgir(site, String(compte == null ? '' : compte), GESTE_DIST_AGIR[g] || g, 'file');
const pDist = (v, site, g, autreNon = false) => ({ indisponible: !v.ok || autreNon, ...(v.ok ? {} : { raison: <PasConnectee verdict={v}/> }) });
const aDist = (v, site, g) => (v.ok ? {} : attrsPorte(v, site, GESTE_DIST_AGIR[g] || g));
import {
  ADIST_ALLUME_MS, nouvelleCommandeDistance, deposerCommandeDistance, annulerCommandeDistance, lireCommandesDistance, lirePresences,
  groupesFile, etatOrdinateurs, ordinateurPour, selectBoite, conversationsDe, SELECT_FIL, filDe, vueCommandeDistance, signalFrais,
} from '../aDistance.js';
import './aDistance.css';
// (2 déc., lot ajout-compte) « Ajouter un compte » : la règle (src/comptesAjoutes.js) et sa forme (./AjoutCompte.jsx).
import { listeComptes, compteurs as compteursComptes, propositions as propositionsCompte, horsOffre as horsOffreCompte } from '../comptesAjoutes.js';
import { useComptesAjoutes, FeuilleAjout, FeuilleConnecter, EtiquetteAjout, Coche, useGlisse, IllustrationVide } from './AjoutCompte.jsx';
// (14 déc., lot comptes-par-mails) « Vus dans tes mails · Pas encore connecté » : la règle (src/comptesParMails.js) et sa forme.
import { useComptesMails, GroupeVusParMails, FeuilleCompteMail, servirDemandeCompteMail } from '../comptesMails/ComptesMails.jsx';
import { connectesDepuis } from '../comptesParMails.js';
import { reglePlanCourante } from '../abonnement/planVentes.js';
// (23 déc., « À distance est inclus à 9,99 €, pas au Gratuit ») la même liste que le serveur ; au Gratuit, la carte de l'offre.
import { distanceDansOffreApp } from '../abonnement/distanceOffre.js';
import { abonnementPublie, suivreAbonnement } from '../abonnement/etatAbonnement.js';
import { ProposerOffre, RangeeVerrou } from '../abonnement/ProposerOffre.jsx';
import { fonctionFermeeIci } from '../abonnement/plateformeOffre.js';
import { venteHorsPlan, venteAutreHorsPlan } from '../../api/_lib/plan-regle.js';
import { CLE_ROLES_COMPTES, roleCompte } from '../rolesComptes.js';
import { sourcesComptes, kopsSeul, infosOutil, etiquetteOutil, lignesOutilPosees } from '../comptesKopsSeul.js';   // (11 déc., ext. 5.619) « Kops · achats »
import { NoteVentesVieilles } from '../ventes/AnnulationNotes.jsx';   // (17 déc., lot-annule)
// (20 déc., premiers-pas-sites) « Ajouter Leboncoin » : une rangée calme par site dont on SAIT qu'aucun compte n'est vu.
import { sitesAAjouter } from '../premiersPas/accueilSites.js';
import { parmiProposes } from '../sitesProposes.js';   // (27 déc.) jamais « Ajouter Leboncoin » tant qu'il « arrive bientôt »
import { CLE_PLATEFORMES, lirePlateformes } from '../plateformesAffichage.js';
import { LIEN_RELIER_EBAY } from '../liensEcrans.js';
const GroupeSitesAAjouter = lazySur(() => import('../premiersPas/AccueilSites.jsx').then((m) => ({ default: m.GroupeSitesAAjouter })));
const FeuilleBrancherSite = lazySur(() => import('../premiersPas/AccueilSites.jsx').then((m) => ({ default: m.FeuilleBrancherSite })));
import { CLE_COMPTES_EXCLUS, estExclu, basculerExclu } from '../../api/_lib/comptes-exclus.js';   // (9 déc., v4 30) « dans les totaux » des autres sites
import '../natif/refonte-onglets.css';   // (26 déc.) les onglets refaits

const NOMS_NAV = { chrome: 'Chrome', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', orion: 'Orion' };
const NOMS_SYS = { mac: 'Mac', windows: 'Windows', linux: 'Linux', iphone: 'iPhone', ipad: 'iPad', android: 'Android', chromeos: 'Chromebook' };
// (16 déc., ext. 5.670) « Maintenant » : ce que fait l'extension, en tête de Mes comptes — chargé à la demande.
const RobotMaintenant = lazySur(() => import('../robot/RobotMaintenant.jsx'));
import BilanSemaine from '../semaine/BilanSemaine.jsx';   // (28 déc., visuel3) chargée avec l'écran : sa rangée tient sa place dès le 1er rendu
const PauseTout = lazySur(() => import('../agir/PauseTout.jsx'));   // (23 déc., ext. 5.778 `pausetout`) « Tout mettre en pause » sous « Maintenant »
const CompteVestiaireLazy = lazySur(() => import('../vestiaire/CompteVestiaire.jsx'));   // (11 déc.) chargé à l'ouverture d'un compte Vestiaire
const NOMS_SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
const VIEUX_MS = 48 * 3600000;
const nomOrdi = (p) => (p ? [NOMS_NAV[p.nav] || 'Chrome', NOMS_SYS[p.sys] || ''].filter(Boolean).join(' · ') : '');
const eur = (v) => (v == null ? '—' : monnaie(v));
// (Banc) le temps : réglable par un banc seulement (il ne peut pas attendre 30 s).
const temps = () => Object.assign({ vol: 2000, volRt: 5000, calme: 30000, presence: 30000 }, (typeof window !== 'undefined' && window.__VRM_ADIST_TEMPS) || {});

export function ilYa(ms, maintenant = Date.now()) {
  const t = Number(ms); if (!Number.isFinite(t) || t <= 0) return '';
  const min = Math.round((t - maintenant) / 60000);
  if (Math.abs(min) < 60) return dateRelative(Math.min(0, min), 'minute');
  const h = Math.round(min / 60);
  if (Math.abs(h) < 48) return dateRelative(h, 'hour');
  return dateRelative(Math.round(h / 24), 'day');
}

// ── Les dépendances de la base (SA session, RLS) ────────────────────────────
const dep = () => ({ base: `${SUPABASE_URL}/rest/v1`, entetes: (x) => sbAuth(x), ligne: (l) => withOwner(l), conflit: SB_CONFLICT });
const alea = () => { try { const b = new Uint8Array(6); crypto.getRandomValues(b); return Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 8); } catch (_) { return Math.random().toString(36).slice(2, 10); } };

// Le temps réel de l'app (`data-temps-reel` posé par la veille) : 'joint' ⇒ instantané.
function useTempsReel() {
  const lire = () => { try { return document.documentElement.getAttribute('data-temps-reel') || ''; } catch (_) { return ''; } };
  const [v, setV] = React.useState(lire);
  React.useEffect(() => { const m = setInterval(() => setV(lire()), 2000); return () => clearInterval(m); }, []);
  return v;
}
// Une ligne de la famille a changé (temps réel de l'app, ou l'extension de CE navigateur) ⇒ `f()` tout de suite.
function useSignal(prefixe, f) {
  const ref = React.useRef(f); ref.current = f;
  React.useEffect(() => {
    let t = null;
    const vite = () => { if (t) return; t = setTimeout(() => { t = null; ref.current(); }, 120); };
    const surLigne = (e) => { const id = String((e && e.detail && e.detail.id) || ''); if (id.startsWith(prefixe)) vite(); };
    const surExt = (e) => { const d = e && e.detail; if (d && d.type === 'maj' && d.quoi === 'distance') vite(); };
    window.addEventListener('vrm:ligne', surLigne); window.addEventListener('vrm:ext', surExt);
    return () => { window.removeEventListener('vrm:ligne', surLigne); window.removeEventListener('vrm:ext', surExt); if (t) clearTimeout(t); };
  }, [prefixe]);
}
function usePresences() {
  const [v, setV] = React.useState(undefined);
  const lire = React.useCallback(() => lirePresences(dep()).then((x) => setV(x)).catch(() => setV(null)), []);
  React.useEffect(() => { lire(); const m = setInterval(lire, temps().presence); return () => clearInterval(m); }, [lire]);
  useSignal('presence_', lire);
  return v;
}
// La file : relue au montage, à chaque signal, et — tant qu'un geste est en vol — toutes les 2 s (5 s si le temps réel
// répond). Les gestes déposés d'ici sont montrés TOUT DE SUITE (`ajouter`), puis remplacés par la ligne relue.
function useFile(rt) {
  const [v, setV] = React.useState(undefined);
  const locaux = React.useRef(new Map());
  const fusion = (lus) => {
    if (!Array.isArray(lus)) return lus;
    const ids = new Set(lus.map((x) => x.id));
    for (const k of [...locaux.current.keys()]) if (ids.has(k) || Date.now() - locaux.current.get(k).demandeLe > 60000) locaux.current.delete(k);
    return [...locaux.current.values(), ...lus];
  };
  const lire = React.useCallback(() => lireCommandesDistance(dep()).then((x) => setV((avant) => (x === null && Array.isArray(avant) ? avant : fusion(x)))).catch(() => {}), []);
  React.useEffect(() => { lire(); }, [lire]);
  const enVol = Array.isArray(v) && v.some((x) => x.etat === 'attente' || x.etat === 'pris');
  React.useEffect(() => {
    const T = temps();
    const m = setInterval(lire, enVol ? (rt === 'joint' ? T.volRt : T.vol) : T.calme);
    return () => clearInterval(m);
  }, [lire, enVol, rt]);
  useSignal('cmd_dist_', lire);
  const ajouter = (c) => { const vue = vueCommandeDistance({ id: c.id, ...c.data }); if (vue) { locaux.current.set(c.id, vue); setV((a) => [vue, ...(Array.isArray(a) ? a.filter((x) => x.id !== c.id) : [])]); } };
  const retirer = (id) => { locaux.current.delete(id); setV((a) => (Array.isArray(a) ? a.map((x) => (x.id === id ? { ...x, etat: 'annulee' } : x)) : a)); };
  return [v, lire, ajouter, retirer];
}
function useMaintenant(ms = 15000) {
  const [t, setT] = React.useState(() => Date.now());
  React.useEffect(() => { const m = setInterval(() => setT(Date.now()), ms); return () => clearInterval(m); }, [ms]);
  return t;
}
// ── Les phrases d'un geste ──────────────────────────────────────────────────
function phraseEtat(c, ordis, maintenant) {
  if (c.etat === 'attente') {
    const p = ordinateurPour(ordis.allumes, c.site, c.compte);
    const ret = ordis.allumes.flatMap((o) => o.retenues).find((r) => r.id === c.id);
    const finMs = c.fin || c.demandeLe + 24 * 3600000;
    const h = new Date(finMs).toDateString() === new Date(maintenant).toDateString() ? heureLoc(finMs) : tr('adist.demain', { heure: heureLoc(finMs) });
    if (ret && tr('adist.r.' + ret.code) !== 'adist.r.' + ret.code) return { texte: tr('adist.r.' + ret.code), ton: ['verification', 'autre-compte', 'deux-comptes', 'absent'].includes(ret.code) ? 'ambre' : 'neutre' };
    if (!ordis.allumes.length) return { texte: tr('adist.e.attendEteint', { heure: h }), ton: 'ambre' };
    if (p && p.ouvert) return { texte: tr('adist.e.envoye', { nom: nomOrdi(p.p) }), ton: 'neutre' };
    if (p) return { texte: tr('adist.e.attendOuvrir', { site: NOMS_SITES[c.site] || c.site }), ton: 'ambre' };
    return { texte: tr('adist.e.attendRien', { heure: h }), ton: 'neutre' };
  }
  if (c.etat === 'pris') { const o = ordis.allumes.find((x) => x.id === c.par) || ordis.eteints.find((x) => x.id === c.par); return { texte: o ? tr('adist.e.coursNom', { nom: nomOrdi(o) }) : tr('adist.e.cours'), ton: 'neutre' }; }
  if (c.etat === 'fait') {
    const v = { avant: eur(c.avant), apres: eur(c.apres) };
    const cle = c.geste === 'prix' ? (c.avant != null && c.apres != null ? 'adist.f.prix' : 'adist.f.prixSans')
      : c.geste === 'accepter' ? (c.apres != null ? 'adist.f.accepterPrix' : 'adist.f.accepter')
      : c.geste === 'bordereau' && !c.pdf ? 'adist.f.bordereauSansPdf'
      : c.geste === 'relire' && c.code === 'rien' ? 'adist.f.relireRien' : 'adist.f.' + c.geste;
    return { texte: tr(cle, v), ton: 'neutre' };
  }
  if (c.etat === 'incertain') return { texte: tr('adist.e.incertain'), ton: 'ambre' };
  if (c.etat === 'perimee') return { texte: tr('adist.e.perimee'), ton: 'neutre' };
  return { texte: c.raison ? tr('adist.e.refuse', { raison: c.raison }) : tr('adist.e.refuseSans'), ton: 'ambre' };
}

// Une lecture de NOTRE base, projetée, hors de la mémoire partagée : `null` pas su · tableau.
const lireLignes = (chemin) => fetch(`${SUPABASE_URL}/rest/v1/app_data?${chemin}`, { headers: sbAuth(), cache: 'no-store', signal: signalFrais() })
  .then((r) => (r.ok ? r.json() : null)).then((x) => (Array.isArray(x) ? x : null)).catch(() => null);
// Lire `chemin` au montage, à chaque ligne signalée qui commence par `prefixe`, et sur « Relire » (le compteur `tour`).
function useLecture(cle, lire, prefixe) {
  const [v, setV] = React.useState(undefined);
  const ref = React.useRef(lire); ref.current = lire;
  const relire = React.useCallback(() => { if (!cle) return; Promise.resolve(ref.current()).then((x) => setV(x)).catch(() => setV(null)); }, [cle]);
  React.useEffect(() => { setV(undefined); relire(); }, [relire]);
  useSignal(prefixe || '\u0000', relire);
  return [v, relire];
}
// 5.438 (`santenote`) : la note de santé de chaque compte, publiée par l'extension dans la ligne de sa jauge (la plus
// fraîche de ses navigateurs) — `undefined` on lit · `null` pas su · { uid: note }. Relue quand une jauge change.
function useNotes() {
  return useLecture('notes', () => lireTout(`id=like.actions_compte_*&select=${NOTE_SELECT}`, { strict: true }).then((r) => notesDesLignes(Array.isArray(r) ? r : null)), 'actions_compte_');
}
const maj = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
const trPhraseNote = (x) => { const ph = phraseNote(x); const r = ph.raison; const raison = r ? tr(r.cle, r.v.k ? Object.assign({}, r.v, { k: tr(r.v.k) }) : r.v) : ''; return tr(ph.cle, Object.assign({}, ph.v, { raison })); };
function GroupeNote({ note, maintenant }) {
  if (note === undefined) return <Groupe titre={tr('adist.note.titre')}><Attente forme="rangees" n={1}/></Groupe>;
  if (!note) return <Groupe titre={tr('adist.note.titre')} attrs={{ 'data-adist-note': 'passu' }}><Rangee titre="—" sousTitre={tr('adist.note.passu')} sousLignes={2}/></Groupe>;
  return (
    <Groupe titre={tr('adist.note.titre')} pied={note.at ? tr(note.vieille ? 'adist.note.vieille' : 'adist.note.lue', { age: ilYa(note.at, maintenant) }) : ''} attrs={{ 'data-adist-note': String(note.n), 'data-adist-note-pct': String(note.pct), 'data-adist-note-precieux': note.prec ? '1' : '0' }}>
      <Rangee titre={tr('adist.note.sur', { n: note.n })} sousTitre={trPhraseNote(note)} sousLignes={2} ton={note.reduite ? 'ambre' : 'neutre'} valeur={note.prec ? tr('adist.note.precieux') : ''} attrs={{ 'data-adist-note-phrase': note.ph }}/>
      {note.pts.length ? note.pts.map((p) => <Rangee key={p.k} titre={maj(tr('adist.note.k.' + p.k))} sousTitre={p.k === 'vues' ? tr('adist.note.pointVues') : tr('adist.note.point', { n24: p.n24, n72: p.n72 })} valeur={tr('adist.note.retire', { r: String(p.r).replace('.', ',') })} attrs={{ 'data-adist-note-point': p.k }}/>)
        : <Rangee titre={tr('adist.note.aucun')} lignes={2} attrs={{ 'data-adist-note-aucun': '' }}/>}
      {note.manque.filter((k) => k === 'masquees' || k === 'vues').map((k) => <Rangee key={'m' + k} titre={tr('adist.note.manque.' + k)} lignes={2} attrs={{ 'data-adist-note-manque': k }}/>)}
    </Groupe>
  );
}
function useBoite(compte) {
  const site = compte ? compte.site : '', id = compte ? compte.id : '';
  return useLecture(compte ? `boite:${site}:${id}` : '', async () => {
    if (site === 'vinted') { const r = await lireLignes(`id=eq.harvest_${encodeURIComponent(id)}_inbox&select=${selectBoite()}`); return r ? (r[0] ? conversationsDe(r[0]) : { capte: null, conversations: [] }) : null; }
    if (site === 'leboncoin') { const r = await lireLignes('id=like.lbc_fil_*&select=id,n:meta->>n,da:meta->>dernierAt,ap:meta->>apercu,dm:meta->>dernierDeMoi,compte:meta->>compte'); const l = filsLbcDe(r, id); return l ? { capte: null, conversations: l } : null; }
    const [r, m] = await Promise.all([lireLignes('id=like.vc_fil_*&select=id,n:meta->>n,da:meta->>dernierAt,ap:meta->>apercu'), lireLignes('id=eq.vc_messages&select=conversations:data->conversations,cap:data->>capturedAt')]);
    if (!r || !m) return null;
    const l = filsVcDe(r, m[0] && m[0].conversations, id);
    return l ? { capte: m[0] ? Date.parse(m[0].cap) || null : null, conversations: l } : null;
  }, site === 'vinted' ? `harvest_${id}_inbox` : site === 'leboncoin' ? 'lbc_fil_' : 'vc_');
}
function useFil(compte, conv) {
  const site = compte ? compte.site : '', id = compte ? compte.id : '';
  return useLecture(compte && conv ? `fil:${site}:${id}:${conv}` : '', async () => {
    if (site === 'vinted') { const r = await lireLignes(`${/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(conv)) ? `id=like.harvest_${encodeURIComponent(id)}_conv_*&data->payload->conversation->>uuid=eq.${String(conv).toLowerCase()}` : `id=eq.harvest_${encodeURIComponent(id)}_conv_${encodeURIComponent(conv)}`}&select=${SELECT_FIL}`); return r ? (r[0] ? filDe(r[0], id) : { vide: true, messages: [] }) : null; }
    const r = await lireLignes(`id=eq.${site === 'leboncoin' ? 'lbc_fil_' : 'vc_fil_'}${encodeURIComponent(conv)}&select=messages:data->messages,cap:data->>updatedAt`);
    if (!r) return null;
    const m = r[0] ? filAutreDe(r[0].messages) : null;
    return m && m.length ? { capte: Date.parse(r[0].cap) || null, tx: '', qui: '', peutRepondre: true, messages: m } : { vide: true, messages: [] };
  }, site === 'vinted' ? `harvest_${id}_conv_${conv}` : `${site === 'leboncoin' ? 'lbc_fil_' : 'vc_fil_'}${conv}`)[0];
}
// Les annonces d'un compte : Vinted par pages de 15 (projetées), Leboncoin et Vestiaire leur ligne (petite).
function useAnnonces(compte, pages) {
  const site = compte ? compte.site : '', id = compte ? compte.id : '';
  return useLecture(compte ? `annonces:${site}:${id}:${pages}` : '', async () => {
    if (site === 'vinted') {
      const fiches = load('vinted_annonce_numeros', {}) || {}, regle = regleGeneraleApp(), ref = await lireLignes(`id=eq.${PRIX_REF_LIGNE}&select=refs:data->refs`);
      const prixRefs = ref && ref[0] && ref[0].refs && typeof ref[0].refs === 'object' ? ref[0].refs : null;   // (23 déc.) prix de référence
      const morceaux = await Promise.all(Array.from({ length: pages }, (_, k) => lireLignes(`id=eq.harvest_${encodeURIComponent(id)}_listings&select=${selectAnnoncesVinted(k * MIROIR_N)}`)));
      if (morceaux.some((x) => x === null)) return null;
      if (!morceaux[0][0]) return { capte: null, items: [], suite: false };
      const lus = morceaux.map((r, k) => annoncesVintedDe(r[0], { uid: id, debut: k * MIROIR_N, fiches, regle, prixRefs }));
      return { capte: lus[0].capte, items: lus.flatMap((x) => x.items), suite: lus[lus.length - 1].suite };
    }
    if (site === 'leboncoin') {
      const [r, c] = await Promise.all([lireLignes('id=eq.lbc_listings&select=items:data->items,cap:data->>updatedAt'), lireLignes('id=eq.lbc_accounts&select=a:data->accounts')]);
      if (!r || !c) return null;
      const n = c[0] && c[0].a && typeof c[0].a === 'object' ? Object.keys(c[0].a).length : 1;
      const l = annoncesLbcDe(r[0] ? r[0].items : {}, { nComptes: Math.max(1, n) });
      return l ? { capte: r[0] ? Date.parse(r[0].cap) || null : null, ...l } : null;
    }
    const r = await lireLignes('id=eq.vc_listings&select=items:data->items,cap:data->>capturedAt');
    if (!r) return null;
    const l = annoncesVcDe(r[0] ? r[0].items : {}, { compte: id });
    return l ? { capte: r[0] ? Date.parse(r[0].cap) || null : null, ...l } : null;
  }, site === 'vinted' ? `harvest_${id}_listings` : site === 'leboncoin' ? 'lbc_listings' : 'vc_listings');
}
function useVentes(compte) {
  const id = compte && compte.site === 'vinted' ? compte.id : '';
  return useLecture(id ? `ventes:${id}` : '', async () => {
    const r = await lireLignes(`id=eq.harvest_${encodeURIComponent(id)}_orders_sold&select=${selectVentesVinted(0)}`);
    if (!r) return null;
    const v = r[0] ? ventesVintedDe(r[0], { aExpedier }) : { capte: null, ventes: [] };
    // Les bordereaux DÉJÀ rangés avec leur PDF (projection scalaire : `meta->>_pdf`, jamais le PDF).
    const env = v.ventes.filter((x) => x.groupe === 'envoyer');
    if (env.length) {
      const b = await lireLignes(`id=in.(${env.map((x) => `harvest_${id}_label_${x.tx}`).join(',')})&meta->>_pdf=eq.true&select=id`);
      const prets = new Set((b || []).map((x) => String(x.id).replace(/^.*_label_/, '')));
      for (const x of v.ventes) x.pdf = b ? prets.has(x.tx) : null;
    }
    return v;
  }, id ? `harvest_${id}_orders_sold` : '');
}

// Le PDF d'un bordereau, ouvert SUR CE TÉLÉPHONE : la fenêtre est ouverte au toucher (iPhone : sinon elle est bloquée),
// le fichier y arrive quand il est lu. Pas de PDF ⇒ rien d'inventé, c'est dit.
async function ouvrirBordereau(uid, tx, dire) {
  let w = null; try { w = window.open('', '_blank'); } catch (_) { w = null; }
  const r = await lirePdfLigne(`harvest_${uid}_label_${tx}`).catch(() => null);
  if (!r || !r.octets) { try { if (w) w.close(); } catch (_) {} dire(r && r.absent ? tr('adist.bord.absent') : tr('adist.base')); return false; }
  const url = URL.createObjectURL(new Blob([r.octets], { type: 'application/pdf' }));
  try { if (w) w.location.href = url; else window.location.href = url; } catch (_) {}
  setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 120000);
  return true;
}

// ── Le fil d'une conversation, la réponse, les offres (Vinted) ──────────────
function Fil({ compte, conv, envoyer, demanderAccepter, maintenant, gestes = [], ordis, calmer = () => {} }) {
  const f = useFil(compte, conv);
  const site = compte.site, uid = compte.id;
  const [texte, setTexte] = React.useState('');
  const [contre, setContre] = React.useState(null);   // { tx, prix }
  const vRep = useDist(site, uid, 'repondre'), vAcc = useDist('vinted', uid, 'accepter'), vRef = useDist('vinted', uid, 'refuser'), vCon = useDist('vinted', uid, 'contreOffre');
  if (f === undefined) return <Attente forme="rangees" n={3}/>;
  if (f === null) return <Groupe><Rangee titre="—" sousTitre={tr('adist.fil.passu')} attrs={{ 'data-adist-fil': 'passu' }}/></Groupe>;
  if (f.vide) return <Groupe><Rangee titre={tr('adist.fil.vide')} lignes={2} attrs={{ 'data-adist-fil': 'vide' }}/></Groupe>;
  const envoyerTexte = () => { const t = texte.trim(); if (!t) return; envoyer({ geste: 'repondre', site, compte: uid, args: { conv, texte: t } }).then((ok) => { if (ok) setTexte(''); }); };
  // Les gestes envoyés d'ici pour CETTE conversation (ou sa transaction) : leur état, sans quitter le fil.
  const ici = gestes.filter((c) => c.site === site && c.compte === String(uid) && (c.cle.includes(`:${conv}:`) || (f.tx && c.cle.includes(`:${f.tx}`))) && c.etat !== 'annulee').slice(0, 4);
  return (
    <>
      {ici.length ? (
        <Groupe titre={tr('adist.groupe.file')} attrs={{ 'data-adist-fil-gestes': '' }}>
          {ici.map((c) => { const ph = phraseEtat(c, ordis, maintenant); return <Rangee key={c.id} titre={tr('adist.g.' + c.geste)} sousTitre={ph.texte} sousLignes={2} ton={ph.ton} valeur={heureLoc(c.finiLe || c.prisLe || c.demandeLe)} attrs={{ 'data-adist-fil-geste': c.id, 'data-adist-etat': c.etat, 'data-adist-geste': c.geste }}/>; })}
        </Groupe>
      ) : null}
      <Groupe titre={f.qui || ''} pied={f.capte ? tr('adist.fil.lu', { age: ilYa(f.capte, maintenant) }) : ''} attrs={{ 'data-adist-fil': conv }}>
        <div className="n-adist-fil">
          {f.messages.map((m, i) => m.sorte === 'offre' ? (
            <div key={'o' + m.id + i} className="n-adist-bulle n-adist-offre" data-moi={m.moi ? '1' : '0'} data-adist-offre={m.id} data-adist-offre-attente={m.enAttente ? '1' : '0'}>
              <span>{tr(m.enAttente && !m.moi ? 'adist.fil.offreAttente' : 'adist.fil.offre', { prix: eur(m.prix) })}</span>
              {m.statut && !m.enAttente ? <span className="n-adist-statut">{m.statut}</span> : null}
              {m.enAttente && !m.moi && f.tx ? (
                <span className="n-adist-gestes">
                  <Bouton variante="teinte" taille="compact" {...pDist(vAcc)} onClick={() => demanderAccepter({ tx: f.tx, oid: m.id, prix: m.prix, conv })} attrs={{ 'data-adist-geste': 'accepter', ...aDist(vAcc, 'vinted', 'accepter') }}>{tr('adist.offre.accepter', { prix: eur(m.prix) })}</Bouton>
                  <Bouton variante="texte" taille="compact" {...pDist(vRef)} onClick={() => envoyer({ geste: 'refuser', site: 'vinted', compte: uid, args: { tx: f.tx, oid: m.id, conv } })} attrs={{ 'data-adist-geste': 'refuser', ...aDist(vRef, 'vinted', 'refuser') }}>{tr('adist.offre.refuser')}</Bouton>
                  <Bouton variante="texte" taille="compact" {...pDist(vCon)} onClick={() => { calmer(); setContre({ tx: f.tx, prix: m.prix != null ? String(Math.round(m.prix)) : '' }); }} attrs={{ 'data-adist-geste': 'contre', ...aDist(vCon, 'vinted', 'contreOffre') }}>{tr('adist.offre.contre')}</Bouton>
                </span>
              ) : null}
            </div>
          ) : (
            <div key={'m' + m.id + i} className="n-adist-bulle" data-moi={m.moi ? '1' : '0'}>{m.texte}</div>
          ))}
        </div>
      </Groupe>
      {f.peutRepondre ? (
        <div className="n-adist-reponse" data-adist-reponse="">
          <label className="n-champ"><span className="n-champ-libelle">{tr('adist.fil.repondre')}</span>
            <textarea className="n-adist-saisie" rows={3} value={texte} onChange={(e) => setTexte(e.target.value)} maxLength={site === 'vestiaire' ? 1000 : 2000} data-adist-saisie=""/></label>
          <div className="n-adist-envoyer"><Bouton variante="teinte" {...pDist(vRep, site, 'repondre', !texte.trim())} onClick={envoyerTexte} attrs={{ 'data-adist-envoyer': '', ...aDist(vRep, site, 'repondre') }}>{tr('adist.fil.envoyer')}</Bouton></div>
        </div>
      ) : <Groupe><Rangee titre={tr('adist.fil.pasRepondre')} lignes={2}/></Groupe>}
      <Feuille ouverte={!!contre} onFermer={() => setContre(null)} titre={tr('adist.offre.contre')}
        pied={<Bouton variante="plein" indisponible={!(Number(String(contre && contre.prix).replace(',', '.')) >= 1)} onClick={() => { const p = Number(String(contre.prix).replace(',', '.')); envoyer({ geste: 'contreOffre', site: 'vinted', compte: uid, args: { tx: contre.tx, prix: p, conv } }); setContre(null); }} attrs={{ 'data-adist-contre-envoyer': '' }}>{tr('adist.fil.envoyer')}</Bouton>}>
        <Champ libelle={tr('adist.offre.contrePrix')} valeur={contre ? contre.prix : ''} onChange={(x) => setContre((c) => ({ ...c, prix: x }))} inputMode="decimal" suffixe="€" attrs={{ 'data-adist-contre-prix': '' }}/>
      </Feuille>
    </>
  );
}

// ── Une annonce : ses gestes (prix, masquer / afficher, republier) ──────────
const GESTES_ANNONCE = { vinted: ['prix', 'masquer', 'republier'], leboncoin: ['prix'], vestiaire: ['prix'] };
function FeuilleAnnonce({ compte, a, envoyer, onFermer, gestes, ordis, maintenant, restreint = false }) {
  const [saisie, setSaisie] = React.useState('');
  const [prixOuvert, setPrixOuvert] = React.useState(false);
  React.useEffect(() => { setSaisie(a && a.prix != null ? String(Math.max(1, Math.floor(a.prix * 0.95))) : ''); setPrixOuvert(false); }, [a && a.id]);
  const vPx = useDist(compte.site, compte.id, 'prix'), vMq = useDist(compte.site, compte.id, 'masquer'), vRp = useDist(compte.site, compte.id, 'republier');
  if (!a) return <Feuille ouverte={false} onFermer={onFermer} titre=""/>;
  const site = compte.site, permis = GESTES_ANNONCE[site] || [];
  const v = prixVoulu(saisie, { prix: a.prix, plancher: a.plancher });
  const plancherTxt = a.plancher ? tr(a.plancher.de === 'mini' ? 'adist.prix.plancherMini' : 'adist.prix.plancherAchat', { prix: eur(a.plancher.c / 100) }) : tr('adist.prix.sansPlancher');
  const raison = v.ok ? '' : tr('adist.prix.r.' + v.raison, { prix: eur((v.plancherC || 0) / 100) });
  const envoyerPrix = () => { if (!v.ok) return; envoyer({ geste: 'prix', site, compte: compte.id, args: { id: a.id, prix: v.c / 100, prixAvant: a.prix }, avant: a.prix, num: a.num }); onFermer(); };
  const masquer = () => { envoyer({ geste: a.etat === 'masquee' ? 'afficher' : 'masquer', site, compte: compte.id, args: { id: a.id }, num: a.num }); onFermer(); };
  const republier = () => { envoyer({ geste: 'republier', site, compte: compte.id, args: { id: a.id }, confirme: true, num: a.num }); onFermer(); };
  const enCours = gestes.filter((c) => c.site === site && c.compte === compte.id && c.cle.endsWith(':' + a.id) && (c.etat === 'attente' || c.etat === 'pris'));
  return (
    <Feuille ouverte onFermer={onFermer} titre={(a.num && !restreint ? 'N°' + a.num + ' · ' : '') + a.titre} attrs={{ 'data-adist-feuille-annonce': a.id }}
      pied={prixOuvert ? <Bouton variante="plein" indisponible={!v.ok || !vPx.ok} raison={!vPx.ok ? <PasConnectee verdict={vPx}/> : raison} onClick={envoyerPrix} attrs={{ 'data-adist-prix-envoyer': '', ...aDist(vPx, site, 'prix') }}>{v.ok ? tr('adist.prix.envoyer', { avant: eur(a.prix), apres: eur(v.c / 100) }) : tr('adist.g.prix')}</Bouton> : null}>
      {enCours.length ? <Groupe>{enCours.map((c) => <Rangee key={c.id} titre={tr('adist.g.' + c.geste)} sousTitre={phraseEtat(c, ordis, maintenant).texte} sousLignes={2} attrs={{ 'data-adist-annonce-geste': c.etat }}/>)}</Groupe> : null}
      {prixOuvert ? (
        <>
          <Groupe pied={plancherTxt}><Rangee titre={tr('adist.prix.vu')} valeur={eur(a.prix)} valeurForte attrs={{ 'data-adist-prix-vu': String(a.prix) }}/></Groupe>
          <Champ libelle={tr('adist.prix.nouveau')} valeur={saisie} onChange={setSaisie} inputMode="decimal" suffixe="€" attrs={{ 'data-adist-prix-saisie': '' }}/>
        </>
      ) : (
        <Groupe>
          {permis.includes('prix') && a.prix != null ? <Rangee titre={tr('adist.g.prix')} sousTitre={plancherTxt} valeur={eur(a.prix)} fin={vPx.ok ? 'chevron' : undefined} indisponible={!vPx.ok} raison={vPx.ok ? '' : <PasConnectee verdict={vPx}/>} onClick={vPx.ok ? () => setPrixOuvert(true) : undefined} attrs={{ 'data-adist-annonce-prix': a.id, ...aDist(vPx, site, 'prix') }}/> : null}
          {permis.includes('masquer') ? <Rangee titre={tr(a.etat === 'masquee' ? 'adist.g.afficher' : 'adist.g.masquer')} sousTitre={tr(a.etat === 'masquee' ? 'adist.annonce.afficherSous' : 'adist.annonce.masquerSous')} indisponible={!vMq.ok} raison={vMq.ok ? '' : <PasConnectee verdict={vMq}/>} onClick={vMq.ok ? masquer : undefined} attrs={{ 'data-adist-annonce-masquer': a.etat === 'masquee' ? 'afficher' : 'masquer', ...aDist(vMq, site, 'masquer') }}/> : null}
          {permis.includes('republier') ? <div className="n-adist-destructif"><Bouton variante="destructif" large confirmation={tr('adist.annonce.republierConfirme')} onClick={republier} indisponible={!vRp.ok} raison={vRp.ok ? tr('adist.annonce.republierSous') : <PasConnectee verdict={vRp}/>} attrs={{ 'data-adist-annonce-republier': a.id, ...aDist(vRp, site, 'republier') }}>{tr('adist.g.republier')}</Bouton></div> : null}
        </Groupe>
      )}
    </Feuille>
  );
}
function FeuilleVente({ compte, v, envoyer, onFermer, dire, gestes, ordis, maintenant }) {
  const vBd = useDist('vinted', compte.id, 'bordereau');
  if (!v) return <Feuille ouverte={false} onFermer={onFermer} titre=""/>;
  const cmd = gestes.find((c) => c.geste === 'bordereau' && c.compte === compte.id && c.cle.endsWith(':' + v.tx));
  const pret = v.pdf === true || (cmd && cmd.etat === 'fait' && cmd.pdf);
  const enVol = cmd && (cmd.etat === 'attente' || cmd.etat === 'pris');
  return (
    <Feuille ouverte onFermer={onFermer} titre={v.titre} attrs={{ 'data-adist-feuille-vente': v.tx }}
      pied={pret ? <Bouton variante="plein" onClick={() => ouvrirBordereau(compte.id, v.tx, dire)} attrs={{ 'data-adist-bord-ouvrir': v.tx }}>{tr('adist.bord.ouvrir')}</Bouton>
        : <Bouton variante="plein" chargement={!!enVol} {...pDist(vBd)} onClick={() => { if (!enVol) envoyer({ geste: 'bordereau', site: 'vinted', compte: compte.id, args: { tx: v.tx } }); }} attrs={{ 'data-adist-bord-generer': v.tx, ...aDist(vBd, 'vinted', 'bordereau') }}>{tr('adist.bord.generer')}</Bouton>}>
      <Groupe>
        <Rangee titre={v.statut || '—'} valeur={eur(v.prix)} sousTitre={v.date ? dateLoc(v.date, { day: 'numeric', month: 'long' }) : ''}/>
        {cmd ? <Rangee titre={tr('adist.g.bordereau')} sousTitre={phraseEtat(cmd, ordis, maintenant).texte} sousLignes={2} attrs={{ 'data-adist-bord-etat': cmd.etat }}/> : null}
        {v.pdf === null ? <Rangee titre="—" sousTitre={tr('adist.bord.passu')}/> : null}
      </Groupe>
    </Feuille>
  );
}

const ETATS_ANNONCE = ['enligne', 'pause', 'masquee', 'reservee', 'expiree'];
// (1er déc., brancher-vrm) Les réglages du compte (l'ancien « Comptes liés » : nom, rôle, e-mail, Pro ou particulier, totaux,
// supprimer des données ; eBay : relire, relier, délier), chargés à la demande depuis Paramètres.
const CompteBloqueIci = lazySur(() => import('../CompteBloque.jsx'));   // (24 déc.) la carte « Vinted a bloqué » ici, plus sur la coque
const ReglagesVinted = lazySur(() => import('../ecrans/Reglages.jsx').then((m) => ({ default: m.VintedAccounts })));
const ReglagesAutres = lazySur(() => import('../ecrans/Reglages.jsx').then((m) => ({ default: m.ComptesAutresSites })));
function ReglagesCompte({ compte, comptesVinted, setComptesVinted, baseKO, autres, relireAutres, onRetour = null }) {
  if (!compte) return null;
  return (
    <Groupe titre={tr('br.comptes.reglages')} attrs={{ 'data-adist-reglages': `${compte.site}:${compte.id}` }}>
      <React.Suspense fallback={<Attente forme="rangees" n={2}/>}>
        {compte.site === 'vinted'
          ? <ReglagesVinted mode="fiche" uid={compte.id} accounts={Array.isArray(comptesVinted) ? comptesVinted : []} setAccounts={setComptesVinted || (() => {})} baseKO={!!baseKO} onRetour={onRetour}/>
          : <ReglagesAutres seul={{ site: compte.site, id: compte.id }} lu={autres || {}} relire={relireAutres || (() => {})}/>}
      </React.Suspense>
      {/* (23 déc.) Un compte LU pro : le relier à SON entreprise, à la main (la feuille « Compte pro détecté » ne revient plus). */}
      {compte.site === 'vinted' || compte.site === 'ebay' ? <LienEntreprise site={compte.site} refCompte={compte.id} type={compte.type || null} load={load} save={save}/> : null}
    </Groupe>
  );
}

function PageCompte({ compte, ordis, maintenant, envoyer, demanderAccepter, onRetour, gestes, calmer, dire, notes, reglages = null, onNav = null, totaux = null, restreint = false }) {
  const [conv, setConv] = React.useState(null);
  const [vue, setVue] = React.useState('messages');
  const [pages, setPages] = React.useState(1);
  const [annonce, setAnnonce] = React.useState(null);
  const [vente, setVente] = React.useState(null);
  const [groupeV, setGroupeV] = React.useState('envoyer');
  React.useEffect(() => { setVue('messages'); setPages(1); setConv(null); }, [compte && compte.site, compte && compte.id]);
  const site = compte ? compte.site : '';
  const surSite = compte && compte.site !== 'ebay' ? compte : null;   // eBay : sa fiche n'a que ses réglages (relire, relier, délier)
  const [boite] = useBoite(surSite && vue === 'messages' ? surSite : null);
  const [annonces] = useAnnonces(surSite && vue === 'annonces' ? surSite : null, pages);
  const [ventes] = useVentes(surSite && vue === 'ventes' ? surSite : null);
  const p = surSite ? ordinateurPour(ordis.allumes, compte.site, compte.id) : null;
  // (24 déc.) 9,99 € (`restreint`) : messages et annonces (republier, prix, masquer) ; jamais Ventes.
  const vues = site === 'vinted' && !restreint ? ['messages', 'annonces', 'ventes'] : ['messages', 'annonces'];
  const ebay = site === 'ebay';
  const lu = (x) => (x && x.capte ? tr('adist.miroir.lu', { age: ilYa(x.capte, maintenant) }) : '');
  const listeVentes = ventes && Array.isArray(ventes.ventes) ? ventes.ventes.filter((x) => x.groupe === groupeV) : [];
  const nV = (g) => (ventes && Array.isArray(ventes.ventes) ? ventes.ventes.filter((x) => x.groupe === g).length : undefined);
  return (
    <>
      <PagePoussee ouverte={!!compte && !conv} titre={compte ? (compte.site === 'vestiaire' ? NOMS_SITES.vestiaire : compte.nom || compte.id) : ''} libelleRetour={tr('vct.retour')} onRetour={onRetour} attrs={{ 'data-adist-page-compte': compte ? `${compte.site}:${compte.id}` : '' }}>
        {compte ? (
          <>
            {compte.site === 'vinted' && !restreint ? <GroupeNote note={notes === undefined ? undefined : notes ? notes[compte.id] || null : null} maintenant={maintenant}/> : null}
            {/* (11 déc., vestiaire-tout) Le compte Vestiaire en entier : pseudo, photo, infos, puis messages, offres, ventes, achats. */}
            {compte.site === 'vestiaire' ? <React.Suspense fallback={null}><CompteVestiaireLazy id={compte.id} onNav={onNav} totaux={totaux ? { actif: totaux.actif(compte.site, compte.id), basculer: () => totaux.basculer(compte.site, compte.id) } : null}/></React.Suspense> : null}
            {/* (11 déc.) Vestiaire : la carte du compte porte ses réglages et « Tout voir » (un seul chemin par information). */}
            {reglages && !restreint && compte.site !== 'vestiaire' ? reglages(compte) : null}
            {ebay || compte.site === 'vestiaire' ? null : <>
            <Groupe titre={tr('adist.groupe.actions')}>
              {/* (1er déc.) « pas ouvert sur un ordinateur allumé » ne se dit que si un ordinateur répond (sinon il contredirait « Branché »). */}
              {ordis.niveau === 'allume' ? <Rangee titre={NOMS_SITES[compte.site]} sousTitre={p && p.ouvert ? tr('adist.compte.ouvertSur', { nom: nomOrdi(p.p) }) : tr('adist.compte.pasOuvert')}/> : null}
              {['vinted', 'leboncoin'].includes(compte.site) ? <Rangee titre={tr('adist.relire')} sousTitre={compte.lu ? tr('adist.compte.lu', { age: ilYa(compte.lu, maintenant) }) : tr('adist.compte.jamaisLu')} fin="chevron"
                onClick={() => envoyer({ geste: 'relire', site: compte.site, compte: compte.id, args: {} })} attrs={{ 'data-adist-relire': `${compte.site}:${compte.id}` }}/> : null}
            </Groupe>
            <div className="n-adist-segment"><Segmente forme="pilules" libelle={compte.nom || compte.id} valeur={vue} onChange={setVue} options={vues.map((k) => ({ cle: k, libelle: tr('adist.vue.' + k), attrs: { 'data-adist-vue': k } }))}/></div>
            {vue === 'messages' ? (
              <Groupe pied={lu(boite)} attrs={{ 'data-adist-boite': compte.id }}>
                {boite === undefined ? <Attente forme="rangees" n={4}/> : boite === null ? <Rangee titre="—" sousTitre={tr('adist.messages.passu')}/>
                  : !boite.conversations.length ? <Rangee titre={tr('adist.messages.vide')} lignes={2}/>
                  : boite.conversations.map((c) => <Rangee key={c.id} titre={c.qui || NOMS_SITES[site]} lignes={2} sousTitre={c.texte} valeur={c.at ? ilYa(c.at, maintenant) : ''} valeurForte={c.nonLu}
                    ton={c.nonLu ? 'ambre' : 'neutre'} fin="chevron" onClick={() => setConv(c.id)} attrs={{ 'data-adist-conv': c.id, 'data-adist-non-lu': c.nonLu ? '1' : '0' }}/>)}
              </Groupe>
            ) : vue === 'annonces' ? (
              <Groupe pied={lu(annonces)} attrs={{ 'data-adist-annonces': compte.id }}>
                {annonces === undefined ? <Attente forme="rangees" n={5}/> : annonces === null ? <Rangee titre="—" sousTitre={tr('adist.miroir.passu')}/>
                  : annonces.inconnu ? <Rangee titre="—" sousTitre={tr('adist.miroir.lbcComptes')} sousLignes={2}/>
                  : !annonces.items.length ? <Rangee titre={tr('adist.miroir.vide')} lignes={2}/>
                  : annonces.items.map((a) => <Rangee key={a.id} vignette={a.photo ? <Vignette src={a.photo} alt="" taille={44}/> : null}
                    titre={[a.titre, a.taille].filter(Boolean).join(' · ')} sousTitre={[a.num && !restreint ? 'N°' + a.num : '', tr('adist.etat.' + (ETATS_ANNONCE.includes(a.etat) ? a.etat : 'enligne'))].filter(Boolean).join(' · ')}
                    valeur={eur(a.prix)} fin="chevron" onClick={() => { calmer(); setAnnonce(a); }}
                    actions={site === 'vinted' ? [{ cle: 'masquer', libelle: tr(a.etat === 'masquee' ? 'adist.g.afficher' : 'adist.g.masquer'), ton: 'neutre', onClick: () => envoyer({ geste: a.etat === 'masquee' ? 'afficher' : 'masquer', site, compte: compte.id, args: { id: a.id }, num: a.num }) }] : null}
                    attrs={{ 'data-adist-annonce': a.id, 'data-adist-annonce-etat': a.etat }}/>)}
                {annonces && annonces.suite ? <Rangee titre={tr('adist.miroir.plus')} fin="chevron" onClick={() => setPages((n) => n + 1)} attrs={{ 'data-adist-annonces-plus': '' }}/> : null}
              </Groupe>
            ) : (
              <>
                <div className="n-adist-segment"><Segmente forme="pilules" libelle={tr('adist.vue.ventes')} valeur={groupeV} onChange={setGroupeV}
                  options={['envoyer', 'route', 'terminees'].map((k) => ({ cle: k, libelle: tr('adist.ventes.' + k), n: nV(k) || undefined, attrs: { 'data-adist-ventes-seg': k } }))}/></div>
                <Groupe pied={lu(ventes)} attrs={{ 'data-adist-ventes': compte.id }}>
                  {ventes === undefined ? <Attente forme="rangees" n={4}/> : ventes === null ? <Rangee titre="—" sousTitre={tr('adist.miroir.passu')}/>
                    : !listeVentes.length ? <Rangee titre={tr('adist.file.vide')}/>
                    : listeVentes.map((v) => <Rangee key={v.tx} vignette={v.photo ? <Vignette src={v.photo} alt="" taille={44}/> : null} titre={v.titre || '—'}
                      sousTitre={[v.statut, v.groupe === 'envoyer' ? tr(v.pdf ? 'adist.bord.pret' : 'adist.bord.aGenerer') : ''].filter(Boolean).join(' · ')} ton={v.groupe === 'envoyer' ? 'ambre' : 'neutre'}
                      valeur={eur(v.prix)} fin={v.groupe === 'envoyer' ? 'chevron' : null} onClick={v.groupe === 'envoyer' ? () => { calmer(); setVente(v); } : null}
                      attrs={{ 'data-adist-vente': v.tx, 'data-adist-vente-groupe': v.groupe, 'data-adist-vente-pdf': v.pdf ? '1' : '0' }}/>)}
                </Groupe>
              </>
            )}
            </>}
          </>
        ) : null}
      </PagePoussee>
      <PagePoussee ouverte={!!compte && !!conv} titre={tr('adist.groupe.messages')} libelleRetour={compte ? compte.nom || compte.id : ''} onRetour={() => setConv(null)} attrs={{ 'data-adist-page-fil': conv || '' }}>
        {compte && conv ? <Fil compte={compte} conv={conv} envoyer={envoyer} demanderAccepter={demanderAccepter} maintenant={maintenant} gestes={gestes} ordis={ordis} calmer={calmer}/> : null}
      </PagePoussee>
      {compte ? <FeuilleAnnonce restreint={restreint} compte={compte} a={annonce} envoyer={envoyer} onFermer={() => setAnnonce(null)} gestes={gestes} ordis={ordis} maintenant={maintenant}/> : null}
      {compte && !restreint ? <FeuilleVente compte={compte} v={vente} envoyer={envoyer} onFermer={() => setVente(null)} dire={dire} gestes={gestes} ordis={ordis} maintenant={maintenant}/> : null}
    </>
  );
}

// `comptesVinted` : la table `vinted_accounts` du vendeur (undefined = on lit) ; `ecarte(uid)` : un compte retiré de ses totaux.
export default function EcranADistance({ comptesVinted, ecarte = () => false, onNav = null, setComptesVinted = null, baseKO = false, vue = '', portee = '' }) {
  const ordinateurLarge = useOrdinateur(), connectesV4 = useComptesConnectes();
  // (24 déc., Julien : « Ah oui, bien sûr, ouais, on fait ça, hein. ») À 9,99 € Vinted (portée `extension`, api/_lib/plan-regle.js
  // `ECRANS_APP_EXTENSION`), « À distance » s'ouvre RÉDUIT : ce qu'il faut pour AGIR (l'extension de l'ordinateur, Tout mettre en
  // pause, la file des gestes, ses comptes Vinted ⇒ leurs messages et offres, leurs annonces à republier) ; rien de Ventes, Stock,
  // Argent, Kops, réglages des comptes, ni N° VRM ; aucun lien vers un écran fermé. Les gestes : la file `cmd_dist_*`
  // (serveur : famille 'commande'), sous la même porte (`peutAgir`, confirmations, plafonds et captcha de l'extension).
  const restreint = portee === 'extension' && vue !== 'comptes';
  const [abo, setAbo] = React.useState(() => abonnementPublie());
  React.useEffect(() => suivreAbonnement(setAbo), []);
  const distOffre = distanceDansOffreApp(abo);   // 'oui' · 'non' · 'pas-su' (« pas su » ne bride jamais)
  // (9 déc., maquette v4 30 « Mes comptes ») Ouvert depuis Paramètres : les comptes seuls, en deux listes groupées (Vinted · dans
  // les totaux ; Autres sites), un rond de taille fixe + le pseudo, l'interrupteur « dans les totaux ». L'onglet « À distance »
  // (`vue` vide) garde tout le reste : ordinateurs, file, suivi des outils — rien ne disparaît.
  const comptesV4 = vue === 'comptes';
  // (29 déc., revue-parametres #0) Les deux choix « dans les totaux » se RELISENT (nuage prêt, relecture, toute écriture) : la
  // règle de Paramètres (`useComptesExclus`, `useCleSynchro`). Le geste recalcule depuis la clé lue AU TOUCHER, jamais depuis
  // une copie du montage (elle effaçait les choix faits ailleurs, sur tous ses appareils).
  const [masquesListe, modifierMasques] = useCleSynchro('vinted_accounts_hidden', lireMasquesVinted);
  const masquesTot = React.useMemo(() => new Set(masquesListe), [masquesListe]);
  const [exclusTot, setExclusTot] = useComptesExclus();
  const dansTotaux = (site, id) => (site === 'vinted' ? !masquesTot.has(String(id)) : !estExclu(exclusTot, site, id));
  const basculerTotaux = (site, id) => {
    if (site === 'vinted') { modifierMasques((avant) => { const n = new Set(avant); const k = String(id); if (n.has(k)) n.delete(k); else n.add(k); return [...n]; }); return; }
    const avant = (() => { const v = load(CLE_COMPTES_EXCLUS, {}); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; })();
    const n = basculerExclu(avant, site, id); save(CLE_COMPTES_EXCLUS, n); setExclusTot(n);
  };
  if (!iconePosee()) poserIcone(Icon);
  const maintenant = useMaintenant();
  const rt = useTempsReel();
  const presences = usePresences();
  const [file, relireFile, ajouter, retirer] = useFile(rt);
  // (1er déc., brancher-vrm) « Mes comptes » et « Comptes liés » ne font plus qu'UN écran : l'état de chaque compte est celui
  // de « Brancher VRM » (src/brancher/etatBrancher.js : lu il y a moins de 24 h, ouvert, vérification, délié) ;
  // ses réglages sont dans sa fiche. Les lectures de comptes des autres sites viennent du même crochet (une seule fois).
  const br = useBrancher({ comptesVinted, ecarte });
  const autres = br.autresSites;
  const relireAutres = br.relireAutres;
  const etatDe = (site, id) => { const x = br.etat.comptes.find((k) => k.site === site && k.id === String(id)); return x ? x.etat : (br.etat.etapes[2].etat === 'passu' ? 'passu' : br.etat.etapes[2].etat === 'lecture' ? 'lecture' : null); };
  const [notes] = useNotes();   // 5.438 : la note de santé de chaque compte Vinted
  const [lus, setLus] = React.useState(undefined);
  const [seg, setSeg] = React.useState('attente');
  const [ouvert, setOuvert] = React.useState(null);
  const [aAccepter, setAAccepter] = React.useState(null);
  const [toast, setToast] = React.useState(null);
  const [aAnnuler, setAAnnuler] = React.useState(null);
  // La fraîcheur des comptes : `undefined` on lit · `null` pas su (relue 5 s plus tard, jamais « jamais relu ») · { uid: ms }.
  const lireLus = React.useCallback((force) => lireCapturesDetail(force ? { force: true } : undefined).then((d) => setLus(d ? d.by : null)).catch(() => setLus(null)), []);
  React.useEffect(() => { lireLus(false); }, [lireLus]);
  React.useEffect(() => { if (lus !== null) return undefined; const t = setTimeout(() => lireLus(true), 5000); return () => clearTimeout(t); }, [lus, lireLus]);
  const lusAt = React.useRef(0);
  useSignal('harvest_', () => { if (Date.now() - lusAt.current < 30000) return; lusAt.current = Date.now(); lireLus(true); });   // une capture neuve : relue, 30 s au plus souvent
  const ordis = etatOrdinateurs(presences, maintenant);
  const g = groupesFile(Array.isArray(file) ? file : [], maintenant);
  // Le premier groupe qui a quelque chose, tant qu'il n'a rien choisi.
  const segVu = React.useRef(false);
  React.useEffect(() => { if (segVu.current || !Array.isArray(file)) return; segVu.current = true; const k = ['cours', 'attente', 'refuse', 'fait'].find((x) => g[x].length); if (k) setSeg(k); }, [file]);
  // Le geste qu'il vient d'envoyer est SUIVI : la file montre le groupe où il est (En attente → En cours → Fait / Refusé).
  const [suivi, setSuivi] = React.useState('');
  React.useEffect(() => {
    if (!suivi || !Array.isArray(file)) return;
    const c = file.find((x) => x.id === suivi); if (!c) return;
    const k = c.etat === 'attente' ? 'attente' : c.etat === 'pris' ? 'cours' : c.etat === 'fait' ? 'fait' : c.etat === 'annulee' ? '' : 'refuse';
    if (k) setSeg(k);
    if (k === 'fait' || k === 'refuse' || !k) setSuivi('');
  }, [file, suivi]);

  // Les comptes, toutes plateformes (un compte retiré n'est pas montré).
  const colis = load('vrm_colis_aposter', null);
  const parCompte = colis && colis.parCompte && typeof colis.parCompte === 'object' ? colis.parCompte : null;
  // (12 déc., une-verite — mesuré au banc) Sur « Mes comptes », un compte retiré de SES chiffres par son interrupteur reste dans la
  // liste, interrupteur éteint (il disparaissait : impossible de le remettre d'ici). Ailleurs, un compte écarté n'est pas montré.
  const garderVinted = (u) => !ecarte(u) || (comptesV4 && masquesTot.has(u));
  const comptes = [
    ...(Array.isArray(comptesVinted) ? comptesVinted : []).filter((a) => a && a.vinted_user_id != null && garderVinted(String(a.vinted_user_id)))
      .map((a) => ({ site: 'vinted', id: String(a.vinted_user_id), nom: String(a.login || ''), lu: Math.max(lus ? Number(lus[String(a.vinted_user_id)]) || 0 : 0, Number((br.etat.comptes.find((k) => k.site === 'vinted' && k.id === String(a.vinted_user_id)) || {}).lu) || 0) || null, luSu: !!lus || br.etat.comptes.some((k) => k.site === 'vinted' && k.id === String(a.vinted_user_id) && k.lu),
        // (21 déc., aposter-pas-su) un compte dont les ventes n'ont pas été lues : « — », jamais 0.
        aEnvoyer: parCompte && !manqueVinted(colis).some((m) => m.uid === String(a.vinted_user_id)) ? Number(parCompte[String(a.vinted_user_id)] || 0) : null })),
    ...(Array.isArray(autres && autres.leboncoin) ? autres.leboncoin : []).map((c) => ({ site: 'leboncoin', id: String(c.id), nom: nomCompteLie(c), lu: Number(c.lu) || Date.parse(c.lu) || null, luSu: true, aEnvoyer: null })),
    ...(Array.isArray(autres && autres.vestiaire) ? autres.vestiaire : []).filter((c) => !c.nonIdentifie).map((c) => ({ site: 'vestiaire', id: String(c.id), nom: nomCompteLie(c), lu: Number(c.lu) || Date.parse(c.lu) || null, luSu: true, aEnvoyer: null })),
    ...(Array.isArray(autres && autres.ebay) ? autres.ebay : []).map((c) => ({ site: 'ebay', id: String(c.ref), nom: nomCompteLie(c), lu: Number(c.lu) || Date.parse(c.lu) || null, luSu: true, aEnvoyer: null })),
  ];

  // ── (2 déc., lot ajout-compte) LES COMPTES AJOUTÉS À LA MAIN, fondus dans la liste (src/comptesAjoutes.js) ──
  // Les comptes VUS par l'extension, par site : `undefined` on lit · `null` pas su · [{ id, nom, etat }]. Pour Vinted, en
  // plus de la table : le compte de l'onglet de CETTE extension, seulement si elle est connectée à CE compte VRM.
  const [ajoutes, gestesAjout] = useComptesAjoutes(() => ({ url: SUPABASE_URL, entetes: () => sbAuth(), avecOwner: (r) => withOwner(r), owner: (AUTH.user && AUTH.user.id) || '', cloisonne: CLOISONNE }));
  const etatExt = br.faits && br.faits.ext ? br.faits.ext.etat : null;
  const extMoi = !!(etatExt && etatExt.vrm && etatExt.vrm.connecte === true && AUTH.user && String(etatExt.vrm.user_id || '') === String(AUTH.user.id));
  const masques = new Set((Array.isArray(comptesVinted) ? comptesVinted : []).filter((a) => a && a.vinted_user_id != null && !garderVinted(String(a.vinted_user_id))).map((a) => 'vinted:' + String(a.vinted_user_id)));
  const vusDe = (site) => comptes.filter((c) => c.site === site).map((c) => ({ id: c.id, nom: c.nom, etat: etatDe(c.site, c.id) }));
  const vusVinted = (() => {
    if (comptesVinted === undefined) return undefined;
    if (!Array.isArray(comptesVinted)) return null;
    const l = vusDe('vinted');
    const onglets = extMoi ? [...new Set([etatExt.vinted && etatExt.vinted.uid, ...((etatExt.ici && Array.isArray(etatExt.ici.comptesOnglets)) ? etatExt.ici.comptesOnglets : [])].filter((u) => u != null && /^\d{1,20}$/.test(String(u))).map(String))] : [];
    for (const u of onglets) if (!l.some((c) => c.id === u)) l.push({ id: u, nom: etatExt.vinted && String(etatExt.vinted.uid) === u ? String(etatExt.vinted.login || '') : '', etat: 'branche' });
    return l;
  })();
  const listeDe = (cle) => (autres === undefined || autres == null ? undefined : (autres[cle] === undefined ? undefined : Array.isArray(autres[cle]) ? vusDe(cle) : null));
  // (7 déc., ext. 5.577 `kopscapte`) Les comptes lus sur l'outil de ses comptes d'achat (« via Kops ») : des comptes
  // d'ACHAT ; même identifiant qu'un compte connecté ⇒ la même rangée (jamais deux). `undefined` on lit · `null` pas su.
  const [comptesTiers, setComptesTiers] = React.useState(undefined);
  const [resumeKops, setResumeKops] = React.useState(undefined);
  const [lecteurKops, setLecteurKops] = React.useState(undefined);   // (7 déc.) la grande ou la petite, et le secours
  const [lignesTiersLues, setLignesTiersLues] = React.useState(undefined);   // (11 déc.) achats et date de lecture d'un compte « Kops seul »
  React.useEffect(() => {
    if (restreint) return undefined;   // (24 déc.) 9,99 € : rien de Kops (des achats) n'est lu
    let vivant = true;
    lireLecteurKops().then((x) => { if (vivant) setLecteurKops(x); }, () => { if (vivant) setLecteurKops(null); });
    lireComptesTiers().then((c) => { if (vivant) setComptesTiers(Array.isArray(c) ? c : null); }, () => { if (vivant) setComptesTiers(null); });
    lireLignesTiers().then((l) => { if (vivant) { setLignesTiersLues(l == null ? null : l); setResumeKops(resumeTiers(l)); setResumesOutils(l == null ? null : { t3: resumeTiers(l, 'kops'), t4: resumeTiers(l, 'souk') }); } }, () => { if (vivant) { setResumeKops(null); setResumesOutils(null); } });
    return () => { vivant = false; };
  }, []);
  // (7 déc., ext. 5.578 `outilsuivi`) Le SUIVI de connexion de chaque outil : la ligne de l'extension, relue toutes les 4 s
  // tant que l'écran est ouvert (une petite ligne projetée) ; les e-mails reliés, relus avec les achats (60 s).
  const [resumesOutils, setResumesOutils] = React.useState(undefined);
  const [suiviOutils, setSuiviOutils] = React.useState(undefined);
  const [liensOutils, setLiensOutils] = React.useState(undefined);
  React.useEffect(() => {
    if (restreint) return undefined;   // (24 déc.) 9,99 € : ni suivi des outils ni achats reliés
    let vivant = true, t = 0;
    const tour = () => {
      lireSuiviTiers().then((s) => { if (vivant) setSuiviOutils(s); }, () => { if (vivant) setSuiviOutils(null); });
      lireLignesTiers({ frais: true }).then((l) => { if (vivant && l != null) setLignesTiersLues(l); if (vivant && l != null) setResumesOutils({ t3: resumeTiers(l, 'kops'), t4: resumeTiers(l, 'souk') }); }, () => {});
      t = setTimeout(tour, document.hidden ? 15000 : 4000);
    };
    tour();
    lireAchatsTiersRelies().then((r) => { if (vivant) setLiensOutils(r ? r.liens : null); }, () => { if (vivant) setLiensOutils(null); });
    return () => { vivant = false; clearTimeout(t); };
  }, []);
  const toutes = listeComptes({ vus: { vinted: vusVinted, leboncoin: listeDe('leboncoin'), vestiaire: listeDe('vestiaire'), ebay: listeDe('ebay') }, ajoutes: [...(Array.isArray(ajoutes) ? ajoutes : []), ...(Array.isArray(comptesTiers) ? comptesTiers : [])], masques });
  const nComptes = compteursComptes(toutes);
  // (14 déc., lot comptes-par-mails) LES COMPTES VUS SEULEMENT DANS SES MAILS (l'adresse fait l'identité ; le pseudo n'est qu'un
  // nom : un nom égal à un compte de cette liste est DIT « à vérifier », jamais relié). Lu sur « Mes comptes » seulement.
  const mails = useComptesMails({ connus: toutes.filter((r) => r.site === 'vinted' && r.nom).map((r) => ({ id: r.id, nom: r.nom })), actif: comptesV4 });
  const [compteMail, setCompteMail] = React.useState(null);
  React.useEffect(() => { if (!Array.isArray(mails.liste)) return; const a = servirDemandeCompteMail(); const c = a ? mails.liste.find((x) => x.adresse === a) : null; if (c) setCompteMail(c); }, [Array.isArray(mails.liste)]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (13 déc., constat 30) LE NOMBRE de la liste « Mes comptes » (vue `comptes`), quelle que soit la vue : la liste garde un
  // compte Vinted retiré des chiffres (interrupteur éteint) ; « À distance » le cache — il est quand même UNE rangée de la liste.
  const nListe = toutes.length + (comptesV4 || !Array.isArray(comptesVinted) ? 0 : comptesVinted.filter((a) => {
    const u = a && a.vinted_user_id != null ? String(a.vinted_user_id) : null;
    return u && !garderVinted(u) && masquesTot.has(u) && !toutes.some((r) => r.site === 'vinted' && r.id === u);
  }).length);
  // Publié seulement quand TOUTES les sources sont lues (pas su ⇒ rien de publié, jamais un total partiel).
  const toutLu = Array.isArray(comptesVinted) && autres !== undefined && autres != null && ['leboncoin', 'vestiaire', 'ebay'].every((k) => Array.isArray(autres[k])) && Array.isArray(ajoutes) && Array.isArray(comptesTiers);
  // (17 déc., sites-suite #2180) + le nombre de SITES qui portent ces comptes (la barre latérale : « 5 comptes · 3 sites »).
  const nSitesListe = new Set(toutes.map((r) => r.site).filter((x) => ['vinted', 'leboncoin', 'ebay', 'vestiaire'].includes(x))).size;
  React.useEffect(() => { if (toutLu && AUTH.user) publierNombreComptes(AUTH.user.id, nListe, undefined, nSitesListe); }, [toutLu, nListe, nSitesListe]);
  // (13 déc., constat 35) Un compte demandé par un autre écran (le chevron d'un compte du Mode ordinateur allumé) : sa page
  // s'ouvre dès que la liste Vinted est lue ; absent de la liste ⇒ rien, l'écran reste sur sa liste.
  React.useEffect(() => { const c = servirDemandeCompte(comptes, Array.isArray(comptesVinted)); if (c) setOuvert(c); }, [comptesVinted]);
  // (11 déc., ext. 5.619 `kopsbilan` — Julien : un compte connu SEULEMENT par Kops doit le dire) La source se décide sur
  // les deux listes LUES (`vinted_accounts` et les lignes de l'outil), jamais devinée ; pas su ⇒ aucune étiquette.
  const sourcesKs = sourcesComptes(Array.isArray(comptesVinted) ? comptesVinted : null, Array.isArray(comptesTiers) ? comptesTiers : null);
  const kopsSeulDe = (r) => (r && r.site === 'vinted' && r.via && r.statut === 'attente' ? kopsSeul(sourcesKs, { id: r.id, nom: r.nom }) : null);
  // (11 déc., Julien : « Kops peut aussi avoir des ventes ») L'étiquette dit ce qui a été CAPTÉ pour ce compte (les achats
  // rangés : lignes lues de l'outil + achats importés de son fichier) ; rien de capté, ou pas lu ⇒ aucune étiquette.
  const lignesOutil = () => { const l = Array.isArray(lignesTiersLues) ? lignesTiersLues : null; const p = lignesOutilPosees(); const imp = Array.isArray(p) ? p.filter((x) => x && x.id === '_achats_tiers_t3') : [];
    return l ? [...l, ...imp] : (Array.isArray(p) ? p : null); };
  const infosKs = (r, ks) => infosOutil(lignesOutil(), { id: r.id, nom: r.nom, via: ks });
  const etiqKopsSeul = (r, ks) => (etiquetteOutil(infosKs(r, ks)) ? <span className="n-br-etiq" data-br-etiq="neutre" data-aj-etiq="kops-seul" data-kops-seul-etiq="achats" data-kops-seul={ks}>{tr(ks === 'souk' ? 'kseul.etiqSouk' : 'kseul.etiq')}</span> : null);
  const nomOutil = (ks) => (ks === 'souk' ? 'Souk' : 'Kops');
  const outilsDe = (l) => [...new Set(l.map((r) => kopsSeulDe(r)).filter(Boolean))];
  // Le « Pourquoi ? » suit les données : une phrase par (outil, ce qui est capté) présents à l'écran.
  const raisonsKs = (l) => [...new Set(l.map((r) => { const ks = kopsSeulDe(r); return ks ? ks + '|' + (etiquetteOutil(infosKs(r, ks)) || '') : ''; }).filter(Boolean))]
    .map((k) => { const [ks, quoi] = k.split('|'); return <p key={k} data-kops-seul-pourquoi="" data-kops-seul-quoi={quoi || 'rien'}>{tr(quoi ? 'kseul.pourquoi' : 'kseul.pourquoiRien', { outil: nomOutil(ks) })}</p>; });
  const pourquoiKopsSeul = (l) => { const p = raisonsKs(l); return p.length ? <Pourquoi attrs={{ 'data-kops-seul-pourquoi': '' }}>{p}</Pourquoi> : null; };
  // La rangée dit ce qui est UTILE (revue du 11 déc.) : le nombre d'achats rangés pour CE compte et quand l'outil l'a lu ;
  // pas lu ⇒ rien (jamais un 0 inventé).
  const sousKopsSeul = (r, ks) => {
    const x = infosKs(r, ks);
    return x ? [x.n > 0 ? tr('kseul.achats', { n: x.n }) : '', x.lu ? tr('adist.miroir.lu', { age: ilYa(x.lu, maintenant) }) : ''].filter(Boolean).join(' · ') : '';
  };
  const roles = load(CLE_ROLES_COMPTES, null);
  const horsOffreDe = (r) => horsOffreCompte(r, { venteHorsPlan, venteAutreHorsPlan, regle: reglePlanCourante(), role: (uid) => roleCompte(roles, uid) });
  const [segComptes, setSegComptes] = React.useState('tous');
  const [ajoutOuvert, setAjoutOuvert] = React.useState(false);
  const [siteBrancher, setSiteBrancher] = React.useState(null);   // (20 déc.) la feuille « Brancher Leboncoin »
  const [aConnecter, setAConnecter] = React.useState(null);
  // La réussite : un compte vu « Pas encore connecté » (ici, ou à une visite d'avant : mémoire de CET appareil, une
  // commodité, `vrm_aj_en_attente`) qui passe « Connecté » ⇒ la coche se dessine, la rangée glisse vers « Connectés ».
  const [fetes, setFetes] = React.useState(() => new Set());
  const signature = toutes.map((r) => r.cle + '=' + r.statut).join('|');
  React.useEffect(() => {
    if (comptesVinted === undefined) return undefined;
    let mem = []; try { mem = JSON.parse(localStorage.getItem('vrm_aj_en_attente') || '[]'); } catch (_) { mem = []; }
    if (!Array.isArray(mem)) mem = [];
    const nouvelles = toutes.filter((r) => r.statut === 'connecte' && r.ajoute && mem.includes(r.cle)).map((r) => r.cle);
    const garde = [...new Set([...mem.filter((k) => toutes.some((r) => r.cle === k && r.statut !== 'connecte')), ...toutes.filter((r) => r.statut === 'attente').map((r) => r.cle)])].slice(0, 200);
    try { localStorage.setItem('vrm_aj_en_attente', JSON.stringify(garde)); } catch (_) {}
    if (!nouvelles.length) return undefined;
    setFetes((f) => new Set([...f, ...nouvelles]));
    const t = setTimeout(() => setFetes((f) => { const n = new Set(f); for (const k of nouvelles) n.delete(k); return n; }), 1600);
    return () => clearTimeout(t);
  }, [signature]);   // eslint-disable-line react-hooks/exhaustive-deps
  // (14 déc., lot comptes-par-mails) Un compte ajouté DEPUIS ses mails (« à confirmer », par son pseudo) que les e-mails de SON adresse
  // reconnaissent désormais comme l'un de ses comptes (un seul identifiant, reconnu par l'adresse ou le salut exact de la règle du
  // serveur) : l'identifiant est posé, la rangée passe « Connecté » et la coche se dessine. L'adresse a relié — jamais le pseudo.
  const confirmesMail = React.useRef(new Set());
  React.useEffect(() => {
    if (!Array.isArray(ajoutes) || !Array.isArray(mails.lignes)) return;
    for (const x of connectesDepuis({ lignes: mails.lignes, decisions: mails.decisions })) {
      if (confirmesMail.current.has(x.cle) || !ajoutes.some((e) => e.id == null && `${e.site}:p:${String(e.pseudo).toLowerCase()}` === x.cle)) continue;
      confirmesMail.current.add(x.cle);
      gestesAjout.confirmer(x.cle, 'vinted', x.uid).then((r) => {
        if (r !== 'ok') return;
        const k = 'vinted:id:' + x.uid;
        setFetes((f) => new Set([...f, k]));
        setTimeout(() => setFetes((f) => { const n = new Set(f); n.delete(k); return n; }), 1600);
      });
    }
  }, [ajoutes, mails.lignes, mails.decisions]);   // eslint-disable-line react-hooks/exhaustive-deps
  // SES choix sur un compte vu dans ses mails. Le site s'ouvre DANS son toucher (avant toute attente : jamais bloqué).
  const choixMail = async (c, quoi, extra) => {
    const dire = (k, v) => setToastAjout({ id: Date.now(), message: tr(k, v) });
    if (quoi === 'plustard' || quoi === 'pasmoi') { mails.gestes.decider(c.adresse, quoi); setCompteMail(null); dire(quoi === 'pasmoi' ? 'cpm.toast.pasmoi' : 'cpm.toast.range'); return; }
    if (quoi === 'relier') { const v = (Array.isArray(comptesVinted) ? comptesVinted : []).find((a) => String(a.vinted_user_id) === String(extra)); const ok = mails.gestes.relier(c.adresse, extra); setCompteMail(null); dire(ok ? 'cpm.toast.relie' : 'aj.deja', { compte: (v && v.login) || extra }); return; }
    if ((quoi === 'kops' || quoi === 'souk') && extra) { try { window.open(extra, '_blank', 'noopener'); } catch (_) {} }
    const cle = 'vinted:p:' + String(c.nom).toLowerCase();
    const r = await gestesAjout.ajouter({ ok: true, site: 'vinted', id: null, pseudo: c.nom, lien: null, aConfirmer: true });
    if (r === 'base') { dire('aj.base'); return; }
    mails.gestes.decider(c.adresse, 'ajoute', { cle });
    setCompteMail(null);
    setSegComptes('tous');
    dire('cpm.toast.ajoute');
    // « Connecter avec l'extension » : le parcours existant (l'animation en trois temps, « Ouvrir Vinted ») sur la rangée ajoutée.
    if (quoi === 'extension') setTimeout(() => setAConnecter({ cle, site: 'vinted', id: null, nom: c.nom, statut: 'attente', etat: null, ajoute: true, aConfirmer: true, lien: null, at: Date.now() }), 320);
  };
  const ORDRE_STATUT = { connecte: 0, attente: 1, averifier: 2 };
  const visibles = toutes
    .filter((r) => segComptes === 'tous' || r.statut === segComptes || (segComptes === 'attente' && fetes.has(r.cle)))
    .map((r, i) => ({ r, i })).sort((a, b) => (ORDRE_STATUT[a.r.statut] - ORDRE_STATUT[b.r.statut]) || (a.i - b.i)).map((x) => x.r);
  useGlisse('[data-adist-groupe="comptes"]', visibles.map((r) => r.cle).join('|'));
  const [toastAjout, setToastAjout] = React.useState(null);
  const ajouterCompteIci = async (saisie) => {
    const r = await gestesAjout.ajouter(saisie);
    setToastAjout({ id: Date.now(), message: tr(r === 'ok' ? 'aj.ajoute' : r === 'rien' ? 'aj.deja' : 'aj.base') });
    if (r === 'ok') setSegComptes('tous');
    return r;
  };
  const retirerCompteIci = async (c) => {
    setAConnecter(null);
    const ent = (Array.isArray(ajoutes) ? ajoutes : []).find((e) => (e.id != null ? `${e.site}:id:${e.id}` : `${e.site}:p:${String(e.pseudo).toLowerCase()}`) === c.cle);
    const r = await gestesAjout.retirer(c.cle);
    setToastAjout({ id: Date.now(), message: tr(r === 'base' ? 'aj.base' : 'aj.retire'),
      annuler: r === 'ok' && ent ? () => gestesAjout.ajouter({ ok: true, site: ent.site, id: ent.id, pseudo: ent.pseudo, lien: ent.lien }) : null });
  };
  const confirmerCompteIci = async (c, p) => {
    setAConnecter(null);
    const r = await gestesAjout.confirmer(c.cle, p.site, p.id);
    setToastAjout({ id: Date.now(), message: tr(r === 'ok' ? 'aj.co.relie' : r === 'rien' ? 'aj.deja' : 'aj.base') });
  };

  // UN geste ⇒ une commande, déposée et montrée tout de suite. true = partie vers la base.
  const envoyer = async ({ geste, site, compte, args, confirme = false, avant = null, num = '' }) => {
    if (distOffre.etat === 'non') { setToast({ id: Date.now(), message: tr('adist.offre') }); return false; }   // (23 déc.) rien ne part hors de l'offre
    const owner = AUTH.user && AUTH.user.id;
    const c = nouvelleCommandeDistance({ geste, site, compte, args, owner, confirme, avant, num, alea: alea() });
    if (!c) { setToast({ id: Date.now(), message: tr('adist.base') }); return false; }
    ajouter(c);
    const r = await deposerCommandeDistance(dep(), c).catch(() => null);
    if (!r) { retirer(c.id); setToast({ id: Date.now(), message: tr('adist.base') }); return false; }
    if (r.refus) { retirer(c.id); setToast({ id: Date.now(), message: tr('adist.offre') }); return false; }   // (23 déc.) le serveur a dit : hors de l'offre
    if (r.deja) { retirer(c.id); setToast({ id: Date.now(), message: tr('adist.deja') }); relireFile(); return false; }
    setSeg('attente'); setSuivi(c.id);
    setToast({ id: c.id, message: geste === 'relire' ? tr('adist.relireEnvoye') : tr('adist.envoyeToast'), annuler: c.id });
    relireFile();
    return true;
  };
  const annuler = async (id) => {
    const r = await annulerCommandeDistance(dep(), id).catch(() => null);
    if (r === true) { retirer(id); setToast({ id: Date.now(), message: tr('adist.annule') }); } else setToast({ id: Date.now(), message: r === false ? tr('adist.annulePas') : tr('adist.base') });
    relireFile();
  };

  const ligneOrdi = (p) => {
    const noms = p.comptes.map((c) => (c.nom || c.id) + (c.site !== 'vinted' ? ' (' + NOMS_SITES[c.site] + ')' : ''));
    const vieux = p.ver && /^\d+\.\d+\.\d+$/.test(p.ver) && p.ver.localeCompare('5.436.0', undefined, { numeric: true }) < 0;
    const titre = p.allume ? (noms.length ? tr('adist.ordi.allumeComptes', { nom: nomOrdi(p), comptes: noms.join(', ') }) : tr('adist.ordi.allume', { nom: nomOrdi(p) }))
      : (maintenant - p.atMs < 20 * 3600000 ? tr('adist.ordi.eteint', { nom: nomOrdi(p), heure: heureLoc(p.atMs) }) : tr('adist.ordi.eteintJour', { nom: nomOrdi(p), date: dateLoc(p.atMs, { day: 'numeric', month: 'long' }) }));
    const sous = [vieux ? tr('adist.ordi.ancien', { v: p.ver }) : '', p.allume && !noms.length ? tr('adist.ordi.aucunCompte') : '', p.enCours ? tr('adist.ordi.enCours') : '', tr('adist.ordi.vu', { age: ilYa(p.atMs, maintenant) })].filter(Boolean).join(' · ');
    return <Rangee key={p.id} titre={titre} lignes={2} sousTitre={sous} sousLignes={2} ton={!p.allume || vieux ? 'ambre' : 'neutre'}
      attrs={{ 'data-adist-ordi': p.id, 'data-adist-allume': p.allume ? '1' : '0' }}/>;
  };

  // (9 déc., maquette v4 30) Les comptes en deux listes : Vinted (dans les totaux) et les autres sites. Le rond (taille fixe,
  // `data-compte-rond`) porte la photo de profil de la pièce commune (AvatarCompte, src/natif/CompteV4.jsx ; sans photo : l'initiale).
  const nomBrutListe = (r) => ((comptes.find((k) => k.site === r.site && k.id === r.id) || {}).nom) || r.nom || '';
  const rangsNoms = rangsSansPseudo(toutes.map((r) => ({ site: r.site, id: r.id, nom: nomBrutListe(r) })), aPseudoLu);
  const ligneCompteV4 = (r) => {
    const c = r.statut !== 'attente' ? comptes.find((k) => k.site === r.site && k.id === r.id) : null;
    // (17 déc., sites-suite #2180 — relecture) Le nom À L'ÉCRAN : le pseudo lu, sinon « Compte Leboncoin 1, 2… » (rang stable par
    // identifiant, src/aDistance/comptesParSite.js) — jamais un identifiant brut (« n° 8442aaaa »).
    const brut = (c && c.nom) || r.nom || '';
    const nom = aPseudoLu(brut) ? String(brut).trim() : rangsNoms.has(r.site + ':' + r.id) ? tr('mc.compteSite', { site: nomMarqueSite(r.site), n: rangsNoms.get(r.site + ':' + r.id) }) : (brut || r.id || '—');
    const achats = r.site === 'vinted' && roleCompte(load(CLE_ROLES_COMPTES, {}), r.id) === 'achats';
    const sous = r.statut !== 'connecte' ? null : achats ? tr('v4.comptes.achats') : r.site === 'vinted' ? (c && c.luSu && c.lu ? tr('adist.miroir.lu', { age: ilYa(c.lu, maintenant) }) : '') : (NOMS_SITES[r.site] || 'eBay');
    // (26 déc., refonte de l'ordinateur) À l'ordinateur : une carte carrée par compte (src/natif/refonte-reglages.css), « Connecté » dit d'abord.
    const co = ordinateurLarge && connectesV4.has(cleAvatar({ uid: r.id, site: r.site }));
    const rond = <span className="n-v4-compte-rond" data-compte-rond="" data-site={r.site}><AvatarCompte compte={{ uid: r.id, login: nom, site: r.site }} taille={28}/></span>;
    const ouvrir = () => (c ? setOuvert(c) : r.statut === 'connecte' ? setOuvert({ site: r.site, id: r.id, nom: r.nom, lu: null, luSu: false, aEnvoyer: null }) : setAConnecter(r));
    // (12 déc., une-verite) La liste unique garde ce que l'ancienne liste d'« À distance » savait : la coche quand l'extension
    // voit un compte ajouté (`fetes`, `data-aj-fete`).
    const fete = fetes.has(r.cle);
    // … et ce que ses rangées disaient d'un compte vu : ouvert sur un ordinateur, relu il y a longtemps, son état de « Brancher
    // VRM » (« À ouvrir », « À reprendre », « Délié » : DIT sous le nom), sa note de santé.
    const pOrdi = c ? ordinateurPour(ordis.allumes, c.site, c.id) : null;
    const vieux = !!(c && c.luSu && (!c.lu || maintenant - c.lu > VIEUX_MS));
    const nt = c && c.site === 'vinted' && notes ? notes[c.id] : null;
    const eBr = c ? etatDe(c.site, c.id) : null;
    const aj = { 'data-aj-cle': r.cle, 'data-aj-statut': r.statut, 'data-aj-fete': fete ? '1' : '0', 'data-adist-compte': `${r.site}:${r.id}`, 'data-v4-compte-rangee': '',
      ...(c ? { 'data-adist-etat-compte': eBr || '', 'data-adist-vieux': vieux ? '1' : '0', 'data-adist-ouvert': pOrdi && pOrdi.ouvert ? '1' : '0', 'data-adist-note-rangee': nt ? String(nt.n) : '' } : {}) };
    if (co) aj['data-compte-connecte'] = '1';
    const sousE = r.statut === 'connecte' && ['aouvrir', 'verif', 'delie'].includes(eBr) ? <Etiquette etat={eBr}/> : co ? tr('aj.co.connecte') : null;
    const coche = fete ? <Coche joue taille={22} attrs={{ 'data-aj-coche': r.cle }}/> : null;
    const ks = kopsSeulDe(r);
    if (ks) return <Rangee key={r.cle} icone={rond} titre={nomSecable(nom)} sousTitre={sousKopsSeul(r, ks)} valeur={etiqKopsSeul(r, ks)} fin="chevron" onClick={ouvrir} attrs={{ ...aj, 'data-kops-seul': ks }}/>;
    if (r.statut !== 'connecte' || achats || coche) return <Rangee key={r.cle} icone={rond} titre={nomSecable(nom)} sousTitre={sousE || sous || ''} valeur={coche || (r.statut !== 'connecte' ? <EtiquetteAjout statut={r.statut} aConfirmer={r.aConfirmer}/> : null)} fin="chevron" onClick={ouvrir} attrs={aj}/>;
    // (12 déc., décision de Julien) Un toucher de la rangée OUVRE le compte ; l'interrupteur à droite, seul, le compte ou non
    // « dans mes chiffres » (un toucher de la rangée ne le change jamais). « Ouvrir » reste aussi derrière le balayage.
    return <Rangee key={r.cle} icone={rond} titre={nomSecable(nom)} sousTitre={sousE || sous || ''} valeur={ordinateurLarge ? tr('v4.comptes.totaux') : null} onClick={ouvrir} actions={[{ cle: 'ouvrir', libelle: tr('v4.comptes.ouvrir'), onClick: ouvrir }]}
      interrupteur={{ actif: dansTotaux(r.site, r.id), onChange: () => basculerTotaux(r.site, r.id), libelle: tr('uv.comptes.totaux', { nom }), attrs: { 'data-compte-totaux': `${r.site}:${r.id}` } }} attrs={aj}/>;
  };
  const groupesComptesV4 = () => {
    if (comptesVinted === undefined) return <Groupe titre={tr('v4.comptes.vinted')} attrs={{ 'data-v4-comptes': 'vinted' }}><Attente forme="rangees" n={3}/></Groupe>;
    const tousVinted = toutes.filter((r) => r.site === 'vinted'), autresS = toutes.filter((r) => r.site !== 'vinted');
    // (11 déc., revue) Un compte d'achat vu SEULEMENT par Kops n'est pas un compte de vente : son propre groupe, hors
    // « Vinted · dans les totaux » (il n'est pas dans `vinted_accounts`, donc dans aucun total ; aucun interrupteur).
    const achatOutil = tousVinted.filter((r) => kopsSeulDe(r)), vinted = tousVinted.filter((r) => !kopsSeulDe(r));
    const outils = outilsDe(achatOutil);
    // (10 déc., VRM eBay seul — banc ebay-seul E1) Aucun compte Vinted, des comptes d'autres sites, tout LU : pas de groupe « Vinted ·
    // dans les totaux » vide (on ne parle pas de Vinted à un vendeur eBay seul) ; « + Relier un compte » reste en haut.
    const sansVinted = !vinted.length && autresS.length > 0 && !achatOutil.length && ajoutes !== null;
    return <>
      {/* (16 déc., onboarding) AUCUN compte du tout : « Vinted · dans les totaux » ne veut rien dire à qui n'a rien relié —
          le vide parle seul, sans titre de groupe. */}
      {sansVinted ? null : <Groupe titre={!toutes.length && ajoutes !== null ? undefined : tr('v4.comptes.vinted')} attrs={{ 'data-adist-groupe': 'comptes', 'data-v4-comptes': 'vinted' }}>
        {vinted.length ? vinted.map(ligneCompteV4) : !toutes.length && ajoutes !== null ? (
          <div className="n-aj-vide" data-adist-comptes-vide="" data-aj-vide="">
            <IllustrationVide/>
            <p className="n-aj-vide-titre">{tr('aj.vide.titre')}</p>
          </div>) : <Rangee titre={tr('aj.vide.titre')}/>}
        {ajoutes === null ? <Rangee titre="—" sousTitre={tr('aj.passu')} attrs={{ 'data-aj-passu': '' }}/> : null}
        {/* (12 déc., une-verite) La légende des étiquettes, sous « Pourquoi ? », comme dans l'ancienne liste d'« À distance ». */}
        {vinted.length ? <Pourquoi attrs={{ 'data-adist-legende': '' }}><p>{tr('br.comptes.entete')}</p><p>{tr('br.comptes.legende')}</p><p>{tr('aj.pourquoi.etats')}</p>{raisonsKs(vinted)}</Pourquoi> : null}
      </Groupe>}
      <GroupeVusParMails liste={mails.liste} lignes={mails.lignes} onOuvrir={setCompteMail}/>
      {achatOutil.length ? <Groupe titre={tr('kseul.groupe', { outil: outils.map(nomOutil).join(' · ') })} attrs={{ 'data-v4-comptes': 'achat-outil' }}>
        {achatOutil.map(ligneCompteV4)}
        {pourquoiKopsSeul(achatOutil)}
      </Groupe> : null}
      {autresS.length ? <Groupe titre={tr('v4.comptes.autres')} attrs={{ 'data-v4-comptes': 'autres' }}>{autresS.map(ligneCompteV4)}</Groupe> : null}
      {/* (20 déc., premiers-pas-sites) Les sites que VRM gère et où aucun compte n'est vu — seulement quand TOUT est lu (pas su ⇒ rien). */}
      {toutLu ? <React.Suspense fallback={null}><GroupeSitesAAjouter onOuvrir={setSiteBrancher}
        sites={parmiProposes(sitesAAjouter(Object.fromEntries(['vinted', 'leboncoin', 'vestiaire', 'ebay'].map((x) => [x, toutes.filter((r) => r.site === x).length])), (lirePlateformes(load(CLE_PLATEFORMES, null)) || {}).sites || null))}/></React.Suspense> : null}
      {siteBrancher ? <React.Suspense fallback={null}><FeuilleBrancherSite site={siteBrancher} onFermer={() => setSiteBrancher(null)}
        onEbay={() => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: LIEN_RELIER_EBAY })); } catch (_) {} }}
        onExtension={() => { if (onNav) onNav('extension'); }}/></React.Suspense> : null}
    </>;
  };
  const liste = g[seg] || [];
  const nomCompte = (c) => { const x = comptes.find((k) => k.site === c.site && k.id === c.compte); return (x && x.nom) || c.compte; };
  return (
    // ⚠️ (12 déc., une-verite — revue extérieure : trois écrans « Mes comptes ») UN écran « Mes comptes » (`vue="comptes"`,
    // ?tab=vintedaccounts) liste les comptes et porte LE bouton « Ajouter un compte » (un seul verbe partout). L'écran
    // « À distance » (?tab=adistance) garde ce qui lui est propre (ordinateurs, gestes à distance, outils) et mène à la
    // liste par UNE rangée : plus deux listes des mêmes comptes. Banc scripts/bancs/une-verite.cjs (A).
    <Page titre={comptesV4 ? tr('v4.pm.l.mes-comptes') : tr('adist.titre')} className="vrm-colonne-lecture" plein={comptesV4 ? <Pilule grand icone={<Icon name="plus" size={18}/>} onClick={() => setAjoutOuvert(true)} attrs={{ 'data-aj-ajouter': '' }}>{tr('aj.ajouter')}</Pilule> : null}
      attrs={{ 'data-ecran-adistance': '', 'data-ecran-comptes': comptesV4 ? 'liste' : 'distance',
        ...(comptesV4 && comptesVinted !== undefined ? { 'data-aj-tous': String(nComptes.tous), 'data-aj-connectes': String(nComptes.connecte), 'data-aj-attente': String(nComptes.attente), 'data-aj-averifier': String(nComptes.averifier) } : {}), 'data-adist-ordis': ordis.niveau, 'data-adist-rt': rt || 'absent' }}>
      {/* (16 déc., robot-infos) Ce que fait l'extension de l'ordinateur allumé, dit par elle (src/robot/RobotMaintenant.jsx) :
          une phrase, « Pourquoi ? » ; rien quand aucune présence ne la porte (extension < 5.670). */}
      {ordis.niveau === 'allume' ? <Groupe attrs={{ 'data-rj-ecran': 'adistance' }}><React.Suspense fallback={null}><RobotMaintenant presences={ordis.allumes} base={`${SUPABASE_URL}/rest/v1`} entetes={sbAuth} Icon={Icon}/></React.Suspense><React.Suspense fallback={null}><PauseTout presences={ordis.allumes} base={`${SUPABASE_URL}/rest/v1`} entetes={sbAuth} Icon={Icon}/></React.Suspense></Groupe> : null}
      {/* (1er déc., brancher-vrm ; 2 déc. « je ne veux plus de texte ») Une rangée par compte : logo, nom, une étiquette ;
          la phrase commune et la légende sont sous « Pourquoi ? » du groupe. */}
      {/* (2 déc., lot ajout-compte) Des onglets d'état avec leurs compteurs (chaque compte compté UNE fois), puis une rangée
          par compte : vu par l'extension (son étiquette de « Brancher VRM ») ou ajouté à la main (« Pas encore connecté »). */}
      {/* (17 déc., lot-annule) « Ventes de shop pas relues depuis 26 j » : un compte dont les ventes font un total, lu il y a plus de 3 jours. */}
      {comptesV4 ? <NoteVentesVieilles lieu="comptes"/> : null}
      {/* (23 déc., ext. 5.779 `bilansemaine`) « Cette semaine : N republications, M messages aux favoris, V ventes, dont X après… » :
          les lignes `vrm_semaine_{uid}` de l'extension, additionnées pour les comptes SÉLECTIONNÉS (src/semaine/BilanSemaine.jsx). */}
      {comptesV4 && Array.isArray(comptesVinted) && comptesVinted.length ? <React.Suspense fallback={null}><BilanSemaine lireTout={lireTout} Icon={Icon} useSignal={useSignal}
        comptes={comptesVinted.filter((a) => a && a.vinted_user_id != null && !ecarte(String(a.vinted_user_id))).map((a) => String(a.vinted_user_id))}/></React.Suspense> : null}
      {restreint ? <Groupe titre={tr('adist.groupe.comptes')} attrs={{ 'data-adist-groupe': 'comptes-agir' }}>
        {comptesVinted === undefined ? <Attente forme="rangees" n={2}/>
          : !comptes.some((c) => c.site === 'vinted') ? <Rangee titre={tr('aj.vide.titre')} attrs={{ 'data-adist-comptes-vide': '' }}/>
          : comptes.filter((c) => c.site === 'vinted').map((c) => <Rangee key={c.id} icone={<LogoSite site="vinted" taille={22} nom={NOMS_SITES.vinted}/>} titre={nomSecable(c.nom || c.id)} fin="chevron" onClick={() => setOuvert(c)} attrs={{ 'data-adist-compte': `vinted:${c.id}`, 'data-adist-compte-agir': c.id }}/>)}
      </Groupe> : comptesV4 ? groupesComptesV4() : onNav ? <Groupe attrs={{ 'data-adist-groupe': 'vers-comptes' }}>
        <Rangee icone={<Icon name="users" size={22}/>} titre={tr('v4.pm.l.mes-comptes')} valeur={comptesVinted === undefined ? '' : String(nListe)} fin="chevron"
          onClick={() => { try { onNav('vintedaccounts'); } catch (_) {} }} attrs={{ 'data-adist-vers-comptes': String(nListe) }}/>
      </Groupe> : <>
      <div className="n-adist-segment n-aj-onglets" data-aj-onglets="">
        <Segmente forme="pilules" libelle={tr('aj.seg.libelle')} valeur={segComptes} onChange={setSegComptes}
          options={['tous', 'connecte', 'attente', 'averifier'].map((k) => ({ cle: k, libelle: tr('aj.seg.' + k), n: comptesVinted === undefined ? undefined : nComptes[k], attrs: { 'data-aj-seg': k, 'data-aj-n': String(nComptes[k]) } }))}/>
      </div>
      <Groupe titre={tr('adist.groupe.comptes')} attrs={{ 'data-adist-groupe': 'comptes', 'data-aj-tous': String(nComptes.tous), 'data-aj-connectes': String(nComptes.connecte), 'data-aj-attente': String(nComptes.attente), 'data-aj-averifier': String(nComptes.averifier) }}>
        {comptesVinted === undefined ? <Attente forme="rangees" n={3}/>
          : !toutes.length && ajoutes !== null ? (
            <div className="n-aj-vide" data-adist-comptes-vide="" data-aj-vide="">
              <IllustrationVide/>
              <p className="n-aj-vide-titre">{tr('aj.vide.titre')}</p>
            </div>)
          : !visibles.length ? <Rangee titre={tr('aj.vide.onglet')} attrs={{ 'data-aj-vide-onglet': segComptes }}/>
          : visibles.map((r) => {
            const fete = fetes.has(r.cle);
            const hors = horsOffreDe(r);
            const etiq = <span className="n-aj-etiqs">
              {fete ? <Coche joue taille={22} attrs={{ 'data-aj-coche': r.cle }}/> : null}
              {r.statut === 'connecte' && r.etat && !fete ? <Etiquette etat={r.etat}/> : <EtiquetteAjout statut={r.statut} aConfirmer={r.aConfirmer}/>}
              {hors ? <span className="n-br-etiq" data-br-etiq="neutre" data-aj-etiq="horsoffre">{tr('aj.e.horsoffre')}</span> : null}
              {kopsSeulDe(r) ? etiqKopsSeul(r, kopsSeulDe(r)) : r.via === 'kops' ? <span className="n-br-etiq" data-br-etiq="neutre" data-aj-etiq="kops">{tr('kops.pastille')}</span> : null}{!kopsSeulDe(r) && r.via === 'souk' ? <span className="n-br-etiq" data-br-etiq="neutre" data-aj-etiq="souk">{tr('souk.pastille')}</span> : null}
            </span>;
            const aj = { 'data-aj-cle': r.cle, 'data-aj-statut': r.statut, 'data-aj-via': r.via || undefined, 'data-aj-ajoute': r.ajoute ? '1' : '0', 'data-aj-fete': fete ? '1' : '0', 'data-aj-hors-offre': hors ? '1' : '0' };
            const c = r.statut !== 'attente' ? comptes.find((k) => k.site === r.site && k.id === r.id) : null;
            if (!c) {
              return <Rangee key={r.cle} icone={<LogoSite site={r.site} taille={22} nom={NOMS_SITES[r.site] || 'eBay'}/>} titre={r.nom || r.id || '—'} valeur={etiq} fin="chevron"
                onClick={() => (r.statut === 'connecte' ? setOuvert({ site: r.site, id: r.id, nom: r.nom, lu: null, luSu: false, aEnvoyer: null }) : setAConnecter(r))} attrs={aj}/>;
            }
            const p = ordinateurPour(ordis.allumes, c.site, c.id);
            const vieux = c.luSu && (!c.lu || maintenant - c.lu > VIEUX_MS);   // pas su ⇒ ni « vieux » ni « jamais relu »
            const nt = c.site === 'vinted' && notes ? notes[c.id] : null;
            const e = etatDe(c.site, c.id);
            return <Rangee key={r.cle} icone={<LogoSite site={c.site} taille={22} nom={NOMS_SITES[c.site] || 'eBay'}/>} titre={nomSecable(c.nom || c.id)}
              valeur={etiq} fin="chevron" onClick={() => setOuvert(c)}
              actions={vieux && ['vinted', 'leboncoin'].includes(c.site) ? [{ cle: 'relire', libelle: tr('adist.relire'), onClick: () => envoyer({ geste: 'relire', site: c.site, compte: c.id, args: {} }) }] : null}
              attrs={{ ...aj, 'data-adist-compte': `${c.site}:${c.id}`, 'data-adist-etat-compte': e || '', 'data-adist-vieux': vieux ? '1' : '0', 'data-adist-ouvert': p && p.ouvert ? '1' : '0', 'data-adist-note-rangee': nt ? String(nt.n) : '' }}/>;
          })}
        {ajoutes === null ? <Rangee titre="—" sousTitre={tr('aj.passu')} attrs={{ 'data-aj-passu': '' }}/> : null}
        <Pourquoi attrs={{ 'data-adist-legende': '' }}><p>{tr('br.comptes.entete')}</p><p>{tr('br.comptes.legende')}</p><p>{tr('aj.pourquoi.etats')}</p>{raisonsKs(visibles)}</Pourquoi>
      </Groupe>

      </>}
      {comptesV4 ? null : <>
      {/* (1er janv. 2027) Kops et Souk hors de SON offre : « Installer VRM Kops » menait à un outil que VRM ne lirait pas ; une rangée au cadenas. */}
      {restreint ? null : fonctionFermeeIci('kops', abo) ? <Groupe attrs={{ 'data-adist-kops-ferme': '' }}><RangeeVerrou raison="kops"/></Groupe> : OUTILS.map((o) => <SuiviOutil key={o.code} outil={o} suivi={suiviOutils} resume={resumesOutils ? resumesOutils[o.code] : resumesOutils} liens={liensOutils} Icon={Icon} maintenant={maintenant}/>)}
      {restreint || fonctionFermeeIci('kops', abo) ? null : <KopsResume resume={resumeKops && Array.isArray(comptesTiers) ? { ...resumeKops, comptes: Math.max(resumeKops.comptes, comptesTiers.filter((e) => e.via === 'kops').length) } : resumeKops} lecteur={lecteurKops} Icon={Icon}/>}
      <Groupe titre={tr('adist.groupe.ordis')} attrs={{ 'data-adist-groupe': 'ordis' }}>
        {ordis.niveau === 'lecture' ? <Rangee titre={tr('adist.ordi.lecture')}/>
          : ordis.niveau === 'passu' ? <Rangee titre="—" sousTitre={tr('adist.ordi.passu')}/>
          // (14 déc., finition-vieux-ecrans — audit visuel #30) « Aucun ordinateur allumé » juste au-dessus de « Mode ordinateur allumé »
          // se lisait comme une contradiction : avec la rangée « Mode ordinateur allumé », l'état devient SON sous-titre (une rangée).
          : ordis.niveau === 'aucun' ? (onNav ? null : <Rangee icone={<Icon name="ordi" size={22}/>} titre={tr('br.ordi.aucun')} attrs={{ 'data-adist-ordi': 'aucun' }}/>)
          : [...ordis.allumes, ...ordis.eteints].slice(0, 6).map(ligneOrdi)}
        {ordis.niveau === 'allume' ? <Rangee titre={rt === 'joint' ? tr('adist.rt.joint') : tr('adist.rt.sondage')} lignes={2} attrs={{ 'data-adist-temps-reel': rt === 'joint' ? 'joint' : 'sondage' }}/> : null}
        {/* (16 déc.) « Le temps réel ne répond pas » était du jargon : une phrase courte (ce qui se passe), le détail et le geste sous « Pourquoi ? ». */}
        {ordis.niveau === 'allume' && rt !== 'joint' ? <Pourquoi attrs={{ 'data-adist-temps-reel-pq': '' }}><p>{tr('adist.rt.sondagePq')}</p></Pourquoi> : null}
        {/* (28 nov., ext. 5.469) « Ordinateur serveur » : un compte par profil de navigateur, la veille des messages, l'état de chacun. */}
        {onNav && !restreint ? <Rangee icone={<Icon name="ordi" size={22}/>} titre={tr('nav.serveur')} sousTitre={ordis.niveau === 'aucun' ? tr('br.ordi.aucun') : ''} fin="chevron" onClick={() => { try { onNav('serveur'); } catch (_) {} }} attrs={{ 'data-adist-serveur': '', ...(ordis.niveau === 'aucun' ? { 'data-adist-ordi': 'aucun' } : {}) }}/> : null}
        {/* (1er déc., brancher-vrm) Le détail (versions, veille, réglages de Windows et du Mac) : sous « Pourquoi ? ». */}
        <Pourquoi libelle={tr('adist.guide.titre')} attrs={{ 'data-adist-guide': '' }}>
          {ordis.niveau === 'aucun' ? <p>{tr('br.ordi.aucunPourquoi')}</p> : null}
          {['chrome', 'windows', 'mac', 'veille', 'comptes'].map((k) => <p key={k} data-adist-guide-ligne={k}>{tr('adist.guide.' + k)}</p>)}
        </Pourquoi>
      </Groupe>

      {distOffre.etat === 'non' ? <ProposerOffre raison="distance" plan="gratuit" attrs={{ 'data-adist-offre': distOffre.raison || 'offre' }}/> : null}
      <Groupe titre={tr('adist.groupe.file')} attrs={{ 'data-adist-groupe': 'file' }}>
        <div className="n-adist-segment">
          {/* (14 déc.) le segmenté (4 choix à parts égales) au lieu d'une rangée de pilules qui débordait de sa carte (« Refusé » coupé) */}
          <Segmente libelle={tr('adist.groupe.file')} valeur={seg} onChange={setSeg} options={['attente', 'cours', 'fait', 'refuse'].map((k) => ({ cle: k, libelle: tr('adist.file.' + k), n: g[k].length || undefined, attrs: { 'data-adist-seg': k } }))}/>
        </div>
        {file === undefined ? <Attente forme="rangees" n={2}/> : !liste.length ? <Rangee titre={tr('adist.file.vide')} attrs={{ 'data-adist-file-vide': seg }}/>
          : liste.slice(0, 40).map((c) => {
            const ph = phraseEtat(c, ordis, maintenant);
            return <Rangee key={c.id} titre={`${c.num ? 'N°' + c.num + ' · ' : ''}${tr('adist.g.' + c.geste)} · ${nomCompte(c)}`} sousTitre={ph.texte} sousLignes={2} ton={ph.ton}
              valeur={heureLoc(c.finiLe || c.prisLe || c.demandeLe)} fin={c.etat === 'attente' ? 'chevron' : null}
              onClick={c.etat === 'attente' ? () => { setToast(null); setAAnnuler(c); } : null}
              actions={c.etat === 'attente' ? [{ cle: 'annuler', libelle: tr('adist.annuler'), ton: 'neutre', onClick: () => annuler(c.id) }] : null}
              attrs={{ 'data-adist-cmd': c.id, 'data-adist-etat': c.etat, 'data-adist-geste': c.geste }}/>;
          })}
        {/* (2 déc., « je ne veux plus de texte ») la règle des 24 h : sous « Pourquoi ? », plus en phrase sous le groupe. */}
        <Pourquoi attrs={{ 'data-adist-file-pourquoi': '' }}><p>{tr('adist.file.pied')}</p></Pourquoi>
      </Groupe>
      </>}


      {/* En bas : ce qui vaut pour tous les comptes (masqués, déjà reliés ailleurs, l'accueil des comptes reliés). */}
      {/* (24 déc.) « Vinted a bloqué {compte} » : dans Mes comptes seulement (la vue globale ci-dessous la porte déjà). */}
      {comptesV4 && Array.isArray(comptesVinted) ? <React.Suspense fallback={null}><CompteBloqueIci comptes={comptesVinted}/></React.Suspense> : null}
      {!comptesV4 && !restreint && setComptesVinted && Array.isArray(comptesVinted) ? <React.Suspense fallback={null}><ReglagesVinted mode="global" accounts={comptesVinted} setAccounts={setComptesVinted} baseKO={!!baseKO}/></React.Suspense> : null}
      <PageCompte restreint={restreint} totaux={{ actif: dansTotaux, basculer: basculerTotaux }} onNav={onNav ? (t, quoi) => { setOuvert(null); onNav(t, quoi); } : null} reglages={(c) => <ReglagesCompte compte={c} comptesVinted={comptesVinted} setComptesVinted={setComptesVinted} baseKO={baseKO} autres={autres} relireAutres={relireAutres} onRetour={() => setOuvert(null)}/>} notes={notes} gestes={Array.isArray(file) ? file : []} compte={ouvert} ordis={ordis} maintenant={maintenant} envoyer={envoyer} demanderAccepter={(a) => { setToast(null); setAAccepter(a); }} calmer={() => setToast(null)} onRetour={() => setOuvert(null)} dire={(m) => setToast({ id: Date.now(), message: m })}/>

      <Feuille ouverte={!!aAccepter} onFermer={() => setAAccepter(null)} titre={aAccepter ? tr('adist.offre.confirmeTitre', { prix: eur(aAccepter.prix) }) : ''}
        pied={<Bouton variante="plein" onClick={() => { const a = aAccepter; setAAccepter(null); envoyer({ geste: 'accepter', site: 'vinted', compte: ouvert && ouvert.id, args: { tx: a.tx, oid: a.oid, conv: a.conv, ...(a.prix != null ? { prix: a.prix } : {}) }, confirme: true }); }} attrs={{ 'data-adist-accepter-confirmer': '' }}>{tr('adist.offre.confirmer')}</Bouton>}>
        <Groupe><Rangee titre={tr('adist.offre.confirmeTexte')} lignes={2}/></Groupe>
      </Feuille>
      <Feuille ouverte={!!aAnnuler} onFermer={() => setAAnnuler(null)} titre={aAnnuler ? `${tr('adist.g.' + aAnnuler.geste)} · ${nomCompte(aAnnuler)}` : ''}
        pied={<Bouton variante="plein" onClick={() => { const a = aAnnuler; setAAnnuler(null); annuler(a.id); }} attrs={{ 'data-adist-annuler': '' }}>{tr('adist.annulerGeste')}</Bouton>}>
        {aAnnuler ? <Groupe><Rangee titre={phraseEtat(aAnnuler, ordis, maintenant).texte} lignes={2}/></Groupe> : null}
      </Feuille>
      <FeuilleCompteMail compte={compteMail} comptesVinted={Array.isArray(comptesVinted) ? comptesVinted : []} emails={mails.emails} onFermer={() => setCompteMail(null)} onChoix={choixMail}/>
      <FeuilleAjout ouverte={ajoutOuvert} onFermer={() => setAjoutOuvert(false)} onAjouter={ajouterCompteIci}/>
      <FeuilleConnecter compte={aConnecter} propositions={propositionsCompte(aConnecter, toutes)} horsOffre={aConnecter ? horsOffreDe(aConnecter) : false}
        onFermer={() => setAConnecter(null)} onRetirer={retirerCompteIci} onConfirmer={confirmerCompteIci}/>
      {toastAjout ? <Toast key={toastAjout.id} message={toastAjout.message} duree={toastAjout.annuler ? 6000 : 2500} onAnnuler={toastAjout.annuler || undefined} onFin={() => setToastAjout(null)}/> : null}
      {toast ? <Toast key={toast.id} message={toast.message} onAnnuler={toast.annuler ? () => annuler(toast.annuler) : undefined} onFin={() => setToast(null)}/> : null}
    </Page>
  );
}
