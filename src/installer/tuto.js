// ═══════════════════════════════════════════════════════════════════════════
// « METTRE VRM SUR L'ÉCRAN D'ACCUEIL » — LA RÈGLE DU TUTO (17 déc., accompagnement-app)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (17 déc.) : « quand la personne crée son compte, un tuto pour mettre l'application sur l'écran d'accueil, c'est
// souvent sur Safari sur iPhone ». Une étape de « Premiers pas » (src/premiersPas/regle.js, `etapesInstaller`), joignable
// aussi depuis Paramètres → Aide (« Installer l'app »). Elle se coche SEULE quand VRM s'ouvre depuis l'écran d'accueil.
//
// Le cas de l'appareil (pur : `ua`, `installee`, `invite`, `tactile`, `pointsTactiles` passés) :
//   · 'installee'     — ouverte depuis l'écran d'accueil (`navigator.standalone`, `display-mode: standalone`) ;
//   · 'iphone-safari' — iPhone, iPod, ou iPad (iPadOS se présente en « Macintosh » tactile) dans SAFARI : trois gestes ;
//   · 'iphone-autre'  — iPhone/iPad dans Chrome, Firefox, Edge, Orion, Instagram, Gmail, Facebook… : « Ouvre vrm.center
//                        dans Safari » (c'est Safari qui ajoute le mieux à l'écran d'accueil) + « Copier le lien » ;
//   · 'android-invite'— Android, le navigateur a offert l'installation (`beforeinstallprompt`) : le bouton « Installer » ;
//   · 'android'       — Android sans invite : « ⋮ puis Installer l'application » ;
//   · null            — ordinateur : pas d'étape (une ligne dans Paramètres → Aide seulement).
// Le menu de Safari : iOS 26 range « Partager » sous « ⋯ » (barre d'adresse). Safari 26 annonce `Version/26` ; une version
// lue plus ancienne ⇒ le bouton Partager directement ; pas sue ⇒ les deux façons, dites (jamais deviné).
// ═══════════════════════════════════════════════════════════════════════════
import { navigateurIci } from '../navigateurIci.js';

export const LIEN_VRM = 'https://vrm.center';
export const CAS_INSTALLER = Object.freeze(['installee', 'iphone-safari', 'iphone-autre', 'android-invite', 'android']);

const uaDe = (ua) => String(ua != null ? ua : (typeof navigator !== 'undefined' ? navigator.userAgent : '') || '');
// Les navigateurs intégrés aux apps (Instagram, Facebook, Gmail, l'app Google, TikTok, Snapchat, LinkedIn, X…) : pas Safari.
const DANS_UNE_APP = /\b(?:Instagram|FBAN|FBAV|FB_IAB|GSA|Gmail|LinkedInApp|Snapchat|TikTok|musical_ly|Twitter|Line|Pinterest|WhatsApp)\b/i;

export function appareilApple(ua, pointsTactiles = 0) {
  const u = uaDe(ua);
  if (/\b(?:iPhone|iPod|iPad)\b/.test(u)) return true;
  // iPadOS 13+ dans Safari : « Macintosh » + un écran tactile (un Mac n'a pas d'écran tactile).
  return /\bMacintosh\b/.test(u) && Number(pointsTactiles) > 1;
}
export const estAndroid = (ua) => /\bAndroid\b/.test(uaDe(ua));

export function casInstallation({ ua, installee = false, invite = false, tactile = false, pointsTactiles = 0 } = {}) {
  if (installee) return 'installee';
  const u = uaDe(ua);
  if (appareilApple(u, pointsTactiles)) {
    if (DANS_UNE_APP.test(u)) return 'iphone-autre';
    return navigateurIci(u) === 'safari' ? 'iphone-safari' : 'iphone-autre';
  }
  if (estAndroid(u)) return invite ? 'android-invite' : 'android';
  if (invite && tactile) return 'android-invite';
  return null;
}

// Où est « Partager » dans CE Safari : 'points' (iOS 26 : sous « ⋯ ») · 'partager' (le bouton en bas) · 'les-deux' (pas su).
export function menuSafari(ua) {
  const m = /\bVersion\/(\d+)/.exec(uaDe(ua));
  if (!m) return 'les-deux';
  return Number(m[1]) >= 26 ? 'points' : 'partager';
}

// Les étapes montrées (les clés de texte et de dessin) — une source pour l'écran et le banc.
export function etapesTuto(cas, ua) {
  if (cas === 'iphone-safari') {
    const menu = menuSafari(ua);
    return [{ cle: menu === 'points' ? 'points' : menu === 'partager' ? 'partager' : 'les-deux', dessin: 'partager', menu }, { cle: 'accueil', dessin: 'accueil' }, { cle: 'ajouter', dessin: 'ajouter' }];
  }
  if (cas === 'iphone-autre') return [{ cle: 'safari', dessin: 'safari' }];
  if (cas === 'android-invite') return [{ cle: 'installer', dessin: 'android' }];
  if (cas === 'android') return [{ cle: 'menu', dessin: 'android' }, { cle: 'installerApp', dessin: 'android' }];
  return [];
}

// Lu dans le vrai navigateur (enveloppé : un navigateur qui refuse ne casse rien, il rend « ordinateur »).
export function estInstalleeIci(win) {
  try {
    const w = win || (typeof window !== 'undefined' ? window : null);
    if (!w) return false;
    if (w.navigator && w.navigator.standalone === true) return true;
    if (typeof w.matchMedia === 'function') for (const m of ['standalone', 'fullscreen', 'minimal-ui']) if (w.matchMedia(`(display-mode: ${m})`).matches) return true;
  } catch (_) {}
  return false;
}
export function lireInstallerIci() {
  try {
    const tactile = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const pointsTactiles = (typeof navigator !== 'undefined' && navigator.maxTouchPoints) || 0;
    const installee = estInstalleeIci();
    return { cas: casInstallation({ installee, invite: !!window.__vrmInviteInstallation, tactile, pointsTactiles }), installee };
  } catch (_) { return { cas: null, installee: false }; }
}

// (17 déc., Julien : « QUAND LA PERSONNE CRÉE SON COMPTE, un tuto pour mettre l'application sur l'écran d'accueil, c'est
// souvent sur Safari sur iPhone ») LE TUTO OFFERT UNE FOIS À L'INSCRIPTION : seulement sur un iPhone ou iPad dans Safari
// (`iphone-safari`), app pas encore sur l'écran d'accueil, un compte créé il y a moins de 2 jours, jamais déjà offert
// (`deja` : rangé dans les aides du compte, synchronisé), jamais si les astuces sont coupées (Paramètres → Aide), jamais
// dans l'exemple, jamais pour le propriétaire (ni « pas su » : `proprietaire` doit valoir `false`). Module PUR.
export const VUE_TUTO_INSCRIPTION = 'tuto_installer';
export const DUREE_TUTO_INSCRIPTION = 2 * 864e5;
export function tutoAOffrirInscription({ cas, deja = false, astucesCoupees = false, creeLe = '', maintenant = Date.now(), exemple = false, proprietaire } = {}) {
  if (cas !== 'iphone-safari' || deja || astucesCoupees || exemple || proprietaire !== false) return false;
  const t = Date.parse(String(creeLe || ''));
  if (!Number.isFinite(t)) return false;
  const age = maintenant - t;
  return age >= -60e3 && age <= DUREE_TUTO_INSCRIPTION;
}
