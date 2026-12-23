// ════════════════════════════════════════════════════════════════════════════
//  LA CARTE « UNE SEULE FACE » (22 déc.) — montée UNE fois par la coque (App.jsx, à côté de la visionneuse PDF).
//  S'ouvre au premier « Imprimer » de l'appareil (`avantImpression`, src/impression/aideRecto.js), jamais ensuite ;
//  « Revoir l'aide » des Réglages la rouvre sans imprimer. Une case dessinée (fictive) montre le geste : « Recto
//  verso » se décoche. Aucune question oui/non : un seul bouton continue (« Imprimer », ou « Compris »).
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { createPortal, flushSync } from 'react-dom';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { ecouterAideRecto, fermerAideRecto, suiteAideRecto } from './aideRecto.js';
import { Z_AIDE_RECTO } from './couches.js';
import './aideRecto.css';   // (23 déc., budget de vitesse) ses styles viennent avec elle

const surIPhone = () => { try { return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); } catch (_) { return false; } };

export default function AideRecto() {
  useLangue();
  const [v, setV] = React.useState(null);
  React.useEffect(() => ecouterAideRecto(setV), []);
  const bouton = React.useRef(null);
  const avant = React.useRef(null);
  React.useEffect(() => {
    if (!v) return undefined;
    try { avant.current = document.activeElement; bouton.current && bouton.current.focus({ preventScroll: true }); } catch (_) {}
    const k = (e) => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopImmediatePropagation(); continuerRef.current(); };
    window.addEventListener('keydown', k, true);
    return () => { window.removeEventListener('keydown', k, true); try { const o = avant.current; if (o && o.isConnected && o.focus) o.focus({ preventScroll: true }); } catch (_) {} };
  }, [v]);
  // La carte QUITTE l'écran (flushSync) avant que l'impression ou le partage parte, dans le même geste : la fenêtre
  // d'impression ne s'ouvre jamais avec la carte encore dessous.
  const continuer = () => { if (!v) return; const suite = v.revoir ? null : suiteAideRecto(); flushSync(() => fermerAideRecto(false)); if (suite) { try { suite(); } catch (_) {} } };
  const continuerRef = React.useRef(continuer); continuerRef.current = continuer;
  if (!v || typeof document === 'undefined') return null;
  const ios = surIPhone();
  return createPortal(
    <div className="vrm-recto-voile" data-aide-recto={v.revoir ? 'revoir' : 'impression'} onClick={continuer} style={{ zIndex: Z_AIDE_RECTO }}>
      <div className="vrm-recto-carte" role="dialog" aria-modal="true" aria-labelledby="vrm-recto-titre" onClick={(e) => e.stopPropagation()}>
        <h2 id="vrm-recto-titre" className="vrm-recto-titre">{tr('recto.titre')}</h2>
        <div className="vrm-recto-demo" aria-hidden="true" data-aide-recto-demo="">
          <div className="vrm-recto-demo-ligne"><span>{tr(ios ? 'recto.demo.options' : 'recto.demo.plus')}</span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg></div>
          <div className="vrm-recto-demo-ligne vrm-recto-demo-choix">
            <span className="vrm-recto-demo-case"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10"/></svg></span>
            <span>{tr('recto.demo.case')}</span>
            <span className="vrm-recto-demo-doigt"/>
          </div>
        </div>
        <p className="vrm-recto-texte" data-aide-recto-texte="">{tr(ios ? 'recto.texteIos' : 'recto.texte')}</p>
        <div className="vrm-recto-actions">
          <button type="button" ref={bouton} className="vrm-recto-btn vrm-recto-btn-plein" data-aide-recto-continuer="" onClick={continuer}>{tr(v.revoir ? 'recto.compris' : 'recto.imprimer')}</button>
        </div>
      </div>
    </div>, document.body);
}
