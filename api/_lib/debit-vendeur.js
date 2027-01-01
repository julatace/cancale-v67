import crypto from 'crypto';
// ═══════════════════════════════════════════════════════════════════════════
// LE DÉBIT PAR VENDEUR (11 nov., lot « limites-client »)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « un client qui a 5 000 annonces ne doit pas ralentir l'app pour
// les autres ». Une route coûteuse (widget : ~320 Ko lus pour un gros vendeur ;
// envoi léger des ventes : la liste relue avant fusion) appelée en boucle par UN
// vendeur (raccourci iPhone mal réglé, extension dans dix Chrome) mange le
// quota d'égress de tous. Ici : une fenêtre glissante PAR (route, vendeur),
// en mémoire de l'instance — aucune lecture ni écriture de base en plus (un
// compteur en base coûterait plus que ce qu'il protège). Une instance Vercel
// sert beaucoup d'appels (Fluid) : c'est un frein contre l'emballement, pas un
// quota exact (`prendreQuota` de stockage-prive.js existe pour ça).
// Refus : 429 propre, `Retry-After`, et une phrase qui dit quoi faire.
// Le vendeur n'est JAMAIS deviné : sans owner vérifié, on ne compte rien.
// Tenu par scripts/audit-limites-client.cjs (D1-D3).
// ═══════════════════════════════════════════════════════════════════════════

export const DEBITS = {
  widget: { parMinute: 12, parHeure: 120 },      // le widget iPhone se rafraîchit ~4 fois par heure
  commandes: { parMinute: 40, parHeure: 400 },   // l'extension : quelques envois par compte et par visite
  aidant: { parMinute: 20, parHeure: 200 },      // (16 nov.) le lien de l'aidant (route publique) : par adresse et par jeton
  // (16 déc., lot compte-pro-siret) le registre public des entreprises (≈ 7 appels/s pour TOUT VRM) : par vendeur.
  entreprise: { parMinute: 6, parHeure: 40 },
  // (17 déc., securite-serveur, S3-7) « ce compte Vinted est-il déjà relié ailleurs ? » : l'app demande UNE fois par compte
  // Vinted vu dans le Chrome du vendeur ; au-delà, c'est quelqu'un qui teste des identifiants en série.
  'vinted-pris': { parMinute: 10, parHeure: 20 },
  // (30 déc., revue onboarding) relier un compte Vinted par son jeton (`/api/vinted-connect`) : l'extension le fait une fois par
  // compte et par visite, Vinted est appelé à chaque fois ; au-delà, c'est une boucle ou quelqu'un qui essaie des jetons en série.
  'vinted-connect': { parMinute: 10, parHeure: 60 },
  // (18 déc., anti-abus) Les routes à SESSION qui coûtaient sans frein :
  // la recherche des points relais (3 miroirs Overpass en course par appel : une boucle ferait bannir l'adresse de
  // Vercel chez OpenStreetMap, pour tous) — l'écran cherche une ville à la fois ;
  relais: { parMinute: 10, parHeure: 60 },
  // « Envoyer une notification d'essai » (son clic, ses appareils) ;
  'push-test': { parMinute: 3, parHeure: 20 },
  // le renouvellement des jetons Vinted de SES comptes (appelé une fois à l'ouverture de l'app).
  'vinted-refresh': { parMinute: 6, parHeure: 30 },
  // (22 déc., corrections de l'audit) la photo d'une annonce relue pour la page (`mode=photo`, jusqu'à 6 Mo par appel,
  // trafic sortant de Vercel) : l'app en lit 3 à la fois, l'index de la recherche par photo peut en demander des centaines
  // quand l'extension n'est pas là — une photo refusée y est comptée « pas lue », jamais classée.
  photo: { parMinute: 120, parHeure: 1500 },
  // (22 déc., ia-en-ligne) les questions au modèle de l'IA en ligne (payante pour Julien) : un frein de plus que le débit tenu en base.
  'ia-en-ligne': { parMinute: 20, parHeure: 400 },
  // (27 déc.) les dépôts au journal de l'IA (ia-journal.js) : de petites écritures, une par action de l'IA de Chrome ou par envoi.
  'ia-journal': { parMinute: 40, parHeure: 600 },
  // (28 déc., lot v18-mcp) LE CONNECTEUR CLAUDE (POST /mcp, api/ship-reminders.js) : chaque appel d'outil relit les lectures du
  // bilan (gardées 60 s). Par CONNEXION (vendeur + connexion) : une conversation enchaîne quelques outils, pas des centaines.
  // `claude-jeton` : par jeton présenté, AVANT toute lecture de base (les appels de Claude partagent les adresses IP de ses
  // serveurs : jamais de frein par adresse ici, il bloquerait tous les vendeurs ensemble).
  claude: { parMinute: 20, parHeure: 300 },
  'claude-jeton': { parMinute: 30, parHeure: 400 },
  // ── (24 déc., prop. 43 « charge », lancement — accord de Julien : « balance les 50 ») LES ROUTES COÛTEUSES QUI N'AVAIENT
  // AUCUN FREIN PAR VENDEUR. Plafonds LARGES : un usage réel (plusieurs Chrome, l'app, le téléphone, comptes illimités) reste
  // loin dessous ; seule une boucle (onglet dupliqué qui s'emballe, script, extension dans dix profils) les touche.
  // `porteDebitCompte` (plus bas) les pose sur `/api/compte` ; `api/vinted-proxy.js` et `api/ebay.js` les prennent eux-mêmes.
  //   · le relais vers Vinted (interroge Vinted depuis l'adresse de Vercel : une boucle la ferait bannir POUR TOUS) — l'app
  //     le freine déjà à 24 / 30 min et par compte (src/freinRelaisVinted.js) ;
  'vinted-proxy': { parMinute: 30, parHeure: 600 },
  //   · eBay côté app/extension (chaque requête lit l'accès et l'offre en base ; les appels À eBay ont déjà leur plafond par
  //     vendeur, api/_lib/ebay-appels.js) ;
  ebay: { parMinute: 120, parHeure: 3000 },
  //   · la porte des gestes de l'extension (un appel par geste, et « vérifier » toutes les 1 à 4 min par Chrome) ;
  'compte-permis': { parMinute: 90, parHeure: 2400 },
  //   · les lectures et réglages à session de `/api/compte` (abonnement, factures, journal, favoris…), compté PAR MODE ;
  compte: { parMinute: 60, parHeure: 1500 },
  //   · la lecture groupée du démarrage (une par ouverture de l'app) ;
  'compte-demarrage': { parMinute: 30, parHeure: 400 },
  //   · l'export de TOUTES ses données (la lecture la plus lourde du serveur) ;
  'mes-donnees': { parMinute: 3, parHeure: 12 },
  //   · ce qui appelle Stripe (paiement, portail, changement d'offre, résiliation, pause) : un seul compteur pour tous ces modes.
  'compte-stripe': { parMinute: 6, parHeure: 40 },
};
// `/api/compte?mode=…` ⇒ son frein. Un mode absent n'a pas de frein ici (public à jeton : `prendreDebitPublic` ; webhook Stripe :
// JAMAIS freiné — un webhook refusé serait rejoué ou perdu ; déjà freiné dans sa route : `vinted-pris`, `photo`, `entreprise`,
// `lignes-geste`, `lecture-ponctuelle`, `automatismes`, `commandes`).
// `verifie: false` : la route ne demande pas qui appelle (lecture au nom du jeton, RLS) — on compte par EMPREINTE DU JETON,
// sans appel de plus au service de connexion (un jeton inventé n'ouvre rien : la base le refuse).
export const DEBITS_COMPTE = Object.freeze({
  permis: { regle: 'compte-permis', sansOk: true },
  abonnement: { regle: 'compte' }, favoris: { regle: 'compte' }, 'commandes-lire': { regle: 'compte' },
  journal: { regle: 'compte' }, factures: { regle: 'compte' }, appareils: { regle: 'compte' }, parcours: { regle: 'compte' },
  operations: { regle: 'compte' }, communaute: { regle: 'compte' }, equipe: { regle: 'compte' }, parrainage: { regle: 'compte' },
  'facture-pro': { regle: 'compte' }, superpdp: { regle: 'compte' },
  demarrage: { regle: 'compte-demarrage', verifie: false },
  'mes-donnees': { regle: 'mes-donnees' },
  checkout: { regle: 'compte-stripe', groupe: 'stripe' }, portail: { regle: 'compte-stripe', groupe: 'stripe' },
  'changer-plan': { regle: 'compte-stripe', groupe: 'stripe' }, resilier: { regle: 'compte-stripe', groupe: 'stripe' },
  reprendre: { regle: 'compte-stripe', groupe: 'stripe' }, pause: { regle: 'compte-stripe', groupe: 'stripe' },
  'reprendre-pause': { regle: 'compte-stripe', groupe: 'stripe' },
});
const MODES_JAMAIS_FREINES = Object.freeze(['webhook']);   // tenu par scripts/audit-debit-routes.cjs

const MAX_CLES = 5000;   // mémoire bornée : au-delà, les plus anciennes clés partent
const fenetres = new Map();

// Rend { ok: true } ou { ok: false, reessayerS }. Compte l'appel s'il passe.
export function prendreDebit(route, owner, { maintenant = Date.now(), regles = DEBITS, compter = true } = {}) {
  const r = regles[route];
  if (!r || !owner) return { ok: true };
  const cle = `${route}|${String(owner).toLowerCase()}`;
  const t = (fenetres.get(cle) || []).filter((x) => maintenant - x < 3600000);
  const minute = t.filter((x) => maintenant - x < 60000);
  if (minute.length >= r.parMinute) return { ok: false, reessayerS: Math.max(1, Math.ceil((minute[0] + 60000 - maintenant) / 1000)) };
  if (t.length >= r.parHeure) return { ok: false, reessayerS: Math.max(1, Math.ceil((t[0] + 3600000 - maintenant) / 1000)) };
  if (!compter) return { ok: true };
  t.push(maintenant);
  fenetres.delete(cle); fenetres.set(cle, t);
  if (fenetres.size > MAX_CLES) fenetres.delete(fenetres.keys().next().value);
  return { ok: true };
}

// (24 déc., prop. 43) La phrase dit QUOI FAIRE et DANS COMBIEN DE TEMPS ; `error`/`reason` pour les écrans eBay qui lisent ces
// noms. `sansOk` : la porte des gestes de l'extension — une extension déjà installée lit `ok:false` comme « pas dans ton offre »
// et arrêterait ses moteurs ; sans `ok`, elle prend la réponse pour un serveur muet (son repli : la dernière réponse payante).
export function refuserTropVite(res, d, { sansOk = false } = {}) {
  const s = Math.max(1, Math.ceil(Number(d && d.reessayerS) || 60));
  try { res.setHeader('Retry-After', String(s)); } catch (_) {}
  const quand = s < 90 ? `${s} s` : `${Math.ceil(s / 60)} min`;
  const message = `Trop de demandes de ton compte d'un coup : rien n'est perdu. Réessaie dans ${quand}. Si ça revient, ferme les pages VRM ouvertes en double.`;
  const corps = { ...(sansOk ? {} : { ok: false }), erreur: 'trop-vite', reason: 'trop-vite', reessayerDans: s, message, error: message };
  if (typeof res.status === 'function') return res.status(429).json(corps);
  res.statusCode = 429;
  try { res.setHeader('Content-Type', 'application/json; charset=utf-8'); } catch (_) {}
  return res.end(JSON.stringify(corps));
}

// ── (16 nov., revue de sécurité du 11 nov.) LES LIENS PUBLICS À JETON ───────────
// Agenda (.ics), catalogue privé, page du comptable, widget, SMS : des adresses
// ouvertes SANS session, gardées par un jeton de 256 bits. Rien ne fuit, mais rien
// ne bornait le débit : un robot pouvait les marteler (chaque appel lit la base).
// Deux fenêtres glissantes, en mémoire de l'instance (aucun service payant, aucune
// lecture de base de plus) : par ADRESSE IP (le premier saut de `x-forwarded-for`
// posé par Vercel) et par JETON (son empreinte, jamais le jeton lui-même).
// Un calendrier relit l'agenda toutes les 15 min à 1 h : très en dessous.
export const DEBITS_PUBLICS = {
  ip: { parMinute: 30, parHeure: 300 },
  jeton: { parMinute: 20, parHeure: 200 },
};
// (18 déc., anti-abus) Les routes publiques SANS jeton qui ont leur propre rythme (par adresse IP) :
// - `qr` : « Se connecter avec mon téléphone » — l'écran crée UN ticket puis le relit toutes les 2 s pendant 2 min
//   (≈ 30 relectures / min) : 90 / min laisse trois onglets ouverts ; un script qui crée des tickets ou relit en
//   boucle est arrêté (chaque relecture lit la base).
// (Les photos de profil publiques n'en ont pas besoin : adresse SIGNÉE, 10 min, refusée sans lire la base.)
export const DEBITS_PUBLICS_ROUTE = {
  qr: { ip: { parMinute: 90, parHeure: 900 } },
  // (29 déc., revue sécurité v18) `/api/push` « renouveler » SANS session (le service worker, app fermée) : un appareil se
  // renouvelle quelques fois par mois ; un script qui essaie des points d'envoi en série est arrêté (par adresse, et par
  // ancien point d'envoi présenté).
  'push-renouveler': { ip: { parMinute: 5, parHeure: 20 }, jeton: { parMinute: 2, parHeure: 6 } },
};
export function ipDe(req) {
  const h = (req && req.headers) || {};
  const brut = String(h['x-real-ip'] || h['x-vercel-forwarded-for'] || String(h['x-forwarded-for'] || '').split(',')[0] || (req && req.socket && req.socket.remoteAddress) || '').trim();
  return /^[0-9a-f:.]{2,45}$/i.test(brut) ? brut.toLowerCase() : '';
}
const empreinteJeton = (j) => crypto.createHash('sha256').update(String(j)).digest('hex').slice(0, 24);
// `route` : 'agenda' · 'catalogue' · 'comptable' · 'widget' · 'sms'. Rend { ok } ou { ok:false, reessayerS }.
export function prendreDebitPublic(route, req, jeton, { maintenant = Date.now() } = {}) {
  const ip = ipDe(req);
  const propre = DEBITS_PUBLICS_ROUTE[route] || {};
  const regles = { [`pub_ip_${route}`]: propre.ip || DEBITS_PUBLICS.ip, [`pub_jeton_${route}`]: propre.jeton || DEBITS_PUBLICS.jeton };
  // Les deux fenêtres sont JUGÉES avant d'en compter une : un refus ne consomme rien.
  const essais = [];
  if (ip) essais.push([`pub_ip_${route}`, ip]);
  if (jeton) essais.push([`pub_jeton_${route}`, empreinteJeton(jeton)]);
  for (const [r, cle] of essais) {
    const d = prendreDebit(r, cle, { maintenant, regles, compter: false });
    if (!d.ok) return d;
  }
  for (const [r, cle] of essais) prendreDebit(r, cle, { maintenant, regles });
  return { ok: true };
}

// ── (24 déc., prop. 43) LA PORTE DE `/api/compte` ────────────────────────────────────────────────────────────────────────
// Rend true si la requête a été REFUSÉE (429 déjà répondu), false sinon. Jamais un refus sur une supposition : pas de jeton,
// jeton illisible, service de connexion muet ⇒ on laisse passer (la route répond elle-même 401 / 503) et rien n'est compté.
// `utilisateurDe` garde sa réponse sur la requête (session.js) : la route qui suit ne refait PAS l'appel de vérification.
export async function porteDebitCompte(req, res, mode, { utilisateurDe, jetonDe, maintenant = Date.now() } = {}) {
  const r = DEBITS_COMPTE[String(mode || '')];
  if (!r || MODES_JAMAIS_FREINES.includes(String(mode))) return false;
  const jeton = typeof jetonDe === 'function' ? jetonDe(req) : '';
  if (!jeton || jeton.split('.').length !== 3 || jeton.length > 4096) return false;
  let qui = '';
  if (r.verifie === false) qui = 'jeton:' + empreinteJeton(jeton);
  else {
    let u = null; try { u = typeof utilisateurDe === 'function' ? await utilisateurDe(req) : null; } catch (_) { u = null; }
    if (!u || !u.id) return false;
    qui = String(u.id);
  }
  const d = prendreDebit(r.regle, `${qui}|${r.groupe || mode}`, { maintenant });
  if (d.ok) return false;
  refuserTropVite(res, d, { sansOk: !!r.sansOk });
  return true;
}

// Pour les bancs seulement.
export function _viderDebits() { fenetres.clear(); }
