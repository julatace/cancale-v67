// ═══════════════════════════════════════════════════════════════════════════
// L'EFFACEMENT DES GRATUITS INACTIFS (22 déc.) — ÉCRIT, ÉTEINT
// ═══════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : les données d'un compte GRATUIT sont effacées après 3 mois sans utilisation ; un e-mail le prévient
// 14 jours avant ; jamais pour un compte qui a payé un jour ; ses numéros de rangement sont gardés à part. La première
// exécution RÉELLE attend SON feu vert : le réglage serveur `vrm_reglages.effacement_gratuits` (migration 068) vaut '0' à
// la pose ⇒ ce passage ne lit rien d'autre et s'arrête ; 'simulation' ⇒ il COMPTE seulement (aucun e-mail, aucun
// effacement) ce qu'il ferait ; '1' ⇒ réel. La fonction SQL `vrm_effacer_gratuit` relit elle-même le réglage et la règle
// « jamais payé » : même un appel par erreur n'efface rien.
// Lancé par le cron du matin (api/ship-reminders.js), borné par passage (`MAX_PREVENUS_PASSAGE`, `MAX_EFFACES_PASSAGE`).
// ⚠️ « PAS SU » N'EFFACE JAMAIS : une lecture ratée (abonnement, essai, équipe, propriétaire, dernière connexion) ⇒ le
//    compte est laissé, et c'est compté (`ignores`).
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { envoyerSmtp } from './smtp.js';
import { gabaritMail, SITE } from './mail-gabarit.js';
import { tm, langueMail, dateMail } from './mail-textes.js';
import { configurationRelances } from './relances-essai.js';
import { lireProprietaire } from './suppression-compte.js';
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { modeEffacement, jamaisPaye, derniereActivite, etapeEffacement, JOURS_INACTIVITE, JOURS_PREVENANCE, MAX_PREVENUS_PASSAGE, MAX_EFFACES_PASSAGE } from './gratuits-legers.js';

const URL_BASE = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR_MS = 86400000;

export function mailInactif({ quandMs, langue = 'fr' }) {
  const L = langueMail(langue), T = (k) => tm(L, k, { quand: dateMail(quandMs, L, { day: '2-digit', month: '2-digit', year: 'numeric' }) });
  const { texte, html } = gabaritMail({ visuel: 'abonnement', titre: T('inactif.sujet'), preentete: T('inactif.apercu'),
    paras: [T('inactif.p1'), T('inactif.p2'), T('inactif.p3')], bouton: { mot: T('inactif.bouton'), url: SITE }, pied: { texte: T('inactif.pied') }, langue: L });
  return { sujet: T('inactif.sujet'), texte, html };
}

// Une lecture : le tableau lu, ou `undefined` (pas su).
function lecteur(url, service, fetcher) {
  return async (chemin, { absenteVide = false } = {}) => {
    try {
      const r = await fetcher(`${url}/rest/v1/${chemin}`, { headers: sbCle(service) }, 8000);
      if (r.status === 404) return absenteVide ? [] : undefined;
      if (!r.ok) return undefined;
      const j = await r.json();
      return Array.isArray(j) ? j : undefined;
    } catch (_) { return undefined; }
  };
}
// `null` = lue, aucune ligne ; `[ligne]` = trouvée ; `undefined` = pas su. Une table ABSENTE (404) d'une migration pas
// posée (essais, lancement, équipe : personne n'y est) vaut « aucune ligne » (`absenteVide`) — jamais pour `abonnements`.
async function une(lire, chemin, o) { const l = await lire(chemin, o); return l === undefined ? undefined : (l.length ? l : null); }

export async function lireCompte(owner, { url, service, fetcher }) {
  try {
    const r = await fetcher(`${url}/auth/v1/admin/users/${encodeURIComponent(owner)}`, { headers: sbCle(service) }, 8000);
    if (!r.ok) return undefined;
    const u = await r.json();
    return { email: String((u && u.email) || '').trim(), confirme: !!(u && (u.email_confirmed_at || u.confirmed_at)), derniere: u && u.last_sign_in_at, langue: langueMail(u && u.user_metadata && u.user_metadata.langue) };
  } catch (_) { return undefined; }
}

export async function passageEffacementGratuits({ maintenant = Date.now(), env = process.env, fetcher = fetchAvecDelai, envoyer = envoyerSmtp, maxPrevenus = MAX_PREVENUS_PASSAGE, maxEffaces = MAX_EFFACES_PASSAGE } = {}) {
  const url = URL_BASE(), service = env.SUPABASE_SERVICE_KEY || '';
  if (!service) return { fait: false, mode: null, arret: 'non-configure' };
  const lire = lecteur(url, service, fetcher);
  const reg = await lire('vrm_reglages?cle=eq.effacement_gratuits&select=valeur');
  // Réglage pas lu, absent (migration pas posée) ⇒ ÉTEINT : rien d'autre n'est lu.
  const mode = modeEffacement(reg && reg[0] ? reg[0].valeur : null);
  if (mode === 'eteint') return { fait: true, mode };
  const proprio = await lireProprietaire({ url, service, env });
  if (proprio === undefined) return { fait: false, mode, arret: 'proprietaire pas su' };
  const envProprio = String(env.VRM_OWNER_UID || '').trim().toLowerCase();
  const seuil = new Date(maintenant - (JOURS_INACTIVITE - JOURS_PREVENANCE) * JOUR_MS).toISOString();
  const cands = await lire(`activite_gratuits?derniere_ouverture=lt.${encodeURIComponent(seuil)}&select=owner,derniere_ouverture,prevenu_le&order=derniere_ouverture.asc&limit=500`);
  if (cands === undefined) return { fait: false, mode, arret: 'activite illisible' };
  const cfg = configurationRelances(env);
  const ignores = {}; const ign = (r) => { ignores[r] = (ignores[r] || 0) + 1; };
  const sim = { aPrevenir: 0, aEffacer: 0 };
  let prevenus = 0, effaces = 0, lignesEffacees = 0;
  for (const c of cands) {
    const owner = String((c && c.owner) || '').toLowerCase();
    if (!UUID.test(owner) || owner === PROPRIETAIRE_NEUTRE) { ign('identifiant'); continue; }
    const proprietaire = owner === proprio || owner === envProprio;
    if (proprietaire) { ign('proprietaire'); continue; }
    const [ab, es, la, eqV, eqM] = await Promise.all([
      une(lire, `abonnements?owner=eq.${owner}&select=owner&limit=1`),
      une(lire, `essais_sans_carte?owner=eq.${owner}&select=owner&limit=1`, { absenteVide: true }),
      une(lire, `offre_lancement?owner=eq.${owner}&select=owner&limit=1`, { absenteVide: true }),
      une(lire, `vrm_equipe?vendeur=eq.${owner}&select=id&limit=1`, { absenteVide: true }),
      une(lire, `vrm_equipe?membre=eq.${owner}&select=id&limit=1`, { absenteVide: true }),
    ]);
    const equipe = eqV === undefined || eqM === undefined ? undefined : !!(eqV || eqM);
    const jp = jamaisPaye({ ligneAbonnement: ab, essai: es, lancement: la, equipe, proprietaire });
    if (!jp) { ign(ab === undefined || es === undefined || la === undefined || equipe === undefined ? 'pas su : laisse' : 'a paye ou garde'); continue; }
    const compte = await lireCompte(owner, { url, service, fetcher });
    if (compte === undefined) { ign('compte pas su'); continue; }
    const derniere = derniereActivite(c.derniere_ouverture, compte.derniere);
    const prevenuLe = Date.parse(c.prevenu_le || '');
    const etape = etapeEffacement({ jamaisPaye: true, derniere, prevenuLe: Number.isFinite(prevenuLe) ? prevenuLe : null, maintenant });
    if (!etape) { ign('rien aujourd’hui'); continue; }
    if (mode === 'simulation') { if (etape === 'prevenir') sim.aPrevenir++; else sim.aEffacer++; continue; }
    if (etape === 'prevenir') {
      if (prevenus >= maxPrevenus) { ign('plafond du passage'); continue; }
      if (!cfg.pret) { ign('smtp pas configure : personne prevenu, rien efface'); continue; }
      if (!compte.confirme || !compte.email) { ign('adresse non confirmee : jamais efface sans avis'); continue; }
      const m = mailInactif({ quandMs: maintenant + JOURS_PREVENANCE * JOUR_MS, langue: compte.langue });
      let v = null;
      try { v = await envoyer({ hote: env.RELANCES_SMTP_HOTE, port: cfg.port, utilisateur: env.RELANCES_SMTP_UTILISATEUR, motDePasse: env.RELANCES_SMTP_MOT_DE_PASSE, de: env.RELANCES_EXPEDITEUR, nomDe: 'VRM', a: compte.email, sujet: m.sujet, texte: m.texte, html: m.html, entetes: { 'Auto-Submitted': 'auto-generated' } }); } catch (_) { v = { issue: 'incertain' }; }
      if (!v || v.issue !== 'envoye') { ign('e-mail pas parti : rien range, demain'); continue; }
      // L'e-mail est PARTI : la date est rangée (c'est elle qui ouvre l'effacement 14 jours plus tard).
      try {
        const r = await fetcher(`${url}/rest/v1/activite_gratuits?owner=eq.${owner}`, { method: 'PATCH', headers: { ...sbCle(service), 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify({ prevenu_le: new Date(maintenant).toISOString() }) }, 8000);
        if (r.ok) prevenus++; else ign('date d’avis pas rangee');
      } catch (_) { ign('date d’avis pas rangee'); }
      continue;
    }
    // etape === 'effacer' : la base relit TOUT (réglage, jamais payé, 90 jours, avis de 14 jours) avant d'effacer.
    if (effaces >= maxEffaces) { ign('plafond du passage'); continue; }
    try {
      const r = await fetcher(`${url}/rest/v1/rpc/vrm_effacer_gratuit`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_owner: owner }) }, 20000);
      const j = r.ok ? await r.json() : null;
      if (j && j.efface === true) { effaces++; lignesEffacees += Number(j.lignes) || 0; } else ign('base : ' + String((j && j.raison) || 'refus'));
    } catch (_) { ign('base injoignable'); }
  }
  return { fait: true, mode, candidats: cands.length, ...(mode === 'simulation' ? { simulation: sim } : { prevenus, effaces, lignesEffacees }), ignores };
}
