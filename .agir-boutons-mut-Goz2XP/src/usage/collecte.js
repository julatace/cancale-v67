// ════════════════════════════════════════════════════════════════════════════
//  LA MESURE D'USAGE, SUR L'APPAREIL (18 déc. 2026, lot pilotage-admin)
// ════════════════════════════════════════════════════════════════════════════
// Chargée À PART (import dynamique, après le premier écran) : rien au démarrage. La règle de ce qui
// peut sortir vit dans src/usage/regle.js ; ici, seulement compter et envoyer :
//   · une MINUTE ACTIVE (page visible, app touchée dans les 3 dernières minutes) ⇒ +1 dans l'heure
//     ronde de Paris ; une minute n'est comptée qu'une fois pour tous les onglets ;
//   · 30 min sans rien puis une minute active ⇒ une SESSION de plus ;
//   · l'écran ouvert, les étapes notées (`noterUsage`, src/usage/noter.js), le bouton touché (clé
//     lue sur ses ATTRIBUTS, `cleBouton`), une erreur de l'app (un nombre) ;
//   · L'ENVOI : un lot toutes les 5 minutes au plus, et à la fermeture (`navigator.sendBeacon`),
//     vers `/api/compte?mode=usage` — pas une 13ᵉ fonction. Le lot passe d'abord par
//     `normaliserUsage` (la règle du serveur). Sans session, hors ligne ou robot : rien ne part.
// « AIDER À AMÉLIORER VRM » COUPÉ (Paramètres, `vrm_usage_aide` = { on: false }) : rien n'est compté,
// rien n'est envoyé, le lot en attente est effacé. Le choix est lu à CHAQUE compte et à CHAQUE envoi.
import { normaliserUsage, compterUsage, cleBouton, jourHeureParis, lotUsageVide, versionExtValide, CLE_CHOIX_USAGE, CLE_LOT_USAGE, CLE_ENVOI_USAGE, ROUTE_USAGE, ENVOI_USAGE_MS, INACTIF_MS, SESSION_PAUSE_MS, OCTETS_MAX, APPAREILS_USAGE, LANGUES_USAGE } from './regle.js';

const CLE_MINUTE = 'vrm_usage_minute';          // la dernière minute comptée (commune aux onglets)
const CLE_ACTIF = 'vrm_usage_actif_at';         // la dernière minute active (pour les sessions)
const lireJson = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (_) { return d; } };
const ecrireJson = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };

// Le choix : allumé sauf s'il a été coupé (`{ on: false }`). Illisible ⇒ coupé (on ne mesure pas ce qu'on ne sait pas permis).
export function usageAutorise() {
  try { const v = localStorage.getItem(CLE_CHOIX_USAGE); if (v == null) return true; const o = JSON.parse(v); return !(o && o.on === false); } catch (_) { return false; }
}

let E = null;

function lot(maintenant) {
  const { jour } = jourHeureParis(maintenant);
  const l = lireJson(CLE_LOT_USAGE, null);
  if (l && typeof l === 'object' && l.j === jour) return l;
  // Un lot d'un AUTRE jour part d'abord tel quel (le serveur prend hier, jette plus vieux), puis on repart à zéro.
  if (l && typeof l === 'object' && l.j && l.j !== jour) envoyer(true, l);
  return lotUsageVide(jour);
}
function ranger(l) { ecrireJson(CLE_LOT_USAGE, normaliserUsage(l) ? l : null); }

function viderFile() {
  if (!E) return;
  const q = (typeof window !== 'undefined' && window.__vrmUsageQ) || [];
  if (!q.length) return;
  const items = q.splice(0, q.length);
  if (!usageAutorise()) return;          // coupé : la file est jetée, rien n'est compté
  const l = lot(E.maintenant());
  for (const it of items) { const s = String(it); if (s.startsWith('f:')) compterUsage(l, 'f', s.slice(2)); else if (s.startsWith('e:')) compterUsage(l, 'e', s.slice(2)); }
  ranger(l);
}

function minute() {
  if (!E || !usageAutorise()) return;
  const t = E.maintenant();
  if (E.cachee() || t - E.dernierToucher > INACTIF_MS) return;
  const cle = Math.floor(t / 60000);
  if (Number(lireJson(CLE_MINUTE, 0)) === cle) return;      // déjà comptée (un autre onglet)
  ecrireJson(CLE_MINUTE, cle);
  const l = lot(t);
  const { heure } = jourHeureParis(t);
  l.m = { ...(l.m || {}) }; l.m[String(heure)] = (Number(l.m[String(heure)]) || 0) + 1;
  const avant = Number(lireJson(CLE_ACTIF, 0)) || 0;
  if (!avant || t - avant > SESSION_PAUSE_MS) l.s = (Number(l.s) || 0) + 1;
  ecrireJson(CLE_ACTIF, t);
  ranger(l);
}

// Le corps exact qui part : le lot normalisé (+ appareil, langue, version) et le jeton de la session
// (vérifié par le serveur, jamais rangé). Rend '' si rien ne doit partir.
export function corpsUsage(brut, jeton, extra) {
  const n = normaliserUsage({ ...(brut || {}), ...(extra || {}) });
  if (!n || !jeton) return '';
  const s = JSON.stringify({ ...n, jeton: String(jeton) });
  return s.length <= OCTETS_MAX ? s : '';
}

export function envoyer(force = false, lotDonne = null) {
  if (!E) return false;
  try {
    if (!usageAutorise()) { ecrireJson(CLE_LOT_USAGE, null); return false; }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
    const jeton = E.jeton();
    if (!jeton) return false;
    const t = E.maintenant();
    const dernier = Number(lireJson(CLE_ENVOI_USAGE, 0)) || 0;
    if (!force && t - dernier < ENVOI_USAGE_MS) return false;
    if (force && t - dernier < 60000 && !lotDonne) return false;   // la fermeture n'envoie pas deux fois dans la minute
    const brut = lotDonne || lireJson(CLE_LOT_USAGE, null);
    const corps = corpsUsage(brut, jeton, { a: E.appareil, l: E.langue(), x: E.extVersion() });
    if (!corps) { if (!lotDonne) ecrireJson(CLE_LOT_USAGE, null); return false; }
    let parti = false;
    if (navigator.sendBeacon) parti = navigator.sendBeacon(E.url, new Blob([corps], { type: 'text/plain;charset=UTF-8' }));
    else if (typeof fetch === 'function') { fetch(E.url, { method: 'POST', keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: corps }).catch(() => {}); parti = true; }
    if (parti) { ecrireJson(CLE_ENVOI_USAGE, t); if (!lotDonne) ecrireJson(CLE_LOT_USAGE, null); }
    return parti;
  } catch (_) { return false; }
}

// Démarre la mesure (une fois par page). `jeton()` : le jeton de la session ou '' ; `extVersion()` : la
// version de l'extension de CE navigateur ('' = pas d'extension) ; `langue()` : le code de la langue.
export function demarrerUsage({ jeton, extVersion = () => '', langue = () => 'fr', url = ROUTE_USAGE, maintenant = () => Date.now(), minuterie = true } = {}) {
  if (E || typeof window === 'undefined') return null;
  try { if (navigator.webdriver) return null; } catch (_) {}   // un robot (contrôle de prod) n'est pas un vendeur
  const largeur = Number(window.innerWidth) || 0;
  let tactile = false; try { tactile = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || navigator.maxTouchPoints > 0; } catch (_) {}
  const appareil = tactile && largeur > 0 && largeur < 600 ? 'telephone' : tactile && largeur < 1100 ? 'tablette' : 'ordinateur';
  E = {
    jeton: typeof jeton === 'function' ? jeton : () => '', url, maintenant,
    appareil: APPAREILS_USAGE.includes(appareil) ? appareil : 'ordinateur',
    langue: () => { const l = String((langue && langue()) || ''); return LANGUES_USAGE.includes(l) ? l : ''; },
    // Au téléphone il n'y a pas d'extension : la version n'a pas de sens, elle ne part pas.
    extVersion: () => { if (appareil !== 'ordinateur') return ''; const v = String((extVersion && extVersion()) || ''); return v ? versionExtValide(v) : 'aucune'; },
    cachee: () => { try { return document.visibilityState === 'hidden'; } catch (_) { return false; } },
    dernierToucher: maintenant(),
  };
  const toucher = () => { if (E) E.dernierToucher = E.maintenant(); };
  window.addEventListener('pointerdown', toucher, { capture: true, passive: true });
  window.addEventListener('keydown', toucher, { capture: true, passive: true });
  window.addEventListener('scroll', toucher, { capture: true, passive: true });
  document.addEventListener('click', (e) => {
    if (!usageAutorise()) return;
    const cle = cleBouton(e.target);
    if (!cle) return;
    const l = lot(E.maintenant()); compterUsage(l, 'b', cle); ranger(l);
  }, { capture: true, passive: true });
  const erreur = () => { if (!usageAutorise()) return; const l = lot(E.maintenant()); l.r = Math.min(100, (Number(l.r) || 0) + 1); ranger(l); };
  window.addEventListener('error', erreur);
  window.addEventListener('unhandledrejection', erreur);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { viderFile(); envoyer(true); } else toucher(); });
  window.addEventListener('pagehide', () => { viderFile(); envoyer(true); });
  window.__vrmUsageVider = viderFile;
  viderFile();
  minute();
  if (minuterie) E.minuteur = setInterval(() => { viderFile(); minute(); envoyer(false); }, 60000);
  return { minute, envoyer, viderFile };
}
// Pour les bancs et l'audit : l'état, sans rien envoyer ; et un arrêt (test).
export const etatUsage = () => (E ? { appareil: E.appareil, lot: lireJson(CLE_LOT_USAGE, null) } : null);
export function arreterUsage() { if (E && E.minuteur) clearInterval(E.minuteur); E = null; try { delete window.__vrmUsageVider; } catch (_) {} }
