// ═══════════════════════════════════════════════════════════════════════════
// LA PORTE, côté app : les FAITS rassemblés une fois (src/App.jsx `SourceAgir`), lus par chaque bouton d'action.
// (24 nov., lot agir-si-connecte — la règle : src/agir/peutAgir.js)
// ═══════════════════════════════════════════════════════════════════════════
// Une mémoire de module (comme `poserExtensionIci`, src/ouvrirPanneau.js) : la source pose les faits, chaque bouton
// s'abonne. Tant que rien n'est posé, les faits sont `null` ⇒ « pas su » ⇒ LECTURE SEULE (jamais « ok » par défaut).
// Aucune écriture ici, aucune requête : la porte dit oui ou non ; l'envoi passe par le chemin d'extension existant
// (`envoyerGeste` → la file `cmd_dist_*` d'« À distance », exécutée par l'extension de l'ordinateur qui a CE compte
// dans son onglet, avec tous ses garde-fous) ou par le panneau de l'extension de CE navigateur.
import React from 'react';
import { peutAgir, etatCompteAgir } from './peutAgir.js';
import { horsLigneMaintenant } from '../horsLigneEtat.js';
import { suivreHorsLigne } from '../porteHorsLigne.js';
import { suiviTermine, delaiSuivi } from './suivi.js';

let faits = null;
const abonnes = new Set();
let version = 0;
export function poserFaitsAgir(f) { faits = f && typeof f === 'object' ? f : null; version++; for (const a of abonnes) { try { a(); } catch (_) {} } }
export function faitsAgir() { return faits; }
// Le réseau tombe ou revient : chaque bouton se rejuge.
const rejuger = () => { version++; for (const a of [...abonnes]) { try { a(); } catch (_) {} } };
try { suivreHorsLigne(rejuger); if (typeof window !== 'undefined' && window.addEventListener) { window.addEventListener('online', rejuger); window.addEventListener('offline', rejuger); } } catch (_) {}
const abonner = (fn) => { abonnes.add(fn); return () => abonnes.delete(fn); };
const lireVersion = () => version;

// Hors React (le pont, un geste lancé d'un gestionnaire) : la même règle sur les faits posés.
export function agirMaintenant(site, compte, geste, par = '') {
  if (!faits) return { ok: false, lecture: true, raison: 'lecture', cle: 'agir.raison.lecture', vars: {}, geste: null };
  return peutAgir({ ...faits, horsLigne: horsLigneMaintenant(), maintenant: Date.now() }, { site, compte, geste, par });
}

// (1er déc., agir-connecte-partout) UN geste sur PLUSIEURS cibles (une sélection, une rangée de plusieurs annonces) :
// `cibles` = [{ site, compte }] (l'identité de CHAQUE annonce, jamais un titre). Le bouton est allumé si AU MOINS UNE cible
// passe la porte (par la file OU par le panneau, `pars`) ; sinon éteint, avec le verdict de la première (sa ligne courte).
// Aucune cible ⇒ « pas su » (jamais « ok »). Chaque envoi repasse ensuite la porte, cible par cible (`envoyerGeste`).
export function jugerCibles(cibles, geste, pars = ['file', 'panneau']) {
  const l = (Array.isArray(cibles) ? cibles : []).filter((c) => c && c.compte != null && String(c.compte) !== '');
  if (!l.length) return { ok: false, verdict: agirMaintenant((cibles && cibles[0] && cibles[0].site) || 'vinted', '', geste, pars[0]) };
  let premier = null;
  for (const c of l) for (const par of pars) { const v = agirMaintenant(c.site || 'vinted', String(c.compte), geste, par); if (v.ok) return { ok: true, verdict: v }; if (!premier) premier = v; }
  return { ok: false, verdict: premier };
}
export function useJugerCibles(cibles, geste, pars) {
  React.useSyncExternalStore(abonner, lireVersion, lireVersion);
  return jugerCibles(cibles, geste, pars);
}

// (1er déc.) Un morceau d'un grand écran qui juge la porte au rendu (`agirMaintenant`) se rejuge quand elle change, SANS
// rerendre tout l'écran : <SuitPorte>{() => …}</SuitPorte>.
export function SuitPorte({ children }) {
  React.useSyncExternalStore(abonner, lireVersion, lireVersion);
  return typeof children === 'function' ? children() : children;
}

export function useFaitsAgir() {
  React.useSyncExternalStore(abonner, lireVersion, lireVersion);
  return faits;
}
// Le verdict pour UN bouton. Rend toujours un objet (jamais undefined).
export function usePeutAgir(site, compte, geste, par = '') {
  React.useSyncExternalStore(abonner, lireVersion, lireVersion);
  return agirMaintenant(site, compte, geste, par);
}
// (27 déc.) L'extension est-elle connectée à CE compte ? Pas su ⇒ non (hors React ; `useFaitsAgir` pour suivre).
export const compteConnecteIci = (site, compte) => !!faits && compte != null && String(compte) !== '' && !etatCompteAgir({ ...faits, horsLigne: horsLigneMaintenant(), maintenant: Date.now() }, site, String(compte)).lecture;
export function useCompteAgir(site, compte) {
  React.useSyncExternalStore(abonner, lireVersion, lireVersion);
  if (!faits) return { lecture: true, raison: { raison: 'lecture', cle: 'agir.raison.lecture', vars: {} } };
  return etatCompteAgir({ ...faits, horsLigne: horsLigneMaintenant(), maintenant: Date.now() }, site, compte);
}

// ── L'ENVOI : un geste ⇒ une commande de la file « À distance » (le chemin d'extension existant). ─────────────
// `deps` est posé par l'app (base, session, propriétaire) : ce module ne connaît ni Supabase ni la session.
let depsEnvoi = null;
export function poserEnvoiAgir(d) { depsEnvoi = d || null; }
// Rend { ok: true, id } · { ok: false, raison } — RIEN n'est déposé si la porte dit non (relue au moment du geste).
// (25 nov., 5.452 `envoisurs`) JAMAIS DEUX FOIS : un second toucher pendant que le premier dépose encore (double tap,
// lecture lente de la base) ne dépose pas une seconde commande — la base ne la voyait pas encore (`deja` arrivait trop
// tard) et le même message partait deux fois. Clé = le geste ET son contenu (un autre message, une autre offre passent).
const enVol = new Set();
// (28 nov., messages-parfaits — Julien : le statut « parfois faux ») AVANT CHAQUE GESTE, l'état de l'extension est REVÉRIFIÉ
// (posé par l'app : un battement du pont s'il date de plus de 10 s, 2,5 s au plus) puis la porte relit SES faits — jamais
// un geste décidé sur un état de plusieurs minutes. Sans fonction posée (bancs purs) : rien ne change.
let reverif = null;
export function poserReverifAgir(fn) { reverif = typeof fn === 'function' ? fn : null; }
// (23 déc., « À distance est inclus à 9,99 €, pas au Gratuit ») Le serveur a refusé le dépôt : hors de l'offre. Le refus porte un
// `verdict` comme ceux de la porte : chaque écran qui dit `texteRaison(r.verdict)` (issueTexte, PrixPartout, PiloteFavoris…) dit
// la phrase de l'offre (`agir.raison.offre`), jamais « la base n'a pas répondu ».
export const refusOffre = () => ({ ok: false, raison: 'offre', verdict: { ok: false, lecture: true, raison: 'offre', cle: 'agir.raison.offre', vars: {}, geste: null } });
export async function envoyerGeste({ site, compte, geste, distGeste, args, confirme = false, num = '', avant = null, lot = '' }) {
  if (reverif && site !== 'ebay') { try { await Promise.race([reverif(), new Promise((r) => setTimeout(r, 3000))]); } catch (_) {} }
  const v = agirMaintenant(site, compte, geste, 'file');
  if (!v.ok) return { ok: false, raison: v.raison, verdict: v };
  if (!depsEnvoi || typeof depsEnvoi.deposer !== 'function') return { ok: false, raison: 'envoi-absent' };
  let cle = ''; try { cle = [site, String(compte), distGeste, JSON.stringify(args == null ? null : args)].join('|'); } catch (_) { cle = [site, String(compte), distGeste].join('|'); }
  if (enVol.has(cle)) return { ok: false, raison: 'deja' };
  enVol.add(cle);
  try {
    const r = await depsEnvoi.deposer({ geste: distGeste, site, compte: String(compte), args, confirme, num, avant, ...(lot ? { lot } : {}) });
    if (r && r.deja) return { ok: false, raison: 'deja', id: r.deja };
    if (r && r.forme) return { ok: false, raison: 'forme' };   // (27 déc.) la commande est mal formée, pas « la base n'a pas répondu »
    if (r && r.refus) return refusOffre();   // (23 déc.) hors de l'offre (Gratuit) : rien n'est parti, la phrase de l'offre dite
    return r && r.id ? { ok: true, id: r.id, voie: v.voie } : { ok: false, raison: 'base' };
  } catch (_) { return { ok: false, raison: 'base' }; }
  finally { enVol.delete(cle); }
}

// (23 déc., ext. 5.784 `photomessage` — Julien : « envoyer une photo, absolument tout ») SES PHOTOS dans UNE conversation :
//    `photos` = [{ b64, t, n, h }] (compressées dans le navigateur, src/messages/photoMessage.js) ou [{ url }] (une photo de SON
//    annonce, vinted.net). La porte du geste `photo` d'abord (extension qui sait le faire, CE compte dans un onglet) ; les photos
//    du téléphone sont rangées le temps de l'envoi dans des lignes `cmd_photo_*` (jamais `main`, jamais dans la commande), la
//    commande `photo` les nomme par leur empreinte. Un refus de la porte ou de la base ⇒ rien n'est déposé, les lignes effacées.
//    L'extension les efface quand la commande finit (envoyée, refusée, périmée). Rend l'issue de `envoyerGeste`.
export const PHOTOS_MESSAGE_MAX = 4;
export async function envoyerPhotosGeste({ site, compte, conv, texte = '', photos }) {
  const l = (Array.isArray(photos) ? photos : []).slice(0, PHOTOS_MESSAGE_MAX);
  if (!l.length) return { ok: false, raison: 'arguments' };
  if (reverif && site !== 'ebay') { try { await Promise.race([reverif(), new Promise((r) => setTimeout(r, 3000))]); } catch (_) {} }
  const v = agirMaintenant(site, compte, 'photo', 'file');
  if (!v.ok) return { ok: false, raison: v.raison, verdict: v };
  if (!depsEnvoi || typeof depsEnvoi.poserPhotos !== 'function') return { ok: false, raison: 'envoi-absent' };
  const t36 = Date.now().toString(36);
  let alea = ''; try { const b = new Uint8Array(5); crypto.getRandomValues(b); alea = Array.from(b, (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 8); } catch (_) { alea = Math.random().toString(36).slice(2, 10); }
  const lignes = [], args = [];
  l.forEach((p, i) => {
    if (p && typeof p.url === 'string') { args.push({ url: p.url }); return; }
    const id = `cmd_photo_${t36}${alea}${i}`.toLowerCase().replace(/[^a-z0-9_]/g, '');
    lignes.push({ id, data: { v: 1, b64: p.b64, t: p.t, n: p.n, h: p.h, expire: Date.now() + 24 * 3600000 } });
    args.push({ ref: id, h: p.h, n: p.n });
  });
  const ids = lignes.map((x) => x.id);
  if (lignes.length) { let ok = false; try { ok = await depsEnvoi.poserPhotos(lignes); } catch (_) { ok = false; } if (!ok) { try { await depsEnvoi.effacerPhotos(ids); } catch (_) {} return { ok: false, raison: 'base' }; } }
  const t = String(texte || '').trim();
  const r = await envoyerGeste({ site, compte, geste: 'photo', distGeste: 'photo', args: Object.assign({ conv: String(conv), photos: args }, t ? { texte: t } : {}) });
  if (!r.ok && ids.length && typeof depsEnvoi.effacerPhotos === 'function') { try { await depsEnvoi.effacerPhotos(ids); } catch (_) {} }
  return r;
}

// (1er déc., 5.483 `repubmain` — Julien : « je supprime moi-même, ou VRM le fait la prochaine fois que j'ouvre et que
// l'extension est connectée ») LA SUPPRESSION DIFFÉRÉE de l'ancienne annonce d'une republication à la main. La porte dit
// non (extension pas connectée à CE compte, ici ni sur un ordinateur allumé) : SA demande, confirmée « sans retour », est
// déposée quand même dans la file — UNE commande, UN compte, UNE annonce, 24 h (`ADIST_MS`, la durée de la file : au-delà
// elle se périme, rien ne part, l'écran le dit). L'extension l'exécutera quand CE compte sera ouvert dans un Chrome avec
// l'extension, sous TOUTES ses gardes (compte de l'onglet, dressing relu, vendue / fermée refusée, plafond, captcha,
// pause 403/429). SEUL ce geste passe ainsi : rien d'autre ne contourne la porte. Rend { ok, id } · { ok: false, raison }.
export async function deposerSuppressionDifferee({ compte, id, numero = '', titre = '', confirme = false }) {
  if (confirme !== true) return { ok: false, raison: 'confirmation' };
  if (!/^\d{1,15}$/.test(String(compte || '')) || !/^\d{4,15}$/.test(String(id || ''))) return { ok: false, raison: 'arguments' };
  if (!depsEnvoi || typeof depsEnvoi.deposer !== 'function') return { ok: false, raison: 'envoi-absent' };
  const cle = ['vinted', String(compte), 'supprimer', String(id)].join('|');
  if (enVol.has(cle)) return { ok: false, raison: 'deja' };
  enVol.add(cle);
  try {
    const r = await depsEnvoi.deposer({ geste: 'supprimer', site: 'vinted', compte: String(compte), args: { id: String(id), numero: String(numero || ''), titre: String(titre || '') }, confirme: true, num: String(numero || '') });
    if (r && r.deja) return { ok: true, id: r.deja, deja: true };
    if (r && r.forme) return { ok: false, raison: 'forme' };   // (27 déc.) la commande est mal formée, pas « la base n'a pas répondu »
    if (r && r.refus) return refusOffre();
    return r && r.id ? { ok: true, id: r.id } : { ok: false, raison: 'base' };
  } catch (_) { return { ok: false, raison: 'base' }; }
  finally { enVol.delete(cle); }
}

// (25 nov., 5.452 `envoisurs`) LE SUIVI : relit la commande déposée jusqu'à son issue RÉELLE (écrite par l'extension après
// la réponse lue de Vinted) — src/agir/suivi.js dit la phrase. `surVue(vue)` : undefined → null (pas su) → la vue.
// Rend une fonction d'arrêt. Sans lecteur posé par l'app : rien n'est relu (la vue reste « pas su »).
export function suivreCommande(id, surVue) {
  let fini = false, minuteur = null;
  const t0 = Date.now();
  const tour = async () => {
    if (fini) return;
    let v = null;
    try { v = depsEnvoi && typeof depsEnvoi.lire === 'function' ? await depsEnvoi.lire(id) : null; } catch (_) { v = null; }
    if (fini) return;
    try { surVue(v); } catch (_) {}
    if (suiviTermine(v)) return;
    const d = delaiSuivi(Date.now() - t0);
    if (d != null) minuteur = setTimeout(tour, d);
  };
  minuteur = setTimeout(tour, 800);
  return () => { fini = true; if (minuteur) clearTimeout(minuteur); };
}
export function useSuiviCommande(id) {
  const [vue, setVue] = React.useState(undefined);
  React.useEffect(() => { setVue(undefined); if (!id) return undefined; return suivreCommande(id, setVue); }, [id]);
  return vue;
}

// « REPUBLIER » DEPUIS L'APP (Julien, 24 nov. : « republier dans l'application »). Une commande `republier` par annonce
// (la file « À distance » ⇒ `recreerVinted`, l'atelier de l'extension : coffre → brouillon → suppression → en ligne, §3),
// après UNE confirmation (elle supprime l'ancienne annonce). Seules les annonces dont le compte passe la porte partent ;
// les autres sont dites. `annonces` : [{ compte (uid Vinted), id, num? }] — l'identité, jamais un titre (§5).
// Rend { ok, n, refusees, verdict? } ; `null` si la porte dit non à TOUTES (l'appelant ouvre alors le panneau, gardé).
// (15 déc., republier-modes — Julien : « soit de en ligne à brouillon, soit de en ligne à en ligne », « on valide à la main »)
// `mode` : '' (en ligne → en ligne, la séquence entière) · 'brouillon' (coffre puis brouillon, l'ancienne RESTE en ligne : rien
// ne se défait ⇒ pas de confirmation, SON toucher dans la feuille suffit, §2.10) · 'valider' (SON « Valider » : l'ancienne retirée
// PUIS le brouillon en ligne — une suppression ⇒ SA confirmation). « brouillon » et « valider » passent par la porte du geste
// `republierBrouillon` (5.657 : une extension plus ancienne ignorerait le mode et supprimerait l'ancienne — jamais promis).
// (20 déc., repub-photos, 5.740 `repubretouches`) `plans` : { 'compte:id': plan } — SES photos vues, gardées, ordonnées, retouchées
//    (src/republier/retouchePhoto.js). Un article avec un plan passe la porte `republierPhotos` (l'extension qui l'exécutera sait
//    l'envoyer ; une plus ancienne enverrait les photos d'origine en silence : jamais promis) ; le plan voyage dans SES arguments.
// (20 déc., repub-photos, 5.740 `repubreglages`) `options` : SES réglages (src/republier/reglagesRepub.js `optionsDe` : titre, prix,
//    délai), les mêmes pour chaque article ; ils passent la porte `republierReglages` en plus (jamais promis à une extension plus ancienne).
export async function republierDansApp(annonces, confirmer, mode = '', plans = null, options = null) {
  const l0 = (Array.isArray(annonces) ? annonces : []).filter((a) => a && a.id != null);
  // 5.705 (`repubchoix`, 18 déc.) : « vite » (en ligne après 45–75 s au hasard) et « horsligne » (rien en ligne) — SA porte.
  const avecMode = mode === 'brouillon' || mode === 'valider' || mode === 'vite' || mode === 'horsligne';
  const geste0 = mode === 'brouillon' || mode === 'valider' ? 'republierBrouillon' : mode === 'vite' || mode === 'horsligne' ? 'republierChoix' : 'republier';
  const planDe = (a) => (plans && mode !== 'valider' && plans[`${String(a.compte)}:${String(a.id)}`]) || null;
  const opts = options && typeof options === 'object' && mode !== 'valider' && Object.keys(options).length ? options : null;
  const gesteDe = (a) => (planDe(a) ? 'republierPhotos' : opts ? 'republierReglages' : geste0);
  const geste = geste0;
  // Chaque porte que CET article demande : celle de la voie, celle des photos (son plan), celle des réglages (ses options).
  const portes = (a) => [geste0, ...(planDe(a) ? ['republierPhotos'] : []), ...(opts ? ['republierReglages'] : [])];
  const ok = l0.filter((a) => portes(a).every((g) => agirMaintenant('vinted', a.compte, g, 'file').ok));
  if (!ok.length) { const a0 = l0[0]; const vs = a0 ? portes(a0).map((g) => agirMaintenant('vinted', a0.compte, g, 'file')) : []; return { ok: false, n: 0, refusees: l0.length, verdict: vs.find((v) => v && !v.ok) || agirMaintenant('vinted', a0 && a0.compte, geste, 'file') }; }
  const confirmerSi = mode === 'brouillon' ? null : confirmer;
  if (typeof confirmerSi === 'function') { let oui = false; try { oui = await confirmerSi(ok.length); } catch (_) { oui = false; } if (!oui) return { ok: false, n: 0, refusees: 0, annule: true }; }
  let n = 0;
  const parArticle = [];   // (17 déc., republier-simple) l'issue de CHAQUE annonce et SA commande : la feuille suit chacune
  for (const a of ok) {
    const pl = planDe(a);
    const r = await envoyerGeste({ site: 'vinted', compte: String(a.compte), geste: gesteDe(a), distGeste: 'republier', args: { id: String(a.id), ...(avecMode ? { mode } : {}), ...(pl ? { photos: pl } : {}), ...(opts ? { options: opts } : {}) }, confirme: true, num: a.num || '' });
    if (r.ok) n++;
    parArticle.push({ compte: String(a.compte), id: String(a.id), ok: !!r.ok, cmd: r.id || '', raison: r.raison || '' });
  }
  return { ok: n > 0, n, refusees: l0.length - ok.length, parArticle };
}

// (24 nov., lot agir-tout) UN geste par annonce, en série, chacun par la porte au nom du compte de SON annonce.
// `liste` : [{ site, compte, id, args, num?, avant? }]. Rend { n, refusees, deja, verdict } (verdict du premier refus).
// (11 déc., recherche-historique) + `parArticle` : l'issue de CHAQUE article ({ cle, ...issue de `envoyerGeste` }), dans
// l'ordre — l'écran la suit article par article (`IssueOuSuivi` : « fait » seulement relu par l'extension, refusé + raison,
// pas sûr). `cle` : celle que l'appelant a donnée (sinon site:compte:id). Chaque article passe par `envoyerGeste`, donc
// par la porte : aucun n'est déposé sans elle.
export const cleArticleSerie = (a) => String(a && a.cle != null ? a.cle : [a && a.site || 'vinted', a && a.compte, a && a.id].join(':'));
export async function envoyerSerie(geste, distGeste, liste) {
  let n = 0, refusees = 0, deja = 0, verdict = null;
  const parArticle = [];
  // §3 : une suppression ne part JAMAIS en série (son clic, une annonce à la fois) — rien n'est déposé (la même liste que
  // `GESTES_JAMAIS_EN_SERIE`, src/agir/issueSerie.js, gardée ici en clair : porte.js est au démarrage).
  if (geste === 'supprimer' || distGeste === 'supprimer') return { n: 0, refusees: (Array.isArray(liste) ? liste : []).length, deja: 0, verdict: null, parArticle: (Array.isArray(liste) ? liste : []).map((a) => ({ cle: cleArticleSerie(a), ok: false, raison: 'jamais-en-serie' })) };
  // (19 déc.) Une série de plusieurs : UN lot, UNE notification à la fin (« 8 articles republiés, 1 refusé ») — api/_lib/distance-notif.js.
  const lot = (Array.isArray(liste) ? liste : []).length > 1 ? (Date.now().toString(36) + Math.random().toString(36).slice(2, 8)).replace(/[^a-z0-9]/g, '').slice(0, 20) : '';
  for (const a of Array.isArray(liste) ? liste : []) {
    const r = await envoyerGeste({ site: a.site || 'vinted', compte: String(a.compte || ''), geste, distGeste, args: a.args, num: a.num || '', avant: a.avant == null ? null : a.avant, lot });
    parArticle.push({ cle: cleArticleSerie(a), ...r });
    if (r.ok) n++; else if (r.raison === 'deja') deja++; else { refusees++; if (!verdict && r.verdict) verdict = r.verdict; }
  }
  return { n, refusees, deja, verdict, parArticle };
}

// (24 nov., lot agir-tout) UN geste lancé d'un écran qui avait le panneau : la FILE si la porte le permet pour CE compte
// (avec SA confirmation quand `confirmer` est donné), sinon l'ancien chemin `panneau()` (gardé lui aussi, il dit pourquoi).
// L'issue est DITE par l'app (`vrm:agir-dire`). Rend l'issue de `envoyerGeste`, ou { panneau: true }, ou { annule: true }.
export const dire = (texte) => { try { window.dispatchEvent(new CustomEvent('vrm:agir-dire', { detail: { texte } })); } catch (_) {} };
export async function agirOuPanneau({ site, compte, geste, distGeste, args, num = '', avant = null, confirmer = null, panneau = null, textes = {} }) {
  const v = agirMaintenant(site, compte, geste, 'file');
  if (!v.ok) { if (typeof panneau === 'function') { panneau(); return { panneau: true }; } return { ok: false, verdict: v }; }
  if (typeof confirmer === 'function') { let oui = false; try { oui = await confirmer(); } catch (_) { oui = false; } if (!oui) return { annule: true }; }
  const r = await envoyerGeste({ site, compte, geste, distGeste, args, num, avant, confirme: typeof confirmer === 'function' });
  if (textes && typeof textes.issue === 'function') { try { dire(textes.issue(r)); } catch (_) {} }
  return r;
}
