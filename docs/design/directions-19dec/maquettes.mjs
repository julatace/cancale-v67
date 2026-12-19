// Maquettes des directions A/B/C (données INVENTÉES, aucune donnée réelle). Rend des PNG par Playwright.
import { MARQUES, BADGE } from '../../../src/plateformes/marques.js';
import { createRequire } from 'module';
import fs from 'fs';
const require = createRequire(import.meta.url);
const pw = require('../../../node_modules/playwright');
const OUT = process.env.OUT || new URL('./png', import.meta.url).pathname;
fs.mkdirSync(OUT, { recursive: true });

const badge = (id, t = 16, mono = false) => {
  const m = MARQUES[id]; const src = (id === 'ebay' && m.badge) ? { ...m, ...m.badge } : m; const o = BADGE[id];
  const [x, y, w, h] = src.vb; const s = Math.min((t * o.l) / w, (t * o.h) / h);
  const corps = src.elements.map((e) => e.trait ? `<path d="${e.d}" fill="none" stroke="currentColor" stroke-width="${e.trait}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path d="${e.d}" fill="currentColor"/>`).join('');
  return `<span class="bd${mono ? ' mono' : ''}" style="width:${t}px;height:${t}px"><svg width="${w * s}" height="${h * s}" viewBox="${x} ${y} ${w} ${h}">${corps}</svg></span>`;
};
// Photo inventée : une silhouette de basket sur un fond teinté (jamais une vraie photo).
const TEINTES = [['#4A5568', '#2D3748'], ['#6B5B4B', '#3E342B'], ['#3F5A52', '#24342F'], ['#59606B', '#30343A'], ['#6A6F55', '#3A3D2E'], ['#55506B', '#2F2C3D'], ['#6B4F4F', '#3B2B2B'], ['#4F616B', '#2B363B']];
const photo = (i, t = 56, r = 12) => { const [a, b] = TEINTES[i % TEINTES.length]; return `<span class="ph" style="width:${t}px;height:${t}px;border-radius:${r}px;background:linear-gradient(150deg,${a},${b})"><svg viewBox="0 0 64 40" width="${t * .78}"><path d="M4 30c0-4 2-7 6-8l10-3 8-9c2-2 5-2 7 0l3 4c2 3 6 4 10 4h6c4 0 6 3 6 6v4c0 2-1 3-3 3H7c-2 0-3-1-3-1z" fill="rgba(255,255,255,.82)"/><path d="M4 33h56" stroke="rgba(0,0,0,.35)" stroke-width="3"/><path d="M22 20l3 3M27 16l3 3M32 13l2 3" stroke="rgba(0,0,0,.28)" stroke-width="1.6" stroke-linecap="round"/></svg></span>`; };
const I = { coeur: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>', oeil: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>', horloge: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>', camion: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/></svg>', doc: '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M6 3h8l4 4v14H6z"/><path d="M9 13h6M9 17h6"/></svg>', pin: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 21s-6-5.6-6-11a6 6 0 0 1 12 0c0 5.4-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/></svg>', chev: '<svg width="8" height="13" viewBox="0 0 8 13" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M1.5 1.5l5 5-5 5"/></svg>', grille: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg>', liste: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>', loupe: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/></svg>', gens: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.6"/><path d="M15.8 14.2c2.4-.2 4.2 1.4 4.7 4.3"/></svg>' };
const DRAPEAU = { FR: 'FR', IT: 'IT', ES: 'ES', DE: 'DE', BE: 'BE', NL: 'NL' };

// ── Données inventées ────────────────────────────────────────────────────────
const T = {
  fr: { aujourdhui: 'Aujourd’hui', annonces: 'Annonces', ventes: 'Ventes', achats: 'Achats', argent: 'Argent', aEnvoyer: 'À envoyer', aRetirer: 'À retirer', vendu7: 'Vendu · 7 j', enLigne: 'En ligne', imprimer: 'Imprimer 4 bordereaux', avant: 'avant', code: 'Code', ferme: 'ferme', recu: 'reçu', pret: 'Bordereau prêt', enRoute: 'En route', livre: 'Livrée', aEnv: 'À envoyer', tous: 'Tous', toutes: 'Toutes', brouillons: 'Brouillons', enCours: 'En cours', terminees: 'Terminées', j: 'j', vide: 'Rien à envoyer aujourd’hui', videS: 'Relie un compte pour voir tes ventes.', relier: 'Relier un compte', vues: 'vues', semaine: 'cette semaine', point: 'Relais' },
  en: { aujourdhui: 'Today', annonces: 'Listings', ventes: 'Sales', achats: 'Purchases', argent: 'Money', aEnvoyer: 'To ship', aRetirer: 'To pick up', vendu7: 'Sold · 7 d', enLigne: 'Live', imprimer: 'Print 4 labels', avant: 'by', code: 'Code', ferme: 'closes', recu: 'received', pret: 'Label ready', enRoute: 'In transit', livre: 'Delivered', aEnv: 'To ship', tous: 'All', toutes: 'All', brouillons: 'Drafts', enCours: 'Ongoing', terminees: 'Done', j: 'd', vide: 'Nothing to ship today', videS: 'Link an account to see your sales.', relier: 'Link an account', vues: 'views', semaine: 'this week', point: 'Pick-up' },
};
const ANN = [
  { t: 'Nike Air Max 90 Infrared', tl: 'Nike Air Max 90 « Infrared » OG 2020 — édition anniversaire, boîte d’origine, lacets de rechange', s: '42', p: 85, n: '128', site: 'vinted', c: 'atelier_sneakers', cl: 'atelier.sneakers.boutique.officielle', d: 12, f: 8, v: 140, e: 'enligne' },
  { t: 'New Balance 550 White Green', s: '43', p: 95, n: '131', site: 'vinted', c: 'atelier_sneakers', d: 3, f: 14, v: 212, e: 'enligne' },
  { t: 'Adidas Samba OG Black', s: '41', p: 70, n: '117', site: 'leboncoin', c: 'Camille D.', d: 21, f: 2, v: 58, e: 'enligne' },
  { t: 'Jordan 1 Mid Chicago', s: '44', p: 120, n: 'B230', site: 'vestiaire', c: 'boutique_demo', d: 33, f: 5, v: 96, e: 'pause' },
  { t: 'Asics Gel-1130 Silver', s: '42', p: 65, n: '133', site: 'ebay', c: 'vendeur_2', d: 1, f: 0, v: 11, e: 'enligne' },
  { t: 'Salomon XT-6 Black', s: '45', p: 110, n: '126', site: 'vinted', c: 'kicks_lab', d: 9, f: 6, v: 87, e: 'brouillon' },
  { t: 'Nike Dunk Low Panda', s: '40', p: 75, n: '119', site: 'vinted', c: 'atelier_sneakers', d: 45, f: 22, v: 410, e: 'enligne' },
  { t: 'Puma Speedcat Red', s: '39', p: 60, n: '134', site: 'leboncoin', c: 'Camille D.', d: 2, f: 1, v: 19, e: 'enligne' },
];
const VEN = [
  { t: 'Nike Air Force 1 Low White', r: 62.4, pays: 'FR', etat: 'aEnv', date: '21 déc.', tr: 'Mondial Relay', suivi: '…4F2K', pret: true, site: 'vinted', c: 'atelier_sneakers' },
  { t: 'Adidas Gazelle Indoor Blue', r: 78.1, pays: 'IT', etat: 'aEnv', date: '22 déc.', tr: 'Vinted Go', suivi: '…9A31', pret: true, site: 'vinted', c: 'kicks_lab' },
  { t: 'New Balance 2002R Grey', r: 104.0, pays: 'DE', etat: 'enRoute', date: '18 déc.', tr: 'DHL', suivi: '…7712', pret: false, site: 'ebay', c: 'vendeur_2' },
  { t: 'Nike Air Max 1 Patta Waves Noise Aqua — taille 42,5 avec boîte', r: 155.0, pays: 'ES', etat: 'enRoute', date: '17 déc.', tr: 'Colissimo', suivi: '…0C8E', pret: false, site: 'vestiaire', c: 'boutique_demo' },
  { t: 'Asics Gel-Kayano 14 Cream', r: 89.0, pays: 'FR', etat: 'livre', date: '15 déc.', tr: 'Relais Colis', suivi: '…K2Q1', pret: false, site: 'leboncoin', c: 'Camille D.' },
  { t: 'Nike Vomero 5 Photon Dust', r: 97.5, pays: 'BE', etat: 'livre', date: '14 déc.', tr: 'Mondial Relay', suivi: '…1Z90', pret: false, site: 'vinted', c: 'atelier_sneakers' },
  { t: 'Converse Chuck 70 Hi Parchment', r: 48.0, pays: 'FR', etat: 'livre', date: '13 déc.', tr: 'Vinted Go', suivi: '…33LM', pret: false, site: 'vinted', c: 'kicks_lab' },
];
const eur = (x, en) => en ? '€' + x.toFixed(x % 1 ? 2 : 0) : (x % 1 ? x.toFixed(2).replace('.', ',') : String(x)) + ' €';

// ── Les trois directions : leurs jetons ───────────────────────────────────────
const DIR = {
  A: { nom: 'A · Ardoise', ligne: 'Gris étagés, héros ardoise→noir, rangée 64 en deux lignes' },
  B: { nom: 'B · Vitrine', ligne: 'La photo d’abord : vignette 72, grille de photos, halo derrière le chiffre' },
  C: { nom: 'C · Registre', ligne: 'Dense et calme : rangée 56, colonnes alignées, filets, aucun aplat' },
};
const css = (clair) => `
*{box-sizing:border-box;margin:0;padding:0}
:root{--fond:${clair ? '#E9EAEE' : '#0B0B0D'};--fond2:${clair ? '#F3F4F6' : '#111114'};--carte:${clair ? '#FFFFFF' : '#17171A'};--carte2:${clair ? '#F6F7F9' : '#1F1F23'};--encre:${clair ? '#16181D' : '#F5F5F7'};--gris:${clair ? '#5E6169' : '#9A9AA2'};--gris3:${clair ? '#8A8D95' : '#6E6E76'};--filet:${clair ? 'rgba(22,24,29,.09)' : 'rgba(255,255,255,.07)'};--ardoise:#3D4B5B;--vert:${clair ? '#0F6B4C' : '#3FD49A'};--puits:${clair ? '#FFFFFF' : '#17171A'};--actif:${clair ? '#16181D' : '#F5F5F7'};--sur-actif:${clair ? '#FFFFFF' : '#0B0B0D'};}
body{background:var(--fond);color:var(--encre);font:400 14px/1.35 Inter,-apple-system,"SF Pro Text",system-ui,sans-serif;-webkit-font-smoothing:antialiased;font-variant-numeric:tabular-nums}
.bd{display:inline-flex;align-items:center;justify-content:center;flex:none;border-radius:30%;background:color-mix(in srgb,var(--encre) 11%,transparent);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--encre) 9%,transparent);color:var(--encre)}
.ph{display:inline-flex;align-items:center;justify-content:center;flex:none;overflow:hidden;box-shadow:inset 0 0 0 .5px rgba(255,255,255,.08)}
.tel{width:390px;height:844px;overflow:hidden;position:relative;background:var(--fond)}
.barre{position:absolute;left:0;right:0;bottom:0;height:84px;padding:8px 10px 0;display:grid;grid-template-columns:repeat(5,1fr);background:color-mix(in srgb,var(--fond) 72%,transparent);backdrop-filter:blur(20px) saturate(180%);border-top:.5px solid var(--filet)}
.barre span{display:flex;flex-direction:column;align-items:center;gap:4px;font:500 10px/12px Inter,system-ui;color:var(--gris3)}
.barre span i{width:24px;height:24px;border-radius:7px;background:currentColor;opacity:.35;display:block}
.barre span.on{color:var(--encre)} .barre span.on i{opacity:1}
.haut{height:54px;display:flex;align-items:flex-end;padding:0 16px 6px;font:600 12px/1 Inter;color:var(--gris)}
.titre{display:flex;align-items:center;justify-content:space-between;padding:6px 16px 10px}
.titre h1{font:700 28px/32px Inter,system-ui;letter-spacing:-.02em}
.ronds{display:flex;gap:8px}.rond{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--carte);color:var(--encre)}
.rail{display:flex;gap:6px;padding:0 16px;margin:0 0 8px;overflow:hidden;align-items:center;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent)}
.puce .bd svg{transform:scale(1.4)}
.puce{height:34px;display:inline-flex;align-items:center;gap:5px;padding:0 11px;border-radius:999px;background:var(--puits);color:var(--gris);font:500 14px/18px Inter;white-space:nowrap;flex:none}
.puce b{font-weight:500;opacity:.72;font-size:13px}.puce.on{background:var(--actif);color:var(--sur-actif)}.puce.on .bd{background:none;box-shadow:none;color:inherit}
.puce .bd{background:none;box-shadow:none;color:inherit}
.grp{margin:0 16px;border-radius:16px;background:var(--carte);overflow:hidden}
.ent{display:flex;justify-content:space-between;align-items:baseline;padding:14px 20px 6px;font:600 13px/16px Inter;color:var(--gris)}
.mono{font-variant-numeric:tabular-nums}
.n{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:20px;padding:0 6px;border-radius:6px;font:700 11px/1 "SF Mono",ui-monospace,Menlo,monospace;letter-spacing:.04em;background:color-mix(in srgb,var(--encre) 8%,transparent);color:var(--encre);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--encre) 16%,transparent)}
.etat{display:inline-flex;align-items:center;gap:5px;font:500 12px/16px Inter;color:var(--gris)}
.etat i{width:6px;height:6px;border-radius:50%;background:var(--gris3)} .etat.vif i{background:var(--encre)} .etat.vif{color:var(--encre)}
.m{display:inline-flex;align-items:center;gap:3px;color:var(--gris);font:400 12px/16px Inter;white-space:nowrap}
.etat,.cartouche{white-space:nowrap;flex:none}
.sep{color:var(--gris3)}
.lbl{font:400 12px/16px Inter;color:var(--gris)}
.plein{height:48px;border-radius:999px;background:var(--actif);color:var(--sur-actif);font:600 15px/48px Inter;text-align:center}
.cartouche{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 7px;border-radius:6px;font:600 11px/1 Inter;background:color-mix(in srgb,var(--encre) 9%,transparent);color:var(--encre)}
`;
const barre = (on, L) => `<div class="barre">${['aujourdhui', 'annonces', 'ventes', 'achats', 'argent'].map((k) => `<span class="${k === on ? 'on' : ''}"><i></i>${L[k]}</span>`).join('')}</div>`;
const tete = (titre, extra = '', comptes = true) => `<div class="haut">9:41</div><div class="titre"><h1>${titre}</h1><div class="ronds">${extra}${comptes ? `<span class="rond" style="position:relative">${I.gens}<b style="position:absolute;right:-2px;top:-2px;min-width:16px;height:16px;border-radius:8px;background:var(--actif);color:var(--sur-actif);font:700 10px/16px Inter;text-align:center">5</b></span>` : ''}<span class="rond">${I.loupe}</span></div></div>`;
const railSites = (L, sites = ['vinted', 'leboncoin', 'vestiaire', 'ebay'], ns = { vinted: 30, leboncoin: 2, vestiaire: 2, ebay: 2 }) => `<div class="rail">${sites.length > 1 ? `<span class="puce on">${L.tous} <b>${Object.values(ns).reduce((a, b) => a + b, 0)}</b></span>` : ''}${sites.map((s) => `<span class="puce${sites.length === 1 ? ' on' : ''}">${badge(s, 18)}<b>${ns[s]}</b></span>`).join('')}</div>`;
const railStatuts = (L, items) => `<div class="rail">${items.map(([l, n], i) => `<span class="puce${i === 0 ? ' on' : ''}">${l} <b>${n}</b></span>`).join('')}</div>`;

// ── Rangées par direction ─────────────────────────────────────────────────────
const ETAT_A = (e, L) => e === 'enligne' ? `<span class="etat vif"><i></i>${L.enLigne}</span>` : e === 'pause' ? `<span class="etat"><i></i>${L === T.en ? 'Paused' : 'En pause'}</span>` : `<span class="etat"><i></i>${L === T.en ? 'Draft' : 'Brouillon'}</span>`;
function rangeeAnnonce(a, i, dir, L, long = false) {
  const titre = long && a.tl ? a.tl : a.t; const compte = long && a.cl ? a.cl : a.c;
  if (dir === 'A') return `<div style="display:flex;gap:12px;align-items:center;height:68px;padding:0 16px 0 14px;border-top:${i ? '.5px solid var(--filet)' : 'none'}">${photo(i, 52, 12)}
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px">
      <div style="display:flex;gap:8px;align-items:baseline"><span style="flex:1;min-width:0;font:500 15px/19px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${titre}</span><span style="font:600 15px/19px Inter">${eur(a.p, L === T.en)}</span></div>
      <div style="display:flex;gap:6px;align-items:center;min-width:0"><span class="n">${a.n}</span>${badge(a.site, 16)}<span class="m" style="min-width:0;overflow:hidden;text-overflow:ellipsis">${a.s} · ${compte}</span><span style="flex:1"></span><span class="m">${I.horloge}${a.d} ${L.j}</span><span class="m">${I.coeur}${a.f}</span><span class="m">${I.oeil}${a.v}</span></div>
    </div></div>`;
  if (dir === 'B') return `<div style="display:flex;gap:14px;align-items:center;height:88px;padding:0 16px 0 12px;border-top:${i ? '.5px solid var(--filet)' : 'none'}">${photo(i, 72, 16)}
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px">
      <div style="display:flex;gap:8px;align-items:baseline"><span style="flex:1;min-width:0;font:600 15px/19px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${titre}</span><span style="font:700 17px/19px Inter">${eur(a.p, L === T.en)}</span></div>
      <div style="display:flex;gap:6px;align-items:center;min-width:0"><span class="n">${a.n}</span>${badge(a.site, 16)}<span class="m">${a.s}</span><span class="sep">·</span>${ETAT_A(a.e, L)}<span style="flex:1"></span><span class="m">${I.coeur}${a.f}</span><span class="m">${I.oeil}${a.v}</span></div>
      <div class="m" style="overflow:hidden;text-overflow:ellipsis">${compte} · ${a.d} ${L.j}</div>
    </div></div>`;
  return `<div style="display:grid;grid-template-columns:40px 1fr 54px 58px;gap:10px;align-items:center;height:58px;padding:0 16px 0 14px;border-top:${i ? '.5px solid var(--filet)' : 'none'}">${photo(i, 40, 9)}
    <div style="min-width:0;display:flex;flex-direction:column;gap:3px"><span style="font:500 14px/18px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${titre}</span><span style="display:flex;gap:6px;align-items:center;min-width:0">${badge(a.site, 14)}<span class="m" style="overflow:hidden;text-overflow:ellipsis">${a.s} · ${compte}</span></span></div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px"><span class="m">${I.coeur}${a.f}</span><span class="m">${I.oeil}${a.v}</span></div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px"><span style="font:600 14px/18px Inter">${eur(a.p, L === T.en)}</span><span class="n">${a.n}</span></div></div>`;
}
const ETAT_V = (v, L) => v.etat === 'aEnv' ? `<span class="etat vif"><i></i>${L.avant === 'by' ? 'Ship by' : 'Avant le'} ${v.date}</span>` : v.etat === 'enRoute' ? `<span class="etat"><i></i>${L.enRoute} · ${v.date}</span>` : `<span class="etat"><i></i>${L.livre} · ${v.date}</span>`;
function rangeeVente(v, i, dir, L) {
  const en = L === T.en;
  const pret = v.pret ? `<span class="cartouche">${I.doc}${L.pret}</span>` : '';
  if (dir === 'A') return `<div style="display:flex;gap:12px;align-items:center;height:68px;padding:0 16px 0 14px;border-top:${i ? '.5px solid var(--filet)' : 'none'}">${photo(i + 3, 52, 12)}
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:4px">
      <div style="display:flex;gap:8px;align-items:baseline"><span style="flex:1;min-width:0;font:500 15px/19px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${v.t}</span><span style="font:600 15px/19px Inter">${eur(v.r, en)}</span></div>
      <div style="display:flex;gap:6px;align-items:center;min-width:0">${badge(v.site, 16)}<span class="m" style="font-weight:600">${DRAPEAU[v.pays]}</span>${ETAT_V(v, L)}<span style="flex:1"></span>${pret || `<span class="m">${I.camion}${v.suivi}</span>`}</div>
    </div></div>`;
  if (dir === 'B') return `<div style="display:flex;gap:14px;align-items:center;height:88px;padding:0 16px 0 12px;border-top:${i ? '.5px solid var(--filet)' : 'none'}">${photo(i + 3, 72, 16)}
    <div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:5px">
      <div style="display:flex;gap:8px;align-items:baseline"><span style="flex:1;min-width:0;font:600 15px/19px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${v.t}</span><span style="font:700 17px/19px Inter">${eur(v.r, en)}</span></div>
      <div style="display:flex;gap:6px;align-items:center">${badge(v.site, 16)}<span class="m" style="font-weight:600">${DRAPEAU[v.pays]}</span>${ETAT_V(v, L)}</div>
      <div style="display:flex;gap:6px;align-items:center"><span class="m">${I.camion}${v.pret ? v.suivi : v.tr + " · " + v.suivi}</span><span style="flex:1"></span>${pret}</div>
    </div></div>`;
  return `<div style="display:grid;grid-template-columns:40px 1fr 74px;gap:10px;align-items:center;height:58px;padding:0 16px 0 14px;border-top:${i ? '.5px solid var(--filet)' : 'none'}">${photo(i + 3, 40, 9)}
    <div style="min-width:0;display:flex;flex-direction:column;gap:3px"><span style="font:500 14px/18px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${v.t}</span><span style="display:flex;gap:6px;align-items:center;min-width:0">${badge(v.site, 14)}<span class="m" style="font-weight:600">${v.pays}</span>${ETAT_V(v, L)}</span></div>
    <div style="display:flex;flex-direction:column;align-items:flex-end;gap:3px"><span style="font:600 14px/18px Inter">${eur(v.r, en)}</span>${v.pret ? `<span class="cartouche">${I.doc}${en ? 'Label' : 'Bordereau'}</span>` : `<span class="m">${v.suivi}</span>`}</div></div>`;
}

// ── Écrans ───────────────────────────────────────────────────────────────────
function heros(dir, L, vide) {
  const nb = vide ? '0' : '4';
  if (dir === 'A') return `<div style="margin:0 16px;border-radius:22px;padding:18px 20px 18px;background:linear-gradient(160deg,#3D4B5B 0%,#1E252E 55%,#0E1116 100%);color:#F5F5F7;position:relative;overflow:hidden;box-shadow:0 12px 32px rgba(0,0,0,.35)">
    <div style="position:absolute;right:-60px;top:-70px;width:220px;height:220px;border-radius:50%;background:radial-gradient(closest-side,rgba(255,255,255,.16),transparent)"></div>
    <div style="font:500 13px/16px Inter;opacity:.72">${L.aEnvoyer}</div><div style="font:700 64px/66px Inter;letter-spacing:-.04em;margin-top:4px">${nb}</div>
    <div style="font:400 13px/18px Inter;opacity:.72">${vide ? L.vide : (L === T.en ? 'first by Dec 21 · 2 labels ready' : 'la 1re avant le 21 déc. · 2 bordereaux prêts')}</div>
    ${vide ? '' : `<div class="plein" style="margin-top:14px;background:#F5F5F7;color:#0B0B0D">${L.imprimer}</div>`}</div>`;
  if (dir === 'B') return `<div style="margin:0 16px;padding:8px 4px 4px;position:relative">
    <div style="position:absolute;left:-20px;top:-30px;width:300px;height:200px;background:radial-gradient(closest-side,rgba(120,140,165,.30),transparent);filter:blur(4px)"></div>
    <div style="position:relative;font:500 13px/16px Inter;color:var(--gris)">${L.aEnvoyer}</div><div style="position:relative;display:flex;align-items:flex-end;gap:14px"><span style="font:700 80px/80px Inter;letter-spacing:-.05em">${nb}</span>
    ${vide ? '' : `<span style="display:flex;margin-bottom:10px">${[0, 1, 2, 3].map((k) => `<span style="margin-left:${k ? -14 : 0}px;transform:rotate(${(k - 1.5) * 5}deg)">${photo(k + 2, 44, 12)}</span>`).join('')}</span>`}</div>
    <div style="position:relative;font:400 13px/18px Inter;color:var(--gris)">${vide ? L.vide : (L === T.en ? 'first by Dec 21' : 'la 1re avant le 21 déc.')}</div>
    ${vide ? '' : `<div class="plein" style="position:relative;margin-top:14px">${L.imprimer}</div>`}</div>`;
  if (vide) return '';
  return `<div style="margin:0 16px;border-radius:16px;background:var(--carte);padding:16px 18px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px">
    ${[[L.aEnvoyer, nb], [L.aRetirer, vide ? '0' : '2'], [L.vendu7, vide ? '—' : (L === T.en ? '€486' : '486 €')]].map(([l, v], k) => `<div style="${k ? 'border-left:.5px solid var(--filet);padding-left:14px' : ''}"><div class="lbl">${l}</div><div style="font:700 28px/34px Inter;letter-spacing:-.02em">${v}</div></div>`).join('')}
    ${vide ? '' : `<div class="plein" style="grid-column:1/-1;margin-top:12px;height:44px;line-height:44px">${L.imprimer}</div>`}</div>`;
}
const RETRAITS = [{ pt: 'Tabac Le Balto', ad: '12 rue Oberkampf, Paris 11', code: '482 917', lim: '23 déc.', tr: 'Mondial Relay', site: 'vinted' }, { pt: 'Carrefour City Parmentier', ad: '58 av. Parmentier, Paris 11', code: 'K7Q-22X', lim: '26 déc.', tr: 'Relais Colis', site: 'leboncoin' }];
function retraits(dir, L) {
  return `<div class="ent"><span>${L.aRetirer} · 2</span><span>${L === T.en ? 'codes' : 'codes'}</span></div><div class="grp">${RETRAITS.map((r, k) => `<div style="display:flex;gap:12px;align-items:center;padding:12px 16px;border-top:${k ? '.5px solid var(--filet)' : 'none'}">
     <span style="width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:${dir === 'A' ? 'linear-gradient(160deg,#3D4B5B,#222a33)' : 'var(--carte2)'};color:${dir === 'A' ? '#F5F5F7' : 'var(--encre)'}">${I.pin}</span>
     <div style="flex:1;min-width:0"><div style="font:500 15px/19px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${r.pt}</div><div class="m" style="gap:6px">${badge(r.site, 14)}${r.tr} · ${L.avant} ${r.lim}</div></div>
     <div style="text-align:right"><div class="lbl">${L.code}</div><div style="font:700 17px/20px 'SF Mono',ui-monospace,Menlo,monospace;letter-spacing:.06em">${r.code}</div></div></div>`).join('')}</div>`;
}
function ecranJour(dir, L, o = {}) {
  const vide = o.vide;
  const tuiles = dir === 'C' ? '' : `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 16px 0">${[[L.vendu7, vide ? '—' : eur(486, L === T.en), vide ? '' : (L === T.en ? '+12 % vs last week' : '+12 % vs sem. passée')], [L.enLigne, vide ? '0' : '36', vide ? '' : (L === T.en ? '4 sites · 5 accounts' : '4 sites · 5 comptes')]].map(([l, v, s], k) => `<div style="border-radius:16px;padding:14px 16px;background:${dir === 'A' ? 'linear-gradient(170deg,var(--carte2),var(--carte))' : 'var(--carte)'};box-shadow:inset 0 .5px 0 rgba(255,255,255,.05)"><div class="lbl">${l}</div><div style="font:700 26px/32px Inter;letter-spacing:-.02em">${v}</div>${s ? `<div style="font:500 12px/16px Inter;color:${k === 0 ? 'var(--vert)' : 'var(--gris)'}">${s}</div>` : ''}</div>`).join('')}</div>`;
  const vid = vide ? `<div style="margin:24px 16px 0;padding:22px;border-radius:16px;background:var(--carte);text-align:center"><svg width="64" height="40" viewBox="0 0 64 40" style="color:var(--gris3)"><path d="M4 30c0-4 2-7 6-8l10-3 8-9c2-2 5-2 7 0l3 4c2 3 6 4 10 4h6c4 0 6 3 6 6v4c0 2-1 3-3 3H7c-2 0-3-1-3-1z" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><div style="font:500 15px/20px Inter;margin-top:8px">${L.videS}</div><div style="margin:12px auto 0;width:200px" class="plein">${L.relier}</div></div>` : '';
  return `<div class="tel">${tete(L.aujourdhui)}${heros(dir, L, vide)}${vide ? vid : tuiles + `<div style="height:8px"></div>` + retraits(dir, L)}${barre('aujourdhui', L)}</div>`;
}
function ecranAnnonces(dir, L, o = {}) {
  const grille = o.grille;
  const sites = o.sites || ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
  const liste = ANN.filter((a) => sites.includes(a.site));
  const ns = Object.fromEntries(sites.map((s) => [s, s === 'vinted' ? 30 : 2]));
  const corps = grille ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:0 16px">${liste.slice(0, 6).map((a, i) => `<div style="border-radius:16px;overflow:hidden;background:var(--carte)"><div style="position:relative">${photo(i, 173, 0).replace('width:173px', 'width:100%')}<span class="n" style="position:absolute;left:8px;top:8px;background:rgba(11,11,13,.62);color:#F5F5F7;box-shadow:none;backdrop-filter:blur(6px)">${a.n}</span><span style="position:absolute;right:8px;top:8px">${badge(a.site, 20).replace('class="bd"', 'class="bd" style0')}</span></div><div style="padding:8px 10px 10px"><div style="display:flex;justify-content:space-between;gap:6px"><span style="flex:1;min-width:0;font:500 13px/17px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${a.t}</span><b style="font:600 13px/17px Inter;white-space:nowrap">${eur(a.p, L === T.en)}</b></div><div style="display:flex;gap:8px;margin-top:3px"><span class="m">${a.s}</span><span class="m">${I.coeur}${a.f}</span><span class="m">${I.oeil}${a.v}</span><span class="m">${a.d} ${L.j}</span></div></div></div>`).join('')}</div>`
    : `<div class="grp">${liste.map((a, i) => rangeeAnnonce(a, i, dir, L, o.long && i === 0)).join('')}</div>`;
  const vue = dir === 'C' ? '' : `<span class="rond">${grille ? I.liste : I.grille}</span>`;
  return `<div class="tel">${tete(L.annonces, vue)}${railSites(L, sites, ns)}${railStatuts(L, [[L.enLigne, 32], [L.brouillons, 3], [L === T.en ? 'Paused' : 'En pause', 1], [L === T.en ? 'Sold' : 'Vendues', 214]])}${corps}${barre('annonces', L)}</div>`;
}
function ecranVentes(dir, L, o = {}) {
  const sites = o.sites || ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
  const ventes = VEN.filter((v) => sites.includes(v.site));
  const env = ventes.filter((v) => v.etat === 'aEnv'), aut = ventes.filter((v) => v.etat !== 'aEnv');
  const bande = `<div style="display:flex;gap:22px;padding:0 20px 10px">${[[L === T.en ? 'Sold · Dec' : 'Vendu · déc.', eur(1284, L === T.en)], [L === T.en ? 'Received' : 'Reçu', eur(1031.4, L === T.en)], [L.aEnvoyer, String(env.length)]].map(([l, v]) => `<div><div class="lbl">${l}</div><div style="font:700 22px/28px Inter;letter-spacing:-.02em">${v}</div></div>`).join('')}</div>`;
  const g = (titre, arr, off) => arr.length ? `<div class="ent"><span>${titre} · ${arr.length}</span></div><div class="grp">${arr.map((v, i) => rangeeVente(v, i + off, dir, L)).join('')}</div>` : '';
  return `<div class="tel">${tete(L.ventes)}${railSites(L, sites, Object.fromEntries(sites.map((s) => [s, s === 'vinted' ? 30 : 2])))}${dir === 'B' ? '' : bande}${railStatuts(L, [[L.enCours, 4], [L.aEnvoyer, env.length], [L.terminees, 188]])}${g(L.aEnvoyer, env, 0)}${g(L === T.en ? 'Ongoing and delivered' : 'En route et livrées', aut, env.length)}${barre('ventes', L)}</div>`;
}
// Ordinateur 1512 : trois volets, la liste en tableau.
function ordi(dir, L) {
  const W = 1512, H = 900;
  const lignes = ANN.map((a, i) => `<tr style="height:${dir === 'B' ? 76 : dir === 'C' ? 48 : 60}px;border-top:.5px solid var(--filet)"><td style="padding-left:16px">${photo(i, dir === 'B' ? 60 : dir === 'C' ? 36 : 44, 10)}</td><td style="font:500 14px/18px Inter">${a.t}<div class="m">${a.s} · ${a.c}</div></td><td>${badge(a.site, 18)}</td><td><span class="n">${a.n}</span></td><td>${ETAT_A(a.e, L)}</td><td class="m">${a.d} ${L.j}</td><td class="m">${I.coeur} ${a.f}</td><td class="m">${I.oeil} ${a.v}</td><td style="text-align:right;padding-right:20px;font:600 14px/18px Inter">${eur(a.p, false)}</td></tr>`).join('');
  return `<div style="width:${W}px;height:${H}px;display:grid;grid-template-columns:220px 1fr 360px;background:var(--fond)">
   <div style="padding:20px 12px;border-right:.5px solid var(--filet)">${['Aujourd’hui', 'Annonces', 'Ventes', 'Achats', 'Argent'].map((k, i) => `<div style="height:36px;display:flex;align-items:center;padding:0 12px;border-radius:10px;font:500 14px Inter;${i === 1 ? 'background:var(--carte);color:var(--encre)' : 'color:var(--gris)'}">${k}</div>`).join('')}</div>
   <div style="padding:20px 24px;overflow:hidden"><div style="display:flex;align-items:center;justify-content:space-between"><h1 style="font:700 26px/32px Inter;letter-spacing:-.02em">Annonces</h1><div style="display:flex;gap:8px;padding:4px;border-radius:999px;background:color-mix(in srgb,var(--carte) 80%,transparent);backdrop-filter:blur(20px)"><span class="rond">${I.loupe}</span>${dir === 'C' ? '' : `<span class="rond">${I.grille}</span>`}</div></div>
   <div class="rail" style="padding:12px 0 6px">${railSites(L).replace('<div class="rail">', '').replace(/<\/div>$/, '')}</div>
   <div style="border-radius:16px;background:var(--carte);overflow:hidden;margin-top:8px"><table style="width:100%;border-collapse:collapse"><thead><tr style="height:36px;text-align:left" class="lbl"><th></th><th style="font-weight:500">Article</th><th style="font-weight:500">Site</th><th style="font-weight:500">N°</th><th style="font-weight:500">État</th><th style="font-weight:500">En ligne</th><th style="font-weight:500">♡</th><th style="font-weight:500">Vues</th><th style="text-align:right;padding-right:20px;font-weight:500">Prix</th></tr></thead><tbody>${lignes}</tbody></table></div></div>
   <div style="padding:20px;border-left:.5px solid var(--filet)">${dir === 'A' ? `<div style="border-radius:22px;height:300px;background:linear-gradient(160deg,#3D4B5B,#0E1116);display:flex;align-items:center;justify-content:center">${photo(0, 200, 20)}</div>` : `<div style="border-radius:16px;overflow:hidden">${photo(0, 320, 16)}</div>`}
     <div style="font:600 18px/24px Inter;margin-top:16px">Nike Air Max 90 Infrared</div><div class="m" style="margin-top:4px;gap:6px">${badge('vinted', 16)} 42 · atelier_sneakers · <span class="n">128</span></div>
     <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:16px">${[['Prix', '85 €'], ['Favoris', '8'], ['Vues', '140']].map(([l, v]) => `<div style="border-radius:12px;background:var(--carte);padding:10px 12px"><div class="lbl">${l}</div><div style="font:700 20px/26px Inter">${v}</div></div>`).join('')}</div></div></div>`;
}

const PAGES = [];
const page = (nom, w, h, html, clair = false) => PAGES.push({ nom, w, h, html: `<!doctype html><html><head><meta charset="utf-8"><style>${css(clair)}</style></head><body>${html}</body></html>` });
for (const d of ['A', 'B', 'C']) {
  page(`${d}-jour`, 390, 844, ecranJour(d, T.fr));
  page(`${d}-annonces`, 390, 844, ecranAnnonces(d, T.fr));
  page(`${d}-ventes`, 390, 844, ecranVentes(d, T.fr));
  page(`${d}-ordi`, 1512, 900, ordi(d, T.fr));
  // Pour tout le monde : vendeur neuf, Leboncoin seul, Vestiaire seul, anglais, clair, titres et pseudos longs.
  page(`${d}-vide`, 390, 844, ecranJour(d, T.fr, { vide: true }));
  page(`${d}-lbc`, 390, 844, ecranAnnonces(d, T.fr, { sites: ['leboncoin'] }));
  page(`${d}-vc`, 390, 844, ecranVentes(d, T.fr, { sites: ['vestiaire'] }));
  page(`${d}-en`, 390, 844, ecranVentes(d, T.en));
  page(`${d}-clair`, 390, 844, ecranAnnonces(d, T.fr, { long: true }), true);
  page(`${d}-clair-jour`, 390, 844, ecranJour(d, T.fr), true);
}
page('B-grille', 390, 844, ecranAnnonces('B', T.fr, { grille: true }));
page('A-grille', 390, 844, ecranAnnonces('A', T.fr, { grille: true }));
page('A-long', 390, 844, ecranAnnonces('A', T.fr, { long: true }));

const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
for (const p of PAGES) {
  const pg = await nav.newPage({ viewport: { width: p.w, height: p.h }, deviceScaleFactor: p.w > 400 ? 1 : 2 });
  await pg.setContent(p.html); await pg.screenshot({ path: `${OUT}/${p.nom}.png` }); await pg.close();
}
await nav.close();
console.log('ok', PAGES.length);
