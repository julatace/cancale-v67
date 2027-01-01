// « CE TÉLÉPHONE REÇOIT-IL QUELQUE CHOSE ? » (31 déc. 2026, revue critique, constat 5) — un seul état, écrit par Paramètres → Notifications
// (`PushSetting`, qui lit l'abonnement du navigateur) et lu par tout ce qui compte des types : « 20 sur 20 activées » s'affichait au-dessus
// d'un téléphone qui ne recevait rien. checking · unsupported · off · on · busy. Pas su ⇒ on ne dit rien de plus.
import React from 'react';
const EVT = 'vrm:push-ici';
let etat = 'checking';
export const pushIci = () => etat;
export function poserPushIci(e) { if (e === etat) return; etat = e; try { window.dispatchEvent(new Event(EVT)); } catch (_) { /* hors navigateur */ } }
export const recoitRien = (e) => e === 'off' || e === 'unsupported';
export function usePushIci() {
  const [e, setE] = React.useState(etat);
  React.useEffect(() => { const f = () => setE(etat); f(); window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); }, []);
  return e;
}
// L'abonnement de CE navigateur, lu sans rien demander (l'écran « Tes notifications » s'ouvre aussi sans passer par Paramètres). Un service
// worker qui ne répond pas ne doit jamais laisser un bouton gris pour toujours : 4 s, puis « off ».
export const avecDelai = (p, ms = 4000) => Promise.race([p, new Promise((_, non) => setTimeout(() => non(new Error('delai')), ms))]);
export async function lirePushIci() {
  try {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') return poserPushIci('unsupported');
    const reg = await avecDelai(navigator.serviceWorker.ready); const sub = await reg.pushManager.getSubscription();
    return poserPushIci(sub && Notification.permission === 'granted' ? 'on' : 'off');
  } catch (_) { return poserPushIci('off'); }
}
