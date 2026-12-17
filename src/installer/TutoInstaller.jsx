// ═══════════════════════════════════════════════════════════════════════════
// LE TUTO « VRM SUR L'ÉCRAN D'ACCUEIL » — LA FEUILLE (17 déc., accompagnement-app)
// ═══════════════════════════════════════════════════════════════════════════
// Chargé à la demande (React.lazy depuis « Premiers pas » et Paramètres → Aide) : rien au démarrage, rien d'ouvert seul.
// La règle (quel appareil, quelles étapes) : ./tuto.js. Ici, ce qui se dessine :
//   · iPhone/iPad dans Safari : trois gestes, chacun UNE ligne et un petit dessin de Safari (dessiné : aucune capture, aucun
//     logo d'Apple) ; l'encre seulement sur LE bouton du geste ; une flèche douce vers le bas (« En bas de Safari ») ;
//   · iPhone dans un autre navigateur (Chrome, Instagram, Gmail…) : « Ouvre vrm.center dans Safari » + « Copier le lien » ;
//   · Android : le bouton « Installer » du navigateur s'il l'a offert, sinon « ⋮ puis Installer l'application » ;
//   · déjà installée : « VRM est sur ton écran d'accueil », coché.
// Mouvement : la flèche et le halo du geste bougent doucement ; `prefers-reduced-motion` ⇒ tout est posé (tuto-installer.css).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Feuille, Bouton, Pourquoi } from '../natif/index.js';
import { lireInstallerIci, etapesTuto, LIEN_VRM } from './tuto.js';
import './tuto-installer.css';

// ── Les dessins (SVG, neutres ; `ti-geste` = l'encre du bouton à toucher) ────────────────
const Ecran = ({ children }) => (
  <svg className="ti-dessin" viewBox="0 0 96 72" aria-hidden="true" focusable="false">
    <rect className="ti-fond" x="8" y="2" width="80" height="70" rx="12"/>
    {children}
    <rect className="ti-contour" x="8" y="2" width="80" height="70" rx="12"/>
  </svg>
);
const IconePartager = ({ x, y }) => (
  <g className="ti-geste-trait" transform={`translate(${x} ${y})`}><path d="M-4 -1v6h8v-6"/><path d="M0 -6v8M-2.6 -3.4 0 -6l2.6 2.6"/></g>
);
const DessinPartager = ({ menu }) => (
  <Ecran>
    <rect className="ti-ligne" x="18" y="12" width="52" height="5" rx="2.5"/>
    <rect className="ti-ligne ti-pale" x="18" y="22" width="38" height="5" rx="2.5"/>
    {menu === 'points' ? (
      // iOS 26 : la barre d'adresse en bas, « ⋯ » à droite.
      <>
        <rect className="ti-barre" x="14" y="50" width="68" height="14" rx="7"/>
        <rect className="ti-ligne ti-pale" x="26" y="55" width="30" height="4" rx="2"/>
        <circle className="ti-halo" cx="73" cy="57" r="8"/>
        <g className="ti-geste-plein"><circle cx="69.5" cy="57" r="1.3"/><circle cx="73" cy="57" r="1.3"/><circle cx="76.5" cy="57" r="1.3"/></g>
      </>
    ) : (
      // iOS 18 et avant : la barre d'outils en bas, Partager au milieu.
      <>
        <path className="ti-barre" d="M8 50h80v10a12 12 0 0 1-12 12H20A12 12 0 0 1 8 60z"/>
        <path className="ti-trait" d="M20 61l-3-3 3-3M30 55l3 3-3 3M62 56h6M78 55v6"/>
        <circle className="ti-halo" cx="48" cy="59" r="8"/>
        <IconePartager x={48} y={60}/>
      </>
    )}
  </Ecran>
);
const DessinAccueil = () => (
  <Ecran>
    <rect className="ti-feuille" x="12" y="14" width="72" height="58" rx="9"/>
    <rect className="ti-ligne ti-pale" x="20" y="21" width="56" height="7" rx="3.5"/>
    <rect className="ti-choix" x="16" y="33" width="64" height="14" rx="5"/>
    <rect className="ti-geste-trait" x="21" y="36" width="8" height="8" rx="2"/>
    <path className="ti-geste-trait" d="M25 38.2v3.6M23.2 40h3.6"/>
    <rect className="ti-ligne" x="34" y="38" width="36" height="4" rx="2"/>
    <rect className="ti-ligne ti-pale" x="20" y="54" width="56" height="7" rx="3.5"/>
  </Ecran>
);
// (17 déc., revue du coordinateur : le « V » dessiné se lisait comme le logo de Vinted) L'ICÔNE DE VRM elle-même, celle
// que l'écran d'accueil montrera (public/vrm-apple-touch-icon-v5-152.png, déclarée dans index.html), aux coins arrondis.
const DessinAjouter = () => {
  const id = 'ti-icone-' + React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  return (
    <Ecran>
      <rect className="ti-ligne ti-pale" x="16" y="10" width="14" height="5" rx="2.5"/>
      <rect className="ti-halo-rect" x="60" y="7" width="22" height="11" rx="5.5"/>
      <rect className="ti-geste-plein" x="64" y="10" width="14" height="5" rx="2.5"/>
      <clipPath id={id}><rect x="36" y="26" width="24" height="24" rx="6"/></clipPath>
      <image href="/vrm-apple-touch-icon-v5-152.png" x="36" y="26" width="24" height="24" clipPath={`url(#${id})`} preserveAspectRatio="xMidYMid slice" data-ti-icone-vrm=""/>
      <rect className="ti-ligne ti-pale" x="30" y="54" width="36" height="5" rx="2.5"/>
    </Ecran>
  );
};
const DessinSafari = () => (
  <Ecran>
    <rect className="ti-barre" x="14" y="12" width="68" height="14" rx="7"/>
    <rect className="ti-geste-plein" x="24" y="17" width="30" height="4" rx="2"/>
    <circle className="ti-trait-cercle" cx="48" cy="48" r="13"/>
    <path className="ti-geste-trait" d="M53 43l-3.6 7.6L42 54l3.6-7.6z"/>
  </Ecran>
);
const DessinAndroid = () => (
  <Ecran>
    <rect className="ti-barre" x="14" y="8" width="56" height="12" rx="6"/>
    <rect className="ti-ligne ti-pale" x="22" y="12" width="28" height="4" rx="2"/>
    <circle className="ti-halo" cx="77" cy="14" r="7"/>
    <g className="ti-geste-plein"><circle cx="77" cy="10.5" r="1.3"/><circle cx="77" cy="14" r="1.3"/><circle cx="77" cy="17.5" r="1.3"/></g>
    <rect className="ti-feuille" x="40" y="24" width="42" height="40" rx="7"/>
    <rect className="ti-ligne ti-pale" x="46" y="31" width="30" height="4" rx="2"/>
    <rect className="ti-choix" x="44" y="40" width="34" height="9" rx="3"/>
    <rect className="ti-ligne" x="48" y="43" width="24" height="3" rx="1.5"/>
    <rect className="ti-ligne ti-pale" x="46" y="54" width="30" height="4" rx="2"/>
  </Ecran>
);
const DESSINS = { partager: DessinPartager, accueil: DessinAccueil, ajouter: DessinAjouter, safari: DessinSafari, android: DessinAndroid };

const Fleche = () => (
  <div className="ti-bas" data-ti-fleche="">
    <span className="ti-bas-texte">{tr('pp.inst.bas')}</span>
    <svg className="ti-fleche" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="M10 3v13M4.5 10.5 10 16l5.5-5.5"/></svg>
  </div>
);

export default function TutoInstaller({ ouverte = true, onFermer }) {
  useLangue();
  const [ici, setIci] = React.useState(lireInstallerIci);
  const [copie, setCopie] = React.useState(false);
  // Relu quand le navigateur offre l'installation, quand elle est faite, ou quand on revient sur la page.
  React.useEffect(() => {
    const relire = () => setIci(lireInstallerIci());
    const evs = ['vrm:invite-installation', 'appinstalled', 'focus'];
    evs.forEach((n) => window.addEventListener(n, relire));
    let mq = null; try { mq = window.matchMedia('(display-mode: standalone)'); mq.addEventListener('change', relire); } catch (_) { mq = null; }
    return () => { evs.forEach((n) => window.removeEventListener(n, relire)); try { if (mq) mq.removeEventListener('change', relire); } catch (_) {} };
  }, []);
  const cas = ici.cas;
  const etapes = etapesTuto(cas, typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const copier = async () => {
    let ok = false;
    try { await navigator.clipboard.writeText(LIEN_VRM); ok = true; } catch (_) { ok = false; }
    setCopie(ok ? 'ok' : 'non');
  };
  const installer = async () => {
    const inv = window.__vrmInviteInstallation;
    if (!inv) return;
    try { await inv.prompt(); } catch (_) {}
    window.__vrmInviteInstallation = null;
    setIci(lireInstallerIci());
  };
  const pied = cas === 'iphone-autre'
    ? <Bouton variante="plein" onClick={copier} attrs={{ 'data-ti-copier': copie || '' }}>{tr(copie === 'ok' ? 'pp.inst.copie' : 'pp.inst.copier')}</Bouton>
    : cas === 'android-invite'
      ? <Bouton variante="plein" onClick={installer} attrs={{ 'data-ti-installer': '' }}>{tr('pp.inst.installer')}</Bouton>
      : null;
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('pp.inst.titre')} pied={pied} attrs={{ 'data-tuto-installer': cas || 'ordinateur' }}>
      {cas === 'installee' ? (
        <p className="ti-fait" role="status" data-ti-fait="">
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false"><path d="M4.5 10.5l3.5 3.5 7.5-8"/></svg>
          {tr('pp.inst.fait')}
        </p>
      ) : !cas ? (
        <p className="ti-ordinateur" data-ti-ordinateur="">{tr('pp.inst.ordinateur')}</p>
      ) : (
        <ol className="ti-etapes" data-ti-etapes={etapes.length}>
          {etapes.map((x, i) => {
            const D = DESSINS[x.dessin];
            return (
              <li key={x.cle} className="ti-etape" data-ti-etape={x.cle}>
                {D ? <D menu={x.menu}/> : null}
                <span className="ti-n" aria-hidden="true">{i + 1}</span>
                <span className="ti-texte">{tr('pp.inst.e.' + x.cle)}</span>
              </li>
            );
          })}
        </ol>
      )}
      {cas === 'iphone-safari' ? <Fleche/> : null}
      {cas && cas !== 'installee' ? <Pourquoi>{tr(cas === 'iphone-autre' ? 'pp.inst.safariPourquoi' : 'pp.inst.pourquoi')}</Pourquoi> : null}
    </Feuille>
  );
}
