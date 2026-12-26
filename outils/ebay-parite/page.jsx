// La page du banc scripts/bancs/ebay-parite-23.cjs (23 déc., lot ebay-parite) : les écrans des chantiers 1, 5 et 13 sur des
// données INVENTÉES, dans la forme que rend la vraie route (api/ebay.js : `retourrevendreverif`, `retourrevendre`, `absencelire`).
// ?vue=bordereaux|revendre|absence&theme=dark&frais=0|35|muet
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frClarte from '../../src/i18n/langues/fr/styleClarte.js';
import frP23 from '../../src/i18n/langues/fr/ebayParite23.js';
import frPlus from '../../src/i18n/langues/fr/ebayPlus.js';
import { poserIcone } from '../../src/natif/index.js';
import BordereauxEbaySuite from '../../src/ebay/BordereauxEbaySuite.jsx';
import RevendreRetourEbay from '../../src/ebay/RevendreRetourEbay.jsx';
import { AbsenceEbay } from '../../src/ebay/EbayPlus.jsx';
import '../../src/natif/jetons.css';

ajouterSourceApp(frNatif); ajouterSourceApp(frClarte); ajouterSourceApp(frP23); ajouterSourceApp(frPlus);
document.body.style.fontFamily = "-apple-system,BlinkMacSystemFont,'SF Pro Text','Inter',system-ui,'Segoe UI',sans-serif";
document.body.style.color = 'var(--n-encre)';
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
window.__ouverts = []; window.open = (u) => { window.__ouverts.push(String(u)); return null; };
window.__envois = [];

const lien = (o) => ({ sorte: 'etiquette-ebay', url: `https://www.ebay.fr/sh/ord/details?orderid=${o}` });
const RANGS = [
  { cle: 'v1', site: 'vinted', num: '3', titre: 'Veste en jean brut', gestes: {} },
  { cle: 'e1', site: 'ebay', num: '41', titre: 'Lampe de bureau laiton', bordExiste: true, gestes: { lien: lien('12-00001-00001') } },
  { cle: 'e2', site: 'ebay', num: '42', titre: 'Pull col roulé laine mérinos gris chiné, taille M, très bon état', gestes: { lien: lien('12-00002-00002') } },
  { cle: 'e3', site: 'ebay', num: '43', titre: 'Sac cabas cuir camel', gestes: { lien: lien('12-00003-00003') } },
  { cle: 'e4', site: 'ebay', num: 'B107', titre: 'Montre automatique acier', gestes: { lien: lien('12-00004-00004') } },
];
const frais = P.get('frais') || '0';
const appel = async (action, corps) => {
  window.__envois.push({ action, ...corps });
  await new Promise((r) => setTimeout(r, 60));
  if (action === 'retourrevendreverif') return { ok: true, itemId: '110000000041', num: '42', sku: 'VRM-42', prix: 80, fraisC: frais === 'muet' ? null : Number(frais), devise: frais === 'muet' ? null : 'EUR', etatRetour: 'ITEM_DELIVERED', deja: null };
  if (action === 'retourrevendre') return { ok: true, ancien: '110000000041', itemId: '110000000099', url: 'https://www.ebay.fr/itm/110000000099', num: '42', sku: 'VRM-42', prix: 80, fraisC: Number(frais), verifie: true };
  throw Object.assign(new Error('action inconnue'), { reason: 'banc' });
};
// L'absence : la vraie AbsenceEbay appelle /api/ebay ; le banc rend la réponse de la vraie route (`absencelire`).
const fetch0 = window.fetch.bind(window);
window.fetch = async (u, o) => {
  if (String(u) === '/api/ebay') { const b = JSON.parse((o && o.body) || '{}'); window.__envois.push(b);
    if (b.action === 'absencelire') return new Response(JSON.stringify({ ok: true, api: false, retireLe: '2022-09-30', lien: 'https://www.ebay.fr/sh/settings/time-away' }), { status: 200, headers: { 'content-type': 'application/json' } });
    return new Response(JSON.stringify({ ok: false, reason: 'banc' }), { status: 400 }); }
  return fetch0(u, o);
};
const confirm = async (c) => { window.__conf = c; return true; };

function Page() {
  const vue = P.get('vue') || 'bordereaux';
  const [ouverte, setOuverte] = React.useState(true);
  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '16px 0', display: 'grid', gap: 12 }} data-banc-pret={vue}>
      {vue === 'bordereaux' && ouverte ? <BordereauxEbaySuite rangs={RANGS} onFermer={() => setOuverte(false)}/> : null}
      {vue === 'revendre' ? <RevendreRetourEbay returnId="5000012345" numero="42" appel={appel} confirm={confirm}/> : null}
      {vue === 'absence' ? <AbsenceEbay headers={() => ({})}/> : null}
    </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
