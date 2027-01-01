// ═══════════════════════════════════════════════════════════════════════════
// IMPORTER LES ACHATS VINTED D'UN AUTRE OUTIL (fichier CSV) — 3 déc. 2026
// ═══════════════════════════════════════════════════════════════════════════
// Ses COMPTES D'ACHAT ne sont connectés qu'à un outil multi-comptes tiers, qui sait
// « Exporter les commandes » en CSV (jusqu'à 70 colonnes, en-têtes en français OU en
// clés anglaises, virgule, décimales à point, dates ISO-8601). Ce module (PUR : aucune
// lecture, aucune écriture) transforme ce fichier en achats que VRM sait montrer
// (Achats, onglets, transporteur, n° de suivi, point relais, « à retirer »), relier,
// et dont le REÇU donne le prix d'achat (src/prixAchatRecu.js).
//
// LES RÈGLES (fixées, docs/passation/2026-12-03-import-achats-csv.md) :
//   • une ligne n'est gardée qu'avec SON identité Vinted : n° de transaction et/ou id
//     d'article ; sans elle ⇒ écartée et dite (jamais rapprochée par le titre) ;
//   • un montant en EUR : autre devise ⇒ écartée et dite (jamais convertie) ; devise
//     absente et aucun « € » dans le montant ⇒ « pas su » ⇒ écartée et dite ;
//   • « Rôle » = vendeur ⇒ c'est une VENTE, pas un achat : écartée et comptée à part ;
//   • dédoublonnage par n° de transaction, puis id d'article — JAMAIS par titre : deux
//     articles au même titre restent deux achats ; un réimport ne crée aucun doublon ;
//   • un réimport ne remplace jamais une donnée plus riche (une case vide ne vide rien ;
//     un statut plus avancé ne recule pas : un fichier plus ancien importé après) ;
//   • un achat déjà capté par l'extension GARDE tout ce qu'il a : l'import ne fait que
//     compléter ce qui lui manque (transporteur, n° de suivi, point) ;
//   • un lot (Nombre d'articles > 1) n'est jamais divisé : `_nbArticles` le dit, et la
//     règle du prix (lot ⇒ rien) le lit ;
//   • rien de l'autre personne : « Adressé à » (nom, adresse de livraison), pseudo du
//     vendeur, pays et état du compte ne sont PAS gardés. Le pseudo du COMPTE D'ACHAT
//     (le sien) l'est.
// ═══════════════════════════════════════════════════════════════════════════

import { etatKops, PHRASE_ETAT, plusFrais, porteEtat, phraseVintedDe, phraseAuPoint } from './kopsEtats.js';
export { porteEtat };

export const LIGNE_IMPORT = 'vrm_achats_importes';
export const VERSION_IMPORT = 1;
export const TAILLE_MAX_CSV = 20 * 1024 * 1024;   // 20 Mo
export const LIGNES_MAX_CSV = 50000;

// ── Les en-têtes : normalisés (minuscules, sans accents, sans ponctuation) ────────────
export const normEntete = (s) => String(s == null ? '' : s)
  .replace(/([a-z0-9])([A-Z])/g, '$1 $2')            // transactionId ⇒ transaction Id
  .toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();

// LA TABLE DE CORRESPONDANCE. Chaque champ : les libellés FR vus dans le dialogue
// d'export (3 déc.) et les clés anglaises probables (doc publique : identifiers,
// account, item, amounts, status, delivery, parcels, disputes, deadline, dates).
// `ignore: true` : reconnue pour être JAMAIS lue (données d'une autre personne, ou inutiles).
export const COLONNES = Object.freeze({
  commande:      { fr: ['id de commande', 'n de commande', 'numero de commande'], en: ['order id', 'id', 'order'] },
  transaction:   { fr: ['id de transaction', 'n de transaction', 'numero de transaction'], en: ['transaction id', 'transaction', 'vinted transaction id'] },
  conversation:  { fr: ['id de conversation'], en: ['conversation id', 'thread id'] },
  role:          { fr: ['role'], en: ['role', 'side', 'user role', 'user side'] },
  compte:        { fr: ['compte', 'pseudo du compte'], en: ['account', 'account name', 'account login', 'account username', 'login'] },
  compteId:      { fr: ['id du compte'], en: ['account id', 'vinted user id', 'user id'] },
  adresseA:      { fr: ['adresse a', 'adresse de livraison', 'destinataire'], en: ['addressed to', 'ship to', 'recipient', 'shipping address'], ignore: true },
  paysCompte:    { fr: ['pays du compte'], en: ['account country'], ignore: true },
  etatCompte:    { fr: ['etat du compte'], en: ['account status', 'account state'], ignore: true },
  vendeur:       { fr: ['vendeur', 'pseudo du vendeur', 'id du vendeur'], en: ['seller', 'seller login', 'seller id', 'seller name', 'counterparty'], ignore: true },
  article:       { fr: ['article'], en: ['item', 'item title', 'title'] },
  nbArticles:    { fr: ['nombre d articles'], en: ['item count', 'items count', 'number of items', 'quantity'] },
  titres:        { fr: ['titres des articles'], en: ['item titles', 'titles'] },
  tailles:       { fr: ['tailles', 'taille'], en: ['sizes', 'item sizes', 'size'] },
  itemIds:       { fr: ['id des articles', 'id de l article'], en: ['item ids', 'item id'] },
  prixArticles:  { fr: ['prix des articles'], en: ['item prices'] },
  photo:         { fr: ['url de la photo'], en: ['photo url', 'image url', 'thumbnail url', 'photo'] },
  prix:          { fr: ['prix'], en: ['price', 'amount'] },
  devise:        { fr: ['devise'], en: ['currency', 'currency code'] },
  protection:    { fr: ['frais de protection acheteur'], en: ['buyer protection fee', 'buyer protection', 'service fee'] },
  port:          { fr: ['frais de port', 'frais de livraison'], en: ['shipping fee', 'shipping price', 'shipping cost'] },
  total:         { fr: ['total', 'total paye', 'montant total', 'montant paye'], en: ['total', 'total paid', 'total amount', 'amount paid', 'total price'] },
  totalHT:       { fr: ['total hors taxes'], en: ['total excluding tax', 'total excl tax', 'subtotal'], ignore: true },
  statut:        { fr: ['statut'], en: ['status'] },
  statutCode:    { fr: ['statut vinted code', 'code statut vinted'], en: ['vinted status code', 'status code'] },
  // (7 déc.) l'export de son outil : « Statut (code) » = le code de statut de L'OUTIL (ex. ready_for_pickup), lu comme un groupe.
  codeStatut:    { fr: ['statut code', 'code du statut'], en: ['status key', 'status slug'] },
  etapeCode:     { fr: ['etape code', 'code etape'], en: ['step code', 'stage code'] },
  etape:         { fr: ['etape'], en: ['step', 'stage'] },
  cycle:         { fr: ['cycle de vie'], en: ['lifecycle', 'life cycle'] },
  groupe:        { fr: ['groupe de statut'], en: ['status group'] },
  formulation:   { fr: ['formulation de vinted'], en: ['vinted wording', 'vinted status text', 'status title', 'vinted message'] },
  statutAcheteur:{ fr: ['statut cote acheteur'], en: ['buyer status', 'buyer side status'] },
  livraisonDe:   { fr: ['livraison estimee de'], en: ['estimated delivery from'], ignore: true },
  livraisonA:    { fr: ['livraison estimee a'], en: ['estimated delivery to'], ignore: true },
  expediee:      { fr: ['expediee le'], en: ['shipped at', 'shipped on'] },
  disponible:    { fr: ['disponible le'], en: ['available at', 'available for pickup at', 'ready for pickup at'] },
  livree:        { fr: ['livree le'], en: ['delivered at', 'delivered on'] },
  depuisCode:    { fr: ['expedie depuis code'], en: ['shipped from code'], ignore: true },
  depuis:        { fr: ['expedie depuis'], en: ['shipped from'], ignore: true },
  transporteur:  { fr: ['transporteur'], en: ['carrier', 'carrier name', 'shipping carrier'] },
  suivi:         { fr: ['numero de suivi', 'n de suivi'], en: ['tracking number', 'tracking code', 'tracking'] },
  point:         { fr: ['point relais', 'nom du point relais'], en: ['pickup point', 'pickup point name', 'relay point'] },
  adressePoint:  { fr: ['adresse du point relais'], en: ['pickup point address', 'relay point address'] },
  codeRetrait:   { fr: ['code de retrait'], en: ['pickup code', 'collection code'] },
  limite:        { fr: ['date limite', 'a retirer avant le', 'retirer avant le', 'date limite de retrait'], en: ['deadline', 'pickup deadline', 'due at', 'deadline at'] },
  commandee:     { fr: ['commandee le', 'date de commande'], en: ['ordered at', 'order date', 'created at', 'ordered on'] },
});
export const CHAMPS_CSV = Object.freeze(Object.keys(COLONNES));
// Les colonnes dont l'absence se DIT (l'import marche sans, mais montre moins).
export const COLONNES_UTILES = Object.freeze(['transaction', 'itemIds', 'role', 'compte', 'article', 'nbArticles', 'prix', 'devise', 'statut', 'formulation', 'transporteur', 'suivi', 'point', 'commandee']);

const INDEX_ENTETES = (() => {
  const m = new Map();
  for (const [champ, d] of Object.entries(COLONNES)) for (const l of [...d.fr, ...d.en]) { const k = normEntete(l); if (!m.has(k)) m.set(k, champ); }
  return m;
})();
export const champDeEntete = (h) => INDEX_ENTETES.get(normEntete(h)) || '';

// entetes ⇒ { index: { champ: n° de colonne }, inconnues: [libellés], manquantes: [champs utiles absents], suffisant, raison }
export function reconnaitreEntetes(entetes) {
  const index = {}; const inconnues = [];
  (Array.isArray(entetes) ? entetes : []).forEach((h, i) => {
    const c = champDeEntete(h);
    if (!c) { if (String(h || '').trim()) inconnues.push(String(h).trim()); return; }
    if (!(c in index)) index[c] = i;
  });
  const manquantes = COLONNES_UTILES.filter((c) => !(c in index));
  const aIdentite = 'transaction' in index || 'itemIds' in index;
  const aMontant = 'prix' in index || 'total' in index;
  const raison = !aIdentite ? 'identite' : !aMontant ? 'montant' : '';
  return { index, inconnues, manquantes, suffisant: !raison, raison };
}

// ── Le CSV ─────────────────────────────────────────────────────────────────────────
export function decoderCsv(octets) {
  const u = octets instanceof Uint8Array ? octets : new Uint8Array(octets || []);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(u).replace(/^﻿/, ''); } catch (_) {}
  let t = ''; for (let i = 0; i < u.length; i++) t += String.fromCharCode(u[i]);
  return t;
}
const separateurDe = (ligne) => {
  let best = ',', n = -1;
  for (const s of [',', ';', '\t']) { let c = 0, q = false; for (const ch of ligne) { if (ch === '"') q = !q; else if (!q && ch === s) c++; } if (c > n) { n = c; best = s; } }
  return best;
};
export function lireCsvAchats(texte) {
  const t = String(texte == null ? '' : texte).replace(/^﻿/, '');
  const sep = separateurDe(t.split(/\r?\n/).find((l) => l.trim()) || '');
  const rows = []; let row = [], cel = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { cel += '"'; i++; } else q = false; } else cel += ch; }
    else if (ch === '"' && cel === '') q = true;
    else if (ch === sep) { row.push(cel); cel = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(cel); cel = ''; rows.push(row); row = []; if (rows.length > LIGNES_MAX_CSV + 1) break; }
    else cel += ch;
  }
  if (cel !== '' || row.length) { row.push(cel); rows.push(row); }
  return rows.map((r) => r.map((c) => c.trim())).filter((r) => r.some((c) => c !== ''));
}

// ── Les valeurs ────────────────────────────────────────────────────────────────────
const propre = (v, max = 200) => String(v == null ? '' : v).replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
const liste = (v) => propre(v, 4000).split(/\s*[|;,]\s*/).map((x) => x.trim()).filter(Boolean);
export const txDeCsv = (v) => { const t = propre(v, 40).replace(/\.0+$/, ''); return /^\d{5,20}$/.test(t) ? t : ''; };
const idArticle = (v) => { const t = String(v).trim().replace(/\.0+$/, ''); return /^\d{4,20}$/.test(t) ? t : ''; };
// Un montant : centimes (entier), ou null (vide / illisible). « 12.50 », « 12,50 », « 12.50 € », « €12.50 ».
export function centimesCsv(v) {
  let s = String(v == null ? '' : v).replace(/[\s  €]|eur(os?)?/gi, '');
  // (7 déc.) « Montants en dépense » (option de l'export de son outil) : « -25,63 » ⇒ la même somme (le signe dit le sens).
  s = s.replace(/^[-\u2212]/, '').replace(/^\((.*)\)$/, '$1');
  if (!s) return null;
  if (/^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(,\d{3})+\.\d{1,2}$/.test(s)) s = s.replace(/,/g, '');
  else s = s.replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const c = Math.round(Number(s) * 100);
  return Number.isSafeInteger(c) ? c : null;
}
// La devise d'une ligne : 'EUR', une autre (en majuscules), ou '' (pas dite).
export function deviseCsv(cellule, montants) {
  const d = propre(cellule, 12).toUpperCase();
  if (d) return d === '€' || d === 'EURO' || d === 'EUROS' ? 'EUR' : d;
  if ((montants || []).some((m) => /€|\beur\b/i.test(String(m || '')))) return 'EUR';
  if ((montants || []).some((m) => /[$£]|\b(usd|gbp|pln|czk|sek|huf|ron|dkk)\b/i.test(String(m || '')))) return 'AUTRE';
  return '';
}
// Une date ISO lue (AAAA-MM-JJ[THH:MM…]) ⇒ ISO normalisée ; JJ/MM/AAAA aussi ; sinon ''.
// (7 déc.) Une heure SANS fuseau, écrite par son outil (« 30/10/2026 15:04 »), est l'heure de PARIS (l'heure qu'il voit à
// l'écran) — jamais celle de la machine qui lit le fichier. Rend l'instant UTC (ms) ou NaN.
const PARIS = (() => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (_) { return null; } })();
function decalageParis(ms) {
  if (!PARIS) return 0;
  const p = {}; for (const x of PARIS.formatToParts(new Date(ms))) p[x.type] = x.value;
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - Math.floor(ms / 1000) * 1000;
}
export function heureParis(an, mois, jour, h = 0, mi = 0, se = 0) {
  const naif = Date.UTC(an, mois - 1, jour, h, mi, se);
  let ms = naif - decalageParis(naif);
  ms = naif - decalageParis(ms);          // au changement d'heure : le décalage de l'instant trouvé
  const v = new Date(naif);
  return v.getUTCDate() === jour && v.getUTCMonth() === mois - 1 ? ms : NaN;
}
export function dateCsv(v) {
  const s = propre(v, 40);
  if (!s) return '';
  let m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.exec(s);
  if (m) {
    // (10 déc.) Le jour doit EXISTER : « 2026-02-30 » était lu 2 mars (Date.parse déborde) — illisible, comme en JJ/MM/AAAA.
    { const j = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); if (+m[2] < 1 || +m[2] > 12 || j.getUTCDate() !== +m[3] || j.getUTCMonth() !== +m[2] - 1) return ''; }
    if (m[4] && !m[7]) { const ms = heureParis(+m[1], +m[2], +m[3], +m[4], +m[5], m[6] ? +m[6] : 0); return Number.isFinite(ms) ? new Date(ms).toISOString() : ''; }
    const ms = Date.parse(m[4] ? s.replace(' ', 'T') : `${m[1]}-${m[2]}-${m[3]}T12:00:00Z`); return Number.isFinite(ms) ? new Date(ms).toISOString() : '';
  }
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
  if (m) {
    if (!m[4]) { const d = new Date(Date.UTC(+m[3], +m[2] - 1, +m[1], 12, 0)); return d.getUTCDate() === +m[1] ? d.toISOString() : ''; }
    const ms = heureParis(+m[3], +m[2], +m[1], +m[4], +m[5], m[6] ? +m[6] : 0); return Number.isFinite(ms) ? new Date(ms).toISOString() : '';
  }
  return '';
}
const estVendeur = (v) => /^(vendeur|vendeuse|seller|sold|sale|vente)$/i.test(propre(v, 20));
const estAcheteur = (v) => /^(acheteur|acheteuse|buyer|bought|purchase|achat)$/i.test(propre(v, 20));

// ── Le statut : les mots de Vinted d'abord, sinon le groupe de l'autre outil ─────────
// Le texte posé dans `status` est lu par la règle d'Achats (`etapeAchat`, App.jsx) :
// chaque groupe est traduit vers une phrase que CETTE règle range dans le même onglet.
// « Litige » n'est traduit vers rien (un litige n'est pas un retour) ⇒ « À vérifier ».
const GROUPES = [
  [/^(preparation|en preparation|preparing|pending|paid|payee?|a envoyer|to ship|awaiting shipment)$/, 'Paiement validé'],
  [/^(en livraison|livraison|in delivery|shipping|shipped|in transit|en transit|en route|expediee?)$/, 'Commande expédiée'],
  [/^(a retirer|to pick up|to pickup|ready for pickup|pickup|available for pickup|au point relais)$/, 'Colis disponible au point relais'],
  [/^(a valider|to validate|delivered|livree?|to confirm)$/, 'Commande livrée'],
  [/^(terminees?|completed|complete|finished|done|finalisee?)$/, 'Commande finalisée'],
  [/^(annulees?|cancelled|canceled|refunded|remboursee?)$/, 'Commande annulée'],
  [/^(litige|litiges|dispute|disputed|in dispute)$/, 'Litige en cours'],
];
export function statutTexte(rec) {
  if (rec && rec.formulation) return rec.formulation;
  for (const brut of [rec && rec.groupe, rec && rec.statut, rec && rec.codeStatut, rec && rec.etape]) {
    const k = normEntete(brut);
    if (!k) continue;
    for (const [re, phrase] of GROUPES) if (re.test(k)) return phrase;
  }
  return propre((rec && (rec.statut || rec.groupe || rec.etape)) || '', 80);
}
// Le rang d'avancement d'un statut (pour ne jamais reculer à un réimport) : 0 inconnu,
// 1 payé, 2 en route, 3 à retirer, 4 livré, 4.5 litige (ouvert APRÈS la livraison : il fait
// avancer « livré », un vieux « livré » ne l'efface pas), 5 fini / annulé.
// (7 déc.) « valid » seul attrapait « Paiement validé » (rang 4 ⇒ l'achat ne pouvait plus
// avancer vers « à retirer ») : seul « à valider » veut dire « livré, à confirmer ».
export function rangStatut(texte) {
  const s = normEntete(texte);
  if (!s) return 0;
  if (/finalis|termin|complet|annul|cancel|rembours|refund/.test(s)) return 5;
  if (/litige|dispute/.test(s)) return 4.5;
  if (/paiement|payment/.test(s) && !/livr|deliver/.test(s)) return 1;
  if (/livr|deliver|a valider|to validate|to confirm/.test(s) && !/livraison/.test(s)) return 4;
  if (/disponible|a retirer|pick ?up|point relais|retrait/.test(s)) return 3;
  if (/expedi|transit|route|livraison|ship/.test(s)) return 2;
  if (/pay|prepar|attente|pending/.test(s)) return 1;
  return 0;
}

// ── Une ligne du fichier ⇒ un enregistrement, ou la raison de l'écarter ──────────────
// Rend { rec } · { ecartee: raison } · { vente: true }.
export const RAISONS = Object.freeze({ identite: 'sans-identite', devise: 'autre-devise', deviseInconnue: 'devise-inconnue', montant: 'sans-montant', vente: 'vente' });
export function lireLigneCsv(cellules, index) {
  const v = (c) => (c in index ? String(cellules[index[c]] == null ? '' : cellules[index[c]]) : '');
  if ('role' in index && estVendeur(v('role'))) return { vente: true };
  const tx = txDeCsv(v('transaction'));
  const items = [...new Set(liste(v('itemIds')).map(idArticle).filter(Boolean))];
  if (!tx && !items.length) return { ecartee: RAISONS.identite };
  const prixC = centimesCsv(v('prix')), totalC = centimesCsv(v('total'));
  const devise = deviseCsv(v('devise'), [v('prix'), v('total')]);
  if (devise && devise !== 'EUR') return { ecartee: RAISONS.devise, devise };
  if (!devise) return { ecartee: RAISONS.deviseInconnue };
  if (prixC == null && totalC == null) return { ecartee: RAISONS.montant };
  const nbLu = Number(propre(v('nbArticles'), 6));
  const titres = liste(v('titres'));
  const nb = Number.isInteger(nbLu) && nbLu > 0 ? nbLu : (items.length > 1 ? items.length : titres.length > 1 ? titres.length : 1);
  const tailles = liste(v('tailles')).map((x) => propre(x, 20)).filter(Boolean).slice(0, 20);
  const photo = /^https:\/\/[^\s"'<>]+$/i.test(propre(v('photo'), 600)) ? propre(v('photo'), 600) : '';
  const conv = (/^\d{5,20}$/.test(propre(v('conversation'), 30)) ? propre(v('conversation'), 30) : '');
  const role = 'role' in index ? (estAcheteur(v('role')) ? 'acheteur' : '') : '';
  const rec = {
    cle: tx ? 'tx:' + tx : 'item:' + items[0], tx, items,
    // Le compte d'ACHAT (le sien) : seulement si la ligne dit qu'il achète, ou si la colonne « Rôle » n'existe pas
    // (un export « Achats »). Son id Vinted, seulement des chiffres.
    compte: propre(v('compte'), 60), compteId: /^\d{1,20}$/.test(propre(v('compteId'), 24)) ? propre(v('compteId'), 24) : '',
    role,
    titre: propre(v('article'), 200) || (titres.length === 1 ? propre(titres[0], 200) : titres.length ? propre(titres.join(' + '), 200) : ''),
    tailles, photo, nb,
    // (10 déc., revue de logique) Un prix ou un total lu à 0 est un « on ne sait pas » (CLAUDE.md §5) : jamais posé comme
    // montant payé ; la ligne garde son identité et son montant est « à vérifier » (montré « — », comme un montant incertain).
    prixC: prixC === 0 ? null : prixC, totalC: totalC === 0 ? null : totalC, ...(prixC === 0 || totalC === 0 ? { montantIncertain: true } : {}),
    protectionC: centimesCsv(v('protection')), portC: centimesCsv(v('port')), devise: 'EUR',
    formulation: propre(v('formulation'), 160), statut: propre(v('statut'), 80), groupe: propre(v('groupe'), 60), etape: propre(v('etape'), 80), codeStatut: propre(v('codeStatut'), 60),
    // (7 déc.) « Statut Vinted (code) » : un code à 3 chiffres seulement (src/kopsEtats.js `etatDuCodeVinted`).
    statutCode: /^\d{3}$/.test(propre(v('statutCode'), 6)) ? Number(propre(v('statutCode'), 6)) : '',
    commandee: dateCsv(v('commandee')), expediee: dateCsv(v('expediee')), disponible: dateCsv(v('disponible')), livree: dateCsv(v('livree')), limite: dateCsv(v('limite')),
    transporteur: propre(v('transporteur'), 60), suivi: propre(v('suivi'), 40).replace(/\s+/g, '').toUpperCase(),
    point: propre(v('point'), 120), adressePoint: propre(v('adressePoint'), 200),
    codeRetrait: /^[A-Za-z0-9]{3,24}$/.test(propre(v('codeRetrait'), 30)) ? propre(v('codeRetrait'), 30) : '',
    conv,
  };
  for (const k of Object.keys(rec)) if (rec[k] === '' || rec[k] == null || (Array.isArray(rec[k]) && !rec[k].length)) delete rec[k];
  rec.cle = tx ? 'tx:' + tx : 'item:' + items[0];
  return { rec };
}

// ── Fusionner deux enregistrements de la MÊME identité (réimport, deux lignes) ───────
// Une case vide ne vide rien ; un statut moins avancé ne remplace pas un plus avancé ;
// les identités s'unissent ; la clé reste celle du n° de transaction dès qu'il est su.
const CHAMPS_STATUT = ['formulation', 'statut', 'groupe', 'etape', 'codeStatut', 'statutCode', 'etatLuLe'];
// (7 déc., Julien : « que achat annuler en cour etc soit capter que tout soit parfait ») Un achat de l'outil de ses comptes
// d'achat (`via`) ou daté de sa lecture (`etatLuLe`) : l'état le plus FRAIS gagne (src/kopsEtats.js `plusFrais`) — un
// annulé rétabli est remis, un « prêt à retirer » devenu « livré » avance ; les champs d'état passent EN BLOC (un vieux
// groupe ne reste jamais collé à un statut neuf). Les autres fichiers gardent la règle « un statut ne recule pas ».
export function fusionnerRec(ancien, neuf) {
  if (!ancien) return { ...neuf };
  if (!neuf) return { ...ancien };
  if (ancien.via || neuf.via || (ancien.etatLuLe && neuf.etatLuLe)) {
    const out = { ...ancien };
    const frais = plusFrais(ancien, neuf) === 'neuf';
    if (frais && porteEtat(neuf)) for (const k of CHAMPS_STATUT) delete out[k];
    for (const [k, val] of Object.entries(neuf)) {
      if (k === 'items' || val === '' || val == null) continue;
      if (CHAMPS_STATUT.includes(k) && !(frais && porteEtat(neuf))) { if (out[k] == null || out[k] === '') { if (!porteEtat(ancien)) out[k] = val; } continue; }
      out[k] = val;
    }
    if (ancien.via || neuf.via) out.via = ancien.via || neuf.via;
    const items = [...new Set([...(ancien.items || []), ...(neuf.items || [])])];
    if (items.length) out.items = items;
    out.tx = ancien.tx || neuf.tx || undefined;
    if (!out.tx) delete out.tx;
    out.cle = out.tx ? 'tx:' + out.tx : 'item:' + (out.items || [])[0];
    return out;
  }
  const out = { ...ancien };
  const recule = rangStatut(statutTexte(neuf)) < rangStatut(statutTexte(ancien));
  for (const [k, val] of Object.entries(neuf)) {
    if (k === 'items') continue;
    if (val === '' || val == null) continue;
    if (recule && CHAMPS_STATUT.includes(k)) continue;
    if (recule && ['expediee', 'disponible', 'livree'].includes(k) && ancien[k]) continue;
    out[k] = val;
  }
  const items = [...new Set([...(ancien.items || []), ...(neuf.items || [])])];
  if (items.length) out.items = items;
  out.tx = ancien.tx || neuf.tx || undefined;
  if (!out.tx) delete out.tx;
  out.cle = out.tx ? 'tx:' + out.tx : 'item:' + (out.items || [])[0];
  return out;
}

// Les identités d'un enregistrement / d'une commande captée.
export const identitesRec = (r) => [...(r && r.tx ? ['tx:' + r.tx] : []), ...((r && r.items) || []).map((i) => 'item:' + i)];
// Deux n° de transaction DIFFÉRENTS = deux achats, même pour le MÊME article (annulé, remis en vente, racheté) : l'article ne relie que si l'un des
// deux n'a pas de n°. Plusieurs achats possibles ⇒ `null` (ambigu : rien n'est relié) ; aucun ⇒ `undefined`.
export function indexAchats() {
  const parTx = new Map(), parArticle = new Map();   // article ⇒ Map(clé de l'achat ⇒ son n°, ou '')
  const txDe = (ids) => { const t = ids.find((x) => x.startsWith('tx:')); return t || ''; };
  return {
    poser(ids, cle, remplace) {
      const t = txDe(ids);
      if (remplace !== undefined && remplace !== cle) for (const m of parArticle.values()) m.delete(remplace);
      if (t) parTx.set(t, cle);
      for (const x of ids) { if (x === t) continue; if (!parArticle.has(x)) parArticle.set(x, new Map()); parArticle.get(x).set(cle, t); }
    },
    trouver(ids) {
      const t = txDe(ids); if (t && parTx.has(t)) return parTx.get(t);
      const vus = new Map(); for (const x of ids) if (x !== t) for (const [c, n] of parArticle.get(x) || []) if (!t || !n) vus.set(c, n);
      if (vus.size === 1) return [...vus.keys()][0];
      const sansNo = [...vus].filter(([, n]) => !n); if (!t && sansNo.length === 1) return sansNo[0][0];
      return vus.size ? null : undefined;
    },
  };
}
export function identitesCommande(o) {
  if (!o) return [];
  const ids = [];
  const tx = String(o.transaction_id == null ? '' : o.transaction_id);
  if (/^\d{5,20}$/.test(tx)) ids.push('tx:' + tx);
  for (const x of [o.item_id, o.item && o.item.id, ...(Array.isArray(o.items) ? o.items.map((i) => i && (i.id != null ? i.id : i.item_id)) : []), ...(Array.isArray(o.item_ids) ? o.item_ids : [])]) {
    const i = x == null ? '' : idArticle(x); if (i) ids.push('item:' + i);
  }
  return ids;
}

// ── L'aperçu du fichier : aucune écriture ─────────────────────────────────────────
// rows : [[en-têtes], …] ; existants : { [cle]: rec } (la ligne d'import relue) ;
// captes : les achats Vinted déjà captés (commandes) ou null (pas su ⇒ « déjà connus » non dit).
// Rend { entetes, recs: [rec fusionnés par identité], nouveaux, connus, maj, ecartees: { raison: n }, ventes, devises: [..] }.
export function apercuImportCsv({ rows, existants = {}, captes = null } = {}) {
  const R = Array.isArray(rows) ? rows : [];
  const entetes = reconnaitreEntetes(R[0] || []);
  const vide = { entetes, recs: [], nouveaux: 0, connus: 0, dejaImportes: 0, ecartees: {}, nEcartees: 0, ventes: 0, devises: [], lignes: Math.max(0, R.length - 1), capteSu: Array.isArray(captes) };
  if (!entetes.suffisant) return vide;
  const parId = indexAchats(); const recs = []; const ecartees = {}; let ventes = 0; const devises = new Set();
  for (const cellules of R.slice(1)) {
    const r = lireLigneCsv(cellules, entetes.index);
    if (r.vente) { ventes++; continue; }
    if (r.ecartee) { ecartees[r.ecartee] = (ecartees[r.ecartee] || 0) + 1; if (r.devise) devises.add(r.devise); continue; }
    // Deux lignes du MÊME achat (même n° de transaction, ou même article quand l'une n'a pas de n°) : une seule, fusionnée.
    const ids = identitesRec(r.rec);
    const deja = parId.trouver(ids);
    if (deja === null) { ecartees[RAISONS.identite] = (ecartees[RAISONS.identite] || 0) + 1; continue; }   // sans n°, et plusieurs achats de cet article
    if (deja !== undefined) { recs[deja] = fusionnerRec(recs[deja], r.rec); parId.poser(identitesRec(recs[deja]), deja); continue; }
    parId.poser(ids, recs.push(r.rec) - 1);
  }
  const idsCaptes = indexAchats(); if (Array.isArray(captes)) captes.forEach((o, i) => idsCaptes.poser(identitesCommande(o), i));
  const idsExistants = indexAchats(); for (const [cle, e] of Object.entries(existants || {})) idsExistants.poser(identitesRec(e), cle);
  let nouveaux = 0, connus = 0, dejaImportes = 0;
  for (const rec of recs) {
    const ids = identitesRec(rec);
    if (idsCaptes.trouver(ids) !== undefined) connus++;
    else if (idsExistants.trouver(ids) !== undefined) dejaImportes++;
    else nouveaux++;
  }
  const nEcartees = Object.values(ecartees).reduce((a, b) => a + b, 0);
  return { ...vide, recs, nouveaux, connus, dejaImportes, ecartees, nEcartees, ventes, devises: [...devises] };
}

// ── L'écriture : la ligne relue ⇒ la ligne à écrire (lire-fusionner-réécrire) ────────
// `actuel` : la donnée RELUE de `vrm_achats_importes` (`null` = la ligne n'existe pas ;
// l'appelant n'appelle jamais ceci sur une lecture ratée). Rend la nouvelle donnée, ou
// `undefined` si rien ne change.
export function donneesApresImport(actuel, recs, maintenant = new Date().toISOString()) {
  const base = actuel && typeof actuel === 'object' && actuel.achats && typeof actuel.achats === 'object' ? actuel : { v: VERSION_IMPORT, achats: {} };
  const achats = { ...base.achats };
  const idx = indexAchats(); for (const [cle, e] of Object.entries(achats)) idx.poser(identitesRec(e), cle);
  let change = 0;
  for (const rec of Array.isArray(recs) ? recs : []) {
    if (!rec || !identitesRec(rec).length) continue;
    const cleAncienne = idx.trouver(identitesRec(rec)); if (cleAncienne === null) continue;
    const ancien = cleAncienne ? achats[cleAncienne] : null;
    const { importeA: _ia, majA: _ma, ...ancienSans } = ancien || {};
    const fus = fusionnerRec(ancien ? ancienSans : null, rec);
    if (ancien && JSON.stringify(fus) === JSON.stringify(ancienSans)) continue;
    if (cleAncienne && cleAncienne !== fus.cle) delete achats[cleAncienne];
    achats[fus.cle] = { ...fus, importeA: (ancien && ancien.importeA) || maintenant, majA: maintenant };
    idx.poser(identitesRec(fus), fus.cle, cleAncienne);
    change++;
  }
  if (!change) return undefined;
  return { ...base, v: VERSION_IMPORT, achats, dernierImport: maintenant };
}

// ── Un enregistrement ⇒ une commande que l'écran Achats sait lire ────────────────────
// La forme d'une commande `my_orders` (transaction_id, title, price{amount,currency_code},
// status, date, photo, conversation_id) + `_importe`, `_suiviImporte`, `_nbArticles`.
const euros = (c) => (Number.isSafeInteger(c) ? (c / 100).toFixed(2) : null);
export function suiviDeRec(rec) {
  if (!rec) return null;
  const ek = rec.via ? etatKops(rec) : null;
  // (1er janv. 2027, lot kops-direct) + la phrase de Vinted quand l'outil ne dit qu'un groupe (« in_progress » + « Le colis est disponible au
  // point relais ») : sans elle, le colis au point n'avait ni preuve d'arrivée (« À vérifier ») ni lieu (« Lieu à confirmer »).
  const s = ek ? (ek.etat === 'retirer' || phraseAuPoint(phraseVintedDe(rec, ek)) ? PHRASE_ETAT.retirer : '') : statutTexte(rec);
  const aRetirer = rangStatut(s) === 3;
  const t = {
    suivi: rec.suivi || '', carrier: rec.transporteur || '',
    lieu: [rec.point, rec.adressePoint].filter(Boolean).join(', '),
    limite: aRetirer && rec.limite ? rec.limite.slice(0, 10) : '',
    code: aRetirer && rec.codeRetrait ? rec.codeRetrait : '',
    // (21 déc., ext. `kopstout`) le QR que l'outil donne (lien https ; l'écran ne le montre que s'il désigne CE colis, qrImage).
    ...(aRetirer && rec.qrRetrait ? { qrUrl: rec.qrRetrait } : {}),
    ...(rec.typePoint === 'consigne' ? { consigne: true } : {}),
    status: aRetirer ? 'available' : '',
    emailAt: aRetirer ? (rec.disponible || '') : '',
    importe: true,
  };
  return t.suivi || t.carrier || t.lieu || t.status ? t : null;
}
// ⚠️ (21 déc., Julien : un achat que Kops dit « prêt à retirer », sans e-mail du transporteur ⇒ « À retirer », pas « À vérifier »)
// L'état « au point » LU par l'outil sur CET achat (son `_suiviImporte`, relié par SON n° de transaction) est une preuve
// d'arrivée (§5). Rend le retrait dans la forme de `panel_colis_relais` ({ code, lieu, qr, transporteur, arriveLe }) + la
// date limite LUE par l'outil (`limiteOutil`, jamais estimée), ou null (pas « au point » chez l'outil).
export function relaisOutilDeAchat(o) {
  const t = o && o._suiviImporte;
  if (!t || !t.importe || t.status !== 'available') return null;
  const r = { source: 'outil' };
  if (t.code) r.code = String(t.code);
  if (t.lieu) r.lieu = String(t.lieu);
  if (t.qrUrl && /^https:\/\//i.test(String(t.qrUrl))) r.qr = String(t.qrUrl);
  if (t.carrier) r.transporteur = String(t.carrier);
  if (t.consigne) r.consigne = true;
  if (t.emailAt && !Number.isNaN(Date.parse(t.emailAt))) r.arriveLe = String(t.emailAt);
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(t.limite || ''))) r.limiteOutil = String(t.limite);
  return r;
}
// Le retrait lu dans la conversation Vinted (par SON n° de transaction) GAGNE champ par champ ; l'outil ne comble que le vide.
export function relaisAvecOutil(conv, outil) {
  if (!outil) return conv || null;
  if (!conv) return outil;
  const out = { ...outil };
  for (const [k, v] of Object.entries(conv)) if (v != null && v !== '') out[k] = v;
  if (conv.code) delete out.source;
  return out;
}
// (21 déc.) Le point d'UN enregistrement, dans la forme que `destinationAchat` lit (`outil`) ; rien sans nom ni adresse.
export function pointOutilDeRec(rec) {
  if (!rec || !(rec.point || rec.adressePoint || rec.ruePoint)) return null;
  if (rec.livraison === 'domicile' && !rec.point) return null;
  const o = { nom: rec.point || '', adresse: rec.adressePoint || '', source: 'outil' };
  if (rec.ruePoint) o.rue = rec.ruePoint; if (rec.cpPoint) o.cp = rec.cpPoint; if (rec.villePoint) o.ville = rec.villePoint;
  if (rec.typePoint) o.sorte = rec.typePoint; if (rec.idPoint) o.pointId = rec.idPoint; if (rec.horairesPoint) o.horaires = rec.horairesPoint;
  const tr = rec.transporteurPoint || rec.transporteur; if (tr) o.transporteur = tr;
  return o;
}
export function commandeDeRec(rec) {
  const tx = rec.tx || ('item-' + (rec.items || [])[0]);
  const amount = euros(rec.prixC != null ? rec.prixC : rec.totalC);
  // (7 déc.) Un achat de l'outil de ses comptes d'achat : son ÉTAT lu sur un champ machine (src/kopsEtats.js), dit dans
  // le vocabulaire des achats Vinted ; « inconnu » reste inconnu (onglet « À vérifier », la valeur brute montrée).
  const ek0 = rec.via ? etatKops(rec) : null;
  // (29 déc., lot kops-achats) Un état VAGUE de l'outil (« en cours ») avec la phrase de Vinted de CETTE commande : la phrase,
  // lue par les règles des achats Vinted — jamais « En cours » figé (src/kopsEtats.js `phraseVintedDe`).
  const phraseV = ek0 ? phraseVintedDe(rec, ek0) : '';
  const ek = phraseV ? null : ek0;
  const o = {
    transaction_id: tx, title: rec.titre || '', price: amount != null ? { amount, currency_code: 'EUR' } : null,
    status: phraseV || (ek && ek.etat ? (PHRASE_ETAT[ek.etat] || '') : statutTexte(rec)), date: rec.commandee || rec.importeA || '',
    _importe: true, _cleImport: rec.cle,
    _acc: { vinted_user_id: rec.compteId || 'import', login: rec.compte || '', importe: true },
  };
  if (rec.photo) o.photo = rec.photo;
  if (rec.conv) o.conversation_id = rec.conv;
  if (rec.items && rec.items.length) { o.item_id = rec.items[0]; o.item_ids = rec.items.slice(); }
  if (rec.nb > 1) { o._nbArticles = rec.nb; o.lot = true; }
  if (/finalis/i.test(o.status)) o.transaction_user_status = 'completed';
  const su = suiviDeRec(rec); if (su) o._suiviImporte = su;
  // (7 déc., ext. 5.577) Lu sur l'outil de ses comptes d'achat : « via Kops » ; « Dépassé » lu à l'écran.
  if (rec.via) { o._via = rec.via; o._acc.via = rec.via; }
  if (ek && ek.etat) { o._etatKops = ek.etat; o._etatSource = ek.source; if (ek.etat === 'inconnu') o._etatBrut = ek.brut; if (rec.etatLuLe) o._etatLuLe = rec.etatLuLe; }
  if (rec.depasse) o._depasse = true;
  // (21 déc., ext. `kopstout` — Julien : « on capte également les points relais ») LE POINT que l'outil donne pour CETTE
  // commande (par SON n° de transaction, jamais par ressemblance), en morceaux — la destination de l'achat (src/destinationAchat.js
  // `outil`) ; le mode de livraison, le vendeur (pseudo), et tout le reste que l'outil montre (`autres`, pour la fiche).
  const pt = pointOutilDeRec(rec); if (pt) o._pointOutil = pt;
  if (rec.livraison) o._livraison = rec.livraison;
  if (rec.vendeur) o._vendeur = rec.vendeur;
  if (rec.autres) o._outilAutres = rec.autres;
  if (rec.etapeSuivi) o._etapeSuivi = rec.etapeSuivi;
  // (30 déc., lot colisstats) la date « disponible au point » LUE par l'outil (gardée même après le retrait) : l'arrivée de CE colis.
  if (rec.disponible && Number.isFinite(Date.parse(rec.disponible))) o._disponibleLe = String(rec.disponible);
  if (rec.prevueLe) o._prevueLe = rec.prevueLe;
  // (7 déc., ext. 5.578) Les e-mails reliés par identité (src/achatsTiersEmails.js) : leurs lignes, le reçu de Vinted, le remboursement.
  if (Array.isArray(rec.emails) && rec.emails.length) o._emails = rec.emails.slice(0, 12);
  if (rec.recuVinted) o._recuVinted = rec.recuVinted;
  if (rec.rembourse) { o._rembourse = true; if (Number.isSafeInteger(rec.rembourseC)) o._rembourseC = rec.rembourseC; }
  if (rec.montantIncertain) {
    // Un montant incertain (nombre entier, devise pas dite, prix lu à l'écran) est MONTRÉ, jamais posé comme prix d'achat.
    o._montantIncertain = true; o._fraisImportesC = null;
    return o;
  }
  if (rec.totalC != null) o._totalImporteC = rec.totalC;
  else if (rec.prixC != null && (rec.protectionC != null || rec.portC != null)) {
    // « Prix » sans « Total » mais avec des frais à part : le reçu = prix + protection + port,
    // seulement si les deux frais sont lus (un frais manquant ⇒ rien de posé, jamais deviné).
    o._fraisImportesC = (rec.protectionC != null && rec.portC != null) ? rec.protectionC + rec.portC : null;
    if (o._fraisImportesC != null) o._totalImporteC = rec.prixC + o._fraisImportesC;
  }
  return o;
}

// ── Les achats montrés : captés + importés, sans doublon ─────────────────────────────
// captes : commandes captées (l'extension) ; importes : { [cle]: rec } (la ligne) ou null
// (pas su ⇒ captés seuls). exclus : Set de n° de transaction à ne jamais montrer (masqués,
// transferts entre ses comptes). Un achat déjà capté GARDE tout : il reçoit seulement
// `_suiviImporte` s'il n'a pas déjà ce que l'import sait (complété, jamais remplacé).
// (21 déc., lot `vente-achat-kops`) `liensKops` : { clé Kops → n° de transaction } posés par SON toucher dans l'onglet Achats
// de l'extension (src/venteAchatKops.js `liensKopsDeLignes`). Un achat Kops sans identité commune avec un achat Vinted capté,
// mais relié par lui à CETTE transaction, est le MÊME achat : il complète l'achat Vinted (jamais ne le remplace) et n'apparaît
// qu'une fois. Jamais par titre ni ressemblance (§5). Un achat Vinted qui porte Kops est marqué `_kopsCle` / `_kopsPar`.
export function fusionAchatsImportes(captes, importes, { exclus = null, liensKops = null } = {}) {
  const C = Array.isArray(captes) ? captes : [];
  const recs = importes && typeof importes === 'object' ? Object.values(importes).filter((r) => r && identitesRec(r).length) : [];
  // (6 déc.) TOUJOURS un nouveau tableau : les appelants vident le leur (`out.length = 0`) puis y versent le résultat —
  // rendre le même tableau effaçait TOUS les achats captés quand aucun achat n'était importé.
  if (!recs.length) return C.slice();
  const parId = indexAchats(); C.forEach((o, i) => { parId.poser(identitesCommande(o), i); });
  const out = C.slice(); const ajoutes = [];
  const parTxLie = new Map(); C.forEach((o, i) => { const t = String(o && o.transaction_id != null ? o.transaction_id : ''); if (/^\d{4,20}$/.test(t) && !parTxLie.has(t)) parTxLie.set(t, i); });
  for (const rec of recs) {
    let i = parId.trouver(identitesRec(rec)); if (i === null) continue;   // déjà là deux fois : on ne sait pas lequel il complète
    let par = i != null ? 'identite' : '';
    if (i == null && liensKops && rec.cle && Object.prototype.hasOwnProperty.call(liensKops, rec.cle)) { const j = parTxLie.get(String(liensKops[rec.cle])); if (j != null) { i = j; par = 'toi'; } }
    if (i != null) {
      if (rec.via === 'kops' && !out[i]._kopsCle) out[i] = { ...out[i], _kopsCle: String(rec.cle), _kopsPar: par };
      const su = suiviDeRec(rec);
      if (su && !out[i]._suiviImporte) out[i] = { ...out[i], _suiviImporte: su, _completeParImport: true };
      // (21 déc.) Le point de l'outil pour la MÊME transaction complète (jamais ne remplace) la commande captée.
      const pt = pointOutilDeRec(rec); if (pt && !out[i]._pointOutil) out[i] = { ...out[i], _pointOutil: pt };
      continue;
    }
    if (rec.tx && exclus && exclus.has(String(rec.tx))) continue;
    ajoutes.push(commandeDeRec(rec));
  }
  if (!ajoutes.length) return out;
  return [...out, ...ajoutes].sort((a, b) => (Date.parse(b.date || '') || 0) - (Date.parse(a.date || '') || 0));
}

// Le reçu d'un achat importé : le TOTAL payé de CET achat (« Total »), sinon « Prix » —
// la ventilation que la règle du prix (`prixDuRecu`) sait lire. Jamais pour un lot
// (la règle le refuse d'elle-même : `lot` vrai). Autre devise : la ligne n'existe pas.
export function ventilationImport(o) {
  if (!o || !o._importe) return null;
  // (7 déc.) Sans « Total », « Prix » n'est le reçu que si le fichier ne dit AUCUN frais à part :
  // une colonne de protection ou de port remplie ⇒ « Prix » est l'article seul (src/prixAchatRecu.js :
  // jamais posé). Le total se recompose alors seulement si les DEUX frais sont lus.
  // (29 déc., revue vinted-achats n° 3) Un fichier SANS colonne de frais ne prouve pas qu'il n'y en a pas (sur Vinted l'acheteur paie
  // toujours la protection, en général le port) : sans « Total » lu (ou les deux frais lus, recomposés en total à l'import), AUCUN reçu
  // « juste » — « Prix » reste l'article seul, proposé sur SON clic, jamais posé tout seul.
  const c = Number.isSafeInteger(o._totalImporteC) ? o._totalImporteC : null;
  if (!Number.isSafeInteger(c) || c <= 0) return null;
  return { trouve: true, somme: 'juste', paye: c, total: c, source: 'import' };
}

// (7 déc.) L'export de son outil de comptes d'achat se nomme « kops-purchases-<onglet>-AAAA-MM-JJ(.csv) » : ses achats
// portent l'étiquette « via Kops » (montrée, jamais une identité ni un critère de rapprochement).
// La date de LECTURE d'un fichier « kops-purchases-<onglet>-AAAA-MM-JJ » : la fin de ce jour (heure de Paris), jamais
// après l'import ; sans date dans le nom ⇒ l'heure de l'import.
export function luLeDuFichier(nom, maintenant = new Date().toISOString()) {
  const m = /(\d{4})-(\d{2})-(\d{2})(?:\.csv)?$/i.exec(String(nom || '').split(/[\\/]/).pop());
  const imp = Date.parse(maintenant);
  if (!m) return new Date(imp).toISOString();
  const fin = heureParis(Number(m[1]), Number(m[2]), Number(m[3]), 23, 59, 59);
  return new Date(Number.isFinite(fin) ? Math.min(fin, imp) : imp).toISOString();
}
export const viaDuFichier = (nom) => (/^kops-purchases/i.test(String(nom || '').split(/[\\/]/).pop()) ? 'kops' : '');
