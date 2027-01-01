// api/_lib/notif-redaction.js
// ────────────────────────────────────────────────────────────────────────────
// (15 nov.) LA RÈGLE DE RÉDACTION D'UNE NOTIFICATION — une, partagée.
//
// Julien (15 nov., capture de son iPhone) : « Fais de plus belles notifications ».
// On y lisait « n° 37451417 est relié à VRM » (l'identifiant d'un compte, pas un
// nom), « Vendu 62 € · N°215 » (sans la paire), « à déposer avant le 23/11/2026 »
// (une date de machine), « Dernier : Nouvelle offre · « New balance 9060 vert et
// blanc taille 38 » · <pseudo de l’acheteuse> — expire en 24h. » (trop long, et le pseudo
// de l'acheteur). Récit : docs/passation/2026-11-15-notifications-belles.md.
//
// LA RÈGLE (chaque texte de notification la suit) :
//   · titre ≤ 40 caractères, qui dit l'essentiel (« Vendu 62 € · Nike Air Max 1 ») ;
//   · corps ≤ 90 caractères, avec le geste ;
//   · dates EN CLAIR, heure de Paris (« demain 10 h », « lun. 23 nov. 10 h ») ;
//   · montants « 62 € » / « 61,20 € » ;
//   · JAMAIS un identifiant technique (n° de compte, de transaction, uid, code
//     machine) ni le pseudo d'un acheteur ; le N° de rangement « N°215 » quand il
//     est sûr (lu par identité, jamais deviné) ;
//   · la langue du compte (fr, en, es, it, de — `user_metadata.langue`), le
//     français par défaut.
// `rediger({ sorte, ...donnees }, { langue, maintenant, relatif })` fabrique le
// texte d'une sorte ; `api/_lib/push.js` (`sendPushToAll`) le refait dans la
// langue du vendeur au moment d'envoyer. Les fabriques (notif-apercus.js,
// src/compteRelie.js, src/prixAchatVente.js) passent par ici.
// Pur : aucune lecture, aucune écriture, aucun module Node — l'app l'importe.
// ────────────────────────────────────────────────────────────────────────────


export const TITRE_MAX = 40;
export const CORPS_MAX = 90;
export const LANGUES_NOTIF = ['fr', 'en', 'es', 'it', 'de'];
const LOCALES = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
export const langueNotif = (l) => { const x = String(l == null ? '' : l).toLowerCase().slice(0, 2); return LANGUES_NOTIF.includes(x) ? x : 'fr'; };

export const str = (v) => String(v == null ? '' : v);
// Les blancs ramenés à une espace — SAUF l'insécable (« 62\u00a0€ » reste collé).
const BLANCS = /[^\S\u00a0\u202f]+/g;
export const espaces = (s) => str(s).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(BLANCS, ' ').trim();

// Couper sans casser un mot : au dernier espace avant la limite, puis « … ».
export function couperMot(s, n) {
  const x = espaces(s);
  if (x.length <= n) return x;
  const tete = x.slice(0, n - 1);
  const i = tete.lastIndexOf(' ');
  return (i >= Math.floor(n * 0.6) ? tete.slice(0, i) : tete).replace(/[\s·,:;—–-]+$/, '') + '…';
}

// Un corps de plusieurs phrases trop long : on garde les phrases ENTIÈRES qui tiennent
// (« Vendu : 9 ventes · 412 €. Reçu : 380 €. … »), jamais une phrase coupée au milieu ;
// une seule phrase trop longue ⇒ coupée sur un mot.
export function couperPhrases(s, n) {
  const x = espaces(s);
  if (x.length <= n) return x;
  // (15 nov., rouges-connus) SANS « lookbehind » `(?<=…)` : ce fichier est aussi dans le paquet de l'app,
  // et Safari < 16.4 refuse de LIRE un paquet qui en contient un (audit-safari). Même découpe : après
  // . ! ? suivi d'espaces, les espaces retirés.
  const phrases = x.replace(/([.!?])\s+/g, '$1\u0000').split('\u0000');
  let out = '';
  for (const p of phrases) { const t = out ? `${out} ${p}` : p; if (t.length > n - 2) break; out = t; }
  return out && out.length >= n * 0.4 ? `${out} …` : couperMot(x, n);
}

// ── LES IDENTIFIANTS TECHNIQUES ─────────────────────────────────────────────
// Deux niveaux :
//   · PARTOUT (`sansIdentifiant`, appliqué par notif-belle.js à tout ce qui sonne) :
//     un uuid, une clé de ligne (`harvest_…`, `email_…`) — jamais un geste ;
//   · dans les textes de CETTE règle (`sansIdentifiant(s, { strict: true })`) : en
//     plus « n° 37451417 » (un compte) et un nombre nu de 9 chiffres ou plus (un n°
//     de transaction). Un n° de SUIVI d'un transporteur (« XW000000051TS »,
//     « Mondial Relay n°87654321 ») reste ailleurs : il est imprimé sur le colis et
//     le point relais le demande. Le N° de rangement (« N°215 », « B125 ») et un code
//     de retrait restent toujours : ce sont des gestes.
const RE_IDS = [
  /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi,
  /\b(?:harvest|email|vinted|push|vc|lbc|ebay)_[A-Za-z0-9_]{3,}\b/g,
];
const RE_IDS_STRICTS = [
  /\bn[°ºo]\s*\d{6,}\b/gi,
  // Un nombre nu de 9 chiffres ou plus, sans lettre, virgule ni point collés. Le caractère d'avant est
  // PRIS dans `$1` et rendu tel quel (Safari < 16.4 ne lit pas `(?<!…)`, voir `couperPhrases`).
  [/(^|[^\w,.])\d{9,}(?![\w,.])/g, '$1 '],
];
export function sansIdentifiant(s, { strict = false } = {}) {
  let x = str(s);
  for (const e of strict ? [...RE_IDS, ...RE_IDS_STRICTS] : RE_IDS) { const [re, par] = Array.isArray(e) ? e : [e, ' ']; x = x.replace(re, par); }
  return x.replace(/\(\s*\)/g, ' ').replace(/(?:\s*·\s*){2,}/g, ' · ').replace(/\s+,/g, ',')
    .replace(BLANCS, ' ').replace(/^[\s·:—–-]+/, '').replace(/[\s·:—–-]+$/, '').trim();
}
export const aUnIdentifiant = (s, { strict = true } = {}) => (strict ? [...RE_IDS, ...RE_IDS_STRICTS] : RE_IDS).some((e) => { const re = Array.isArray(e) ? e[0] : e; re.lastIndex = 0; const ok = re.test(str(s)); re.lastIndex = 0; return ok; });

// ── LES MONTANTS ────────────────────────────────────────────────────────────
// « 62 € », « 61,20 € » (« €62 » en anglais). Illisible ⇒ '' (jamais « 0 € »).
export function nombreEuros(v) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v > 0 ? v : null;
  const m = /(\d{1,6}(?:[ .  ]\d{3})*(?:[.,]\d{1,2})?)/.exec(str(v));
  if (!m) return null;
  let s = m[1].replace(/[   ]/g, '');
  if (/^\d{1,3}(?:\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}
export function montantClair(v, langue = 'fr') {
  const n = nombreEuros(v);
  if (n == null) return '';
  const c = Math.round(n * 100);
  const sep = langue === 'en' ? '.' : ',';
  const txt = c % 100 === 0 ? String(c / 100) : (c / 100).toFixed(2).replace('.', sep);
  // Espace insécable avant « € » : jamais « 62 » en fin de ligne et « € » sur la suivante.
  return langue === 'en' ? `€${txt}` : `${txt}\u00a0€`;
}

// ── LE NOM COURT D'UN ARTICLE ───────────────────────────────────────────────
// « New balance 9060 vert et blanc taille 38 » ⇒ « 9060 vert/blanc T38 » ; « Nike
// Air Max 1 » reste tel quel. Dans l'ordre, seulement tant que c'est trop long :
// la taille en « T38 », « vert et blanc » en « vert/blanc », la marque en tête
// retirée (s'il reste un modèle d'au moins deux mots), puis coupé sur un mot.
const MARQUES = ['new balance', 'nike', 'adidas originals', 'adidas', 'asics', 'puma', 'reebok', 'vans', 'converse', 'salomon', 'saucony', 'hoka one one', 'hoka', 'on running', 'veja', 'timberland', 'dr. martens', 'dr martens', 'birkenstock', 'onitsuka tiger', 'balenciaga', 'yeezy', 'fila', 'diadora', 'le coq sportif', 'lacoste', 'karhu', 'mizuno', 'autry', 'golden goose', 'common projects', 'ugg', 'crocs', 'clarks'];
export const NOM_COURT_MAX = 24;
export function nomCourt(titre, max = NOM_COURT_MAX) {
  let t = espaces(titre).replace(/^[«"“'\s]+|[»"”'\s]+$/g, '');
  if (!t) return '';
  t = sansIdentifiant(t, { strict: true });
  const compacter = (x) => x
    .replace(/\b(?:taille|pointure|size|talla|taglia|größe|groesse|gr\.?|t\.)\s*:?\s*(\d{2}(?:[.,]5)?|\d{1,2}(?:[.,]5)?\s?(?:us|uk|eu))\b/gi, (m, n) => `T${n.replace(/\s/g, '').toUpperCase()}`)
    .replace(/(\p{L}+)\s+(?:et|and|y|e|und)\s+(\p{L}+)/gu, '$1/$2');
  if (t.length > max) t = compacter(t);
  if (t.length > max) {
    const bas = t.toLowerCase();
    const m = MARQUES.find((b) => bas.startsWith(b + ' '));
    if (m) { const reste = t.slice(m.length).trim(); if (reste.split(/\s+/).length >= 2) t = reste; }
  }
  return t.length > max ? couperMot(t, max) : t;
}

// ── LES DATES EN CLAIR (heure de Paris) ─────────────────────────────────────
// Entrées : un instant (ms, ISO avec heure), « AAAA-MM-JJ » (un jour, sans heure),
// « JJ/MM/AAAA [à] HH:MM » ou « JJ/MM » (lus dans les e-mails, heure de Paris).
// Rend `{ texte, relatif }` ou null (illisible ⇒ rien d'inventé) :
//   aujourd'hui 18 h · demain 10 h · lun. 23 nov. 10 h · lun. 23 nov.
// `relatif: false` (rangée pour plus tard : heures calmes, cloche) ⇒ jamais
// « aujourd'hui » / « demain », qui seraient faux au moment où on la lit.
const FUSEAU = 'Europe/Paris';
export function partsParis(t, langue = 'fr') {
  try {
    const p = new Intl.DateTimeFormat(LOCALES[langue] || 'fr-FR', { timeZone: FUSEAU, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date(t));
    const v = (k) => Number((p.find((x) => x.type === k) || {}).value);
    return { y: v('year'), m: v('month'), d: v('day'), h: v('hour'), mi: v('minute') };
  } catch (_) { return null; }
}
// L'instant UTC d'une heure de Paris (JJ/MM/AAAA HH:MM).
function instantParis(y, m, d, h = 12, mi = 0) {
  let t = Date.UTC(y, m - 1, d, h, mi);
  for (let i = 0; i < 2; i++) { const p = partsParis(t); if (!p) return NaN; t += ((h - p.h) * 60 + (mi - p.mi)) * 60e3 + (Date.UTC(y, m - 1, d) - Date.UTC(p.y, p.m - 1, p.d)); }
  return t;
}
export function lireQuand(v, maintenant = Date.now()) {
  if (v == null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? { t: v, heure: true } : null;
  const s = espaces(v);
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (m) { const t = instantParis(+m[1], +m[2], +m[3], 12, 0); return Number.isFinite(t) ? { t, heure: false } : null; }
  m = /^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?(?:\s*(?:à|a|-|,)?\s*(\d{1,2})\s*(?:h|:)\s*(\d{2})?)?$/i.exec(s);
  if (m) {
    const d = +m[1], mo = +m[2];
    if (!(d >= 1 && d <= 31 && mo >= 1 && mo <= 12)) return null;
    let y = m[3] ? +m[3] : NaN;
    if (m[3] && m[3].length === 2) y += 2000;
    if (!m[3]) { const p = partsParis(maintenant); if (!p) return null; y = p.y; const essai = instantParis(y, mo, d); if (essai < maintenant - 60 * 864e5) y += 1; else if (essai > maintenant + 300 * 864e5) y -= 1; }   // (31 déc.) « 30/12 » lu en janvier = le mois passé
    const heure = m[4] != null;
    const t = instantParis(y, mo, d, heure ? +m[4] : 12, heure && m[5] ? +m[5] : 0);
    const verif = partsParis(t);
    if (!verif || verif.d !== d || verif.m !== mo) return null;
    return Number.isFinite(t) ? { t, heure } : null;
  }
  const t = Date.parse(s);
  if (!Number.isFinite(t)) return null;
  return { t, heure: /[T ]\d{1,2}:\d{2}/.test(s) };
}
const MOTS_JOUR = {
  fr: { auj: 'aujourd’hui', dem: 'demain' }, en: { auj: 'today', dem: 'tomorrow' }, es: { auj: 'hoy', dem: 'mañana' },
  it: { auj: 'oggi', dem: 'domani' }, de: { auj: 'heute', dem: 'morgen' },
};
export const heureTexte = (h, mi, langue) => (langue === 'fr' ? `${h} h${mi ? ' ' + String(mi).padStart(2, '0') : ''}` : langue === 'de' ? `${h}${mi ? ':' + String(mi).padStart(2, '0') : ''} Uhr` : `${h}:${String(mi).padStart(2, '0')}`);
function jourTexte(t, langue) {
  try {
    const f = (o) => new Intl.DateTimeFormat(LOCALES[langue] || 'fr-FR', { timeZone: FUSEAU, ...o }).format(new Date(t));
    const wd = f({ weekday: 'short' }), d = f({ day: 'numeric' }).replace(/\.$/, ''), mo = f({ month: 'short' });
    return langue === 'de' ? `${wd} ${d}. ${mo}` : `${wd} ${d} ${mo}`;
  } catch (_) { return ''; }
}
export function dateClaire(v, { maintenant = Date.now(), langue = 'fr', relatif = true } = {}) {
  const l = langueNotif(langue);
  const q = lireQuand(v, maintenant);
  if (!q) return null;
  const p = partsParis(q.t), n = partsParis(maintenant);
  if (!p || !n) return null;
  const ecart = Math.round((Date.UTC(p.y, p.m - 1, p.d) - Date.UTC(n.y, n.m - 1, n.d)) / 864e5);
  const h = q.heure ? heureTexte(p.h, p.mi, l) : '';
  if (relatif && (ecart === 0 || ecart === 1)) return { texte: [ecart === 0 ? MOTS_JOUR[l].auj : MOTS_JOUR[l].dem, h].filter(Boolean).join(' '), relatif: true };
  const j = jourTexte(q.t, l);
  if (!j) return null;
  return { texte: [j, h].filter(Boolean).join(l === 'en' || l === 'es' || l === 'it' ? ', ' : ' '), relatif: false };
}
// « avant demain 10 h » / « avant le lun. 23 nov. » — la préposition de chaque langue.
const AVANT = {
  fr: (d) => (d.relatif ? `avant ${d.texte}` : `avant le ${d.texte}`),
  en: (d) => `by ${d.texte}`,
  es: (d) => (d.relatif ? `antes de ${d.texte}` : `antes del ${d.texte}`),
  it: (d) => `entro ${d.texte}`,
  de: (d) => `bis ${d.texte}`,
};
export const avantClair = (v, ctx = {}) => { const d = dateClaire(v, ctx); return d ? AVANT[langueNotif(ctx.langue)](d) : ''; };

// ── LES PLATEFORMES (le nom court : un titre a 40 caractères) ───────────────
export const PLATEFORME_COURTE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };

// ── LES TEXTES, langue par langue ───────────────────────────────────────────
// Chaque sorte rend { title, body, ligne } : `ligne` est ce que dit un regroupement
// (« 8 offres à trancher · la plus récente : 9060 vert/blanc T38 » ; une offre Vinted n'expire pas).
export const joindre = (...xs) => xs.filter((x) => x && str(x).trim()).join(' · ');
export const TXT = {
  fr: {
    compteNomme: (nom) => `${nom} est relié à VRM`,
    compteSansNom: (p) => `Ton compte ${p} est relié`,
    comptesN: (n) => `${n} comptes reliés à VRM`,
    compteCorps: 'Première lecture en cours : touche pour la suivre.',
    comptesCorps: (noms) => `${noms} · première lecture en cours.`,
    vendu: (e) => (e ? `Vendu ${e}` : 'Vendu'),
    venduCorps: 'Prépare le colis : le bordereau suit par e-mail.',
    venduVerif: 'Avec Vérification : envoi au centre de vérification de Vinted.',
    venduAilleurs: 'Prépare le colis : l’étiquette est sur le site.',
    prixCorps: (num) => `${num} · touche pour saisir ton prix d’achat.`,
    prixN: (n) => `${n} ventes sans prix d’achat`,
    prixNCorps: (nums) => `${nums} : touche pour saisir les prix d’achat.`,
    retourTitre: (a) => (a ? `À renvoyer : ${a}` : 'Un achat à renvoyer'),
    retourCorps: (av) => (av ? `Bordereau de retour reçu · à déposer ${av}` : 'Bordereau de retour reçu · touche pour l’imprimer'),
    retourDepose: "Retour déposé",
    retourDeposeCorps: (c) => (c ? `Pris en charge par ${c} · touche pour le suivre.` : "Pris en charge · touche pour le suivre."),
    retourLivre: "Retour livré au vendeur",
    retourLivreCorps: "Le remboursement suit sous 2 jours, sauf problème signalé.",
    rembourse: (e) => (e ? `Remboursé · ${e}` : "Remboursé"),
    rembourseCorps: "Le remboursement d’un de tes achats est arrivé.",
    // (15 nov., lot retour-parfait) Le rappel de la date limite d'un retour : la veille au soir, le matin du jour.
    retourVeille: (av) => (av ? `Retour à déposer ${av}` : 'Retour à déposer demain'),
    retourVeilleCorps: 'Imprime le bordereau, emballe, dépose le colis.',
    retourJour: 'Dernier jour pour ton retour',
    retourJourCorps: (h) => (h ? `À déposer avant ${h}` : 'À déposer aujourd’hui'),
    // (23 nov., « Colis en danger ») Le colis VENDU attend l'acheteur au point et va repartir (date LUE).
    danger: 'Colis pas encore retiré',
    dangerCorps: (d) => (d ? `Préviens ton acheteur : son colis repart le ${d}` : 'Préviens ton acheteur : son colis va repartir'),
    // (24 nov., lot suivi-ventes) Le colis d'une VENTE, lu chez le transporteur : arrivé au point, retiré (api/_lib/suivi-envoi.js).
    envoiPoint: 'Colis au point relais',
    envoiPointCorps: (l) => (l ? `Il attend ton acheteur · ${l}` : 'Il attend ton acheteur'),
    envoiRetire: 'Colis retiré par l’acheteur',
    envoiRetireCorps: 'L’argent arrive quand il confirme que tout va bien.',
    // (11 déc., ebay-vendue-ailleurs-serveur) Vendue ailleurs, encore achetable sur eBay (api/_lib/ebay-encore-serveur.js).
    ebayEncore: (f) => (f === 'pause' ? 'Article en pause sur eBay' : f === 'fin' ? 'Article retiré d’eBay' : f === 'pasSur' ? 'Peut-être vendu, encore sur eBay' : f === 'pasLu' ? 'eBay pas relu : à vérifier' : 'Encore en vente sur eBay'),
    ebayEncoreCorps: (site, f) => f === 'pasSur' ? joindre(site ? `peut-être vendu sur ${site}` : 'peut-être vendu', 'vérifie, puis retire-le d’eBay') : f === 'pasLu' ? joindre(site ? `vendu sur ${site}` : 'vendu ailleurs', 'ouvre eBay et retire-le') : joindre(site ? `vendu sur ${site}` : 'vendu ailleurs', f ? 'plus achetable' : 'retire-le d’eBay'),
    // (18 déc., vendue-retirer-partout) Vendu sur un site ⇒ à retirer sur les autres (api/_lib/vendu-retirer.js).
    vr: (n) => `Vendu : ${n}`,
    vrRetirer: (s) => `à retirer sur ${s}`,
    vrRetire: (s) => `retiré ${/^[aeiouy]/i.test(s) ? 'd’' : 'de '}${s} ✓`,
    vrVerifier: (s) => `à vérifier sur ${s}`,
    vrEmail: (s) => `vu par e-mail : ouvre ${s} pour confirmer`,
    offre: (e) => (e ? `Offre de ${e}` : 'Nouvelle offre'),
    offreCorps: 'Accepte, refuse ou contre-propose',
    expire24: 'expire dans 24 h',
    conseilAmbigu: 'plusieurs fiches à ce titre : vérifie laquelle',
    conseilPrix: (e) => `même titre acheté ${e} (à vérifier)`,
    argent: (e) => (e ? `${e} reçus` : 'Argent reçu'),
    argentCorps: 'sur ton porte-monnaie Vinted',
    venduVc: 'Vendu sur Vestiaire',
    venduVcCorps: (e, av) => joindre(e ? `tu reçois ${e}` : '', av ? `à envoyer ${av}` : 'à envoyer'),
    venduSite: (site, e) => joindre(`Nouvelle vente ${site}`, e),
    venduSiteCorps: (site) => `Reçue par e-mail · ouvre ${site} avec l’extension pour le bordereau`,
    bord: (pret) => (pret ? 'Bordereau prêt à imprimer' : 'Bordereau reçu'),
    bordCorps: (av, pret) => joindre(pret ? 'déjà tamponné' : '', av ? `à déposer ${av}` : 'à déposer'),
    message: 'Nouveau message',
    messageCorps: 'Réponds dans Messages',
    annulation: 'Annulation demandée',
    annulationCorps: (r) => `L’acheteur veut annuler${r ? ` (« ${r} »)` : ''} · accepte ou refuse sur Vinted`,
    litige: 'Litige ouvert',
    litigeCorps: (av, h) => `Vente suspendue · propose une solution sur Vinted${av ? ` ${av}` : h ? ` sous ${h} h` : ''}`,
    laPlusRecente: 'la plus récente',
    // (15 nov., lot fiabilite-auto) Le contrôle de nuit : un écart réel, avec son geste.
    ctlTitre: (n) => (n > 1 ? `Tout va bien ? · ${n} points à voir` : 'Tout va bien ? · 1 point à voir'),
    ctlVoir: 'Touche pour voir.',
    ctl: { 'numeros-double': (n) => `${n} N° ${n > 1 ? 'portés' : 'porté'} par deux articles`, 'vente-sans-numero': (n) => `${n} vente${n > 1 ? 's' : ''} récente${n > 1 ? 's' : ''} sans N°`,
      'pool-retreci': (n) => `${n} N° ${n > 1 ? 'manquent' : 'manque'} dans ta liste`, 'enligne-24h': (n) => `${n} compte${n > 1 ? 's' : ''} pas relu${n > 1 ? 's' : ''} depuis 24 h`, 'bilan-retenu': (n) => `${n} bilan${n > 1 ? 's' : ''} retenu${n > 1 ? 's' : ''} : ventes pas relues` },
    groupe: { bordereau: (k) => `${k} bordereaux prêts à imprimer`, vente: (k) => `${k} ventes`, argent: (k) => `${k} ventes reçues`, arrivee: (k) => `${k} colis t'attendent`, offre: (k) => `${k} offres à trancher`, rappel: (k) => `${k} rappels`, message: (k) => `${k} nouveaux messages` },
    resume: { bordereau: (k) => `${k} colis à poster`, arrivee: (k) => `${k} colis à retirer`, vente: (k) => `${k} vente${k > 1 ? 's' : ''}`, argent: (k) => `${k} vente${k > 1 ? 's' : ''} reçue${k > 1 ? 's' : ''}`, offre: (k) => `${k} offre${k > 1 ? 's' : ''}`, message: (k) => `${k} message${k > 1 ? 's' : ''}`, autre: (k) => `${k} autre${k > 1 ? 's' : ''}`, notifs: (k) => `${k} notifications` },
  },
  en: {
    compteNomme: (nom) => `${nom} is linked to VRM`,
    compteSansNom: (p) => `Your ${p} account is linked`,
    comptesN: (n) => `${n} accounts linked to VRM`,
    compteCorps: 'First sync in progress: tap to follow it.',
    comptesCorps: (noms) => `${noms} · first sync in progress.`,
    vendu: (e) => (e ? `Sold ${e}` : 'Sold'),
    venduCorps: 'Pack it: the shipping label follows by email.',
    venduVerif: 'With item verification: ship to the Vinted centre.',
    venduAilleurs: 'Pack it: the label is on the site.',
    prixCorps: (num) => `${num} · tap to enter what you paid.`,
    prixN: (n) => `${n} sales without a purchase price`,
    prixNCorps: (nums) => `${nums}: tap to enter what you paid.`,
    retourTitre: (a) => (a ? `To send back: ${a}` : 'A purchase to send back'),
    retourCorps: (av) => (av ? `Return label received · drop off ${av}` : 'Return label received · tap to print it'),
    retourDepose: "Return dropped off",
    retourDeposeCorps: (c) => (c ? `Picked up by ${c} · tap to track it.` : "Picked up · tap to track it."),
    retourLivre: "Return delivered to the seller",
    retourLivreCorps: "The refund follows within 2 days unless a problem is reported.",
    rembourse: (e) => (e ? `Refunded · ${e}` : "Refunded"),
    rembourseCorps: "A refund for one of your purchases has arrived.",
    retourVeille: (av) => (av ? `Return to drop off ${av}` : 'Return to drop off tomorrow'),
    retourVeilleCorps: 'Print the label, pack it, drop the parcel off.',
    retourJour: 'Last day for your return',
    retourJourCorps: (h) => (h ? `Drop it off before ${h}` : 'Drop it off today'),
    danger: 'Parcel not picked up yet',
    dangerCorps: (d) => (d ? `Tell your buyer: the parcel goes back on ${d}` : 'Tell your buyer: the parcel will go back'),
    envoiPoint: 'Parcel at the pickup point',
    envoiPointCorps: (l) => (l ? `It is waiting for your buyer · ${l}` : 'It is waiting for your buyer'),
    envoiRetire: 'Parcel picked up by the buyer',
    envoiRetireCorps: 'The money comes once they confirm all is well.',
    ebayEncore: (f) => (f === 'pause' ? 'Paused on eBay' : f === 'fin' ? 'Ended on eBay' : f === 'pasSur' ? 'Maybe sold, still on eBay' : f === 'pasLu' ? 'eBay not read: check it' : 'Still for sale on eBay'),
    ebayEncoreCorps: (site, f) => f === 'pasSur' ? joindre(site ? `maybe sold on ${site}` : 'maybe sold', 'check, then take it off eBay') : f === 'pasLu' ? joindre(site ? `sold on ${site}` : 'sold elsewhere', 'open eBay and take it off') : joindre(site ? `sold on ${site}` : 'sold elsewhere', f ? 'no longer buyable' : 'take it off eBay'),
    vr: (n) => `Sold: ${n}`,
    vrRetirer: (s) => `remove it from ${s}`,
    vrRetire: (s) => `removed from ${s} ✓`,
    vrVerifier: (s) => `check ${s}`,
    vrEmail: (s) => `seen by e-mail: open ${s} to confirm`,
    offre: (e) => (e ? `Offer of ${e}` : 'New offer'),
    offreCorps: 'Accept, decline or counter',
    expire24: 'expires in 24 h',
    conseilAmbigu: 'several items with this title: check which one',
    conseilPrix: (e) => `same title bought for ${e} (check it)`,
    argent: (e) => (e ? `${e} received` : 'Money received'),
    argentCorps: 'in your Vinted wallet',
    venduVc: 'Sold on Vestiaire',
    venduVcCorps: (e, av) => joindre(e ? `you get ${e}` : '', av ? `ship ${av}` : 'to ship'),
    venduSite: (site, e) => joindre(`New sale on ${site}`, e),
    venduSiteCorps: (site) => `Received by e-mail · open ${site} with the extension for the label`,
    bord: (pret) => (pret ? 'Label ready to print' : 'Shipping label received'),
    bordCorps: (av, pret) => joindre(pret ? 'already stamped' : '', av ? `drop off ${av}` : 'to drop off'),
    message: 'New message',
    messageCorps: 'Reply in Messages',
    annulation: 'Cancellation requested',
    annulationCorps: (r) => `The buyer wants to cancel${r ? ` (“${r}”)` : ''} · accept or decline on Vinted`,
    litige: 'Dispute opened',
    litigeCorps: (av, h) => `Sale on hold · offer a solution on Vinted${av ? ` ${av}` : h ? ` within ${h} h` : ''}`,
    laPlusRecente: 'latest',
    ctlTitre: (n) => (n > 1 ? `All good? · ${n} things to check` : 'All good? · 1 thing to check'),
    ctlVoir: 'Tap to see.',
    ctl: { 'numeros-double': (n) => `${n} N° used by two items`, 'vente-sans-numero': (n) => `${n} recent sale${n > 1 ? 's' : ''} without a N°`,
      'pool-retreci': (n) => `${n} N° missing from your list`, 'enligne-24h': (n) => `${n} account${n > 1 ? 's' : ''} not read for 24 h`, 'bilan-retenu': (n) => `${n} summar${n > 1 ? 'ies' : 'y'} held: sales not reread` },
    groupe: { bordereau: (k) => `${k} labels ready to print`, vente: (k) => `${k} sales`, argent: (k) => `${k} payments received`, arrivee: (k) => `${k} parcels waiting for you`, offre: (k) => `${k} offers to answer`, rappel: (k) => `${k} reminders`, message: (k) => `${k} new messages` },
    resume: { bordereau: (k) => `${k} to ship`, arrivee: (k) => `${k} to pick up`, vente: (k) => `${k} sale${k > 1 ? 's' : ''}`, argent: (k) => `${k} payment${k > 1 ? 's' : ''}`, offre: (k) => `${k} offer${k > 1 ? 's' : ''}`, message: (k) => `${k} message${k > 1 ? 's' : ''}`, autre: (k) => `${k} other${k > 1 ? 's' : ''}`, notifs: (k) => `${k} notifications` },
  },
  es: {
    compteNomme: (nom) => `${nom} está vinculado a VRM`,
    compteSansNom: (p) => `Tu cuenta ${p} está vinculada`,
    comptesN: (n) => `${n} cuentas vinculadas a VRM`,
    compteCorps: 'Primera lectura en curso: toca para seguirla.',
    comptesCorps: (noms) => `${noms} · primera lectura en curso.`,
    vendu: (e) => (e ? `Vendido ${e}` : 'Vendido'),
    venduCorps: 'Prepara el paquete: la etiqueta llega por e-mail.',
    venduVerif: 'Con verificación: envío al centro de Vinted.',
    venduAilleurs: 'Prepara el paquete: la etiqueta está en el sitio.',
    prixCorps: (num) => `${num} · toca para poner tu precio de compra.`,
    prixN: (n) => `${n} ventas sin precio de compra`,
    prixNCorps: (nums) => `${nums}: toca para poner los precios de compra.`,
    retourTitre: (a) => (a ? `Por devolver: ${a}` : 'Una compra por devolver'),
    retourCorps: (av) => (av ? `Etiqueta de devolución recibida · entregar ${av}` : 'Etiqueta de devolución recibida · toca para imprimirla'),
    retourDepose: "Devolución entregada",
    retourDeposeCorps: (c) => (c ? `Recogido por ${c} · toca para seguirlo.` : "Recogido · toca para seguirlo."),
    retourLivre: "Devolución entregada al vendedor",
    retourLivreCorps: "El reembolso llega en 2 días salvo problema señalado.",
    rembourse: (e) => (e ? `Reembolsado · ${e}` : "Reembolsado"),
    rembourseCorps: "Ha llegado el reembolso de una de tus compras.",
    retourVeille: (av) => (av ? `Devolución ${av}` : 'Devolución mañana'),
    retourVeilleCorps: 'Imprime la etiqueta, embala y entrega el paquete.',
    retourJour: 'Último día para tu devolución',
    retourJourCorps: (h) => (h ? `Entrégala antes de las ${h}` : 'Entrégala hoy'),
    danger: 'Paquete aún sin recoger',
    dangerCorps: (d) => (d ? `Avisa a tu comprador: el paquete se devuelve el ${d}` : 'Avisa a tu comprador: el paquete se devolverá'),
    envoiPoint: 'Paquete en el punto de recogida',
    envoiPointCorps: (l) => (l ? `Espera a tu comprador · ${l}` : 'Espera a tu comprador'),
    envoiRetire: 'Paquete recogido por el comprador',
    envoiRetireCorps: 'El dinero llega cuando confirme que todo está bien.',
    ebayEncore: (f) => (f === 'pause' ? 'En pausa en eBay' : f === 'fin' ? 'Retirado de eBay' : f === 'pasSur' ? 'Quizá vendido, aún en eBay' : f === 'pasLu' ? 'eBay sin leer: compruébalo' : 'Aún en venta en eBay'),
    ebayEncoreCorps: (site, f) => f === 'pasSur' ? joindre(site ? `quizá vendido en ${site}` : 'quizá vendido', 'compruébalo y retíralo de eBay') : f === 'pasLu' ? joindre(site ? `vendido en ${site}` : 'vendido en otro sitio', 'abre eBay y retíralo') : joindre(site ? `vendido en ${site}` : 'vendido en otro sitio', f ? 'ya no se puede comprar' : 'retíralo de eBay'),
    vr: (n) => `Vendido: ${n}`,
    vrRetirer: (s) => `retíralo de ${s}`,
    vrRetire: (s) => `retirado de ${s} ✓`,
    vrVerifier: (s) => `comprueba ${s}`,
    vrEmail: (s) => `visto por e-mail: abre ${s} para confirmar`,
    offre: (e) => (e ? `Oferta de ${e}` : 'Nueva oferta'),
    offreCorps: 'Acepta, rechaza o contraoferta',
    expire24: 'caduca en 24 h',
    conseilAmbigu: 'varias fichas con este título: comprueba cuál',
    conseilPrix: (e) => `mismo título comprado por ${e} (compruébalo)`,
    argent: (e) => (e ? `${e} recibidos` : 'Dinero recibido'),
    argentCorps: 'en tu monedero de Vinted',
    venduVc: 'Vendido en Vestiaire',
    venduVcCorps: (e, av) => joindre(e ? `recibes ${e}` : '', av ? `enviar ${av}` : 'por enviar'),
    venduSite: (site, e) => joindre(`Nueva venta en ${site}`, e),
    venduSiteCorps: (site) => `Recibida por e-mail · abre ${site} con la extensión para la etiqueta`,
    bord: (pret) => (pret ? 'Etiqueta lista para imprimir' : 'Etiqueta recibida'),
    bordCorps: (av, pret) => joindre(pret ? 'ya sellada' : '', av ? `entregar ${av}` : 'por entregar'),
    message: 'Nuevo mensaje',
    messageCorps: 'Responde en Mensajes',
    annulation: 'Cancelación solicitada',
    annulationCorps: (r) => `El comprador quiere cancelar${r ? ` («${r}»)` : ''} · acepta o rechaza en Vinted`,
    litige: 'Disputa abierta',
    litigeCorps: (av, h) => `Venta suspendida · propón una solución en Vinted${av ? ` ${av}` : h ? ` en ${h} h` : ''}`,
    laPlusRecente: 'la más reciente',
    ctlTitre: (n) => (n > 1 ? `¿Todo bien? · ${n} puntos que ver` : '¿Todo bien? · 1 punto que ver'),
    ctlVoir: 'Toca para ver.',
    ctl: { 'numeros-double': (n) => `${n} N° en dos artículos`, 'vente-sans-numero': (n) => `${n} venta${n > 1 ? 's' : ''} reciente${n > 1 ? 's' : ''} sin N°`,
      'pool-retreci': (n) => `Faltan ${n} N° en tu lista`, 'enligne-24h': (n) => `${n} cuenta${n > 1 ? 's' : ''} sin leer desde hace 24 h`, 'bilan-retenu': (n) => `${n} resumen${n > 1 ? 'es' : ''} retenido${n > 1 ? 's' : ''}: ventas sin releer` },
    groupe: { bordereau: (k) => `${k} etiquetas listas`, vente: (k) => `${k} ventas`, argent: (k) => `${k} pagos recibidos`, arrivee: (k) => `${k} paquetes te esperan`, offre: (k) => `${k} ofertas por responder`, rappel: (k) => `${k} recordatorios`, message: (k) => `${k} mensajes nuevos` },
    resume: { bordereau: (k) => `${k} por enviar`, arrivee: (k) => `${k} por recoger`, vente: (k) => `${k} venta${k > 1 ? 's' : ''}`, argent: (k) => `${k} pago${k > 1 ? 's' : ''}`, offre: (k) => `${k} oferta${k > 1 ? 's' : ''}`, message: (k) => `${k} mensaje${k > 1 ? 's' : ''}`, autre: (k) => `${k} más`, notifs: (k) => `${k} notificaciones` },
  },
  it: {
    compteNomme: (nom) => `${nom} è collegato a VRM`,
    compteSansNom: (p) => `Il tuo account ${p} è collegato`,
    comptesN: (n) => `${n} account collegati a VRM`,
    compteCorps: 'Prima lettura in corso: tocca per seguirla.',
    comptesCorps: (noms) => `${noms} · prima lettura in corso.`,
    vendu: (e) => (e ? `Venduto ${e}` : 'Venduto'),
    venduCorps: 'Prepara il pacco: l’etichetta arriva per e-mail.',
    venduVerif: 'Con verifica: spedizione al centro Vinted.',
    venduAilleurs: 'Prepara il pacco: l’etichetta è sul sito.',
    prixCorps: (num) => `${num} · tocca per inserire il prezzo d’acquisto.`,
    prixN: (n) => `${n} vendite senza prezzo d’acquisto`,
    prixNCorps: (nums) => `${nums}: tocca per inserire i prezzi d’acquisto.`,
    retourTitre: (a) => (a ? `Da rimandare: ${a}` : 'Un acquisto da rimandare'),
    retourCorps: (av) => (av ? `Etichetta di reso ricevuta · da consegnare ${av}` : 'Etichetta di reso ricevuta · tocca per stamparla'),
    retourDepose: "Reso consegnato",
    retourDeposeCorps: (c) => (c ? `Preso in carico da ${c} · tocca per seguirlo.` : "Preso in carico · tocca per seguirlo."),
    retourLivre: "Reso consegnato al venditore",
    retourLivreCorps: "Il rimborso arriva entro 2 giorni salvo problemi segnalati.",
    rembourse: (e) => (e ? `Rimborsato · ${e}` : "Rimborsato"),
    rembourseCorps: "È arrivato il rimborso di un tuo acquisto.",
    retourVeille: (av) => (av ? `Reso da consegnare ${av}` : 'Reso da consegnare domani'),
    retourVeilleCorps: 'Stampa l’etichetta, imballa e consegna il pacco.',
    retourJour: 'Ultimo giorno per il tuo reso',
    retourJourCorps: (h) => (h ? `Consegnalo entro le ${h}` : 'Consegnalo oggi'),
    danger: 'Pacco non ancora ritirato',
    dangerCorps: (d) => (d ? `Avvisa il tuo acquirente: il pacco torna indietro il ${d}` : 'Avvisa il tuo acquirente: il pacco tornerà indietro'),
    envoiPoint: 'Pacco al punto di ritiro',
    envoiPointCorps: (l) => (l ? `Aspetta il tuo acquirente · ${l}` : 'Aspetta il tuo acquirente'),
    envoiRetire: 'Pacco ritirato dall’acquirente',
    envoiRetireCorps: 'Il denaro arriva quando conferma che va tutto bene.',
    ebayEncore: (f) => (f === 'pause' ? 'In pausa su eBay' : f === 'fin' ? 'Ritirato da eBay' : f === 'pasSur' ? 'Forse venduto, ancora su eBay' : f === 'pasLu' ? 'eBay non letto: controlla' : 'Ancora in vendita su eBay'),
    ebayEncoreCorps: (site, f) => f === 'pasSur' ? joindre(site ? `forse venduto su ${site}` : 'forse venduto', 'controlla, poi ritiralo da eBay') : f === 'pasLu' ? joindre(site ? `venduto su ${site}` : 'venduto altrove', 'apri eBay e ritiralo') : joindre(site ? `venduto su ${site}` : 'venduto altrove', f ? 'non più acquistabile' : 'ritiralo da eBay'),
    vr: (n) => `Venduto: ${n}`,
    vrRetirer: (s) => `ritiralo da ${s}`,
    vrRetire: (s) => `ritirato da ${s} ✓`,
    vrVerifier: (s) => `controlla ${s}`,
    vrEmail: (s) => `visto via e-mail: apri ${s} per confermare`,
    offre: (e) => (e ? `Offerta di ${e}` : 'Nuova offerta'),
    offreCorps: 'Accetta, rifiuta o fai una controfferta',
    expire24: 'scade tra 24 h',
    conseilAmbigu: 'più schede con questo titolo: verifica quale',
    conseilPrix: (e) => `stesso titolo comprato a ${e} (da verificare)`,
    argent: (e) => (e ? `${e} ricevuti` : 'Denaro ricevuto'),
    argentCorps: 'nel tuo portafoglio Vinted',
    venduVc: 'Venduto su Vestiaire',
    venduVcCorps: (e, av) => joindre(e ? `ricevi ${e}` : '', av ? `da spedire ${av}` : 'da spedire'),
    venduSite: (site, e) => joindre(`Nuova vendita su ${site}`, e),
    venduSiteCorps: (site) => `Ricevuta via e-mail · apri ${site} con l’estensione per l’etichetta`,
    bord: (pret) => (pret ? 'Etichetta pronta da stampare' : 'Etichetta ricevuta'),
    bordCorps: (av, pret) => joindre(pret ? 'già timbrata' : '', av ? `da consegnare ${av}` : 'da consegnare'),
    message: 'Nuovo messaggio',
    messageCorps: 'Rispondi in Messaggi',
    annulation: 'Annullamento richiesto',
    annulationCorps: (r) => `L’acquirente vuole annullare${r ? ` («${r}»)` : ''} · accetta o rifiuta su Vinted`,
    litige: 'Controversia aperta',
    litigeCorps: (av, h) => `Vendita sospesa · proponi una soluzione su Vinted${av ? ` ${av}` : h ? ` entro ${h} h` : ''}`,
    laPlusRecente: 'la più recente',
    ctlTitre: (n) => (n > 1 ? `Tutto bene? · ${n} punti da vedere` : 'Tutto bene? · 1 punto da vedere'),
    ctlVoir: 'Tocca per vedere.',
    ctl: { 'numeros-double': (n) => `${n} N° su due articoli`, 'vente-sans-numero': (n) => `${n} vendit${n > 1 ? 'e' : 'a'} recent${n > 1 ? 'i' : 'e'} senza N°`,
      'pool-retreci': (n) => `${n} N° mancanti nella tua lista`, 'enligne-24h': (n) => `${n} account non lett${n > 1 ? 'i' : 'o'} da 24 h`, 'bilan-retenu': (n) => `${n} riepilog${n > 1 ? 'hi' : 'o'} trattenut${n > 1 ? 'i' : 'o'}: vendite non rilette` },
    groupe: { bordereau: (k) => `${k} etichette da stampare`, vente: (k) => `${k} vendite`, argent: (k) => `${k} pagamenti ricevuti`, arrivee: (k) => `${k} pacchi ti aspettano`, offre: (k) => `${k} offerte da valutare`, rappel: (k) => `${k} promemoria`, message: (k) => `${k} nuovi messaggi` },
    resume: { bordereau: (k) => `${k} da spedire`, arrivee: (k) => `${k} da ritirare`, vente: (k) => `${k} vendit${k > 1 ? 'e' : 'a'}`, argent: (k) => `${k} pagament${k > 1 ? 'i' : 'o'}`, offre: (k) => `${k} offert${k > 1 ? 'e' : 'a'}`, message: (k) => `${k} messagg${k > 1 ? 'i' : 'io'}`, autre: (k) => `${k} altr${k > 1 ? 'i' : 'o'}`, notifs: (k) => `${k} notifiche` },
  },
  de: {
    compteNomme: (nom) => `${nom} ist mit VRM verbunden`,
    compteSansNom: (p) => `Dein ${p}-Konto ist verbunden`,
    comptesN: (n) => `${n} Konten mit VRM verbunden`,
    compteCorps: 'Erstes Einlesen läuft: tippe, um es zu verfolgen.',
    comptesCorps: (noms) => `${noms} · erstes Einlesen läuft.`,
    vendu: (e) => (e ? `Verkauft ${e}` : 'Verkauft'),
    venduCorps: 'Pack das Paket: das Etikett kommt per E-Mail.',
    venduVerif: 'Mit Echtheitsprüfung: Versand an das Vinted-Zentrum.',
    venduAilleurs: 'Pack das Paket: das Etikett ist auf der Website.',
    prixCorps: (num) => `${num} · tippe, um deinen Einkaufspreis einzugeben.`,
    prixN: (n) => `${n} Verkäufe ohne Einkaufspreis`,
    prixNCorps: (nums) => `${nums}: tippe, um die Einkaufspreise einzugeben.`,
    retourTitre: (a) => (a ? `Zurücksenden: ${a}` : 'Ein Kauf zum Zurücksenden'),
    retourCorps: (av) => (av ? `Retourenetikett erhalten · abgeben ${av}` : 'Retourenetikett erhalten · tippe zum Drucken'),
    retourDepose: "Rücksendung abgegeben",
    retourDeposeCorps: (c) => (c ? `Von ${c} übernommen · tippe zum Verfolgen.` : "Übernommen · tippe zum Verfolgen."),
    retourLivre: "Rücksendung beim Verkäufer",
    retourLivreCorps: "Die Erstattung folgt in 2 Tagen, außer bei einem Problem.",
    rembourse: (e) => (e ? `Erstattet · ${e}` : "Erstattet"),
    rembourseCorps: "Die Erstattung eines deiner Käufe ist da.",
    retourVeille: (av) => (av ? `Rücksendung abgeben ${av}` : 'Rücksendung morgen abgeben'),
    retourVeilleCorps: 'Etikett drucken, einpacken, Paket abgeben.',
    retourJour: 'Letzter Tag für deine Rücksendung',
    retourJourCorps: (h) => (h ? `Abgeben bis ${h}` : 'Heute abgeben'),
    danger: 'Paket noch nicht abgeholt',
    dangerCorps: (d) => (d ? `Sag deinem Käufer Bescheid: das Paket geht am ${d} zurück` : 'Sag deinem Käufer Bescheid: das Paket geht zurück'),
    envoiPoint: 'Paket am Abholpunkt',
    envoiPointCorps: (l) => (l ? `Es wartet auf deinen Käufer · ${l}` : 'Es wartet auf deinen Käufer'),
    envoiRetire: 'Paket vom Käufer abgeholt',
    envoiRetireCorps: 'Das Geld kommt, sobald er bestätigt, dass alles passt.',
    ebayEncore: (f) => (f === 'pause' ? 'Auf eBay pausiert' : f === 'fin' ? 'Von eBay genommen' : f === 'pasSur' ? 'Vielleicht verkauft, noch auf eBay' : f === 'pasLu' ? 'eBay nicht gelesen: prüfen' : 'Noch auf eBay im Verkauf'),
    ebayEncoreCorps: (site, f) => f === 'pasSur' ? joindre(site ? `vielleicht verkauft auf ${site}` : 'vielleicht verkauft', 'prüfen, dann von eBay nehmen') : f === 'pasLu' ? joindre(site ? `verkauft auf ${site}` : 'woanders verkauft', 'öffne eBay und nimm ihn heraus') : joindre(site ? `verkauft auf ${site}` : 'woanders verkauft', f ? 'nicht mehr kaufbar' : 'nimm ihn von eBay'),
    vr: (n) => `Verkauft: ${n}`,
    vrRetirer: (s) => `nimm ihn von ${s}`,
    vrRetire: (s) => `von ${s} entfernt ✓`,
    vrVerifier: (s) => `prüfe ${s}`,
    vrEmail: (s) => `per E-Mail: in ${s} bestätigen`,
    offre: (e) => (e ? `Angebot über ${e}` : 'Neues Angebot'),
    offreCorps: 'Annehmen, ablehnen oder Gegenangebot',
    expire24: 'läuft in 24 h ab',
    conseilAmbigu: 'mehrere Einträge mit diesem Titel: prüfe welcher',
    conseilPrix: (e) => `gleicher Titel für ${e} gekauft (prüfen)`,
    argent: (e) => (e ? `${e} erhalten` : 'Geld erhalten'),
    argentCorps: 'in deinem Vinted-Guthaben',
    venduVc: 'Verkauft auf Vestiaire',
    venduVcCorps: (e, av) => joindre(e ? `du erhältst ${e}` : '', av ? `versenden ${av}` : 'zu versenden'),
    venduSite: (site, e) => joindre(`Neuer Verkauf auf ${site}`, e),
    venduSiteCorps: (site) => `Per E-Mail erhalten · öffne ${site} mit der Erweiterung für das Etikett`,
    bord: (pret) => (pret ? 'Etikett druckbereit' : 'Versandetikett erhalten'),
    bordCorps: (av, pret) => joindre(pret ? 'schon gestempelt' : '', av ? `abgeben ${av}` : 'abzugeben'),
    message: 'Neue Nachricht',
    messageCorps: 'Antworte in Nachrichten',
    annulation: 'Stornierung angefragt',
    annulationCorps: (r) => `Der Käufer möchte stornieren${r ? ` („${r}“)` : ''} · annehmen oder ablehnen auf Vinted`,
    litige: 'Streitfall eröffnet',
    litigeCorps: (av, h) => `Verkauf ausgesetzt · biete auf Vinted eine Lösung an${av ? ` ${av}` : h ? ` innerhalb von ${h} h` : ''}`,
    laPlusRecente: 'das neueste',
    ctlTitre: (n) => (n > 1 ? `Alles gut? · ${n} Punkte prüfen` : 'Alles gut? · 1 Punkt prüfen'),
    ctlVoir: 'Tippe zum Ansehen.',
    ctl: { 'numeros-double': (n) => `${n} N° auf zwei Artikeln`, 'vente-sans-numero': (n) => `${n} neue${n > 1 ? '' : 'r'} Verkauf${n > 1 ? 'e' : ''} ohne N°`,
      'pool-retreci': (n) => `${n} N° ${n > 1 ? 'fehlen' : 'fehlt'} in deiner Liste`, 'enligne-24h': (n) => `${n} ${n > 1 ? 'Konten' : 'Konto'} seit 24 h nicht gelesen`, 'bilan-retenu': (n) => `${n} Bilanz${n > 1 ? 'en' : ''} zurückgehalten: Verkäufe nicht neu gelesen` },   // (7 déc.) « Konten », « 1 N° fehlt »
    groupe: { bordereau: (k) => `${k} Etiketten druckbereit`, vente: (k) => `${k} Verkäufe`, argent: (k) => `${k} Zahlungen erhalten`, arrivee: (k) => `${k} Pakete warten auf dich`, offre: (k) => `${k} offene Angebote`, rappel: (k) => `${k} Erinnerungen`, message: (k) => `${k} neue Nachrichten` },
    resume: { bordereau: (k) => `${k} zu versenden`, arrivee: (k) => `${k} abzuholen`, vente: (k) => `${k} Verkä${k > 1 ? 'ufe' : 'uf'}`, argent: (k) => `${k} Zahlung${k > 1 ? 'en' : ''}`, offre: (k) => `${k} Angebot${k > 1 ? 'e' : ''}`, message: (k) => `${k} Nachricht${k > 1 ? 'en' : ''}`, autre: (k) => `${k} weitere`, notifs: (k) => `${k} Benachrichtigungen` },
  },
};
export const textesNotif = (langue) => TXT[langueNotif(langue)];

const JOUR_COURT = { fr: 'j', en: 'd', es: 'd', it: 'g', de: 'T.' };
export function dureeLangue(ms, langue = 'fr') {
  const x = Number(ms);
  if (!(x >= 0) || !Number.isFinite(x)) return '';
  const min = Math.round(x / 60000);
  if (min < 60) return `${Math.max(1, min)} min`;
  const h = Math.round(x / 3600000);
  if (h < 48) return langue === 'de' ? `${h} Std.` : `${h} h`;
  return `${Math.round(x / 86400000)} ${JOUR_COURT[langue] || 'j'}`;
}

// ── (7 déc., lot notifs-serveur) LES GESTES SOUS UNE NOTIFICATION, dans la langue de son texte ────────────
// Les libellés de api/_lib/notif-belle.js (GENRES, ACTION_CAT) et du résumé (notif-groupe.js) sont écrits en
// français ; « Sold €65 » portait « Voir la vente ». Un libellé inconnu reste tel quel.
const ACTIONS_LANGUES = {
  'Imprimer': ['Print', 'Imprimir', 'Stampa', 'Drucken'],
  'Voir la vente': ['View sale', 'Ver venta', 'Vedi vendita', 'Verkauf ansehen'],
  'Voir le code': ['View code', 'Ver código', 'Vedi codice', 'Code ansehen'],
  'Répondre': ['Reply', 'Responder', 'Rispondi', 'Antworten'],
  'Ouvrir': ['Open', 'Abrir', 'Apri', 'Öffnen'],
  'Retirer l’annonce': ['Remove listing', 'Retirar anuncio', 'Rimuovi annuncio', 'Anzeige entfernen'],
  'Voir les colis': ['View parcels', 'Ver paquetes', 'Vedi pacchi', 'Pakete ansehen'],
  'Voir le colis': ['View parcel', 'Ver paquete', 'Vedi pacco', 'Paket ansehen'],
  'Déclarer': ['Declare', 'Declarar', 'Dichiara', 'Melden'],
  'Voir les comptes': ['View accounts', 'Ver cuentas', 'Vedi account', 'Konten ansehen'],
  'Voir': ['View', 'Ver', 'Vedi', 'Ansehen'],
  'Colis à poster': ['Parcels to send', 'Paquetes por enviar', 'Pacchi da spedire', 'Zu versenden'],
  'Colis à retirer': ['Parcels to pick up', 'Paquetes por recoger', 'Pacchi da ritirare', 'Abzuholen'],
  'Ventes': ['Sales', 'Ventas', 'Vendite', 'Verkäufe'],
  'Offres': ['Offers', 'Ofertas', 'Offerte', 'Angebote'],
  'Messages': ['Messages', 'Mensajes', 'Messaggi', 'Nachrichten'],
};
export const LIBELLES_ACTIONS = Object.keys(ACTIONS_LANGUES);
export function libelleAction(titreFr, langue = 'fr') {
  const l = langueNotif(langue);
  if (l === 'fr') return titreFr;
  const t = ACTIONS_LANGUES[str(titreFr)];
  return t ? t[['en', 'es', 'it', 'de'].indexOf(l)] : titreFr;
}

// (24 déc., allègement du démarrage) LES SORTES et `rediger` vivent dans ./notif-sortes.js : l'app n'en a besoin
// qu'à la demande (aperçus des notifications), le reste de ce fichier part au démarrage. Le serveur et les audits
// les lisent toujours ici (réexport, aucun texte ne change).
export { rediger, SORTES_NOTIF } from './notif-sortes.js';

// La notification REGROUPÉE (plusieurs non lues du même genre) : « 8 offres à
// trancher » / « La plus récente : 9060 vert/blanc T38 » (une offre Vinted n'expire pas).
export const titreGroupe = (genre, k, langue = 'fr') => { const f = TXT[langueNotif(langue)].groupe[genre]; return f ? couperMot(f(k), TITRE_MAX) : ''; };
export function corpsGroupe(derniere, langue = 'fr') {
  const T = TXT[langueNotif(langue)];
  const d = sansIdentifiant(derniere, { strict: true });
  if (!d) return '';
  const tete = T.laPlusRecente.charAt(0).toUpperCase() + T.laPlusRecente.slice(1);
  return couperMot(`${tete} : ${d}`, CORPS_MAX);
}
export const phraseResume = (genre, k, langue = 'fr') => { const f = TXT[langueNotif(langue)].resume[genre]; return f ? f(k) : ''; };
