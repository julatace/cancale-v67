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
//   · ailleurs (ordinateur, iPad, Chrome sur iPhone) : rien.
// Pas à la 1re ouverture (l'accueil a déjà ses premiers pas) : à partir de la
// 2e, au bout de 20 s. Montrée = vue : elle ne revient plus sur cet appareil.
// Le guide complet reste dans Paramètres → Notifications (src/GuideIphone.jsx) ;
// s'il a été fermé, cette aide ne s'affiche pas non plus.
import { estIphoneSafari, estInstallee, lireFerme } from './guideIphone.js';

export const CLE_AIDE_INSTALLATION = 'vrm_aide_installation';
export const VISITES_AVANT_AIDE = 2;
export const DELAI_AIDE_MS = 20 * 1000;

// 'iphone' · 'iphone-autre' · 'android' · null
// (22 déc.) 'iphone-autre' : un iPhone, hors de Safari (l'étape 1 est à faire).
export function estIphone(ua) {
  const u = String(ua != null ? ua : (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '');
  return /\b(?:iPhone|iPod)\b/.test(u);
}
export function plateformeInstallation({ ua, installee = false, invitePrete = false, tactile = false } = {}) {
  if (installee) return null;
  if (estIphoneSafari(ua)) return 'iphone';
  if (estIphone(ua)) return 'iphone-autre';
  if (invitePrete && tactile) return 'android';
  return null;
}

export function aideInstallationVisible({ plateforme, etat, guideFerme = false } = {}) {
  if (!plateforme || guideFerme) return false;
  const e = etat && typeof etat === 'object' ? etat : {};
  if (e.vue) return false;
  return Number(e.visites || 0) >= VISITES_AVANT_AIDE;
}

const stock = (s) => s || (typeof localStorage !== 'undefined' ? localStorage : null);
export function lireEtatAide(stockage) {
  try { const v = JSON.parse(stock(stockage).getItem(CLE_AIDE_INSTALLATION) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; }
}
function ecrire(stockage, e) { try { stock(stockage).setItem(CLE_AIDE_INSTALLATION, JSON.stringify(e)); } catch (_) {} }
// Une ouverture de l'app (une fois par chargement de page).
export function compterVisite(stockage) {
  const e = lireEtatAide(stockage);
  if (e.vue) return e;
  const n = { ...e, visites: Math.min(99, Number(e.visites || 0) + 1) };
  ecrire(stockage, n);
  return n;
}
export function noterAideVue(stockage, maintenant = Date.now()) {
  const e = lireEtatAide(stockage);
  ecrire(stockage, { ...e, vue: new Date(maintenant).toISOString() });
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
