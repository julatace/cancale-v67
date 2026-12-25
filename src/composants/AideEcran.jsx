// ═══════════════════════════════════════════════════════════════════════════
// LE « ? » D'UN ÉCRAN (8 nov.) — src/aideEcrans.js porte le texte
// ═══════════════════════════════════════════════════════════════════════════
// Un « ? » discret qui SUIT la phrase de l'écran (icône seule : le texte de la
// phrase ne change pas). Il ouvre une feuille : les trois questions de CET écran
// (dépliables, une à la fois lisible), l'article du centre d'aide, et
// « Signaler un problème ».
// ⚠️ L'instantané de l'écran (la capture schématique de « Signaler ») est pris
//    AU TOUCHER du « ? », avant que la feuille ne le recouvre : le signalement
//    montre l'écran tel qu'il était, pas la feuille d'aide.
// Rien ne s'ouvre tout seul : pas de visite forcée, pas de bulle.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { SheetShell as SheetShellBase } from './SheetShell.jsx';
import { BoutonBase } from './Bouton.jsx';
import { AIDE_ECRANS } from '../aideEcrans.js';
import './aide-ecran.css';
import { lazySur } from '../chargementSur.js';
// (10 déc., main-vert — budget de démarrage) LA FEUILLE (fiches, gestes, animation, vidéo, « Revoir la visite », glossaire)
// est dans src/composants/AideEcranFeuille.jsx, À LA DEMANDE : ce module (le « ? » de chaque écran) est au démarrage.
// Préchargée à l'intention (survol, appui, focus du « ? », ou `vrm:aide`), elle s'ouvre aussitôt ; pendant le tout
// premier chargement : la pastille discrète des feuilles à la demande (App.jsx, `MorceauAttente`).
const chargerFeuille = () => import('./AideEcranFeuille.jsx');
const AideEcranFeuille = lazySur(() => chargerFeuille().then((m) => ({ default: m.AideEcranFeuille })));
const AideCentreFeuille = lazySur(() => chargerFeuille().then((m) => ({ default: m.AideCentreFeuille })));
const prechargerFeuille = () => { try { AideEcranFeuille.precharger && AideEcranFeuille.precharger(); AideCentreFeuille.precharger && AideCentreFeuille.precharger(); } catch (_) {} };
const OUVERTURE = <div role="status" aria-live="polite" aria-busy="true" data-morceau-attente="" style={{ position: 'fixed', left: '50%', bottom: 'calc(24px + env(safe-area-inset-bottom, 0px))', transform: 'translateX(-50%)', zIndex: 2147483000, padding: '8px 14px', borderRadius: 999, background: 'rgba(0,0,0,.72)', color: '#fff', fontSize: 13, pointerEvents: 'none' }}>Ouverture…</div>;
import { BoutonIcone } from '../natif/Bouton.jsx';
import { tr } from '../i18n/index.js';

// (24 déc., finitions-offres) Le nom de l'écran pour le libellé du « ? » passe par tr() : une clé par écran
// (`aide.ecran.<cle>`, dans les cinq langues) — avant, un libellé « Aide : Achats » en dur se lisait en espagnol
// et en italien (banc traduction-rendue). La clé est une valeur du registre (tr() lit une variable, pas un
// littéral : l'audit ne la déplie pas, mais D2 garde les cinq langues en phase).
export const CLE_NOM_ECRAN_AIDE = {
  journee: 'aide.ecran.journee', annonces: 'aide.ecran.annonces', ventes: 'aide.ecran.ventes', colis: 'aide.ecran.colis',
  messages: 'aide.ecran.messages', achats: 'aide.ecran.achats', emails: 'aide.ecran.emails', compta: 'aide.ecran.compta',
  dashboard: 'aide.ecran.dashboard', garage: 'aide.ecran.garage', settings: 'aide.ecran.settings', communaute: 'aide.ecran.communaute',
};
// Compat : l'ancien registre de noms (le français), tel quel, pour qui l'importait.
export const NOMS_ECRANS_AIDE = {
  journee: 'Ma journée', annonces: 'Annonces', ventes: 'Ventes', colis: 'Colis', messages: 'Messages', achats: 'Achats',
  emails: 'E-mails', compta: 'Comptabilité', dashboard: 'Statistiques', garage: 'Stock', settings: 'Réglages', communaute: 'Communauté',
};

function IconeAide() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true" focusable="false">
      <circle cx="11" cy="11" r="9.25" fill="none" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M8.4 8.6a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.1-2.6 3.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
      <circle cx="11" cy="15.7" r="1.05" fill="currentColor"/>
    </svg>
  );
}
// `Signaler` : la feuille « Signaler un problème » ; `contexte()` : l'instantané.
export function AideEcran({ cle, Feuille = SheetShellBase, Bouton = BoutonBase, Signaler = null, contexte, entetes, masque, vend = 'sneakers', mode = 'complet' }) {
  const [vue, setVue] = React.useState(null);           // null · 'aide' · 'signaler'
  const instantane = React.useRef(null);
  if (!AIDE_ECRANS[cle]) return null;
  const ouvrir = (e) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    try { instantane.current = contexte ? contexte() : null; } catch (_) { instantane.current = null; }
    setVue('aide');
  };
  return (
    <>
      <BoutonIcone libelle={CLE_NOM_ECRAN_AIDE[cle] ? tr('aide.bouton', { ecran: tr(CLE_NOM_ECRAN_AIDE[cle]) }) : tr('aide.bouton.defaut')} icone={<IconeAide/>} className="vrm-aide-bouton" onClick={ouvrir} attrs={{ 'aria-haspopup': 'dialog', 'data-aide-ouvrir': cle, onPointerEnter: prechargerFeuille, onPointerDown: prechargerFeuille, onFocus: prechargerFeuille }}/>
      {vue === 'aide' && <React.Suspense fallback={OUVERTURE}><AideEcranFeuille cle={cle} vend={vend} mode={mode} Feuille={Feuille} Bouton={Bouton} onClose={() => setVue(null)} onSignaler={() => setVue('signaler')}/></React.Suspense>}
      {vue === 'signaler' && Signaler && <Signaler Feuille={Feuille} Bouton={Bouton} entetes={entetes} masque={masque} contexte={() => ({ ...(instantane.current || {}), ecran: (instantane.current && instantane.current.ecran) || (cle === 'colis' ? 'cat_bord' : cle) })} onClose={() => setVue(null)}/>}
    </>
  );
}

// (11 nov., lot centre-aide) L'AIDE OUVERTE D'AILLEURS : la loupe (« Comment faire »)
// envoie `vrm:aide` { fiche, q } ; la coque monte cet hôte une fois. Rien ne
// s'ouvre sans un toucher : seul un geste de la personne émet l'événement.
export function CentreAide({ Feuille = SheetShellBase, Bouton = BoutonBase, Signaler = null, contexte, entetes, masque, vend = 'sneakers', mode = 'complet' }) {
  const [ouvert, setOuvert] = React.useState(null);   // { cle, fiche, q } · 'signaler'
  React.useEffect(() => {
    const f = (e) => { const d = (e && e.detail) || {}; const fiche = typeof d.fiche === 'string' && d.fiche ? d.fiche : null; const ecran = AIDE_ECRANS[d.ecran] ? d.ecran : null; if (!fiche && !ecran) return; prechargerFeuille(); setOuvert({ fiche, ecran, q: typeof d.q === 'string' ? d.q.slice(0, 80) : '' }); };
    window.addEventListener('vrm:aide', f); return () => window.removeEventListener('vrm:aide', f);
  }, []);
  if (!ouvert) return null;
  if (ouvert === 'signaler') return Signaler ? <Signaler Feuille={Feuille} Bouton={Bouton} entetes={entetes} masque={masque} contexte={() => (contexte ? contexte() : {})} onClose={() => setOuvert(null)}/> : null;
  return <React.Suspense fallback={OUVERTURE}><AideCentreFeuille key={(ouvert.fiche || '') + '|' + (ouvert.ecran || '')} demande={ouvert} vend={vend} mode={mode} Feuille={Feuille} Bouton={Bouton} onClose={() => setOuvert(null)} onSignaler={() => setOuvert('signaler')}/></React.Suspense>;
}

export default AideEcran;
