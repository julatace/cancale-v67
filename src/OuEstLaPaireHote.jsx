// ── src/OuEstLaPaireHote.jsx — l'hôte de « Où est-elle ? » (1er déc., lot ou-est-la-paire) ──────────────────────────────
// Monté une fois dans l'app (AppCoeur) : il écoute `vrm:ou-est` { num, titre, photo } (`demanderOuEst`, src/ouEstLaPaire.js)
// et ouvre la feuille, chargée à la demande (src/OuEstLaPaire.jsx) — rien de plus au démarrage qu'un écouteur.
import React from 'react';
import { EVT_OU_EST } from './ouEstDemande.js';   // (2 déc., main-vert) la demande seule : la règle vient avec la feuille
import { lazySur } from './chargementSur.js';   // un morceau raté est relancé une fois (jamais React.lazy nu)

const Feuille = lazySur(() => import('./OuEstLaPaire.jsx'));

export default function OuEstLaPaireHote({ lire, cle, Photo = null, Icon = null, onStock = null }) {
  const [d, setD] = React.useState(null);
  React.useEffect(() => {
    const f = (e) => { const x = e && e.detail; if (!x || typeof x.num !== 'string' || !x.num.trim()) return; setD({ num: x.num.trim(), titre: x.titre || '', photo: x.photo || '' }); };
    window.addEventListener(EVT_OU_EST, f); return () => window.removeEventListener(EVT_OU_EST, f);
  }, []);
  if (!d) return null;
  return <React.Suspense fallback={null}><Feuille d={d} lire={lire} cle={cle} Photo={Photo} Icon={Icon} onStock={onStock} onFermer={() => setD(null)}/></React.Suspense>;
}
