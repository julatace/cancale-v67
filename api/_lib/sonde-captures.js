// api/_lib/sonde-captures.js
// ════════════════════════════════════════════════════════════════════════════
// LA SONDE DES CAPTURES (1er déc. 2026) — « ça ne doit plus se reproduire sans alerte »
// ════════════════════════════════════════════════════════════════════════════
// Le 23 nov., Vinted a retiré `GET /api/v2/my_orders` (404). Pendant 8 jours,
// AUCUNE vente ni AUCUN achat n'a été enregistré, pour tous les comptes, sans que
// personne ne le voie : les profils, annonces, boîtes et relevés continuaient
// d'arriver à la même seconde (mesuré : `docs/passation/2026-12-01-commandes-panne.md`).
// Un nouveau client a vu Ventes, Achats et Argent vides.
//
// Ici, au cron du MATIN et du SOIR (api/ship-reminders.js — PAS une 13ᵉ fonction) :
//   1. pour chaque TYPE de capture (ventes, achats, annonces, profil, boîte, argent,
//      favoris), la date de la dernière écriture réussie sur l'ensemble des comptes
//      ACTIFS (un compte est actif si l'un de ses types a été écrit depuis moins de
//      24 h) — `capturedAt` (`harvestTs`, `updated_at` ment), projections scalaires
//      seulement, toutes les pages (§4.4, §4.5) ;
//   2. les réponses que la page Vinted a reçues, par adresse (`harvest_*_seen_urls`
//      → `reponses["GET /api/v2/my_orders"] = { st: 404, at }`) et les compteurs de
//      lecture de chaque navigateur (`ext_appareil_*.diag`, `lecture_commandes_absentes_*`) ;
//   3. LA RÈGLE D'ALERTE :
//      · TYPE MUET : au moins 2 comptes actifs qui ont DÉJÀ eu ce type, et AUCUN
//        d'eux ne l'a reçu depuis plus de 24 h — alors que leurs autres types
//        arrivent (c'est ce qui définit « actif ») ;
//      · ADRESSE MORTE : une adresse Vinted dont la DERNIÈRE réponse est 404 ou 410
//        sur au moins 2 comptes dans les 72 h, et plus de comptes en erreur qu'en
//        succès sur la même fenêtre — ou le compteur « commandes absentes » publié
//        par au moins 2 navigateurs. Une adresse qui finit par `{id}` (un objet
//        demandé par son numéro : annonce supprimée, colis…) n'est jamais jugée :
//        son 404 dit que L'OBJET est parti, pas l'adresse.
//   4. UNE notification au PROPRIÉTAIRE (journal des alertes de production, type
//      `captures`) et UN e-mail si l'envoi est configuré, UNE FOIS PAR INCIDENT (16 déc. :
//      la donnée qui manque ; plus rien tant qu'elle manque ; « c'est reparti » une fois
//      quand elle est revue « ok ») : le mémo est écrit AVANT d'envoyer (comparer-et-échanger
//      sur `rev`) — un mémo pas écrit ⇒ rien n'est envoyé.
// « PAS SU » N'EST PAS UNE ALERTE (§5) : une lecture ratée ⇒ rien n'est jugé, rien
// n'est écrit, rien n'est envoyé ; moins de 2 comptes ⇒ « pas su » pour ce type.
// LA LIGNE `sonde_captures` est au propriétaire NEUTRE (l'état de VRM, pas une donnée
// d'un vendeur, comme `statut_sondes`) : seule la clé de service la lit. `/api/sante`
// n'en rend que `capturesPubliques` (des mots fixes et des dates) ; le propriétaire
// voit le détail par `/api/compte?mode=alertes` (`capturesProprietaire`).
// Pur, sauf `passageSondeCaptures` dont les lectures, écritures et envois sont injectés.
// ════════════════════════════════════════════════════════════════════════════

export const ID_SONDE = 'sonde_captures';
export const NEUTRE = '00000000-0000-0000-0000-000000000000';
// Les types : le nom dit à l'écran (clé) → le suffixe de la ligne `harvest_{uid}_*`.
// (Les avis, `feedbacks`, ne sont pas relus à chaque visite — mesuré le 1er déc. : 5/7 —
// ils n'entrent pas dans la règle, sinon ils sonneraient pour rien.)
export const TYPES = Object.freeze({
  ventes: 'orders_sold', achats: 'orders_purchased', annonces: 'listings', profil: 'profile',
  boite: 'inbox', argent: 'billing', favoris: 'notifications',
});
export const NOMS = Object.freeze({
  ventes: 'les ventes', achats: 'les achats', annonces: 'les annonces', profil: 'le profil',
  boite: 'les messages', argent: 'le porte-monnaie', favoris: 'les favoris',
});
// Les adresses que la capture d'un type demande (forme normalisée de `seen_urls`).
// ⚠️ 23 déc. (arrêt fantôme) : `GET /api/v2/my_orders` est RETIRÉE — morte depuis le 23 nov., ventes et achats passent par
// `/escrow-orders/api/v2/current-user/escrow-orders` : ses 404 annonçaient « une adresse de Vinted a changé » à tort.
// La nouvelle boîte (`api.vinted.fr/messaging/main/inbox`, mesurée le 23 déc.) sert les messages.
export const ADRESSES_RETIREES = Object.freeze(['GET /api/v2/my_orders']);
export const ADRESSES_TYPES = Object.freeze({
  'GET /api/v2/wardrobe/{id}/items': ['annonces'],
  'GET /api/v2/users/current': ['profil'],
  'GET /api/v2/inbox': ['boite'],
  'GET /messaging/main/inbox': ['boite'],
  'GET /api/v2/wallet/invoices/current': ['argent'],
  'GET /inbox-notifications/v1/notifications': ['favoris'],
});
// Les compteurs de lecture publiés par navigateur (extension 5.485.0 et plus).
export const DIAG_TYPES = Object.freeze({ lecture_commandes_absentes_sold: 'ventes', lecture_commandes_absentes_purchased: 'achats' });
// 23 déc. : ces compteurs ne désignent plus AUCUNE adresse (ils pointaient `my_orders`, retirée) — comptés dans `diag` seulement.
export const DIAG_ADRESSE = Object.freeze({});

export const MUET_MS = 24 * 3600e3;
export const ACTIF_MS = 24 * 3600e3;
export const MIN_COMPTES = 2;
export const FENETRE_ADRESSE_MS = 72 * 3600e3;
export const PERIME_MS = 36 * 3600e3;          // deux passages par jour : au-delà, l'état n'est plus su
export const ADRESSES_MAX = 10;
export const CHANGEMENTS_MAX = 10;

const ms = (v) => { const t = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(t) && t > 0 ? t : null; };
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const iso = (t) => (t ? new Date(t).toISOString() : null);

// La date d'une ligne : `capturedAt` (meta), sinon `updated_at` (la règle `harvestTs`).
export const dateLigne = (r) => ms(r && r.cap) || ms(r && r.updated_at);
// `harvest_{uid}_{suffixe}` → { uid, type } (seulement nos types).
const SUFFIXES = Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [v, k]));
export function typeDeLigne(id) {
  const m = /^harvest_(\d+)_([a-z_]+)$/.exec(String(id || ''));
  if (!m || !SUFFIXES[m[2]]) return null;
  return { uid: m[1], type: SUFFIXES[m[2]] };
}
const cleCompte = (owner, uid) => `${String(owner || '')}:${uid}`;
// Une adresse jugeable : pas un objet demandé par son numéro.
export const adresseJugeable = (cle) => /^[A-Z]+ \//.test(String(cle || '')) && !/\{id\}\/?$/.test(String(cle || '')) && !ADRESSES_RETIREES.includes(String(cle));
const estErreur = (st) => st === 404 || st === 410;
const estSucces = (st) => st >= 200 && st < 300;

// ── LE JUGEMENT (pur) ───────────────────────────────────────────────────────
//   lignes   : [{ id, owner, cap, updated_at }] des 7 types · null (pas su)
//   reponses : [{ id, owner, rep }] des `harvest_*_seen_urls` · null (pas su)
//   diags    : [{ id, owner, diag }] des `ext_appareil_*` · null (pas su)
// Rend null si une lecture manque (« pas su » : rien n'est jugé).
// ── 23 déc. (ext. 5.794 `arretvisible`) : « TOUT ARRÊTER » NOMMÉ COMME CAUSE ─────────────────────────────────────
// Mesuré chez Julien : favoris plus relus depuis le 21 déc. — un « Tout arrêter » posé par un ancien navigateur (muet) ; la
// sonde ne le disait pas. `arrets` (optionnel) : les lignes `actions_compte_*` du PROPRIÉTAIRE (`{ id, ta, ap, v, pub }`) et
// son réglage `vinted_discretion.tout` (`{ tout }`). La règle est celle de l'extension et de l'app : la plus récente gagne.
// Rend null (rien de posé, ou pas lu) · { at, ou: 'app'|'extension', ap, v, pub }.
export const ARRET_MUET_MS = 12 * 3600e3;
const NAVS_AP = { chrome: 'Chrome', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', orion: 'Orion', brave: 'Brave', arc: 'Arc', safari: 'Safari' };
const SYS_AP = { mac: 'Mac', windows: 'Windows', linux: 'Linux', iphone: 'iPhone', ipad: 'iPad', android: 'Android', chromeos: 'Chromebook' };
export function arretToutActif(arrets) {
  if (!arrets || typeof arrets !== 'object') return null;
  const c = [];
  for (const r of Array.isArray(arrets.lignes) ? arrets.lignes : []) {
    const ta = objet(r && r.ta); const at = Number(ta.at);
    if (!(at > 0)) continue;
    const ap = objet(ta.ap && typeof ta.ap === 'object' ? ta.ap : r.ap);
    c.push({ on: ta.on === true, at, ou: 'extension', ap: NAVS_AP[ap.nav] || SYS_AP[ap.sys] || SYS_AP[ap.systeme] ? { nav: NAVS_AP[ap.nav] ? ap.nav : '', sys: SYS_AP[ap.sys] ? ap.sys : SYS_AP[ap.systeme] ? ap.systeme : '' } : null, v: typeof r.v === 'string' ? r.v.slice(0, 16) : '', pub: ms(r.pub) || 0 });
  }
  const t = objet(arrets.tout); if (Number(t.at) > 0) c.push({ on: t.on === true, at: Number(t.at), ou: 'app' });
  if (!c.length) return null;
  const d = c.sort((a, b) => b.at - a.at)[0];
  return d.on ? { at: d.at, ou: d.ou, ...(d.ap ? { ap: d.ap } : {}), ...(d.v ? { v: d.v } : {}), ...(d.pub ? { pub: iso(d.pub) } : {}) } : null;
}
export function jugerCaptures({ lignes, reponses, diags, arrets = null, maintenant = Date.now() } = {}) {
  if (!Array.isArray(lignes) || !Array.isArray(reponses) || !Array.isArray(diags)) return null;
  // 1. Les comptes et leurs types.
  const comptes = new Map();   // cle → { [type]: ms }
  for (const r of lignes) {
    const t = typeDeLigne(r && r.id); if (!t) continue;
    const d = dateLigne(r); if (!d) continue;
    const c = cleCompte(r.owner, t.uid);
    const x = comptes.get(c) || {}; if (!x[t.type] || d > x[t.type]) x[t.type] = d; comptes.set(c, x);
  }
  const actifs = [...comptes.entries()].filter(([, x]) => Object.values(x).some((d) => maintenant - d <= ACTIF_MS));
  const types = {};
  for (const type of Object.keys(TYPES)) {
    const avec = actifs.filter(([, x]) => x[type]);
    const frais = avec.filter(([, x]) => maintenant - x[type] <= MUET_MS);
    const dernier = avec.reduce((m, [, x]) => Math.max(m, x[type]), 0) || null;
    const etat = avec.length < MIN_COMPTES ? (frais.length ? 'ok' : 'pas_su') : (frais.length ? 'ok' : 'panne');
    types[type] = { etat, dernier: iso(dernier), comptes: avec.length, frais: frais.length };
  }
  // 2. Les adresses (dernière réponse par compte, dans la fenêtre).
  const parAdresse = new Map();   // cle → { erreurs: Set, succes: Set, st, dernier }
  for (const r of reponses) {
    const m = /^harvest_(\d+)_seen_urls$/.exec(String((r && r.id) || '')); if (!m) continue;
    const c = cleCompte(r.owner, m[1]);
    for (const [cle, v] of Object.entries(objet(r && r.rep))) {
      if (!adresseJugeable(cle)) continue;
      const at = ms(objet(v).at); const st = Number(objet(v).st);
      if (!at || maintenant - at > FENETRE_ADRESSE_MS || !Number.isFinite(st)) continue;
      const a = parAdresse.get(cle) || { erreurs: new Set(), succes: new Set(), st: null, dernier: 0, navs: new Set() };
      if (estErreur(st)) { a.erreurs.add(c); if (at >= a.dernier) { a.st = st; a.dernier = at; } if (!a.premier || at < a.premier) a.premier = at; }
      else if (estSucces(st)) a.succes.add(c);
      parAdresse.set(cle, a);
    }
  }
  // Les compteurs « commandes absentes » de chaque navigateur (aujourd'hui ou hier).
  const diagTypes = {};
  const changements = changementsDe(diags, maintenant);
  for (const r of diags) {
    const dg = objet(r && r.diag);
    const n = { ...objet(objet(dg.hier).n), ...objet(objet(dg.auj).n) };
    for (const [k, type] of Object.entries(DIAG_TYPES)) {
      if (!(Number(n[k]) > 0)) continue;
      (diagTypes[type] = diagTypes[type] || new Set()).add(String(r.id));
      const cle = DIAG_ADRESSE[k];
      if (!cle) continue;   // 23 déc. : aucune adresse désignée (my_orders retirée)
      const a = parAdresse.get(cle) || { erreurs: new Set(), succes: new Set(), st: null, dernier: 0, navs: new Set() };
      a.navs.add(String(r.id)); if (!a.st) a.st = 404;
      parAdresse.set(cle, a);
    }
  }
  const adresses = [];
  for (const [cle, a] of parAdresse) {
    const parComptes = a.erreurs.size >= MIN_COMPTES && a.erreurs.size > a.succes.size;
    const parNavs = a.navs.size >= MIN_COMPTES;
    if (!parComptes && !parNavs) continue;
    adresses.push({ cle, st: a.st || 404, comptes: a.erreurs.size, succes: a.succes.size, navigateurs: a.navs.size, types: ADRESSES_TYPES[cle] || [], dernier: iso(a.dernier), ...(a.premier ? { premier: iso(a.premier) } : {}) });
  }
  adresses.sort((x, y) => y.comptes - x.comptes || x.cle.localeCompare(y.cle));
  // 3. Les problèmes.
  const problemes = [];
  for (const [type, t] of Object.entries(types)) if (t.etat === 'panne') problemes.push({ cle: `type:${type}`, sorte: 'type', type, depuis: t.dernier, comptes: t.comptes });
  // (14 déc., Julien : « pourquoi je reçois ça ») Une adresse morte n'est un PROBLÈME que si une donnée manque :
  // l'un des types qu'elle sert n'est pas « ok ». Ventes et achats lus par un autre chemin (my_orders retiré le
  // 23 nov.) ⇒ rien à dire ; une adresse qui ne sert aucun type suivi ⇒ rien à dire. Elle reste dans `adresses`
  // (Paramètres → Tout va bien ?), elle ne sonne plus.
  // Le type est « ok » mais n'a rien reçu DEPUIS la dernière erreur de l'adresse ⇒ l'alerte précoce reste (avant les 24 h).
  // (19 déc., Julien : « pourquoi je reçois ça ») La donnée reçue APRÈS la PREMIÈRE erreur de l'adresse (sur un compte) : elle
  // arrive par une autre route, l'adresse morte n'est que ré-essayée (une fois par jour et par compte) — rien ne manque. Avant :
  // la comparaison à la DERNIÈRE erreur rouvrait l'incident à chaque ré-essai (16, 17, 18, 19 déc. : « en panne », « c'est
  // reparti », « risquent de ne plus être lus », alors que les messages étaient lus).
  const manque = (a) => (a.types || []).some((t) => {
    const ty = types[t];
    if (!ty || ty.etat !== 'ok') return true;
    const d = ms(ty.dernier);
    return !(d > ms(a.premier || a.dernier));
  });
  for (const a of adresses.slice(0, ADRESSES_MAX)) if (manque(a)) problemes.push({ cle: `adresse:${a.cle}`, sorte: 'adresse', adresse: a.cle, st: a.st, comptes: a.comptes, navigateurs: a.navigateurs, types: a.types });
  // 23 déc. : un « Tout arrêter » actif du propriétaire est porté par chaque problème (il est peut-être la cause : une extension
  //    d'avant la 5.794 ne relisait plus les favoris pendant un arrêt) — dit en tête du message, avec « Reprendre ».
  const arret = arretToutActif(arrets);
  if (arret) for (const p of problemes) p.arret = arret;
  return { at: iso(maintenant), actifs: actifs.length, types, adresses: adresses.slice(0, ADRESSES_MAX), problemes, changements, diag: Object.fromEntries(Object.entries(diagTypes).map(([k, s]) => [k, s.size])), ...(arret ? { arret } : {}) };
}
// (19 déc., ext. 5.718 `routesadaptatives`) « CHANGEMENTS DE VINTED » : ce que chaque navigateur a vu changer (`derives` de sa
// fiche : notion, ancienne adresse, nouvelle, code, repris ou non — des chemins faits de mots, aucune valeur), regroupé par
// changement, sur 7 jours. Au PROPRIÉTAIRE seul (`capturesProprietaire`) ; jamais dans `capturesPubliques`.
const NOTIONS_DERIVE = new Set(['boite', 'annonces', 'commandes', 'transactions', 'favoris', 'bordereaux', 'profil']);
const cheminSur = (c) => (typeof c === 'string' && /^\/[\w{}./-]{0,119}$/.test(c) ? c : null);
export function changementsDe(diags, maintenant = Date.now()) {
  const m = new Map();
  for (const r of Array.isArray(diags) ? diags : []) {
    for (const x of Array.isArray(r && r.dv) ? r.dv.slice(0, 20) : []) {
      const o = objet(x); const at = Number(o.at) || 0;
      if (!NOTIONS_DERIVE.has(o.n) || !cheminSur(o.de) || !(maintenant - at <= 7 * 864e5) || at > maintenant + 6e4) continue;
      const vers = o.vers == null ? null : cheminSur(o.vers);
      const cle = `${o.n}|${o.de}|${vers || ''}`;
      const c = m.get(cle) || { notion: o.n, de: o.de, vers, st: String(o.st || '').replace(/[^\w]/g, '').slice(0, 8), repris: !!vers && o.ok === true, navigateurs: new Set(), dernier: 0 };
      c.navigateurs.add(String(r.id)); if (at > c.dernier) { c.dernier = at; c.st = String(o.st || '').replace(/[^\w]/g, '').slice(0, 8); }
      if (vers && o.ok === true) c.repris = true;
      m.set(cle, c);
    }
  }
  // Un échec sans reprise est effacé par une reprise vue ensuite pour la même notion et la même ancienne adresse.
  const l = [...m.values()].map((c) => ({ ...c, navigateurs: c.navigateurs.size, dernier: iso(c.dernier) }));
  const repris = new Set(l.filter((c) => c.repris).map((c) => `${c.notion}|${c.de}`));
  return l.filter((c) => c.repris || !repris.has(`${c.notion}|${c.de}`)).sort((a, b) => (ms(b.dernier) || 0) - (ms(a.dernier) || 0)).slice(0, CHANGEMENTS_MAX);
}

// ── LES TEXTES (fixes, sans aucune donnée d'un vendeur) ─────────────────────
const MOIS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export function jourCourt(v) {
  const t = ms(v); if (!t) return '';
  try {
    const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'numeric' }).formatToParts(new Date(t));
    const j = Number((p.find((x) => x.type === 'day') || {}).value), m = Number((p.find((x) => x.type === 'month') || {}).value);
    return j && m ? `${j} ${MOIS[m - 1]}` : '';
  } catch (_) { return ''; }
}
const liste = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} et ${l[l.length - 1]}`);
const chemin = (cle) => String(cle || '').replace(/^[A-Z]+ /, '');
// (16 déc., alerte de la boîte reçue deux fois par canal) Le texte VISIBLE dit quoi, depuis quand, et QUOI FAIRE en mots
// simples ; la cause technique (« /api/v2/inbox répond 404 sur 3 comptes ») part dans `pourquoi` : la section « Pourquoi ? »
// de l'e-mail et Paramètres → Tout va bien ?, jamais le corps de la notification.
//   { title: 'Lectures de Vinted en panne', body: 'Les messages ne sont plus lus depuis le 14 déc. Ouvre tes messages…', pourquoi: 'Vinted a changé une adresse (…).' }
export const GESTES = Object.freeze({
  boite: 'Ouvre tes messages sur vinted.fr une fois, sur chaque compte : VRM y apprend la nouvelle adresse.',
  ventes: 'Ouvre « Mes commandes » sur vinted.fr.',
  achats: 'Ouvre « Mes commandes » sur vinted.fr.',
});
export const GESTE_DEFAUT = 'Ouvre Vinted sur un de tes comptes ; si rien ne repart demain, lance une session Claude.';
const gestesDe = (types) => [...new Set(types.map((t) => GESTES[t] || GESTE_DEFAUT))];
const majuscule = (t) => String(t || '').replace(/^./, (c) => c.toUpperCase());
export function texteProblemes(problemes) {
  const l = Array.isArray(problemes) ? problemes : [];
  if (!l.length) return null;
  const tps = l.filter((p) => p.sorte === 'type');
  const adr = l.filter((p) => p.sorte === 'adresse');
  const preuve = (a) => `${chemin(a.adresse)} répond ${a.st}${a.comptes ? ` sur ${a.comptes} compte${a.comptes > 1 ? 's' : ''}` : a.navigateurs ? ` dans ${a.navigateurs} navigateurs` : ''}`;
  const phrases = [];
  let types = [];
  if (tps.length) {
    const noms = tps.map((p) => NOMS[p.type]);
    const pluriel = tps.length > 1 || /^les /.test(noms[0]);
    const depuis = tps.map((p) => ms(p.depuis)).filter(Boolean).reduce((m, t) => Math.max(m, t), 0);
    phrases.push(`${majuscule(liste(noms))} ne ${pluriel ? 'sont' : 'est'} plus ${accordLu(tps)} depuis le ${jourCourt(depuis) || 'dernier passage'}.`.replace(/\.\.$/, '.'));
    types = tps.map((p) => p.type);
  }
  const seuls = adr.filter((a) => !(a.types || []).some((t) => types.includes(t)));
  const typesSeuls = [...new Set(seuls.flatMap((a) => a.types || []))];
  if (typesSeuls.length) {
    const noms = typesSeuls.map((t) => NOMS[t]).filter(Boolean);
    phrases.push(`${majuscule(liste(noms))} risque${noms.length > 1 || /^les /.test(noms[0] || '') ? 'nt' : ''} de ne plus être ${accordLu(typesSeuls.map((type) => ({ type })))}.`);
    types = types.concat(typesSeuls);
  }
  // 23 déc. : « Tout arrêter » posé ⇒ dit EN TÊTE (la cause probable, et LE geste) — « Tu as touché Tout arrêter le … sur … ».
  const ar = (l.find((p) => p && p.arret) || {}).arret;
  if (ar) phrases.unshift(phraseArretSonde(ar));
  const corps = phrases.concat(ar ? [] : gestesDe(types.length ? types : [''])).join(' ');   // l'arrêt porte LE geste (« Reprendre »)
  const titre = tps.length ? 'Lectures de Vinted en panne' : 'Une adresse de Vinted a changé';
  return { title: titre, body: corps.slice(0, 240), pourquoi: adr.length ? `Vinted a changé une adresse (${adr.map(preuve).join(' ; ')}).` : 'Aucune donnée de ce type n’est arrivée depuis 24 h sur les comptes actifs.' };
}
// « Tu as touché « Tout arrêter » le 21 déc. à 22:45 sur Chrome · Mac : touche « Reprendre » dans VRM. »
export function phraseArretSonde(a) {
  if (!a || !(Number(a.at) > 0)) return '';
  const fmt = (o) => { try { return new Intl.DateTimeFormat('fr-FR', { ...o, timeZone: 'Europe/Paris' }).format(new Date(Number(a.at))); } catch (_) { return ''; } };
  const quand = `${fmt({ day: 'numeric', month: 'short' }) || jourCourt(Number(a.at))}${fmt({ hour: '2-digit', minute: '2-digit' }) ? ' à ' + fmt({ hour: '2-digit', minute: '2-digit' }) : ''}`;
  const ap = a.ap ? [NAVS_AP[a.ap.nav] || '', SYS_AP[a.ap.sys] || ''].filter(Boolean).join(' · ') : '';
  const ou = a.ou === 'app' ? 'dans VRM' : `sur ${ap || 'un autre navigateur'}`;
  return `Tu as touché « Tout arrêter » le ${quand} ${ou} : touche « Reprendre » dans VRM.`;
}
// « Les messages sont de nouveau lus. » — UNE fois, quand l'incident dit est fini.
export function texteRevenus(cles) {
  const types = [...new Set((Array.isArray(cles) ? cles : []).flatMap((k) => {
    const m = /^type:(.+)$/.exec(String(k)); if (m) return [m[1]];
    const a = /^adresse:(.+)$/.exec(String(k)); return a ? (ADRESSES_TYPES[a[1]] || []) : [];
  }))].filter((t) => NOMS[t]);
  if (!types.length) return { title: 'Lectures de Vinted : c’est reparti', body: 'La lecture de Vinted répond de nouveau. Rien à faire.' };
  const noms = types.map((t) => NOMS[t]);
  const pluriel = types.length > 1 || /^les /.test(noms[0]);
  return { title: 'Lectures de Vinted : c’est reparti', body: `${majuscule(liste(noms))} ${pluriel ? 'sont' : 'est'} de nouveau ${accordLu(types.map((type) => ({ type })))}. Rien à faire.` };
}
// « lues » (féminin pluriel), « lus » (masculin pluriel), « lu » (singulier).
function accordLu(tps) {
  const fem = { ventes: true, achats: false, annonces: true, profil: false, boite: false, argent: false, favoris: false };
  if (tps.length === 1) { const t = tps[0].type; return t === 'profil' || t === 'argent' ? 'lu' : fem[t] ? 'lues' : 'lus'; }
  return tps.every((p) => fem[p.type]) ? 'lues' : 'lus';
}

// ── LE MÉMO « une fois par INCIDENT » (pur) ─────────────────────────────────
// (16 déc.) Avant : « une fois par jour et par problème » (`dits[cle] = jour`) — et la clé du journal portait le jour :
// la panne de la boîte (14 déc.) est partie deux fois par canal (15 et 16 déc.), et serait repartie chaque jour.
// Désormais un INCIDENT est la donnée qui manque (`type:boite`) — l'adresse morte qui la sert et la donnée muette sont
// le même incident. Il est dit UNE fois ; rien de plus tant qu'il dure ; FINI seulement quand la sonde voit cette donnée
// « ok » (« pas su » ne finit rien) ⇒ « c'est reparti » une fois ; une nouvelle panne ensuite est redite.
export function clesIncident(p) {
  if (!p) return [];
  if (p.sorte === 'type') return [`type:${p.type}`];
  const t = Array.isArray(p.types) ? p.types.filter(Boolean) : [];
  return t.length ? t.map((x) => `type:${x}`) : [`adresse:${p.adresse}`];
}
function incidentFini(cle, jugement) {
  const m = /^type:(.+)$/.exec(String(cle));
  if (m) { const t = objet(objet(jugement.types)[m[1]]); return t.etat === 'ok'; }
  const a = /^adresse:(.+)$/.exec(String(cle));
  if (a) { const ty = ADRESSES_TYPES[a[1]] || []; return !(jugement.adresses || []).some((x) => x && x.cle === a[1]) || (ty.length > 0 && ty.every((t) => objet(objet(jugement.types)[t]).etat === 'ok')); }
  return true;
}
export function problemesADire(etat, problemes) {
  const dits = objet(objet(etat).dits);
  return (Array.isArray(problemes) ? problemes : []).filter((p) => clesIncident(p).some((k) => !dits[k]));
}
// Les incidents DITS qui sont finis à ce passage (la donnée revue « ok »).
export function incidentsRevenus(precedent, jugement) {
  const encore = new Set((jugement.problemes || []).flatMap(clesIncident));
  return Object.keys(objet(objet(precedent).dits)).filter((k) => !encore.has(k) && incidentFini(k, jugement));
}
export function etatApres(precedent, jugement, aDire, jour) {
  const p = objet(precedent);
  const finis = new Set(incidentsRevenus(p, jugement));
  const dits = {};
  // Un incident dit reste dit tant qu'il n'est pas FINI (encore en cours, ou « pas su ») : il ne se redit pas.
  for (const [k, v] of Object.entries(objet(p.dits))) if (!finis.has(k)) dits[k] = v;
  for (const x of aDire) for (const k of clesIncident(x)) if (!dits[k]) dits[k] = jour;
  const debuts = {};
  for (const x of jugement.problemes || []) debuts[x.cle] = objet(p.debuts)[x.cle] || jugement.at;
  return { v: 1, rev: Number(p.rev) || 0, at: jugement.at, actifs: jugement.actifs, types: jugement.types, adresses: jugement.adresses, problemes: jugement.problemes, changements: Array.isArray(jugement.changements) ? jugement.changements : [], diag: jugement.diag, dits, debuts, ...(jugement.arret ? { arret: jugement.arret } : {}) };
}

// ── LA PROJECTION PUBLIQUE (/api/sante → les écrans de TOUS les clients) ────
// Des mots fixes et des dates : quels types sont en panne et depuis quand. Un état de
// plus de 36 h n'est plus su (`perime`) : il ne dit RIEN, ni panne ni feu vert.
export function capturesPubliques(data, maintenant = Date.now()) {
  const d = objet(data);
  const at = ms(d.at);
  if (!at) return null;
  const perime = maintenant - at > PERIME_MS;
  const pannes = [];
  if (!perime) for (const type of Object.keys(TYPES)) {
    const t = objet(objet(d.types)[type]);
    if (t.etat === 'panne') pannes.push({ type, depuis: ms(t.dernier) ? iso(ms(t.dernier)) : null });
  }
  return { at: iso(at), perime, pannes };
}
// Ce que voit le propriétaire (Paramètres → Tout va bien ?, ses alertes) : chaque type,
// sa dernière écriture et son état, les adresses en erreur.
export function capturesProprietaire(data, maintenant = Date.now()) {
  const d = objet(data);
  const at = ms(d.at);
  if (!at) return null;
  const perime = maintenant - at > PERIME_MS;
  const types = Object.keys(TYPES).map((type) => {
    const t = objet(objet(d.types)[type]);
    return { type, etat: perime ? 'pas_su' : (['ok', 'panne', 'pas_su'].includes(t.etat) ? t.etat : 'pas_su'), dernier: ms(t.dernier) ? iso(ms(t.dernier)) : null, comptes: Number(t.comptes) || 0, frais: Number(t.frais) || 0 };
  });
  const adresses = perime ? [] : (Array.isArray(d.adresses) ? d.adresses : []).slice(0, ADRESSES_MAX).map((a) => ({ cle: String(objet(a).cle || '').slice(0, 160), st: Number(objet(a).st) || null, comptes: Number(objet(a).comptes) || 0, navigateurs: Number(objet(a).navigateurs) || 0 }));
  const changements = perime ? [] : (Array.isArray(d.changements) ? d.changements : []).slice(0, CHANGEMENTS_MAX).map((c) => ({ notion: String(objet(c).notion || '').slice(0, 20), de: String(objet(c).de || '').slice(0, 120), vers: objet(c).vers ? String(objet(c).vers).slice(0, 120) : null, st: String(objet(c).st || '').slice(0, 8), repris: objet(c).repris === true, navigateurs: Number(objet(c).navigateurs) || 0, dernier: objet(c).dernier || null }));
  return { at: iso(at), perime, actifs: Number(d.actifs) || 0, types, adresses, changements };
}

// ── LE PASSAGE (entrées et sorties injectées) ───────────────────────────────
//   lireLignes()   → [{ id, owner, cap, updated_at }] · null
//   lireReponses() → [{ id, owner, rep }] · null
//   lireDiags()    → [{ id, owner, diag }] · null
//   lireEtat()     → objet · null (absente) · undefined (pas su)
//   ecrireEtat(precedent, etat) → true seulement si la base a confirmé (comparer-et-échanger)
//   alerter(signal) → { notifiees } (le journal des alertes de production, au propriétaire)
//   courriel({ sujet, texte }) → { issue } · null (envoi pas configuré : rien)
//   jourDe(ms)     → 'AAAA-MM-JJ' (Paris)
//   lireArrets()   → { lignes, tout } du PROPRIÉTAIRE · null (pas lu : rien n'est dit de l'arrêt, le reste est jugé)
export async function passageSondeCaptures({ maintenant = Date.now(), lireLignes, lireReponses, lireDiags, lireArrets = null, lireEtat, ecrireEtat, alerter, courriel, jourDe }) {
  const [lignes, reponses, diags, arrets] = await Promise.all([lireLignes(), lireReponses(), lireDiags(), typeof lireArrets === 'function' ? Promise.resolve().then(lireArrets).catch(() => null) : null]);
  const jugement = jugerCaptures({ lignes, reponses, diags, arrets, maintenant });
  if (!jugement) return { fait: false, raison: 'lecture ratée : rien jugé, rien envoyé' };
  const precedent = await lireEtat();
  if (precedent === undefined) return { fait: false, raison: 'état illisible : rien envoyé', problemes: jugement.problemes.length };
  const jour = jourDe(maintenant);
  const aDire = problemesADire(precedent, jugement.problemes);
  const revenus = incidentsRevenus(precedent, jugement);
  const suite = etatApres(precedent, jugement, aDire, jour);
  if (!(await ecrireEtat(precedent, suite))) return { fait: false, raison: 'état pas écrit : rien envoyé (sinon à chaque passage)', problemes: jugement.problemes.length };
  if (!aDire.length && !revenus.length) return { fait: true, problemes: jugement.problemes.length, envoye: false, types: jugement.types };
  const erreur = (e) => ({ erreur: String((e && e.message) || e).slice(0, 120) });
  const cleJournal = (l) => l.join('|').replace(/[^\w:.-]/g, '').slice(0, 60);
  let notif = null, mail = null, t = null;
  if (aDire.length) {
    // La clé du journal : l'INCIDENT (les données nouvellement en panne et le jour où il a COMMENCÉ — fixe tant qu'il dure).
    const neuves = [...new Set(aDire.flatMap(clesIncident))].filter((k) => !objet(objet(precedent).dits)[k]);
    t = texteProblemes(aDire);
    try { notif = await alerter({ type: 'captures', cle: cleJournal(['captures', jour].concat(neuves)), titre: t.title, corps: t.body, compteur: false, tag: 'vrm-sonde-captures' }); } catch (e) { notif = erreur(e); }
    try { mail = typeof courriel === 'function' ? await courriel(mailSonde(t)) : null; } catch (e) { mail = erreur(e); }
  }
  let reparti = null;
  if (revenus.length) {
    const tr = texteRevenus(revenus);
    reparti = { texte: tr.body };
    try { reparti.notif = await alerter({ type: 'captures', cle: cleJournal(['captures', 'reparti', jour].concat(revenus)), titre: tr.title, corps: tr.body, compteur: false, tag: 'vrm-sonde-captures' }); } catch (e) { reparti.notif = erreur(e); }
    try { reparti.mail = typeof courriel === 'function' ? await courriel(mailReparti(tr)) : null; } catch (e) { reparti.mail = erreur(e); }
  }
  return { fait: true, problemes: jugement.problemes.length, envoye: aDire.length > 0, ...(aDire.length ? { dits: aDire.map((p) => p.cle), texte: t.body, notif, mail } : {}), ...(reparti ? { reparti } : {}) };
}

// (19 déc.) « Détail : Paramètres → Tout va bien ? » sous une alerte se lisait « tout va bien » : le nom de la rubrique, pas l'écran.
export const DETAIL_PROPRIO = 'Le détail technique, pour toi seul : Paramètres, rubrique « Lectures de Vinted ».';
// (11 déc., lot emails-da-vrm) L'alerte au propriétaire passe par LE gabarit des e-mails (api/_lib/mail-gabarit.js) :
// le même sujet, les mêmes faits (le problème, où voir le détail, une fois par jour), texte brut ET HTML.
export function mailSonde(t) {
  const { texte, html } = gabaritMail({
    titre: t.title, surtitre: 'Alerte', paras: [t.body], suite: [...(t.pourquoi ? [`Pourquoi ? ${t.pourquoi}`] : []), DETAIL_PROPRIO],
    bouton: { mot: 'Ouvrir Paramètres', url: `${SITE}/?tab=settings` },
    pied: { texte: 'Cette alerte part une fois par panne. Un message te dira quand c’est reparti.' },
  });
  return { sujet: `VRM : ${t.title}`, texte, html };
}
// (16 déc.) « C'est reparti » : une fois, quand l'incident dit est fini.
export function mailReparti(t) {
  const { texte, html } = gabaritMail({
    titre: t.title, surtitre: 'Info', paras: [t.body], suite: [DETAIL_PROPRIO],
    bouton: { mot: 'Ouvrir Paramètres', url: `${SITE}/?tab=settings` },
    pied: { texte: 'Ce message part une fois, à la fin d’une panne.' },
  });
  return { sujet: `VRM : ${t.title}`, texte, html };
}

// Les lectures de la base (le cron les branche sur `fetchPaginated`) : projections seules.
export const SELECT_LIGNES = 'id,owner,updated_at,cap:meta->>capturedAt';
export const requetesLignes = () => Object.values(TYPES).map((s) => `app_data?id=like.harvest_*_${s}&select=${SELECT_LIGNES}`);
export const REQ_REPONSES = 'app_data?id=like.harvest_*_seen_urls&select=id,owner,rep:data->reponses';
export const REQ_DIAGS = 'app_data?id=like.ext_appareil_*&select=id,owner,diag:data->diag,dv:data->derives';
// 23 déc. : l'arrêt « Tout arrêter » du PROPRIÉTAIRE — ses lignes `actions_compte_*` (projetées) et son réglage (projeté de `main`).
export const reqArretsLignes = (owner) => `app_data?owner=eq.${encodeURIComponent(owner)}&id=like.actions_compte_*&select=id,ta:data->ta,ap:data->ap,v:data->>v,pub:data->>at`;
export const reqArretTout = (owner) => `app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.main&select=tout:data->vinted_discretion->tout`;

// ── LA LECTURE DE LA LIGNE D'ÉTAT POUR LES ROUTES (/api/sante, ?mode=alertes) ──
// Trois états : objet · null (absente ou illisible : la route dit « pas su », jamais
// « tout va bien »). Gardée 30 s par instance, comme `statutPourSante`.
import { sbCle as sbCleSonde } from './cle.js';
import { gabaritMail, SITE } from './mail-gabarit.js';
import { fetchAvecDelai as fetchSonde } from './fetch-delai.js';
let memoSonde = null;
// Projetée : ce que les deux projections lisent, jamais `data` entière (§4.4 ; les dits et débuts restent au serveur).
export const SELECT_ROUTE = 'at:data->at,actifs:data->actifs,types:data->types,adresses:data->adresses,changements:data->changements';
export async function lireSondeCaptures({ env = process.env, fetcher = fetchSonde, maintenant = Date.now() } = {}) {
  if (memoSonde && maintenant - memoSonde.t < 30e3) return memoSonde.v;
  const service = env.SUPABASE_SERVICE_KEY || '';
  let v = null;
  if (service) {
    try {
      const url = env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
      const r = await fetcher(`${url}/rest/v1/app_data?owner=eq.${NEUTRE}&id=eq.${ID_SONDE}&select=${SELECT_ROUTE}&limit=1`, { headers: sbCleSonde(service) });
      if (r && r.ok) { const j = await r.json().catch(() => null); v = Array.isArray(j) && j[0] && j[0].at ? j[0] : null; }
    } catch (_) { v = null; }
  }
  memoSonde = { t: maintenant, v };
  return v;
}
export const oublierSondeCaptures = () => { memoSonde = null; };
