// ── LE RAPPEL DE RETOUR, MONTÉ SEULEMENT S'IL Y A UN SÉJOUR PARTI (9 déc. 2026, lot mode-vacances) ──
// Petit et sans règle : il lit `vrm_vacances_sejour` (l'outil `load` de l'app quand l'écran l'a, sinon le stockage de
// l'appareil — même valeur, `load` lit `localStorage`) et ne charge le morceau `RappelRetour` (la règle du jour, le texte)
// que pendant un séjour parti et pas rentré : aucun octet de plus pour Ma journée ni Messages sinon (budget de vitesse).
// Monté par Aujourd'hui (src/aujourdhui/Branche.jsx) et, sur le téléphone en design v4, par Messages (src/App.jsx), où vit
// « N choses à régler ». Rien n'est envoyé d'ici.
import React from 'react';
import { lazySur } from '../chargementSur.js';
import { AlerteGroupee } from '../aujourdhui/AlertesGroupees.jsx';

const RappelRetour = lazySur(() => import('./RappelRetour.jsx'));
const CLE = 'vrm_vacances_sejour';
const lireCleLocale = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (_) { return d; } };

export default function RappelSiParti({ load = null, onOuvrir = null, Icon = null }) {
  const charger = typeof load === 'function' ? load : lireCleLocale;
  const lire = () => { try { const s = charger(CLE, null); return !!(s && s.parti && !s.rentre); } catch (_) { return false; } };
  const [oui, setOui] = React.useState(lire);
  React.useEffect(() => { const f = (e) => { if (!e || !e.detail || e.detail.k === CLE) setOui(lire()); }; window.addEventListener('vrm:save', f); return () => window.removeEventListener('vrm:save', f); }, [charger]);
  if (!oui) return null;
  return <AlerteGroupee cle="vacances"><React.Suspense fallback={null}><RappelRetour load={charger} onOuvrir={onOuvrir} Icon={Icon}/></React.Suspense></AlerteGroupee>;
}
