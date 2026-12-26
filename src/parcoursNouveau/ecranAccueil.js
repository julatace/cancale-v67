// ═══════════════════════════════════════════════════════════════════════════
// VRM SUR L'ÉCRAN D'ACCUEIL — LA RÈGLE DE LA PAGE « ecran » DU PARCOURS (24 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 24 déc. : « un accueil bien […] comment installer sur l'écran d'accueil quand on est sur iPhone […] pareil pour
// ordi, des choses toutes simples qui sont primordiales ». UNE page du parcours unique (Bien démarrer, src/parcoursNouveau/
// Demarrage.jsx), jamais un second parcours : elle n'est pas comptée (« Étape N sur 4 » ne change pas), elle vient avant
// « Tout est prêt », une fois, et « Passer » la referme (§2.10 : aucun reproche récurrent).
//
// Le geste dépend de l'appareil RÉELLEMENT détecté (un repère pour choisir la consigne, jamais une capacité) :
//   · déjà installée (`display-mode: standalone`, `navigator.standalone`) ⇒ rien (null) ;
//   · iPhone / iPad (tout navigateur d'iOS : Safari, Chrome…) ⇒ Partager puis « Sur l'écran d'accueil » ('partager') ;
//     l'iPad d'iPadOS se présente comme un Mac : reconnu au toucher (`maxTouchPoints > 1`) ;
//   · Android ⇒ l'invite native (`beforeinstallprompt`, gardée par src/main.jsx) si le navigateur l'a offerte ('invite'),
//     sinon le menu ⋮ puis « Installer l'application » ('menu') ;
//   · ordinateur Chrome, Edge, Brave, Opera, Vivaldi ⇒ l'invite native ('invite'), sinon l'icône d'installation de la barre
//     d'adresse ('barre') ;
//   · Safari sur Mac ⇒ Fichier puis « Ajouter au Dock » ('dock') ;
//   · Firefox d'ordinateur, autre ⇒ rien (ils n'installent pas une app web).
// Pousser la page dans le parcours (`ecranDansLeParcours`) : sur un appareil tactile, ou quand l'invite native est prête.
// À l'ordinateur sans invite (barre, Dock), la page reste joignable par une rangée de « Tout est prêt », jamais poussée :
// sans l'invite, on ne sait pas si le navigateur proposera vraiment l'installation (« pas su » ne vaut pas « oui »).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { navigateurIci } from '../navigateurIci.js';
import { estInstallee } from '../guideIphone.js';

export const APPAREILS_ECRAN = Object.freeze(['iphone', 'ipad', 'android', 'ordinateur', 'mac']);
export const GESTES_ECRAN = Object.freeze(['invite', 'partager', 'menu', 'barre', 'dock']);
const CHROMIUM = ['chrome', 'edge', 'brave', 'opera', 'vivaldi', 'yandex'];

// { appareil, geste, nav } ou null (rien à montrer).
//   ua : l'agent utilisateur · installee : ouverte depuis l'icône · invitePrete : `beforeinstallprompt` gardée ·
//   toucherMax : `navigator.maxTouchPoints` (l'iPad qui se dit Mac).
export function modeEcranAccueil({ ua = '', installee = false, invitePrete = false, toucherMax = 0 } = {}) {
  if (installee) return null;
  const u = String(ua || '');
  const nav = navigateurIci(u);
  if (/\b(?:iPhone|iPod)\b/.test(u)) return { appareil: 'iphone', geste: 'partager', nav };
  if (/\biPad\b/.test(u) || (/\bMacintosh\b/.test(u) && Number(toucherMax) > 1)) return { appareil: 'ipad', geste: 'partager', nav };
  if (/\bAndroid\b/.test(u)) return { appareil: 'android', geste: invitePrete ? 'invite' : 'menu', nav };
  if (invitePrete) return { appareil: 'ordinateur', geste: 'invite', nav };
  if (CHROMIUM.includes(nav)) return { appareil: 'ordinateur', geste: 'barre', nav };
  if (nav === 'safari' && /\bMacintosh\b/.test(u)) return { appareil: 'mac', geste: 'dock', nav };
  return null;
}

// La page se POUSSE-t-elle d'elle-même dans le parcours ? (sinon : une rangée de « Tout est prêt » seulement)
export const ecranDansLeParcours = (mode) => !!mode && (mode.geste === 'invite' || mode.appareil === 'iphone' || mode.appareil === 'ipad' || mode.appareil === 'android');

// L'état de l'étape (même forme que les autres) : `mode` (ci-dessus) ; `vue` : la page a déjà été montrée (position du parcours).
//   rien à montrer ⇒ 'inutile' · déjà vue ⇒ 'fait' (jamais reproposée) · sinon 'afaire'.
export function etatEcranAccueil(mode, vue = false) {
  if (!mode) return { etat: 'inutile', mode: null, pousse: false };
  return { etat: vue ? 'fait' : 'afaire', mode, pousse: ecranDansLeParcours(mode) };
}

// Lu dans le vrai navigateur, et relu quand l'invite arrive ou que VRM vient d'être installée.
export function modeEcranIci() {
  let ua = '', toucherMax = 0;
  try { ua = navigator.userAgent || ''; toucherMax = Number(navigator.maxTouchPoints) || 0; } catch (_) {}
  const invitePrete = typeof window !== 'undefined' && !!window.__vrmInviteInstallation;
  return modeEcranAccueil({ ua, installee: estInstallee(), invitePrete, toucherMax });
}
export function useModeEcran() {
  const [mode, setMode] = React.useState(() => modeEcranIci());
  React.useEffect(() => {
    const relire = () => setMode(modeEcranIci());
    window.addEventListener('vrm:invite-installation', relire);
    window.addEventListener('appinstalled', relire);
    return () => { window.removeEventListener('vrm:invite-installation', relire); window.removeEventListener('appinstalled', relire); };
  }, []);
  return mode;
}

// L'invite native, DANS son toucher (jamais au montage). 'accepte' · 'refuse' · 'absente'.
export async function lancerInvite() {
  const inv = typeof window !== 'undefined' ? window.__vrmInviteInstallation : null;
  if (!inv || typeof inv.prompt !== 'function') return 'absente';
  window.__vrmInviteInstallation = null;
  try {
    await inv.prompt();
    const r = inv.userChoice ? await inv.userChoice : null;
    return r && r.outcome === 'accepted' ? 'accepte' : 'refuse';
  } catch (_) { return 'refuse'; }
}
