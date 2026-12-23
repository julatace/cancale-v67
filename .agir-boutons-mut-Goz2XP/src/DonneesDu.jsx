// ══════════════════════════════════════════════════════════════════════════════
// « DONNÉES DU 23 NOV. » (1er déc., lot garde-fraicheur)
// ══════════════════════════════════════════════════════════════════════════════
// Un flux cassé (le 404 de Vinted du 23 nov. : 9 jours de ventes et d'achats non lus
// sans que rien ne le dise) : l'écran qui le montre porte, à côté de ses chiffres, une
// date NEUTRE — ce que tu vois date de ce jour-là. Jamais un faux 0, jamais une couleur.
// La règle est celle du serveur (api/_lib/garde-fraicheur.js), lue dans `vrm_fraicheur`
// (une projection, une lecture partagée par tous les écrans, relue toutes les 5 min).
// ══════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { SUPABASE_URL, sbAuth } from './App.jsx';
import { incidentsDeLaLigne, dateDonneesDu, LIGNE_FRAICHEUR } from './fraicheurIncidents.js';
import { tr, date as dateLangue } from './i18n/index.js';
import { jourParis } from './dateParis.js';   // le jour de PARIS (jamais la date UTC : audit-dates-paris)
import { useLangue } from './i18n/react.js';

const RELIRE_MS = 5 * 60e3;
// Neutre : le gris des phrases secondaires (aucune couleur d'accent), en ligne pour ne charger aucune feuille de style.
const STYLE = { margin: '2px 16px 10px', fontSize: 'var(--d-t-13)', lineHeight: 'var(--d-il-ligne)', color: 'var(--d-gris)', fontVariantNumeric: 'tabular-nums' };
let memoire = { at: 0, val: undefined, vol: null };
const abonnes = new Set();
async function lireLigne() {
  try {
    const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${LIGNE_FRAICHEUR}&select=incidents:data->incidents`, { headers: sbAuth(), cache: 'no-store' });
    if (!r.ok) return null;
    const rows = await r.json();
    if (!Array.isArray(rows)) return null;
    return incidentsDeLaLigne(rows[0] ? { incidents: rows[0].incidents } : null);
  } catch (_) { return null; }
}
function relire(force = false) {
  if (memoire.vol || (!force && memoire.val !== undefined && Date.now() - memoire.at < RELIRE_MS)) return;
  memoire.vol = lireLigne().then((val) => { memoire = { at: Date.now(), val, vol: null }; abonnes.forEach((f) => f(val)); });
}
// Pour un écran qui charge ce module À LA DEMANDE (« Tout va bien ? » : le démarrage ne grossit pas) :
// `fn(liste)` à chaque lecture ; rend de quoi se désabonner.
export function abonnerIncidents(fn) {
  abonnes.add(fn);
  if (memoire.val !== undefined) fn(memoire.val);
  relire();
  return () => { abonnes.delete(fn); };
}
export { groupesIncidents } from './fraicheurIncidents.js';
// Trois états : undefined (on lit) · null (pas su) · la liste des incidents en cours.
export function useIncidentsFraicheur() {
  const [val, setVal] = React.useState(memoire.val);
  React.useEffect(() => { abonnes.add(setVal); relire(); return () => { abonnes.delete(setVal); }; }, []);
  return val;
}

export function DonneesDu({ flux }) {
  useLangue();
  const l = useIncidentsFraicheur();
  const t = dateDonneesDu(l, flux);
  if (t == null) return null;
  const jour = dateLangue(t, { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' });
  return <p className="vrm-donnees-du" style={STYLE} data-donnees-du={jourParis(t)} title={tr('fraich.donneesDu.pourquoi')}>{tr('fraich.donneesDu', { date: jour })}</p>;
}
export default DonneesDu;
