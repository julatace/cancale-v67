// ── src/plateformes/AnimationSites.jsx — EXPLIQUER EN MONTRANT, UNE FOIS (22 déc. 2026) ──────────────────────────────────────
// Julien (22 déc.) : « il faut vraiment que ça soit bien expliqué, bien montré, très visuel ». À la PREMIÈRE ouverture d'un écran
// qui a le sélecteur de plateforme, une scène de moins de 3 s : un article publié sur deux sites → il se vend sur l'un → il est
// retiré de l'autre. Une seule fois pour le compte VRM (`vrm_sites_explique`, synchronisée par la ligne `main` : SYNC_KEYS), jamais
// sur un appareil qui demande moins de mouvement (`prefers-reduced-motion` : la scène n'est pas jouée, rien n'est noté). Elle ne
// couvre rien : posée dans la page, elle se replie seule à la fin. « Pourquoi ? » du sélecteur garde l'explication.
import React from 'react';
import { tr } from '../i18n/index.js';
import { LogoSite } from '../natif/LogoSite.jsx';
import { load, save, onCloudReady } from '../App.jsx';

export const CLE_EXPLIQUE = 'vrm_sites_explique';
const reduit = () => { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return true; } };

// `sites` : les deux sites à montrer (les siens, sinon Vinted et eBay).
export function AnimationSites({ sites = ['vinted', 'ebay'] }) {
  const [montre, setMontre] = React.useState(false);
  const [fini, setFini] = React.useState(false);
  React.useEffect(() => {
    if (reduit()) return undefined;
    let vivant = true, t1 = 0, t2 = 0;
    // Attendre le nuage : un « déjà vu » sur un autre appareil arrive avec la ligne `main` (jamais rejouée à tort).
    const decider = () => {
      if (!vivant) return;
      const v = load(CLE_EXPLIQUE, null);
      if (v && v.vu) return;
      setMontre(true);
      try { save(CLE_EXPLIQUE, { vu: new Date().toISOString() }); } catch (_) { /* rien : elle reviendra une fois de plus */ }
      t1 = setTimeout(() => { if (vivant) setFini(true); }, 3600);
      t2 = setTimeout(() => { if (vivant) setMontre(false); }, 4200);
    };
    const off = typeof onCloudReady === 'function' ? onCloudReady(decider) : (decider(), null);
    return () => { vivant = false; clearTimeout(t1); clearTimeout(t2); if (typeof off === 'function') off(); };
  }, []);
  if (!montre) return null;
  const [a, b] = sites.length >= 2 ? sites : ['vinted', 'ebay'];
  return (
    <div className={'vps-anim' + (fini ? ' is-fini' : '')} role="img" aria-label={tr('pv.anim.libelle')} data-vps-anim="">
      <div className="vps-anim-scene" aria-hidden="true">
        <div className="vps-anim-site vps-anim-a"><LogoSite site={a} taille={16} serree/><span className="vps-anim-article"/><span className="vps-anim-badge is-vendu">{tr('pv.etat.vendue')}</span></div>
        <div className="vps-anim-site vps-anim-b"><LogoSite site={b} taille={16} serree/><span className="vps-anim-article"/><span className="vps-anim-badge is-retire">{tr('pv.etat.retiree')}</span></div>
      </div>
      <p className="vps-anim-texte">{tr('pv.anim.texte')}</p>
    </div>
  );
}

export default AnimationSites;
