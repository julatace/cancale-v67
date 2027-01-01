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
// (17 déc., urgence-ecran — l'iPhone de Julien à 20 h 41 : la même carte TROIS fois, empilée, sans rien d'autre) Plusieurs
// morceaux ratés ensemble (une mise en ligne, le réseau qui coupe) posaient chacun SA carte : écran, bandeaux de Ma journée,
// feuille toujours montée (portail plein écran). UNE carte par page : la première montée la porte (le dernier filet plein
// écran passe devant tout), les autres ne rendent RIEN — ni carte, ni place, ni voile (`carteUnique`, lu par GardeEcran).
// Le bouton « Recharger » relit toute la page : une carte suffit pour tous les morceaux ratés.
const porteurs = [];   // { id, plein } dans l'ordre de montage
const abonnes = new Set();
const prevenir = () => { for (const f of [...abonnes]) { try { f(); } catch (_) {} } };
const porteur = () => porteurs.find((x) => x.plein) || porteurs[0] || null;
export function useCarteUnique(plein = false) {
  const id = React.useRef(null);
  if (id.current == null) id.current = Math.random().toString(36).slice(2);
  const [, maj] = React.useReducer((n) => n + 1, 0);
  React.useLayoutEffect(() => {
    porteurs.push({ id: id.current, plein: !!plein });
    abonnes.add(maj); prevenir();
    return () => { const i = porteurs.findIndex((x) => x.id === id.current); if (i >= 0) porteurs.splice(i, 1); abonnes.delete(maj); prevenir(); };
  }, [plein]);
  const p = porteur();
  // Avant le premier effet (premier rendu), on ne montre rien si une autre carte est déjà là : jamais deux, même une image.
  return p ? p.id === id.current : porteurs.length === 0;
}
// Pour les bancs et les audits : combien de garde-fous voudraient montrer la carte (une seule est dessinée).
export const nombreDemandes = () => porteurs.length;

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
  // (1er janv. 2027, Julien : « ça fait un énorme truc en plein milieu, j'aime pas trop. J'aimais bien celui d'avant, le petit pop-up
  // Dynamic Island ») Une NOUVELLE VERSION en ligne (`nouvelle`) dans un écran ou une feuille : la petite pilule, en haut (sous la flèche de retour), au format
  // de l'île — plus la carte du milieu. La carte reste pour ce qui n'est PAS une nouvelle version (hors ligne, écran raté) et pour
  // le dernier filet (l'app entière est tombée : il n'y a rien d'autre à l'écran). Styles en ligne : les feuilles peuvent manquer.
  const ile = !pleinEcran && m.etat === 'nouvelle';
  React.useEffect(() => {
    // La pilule du bas (`PiluleMiseAJour`) dit la même chose : une seule à la fois.
    if (ile && typeof window !== 'undefined' && window.__vrmMajDispo) { window.__vrmMajDispo = null; try { window.dispatchEvent(new Event('vrm:maj-dispo')); } catch (_) {} }
  }, [ile]);
  if (ile) return (
    <div role="alert" data-mettre-a-jour-vrm={m.etat} data-maj-ile="" style={{ position: 'fixed', zIndex: 2147482000, top: 'calc(env(safe-area-inset-top, 0px) + 64px)', left: '50%', transform: 'translateX(-50%)',
      display: 'flex', alignItems: 'center', gap: 12, boxSizing: 'border-box', width: 'max-content', maxWidth: 'calc(100vw - 24px)', minHeight: 52, padding: '4px 4px 4px 18px', borderRadius: 999,
      background: '#1C1C1F', color: '#F5F5F7', boxShadow: '0 10px 34px rgba(0,0,0,.35)', pointerEvents: 'auto', fontFamily: '-apple-system, BlinkMacSystemFont, system-ui, sans-serif', fontSize: 14, lineHeight: '18px' }}>
      <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{tr('maj.ile')}</span>
      <button type="button" onClick={go} disabled={enCours} data-mettre-a-jour-geste=""
        style={{ flex: 'none', minHeight: 44, padding: '0 16px', border: 0, borderRadius: 999, background: '#F5F5F7', color: '#0B0B0D', fontSize: 14, fontWeight: 600, fontFamily: 'inherit', cursor: 'pointer', opacity: enCours ? .6 : 1 }}>{tr('maj.bouton')}</button>
    </div>
  );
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
