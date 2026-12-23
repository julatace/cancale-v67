// ════════════════════════════════════════════════════════════════════════════
//  LE BANDEAU DU CODE PARTENAIRE (22 déc., « fais des cookies ») — src/partenaires/lien.js
//  Seulement à l'arrivée par `/p/CODE` ou `?partenaire=` et seulement si aucun choix n'est rangé (6 mois).
//  [Accepter] [Refuser] : deux boutons de même forme, même taille, même poids ; aucune case pré-cochée ;
//  fermer sans choisir = refuser rien du tout (rien n'est rangé, le bandeau reviendra au prochain lien).
//  Refuser ⇒ RIEN n'est rangé (sauf le choix). Le code se tape aussi à la main à l'inscription.
//  Lu par la page d'accueil (fichier d'entrée) : minuscule, textes dans `*-accueil.js`.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { bandeauCodePartenaire, accepterCodePartenaire, refuserCodePartenaire } from './lien.js';

const STYLE = `
.vrm-bc{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:2147483000;box-sizing:border-box;width:min(560px,calc(100vw - 32px));
 padding:16px;border-radius:18px;background:#FFFFFF;color:#16181D;box-shadow:0 10px 40px rgb(0 0 0 / .22),0 0 0 .5px rgb(0 0 0 / .12);font:500 15px/1.4 system-ui,-apple-system,'Segoe UI',sans-serif}
.vrm-bc p{margin:0}
.vrm-bc-q{font-weight:600;font-size:16px}
.vrm-bc-d{margin-top:6px!important;font-size:13.5px;color:#4A4F57}
.vrm-bc-d a{color:inherit;text-decoration:underline}
.vrm-bc-b{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px}
.vrm-bc-b button{min-height:44px;border-radius:12px;border:1px solid #C9CDD3;background:#F2F3F5;color:#16181D;font:600 15px/1 inherit;cursor:pointer}
.vrm-bc-b button:focus-visible{outline:2px solid #3D4B5B;outline-offset:2px}
@media (prefers-color-scheme:dark){html:not([data-theme=light]) .vrm-bc{background:#1E1F23;color:#F4F4F5;box-shadow:0 10px 40px rgb(0 0 0 / .5),0 0 0 .5px rgb(255 255 255 / .14)}
 html:not([data-theme=light]) .vrm-bc-d{color:#B4B8BF} html:not([data-theme=light]) .vrm-bc-b button{background:#2A2B30;border-color:#45474E;color:#F4F4F5}}
html[data-theme=dark] .vrm-bc{background:#1E1F23;color:#F4F4F5;box-shadow:0 10px 40px rgb(0 0 0 / .5),0 0 0 .5px rgb(255 255 255 / .14)}
html[data-theme=dark] .vrm-bc-d{color:#B4B8BF} html[data-theme=dark] .vrm-bc-b button{background:#2A2B30;border-color:#45474E;color:#F4F4F5}
`;

export default function BandeauCodePartenaire() {
  const [code, setCode] = React.useState(() => {
    try { return bandeauCodePartenaire(localStorage, window.location.search, window.location.pathname); } catch (_) { return ''; }
  });
  if (!code) return null;
  const choisir = (oui) => {
    try { if (oui) accepterCodePartenaire(localStorage, code); else refuserCodePartenaire(localStorage); } catch (_) {}
    setCode('');
  };
  return (
    <div className="vrm-bc" role="dialog" aria-modal="false" aria-labelledby="vrm-bc-q" data-bandeau-code={code}>
      <style>{STYLE}</style>
      <p className="vrm-bc-q" id="vrm-bc-q">{tr('partenaires.bandeau.question', { code })}</p>
      <p className="vrm-bc-d">{tr('partenaires.bandeau.detail')} <a href="/legal/cookies.html" target="_blank" rel="noopener">{tr('partenaires.bandeau.savoir')}</a></p>
      <div className="vrm-bc-b">
        <button type="button" onClick={() => choisir(true)} data-bandeau-accepter="">{tr('partenaires.bandeau.accepter')}</button>
        <button type="button" onClick={() => choisir(false)} data-bandeau-refuser="">{tr('partenaires.bandeau.refuser')}</button>
      </div>
    </div>
  );
}
