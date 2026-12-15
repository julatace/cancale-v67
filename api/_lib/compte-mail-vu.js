// ═══════════════════════════════════════════════════════════════════════════
// « VU DANS TES MAILS » — LA MARQUE DU COMPTE VINTED D'UN E-MAIL (14 déc., lot comptes-par-mails) — module PUR
// ═══════════════════════════════════════════════════════════════════════════
// Julien (14 déc.) : « je veux que ça incite à mettre des nouveaux comptes Vinted si on en a. Si on reçoit juste les
// mails de ces comptes mais qu'on n'a pas eu accès avec l'extension, ça propose de les connecter … »
//
// Au rangement (api/email-inbound.js, après `compteDeLEmail`), la ligne de suivi `email_reception_*` reçoit, pour un
// e-mail ENVOYÉ PAR VINTED seulement, une marque de quelques octets :
//   cv: { a, u, s, p }
//   · a  L'ADRESSE DU COMPTE : l'adresse à laquelle Vinted a écrit (l'en-tête « À », sinon l'adresse de réception),
//        SEULEMENT si elle est UNIQUE et n'est ni la boîte collective de VRM ni une adresse fabriquée par VRM (domaine de
//        réception) — ces deux-là reçoivent pour plusieurs comptes, elles ne désignent personne. C'est l'IDENTITÉ (§5
//        « c'est l'adresse de réception qui décide ») : Vinted n'accepte qu'UN compte par adresse e-mail.
//   · u  l'identifiant du compte que la règle EXISTANTE (`compteDeLEmail`) a reconnu parmi SES comptes liés, sinon '' ;
//   · s  sa source ('salut' · 'adresse' · 'pseudo' · 'ambigu' · 'inconnu') — « ambigu » ≠ « inconnu » (pas su) ;
//   · p  le pseudo SALUÉ par Vinted (« Bonjour lea_achats, »), seulement quand aucun compte n'est reconnu : un NOM
//        affiché, JAMAIS une identité — l'app ne relie rien par lui (src/comptesParMails.js).
// Rien d'autre (ni sujet, ni corps, ni montant). Une forme qui n'a pas d'adresse sûre n'a pas de `a` : l'app ne s'en
// sert pas (« pas su » ne vaut pas « nouveau compte »).
// Tenu par scripts/audit-comptes-par-mails.cjs (EXÉCUTE ce module et la règle de l'app).
// ═══════════════════════════════════════════════════════════════════════════

const RE_EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})*\.[a-z]{2,24}$/;
const RE_PSEUDO = /^[\p{L}\p{N}._-]{2,40}$/u;
// Le même salut que `RE_SALUT` d'api/email-inbound.js (lu ici sur le texte d'ORIGINE : la casse du pseudo est gardée).
const RE_SALUT = /(?:^|\n|>|\s)(?:bonjour|salut|hello|hi|coucou|hola|ciao|hallo)\s+([^\s,!:;<>]{2,60}?)\.?\s*[,!:\n]/i;
const SOURCES = ['salut', 'adresse', 'pseudo', 'ambigu', 'inconnu'];

// L'expéditeur est Vinted : son domaine (l'alias iCloud porte le vrai domaine entre parenthèses, `normalizeInbound`).
export function estEmailVinted(from) {
  return /@(?:[a-z0-9-]+\.)*vinted\.(?:fr|be|es|it|de|nl|pl|lt|cz|sk|at|lu|pt|se|fi|dk|ro|hu|hr|gr|ie|co\.uk|com)\b/i.test(String(from || ''));
}
// Les adresses d'un en-tête (« Léa <lea@x.fr>, b@y.fr ») : minuscules, exactes, sans doublon.
export function adressesEntete(v) {
  const s = String(Array.isArray(v) ? v.join(',') : v || '').toLowerCase();
  const out = new Set();
  for (const m of s.matchAll(/[a-z0-9._%+-]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})*\.[a-z]{2,24}/g)) if (RE_EMAIL.test(m[0])) out.add(m[0]);
  return [...out];
}
export function pseudoSalue(texte) {
  const m = String(texte || '').match(RE_SALUT);
  const p = m ? m[1].trim().replace(/[.]+$/, '') : '';
  return RE_PSEUDO.test(p) && !/@/.test(p) ? p : '';
}

// mail : { from, to } · acc : le résultat de `compteDeLEmail` · texte : le corps lisible · reception : [adresses de
// réception] · estPartagee(a) : vrai pour une adresse qui reçoit pour plusieurs comptes (collectrice, domaine VRM).
// Rend la marque `cv`, ou null (pas un e-mail de Vinted, ou rien d'utile).
export function marqueCompteMail({ mail, acc, texte = '', reception = [], estPartagee = () => false } = {}) {
  if (!mail || !estEmailVinted(mail.from) || !acc || typeof acc !== 'object') return null;
  const propres = (l) => l.filter((a) => RE_EMAIL.test(a) && !estPartagee(a));
  const a1 = propres(adressesEntete(mail.to));
  const a2 = propres(adressesEntete(reception));
  const a = a1.length === 1 ? a1[0] : (!a1.length && a2.length === 1 ? a2[0] : '');
  const u = /^\d{1,20}$/.test(String(acc.uid || '')) ? String(acc.uid) : '';
  const s = SOURCES.includes(acc.source) ? acc.source : (u ? 'salut' : 'inconnu');
  const p = !u ? pseudoSalue(texte) : '';
  if (!a && !u) return null;
  return { ...(a ? { a } : {}), u, s, ...(p ? { p } : {}) };
}
