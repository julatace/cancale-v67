// ══════════════════════════════════════════════════════════════════════════════
// L'AIDE « INSTALLER VRM » — LA RÈGLE (11 nov., lot app-installable)
// ══════════════════════════════════════════════════════════════════════════════
// Proposée UNE fois, jamais imposée, absente si VRM est déjà installée.
//   · iPhone dans Safari : TROIS étapes (22 déc., lot accueil-iphone) — Safari (fait : on y est) → Partager →
//     « Sur l'écran d'accueil » ;
//   · iPhone dans un AUTRE navigateur (Chrome, Firefox, Edge, Orion) : les mêmes trois étapes, la 1re à faire
//     (« Ouvre VRM dans Safari », avec « Copier le lien ») — avant le 22 déc., rien ne s'affichait ;
//   · Android (Chrome, Edge, Samsung) : le bouton « Installer » du navigateur
//     (`beforeinstallprompt`), seulement s'il l'a offert ;
//   · ailleurs (iPad, ordinateur sans le bouton du navigateur) : rien.
// (23 déc.) Après son premier geste réussi, une fois par COMPTE (voir plus bas).
// Le guide complet reste dans Paramètres → Notifications (src/GuideIphone.jsx) ;
// s'il a été fermé, cette aide ne s'affiche pas non plus.
import { estIphoneSafari, estInstallee, lireFerme } from './guideIphone.js';

export const CLE_AIDE_INSTALLATION = 'vrm_aide_installation';
// (23 déc.) l'ancienne règle « 2e visite, 20 s, par appareil » est remplacée par celle d'en dessous (par compte, après un geste).

// ══════════════════════════════════════════════════════════════════════════════
// (23 déc., lancement — Julien : « une fois, ça ne revient jamais, même à 30 jours ») UNE FOIS PAR COMPTE, AU BON MOMENT
// ══════════════════════════════════════════════════════════════════════════════
//   · plus « à la 2e visite, au bout de 20 s » : APRÈS SON PREMIER GESTE RÉUSSI (l'île « ✓ » de l'app : `vrm:geste-reussi`),
//     jamais au premier écran ;
//   · UNE fois par COMPTE (pas par appareil) : la ligne `vrm_installer_app` de SON compte (app_data, sous sa session) dit
//     qu'elle a été montrée et ce qu'il a répondu. Elle est ÉCRITE AVANT d'être montrée : une écriture non confirmée ⇒ rien
//     n'est montré (sinon elle pourrait revenir) ; une lecture ratée (« pas su ») ⇒ rien non plus ;
//   · l'ordinateur aussi (Chrome, Edge : le bouton « Installer » du navigateur, `beforeinstallprompt`) ;
//   · rien si VRM est déjà installée (ouverte depuis l'icône).
export const ID_INSTALLER_COMPTE = 'vrm_installer_app';
export const DELAI_APRES_GESTE_MS = 1800;   // l'île « ✓ » d'abord, puis l'invitation
export const REPONSES_INSTALLER = ['montree', 'installer', 'plus-tard', 'compris', 'fermer'];

// 'iphone' · 'iphone-autre' · 'android' · 'ordinateur' · null
// (22 déc.) 'iphone-autre' : un iPhone, hors de Safari (l'étape 1 est à faire).
export function estIphone(ua) {
  const u = String(ua != null ? ua : (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '');
  return /\b(?:iPhone|iPod)\b/.test(u);
}
export function plateformeInstallation({ ua, installee = false, invitePrete = false, tactile = false } = {}) {
  if (installee) return null;
  if (estIphoneSafari(ua)) return 'iphone';
  if (estIphone(ua)) return 'iphone-autre';
  if (invitePrete) return tactile ? 'android' : 'ordinateur';
  return null;
}

// `compte` : la ligne de SON compte — undefined (pas encore lue) · null (pas su) · {} (jamais montrée) · { vue, reponse }.
// `geste` : un geste réussi a eu lieu pendant cette ouverture de l'app.
export function aideInstallationVisible({ plateforme, compte, geste = false, guideFerme = false } = {}) {
  if (!plateforme || guideFerme || !geste) return false;
  if (!compte || typeof compte !== 'object') return false;        // pas lue ou pas su : rien (« pas su » ne vaut pas « oui »)
  return !compte.vue;
}

const stock = (s) => s || (typeof localStorage !== 'undefined' ? localStorage : null);
export function lireEtatAide(stockage) {
  try { const v = JSON.parse(stock(stockage).getItem(CLE_AIDE_INSTALLATION) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; }
}
function ecrire(stockage, e) { try { stock(stockage).setItem(CLE_AIDE_INSTALLATION, JSON.stringify(e)); } catch (_) {} }
// Le souvenir de CET appareil (un raccourci : déjà montrée à ce compte ⇒ aucune lecture). Jamais la décision seule.
export function noterAideVue(stockage, maintenant = Date.now(), uid = '') {
  const e = lireEtatAide(stockage);
  ecrire(stockage, { ...e, vue: new Date(maintenant).toISOString(), ...(uid ? { comptes: [...new Set([...(Array.isArray(e.comptes) ? e.comptes : []), uid])].slice(-10) } : {}) });
}
export const dejaVueIci = (uid, stockage) => { const e = lireEtatAide(stockage); return !!uid && Array.isArray(e.comptes) && e.comptes.includes(uid); };

// La session rangée par l'app : { jeton, uid } ou null.
export function sessionIci(stockage) {
  try { const s = JSON.parse(stock(stockage).getItem('vrm_session') || 'null'); const uid = s && s.user && s.user.id; return s && s.access_token && uid ? { jeton: String(s.access_token), uid: String(uid) } : null; } catch (_) { return null; }
}
// SA ligne, sous SA session (RLS) : {} jamais montrée · { vue, reponse } · null pas su.
export async function lireCompteInstaller({ base, cle, session, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  if (!session || !fetcher) return null;
  try {
    const r = await fetcher(`${base}/rest/v1/app_data?owner=eq.${encodeURIComponent(session.uid)}&id=eq.${ID_INSTALLER_COMPTE}&select=data&limit=1`, { headers: { apikey: cle, Authorization: `Bearer ${session.jeton}` }, cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return null;
    const d = j[0] && j[0].data;
    return d && typeof d === 'object' ? { vue: typeof d.vue === 'string' ? d.vue : null, reponse: typeof d.reponse === 'string' ? d.reponse : null } : {};
  } catch (_) { return null; }
}
// Écrit SA ligne (montrée, puis sa réponse). true seulement si la base confirme.
export async function ecrireCompteInstaller({ base, cle, session, reponse, maintenant = Date.now(), fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  if (!session || !fetcher || !REPONSES_INSTALLER.includes(reponse)) return false;
  const at = new Date(maintenant).toISOString();
  try {
    const r = await fetcher(`${base}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { apikey: cle, Authorization: `Bearer ${session.jeton}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner: session.uid, id: ID_INSTALLER_COMPTE, data: { vue: at, reponse }, updated_at: at }]),
    });
    return !!r.ok;
  } catch (_) { return false; }
}

// Lu dans le vrai navigateur.
export function plateformeIci(invitePrete) {
  let tactile = false;
  try { tactile = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (_) {}
  return plateformeInstallation({ installee: estInstallee(), invitePrete: !!invitePrete, tactile });
}
export const guideDejaFerme = () => lireFerme();

// (22 déc.) Les trois étapes, une source (l'aide et ses bancs) : [{ n, cle, fait }]. Dans Safari, la 1re est déjà faite.
export function etapesInstallation(plateforme) {
  if (plateforme !== 'iphone' && plateforme !== 'iphone-autre') return [];
  return [
    { n: 1, cle: 'safari', fait: plateforme === 'iphone' },
    { n: 2, cle: 'partager', fait: false },
    { n: 3, cle: 'ecranAccueil', fait: false },
  ];
}

// ══════════════════════════════════════════════════════════════════════════════
// (1er déc., lot installer-iphone) PUIS LES NOTIFICATIONS, EN UN TOUCHER
// ══════════════════════════════════════════════════════════════════════════════
// Une fois VRM ouverte DEPUIS l'écran d'accueil (sur iPhone, les notifications
// n'existent que là), une petite carte propose « Activer les notifications » :
// la permission est demandée DANS ce toucher (jamais au montage, §3), puis
// l'appareil est abonné chez VRM au nom de la SESSION. Montrée une fois par
// appareil, jamais au premier écran (au bout de `DELAI_PUSH_MS`), seulement si
// le navigateur demande encore (`default`) et qu'il n'a pas déjà dit non dans VRM.
export const CLE_PUSH_INSTALLEE = 'vrm_push_installee';
export const DELAI_PUSH_MS = 8 * 1000;
// `etat` : { installee, notif: 'default'|'granted'|'denied'|'absent', push: bool, session: bool, vue: bool, reponse: string|null }
export function pushInstalleeVisible(etat) {
  const e = etat && typeof etat === 'object' ? etat : {};
  if (!e.installee || !e.session || !e.push) return false;
  if (e.notif !== 'default') return false;
  if (e.vue) return false;
  if (e.reponse === 'non' || e.reponse === 'refuse') return false;
  return true;
}
export function lirePushVue(stockage) { try { return !!stock(stockage).getItem(CLE_PUSH_INSTALLEE); } catch (_) { return false; } }
export function noterPushVue(stockage, maintenant = Date.now()) { try { stock(stockage).setItem(CLE_PUSH_INSTALLEE, new Date(maintenant).toISOString()); } catch (_) {} }
// La réponse déjà donnée dans VRM à « veux-tu être prévenu ? » (src/notifsBonMoment.js), si l'appareil la garde.
export function reponseNotifsIci(stockage) {
  try { const v = JSON.parse(stock(stockage).getItem('vrm_notifs_demande') || 'null'); return v && typeof v.reponse === 'string' ? v.reponse : null; } catch (_) { return null; }
}
// Le jeton de la session (celui que l'app range) — rien sans session.
export function jetonSession(stockage) {
  try { const s = JSON.parse(stock(stockage).getItem('vrm_session') || 'null'); return s && s.access_token ? String(s.access_token) : ''; } catch (_) { return ''; }
}
// L'état lu dans le vrai navigateur.
export function etatPushIci() {
  let notif = 'absent', push = false;
  try { notif = typeof Notification === 'undefined' ? 'absent' : Notification.permission; } catch (_) {}
  try { push = typeof window !== 'undefined' && 'PushManager' in window && 'serviceWorker' in navigator; } catch (_) {}
  return { installee: estInstallee(), notif, push, session: !!jetonSession(), vue: lirePushVue(), reponse: reponseNotifsIci() };
}
