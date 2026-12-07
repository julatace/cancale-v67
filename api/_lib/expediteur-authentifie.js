// ══════════════════════════════════════════════════════════════════════════════
// L'EXPÉDITEUR D'UN E-MAIL DE LA BOÎTE COLLECTIVE EST-IL VRAIMENT CELUI QU'IL DIT ?
// (4 déc. 2026, R6 · correctifs-emails, bug 1)
// ══════════════════════════════════════════════════════════════════════════════
// Sur la boîte COLLECTIVE, l'enveloppe ne nomme que la boîte elle-même : le
// vendeur est choisi d'après les en-têtes `To` / `Cc`, que l'EXPÉDITEUR écrit
// (api/_lib/proprietaire-email.js, `adressesDeLivraison`). N'importe qui pouvait
// donc écrire à la boîte collective (adresse en clair dans le dépôt public) avec
// `To: <adresse prouvée de B>` et `From: vinted <x@domaine-quelconque>` : fausse
// vente, faux bordereau, notification « Vendu » chez B.
//
// La règle : sur ce chemin-là seulement, l'e-mail n'est rangé chez un vendeur
// que si Gmail (l'en-tête `Authentication-Results` qu'IL pose à la livraison,
// `authserv-id` = mx.google.com, transmis par scripts/gmail-forwarder.gs) dit
// DKIM « pass » pour un domaine d'une plateforme ou d'un transporteur connu, ou
// DMARC « pass » avec un `header.from` d'un de ces domaines.
//
// ⚠️ Les COMMENTAIRES entre parenthèses sont retirés avant de lire : Gmail y
//    recopie le résultat ARC (« arc=pass (i=1 … dkim=pass dkdomain=vinted.fr) »),
//    et la chaîne ARC peut avoir été posée par un relais de l'expéditeur.
// ⚠️ Domaines EXACTS (ou leurs sous-domaines), jamais un motif « vinted.* » :
//    « vinted.xyz » s'achète. `laposte.net` est une messagerie grand public :
//    il n'y est pas.
// Pur : aucune lecture, aucune écriture. Banc : scripts/audit-correctifs-emails.cjs.

const VINTED = ['fr', 'com', 'de', 'es', 'it', 'be', 'nl', 'pl', 'lt', 'cz', 'sk', 'at', 'pt', 'co.uk', 'ie', 'lu', 'se', 'dk', 'fi', 'ro', 'hu', 'hr', 'gr'].map((t) => 'vinted.' + t);
const EBAY = ['com', 'fr', 'de', 'it', 'es', 'be', 'nl', 'at', 'ch', 'ie', 'co.uk'].map((t) => 'ebay.' + t);
export const DOMAINES_AUTHENTIFIES = Object.freeze([
  ...VINTED, 'vintedgo.com',
  'vestiairecollective.com', 'leboncoin.fr', ...EBAY,
  'mondialrelay.fr', 'mondialrelay.com', 'chronopost.fr', 'colissimo.fr', 'laposte.fr',
  'dpd.fr', 'dpd.com', 'dpdgroup.com', 'gls-france.com', 'gls-group.eu', 'gls-group.com',
  'ups.com', 'relaiscolis.com',
]);

export function domaineAutorise(domaine) {
  const d = String(domaine || '').trim().toLowerCase().replace(/^@/, '').replace(/\.$/, '');
  if (!d || !/^[a-z0-9.-]+$/.test(d)) return false;
  return DOMAINES_AUTHENTIFIES.some((x) => d === x || d.endsWith('.' + x));
}

// Le texte de l'en-tête sans ses chaînes entre guillemets ni ses commentaires
// (imbriqués compris) : Gmail y recopie l'expéditeur de l'enveloppe (« domain of
// "x;dkim=pass header.d=vinted.fr "@evil.tld »), que l'expéditeur choisit — un
// « ; » là-dedans fabriquerait un faux résultat.
function sansCommentaires(t) {
  let s = String(t || '').replace(/"(?:[^"\\]|\\.)*"/g, '""'), avant;
  do { avant = s; s = s.replace(/\([^()]*\)/g, ' '); } while (s !== avant);
  return s;
}

// Lit l'en-tête : { lu, authserv, domaines: [domaines DKIM/DMARC en « pass »] }.
//   lu=false ⇒ aucun en-tête transmis (ancien script) — « pas su », jamais « non ».
export function lireAuthentification(entete) {
  const brut = Array.isArray(entete) ? entete[0] : entete;
  if (typeof brut !== 'string' || !brut.trim()) return { lu: false, authserv: '', domaines: [] };
  const parts = sansCommentaires(brut).replace(/\s+/g, ' ').split(';').map((x) => x.trim());
  const authserv = String(parts[0] || '').split(' ')[0].toLowerCase();
  const domaines = [];
  for (const p of parts.slice(1)) {
    const m = /^(dkim|dmarc)\s*=\s*([a-z]+)\b(.*)$/i.exec(p);
    if (!m || m[2].toLowerCase() !== 'pass') continue;
    const reste = m[3];
    const champ = m[1].toLowerCase() === 'dkim'
      ? (/\bheader\.d\s*=\s*([^\s;]+)/i.exec(reste) || /\bheader\.i\s*=\s*[^\s@;]*@([^\s;]+)/i.exec(reste) || [])[1]
      : (/\bheader\.from\s*=\s*([^\s;]+)/i.exec(reste) || [])[1];
    if (champ) domaines.push(String(champ).toLowerCase().replace(/^.*@/, ''));
  }
  return { lu: true, authserv, domaines };
}

// ── LE RELAIS « MASQUER MON ADRESSE » D'APPLE ────────────────────────────────
// Mesuré (30 août, 5 nov.) : des centaines d'e-mails Vinted et Vestiaire arrivent
// réécrits par Apple, `no-reply_at_vinted_fr_<jeton>_<jeton>@icloud.com` ou
// `noreply_at_vestiairecollective_com_<jeton>@privaterelay.appleid.com`, signés
// par Apple (la signature de Vinted ne survit pas à la réécriture de `From`).
// Ils sont acceptés SEULEMENT si :
//   · Gmail dit DKIM/DMARC « pass » pour Apple (icloud.com, privaterelay.appleid.com) ;
//   · l'adresse est EXACTEMENT de la forme du relais : partie locale de plus de
//     20 caractères (une adresse iCloud choisie en a 20 au plus), domaine encodé
//     d'une plateforme connue (sous-domaines permis), suivi du nombre de jetons
//     du relais (2 pour icloud.com, 1 pour privaterelay.appleid.com) — un domaine
//     piégé (« vinted.fr.io ») laisse un jeton de trop.
// ⚠️ Reste : on s'en remet à Apple pour refuser un faux « vinted.fr » (DMARC
//    p=reject de Vinted). Le dire, jamais le cacher (PR R6).
export const RELAIS_APPLE = Object.freeze({ 'icloud.com': 2, 'privaterelay.appleid.com': 1 });
const signeParApple = (d) => Object.keys(RELAIS_APPLE).some((x) => d === x || d.endsWith('.' + x));
export function relaisAppleAutorise(from) {
  // (7 déc., lot serveur) `normalizeInbound` (api/email-inbound.js) écrit le vrai expéditeur À CÔTÉ de l'alias :
  // « alias@icloud.com (no-reply@vinted.fr…) ». Sans nom affiché (pas de chevrons), ce commentaire restait collé
  // à l'adresse et un vrai e-mail signé par Apple partait en quarantaine. Le commentaire final est retiré.
  const adr = String(from || '').trim().toLowerCase().replace(/\s*\([^()]*\)\s*$/, '').replace(/^.*<([^>]+)>.*$/, '$1').trim();
  const m = /^([a-z0-9][a-z0-9._-]*_at_([a-z0-9_-]+))@([a-z.]+)$/.exec(adr);
  if (!m || !(m[3] in RELAIS_APPLE) || m[1].length <= 20) return false;
  const jetons = RELAIS_APPLE[m[3]];
  const queue = '(?:_[a-z0-9]+){' + jetons + '}';
  return DOMAINES_AUTHENTIFIES.some((x) => new RegExp('^(?:[a-z0-9-]+_)*' + x.replace(/[.-]/g, (c) => (c === '.' ? '_' : '\\-')) + queue + '$').test(m[2]));
}

// 'ok' · 'absent' (pas d'en-tête : ancien script, rien n'est rangé, à renvoyer)
//      · 'refuse' (en-tête lu, aucune signature d'un domaine connu).
// `from` : l'expéditeur affiché, lu SEULEMENT pour le relais d'Apple.
export function verdictExpediteur(entete, from) {
  const a = lireAuthentification(entete);
  if (!a.lu) return 'absent';
  if (a.authserv !== 'mx.google.com') return 'refuse';
  if (a.domaines.some(domaineAutorise)) return 'ok';
  return a.domaines.some(signeParApple) && relaisAppleAutorise(from) ? 'ok' : 'refuse';
}

// (5 déc., incident) CE QUE GMAIL A DIT, pour comprendre une quarantaine sans jamais garder d'adresse :
// le serveur qui a jugé, puis chaque résultat dkim / dmarc / spf avec le DOMAINE seul (jamais la partie
// locale ni l'IP). Commentaires et guillemets retirés comme pour la règle. Au plus 6 résultats.
export function resumeAuthentification(entete) {
  const brut = Array.isArray(entete) ? entete[0] : entete;
  if (typeof brut !== 'string' || !brut.trim()) return { lu: false };
  const parts = sansCommentaires(brut).replace(/\s+/g, ' ').split(';').map((x) => x.trim());
  const dom = (v) => String(v || '').toLowerCase().replace(/^.*@/, '').replace(/[^a-z0-9.-]/g, '').slice(0, 80);
  const resultats = [];
  for (const p of parts.slice(1)) {
    const m = /^(dkim|dmarc|spf|arc)\s*=\s*([a-z]+)\b(.*)$/i.exec(p);
    if (!m) continue;
    const reste = m[3];
    const d = (/\bheader\.d\s*=\s*([^\s;]+)/i.exec(reste) || /\bheader\.i\s*=\s*([^\s;]+)/i.exec(reste)
      || /\bheader\.from\s*=\s*([^\s;]+)/i.exec(reste) || /\bsmtp\.mailfrom\s*=\s*([^\s;]+)/i.exec(reste) || [])[1];
    resultats.push({ m: m[1].toLowerCase(), r: m[2].toLowerCase(), d: dom(d) });
    if (resultats.length >= 6) break;
  }
  return { lu: true, authserv: dom(String(parts[0] || '').split(' ')[0]), resultats };
}

// L'en-tête, où que le collecteur l'ait mis.
export function enteteAuthentification(corpsBrut) {
  const b = corpsBrut || {};
  return b.authentification || (b.headers && (b.headers['authentication-results'] || b.headers['Authentication-Results'])) || '';
}
