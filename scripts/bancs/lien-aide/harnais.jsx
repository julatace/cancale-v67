// Le harnais du banc lien-aide (1er déc.) : la VRAIE page de l'aide (`VueLienAide`) et le VRAI réglage
// (`ReglageLienAide`) montés seuls. La page de l'aide reçoit ce que la VRAIE route du serveur a rendu
// (api/_lib/lien-aide.js, exécutée par le banc dans Node, servie à /__projection) : aucune copie de la règle.
// Le reste du serveur est bouchonné (`fetch`), chaque appel est noté (window.__appels). Données INVENTÉES.
// Scène = le fragment : #aide, #aide-rien, #aide-fin, #aide-panne, #reglage, #reglage-actif (+ « -sombre »).
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ajouterSourceApp } from '../../../src/i18n/index.js';
import fr from '../../../src/i18n/langues/fr.js';
import '../../../src/styles-systeme.css';
import { VueLienAide, ReglageLienAide } from '../../../src/LienAide.jsx';

ajouterSourceApp(fr);
// (2 déc., main-vert) L'app passe son PhotoVinted (App.jsx, trop lourd à monter ici) : le banc passe une image nue sans
// référent, à la MÊME adresse — le banc juge l'adresse que la page DONNE à la photo (projection), pas le composant.
const PhotoBanc = (p) => <img {...p} referrerPolicy="no-referrer"/>;
const h = location.hash.slice(1);
const scene = h.replace(/-sombre$/, '');
const sombre = /-sombre$/.test(h);
document.documentElement.setAttribute('data-theme', sombre ? 'dark' : 'light');
document.body.style.cssText = 'margin:0;background:var(--n-fond);color:var(--n-encre);font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';
const UID = '7a1e0c55-2b1d-4c3e-9f00-0000000000aa';
const now = Date.now();
const JETON = 'A'.repeat(22) + '.' + (now + 3600000) + '.' + 'S'.repeat(40) + '1zs';
window.__appels = [];
window.__ouvertes = [];
window.open = () => { const w = { closed: false, location: { href: '' }, close() { this.closed = true; } }; window.__ouvertes.push(w); return w; };
const vraiFetch = window.fetch.bind(window);
const rep = (st, j) => new Response(JSON.stringify(j), { status: st, headers: { 'Content-Type': 'application/json' } });
window.fetch = async (u, init = {}) => {
  const url = String(u);
  if (!/\/api\/compte\?mode=lien-aide/.test(url)) return vraiFetch(u, init);
  const corps = init.body ? JSON.parse(init.body) : null;
  window.__appels.push({ url, methode: init.method || 'GET', corps, auth: !!(init.headers && init.headers.Authorization) });
  await new Promise((r) => setTimeout(r, 40));
  if (/[?&]t=/.test(url)) {
    if (/[?&]bord=/.test(url)) return vraiFetch('/__bordereau');
    if (scene === 'aide-fin') return rep(404, { erreur: 'introuvable' });
    if (scene === 'aide-panne') return rep(503, { erreur: 'pas-su' });
    return vraiFetch('/__projection' + (scene === 'aide-rien' ? '?rien=1' : ''));
  }
  if ((init.method || 'GET') === 'GET') {
    const anciens = [{ id: 'B'.repeat(22), cree: now - 3 * 86400000, exp: now - 2 * 86400000, revoque: true, actif: false, ouvertures: 1, journal: [{ at: now - 2.5 * 86400000, quoi: 'ouvert', ua: 'Safari' }] }];
    if (scene === 'reglage-actif' || window.__cree) return rep(200, { ok: true, liens: [{ id: 'A'.repeat(22), cree: now - 3600000, exp: now + 23 * 3600000, revoque: false, actif: true, ouvertures: 0, journal: [], jeton: JETON }, ...anciens] });
    return rep(200, { ok: true, liens: anciens });
  }
  if (corps.action === 'creer') { window.__cree = true; return rep(200, { ok: true, id: 'A'.repeat(22), exp: now + 23 * 3600000, jeton: JETON }); }
  if (corps.action === 'revoquer') { window.__cree = false; return rep(200, { ok: true }); }
  return rep(200, { ok: true });
};
const toast = (m) => { window.__toasts = [...(window.__toasts || []), m]; };
const entetes = () => ({ Authorization: 'Bearer jeton-de-banc' });
const tel = innerWidth < 600;
const Page = ({ children, titre }) => <div style={{ maxWidth: 560, margin: '0 auto', padding: tel ? '24px 16px' : '40px 24px' }}><h1 style={{ font: 'var(--n-t-grand)', margin: '0 0 16px' }}>{titre}</h1>{children}</div>;

(async () => {
  try { localStorage.clear(); } catch (_) {}
  // La photo de Ma journée de CET appareil (l'aperçu du vendeur la projette lui-même) : celle que le banc a servie au serveur.
  const photo = await (await vraiFetch('/__photo')).json();
  localStorage.setItem('vrm_hl_photo_' + UID, JSON.stringify({ ...photo, uid: UID }));
  let el = null;
  if (/^aide/.test(scene)) el = <VueLienAide jeton={JETON} Photo={PhotoBanc}/>;
  else if (scene === 'reglage' || scene === 'reglage-actif') el = <Page titre="Lien pour ton aide"><ReglageLienAide uid={UID} entetes={entetes} toast={toast} Photo={PhotoBanc}/></Page>;
  const hote = document.createElement('div'); document.body.appendChild(hote);
  createRoot(hote).render(el);
  window.__pret = true;
})();
