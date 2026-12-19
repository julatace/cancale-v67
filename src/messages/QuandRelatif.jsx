// ── src/messages/QuandRelatif.jsx — « il y a 6 min » d'une conversation (18 déc., rangée façon Kops) ──
// UNE horloge partagée par toutes les rangées (un tic par minute, seulement tant qu'une rangée est montée) : l'heure dite ne
// reste jamais figée sur « il y a 1 min » (un chiffre faux), et la liste entière ne se redessine pas pour ça — seules les heures.
// `<time dateTime>` porte l'instant exact ; le survol (title) dit la date complète. La règle est `ilYaListe` (ordreConversations.js).
import React from 'react';
import { ilYaListe } from '../ordreConversations.js';
import { msDe } from '../ordreRecent.js';
import { localeCourante } from '../i18n/index.js';

let maintenant = Date.now();
const abonnes = new Set();
let minuteur = null;
function abonner(fn) {
  abonnes.add(fn);
  if (!minuteur) minuteur = setInterval(() => { maintenant = Date.now(); abonnes.forEach((f) => f()); }, 60000);
  return () => { abonnes.delete(fn); if (!abonnes.size && minuteur) { clearInterval(minuteur); minuteur = null; } };
}
const lire = () => maintenant;

export function QuandRelatif({ at }) {
  React.useSyncExternalStore(abonner, lire, lire);   // le tic de la minute : redessine l'heure, rien d'autre
  const x = msDe(at);
  if (x == null) return null;
  const now = Date.now();
  let complet = '';
  try { complet = new Date(x).toLocaleString(localeCourante(), { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }); } catch (_) { complet = ''; }
  return <time className="vrm-kr-heure" dateTime={new Date(x).toISOString()} title={complet || undefined} data-fil-quand={String(x)}>{ilYaListe(x, now)}</time>;
}
export default QuandRelatif;
