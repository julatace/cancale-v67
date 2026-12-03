// ═══════════════════════════════════════════════════════════════════════════
// LES APPAREILS DE L'EXTENSION, AVEC LEUR LOGO (1er déc., parametres-pro)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « État des connexions : beaucoup mieux ». Chaque navigateur où l'extension a tourné (lignes `ext_appareil_*`,
// la même lecture que « Connexions de l'extension » : src/connexions/connexions.js) : le LOGO du navigateur, celui du
// système en petit, son nom, « Connecté il y a 3 min » ou « Éteint depuis 2 j ». Le plus récent d'abord.
// Les logos : des marques SIMPLES dessinées au trait (un cercle et trois segments pour Chrome, une boussole pour Safari,
// quatre carreaux pour Windows…), à l'encre, jamais l'image d'une marque recopiée ni ses couleurs (pas d'orange, §3).
// « Pas su » : une ligne sans date dit « — » (jamais « connecté »).
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { VU_DIRECT_MS } from './connexions.js';
import { Groupe, Rangee, Attente } from '../natif/index.js';
import './connexions.css';

const T = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' };
// Les navigateurs : viewBox 24, au trait.
const NAV = {
  chrome: <><circle cx="12" cy="12" r="9.2" {...T}/><circle cx="12" cy="12" r="3.6" {...T}/><path d="M12 8.4h8.6M8.9 13.8 4.6 6.3M15.1 13.8l-4.3 7.4" {...T}/></>,
  edge: <><path d="M20.6 14.6a8.8 8.8 0 1 1-1-8.4" {...T}/><path d="M19.6 6.2c1.3 2.4.3 5.2-3.1 5.8-3.2.6-6.6-.3-8 2.4-1.2 2.4.7 5.6 4.2 6" {...T}/></>,
  firefox: <><circle cx="12" cy="12" r="9.2" {...T}/><path d="M6.2 7.6c.4 2 1.8 3 3.4 3.1-.5 2.6 1.4 4.8 4 4.6 2.5-.2 4-2.4 3.6-4.8-.4-2.5-2.7-3.6-4.5-3.1 1.4-1.2 1.2-2.7.4-3.8" {...T}/></>,
  safari: <><circle cx="12" cy="12" r="9.2" {...T}/><path d="m15.8 8.2-2.4 5.2-5.2 2.4 2.4-5.2z" {...T}/><path d="M12 3.6v1.6M12 18.8v1.6M3.6 12h1.6M18.8 12h1.6" {...T}/></>,
  orion: <><circle cx="12" cy="12" r="9.2" {...T}/><circle cx="8.6" cy="14.2" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="15.4" cy="9.8" r="1.1" fill="currentColor"/></>,
  opera: <><ellipse cx="12" cy="12" rx="8.2" ry="9.2" {...T}/><ellipse cx="12" cy="12" rx="3.8" ry="6.6" {...T}/></>,
  brave: <><path d="M12 3 5.4 5.4l.9 8.2c.3 2.4 2.6 4.8 5.7 7.1 3.1-2.3 5.4-4.7 5.7-7.1l.9-8.2z" {...T}/><path d="M9.4 10.2 12 12l2.6-1.8M12 12v3.4" {...T}/></>,
  arc: <><path d="M5 19 12 5l7 14" {...T}/><path d="M7.4 14.4c3.2-1.6 6-1.6 9.2 0" {...T}/></>,
};
const NAV_INCONNU = <><circle cx="12" cy="12" r="9.2" {...T}/><path d="M3 12h18M12 2.8c2.6 2.6 3.8 5.7 3.8 9.2s-1.2 6.6-3.8 9.2c-2.6-2.6-3.8-5.7-3.8-9.2S9.4 5.4 12 2.8z" {...T}/></>;
// Les systèmes : viewBox 24, pleins (lisibles à 12 px).
const SYS = {
  mac: <path fill="currentColor" d="M16.4 12.7c0-2.1 1.7-3.1 1.8-3.2-1-1.5-2.5-1.7-3.1-1.7-1.3-.1-2.5.8-3.2.8-.7 0-1.7-.8-2.8-.8-1.4 0-2.7.8-3.5 2.1-1.5 2.6-.4 6.4 1.1 8.5.7 1 1.5 2.2 2.6 2.1 1.1 0 1.4-.7 2.7-.7 1.3 0 1.6.7 2.8.7 1.1 0 1.8-1 2.5-2.1.8-1.2 1.1-2.3 1.1-2.4-.1 0-2-.8-2-3.3zM14.4 6.3c.6-.7 1-1.7.9-2.7-.9 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.6 1 .1 1.9-.5 2.5-1.2z"/>,
  windows: <path fill="currentColor" d="M3.5 5.4 10.6 4.4v7H3.5zM11.6 4.3 20.5 3v8.4h-8.9zM3.5 12.5h7.1v7.1l-7.1-1zM11.6 12.5h8.9V21l-8.9-1.3z"/>,
  iphone: <><rect x="6.6" y="2.8" width="10.8" height="18.4" rx="2.4" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M10.6 5.4h2.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></>,
  ipad: <><rect x="4.4" y="3" width="15.2" height="18" rx="2.2" fill="none" stroke="currentColor" strokeWidth="2"/><circle cx="12" cy="18.2" r="1" fill="currentColor"/></>,
  android: <><path fill="currentColor" d="M5.2 16.4a6.8 6.8 0 0 1 13.6 0z"/><path d="M7.8 7.4 6.2 5M16.2 7.4 17.8 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></>,
  linux: <><rect x="3" y="4.4" width="18" height="15.2" rx="2.4" fill="none" stroke="currentColor" strokeWidth="2"/><path d="m7 10 2.6 2.2L7 14.4M12 15h4.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></>,
  chromeos: <><rect x="4.4" y="5" width="15.2" height="10.4" rx="1.6" fill="none" stroke="currentColor" strokeWidth="2"/><path d="M2.6 18.6h18.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></>,
};
export const NAVIGATEURS_DESSINES = Object.keys(NAV);
export const SYSTEMES_DESSINES = Object.keys(SYS);

export function LogoNavigateur({ nav, taille = 24 }) {
  return <svg className="cnx-logo-nav" width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-logo-nav={NAV[nav] ? nav : 'inconnu'}>{NAV[nav] || NAV_INCONNU}</svg>;
}
export function LogoSysteme({ sys, taille = 12 }) {
  if (!SYS[sys]) return null;
  return <svg className="cnx-logo-sys" width={taille} height={taille} viewBox="0 0 24 24" aria-hidden="true" focusable="false" data-logo-sys={sys}>{SYS[sys]}</svg>;
}
// Le logo du navigateur dans un disque neutre, le système en médaille en bas à droite.
export function IconeAppareil({ nav, sys }) {
  return (
    <span className="cnx-ic" aria-hidden="true">
      <LogoNavigateur nav={nav}/>
      {SYS[sys] ? <span className="cnx-ic-sys"><LogoSysteme sys={sys}/></span> : null}
    </span>
  );
}

// « 25 min », « 3 h », « 2 j » : une durée courte, jamais d'arrondi vers zéro.
export function dureeCourte(ms) {
  const m = Math.max(1, Math.round(Number(ms) / 60000));
  if (m < 60) return tr('cnx.app.duree.min', { n: m });
  const h = Math.round(m / 60);
  if (h < 48) return tr('cnx.app.duree.h', { n: h });
  return tr('cnx.app.duree.j', { n: Math.round(h / 24) });
}
// L'état d'un appareil, lu sur SA dernière date : connecté (vu il y a moins de 15 min) · éteint depuis … · pas su.
export function etatAppareil(n, maintenant = Date.now()) {
  const t = Number(n && n.atMs);
  if (!Number.isFinite(t) || t <= 0) return { etat: 'passu', phrase: tr('cnx.app.passu') };
  const d = Math.max(0, maintenant - t);
  if (d < VU_DIRECT_MS) return { etat: 'connecte', phrase: tr('cnx.app.connecte', { duree: dureeCourte(d) }) };
  return { etat: 'eteint', phrase: tr('cnx.app.eteint', { duree: dureeCourte(d) }) };
}
// Tous les appareils (récents et anciens), le dernier connecté en premier.
export function appareilsTries(vue) {
  const a = Array.isArray(vue && vue.navigateurs) ? vue.navigateurs : [];
  const b = Array.isArray(vue && vue.anciens) ? vue.anciens : [];
  return [...a, ...b].sort((x, y) => ((Number(y.atMs) || 0) - (Number(x.atMs) || 0)) || String(x.id).localeCompare(String(y.id)));
}

// ── La liste (Paramètres → État des connexions, et la page « Connexions de l'extension ») ──
const NOMS_NAV = { chrome: 'Chrome', edge: 'Edge', opera: 'Opera', firefox: 'Firefox', orion: 'Orion', brave: 'Brave', arc: 'Arc', safari: 'Safari' };
const NOMS_SYS = { mac: 'Mac', windows: 'Windows', linux: 'Linux', iphone: 'iPhone', ipad: 'iPad', android: 'Android', chromeos: 'Chromebook' };
export const nomAppareil = (n) => [NOMS_NAV[n && n.nav] || tr('cnx.nav.inconnu'), NOMS_SYS[n && n.sys] || ''].filter(Boolean).join(' · ');
export const MAX_APPAREILS = 6;

// `vue` : la vue de `vueConnexions` (navigateurs : undefined on lit · null pas su · tableau).
export function ListeAppareils({ vue, maintenant = Date.now(), titre, pied = '', onRelire = null }) {
  const [tout, setTout] = React.useState(false);
  const N = vue ? vue.navigateurs : undefined;
  const liste = N && Array.isArray(N) ? appareilsTries(vue) : [];
  const montres = tout ? liste : liste.slice(0, MAX_APPAREILS);
  const nomsVus = new Map(); for (const n of liste) nomsVus.set(nomAppareil(n), (nomsVus.get(nomAppareil(n)) || 0) + 1);
  const etatListe = N === undefined ? 'lecture' : N === null ? 'pas-su' : String(liste.length);
  return (
    <Groupe titre={titre || tr('cnx.app.titre')} pied={pied} attrs={{ 'data-cnx-appareils': etatListe }}>
      {N === undefined ? <Attente forme="rangees" n={2}/>
        : N === null ? <Rangee titre="—" sousTitre={tr('cnx.passu')} onClick={onRelire || undefined} fin={onRelire ? 'chevron' : null} attrs={{ 'data-cnx-appareils-passu': '' }}/>
        : !liste.length ? <Rangee titre={tr('cnx.aucun')} sousTitre={tr('cnx.aucun.sous')} attrs={{ 'data-cnx-aucun': '' }}/>
        : <>
          {montres.map((n) => {
            const e = etatAppareil(n, maintenant);
            const nom = nomAppareil(n) + (nomsVus.get(nomAppareil(n)) > 1 ? ' #' + n.court : '') + (n.ici ? ' · ' + tr('cnx.ici') : '');
            const v = n.version || {};
            return (
              <Rangee key={n.id} titre={nom} icone={<IconeAppareil nav={n.nav} sys={n.sys}/>}
                sousTitre={<span className="cnx-app-etat" data-cnx-app-etat={e.etat}><span className="cnx-app-point" aria-hidden="true"/>{e.phrase}</span>}
                valeur={v.etat === 'ancienne' ? tr('cnx.app.aMettreAJour') : v.etat === 'a-jour' ? tr('cnx.version.aJour') : null} valeurForte={v.etat === 'ancienne'}
                attrs={{ 'data-cnx-appareil': n.id, 'data-cnx-app-nav': n.nav || 'inconnu', 'data-cnx-app-sys': n.sys || '', 'data-cnx-app-at': String(Number(n.atMs) || ''), 'data-cnx-app-etat': e.etat }}/>
            );
          })}
          {liste.length > MAX_APPAREILS ? <Rangee titre={tout ? tr('cnx.app.moins') : tr('cnx.app.tout', { n: liste.length })} fin="chevron" onClick={() => setTout((x) => !x)} attrs={{ 'data-cnx-appareils-tout': tout ? '1' : '0' }}/> : null}
        </>}
    </Groupe>
  );
}
