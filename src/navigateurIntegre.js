// ════════════════════════════════════════════════════════════════════════════
//  LES NAVIGATEURS INTÉGRÉS DES APPS (24 déc., lot arrivee-client — Julien : 64, « repérer le navigateur intégré de TikTok
//  ou d'Instagram et dire ouvre dans Safari ou dans Chrome, oui »)
// ════════════════════════════════════════════════════════════════════════════
// Un lien touché dans TikTok, Instagram, Facebook ou Messenger s'ouvre DANS l'app : la connexion Google, Apple Pay et
// l'installation sur l'écran d'accueil y échouent souvent. On le lit dans l'agent utilisateur (les marqueurs que ces apps
// posent elles-mêmes) — un repère pour CHOISIR une phrase, jamais une capacité. Module PUR (src/NavigateurIntegre.jsx l'affiche).
//   TikTok     `musical_ly`, `BytedanceWebview`, `TikTok` (iOS et Android)
//   Instagram  `Instagram`
//   Messenger  `Messenger`, `FB_IAB/MESSENGER`, `Orca-Android` (lu AVANT Facebook : il porte aussi `FBAN`/`FBAV`)
//   Facebook   `FBAN`, `FBAV`, `FB_IAB`, `FB4A`
export const APPS_INTEGREES = Object.freeze(['tiktok', 'instagram', 'messenger', 'facebook']);
export function navigateurIntegre(ua) {
  const u = String(ua != null ? ua : (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '');
  if (/musical_ly|BytedanceWebview|\bTikTok\b|trill_/i.test(u)) return 'tiktok';
  if (/\bInstagram\b/.test(u)) return 'instagram';
  if (/FB_IAB\/MESSENGER|\bMessenger(?:ForiOS)?\b|Orca-Android/i.test(u)) return 'messenger';
  if (/\bFBAN\/|\bFBAV\/|\bFB_IAB\/|\bFB4A\b|\bFBIOS\b/.test(u)) return 'facebook';
  return null;
}
// Le système : iPhone / iPad ⇒ Safari ; Android ⇒ Chrome. Un iPad récent se dit « Macintosh » : il n'a pas ces apps-là en
// navigateur intégré sans `Mobile/` — on le lit quand même comme iOS (les apps iPad posent `iPad` ou `Mobile/`).
export function systemeIci(ua) {
  const u = String(ua != null ? ua : (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '');
  if (/Android/i.test(u)) return 'android';
  if (/iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && /Mobile\//.test(u))) return 'ios';
  return 'autre';
}
// Ce que l'écran dit : { app, systeme, navigateur: 'Safari'|'Chrome', geste: clé de texte, intentChrome: url|null } ou null.
// `intentChrome` : sur Android, un lien `intent://` ouvre la MÊME adresse dans Chrome (ces apps le laissent passer) ; sur iOS
// aucune voie sûre : on copie le lien.
export function conseilNavigateur(ua, href = (typeof location !== 'undefined' ? location.href : '')) {
  const app = navigateurIntegre(ua);
  if (!app) return null;
  const systeme = systemeIci(ua);
  const sys = systeme === 'android' ? 'android' : 'ios';
  let intentChrome = null;
  if (systeme === 'android') {
    try { const x = new URL(href); if (x.protocol === 'https:') intentChrome = `intent://${x.host}${x.pathname}${x.search}${x.hash}#Intent;scheme=https;package=com.android.chrome;end`; } catch (_) { intentChrome = null; }
  }
  return { app, systeme, navigateur: sys === 'android' ? 'Chrome' : 'Safari', geste: `nav.integre.geste.${app}.${sys}`, intentChrome };
}
export const NOMS_APPS = Object.freeze({ tiktok: 'TikTok', instagram: 'Instagram', messenger: 'Messenger', facebook: 'Facebook' });
// Fermé pour cette visite (sessionStorage) : il revient à la prochaine ouverture depuis l'app — jamais une carte qui insiste.
export const CLE_FERME = 'vrm_nav_integre_ferme';
