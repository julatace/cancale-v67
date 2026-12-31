// ═══════════════════════════════════════════════════════════════════════════
// « NOUVEL APPAREIL » — l'alerte quand son compte VRM s'ouvre sur un appareil
// jamais vu (10 nov., lot H ; migration 024 appliquée : `vrm_sessions_de`,
// `vrm_fermer_session`)
// ═══════════════════════════════════════════════════════════════════════════
// QUAND : à chaque ouverture de VRM (une fois par session du navigateur), l'app
// demande `POST /api/compte?mode=appareils {action:'verifier'}`. Le serveur relit
// SES sessions (identifiant du JETON vérifié, jamais de la requête) — donc
// l'ouverture par un intrus déclenche l'alerte tout de suite, et sinon la
// prochaine ouverture par Julien sur n'importe lequel de ses appareils la voit.
//
// « JAMAIS VU » = la SIGNATURE résumée du navigateur (« Mac · Chrome »,
// `resumerAppareil`) absente du registre `vrm_appareils_vus` (SA ligne, écrite
// par le serveur seul). Les sessions fabriquées par le serveur pour l'extension
// (« Serveur VRM ») ne comptent pas. Le registre ne contient AUCUN user agent
// brut, aucune IP : la signature et sa date.
// PREMIÈRE FOIS (aucun registre) : tout ce qui est connecté maintenant devient
// « connu », SANS alerte (sinon chaque vendeur recevrait une alerte au déploiement).
//
// Écritures concurrentes (deux appareils qui ouvrent VRM en même temps) :
// comparer-et-échanger sur `data.rev` — seul celui qui écrit envoie l'alerte.
// Une lecture ratée n'écrit rien et n'envoie rien (503).
// La notification : « Nouvel appareil : Chrome sur Mac. Ce n'est pas toi ? »,
// son toucher ouvre Paramètres → Appareils connectés avec CETTE session en
// évidence et « Déconnecter » (`vrm_fermer_session`, la route existante).
// Tenu par scripts/audit-agenda-appareil.cjs (EXÉCUTE api/compte.js).
// ═══════════════════════════════════════════════════════════════════════════
import { resumerAppareil } from './securite-compte.js';
import { DESTINATIONS } from './lien-notif.js';
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
import { gabaritMail, SITE } from './mail-gabarit.js';
import { consignerSecurite } from './journal-securite.js';   // (29 déc.) chaque appareil nouveau entre au journal de sécurité

export const LIGNE_APPAREILS_VUS = 'vrm_appareils_vus';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IGNORES = new Set(['Serveur VRM']);

// « Mac · Chrome » ⇒ « Chrome sur Mac » ; « Appareil inconnu » ⇒ « un appareil inconnu ».
// (12 déc., lot langues-12dec) La notification et l'e-mail parlent la langue du COMPTE (`user.langue`, api/_lib/session.js,
// Paramètres → Langue) ; inconnue ⇒ le français, mot pour mot celui d'avant. Le nom de l'appareil (« Mac · Chrome ») reste tel quel.
const MOTS = {
  fr: { sur: '{nav} sur {app}', inconnu: 'un appareil inconnu', surInconnu: '{nav} sur un appareil inconnu', titre: 'Nouvel appareil', pasToi: "{qui}. Ce n'est pas toi ?",
    sujet: "Nouvelle connexion à votre compte — {sig} — {quand}", titreMail: "Nouvelle connexion détectée", surtitre: 'Sécurité',
    para: "Votre compte VRM vient d’être ouvert sur cet appareil jamais vu (heure de Paris). Si vous reconnaissez cette connexion, aucune action n’est nécessaire.", bouton: 'Voir mes appareils',
    suite: "Sinon, ouvrez VRM.center directement, changez votre mot de passe (Paramètres → Mon compte → Mot de passe) et déconnectez cet appareil (Paramètres → Appareils connectés).", lAppareil: "Appareil", lDate: "Date",
    pied: "Vous recevez ce message parce qu’une nouvelle connexion à votre compte VRM a eu lieu. Jamais au premier appareil d’un compte." },
  en: { sur: '{nav} on {app}', inconnu: 'an unknown device', surInconnu: '{nav} on an unknown device', titre: 'New device', pasToi: '{qui}. Not you?',
    sujet: "New sign-in to your account — {sig} — {quand}", titreMail: "New sign-in detected", surtitre: 'Security',
    para: "Your VRM account was just opened on this never-seen device (Paris time). If you recognise this sign-in, no action is needed.", bouton: 'See my devices',
    suite: "Otherwise, open VRM.center directly, change your password (Settings → My account → Password) and sign out this device (Settings → Connected devices).", lAppareil: "Device", lDate: "Date",
    pied: "You’re receiving this because a new sign-in to your VRM account took place. Never for an account’s first device." },
  es: { sur: '{nav} en {app}', inconnu: 'un aparato desconocido', surInconnu: '{nav} en un aparato desconocido', titre: 'Nuevo aparato', pasToi: '{qui}. ¿No eres tú?',
    sujet: "Nuevo acceso a su cuenta — {sig} — {quand}", titreMail: "Nuevo acceso detectado", surtitre: 'Seguridad',
    para: "Su cuenta VRM se acaba de abrir en este aparato nunca visto (hora de París). Si reconoce este acceso, no tiene que hacer nada.", bouton: 'Ver mis aparatos',
    suite: "Si no, abra VRM.center directamente, cambie su contraseña (Ajustes → Mi cuenta → Contraseña) y cierre la sesión de este aparato (Ajustes → Aparatos conectados).", lAppareil: "Aparato", lDate: "Fecha",
    pied: "Recibe este mensaje porque ha habido un nuevo acceso a su cuenta VRM. Nunca con el primer aparato de una cuenta." },
  it: { sur: '{nav} su {app}', inconnu: 'un dispositivo sconosciuto', surInconnu: '{nav} su un dispositivo sconosciuto', titre: 'Nuovo dispositivo', pasToi: '{qui}. Non sei tu?',
    sujet: "Nuovo accesso al suo account — {sig} — {quand}", titreMail: "Nuovo accesso rilevato", surtitre: 'Sicurezza',
    para: "Il suo account VRM è stato appena aperto su questo dispositivo mai visto (ora di Parigi). Se riconosce questo accesso, non deve fare niente.", bouton: 'Vedi i miei dispositivi',
    suite: "Altrimenti apra VRM.center direttamente, cambi la password (Impostazioni → Il mio account → Password) e disconnetta questo dispositivo (Impostazioni → Dispositivi connessi).", lAppareil: "Dispositivo", lDate: "Data",
    pied: "Riceve questo messaggio perché c’è stato un nuovo accesso al suo account VRM. Mai per il primo dispositivo di un account." },
  de: { sur: '{nav} auf {app}', inconnu: 'ein unbekanntes Gerät', surInconnu: '{nav} auf einem unbekannten Gerät', titre: 'Neues Gerät', pasToi: '{qui}. Warst du das nicht?',
    sujet: "Neue Anmeldung bei Ihrem Konto — {sig} — {quand}", titreMail: "Neue Anmeldung erkannt", surtitre: 'Sicherheit',
    para: "Ihr VRM-Konto wurde gerade auf diesem noch nie gesehenen Gerät geöffnet (Pariser Zeit). Wenn Sie diese Anmeldung erkennen, ist nichts zu tun.", bouton: 'Meine Geräte ansehen',
    suite: "Sonst öffnen Sie VRM.center direkt, ändern Ihr Passwort (Einstellungen → Mein Konto → Passwort) und melden dieses Gerät ab (Einstellungen → Verbundene Geräte).", lAppareil: "Gerät", lDate: "Datum",
    pied: "Sie erhalten diese Nachricht, weil es eine neue Anmeldung bei Ihrem VRM-Konto gab. Nie beim ersten Gerät eines Kontos." },
};
const mots = (langue) => MOTS[langue] || MOTS.fr;
const remplir = (t, v) => String(t).replace(/\{(\w+)\}/g, (_, k) => (v[k] == null ? '' : String(v[k])));
export function nomEnClair(signature, langue = 'fr') {
  const M = mots(langue);
  const [app, nav] = String(signature || '').split(' · ');
  if (!app || app === 'Appareil inconnu') return nav ? remplir(M.surInconnu, { nav }) : M.inconnu;
  return nav ? remplir(M.sur, { nav, app }) : app;
}
export function texteAlerte(signature, langue = 'fr') {
  const M = mots(langue);
  return { title: M.titre, body: remplir(M.pasToi, { qui: nomEnClair(signature, langue) }) };
}

// (16 nov., confiance-clients, point 5) L'E-MAIL au titulaire, par la voie e-mail existante (celle des relances,
// RELANCES_SMTP_* : la route passe `envoyerMail` seulement si elle est configurée ; sinon notification seule, dit
// dans Paramètres → Appareils connectés). À l'adresse de SA SESSION (jamais du corps). Rien d'autre que la signature
// résumée (« Mac · Chrome ») et l'heure de Paris : jamais d'IP, jamais de lieu.
export const LIEN_APPAREILS = `${SITE}/?tab=settings&reglage=appareils`;
export function quandParis(t, langue = 'fr') {
  const p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t));
  const g = (k) => (p.find((x) => x.type === k) || {}).value || '';
  const j = g('day'), m = g('month'), h = Number(g('hour')), mn = g('minute');
  if (langue === 'en') return `on ${j}/${m} at ${h}:${mn}`;
  if (langue === 'es') return `el ${j}/${m} a las ${h}:${mn}`;
  if (langue === 'it') return `il ${j}/${m} alle ${h}:${mn}`;
  if (langue === 'de') return `am ${j}.${m}. um ${h}:${mn} Uhr`;
  return `le ${j}/${m} à ${h} h ${mn}`;
}
export function mailNouvelAppareil({ signature, maintenant = Date.now(), langue = 'fr' }) {
  const M = mots(langue);
  const sig = String(signature || 'Appareil inconnu').replace(/[\r\n<>]/g, ' ').slice(0, 60);
  const quand = quandParis(maintenant, langue);
  const sujet = remplir(M.sujet, { sig, quand });
  // (18 déc., kit VRM.center « Appareil ») Une alerte de sécurité : les faits en rangées (l'appareil, l'heure de
  // Paris), la phrase « si vous la reconnaissez, rien à faire », puis le geste sinon — et AUCUN bouton : le kit fait
  // ouvrir VRM.center directement (une alerte de sécurité ne pousse jamais à cliquer un lien).
  const { texte, html } = gabaritMail({
    titre: M.titreMail, langue, famille: 'securite',
    paras: [M.para],
    chiffres: [[M.lAppareil, sig], [M.lDate, quand]],
    suite: [M.suite],
    pied: { texte: M.pied },
  });
  return { sujet, texte, html };
}

// PURE. `sessions` : lignes de `vrm_sessions_de` ; `registre` : data de
// `vrm_appareils_vus` ou null (absent). Rend { init, nouveaux:[{id, signature}], registre }.
export function nouveauxAppareils(sessions, registre, maintenant = Date.now()) {
  const vues = new Map();
  for (const s of Array.isArray(sessions) ? sessions : []) {
    if (!s || !UUID.test(String(s.id || ''))) continue;
    const sig = resumerAppareil(s.user_agent);
    if (IGNORES.has(sig)) continue;
    if (!vues.has(sig)) vues.set(sig, String(s.id));
  }
  const at = new Date(maintenant).toISOString();
  if (!registre || typeof registre !== 'object' || !registre.signatures || typeof registre.signatures !== 'object') {
    const signatures = {};
    for (const sig of vues.keys()) signatures[sig] = at;
    return { init: true, nouveaux: [], registre: { v: 1, rev: 1, signatures } };
  }
  const signatures = { ...registre.signatures };
  const nouveaux = [];
  for (const [sig, id] of vues) {
    if (signatures[sig]) continue;
    signatures[sig] = at;
    nouveaux.push({ id, signature: sig });
  }
  return { init: false, nouveaux, registre: { v: 1, rev: (Number(registre.rev) || 0) + 1, signatures } };
}

// `deps` : { base, cle, user:{id}, fetch, pousser(notif) }.
export async function verifierNouvelAppareil(deps) {
  const { base, cle, user } = deps;
  const f = deps.fetch || fetchAvecDelai;
  if (!user || !UUID.test(String(user.id || ''))) return { status: 401, body: { erreur: 'session' } };
  if (!cle) return { status: 503, body: { erreur: 'non-configure' } };
  const H = { apikey: cle, Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' };
  // 1. SES sessions.
  let sessions;
  try {
    const r = await f(`${base}/rest/v1/rpc/vrm_sessions_de`, { method: 'POST', headers: H, body: JSON.stringify({ p_user: user.id }), signal: AbortSignal.timeout(10000) });
    if (!r || !r.ok) return { status: 503, body: { erreur: 'base' } };
    sessions = await r.json();
    if (!Array.isArray(sessions)) return { status: 503, body: { erreur: 'base' } };
  } catch (_) { return { status: 503, body: { erreur: 'base' } }; }
  // Double barrière : une ligne d'un autre utilisateur (fonction mal réécrite) ne compte pas.
  sessions = sessions.filter((s) => s && (s.user_id == null || String(s.user_id) === String(user.id)));
  // 2. Son registre.
  let registre, rev = null;
  try {
    const r = await f(`${base}/rest/v1/app_data?owner=eq.${user.id}&id=eq.${LIGNE_APPAREILS_VUS}&select=data&limit=1`, { headers: H });
    if (!r || !r.ok) return { status: 503, body: { erreur: 'base' } };
    const j = await r.json();
    if (!Array.isArray(j)) return { status: 503, body: { erreur: 'base' } };
    registre = j[0] && j[0].data ? j[0].data : null;
    if (registre) rev = Number(registre.rev) || 0;
  } catch (_) { return { status: 503, body: { erreur: 'base' } }; }
  const calc = nouveauxAppareils(sessions, registre);
  if (!calc.init && !calc.nouveaux.length) return { status: 200, body: { ok: true, nouveaux: 0 } };
  // 3. Écrire AVANT d'alerter, en comparer-et-échanger : un seul écrivain alerte.
  const now = new Date().toISOString();
  let ecrit = false;
  try {
    if (registre) {
      const r = await f(`${base}/rest/v1/app_data?owner=eq.${user.id}&id=eq.${LIGNE_APPAREILS_VUS}&data->>rev=eq.${rev}`, {
        method: 'PATCH', headers: { ...H, Prefer: 'return=representation' }, body: JSON.stringify({ data: calc.registre, updated_at: now }),
      });
      const j = r && r.ok ? await r.json().catch(() => null) : null;
      ecrit = Array.isArray(j) && j.length === 1;
    } else {
      const r = await f(`${base}/rest/v1/app_data`, {
        method: 'POST', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify([{ owner: user.id, id: LIGNE_APPAREILS_VUS, data: calc.registre, updated_at: now }]),
      });
      ecrit = !!(r && r.ok);   // 409 : un autre appareil vient de l'initialiser
    }
  } catch (_) { ecrit = false; }
  if (!ecrit) return { status: 200, body: { ok: true, nouveaux: 0, conflit: true } };
  if (calc.init) return { status: 200, body: { ok: true, init: true, nouveaux: 0 } };
  let envoyes = 0;
  for (const n of calc.nouveaux) {
    await consignerSecurite({ base, cle, user, fetcher: f, sel: deps.sel || process.env.VRM_JOURNAL_SEL || '' }, { type: 'appareil_nouveau', appareil: n.signature, ip: deps.ip });
    const t = texteAlerte(n.signature, user.langue);
    try {
      const res = deps.pousser ? await deps.pousser({ ...t, cat: 'securite', tag: `appareil-${n.id}`,
        // Une intrusion se coupe MAINTENANT : elle sonne même pendant les heures calmes
        // (`echeancePressante`), et reste dans la cloche.
        echeance: Date.now() + 60000, url: DESTINATIONS.appareil({ session: n.id }) }) : null;
      if (res && res.sent > 0) envoyes++;
    } catch (_) {}
  }
  // L'e-mail : seulement si la voie est configurée (`envoyerMail`) et que SA session porte une adresse.
  let email = deps.envoyerMail ? null : 'non-configure';
  const adresse = String(user.email || '').trim();
  if (deps.envoyerMail && /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(adresse)) {
    const issues = [];
    for (const n of calc.nouveaux) {
      const m = mailNouvelAppareil({ signature: n.signature, maintenant: deps.maintenant || Date.now(), langue: user.langue });
      try { const v = await deps.envoyerMail({ a: adresse, ...m }); issues.push(v && v.issue); } catch (_) { issues.push('incertain'); }
    }
    email = issues.every((x) => x === 'envoye') ? 'envoye' : issues.includes('envoye') ? 'partiel' : (issues[0] === 'refuse' ? 'refuse' : 'incertain');
  } else if (deps.envoyerMail) email = 'sans-adresse';
  return { status: 200, body: { ok: true, nouveaux: calc.nouveaux.length, envoyes, email } };
}
