// ═══════════════════════════════════════════════════════════════════════════
// « LES MÊMES NOTIFS QUE VINTED » — LE FLUX DE NOTIFICATIONS DE VINTED, EN NOTIFICATIONS VRM (22 déc. 2026, finitions-22dec)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « faire les mêmes notifs que Vinted » ; « tout ce qui arrive dans Vinted et qui est capté par l'extension doit
// être notifié ; on se base sur les mails si l'extension est éteinte » ; « pas besoin d'être identique, mais sobres, claires ».
//
// LA SOURCE : la ligne `harvest_{uid}_notifications` que l'extension capte déjà (vinted-sync-extension/background.js,
// `RE_FILE_CAPTURE`, `storeHarvest(…,'notifications')`) : `payload.notifications[]` = { id, entry_type, subject_id, user_id,
// link, body, updated_at, is_read, photo… }. MESURÉ le 22 déc. sur la vraie base (lecture seule, formes et comptes
// seulement, rien recopié) : entry_type 20 · 30 · 40 · 50 · 200 · 290 · 295 · 300. Le TYPE se lit sur `entry_type`
// (champ machine), jamais sur le texte ; le texte de Vinted ne sert qu'au CONTENU (repris, nettoyé).
// Ventes, offres, messages, colis, argent ne passent PAS par ce flux (Vinted les range dans les transactions et la
// messagerie) : ils ont déjà leur notification (api/_lib/push-capte.js et les autres voies) ; le CATALOGUE ci-dessous
// dit, format par format, quelle voie et quel champ machine les déclenchent.
//
// LES GARDES : une notification par identité (l'`id` de la notification Vinted ; un favori : article + membre) ;
// la PREMIÈRE lecture d'un compte ne sonne jamais (l'historique) ; un type coupé ⇒ rien ; ÉTEINT par défaut ;
// « évaluation à laisser » (290/295) est REFUSÉ (rappel des évaluations, refusé le 11 oct.) : jamais, pas même un
// interrupteur ; les favoris : un RÉSUMÉ par heure au plus. Aucun logo ni nom de Vinted comme expéditeur.
//
// L'ÉCRITURE (Julien, 22 déc. : « sobres, claires ») : UNE phrase, celle de l'événement ; aucun emoji ni « ! » ajouté
// (ceux du texte de l'autre restent), aucun conseil, aucun reproche ; les ajouts de VRM en suffixe court et seulement
// utiles : « · compte X » (plusieurs comptes), « · N°123 » (N° connu) ; la ligne tient sur deux lignes d'iPhone
// (CORPS_MAX). Les mots de Vinted : porte-monnaie, point relais, bordereau. Tenu par scripts/audit-vinted-flux.cjs.
// Module PUR (aucune lecture, aucune écriture, `maintenant` passé).
// ═══════════════════════════════════════════════════════════════════════════

// ── LES TYPES DU FLUX (champ machine `entry_type`) ─────────────────────────
export const TYPES_FLUX = Object.freeze({
  20: { type: 'favoriRecu', groupe: 'heure' },   // « {pseudo} a ajouté ton article {titre} à ses favoris »
  30: { type: 'abonne' },                        // « {pseudo} s'est abonné à ton profil »
  40: { type: 'suiviEnLigne' },                  // « {pseudo} vient de mettre en ligne {titre} »
  50: { type: 'baisseFavori' },                  // « Le prix de l'article {titre} a été réduit de {a} à {b} »
  200: { type: 'evaluation' },                   // « {pseudo} t'a laissé une évaluation ! »
  300: { type: 'favoriVendu' },                  // « Ton article favori {titre} a été vendu »
});
export const TYPES_REFUSES = Object.freeze({ 290: 'evaluationALaisser', 295: 'evaluationALaisser' });   // 11 oct. : refusé
export const TYPES_VRM = Object.freeze(['favoriRecu', 'abonne', 'suiviEnLigne', 'baisseFavori', 'evaluation', 'favoriVendu']);
export const CAT_FLUX = 'vintedflux';             // famille « Messages » (notif-textes.js)
export const MEMO_FLUX = 'vrm_vinted_flux_vu';    // { comptes: { [uid]: { ids, lu, favorisAt, attente } } }
export const IDS_MAX = 600;
export const HEURE_MS = 3600e3;
export const CORPS_MAX = 90;                      // deux lignes d'iPhone (la règle de api/_lib/notif-belle.js)
export const TITRE_MAX = 30;

// `push_prefs.vintedFlux = { favoriRecu: true, … }` : seul `true` allume (ÉTEINT par défaut, Julien décide).
export const typeAllume = (prefs, type) => !!(prefs && typeof prefs === 'object' && prefs.vintedFlux && typeof prefs.vintedFlux === 'object' && prefs.vintedFlux[type] === true);

// ── LE TEXTE DE L'AUTRE, NETTOYÉ (jamais une balise, un lien cliquable, un caractère de contrôle) ─────────────────
const ENTITES = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': '’', '&apos;': '’', '&nbsp;': ' ' };
export function texteVinted(s) {
  return String(s == null ? '' : s).replace(/<[^>]*>/g, ' ').replace(/&(?:amp|lt|gt|quot|#39|apos|nbsp);/g, (m) => ENTITES[m])
    .replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/\s*!+$/, '').replace(/\s*\.$/, '');                 // la ponctuation finale de Vinted : la ligne reste sobre
}
// Couper proprement (à un mot) pour tenir dans `n` caractères.
export function couper(s, n) {
  const a = Array.from(String(s || ''));
  if (a.length <= n) return a.join('');
  const t = a.slice(0, n - 1).join('');
  const i = t.lastIndexOf(' ');
  return (i > n * 0.6 ? t.slice(0, i) : t).replace(/[\s,;:·-]+$/, '') + '…';
}

// ── UN MONTANT : le NOMBRE, jamais la chaîne (« 28.00 € », « 65,00 € », « € 30,00 », « 1 250,50 € ») ─────────────
// Rend des centimes, ou null (pas su). Aucun montant n'est deviné.
export function lireMontant(s) {
  const t = String(s == null ? '' : s).replace(/[\u00a0\u202f]/g, ' ');
  const NB = '(\\d{1,3}(?:[ .,]\\d{3})+(?:[.,]\\d{1,2})?|\\d+(?:[.,]\\d{1,2})?)';
  const m = new RegExp(`(?:€|EUR)\\s?${NB}|${NB}\\s?(?:€|EUR)`, 'i').exec(t);
  if (!m) return null;
  let n = (m[1] || m[2]).replace(/ /g, '');
  const dec = /[.,](\d{1,2})$/.exec(n);
  const entier = dec ? n.slice(0, dec.index) : n;
  n = entier.replace(/[.,]/g, '') + (dec ? '.' + dec[1] : '');
  const c = Math.round(Number(n) * 100);
  return Number.isFinite(c) && c > 0 && c < 1e9 ? c : null;
}
// Un montant écrit sobrement : « 28 € », « 28,50 € ».
export const euros = (c) => (c % 100 === 0 ? `${c / 100} €` : `${(c / 100).toFixed(2).replace('.', ',')} €`);

// ── UN LIEN SUSPECT DANS UN MESSAGE (hameçonnage réel : un faux transporteur) ─────────────────────────────
// Ce n'est PAS la détection d'arnaques (lot `ia-trois-idees-22dec`, non recalculée ici) : seulement « un lien hors des
// domaines connus » ⇒ la notification COMMENCE par « ⚠️ Lien suspect, n'ouvre pas ». Un domaine connu ne dit rien.
export const DOMAINES_CONNUS = Object.freeze(['vinted.fr', 'vinted.com', 'vinted.it', 'vinted.es', 'vinted.de', 'vinted.nl', 'vinted.be', 'vinted.co.uk', 'vinted.net',
  'leboncoin.fr', 'vestiairecollective.com', 'ebay.fr', 'ebay.com',
  'mondialrelay.fr', 'mondialrelay.com', 'chronopost.fr', 'laposte.fr', 'colissimo.fr', 'relaiscolis.com', 'dpd.fr', 'ups.com', 'inpost.fr', 'shop2shop.fr', 'brt.it', 'poste.it', 'dhl.com', 'gls-group.eu']);
const TLD = '(?:com|net|org|info|xyz|top|site|online|shop|click|link|live|app|it|fr|eu|me|io|co|ly|cc|ru|cn|de|es|nl|be|uk)';
export function lienSuspect(texte) {
  const t = String(texte == null ? '' : texte).toLowerCase();
  const hotes = [];
  for (const m of t.matchAll(/https?:\/\/([a-z0-9.-]+)/g)) hotes.push(m[1]);
  for (const m of t.matchAll(new RegExp(`(?:^|[\\s(<"'])((?:www\\.)?[a-z0-9-]+(?:\\.[a-z0-9-]+)*\\.${TLD})(?=[/\\s?#)>"',.]|$)`, 'g'))) hotes.push(m[1]);
  return hotes.map((h) => h.replace(/^www\./, '').replace(/\.$/, '')).some((h) => /\./.test(h) && !DOMAINES_CONNUS.some((d) => h === d || h.endsWith('.' + d)));
}
export const AVERTISSEMENT_LIEN = '⚠️ Lien suspect, n’ouvre pas';
// Le corps d'une notification de MESSAGE : l'avertissement en tête quand le texte porte un lien suspect.
export const avecAvertissement = (corps, texteMessage) => (lienSuspect(texteMessage) ? [AVERTISSEMENT_LIEN, corps].filter(Boolean).join(' · ') : corps);

// ── LES IDENTITÉS ─────────────────────────────────────────────────────────
const RE_ID = /^[\w:-]{1,160}$/;
export const idArticle = (n) => { const m = /\/items\/(\d{1,20})(?:[/?-]|$)/.exec(String((n && n.link) || '')); return m ? m[1] : ''; };
const idMembre = (n) => { const l = String((n && n.link) || ''); const m = /[?&]offering_id=(\d{1,20})/.exec(l) || /\/member\/(\d{1,20})(?:[/?]|$)/.exec(l); return m ? m[1] : ''; };
// L'identité d'une notification : SON id ; un favori : article + membre (Vinted peut renvoyer le même geste sous un autre id).
export function identiteFlux(n) {
  if (!n || typeof n !== 'object') return '';
  if (Number(n.entry_type) === 20) { const a = idArticle(n), m = idMembre(n); if (a && m) return `fav:${a}:${m}`; }
  const id = String(n.id == null ? '' : n.id);
  return RE_ID.test(id) ? `n:${id}` : '';
}

// ── LES TEXTES : une phrase + le suffixe discret ───────────────────────────
// Le titre : le NOM du type, court et neutre (jamais « Vinted », jamais racoleur).
export const TITRES = Object.freeze({ favoriRecu: 'Favori', abonne: 'Abonné', suiviEnLigne: 'Annonce suivie', baisseFavori: 'Baisse de prix', evaluation: 'Évaluation', favoriVendu: 'Favori vendu' });
export function suffixeVrm({ compte = '', num = '' } = {}) {
  return [compte ? `compte ${compte}` : '', num ? `N°${num}` : ''].filter(Boolean).join(' · ');
}
export function texteFlux(e, compte = '') {
  const suf = suffixeVrm({ compte, num: e.num });
  const phrase = e.n > 1 ? `${e.n} nouveaux favoris` : e.phrase;
  const place = CORPS_MAX - (suf ? Array.from(suf).length + 3 : 0);
  return { title: TITRES[e.type], body: [couper(phrase, Math.max(30, place)), suf].filter(Boolean).join(' · ') };
}

// ── LE TRI : ce qui est neuf, ce qui part, ce qui attend (favoris : une fois par heure) ─────────────────
// `payload` : la capture ; `memoCompte` : { ids, lu, favorisAt, attente } (undefined = jamais lu ⇒ amorce, rien ne sonne) ;
// `prefs` : push_prefs ; `compte` : le pseudo du compte (dit seulement si `plusieursComptes`) ; `numeroDItem` : { [item]: N° }.
export function trierFlux({ payload, memoCompte, prefs, compte = '', plusieursComptes = false, numeroDItem = {}, maintenant = Date.now() }) {
  const liste = payload && Array.isArray(payload.notifications) ? payload.notifications : null;
  if (!liste) return { envois: [], memoApres: null, raison: 'flux illisible — rien' };
  const dejaVus = Array.isArray(memoCompte && memoCompte.ids) ? memoCompte.ids.filter((x) => typeof x === 'string') : [];
  const vus = new Set(dejaVus);
  const ids = [], neufs = [];
  for (const n of liste.slice(0, 500)) {
    const k = identiteFlux(n); if (!k) continue;
    ids.push(k);
    if (vus.has(k)) continue;
    vus.add(k); neufs.push({ n, k });
  }
  const amorce = !memoCompte || typeof memoCompte !== 'object';
  const attente = Array.isArray(memoCompte && memoCompte.attente) ? memoCompte.attente.filter((x) => x && typeof x.k === 'string' && typeof x.phrase === 'string') : [];
  const envois = [];
  if (!amorce) {
    for (const { n, k } of neufs) {
      const t = Number(n.entry_type);
      if (TYPES_REFUSES[t]) continue;                                    // refusé le 11 oct. : jamais
      const def = TYPES_FLUX[t];
      if (!def || !typeAllume(prefs, def.type)) continue;               // type inconnu ou coupé : rien
      const phrase = texteVinted(n.body);
      if (!phrase) continue;                                            // rien à dire : rien n'est inventé
      const item = idArticle(n);
      const num = item && numeroDItem && /^[A-Za-z0-9]{1,12}$/.test(String(numeroDItem[item] || '')) ? String(numeroDItem[item]) : '';
      const e = { k, type: def.type, phrase, num, item };
      if (def.groupe === 'heure') attente.push(e); else envois.push(e);
    }
  }
  const favorisAt = Number(memoCompte && memoCompte.favorisAt) || 0;
  let favorisApres = favorisAt, attenteApres = attente;
  if (attente.length && maintenant - favorisAt >= HEURE_MS) {
    envois.push(attente.length === 1 ? attente[0] : { k: 'favoris:' + attente.length + ':' + attente[0].k, type: 'favoriRecu', n: attente.length, phrase: attente[0].phrase, num: '', item: '' });
    favorisApres = maintenant; attenteApres = [];
  }
  const qui = plusieursComptes && /^[\w.-]{2,30}$/.test(String(compte || '')) ? String(compte) : '';
  for (const e of envois) Object.assign(e, texteFlux(e, qui));
  const memoApres = { ids: [...new Set([...ids, ...dejaVus])].slice(0, IDS_MAX), lu: new Date(maintenant).toISOString(), favorisAt: favorisApres, attente: attenteApres.slice(0, 50) };
  return { envois, memoApres, raison: amorce ? 'première lecture — l’historique ne sonne pas' : envois.length ? '' : 'rien de neuf à dire' };
}

// ── LE CATALOGUE : chaque format de Vinted → type VRM → champ machine qui déclenche → voie ─────────────────
// `etat` : 'existant' (une voie de VRM le notifie déjà, `fichier`), 'ajoute' (ce lot), 'refuse' (décision de Julien),
// 'a-faire' (le champ machine existe ou pas encore, la notification VRM pas encore). Tenu par audit-vinted-flux.cjs.
export const CATALOGUE = Object.freeze([
  { n: 1, format: 'Message « {pseudo}: {texte} »', type: 'message', champ: 'conversation : dernier message (id, created_at)', etat: 'existant', fichier: 'api/_lib/push-capte.js', note: 'lien hors domaines connus ⇒ « ⚠️ Lien suspect, n’ouvre pas »' },
  { n: 2, format: 'Offre « {pseudo} te propose {montant} »', type: 'offre', champ: 'offer_request_id + montant (nombre)', etat: 'existant', fichier: 'api/_lib/push-capte.js' },
  { n: 3, format: 'Vente « Ton article s’est vendu »', type: 'vente', champ: 'transaction (status_title, transaction_id)', etat: 'existant', fichier: 'api/_lib/push-capte.js', note: 'e-mail = secours si l’extension est éteinte' },
  { n: 4, format: 'Bordereau prêt', type: 'poster', champ: 'bordereau label_{tx} / e-mail du bordereau', etat: 'existant', fichier: 'api/email-inbound.js' },
  { n: 5, format: 'Colis en route vers l’acheteur', type: 'envoi', champ: 'frise prouvée (départ lu)', etat: 'existant', fichier: 'api/_lib/suivi-envoi.js' },
  { n: 6, format: 'Au point relais, l’acheteur doit le récupérer', type: 'envoi', champ: 'ligne transporteur « disponible » (depart_{c}_{n°})', etat: 'existant', fichier: 'api/_lib/suivi-envoi.js' },
  { n: 7, format: 'Reçu par l’acheteur, paiement avant {date}', type: 'envoi', champ: 'ligne transporteur « retiré » / « Commande livrée »', etat: 'existant', fichier: 'api/_lib/suivi-envoi.js' },
  { n: 8, format: 'Argent bientôt dans le porte-monnaie', type: 'argent', champ: 'transaction finalisée (450, completed)', etat: 'existant', fichier: 'api/email-inbound.js' },
  { n: 9, format: 'Suivi dès l’expédition / paiement si pas expédié', type: 'achat ou vente', champ: 'transaction : côté (vendeur/acheteur) + statut', etat: 'a-faire', fichier: '' },
  { n: 10, format: 'Merci de ton achat', type: '—', champ: 'commande achetée', etat: 'refuse', fichier: '', note: 'achat confirmé : aucune action (règle de pushOnce)' },
  { n: 11, format: 'Commande en route', type: 'achat', champ: 'suivi transporteur de l’achat', etat: 'a-faire', fichier: '' },
  { n: 12, format: 'Ton achat t’attend au point relais', type: 'arrives', champ: 'preuve d’arrivée + code de retrait (identité)', etat: 'existant', fichier: 'api/email-inbound.js' },
  { n: 13, format: 'Confirmer / signaler avant {date}', type: 'achat', champ: 'date limite de signalement de la transaction', etat: 'a-faire', fichier: '' },
  { n: 14, format: 'Commande retournée au vendeur', type: 'retour', champ: 'bordereau de retour / suivi du retour', etat: 'existant', fichier: 'api/_lib/retour-notifs.js' },
  { n: 15, format: 'Remboursement transféré', type: 'achat', champ: 'transaction remboursée', etat: 'a-faire', fichier: '' },
  { n: 16, format: 'Ton offre a été déclinée', type: 'offre', champ: 'offre envoyée : état refusé', etat: 'a-faire', fichier: '' },
  { n: 17, format: 'Ton favori a été vendu', type: 'favoriVendu', champ: 'flux entry_type 300', etat: 'ajoute', fichier: 'api/_lib/vinted-flux.js' },
  { n: 18, format: 'Ton favori a baissé', type: 'baisseFavori', champ: 'flux entry_type 50', etat: 'ajoute', fichier: 'api/_lib/vinted-flux.js' },
  { n: 19, format: '{pseudo} a ajouté ton article à ses favoris', type: 'favoriRecu', champ: 'flux entry_type 20 (article + membre)', etat: 'ajoute', fichier: 'api/_lib/vinted-flux.js', note: 'un résumé par heure au plus' },
  { n: 20, format: 'Évaluation reçue', type: 'evaluation', champ: 'flux entry_type 200', etat: 'ajoute', fichier: 'api/_lib/vinted-flux.js' },
  { n: 21, format: 'Nouvel abonné', type: 'abonne', champ: 'flux entry_type 30', etat: 'ajoute', fichier: 'api/_lib/vinted-flux.js' },
  { n: 22, format: 'Un membre suivi met en ligne', type: 'suiviEnLigne', champ: 'flux entry_type 40', etat: 'ajoute', fichier: 'api/_lib/vinted-flux.js' },
  { n: 23, format: 'Laisser une évaluation', type: '—', champ: 'flux entry_type 290 / 295', etat: 'refuse', fichier: '', note: 'rappel des évaluations : refusé le 11 oct.' },
]);
