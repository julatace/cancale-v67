// ════════════════════════════════════════════════════════════════════════════
//  « OUVRE VRM DANS SAFARI / CHROME » (24 déc., lot arrivee-client — 64) — règle : src/navigateurIntegre.js
//  Seulement dans le navigateur intégré de TikTok, Instagram, Facebook ou Messenger. Une carte en haut : le geste EXACT pour
//  CETTE app sur CE téléphone, « Copier le lien » (et, sur Android, « Ouvrir dans Chrome »). Un « × » la range pour la visite.
//  Lue par la page d'accueil (fichier d'entrée) : minuscule, textes dans `*-accueil.js`.
// ════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from './i18n/index.js';
import { conseilNavigateur, NOMS_APPS, CLE_FERME } from './navigateurIntegre.js';

const STYLE = `
.vrm-ni{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483001;box-sizing:border-box;width:min(560px,calc(100vw - 20px));
 padding:14px 14px 12px;border-radius:18px;background:#FFFFFF;color:#16181D;box-shadow:0 10px 40px rgb(0 0 0 / .22),0 0 0 .5px rgb(0 0 0 / .12);font:500 15px/1.4 system-ui,-apple-system,'Segoe UI',sans-serif}
.vrm-ni p{margin:0}
.vrm-ni-t{font-weight:700;font-size:16.5px;padding-right:40px}
.vrm-ni-g{margin-top:6px!important;font-size:15px}
.vrm-ni-p{margin-top:4px!important;font-size:13px;color:#4A4F57}
.vrm-ni-b{display:flex;gap:10px;margin-top:12px;flex-wrap:wrap}
.vrm-ni-b button,.vrm-ni-b a{flex:1 1 140px;display:inline-flex;align-items:center;justify-content:center;min-height:44px;border-radius:12px;border:1px solid #C9CDD3;background:#F2F3F5;color:#16181D;font:600 15px/1 inherit;cursor:pointer;text-decoration:none}
.vrm-ni-b .vrm-ni-plein{background:#16181D;border-color:#16181D;color:#FFFFFF}
.vrm-ni-x{position:absolute;top:6px;right:6px;width:44px;height:44px;border:0;background:transparent;color:inherit;font:400 24px/1 inherit;cursor:pointer;border-radius:12px}
.vrm-ni button:focus-visible,.vrm-ni a:focus-visible{outline:2px solid #3D4B5B;outline-offset:2px}
.vrm-ni-ok{margin-top:8px!important;font-size:13.5px;font-weight:600}
@media (prefers-color-scheme:dark){html:not([data-theme=light]) .vrm-ni{background:#1E1F23;color:#F4F4F5;box-shadow:0 10px 40px rgb(0 0 0 / .5),0 0 0 .5px rgb(255 255 255 / .14)}
 html:not([data-theme=light]) .vrm-ni-p{color:#B4B8BF} html:not([data-theme=light]) .vrm-ni-b button,html:not([data-theme=light]) .vrm-ni-b a{background:#2A2B30;border-color:#45474E;color:#F4F4F5}
 html:not([data-theme=light]) .vrm-ni-b .vrm-ni-plein{background:#F4F4F5;border-color:#F4F4F5;color:#16181D}}
html[data-theme=dark] .vrm-ni{background:#1E1F23;color:#F4F4F5;box-shadow:0 10px 40px rgb(0 0 0 / .5),0 0 0 .5px rgb(255 255 255 / .14)}
html[data-theme=dark] .vrm-ni-p{color:#B4B8BF} html[data-theme=dark] .vrm-ni-b button,html[data-theme=dark] .vrm-ni-b a{background:#2A2B30;border-color:#45474E;color:#F4F4F5}
html[data-theme=dark] .vrm-ni-b .vrm-ni-plein{background:#F4F4F5;border-color:#F4F4F5;color:#16181D}
`;

async function copier(texte) {
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(texte); return true; } } catch (_) { /* repli ci-dessous */ }
  try {
    const t = document.createElement('textarea');
    t.value = texte; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.appendChild(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return !!ok;
  } catch (_) { return false; }
}

export default function NavigateurIntegre() {
  const [c] = React.useState(() => { try { return sessionStorage.getItem(CLE_FERME) ? null : conseilNavigateur(navigator.userAgent, location.href); } catch (_) { return conseilNavigateur(); } });
  const [ferme, setFerme] = React.useState(false);
  const [copie, setCopie] = React.useState(null);   // null · true (copié) · false (raté : le lien s'affiche)
  if (!c || ferme) return null;
  const fermer = () => { try { sessionStorage.setItem(CLE_FERME, '1'); } catch (_) {} setFerme(true); };
  const lien = (() => { try { return location.href; } catch (_) { return 'https://vrm.center'; } })();
  return (
    <div className="vrm-ni" role="region" aria-labelledby="vrm-ni-t" data-nav-integre={c.app} data-nav-systeme={c.systeme}>
      <style>{STYLE}</style>
      <p className="vrm-ni-t" id="vrm-ni-t">{tr('nav.integre.titre', { nav: c.navigateur })}</p>
      <p className="vrm-ni-g" data-nav-geste={c.geste}>{tr(c.geste)}</p>
      <p className="vrm-ni-p">{tr('nav.integre.pourquoi', { app: NOMS_APPS[c.app] })}</p>
      <div className="vrm-ni-b">
        {c.intentChrome ? <a className="vrm-ni-plein" href={c.intentChrome} data-nav-chrome="">{tr('nav.integre.chrome')}</a> : null}
        <button type="button" className={c.intentChrome ? '' : 'vrm-ni-plein'} onClick={async () => setCopie(await copier(lien))} data-nav-copier="">{tr('nav.integre.copier')}</button>
      </div>
      {copie === true ? <p className="vrm-ni-ok" role="status" data-nav-copie="ok">{tr('nav.integre.copie', { nav: c.navigateur })}</p> : null}
      {copie === false ? <p className="vrm-ni-ok" role="status" data-nav-copie="rate">{lien}</p> : null}
      <button type="button" className="vrm-ni-x" onClick={fermer} aria-label={tr('nav.integre.fermer')} data-nav-fermer="">×</button>
    </div>
  );
}
