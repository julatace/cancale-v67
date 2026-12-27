// ════════════════════════════════════════════════════════════════════════════
//  « ENVOYER LA FACTURE À L'ACHETEUR » — la règle (29 nov., lot factures-acheteur)
// ════════════════════════════════════════════════════════════════════════════
// Julien (29 nov.) : « je veux qu'à côté de la vente on puisse appuyer sur « Envoyer la facture à l'acheteur » ».
// Module PUR (aucun réseau, aucun DOM) : l'app (cellule de Ventes, fiche, écran Factures) et les audits l'exécutent.
//
// ── PAR QUEL CHEMIN ? (`cheminsEnvoi`) ───────────────────────────────────────
//   · « e-mail » : seulement à une adresse PROUVÉE (Vinted Pro : l'e-mail de vente de CETTE transaction,
//     src/facturePro/rattachement.js) — jamais une adresse devinée ni recopiée ;
//   · « conversation » : un LIEN signé (api/_lib/facture-lien.js) posé dans la conversation de la vente, par le
//     panneau de l'extension (toute action de plateforme s'y fait, CLAUDE.md §3) — toujours SON toucher ;
//   · « PDF » : télécharger ou partager, toujours possible pour une pièce émise.
// ⚠️ Régime de TVA absent ⇒ AUCUNE facture, aucun envoi, et c'est DIT (jamais deviné : la mention 293 B ou la TVA
//    en dépendent). La fiche incomplète ⇒ le manque nommé et son geste.
//
// ── L'ÉTAT AFFICHÉ (`etatEnvoiFacture`) ─────────────────────────────────────
//   annulée (par un avoir) · envoyée le … (e-mail, PREUVE : la réponse du serveur d'envoi) · envoi incertain ·
//   en cours · échec : la raison + le geste · lien ouvert le … (PREUVE : l'ouverture notée par le serveur) ·
//   lien prêt · émise, pas envoyée · à faire. Jamais « envoyée » sans preuve.
//
// ── LA COUVERTURE (`couvertureFactures`) ────────────────────────────────────
//   « N factures sur M ventes Pro du mois » : M = les ventes Pro du mois (identité : n° de la plateforme), N = celles
//   qui ont une facture émise ; les manques NOMMÉS. Un total partiel ne se présente jamais comme complet.
import { REGIMES_TVA, manquantsVendeur, jourParis, emailValide } from './regle.js';
import { messagePiece } from './messageConversation.js';

const txt = (v) => String(v == null ? '' : v).trim();

// L'identité de la pièce d'une vente (§5 : le n° de la plateforme, jamais un titre).
export function idPieceVente(site, ref) {
  const r = txt(ref).replace(/[^0-9A-Za-z-]/g, '');
  if (!r) return '';
  if (site === 'vinted') return /^\d{4,20}$/.test(r) ? `email_invoice_tx${r}` : '';
  const p = { leboncoin: 'lbc', ebay: 'ebay', vestiaire: 'vc' }[site];
  return p ? `email_invoice_${p}${r}` : '';
}
export const idAvoirDe = (idPiece) => (/^email_invoice_tx/.test(idPiece) ? idPiece.replace(/^email_invoice_tx/, 'email_invoice_av') : idPiece ? idPiece.replace(/^email_invoice_/, 'email_invoice_av') : '');

// Le régime de TVA est-il CHOISI ? (jamais deviné : '' ou inconnu ⇒ non)
export const regimeChoisi = (cfg) => !!(cfg && REGIMES_TVA.some((r) => r.v === cfg.tva_regime));

// Ce qui empêche TOUTE facture (avant même de regarder la vente) : null = rien.
// { code, champ, texte } — le texte dit le geste.
export function bloqueFacture(cfg) {
  if (cfg === undefined) return { code: 'lecture', champ: null, texte: '' };
  if (cfg === null) return { code: 'pas-su', champ: null, texte: 'Ta fiche « Ma facture » n’a pas pu être lue.' };
  if (!regimeChoisi(cfg)) return { code: 'regime', champ: 'tva_regime', texte: 'Pas de facture : ton régime de TVA n’est pas choisi.' };
  const m = manquantsVendeur(cfg);
  if (m.length) return { code: 'fiche', champ: m[0].champ, texte: `Pas de facture : il manque ${m.map((x) => x.l).join(', ')}.` };
  return null;
}

// ── (30 nov., lot facture-acheteur-pro-bouton) LE BOUTON « ENVOYER LA FACTURE » D'UNE VENTE PRO ───────────────────
// Julien (30 nov.) : « J'ai toujours pas le bouton pour les comptes pro pour envoyer la facture. Donc, fais ça bien. »
// Mesuré : sur une vente Pro, le bouton ne paraissait que si TOUT était prouvé ; sinon un « Pas prouvé » gris, sans
// geste (et la liste des ventes Vinted n'est plus relue depuis le 23 nov. ⇒ TOUTES les ventes Pro récentes étaient
// « Pas prouvé »). Et il n'existait ni dans « À envoyer » / « En route » (la fiche de la vente), ni dans la conversation.
// Désormais une vente d'un compte Pro a TOUJOURS le bouton ; ce que le toucher fait dépend de ce qui manque — jamais un
// envoi incomplet (le serveur refait la preuve et la fiche avant d'émettre, inchangé) :
//   'emise'       facture émise ⇒ son état (« Envoyée le … ») et « Revoir » (la feuille, sans rien renvoyer seul) ;
//   'manque'      « Ma facture » incomplète ⇒ le manque NOMMÉ (`champs`), le toucher ouvre la fiche sur le 1er champ ;
//   'pas-prouvee' l'acheteur n'est pas prouvé ⇒ la raison (`preuve` : son code), le toucher ouvre la feuille qui dit le geste ;
//   'pret'        tout est là ⇒ le toucher ouvre la feuille : aperçu, destinataire prouvé, puis SON « Envoyer ».
// `cfg` : la fiche (undefined = en lecture, null = pas lue) ; `preuve` : le résultat de `preuveAcheteur`.
// Les champs manquants, dans l'ordre où la fiche les demande ; l'e-mail du vendeur seulement quand VRM envoie (il est en
// copie et en « répondre à ») — envoyé depuis SA boîte, il n'en a pas besoin.
export function champsManquantsFacture(cfg) {
  if (!cfg || typeof cfg !== 'object') return [];
  const out = manquantsVendeur(cfg).map((m) => m.champ);
  if (cfg.envoiPar !== 'boite' && !emailValide(cfg.email)) out.push('email');
  return [...new Set(out)];
}
// (27 déc., Julien : « il n'y a pas la moindre trace d'une vente, pourquoi il me dit d'envoyer la facture ? ») UNE VENTE, ou RIEN : la rangée
// « Facture » n'existe, sur AUCUN écran, que pour une vente PROUVÉE. Preuves, par SON n° de transaction seulement (§5) :
//   · une facture déjà émise (elle se revoit toujours, même si la vente est annulée depuis) ;
//   · la liste des ventes la porte, avec un état ; annulée, retour, remboursée… ⇒ non, même si un e-mail ou la transaction disaient oui avant ;
//   · l'e-mail de vente que Vinted a envoyé pour CE n° ;
//   · la transaction ou la conversation à un état PAYÉ, côté vendeur (200 à 499 : ni un simple message, 1, ni une annulation, 500 et plus).
// Une offre acceptée n'est PAS une vente : rien n'est payé. « Pas su » ⇒ rien. `classer` : la règle d'état de l'app (`classifyOrderStatus`).
export function venteProuveePourFacture({ tx, emise = false, commandes = [], mails = [], transactions = [], etatVinted = null, classer = null } = {}) {
  if (emise) return true;
  const t = txt(tx); if (!t) return false;
  const c = (Array.isArray(commandes) ? commandes : []).filter((x) => x && txt(x.transaction_id) === t && txt(x.status));
  const annulee = (x) => (typeof classer === 'function' ? classer(x.status) === 'cancelled' : /annul|cancel|refus|rembours|retour|suspend|[ée]chou/i.test(txt(x.status)));
  if (c.length) return !c.some(annulee);
  const L = (Array.isArray(transactions) ? transactions : []).filter((x) => x && txt(x.transaction_id) === t).map((x) => ({ cote: txt(x.cote), n: Number(x.statut) }));
  if (etatVinted && typeof etatVinted === 'object') L.push({ cote: txt(etatVinted.cote), n: Number(etatVinted.statut) });
  if (L.some((x) => x.cote === 'buyer' || x.n >= 500)) return false;
  if ((Array.isArray(mails) ? mails : []).some((m) => m && txt(m.transaction) === t)) return true;
  return L.some((x) => x.cote === 'seller' && x.n >= 200 && x.n < 500);
}
export function boutonFactureVente({ cfg, emise = false, preuve = null } = {}) {
  if (emise) return { cle: 'emise' };
  if (cfg === undefined) return { cle: 'lecture' };
  if (cfg === null) return { cle: 'pas-su' };
  const champs = champsManquantsFacture(cfg);
  if (champs.length) return { cle: 'manque', champs, champ: champs[0] };
  if (!preuve || !preuve.prouve) return { cle: 'pas-prouvee', preuve: (preuve && preuve.code) || 'inconnu' };
  return { cle: 'pret' };
}

// (30 nov.) « À envoyer » en tête de Factures : le geste de série ne compte QUE ce qui peut vraiment partir — acheteur
// prouvé (`a-envoyer`), fiche complète (`champs` vide), envoi possible (`bloque` null). Les refus de preuve sont rangés par
// code (« 12 · Vinted n'a rien transmis »), dits UNE fois en tête (§7 : une même phrase sur chaque ligne est UNE phrase).
// `liste` : `listeAEnvoyer` (src/facturePro/registre.js). Rend { envoyables: [tx], prets, groupes: [{ code, n }] }.
export function resumeAEnvoyer(liste, { champs = [], bloque = null } = {}) {
  const L = (Array.isArray(liste) ? liste : []).filter(Boolean);
  const prets = L.filter((x) => x.etat === 'a-envoyer');
  const ferme = (Array.isArray(champs) && champs.length > 0) || !!bloque;
  const g = new Map();
  for (const x of L) if (x.etat === 'pas-prouvee') { const c = txt(x.code) || 'autre'; g.set(c, (g.get(c) || 0) + 1); }
  return { envoyables: ferme ? [] : prets.map((x) => String(x.tx)), prets: prets.length,
    groupes: [...g].map(([code, n]) => ({ code, n })).sort((a, b) => b.n - a.n || a.code.localeCompare(b.code)) };
}

// Les chemins d'envoi d'une pièce. `piece` : { emise, annuleePar } ; `emailProuve` : l'adresse prouvée (ou '') ;
// `conversation` : l'identifiant de la conversation de la vente (ou '') ; `site`.
export function cheminsEnvoi({ site = 'vinted', piece = null, emailProuve = '', conversation = '', cfg } = {}) {
  const b = bloqueFacture(cfg);
  if (b && b.code !== 'lecture') return { bloque: b, chemins: [] };
  const emise = !!(piece && piece.emise);
  const annulee = !!(piece && piece.annuleePar);
  const out = [];
  out.push(emailValide(emailProuve) && site === 'vinted'
    ? { cle: 'email', ok: !annulee, raison: annulee ? 'facture annulée par un avoir' : '' }
    : { cle: 'email', ok: false, raison: site === 'vinted' ? 'aucune adresse e-mail prouvée pour cet acheteur' : `${NOMS[site] || site} ne donne pas l’e-mail de l’acheteur` });
  out.push(site === 'ebay'
    ? { cle: 'conversation', ok: !annulee, raison: annulee ? 'facture annulée par un avoir' : '', ebay: true, emettreDabord: !emise }
    : { cle: 'conversation', ok: !annulee, raison: annulee ? 'facture annulée par un avoir' : '', conversation: txt(conversation), emettreDabord: !emise });
  out.push({ cle: 'pdf', ok: emise, raison: emise ? '' : 'pas encore émise' });
  return { bloque: null, chemins: out };
}
const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire' };

// L'état à dire d'une pièce. `f` : la ligne projetée (`emiseLe`, `numero`, `envoi`, `annuleePar`) ; `vue` : l'ouverture
// notée de son lien ({ n, premiere, derniere }) ; `lien` : { exp } s'il existe.
export function etatEnvoiFacture(f, { avoir = null, vue = null, lien = null } = {}) {
  if (!f || !f.emiseLe) return { cle: 'a-faire' };
  if ((avoir && avoir.emiseLe) || txt(f.annuleePar)) return { cle: 'annulee', numero: txt((avoir && avoir.numero) || f.annuleePar) };
  const e = f.envoi && typeof f.envoi === 'object' ? f.envoi : null;
  if (e && e.etat === 'envoyee') return { cle: 'envoyee', le: e.at || null, via: e.via || '', auto: !!e.auto };
  if (e && e.etat === 'incertaine') return { cle: 'incertaine', le: e.at || null, raison: txt(e.message) || 'la réponse du serveur d’envoi n’est pas arrivée', geste: 'verifier' };
  if (e && e.etat === 'en-cours') return { cle: 'en-cours', le: e.at || null };
  if (vue && Number(vue.n) > 0) return { cle: 'lien-ouvert', le: vue.premiere || vue.derniere || null, n: Number(vue.n) };
  if (e && e.etat === 'refusee') return { cle: 'echec', le: e.at || null, raison: txt(e.message) || 'l’envoi a été refusé', geste: 'renvoyer' };
  if (lien && lien.exp) return { cle: 'lien-pret', exp: lien.exp };
  return { cle: 'emise' };
}
// La phrase courte de l'état (français : l'app la passe par tr() avec ces clés — `fa.etat.<cle>`).
export const CLES_ETAT = ['a-faire', 'annulee', 'envoyee', 'incertaine', 'en-cours', 'lien-ouvert', 'echec', 'lien-pret', 'emise'];
export const AMBRE = new Set(['a-faire', 'incertaine', 'echec', 'emise', 'lien-pret']);

// Le message prêt pour la conversation. (29 nov., lot factures-acheteur-2) Le modèle est celui de SA fiche
// (`cfg.messageConv`, src/facturePro/messageConversation.js) — le même pour l'app, le panneau et l'envoi automatique ;
// sans fiche lue : le texte proposé, dans la langue de la FACTURE (français, ou anglais si la facture l'est).
// Un modèle refusé (variable inconnue) ou une variable vide rend '' : rien n'est proposé, jamais un texte brut.
export function texteConversation({ numero = '', lien = '', prenom = '', avoir = false, langue = 'fr', cfg = null, centimes = null } = {}) {
  const r = messagePiece(cfg || {}, { numero, lien, prenom, avoir, centimes, anglais: langue === 'en' });
  return r.texte || '';
}

// ── LA COUVERTURE DU MOIS ───────────────────────────────────────────────────
// `ventes` : [{ id (pièce attendue), t (ms de la vente) , titre }] (les ventes PRO, toutes plateformes) ;
// `pieces` : Map id → ligne projetée (`emiseLe`, `envoi`) ; `mois` : « 2026-11 » (heure de Paris).
const moisDe = (t) => { const j = jourParis(t); return j ? `${j.slice(6, 10)}-${j.slice(3, 5)}` : ''; };
export function couvertureFactures({ ventes = [], pieces = new Map(), mois = '' } = {}) {
  const duMois = (Array.isArray(ventes) ? ventes : []).filter((v) => v && v.id && Number.isFinite(v.t) && moisDe(v.t) === mois);
  const vus = new Set(); const liste = [];
  for (const v of duMois) { if (vus.has(v.id)) continue; vus.add(v.id); liste.push(v); }
  const avec = liste.filter((v) => { const f = pieces.get(v.id); return !!(f && f.emiseLe); });
  const envoyees = avec.filter((v) => { const f = pieces.get(v.id); return f.envoi && f.envoi.etat === 'envoyee'; });
  return { mois, m: liste.length, n: avec.length, envoyees: envoyees.length, manque: liste.filter((v) => !avec.includes(v)) };
}
export const moisParis = moisDe;

// ── LES FILTRES DE L'ÉCRAN FACTURES ─────────────────────────────────────────
export const FILTRES_FACTURES = ['toutes', 'envoyees', 'a-envoyer', 'echec', 'avoirs'];
export function filtrerPieces(lignes, filtre, { vues = {} } = {}) {
  const L = Array.isArray(lignes) ? lignes : [];
  if (filtre === 'avoirs') return L.filter((x) => x.avoir);
  if (filtre === 'toutes' || !filtre) return L;
  return L.filter((x) => {
    if (x.avoir) return false;
    const e = etatEnvoiFacture(x, { vue: vues[x.id] || null }).cle;
    if (filtre === 'envoyees') return e === 'envoyee' || e === 'lien-ouvert';
    if (filtre === 'echec') return e === 'echec' || e === 'incertaine';
    if (filtre === 'a-envoyer') return e === 'emise' || e === 'lien-pret';
    return true;
  });
}

// ── (14 déc., lot factures-simples) « LESQUELLES ONT DÉJÀ ÉTÉ ENVOYÉES ? » ──────────────────────────────────────
// Julien (14 déc.) : « Il faut qu'on puisse voir lesquels ont déjà été envoyés ». La date et l'heure d'envoi viennent
// SEULEMENT de la trace écrite par le serveur d'envoi (`envoi.etat === 'envoyee'` posé sur la réponse acceptée du
// serveur SMTP, ou sur l'identifiant du message rendu par la plateforme pour la conversation) — ou du journal `envois`
// qu'il allonge au même moment. Pas de trace, ou une date illisible ⇒ null : AUCUN état affiché (jamais deviné, jamais
// déduit d'un statut, d'un lien copié ou d'une date d'émission).
export function traceEnvoi(f) {
  if (!f || typeof f !== 'object') return null;
  const cands = [];
  if (f.envoi && typeof f.envoi === 'object' && f.envoi.etat === 'envoyee') cands.push(f.envoi);
  if (Array.isArray(f.envois)) for (const x of f.envois) if (x && typeof x === 'object' && x.etat === 'envoyee') cands.push(x);
  let best = null;
  for (const x of cands) { const t = Date.parse(x.at); if (Number.isFinite(t) && (!best || t > best.t)) best = { t, at: new Date(t).toISOString(), via: txt(x.via), auto: !!x.auto }; }
  return best;
}
// « 12 déc. » et « 14:32 », à l'heure de Paris, dans la langue de l'app (`loc`).
export function dateHeureEnvoi(trace, loc = 'fr-FR') {
  if (!trace || !Number.isFinite(trace.t)) return null;
  const d = new Date(trace.t);
  try {
    return { date: d.toLocaleDateString(loc, { day: 'numeric', month: 'short', year: new Date().getFullYear() === d.getFullYear() ? undefined : 'numeric', timeZone: 'Europe/Paris' }),
      heure: d.toLocaleTimeString(loc, { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }) };
  } catch (_) { return null; }
}
// Le rangement de l'écran Factures : 'envoyee' (une trace d'envoi, ou le lien ouvert par l'acheteur — preuve notée par
// le serveur) · 'a-envoyer' (émise et pas partie : émise, lien prêt, échec, incertaine) · 'autre' (annulée sans envoi,
// envoi en cours). `vue` : l'ouverture notée du lien, si elle est lue.
export const RANGS_ENVOI = ['a-envoyer', 'envoyees', 'toutes'];
export function rangEnvoi(f, { vue = null } = {}) {
  if (traceEnvoi(f)) return 'envoyee';
  const e = etatEnvoiFacture(f, { vue }).cle;
  if (e === 'lien-ouvert' || e === 'envoyee') return 'envoyee';
  if (e === 'emise' || e === 'lien-pret' || e === 'echec' || e === 'incertaine') return 'a-envoyer';
  return 'autre';
}
export function rangerParEnvoi(lignes, rang, { vues = {} } = {}) {
  const L = Array.isArray(lignes) ? lignes : [];
  if (rang === 'a-envoyer') return L.filter((x) => rangEnvoi(x, { vue: vues[x.id] || null }) === 'a-envoyer');
  if (rang === 'envoyees') return L.filter((x) => rangEnvoi(x, { vue: vues[x.id] || null }) === 'envoyee');
  return L;
}
