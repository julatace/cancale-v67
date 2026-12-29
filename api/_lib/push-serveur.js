// ════════════════════════════════════════════════════════════════════════════
//  « MODE ORDINATEUR ALLUMÉ » : LE MESSAGE, L'OFFRE, LE COMPTE DÉCONNECTÉ (28 nov., ext. 5.469.0, `serveur`)
// ════════════════════════════════════════════════════════════════════════════
// Julien (28 nov.) : « je veux une notification dès qu'il y a vraiment un nouveau message, avec la vraie question de la
// personne et le nom du compte Vinted si j'en ai plusieurs. » — sa décision remplace, pour CE chemin, la règle du 21 nov.
// (« le texte du message ne part jamais ») : le texte part, nettoyé et coupé proprement (`srvTexte`).
//
// Le chemin : la veille de l'extension (background.js, section « ORDINATEUR SERVEUR ») relit la boîte du compte de SON
// profil, range le fil de chaque conversation neuve (`harvest_{uid}_conv_{conv}`), PUIS appelle
// `POST /api/push { action:'serveur', evenements:[{ s, c, conv, mid|oid } | { s:'deconnecte', c, at }] }`.
// ⚠️ LE CORPS NE PORTE QUE DES IDENTITÉS. Le texte, le pseudo, le titre, le montant sont RELUS ICI, au nom du vendeur de
//    la session, dans SES lignes (projections scalaires, §4.4) : un compte Vinted qui n'est pas à lui, un message qui
//    n'est pas dans le fil rangé, un message de lui-même, une offre qui n'attend plus ⇒ rien ne sonne.
// ⚠️ JAMAIS DEUX FOIS : la clé de l'objet est réservée dans `push_dedup` AVANT l'envoi (comparer-et-échanger). L'offre
//    porte la clé de la voie « capte » (`offer-capte-vinted-{n°}`) : l'une des deux se tait.
// ⚠️ L'E-MAIL D'APRÈS SE TAIT : chaque conversation sonnée ici est notée dans `push_serveur_vu` (compte, instant du
//    message) ; l'e-mail « nouveau message / nouvelle offre » de Vinted qui porte CETTE conversation (son lien
//    /inbox/{id}) dans les 45 min ne sonne pas (`serveurDejaSonne`, api/email-inbound.js).
// ⚠️ UNE LECTURE RATÉE N'ENVOIE RIEN ET NE RÉSERVE RIEN (503) : l'extension garde ses événements et rappelle.

import { avecAvertissement, lienSuspect } from './vinted-flux.js';
import { texteOffreSimple, texteMessageSimple } from './notif-simple.js';
import { sendPushToAll, prefsDuVendeur, langueDuVendeur } from './push.js';
import { modifierCas } from './suivi-vinted.js';
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { DESTINATIONS, lienNotif } from './lien-notif.js';
import { decisionNotif } from './notif-textes.js';
import { CORPS_MAX } from './notif-redaction.js';
import { srvTexte, srvMs, SRV_EMAIL_FENETRE_MS } from '../../src/ordinateurServeur.js';
import { estConv, nomConv, cleRegistreConv, filtreFil, memeConv } from './conv-vinted.js';   // (27 déc.) son n° OU son uuid
import { preparerDeco } from './deco-notif.js';   // (19 déc.) « déconnecté » : une fois par panne, seulement si quelque chose attend

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SUPABASE_KEY = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';
export const SERVEUR_MAX = 20;
const str = (v) => String(v == null ? '' : v).trim();
const propre = (s, n) => str(s).replace(/<[^>]*>/g, ' ').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const pseudoSur = (s) => { const x = str(s); return /^[\w.-]{2,30}$/.test(x) && !/@/.test(x) ? x : ''; };
const RE_N = /^\d{1,20}$/;

// ── 1. LA FORME DU CORPS (identités seulement) ─────────────────────────────
// 5.537 (4 déc., parité) : la veille relit aussi Leboncoin et Vestiaire — `{ s:'message', site, c, conv, at }` ; le texte
// est RELU ici dans `veille_sites` (ligne du vendeur, rangée par l'extension AVANT l'annonce), jamais pris du corps.
export const SITES_VEILLE = ['leboncoin', 'vestiaire'];
const RE_ID_SITE = /^[\w-]{3,64}$/;
export const cleVeilleSite = (site, conv) => (site === 'leboncoin' ? 'l_' : 'v_') + str(conv).replace(/-/g, '_');
export function evenementServeur(x) {
  if (!x || typeof x !== 'object') return null;
  const s = str(x.s), c = str(x.c);
  if (x.site != null) {
    const site = str(x.site), at = Number(x.at);
    if (s !== 'message' || !SITES_VEILLE.includes(site) || !RE_ID_SITE.test(c) || !RE_ID_SITE.test(str(x.conv)) || !Number.isInteger(at) || at < 1.6e12 || at > 4e12) return null;
    return { s, site, c, conv: str(x.conv), at };
  }
  if (!RE_N.test(c)) return null;
  if (s === 'message') return estConv(x.conv) && estConv(x.mid) ? { s, c, conv: nomConv(x.conv), mid: str(x.mid), n: Math.min(20, Math.max(1, Number(x.n) || 1)) } : null;
  if (s === 'offre') return estConv(x.conv) && RE_N.test(str(x.oid)) ? { s, c, conv: nomConv(x.conv), oid: str(x.oid) } : null;
  if (s === 'deconnecte') { const at = Number(x.at); return Number.isInteger(at) && at > 1.6e12 && at < 4e12 ? { s, c, at, ordi: propre(x.ordi, 40) } : null; }
  return null;
}
export function cleServeur(e) {
  if (e.site) return `msg-srv-${e.site}-${e.conv}-${e.at}`;
  if (e.s === 'offre') return `offer-capte-vinted-${e.oid}`;               // la MÊME clé que la voie « capte »
  if (e.s === 'message') return `msg-srv-vinted-${e.conv}-${e.mid}`;
  return `srv-deco-${e.c}-${e.at}`;
}

// ── 2. CE QUI EST RELU ─────────────────────────────────────────────────────
async function lire(chemin) {
  const owner = proprietaireCourant();
  if (!owner) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/${chemin}${chemin.includes('?') ? '&' : '?'}owner=eq.${encodeURIComponent(owner)}`, { headers: { ...sbCle(SUPABASE_KEY()) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}
const prixDe = (v) => { const a = v && typeof v === 'object' ? v.amount : v; const n = Number(String(a == null ? '' : a).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
// Rend { d } · { rien: raison } · null (pas su).
export async function relireServeur(e, comptes, memo = new Map()) {
  if (e.site) return relireSite(e);
  const compte = comptes.find((a) => str(a && a.vinted_user_id) === e.c);
  if (!compte) return { rien: 'compte' };
  const nom = pseudoSur(compte.login) || '';
  if (e.s === 'deconnecte') return { d: { nom } };
  const k = 'conv:' + e.c + ':' + e.conv;
  if (!memo.has(k)) memo.set(k, await lire(`app_data?${filtreFil(e.c, e.conv)}&select=cid:data->payload->conversation->>id,uu:data->payload->conversation->>uuid,opp:data->payload->conversation->opposite_user->>id,login:data->payload->conversation->opposite_user->>login,ti:data->payload->conversation->transaction->>item_title,msgs:data->payload->conversation->messages`));
  const rows = memo.get(k);
  if (rows === null) return null;
  const r = rows[0];
  if (!memeConv(r, e.conv)) return { rien: 'conversation' };
  const opp = str(r.opp);
  const msgs = Array.isArray(r.msgs) ? r.msgs : [];
  const de = (en) => str(en && en.user_id);
  const base = { nom, pseudo: pseudoSur(r.login), titre: propre(r.ti, 70), noms: [...new Set([e.conv, r.cid, r.uu].filter(estConv).map(nomConv))] };
  if (e.s === 'message') {
    const m = msgs.find((x) => x && x.entity_type === 'message' && x.entity && str(x.entity.id) === e.mid);
    const en = m && m.entity;
    if (!en) return { rien: 'pas-dans-le-fil' };
    if (!de(en) || de(en) === e.c || (opp && de(en) !== opp)) return { rien: 'de-moi' };
    const texte = srvTexte(en.body, 600);   // le texte entier (≤ 600) : `texteServeur` le coupe à la place qui reste
    if (!texte) return { rien: 'vide' };
    return { d: { ...base, texte, at: srvMs(m.created_at_ts != null ? m.created_at_ts : en.created_at_ts) } };
  }
  const m = msgs.find((x) => x && x.entity_type === 'offer_request_message' && x.entity && str(x.entity.offer_request_id) === e.oid);
  const en = m && m.entity;
  if (!en || !de(en) || de(en) === e.c || (opp && de(en) !== opp) || en.current === false || Number(en.status) !== 10 || /accept|refus|reject|expir|annul|cancel|retir/i.test(str(en.status_title))) return { rien: 'offre-pas-en-attente' };
  const prix = prixDe(en.price);
  if (prix == null) return { rien: 'prix' };
  return { d: { ...base, prix, at: srvMs(m.created_at_ts != null ? m.created_at_ts : en.created_at_ts) } };
}

// Leboncoin · Vestiaire : la conversation rangée par la veille, du MÊME compte, au MÊME instant ; sinon rien.
const NOM_SITE = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' };
async function relireSite(e) {
  const rows = await lire(`app_data?id=eq.veille_sites&select=v:data->c->"${cleVeilleSite(e.site, e.conv)}"`);
  if (rows === null) return null;
  const v = rows[0] && rows[0].v;
  if (!v || typeof v !== 'object' || str(v.site) !== e.site || str(v.compte) !== e.c || str(v.conv) !== e.conv || Number(v.at) !== e.at) return { rien: 'conversation' };
  const texte = srvTexte(v.apercu, 600);
  if (!texte) return { rien: 'vide' };
  return { d: { nom: '', pseudo: '', titre: propre(v.titre, 70), texte, at: e.at, site: NOM_SITE[e.site] } };
}

// ── 3. LES TEXTES (cinq langues) ───────────────────────────────────────────
const L = {
  fr: { msg: 'Message de', nouveau: 'Nouveau message', offre: 'Offre', sur: 'sur', compte: 'compte', repondre: 'Répondre', deco: (n) => `Compte ${n} déconnecté`, decoSous: (o) => `Sur ${o || 'ton ordinateur allumé'} : ouvre ce profil du navigateur et reconnecte-toi sur vinted.fr`, autres: (k) => `+${k} autre${k > 1 ? 's' : ''}` },
  en: { msg: 'Message from', nouveau: 'New message', offre: 'Offer', sur: 'on', compte: 'account', repondre: 'Reply', deco: (n) => `Account ${n} signed out`, decoSous: (o) => `On ${o || 'your always-on computer'}: open this browser profile and sign in again on vinted.fr`, autres: (k) => `+${k} more` },
  es: { msg: 'Mensaje de', nouveau: 'Nuevo mensaje', offre: 'Oferta', sur: 'por', compte: 'cuenta', repondre: 'Responder', deco: (n) => `Cuenta ${n} desconectada`, decoSous: (o) => `En ${o || 'tu ordenador encendido'}: abre este perfil del navegador y vuelve a iniciar sesión en vinted.fr`, autres: (k) => `+${k} más` },
  it: { msg: 'Messaggio da', nouveau: 'Nuovo messaggio', offre: 'Offerta', sur: 'su', compte: 'account', repondre: 'Rispondi', deco: (n) => `Account ${n} disconnesso`, decoSous: (o) => `Su ${o || 'il computer acceso'}: apri questo profilo del browser e accedi di nuovo su vinted.fr`, autres: (k) => `+${k} altri` },
  de: { msg: 'Nachricht von', nouveau: 'Neue Nachricht', offre: 'Angebot', sur: 'für', compte: 'Konto', repondre: 'Antworten', deco: (n) => `Konto ${n} abgemeldet`, decoSous: (o) => `Auf ${o || 'deinem Dauer-Computer'}: öffne dieses Browserprofil und melde dich auf vinted.fr wieder an`, autres: (k) => `+${k} weitere` },
};
const lng = (l) => (L[l] ? l : 'fr');
// `plusieurs` : le vendeur a plusieurs comptes Vinted ⇒ le nom du compte est dit (Julien : « si j'en ai plusieurs »).
export function texteServeur(e, d = {}, langue = 'fr', plusieurs = true) {
  const t = L[lng(langue)];
  const compte = plusieurs && d.nom ? `${t.compte} ${d.nom}` : '';
  if (e.s === 'deconnecte') return { title: t.deco(d.nom || e.c), body: t.decoSous(e.ordi) };
  // (3 déc., Julien : « tu as reçu une offre, machin… comme Vinted, des choses simples ») La règle de api/_lib/notif-simple.js.
  if (e.s === 'offre') return texteOffreSimple({ prix: d.prix, pseudo: d.pseudo, titre: d.titre, nom: d.nom }, langue, plusieurs);
  // Le corps d'une notification tient en CORPS_MAX (90) caractères (api/_lib/notif-belle.js) : le compte et l'article
  // d'abord comptés, le TEXTE coupé proprement dans ce qui reste (jamais le compte ni l'article coupés).
  const suite = [d.site || compte, d.titre ? propre(d.titre, 34) : '', e.n > 1 ? t.autres(e.n - 1) : ''].filter(Boolean).join(' · ');
  const place = Math.max(24, CORPS_MAX - (suite ? Array.from(suite).length + 3 : 0));
  // (22 déc.) Un lien hors des domaines connus dans le message (hameçonnage réel : un faux transporteur) ⇒ « ⚠️ Lien suspect » en tête.
  return { title: texteMessageSimple({ pseudo: d.pseudo }, langue).title, body: avecAvertissement([srvTexte(d.texte || '', lienSuspect(d.texte) ? place - 32 : place), suite].filter(Boolean).join(' · '), d.texte) };
}
export function urlServeur(e) {
  if (e.site) return lienNotif('messages', { site: e.site, compte: e.c });
  if (e.s === 'offre') return DESTINATIONS.offre({ conv: e.conv, compte: e.c });
  if (e.s === 'message') return DESTINATIONS.message({ conv: e.conv, compte: e.c });
  return lienNotif('serveur', { compte: e.c });
}

// ── 4. L'E-MAIL D'APRÈS (api/email-inbound.js) ─────────────────────────────
// Vrai si CETTE conversation a sonné ici pour un message daté dans les 45 min avant l'e-mail. Pas su ⇒ faux (l'e-mail
// sonne : une notification de trop se répare, un message avalé non).
export async function serveurDejaSonne(conv, maintenant = Date.now()) {
  if (!estConv(conv)) return false;
  const rows = await lire(`app_data?id=eq.push_serveur_vu&select=v:data->c->${cleRegistreConv(conv)}`);   // une clé « k{conv} » : jamais un indice de tableau
  const v = rows && rows[0] && rows[0].v;
  if (!v || typeof v !== 'object') return false;
  const at = Number(v.msgAt) || Number(v.at) || 0;
  return at > 0 && maintenant - at < SRV_EMAIL_FENETRE_MS && at <= maintenant + 60000;
}
// (30 nov., revue 5.469.0) LE MÊME MESSAGE PAR DEUX VOIES. Mesuré dans le code : un AUTRE Chrome (son ordinateur
// portable, sans le mode allumé) capte le même message du même compte par la voie « capte » (clé `msg-capte-vinted-…`),
// la veille le sonne sous `msg-srv-vinted-…` : deux clés, DEUX notifications pour un seul message. Le registre de la
// conversation garde donc aussi l'instant du dernier message sonné par « capte » (`capteMsgAt`) ; chaque voie se tait
// quand l'autre a déjà sonné un message au moins aussi récent de CETTE conversation. Pas su ⇒ elle sonne (rien avalé).
// `capteMsgAt` ne compte jamais pour l'e-mail (`serveurDejaSonne` ne lit que ce que la veille a sonné).
export async function vuDeConversation(conv) {
  if (!estConv(conv)) return undefined;
  const rows = await lire(`app_data?id=eq.push_serveur_vu&select=v:data->c->${cleRegistreConv(conv)}`);
  if (rows === null) return null;
  const v = rows[0] && rows[0].v;
  return v && typeof v === 'object' ? v : undefined;
}
// `voie` : celle qui veut sonner ('serveur' ou 'capte') ; `msgAt` : l'instant (ms) du message qu'elle annonce.
export function dejaSonneAilleurs(v, voie, msgAt) {
  if (!v || typeof v !== 'object') return false;
  const autre = voie === 'capte' ? Number(v.msgAt) || 0 : Number(v.capteMsgAt) || 0;
  const at = Number(msgAt) || 0;
  return autre > 0 && at > 0 && autre >= at - 1000;
}
export async function noterCapteSonne(liste) {
  const l = (Array.isArray(liste) ? liste : []).filter((x) => x && estConv(x.conv) && Number(x.at) > 0);
  if (!l.length) return true;
  const r = await modifierCas('push_serveur_vu', (d) => {
    const c = Object.assign({}, d && d.c && typeof d.c === 'object' ? d.c : {});
    // (19 déc.) une OFFRE sonnée par « capte » est notée à part (`capteOffreAt`, l'instant de la sonnerie) : l'e-mail de la même
    // conversation se tait ensuite (api/_lib/extension-allumee.js) ; `capteMsgAt` garde son sens (l'instant du message).
    for (const x of l) { const k = cleRegistreConv(x.conv); const v = Object.assign({}, c[k] || {}); if (x.sorte === 'offre') v.capteOffreAt = Math.max(Number(v.capteOffreAt) || 0, Number(x.at)); else v.capteMsgAt = Math.max(Number(v.capteMsgAt) || 0, Number(x.at)); if (!v.capteAt) v.capteAt = Date.now(); c[k] = v; }
    const ks = Object.keys(c).sort((a, b) => (Number(c[b].at || c[b].capteAt) || 0) - (Number(c[a].at || c[a].capteAt) || 0));
    for (const k of ks.slice(300)) delete c[k];
    return { ...(d || {}), c };
  });
  return r === true;
}
async function noterSonne(liste, maintenant) {
  if (!liste.length) return true;
  const r = await modifierCas('push_serveur_vu', (d) => {
    const c = Object.assign({}, d && d.c && typeof d.c === 'object' ? d.c : {});
    for (const x of liste) for (const nom of x.noms && x.noms.length ? x.noms : [x.conv]) { const k = cleRegistreConv(nom); c[k] = Object.assign({}, c[k] || {}, { at: maintenant, msgAt: Number(x.at) || maintenant, compte: x.c }); }   // sous SES deux noms : l'e-mail peut porter l'autre
    const ks = Object.keys(c).sort((a, b) => (Number(c[b].at) || 0) - (Number(c[a].at) || 0));
    for (const k of ks.slice(300)) delete c[k];
    return { ...(d || {}), c };
  });
  return r === true;
}

// ── 5. LA ROUTE ────────────────────────────────────────────────────────────
export async function notifierServeur(body, maintenant = Date.now()) {
  const brut = Array.isArray(body && body.evenements) ? body.evenements.slice(0, SERVEUR_MAX * 3) : [];
  const evs = []; const vus = new Set();
  for (const x of brut) { const e = evenementServeur(x); if (!e) continue; const k = cleServeur(e); if (vus.has(k)) continue; vus.add(k); evs.push(e); if (evs.length >= SERVEUR_MAX) break; }
  if (!evs.length) return { status: 400, raison: 'evenements' };
  const owner = proprietaireCourant();
  if (!owner) return { status: 401, raison: 'session' };
  const prefs = (await prefsDuVendeur()) || {};
  const permis = evs.filter((e) => decisionNotif(prefs, e.s === 'offre' ? 'offre' : e.s === 'message' ? 'message' : 'capture'));
  const coupe = evs.length - permis.length;
  if (!permis.length) return { status: 200, envoye: false, coupe, n: 0 };
  const comptes = await lire('vinted_accounts?select=vinted_user_id,login');
  if (comptes === null) return { status: 503, raison: 'pas-su' };
  const plusieurs = comptes.length > 1;
  const memo = new Map(); const prouves = []; let rien = 0;
  for (const e of permis) {
    const r = await relireServeur(e, comptes, memo);
    if (r === null) return { status: 503, raison: 'pas-su' };
    if (r.rien) { rien++; continue; }
    // (30 nov.) Déjà sonné par la voie « capte » (un autre Chrome du même compte) : un message, une notification.
    if (e.s === 'message' && !e.site && dejaSonneAilleurs(await vuDeConversation(e.conv).catch(() => null), 'serveur', r.d && r.d.at)) { rien++; continue; }
    // (19 déc.) La déconnexion : la règle d'api/_lib/deco-notif.js (une fois par panne, sonne seulement si quelque chose attend,
    // jamais la nuit, SON interrupteur par compte) — sinon rien, ni sonnerie ni cloche.
    if (e.s === 'deconnecte') { const dc = await preparerDeco(e.c, maintenant); if (!dc.dire) { rien++; continue; } prouves.push({ e, d: { ...(r.d || {}), deco: dc } }); continue; }
    prouves.push({ e, d: r.d || {} });
  }
  if (!prouves.length) return { status: 200, envoye: false, coupe, rien, n: 0 };
  let neufs = [];
  const res = await modifierCas('push_dedup', (d) => {
    const ks = d && Array.isArray(d.keys) ? d.keys.filter((x) => typeof x === 'string') : [];
    neufs = prouves.filter((x) => !ks.includes(cleServeur(x.e)));
    if (!neufs.length) return undefined;
    return { ...(d || {}), keys: [...neufs.map((x) => cleServeur(x.e)), ...ks].slice(0, 300) };
  });
  if (res === null) return { status: 503, raison: 'pas-su' };
  const deja = prouves.length - neufs.length;
  if (res === false || !neufs.length) return { status: 200, envoye: false, coupe, rien, deja, n: 0 };
  // L'e-mail d'après se taira (pas su ⇒ on envoie quand même : l'e-mail sonnera, rien n'est avalé).
  await noterSonne(neufs.filter((x) => x.e.s !== 'deconnecte' && !x.e.site).map((x) => ({ conv: x.e.conv, noms: x.d.noms, c: x.e.c, at: x.d.at })), maintenant).catch(() => false);
  const langue = await langueDuVendeur().catch(() => 'fr');
  let envoyes = 0;
  // UNE notification par conversation (et par compte déconnecté) : chacune dit SA question, SON compte.
  for (const { e, d } of neufs) {
    if (e.s === 'deconnecte' && d.deco) {
      const dc = d.deco;
      // Le texte de l'ordinateur allumé (SA langue, le nom de l'ordinateur, le geste), le lien de sa page ; « discret » si rien n'attend.
      const td = texteServeur(e, d, langue, plusieurs);
      const envoiD = await sendPushToAll({ cat: 'capture', ...(dc.sonner ? {} : { discret: true }), title: td.title, body: td.body, tag: 'vrm-srv-' + cleServeur(e), cle: cleServeur(e), url: urlServeur(e) });
      if (envoiD && (envoiD.sent > 0 || envoiD.calme || envoiD.attente)) envoyes++;
      continue;
    }
    const t = texteServeur(e, d, langue, plusieurs);
    // Le `tag` n'est d'aucun genre regroupé (`msg-`, `offer-`, api/_lib/notif-belle.js) : deux messages proches ne deviennent
    // jamais « 2 nouveaux messages » sans texte — chacun dit SA question.
    const envoi = await sendPushToAll({ cat: e.s === 'offre' ? 'offre' : e.s === 'message' ? 'message' : 'capture', ...(e.s === 'offre' ? { evt: 'offre', site: 'vinted' } : {}), title: t.title, body: t.body, tag: 'vrm-srv-' + cleServeur(e), cle: cleServeur(e), url: urlServeur(e) });
    if (envoi && (envoi.sent > 0 || envoi.calme || envoi.attente)) envoyes++;
  }
  return { status: 200, envoye: envoyes > 0, n: neufs.length, coupe, rien, deja };
}
