// ═══════════════════════════════════════════════════════════════════════════
// « METTRE À JOUR VRM » (15 nov., chantier « ouverture »)
// Ce que montrent les garde-fous (GardeEcran, le dernier filet de main.jsx) quand
// un MORCEAU de l'app n'a pas pu se charger (src/chargementSur.js, `estErreurMorceau`) :
// ce n'est pas « un écran qui a un souci », c'est une page restée sur une ancienne
// version (ou sans réseau). Une phrase, UN bouton : il oublie la coquille gardée par
// le service worker et relit la page (la nouvelle version), sans garde de répétition
// (c'est son geste). Jamais le message technique.
// Styles en ligne, couleurs neutres : il peut s'afficher AVANT que les feuilles de
// l'app soient là (le dernier filet).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { rechargerVersNouvelle, etatVersions, messageMaj, ETATS_VERSION } from '../chargementSur.js';

// (30 nov., robustesse-ouverture) LE MESSAGE DIT CE QUE LE SERVEUR SERT (`err.vrmVersion`, posé par `chargerSur`, sinon
// relu ici) : « une nouvelle version est en ligne » SEULEMENT si le serveur en sert une autre ('nouvelle'). La même
// version, ou pas su : « cet écran ne s'est pas chargé », bouton « Recharger » (Chrome garde le module raté pour la
// page : seul un rechargement le relit). Hors ligne : la phrase du hors-ligne. Jamais une affirmation fausse.
export default function MettreAJourVRM({ pleinEcran = false, err = null }) {
  const [enCours, setEnCours] = React.useState(false);
  const porte = err && ETATS_VERSION.includes(err.vrmVersion) ? err.vrmVersion : null;
  const [etat, setEtat] = React.useState(porte);
  React.useEffect(() => {
    if (porte) return undefined;
    let vivant = true;
    etatVersions().then((e) => { if (vivant && e) setEtat(e); }, () => {});
    return () => { vivant = false; };
  }, [porte]);
  // (17 déc., etats-erreur — audit F13) Le réseau SUIVI : « Pas de connexion » tant qu'il est coupé ; revenu, la version est
  // relue et la carte dit ce qui est vrai (« cet écran ne s'est pas chargé · Recharger », ou une nouvelle version) — avant, la
  // phrase du hors-ligne restait affichée après le retour du réseau (banc etats-vides H, « retour en ligne »).
  const [horsLigne, setHorsLigne] = React.useState(() => typeof navigator !== 'undefined' && navigator.onLine === false);
  React.useEffect(() => {
    const maj = () => {
      const h = typeof navigator !== 'undefined' && navigator.onLine === false;
      setHorsLigne(h);
      if (!h) etatVersions().then((e) => setEtat(e && e !== 'horsligne' ? e : null), () => setEtat(null));
    };
    window.addEventListener('online', maj); window.addEventListener('offline', maj);
    return () => { window.removeEventListener('online', maj); window.removeEventListener('offline', maj); };
  }, []);
  const m = messageMaj(!horsLigne && etat === 'horsligne' ? null : etat, horsLigne);
  const go = () => { setEnCours(true); rechargerVersNouvelle({ raison: 'bouton', force: true }).then((ok) => { if (!ok) setEnCours(false); }); };
  const carte = (
    // (17 déc., etats-erreur) Les JETONS du thème (carte, encre), avec les valeurs d'avant en repli : la carte peut s'afficher AVANT
    // les feuilles de l'app (le dernier filet). En sombre, elle était gris clair, hors thème. Le geste : le plein rond (`.sb-btn-plein`).
    // Hors ligne : une phrase (§7), le détail sous « Pourquoi ? ».
    <div role="alert" data-mettre-a-jour-vrm={m.etat} style={{ maxWidth: 420, width: '100%', margin: '0 auto', boxSizing: 'border-box', padding: '22px 20px',
      borderRadius: 22, background: 'var(--n-carte, rgba(255,255,255,.86))', color: 'var(--n-encre, #1C1C20)', boxShadow: '0 18px 40px -22px rgba(27,27,31,.55)',
      fontFamily: '-apple-system, BlinkMacSystemFont, system-ui, sans-serif', textAlign: 'left' }}>
      <p style={{ margin: 0, fontSize: 18, fontWeight: 650, letterSpacing: '-.01em' }}>{tr(m.titre)}</p>
      <p style={{ margin: '8px 0 16px', fontSize: 14, lineHeight: 1.45, color: 'var(--n-encre-2, #3B4B5E)' }}>{tr(m.texte)}</p>
      <button type="button" className="sb-btn-plein" onClick={go} disabled={enCours} data-mettre-a-jour-geste=""
        style={{ minHeight: 48, width: '100%', border: 0, borderRadius: 999, background: 'var(--n-encre, #1C1C20)', color: 'var(--n-carte, #fff)', fontSize: 16, fontWeight: 600,
          fontFamily: 'inherit', cursor: 'pointer', opacity: enCours ? .6 : 1 }}>{tr(m.bouton)}</button>
      {m.pourquoi ? <details data-maj-pourquoi="" style={{ marginTop: 12, fontSize: 13, lineHeight: 1.45, color: 'var(--n-encre-2, #3B4B5E)' }}>
        <summary style={{ cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', fontWeight: 600 }}>{tr('maj.pourquoi')}</summary>
        <p style={{ margin: '4px 0 0' }}>{tr(m.pourquoi)}</p>
      </details> : null}
    </div>
  );
  if (!pleinEcran) return <div style={{ padding: '24px 16px' }}>{carte}</div>;
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 22, boxSizing: 'border-box',
      background: 'radial-gradient(120% 60% at 15% 0%,#BEC5D0 0%,rgba(190,197,208,0) 55%),linear-gradient(170deg,#16181D 0%,#16181D 45%,#303036 100%)' }}>
      {carte}
    </div>
  );
}
