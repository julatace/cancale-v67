// ════════════════════════════════════════════════════════════════════════════
//  BANC « FICHE DIRECTE » (19 nov. 2026 — docs/passation/2026-11-19-fiche-directe.md)
//
//  Julien, 19 nov. : « les fiches des paires de chaussures : je dois cliquer sur la paire puis cliquer sur les points
//  pour avoir des informations. Ce n'est pas normal, ça doit être beaucoup plus accessible et beaucoup plus simple » ;
//  « l'outil doit être pratique, pas chiant ». Ce banc juge LA RÈGLE, sur l'app rendue, par ses `data-*` (jamais un
//  libellé, jamais une classe de style : il reste vrai quand la fiche change d'habillage — contrat « VRM natif ») :
//    U  UN SEUL TOUCHER : depuis Annonces, Ventes, le Stock, Aujourd'hui et la recherche, toucher la rangée d'un
//       article ouvre LA fiche de CET article (son N°, par identité) — aucune étape intermédiaire ;
//    F  le PREMIER ÉCRAN (390 × 844) porte, sans défiler ni toucher : la photo, le N°, le titre, UNE ligne d'état, les
//       FAITS (prix, achat, bénéfice, taille, date, place — et prix mini, favoris et vues quand ils existent), les
//       sites, le bouton principal ; un fait pas su s'écrit « — » avec sa raison, jamais 0 ;
//    P  rien d'utile seulement derrière « ⋯ » : plus d'onglets, les gestes sont SUR la fiche, tout montant ou toute
//       date de la feuille « ⋯ » est aussi sur la fiche ; à l'ordinateur, aucun « ⋯ » ;
//    S  les valeurs se changent SUR PLACE : toucher « Achat — » ouvre son champ à sa place (la fiche reste ouverte,
//       aucune feuille), Entrée écrit ; « Prix mini » de même ; le prix ouvre « Prix partout » en un toucher ;
//    Q  la qualité : un seul plein, cibles ≥ 44 px, contrastes ≥ 4,5:1 sur le fond rendu, rien ne déborde, aucun mot
//       coupé, la fiche entière ≤ 1,5 écran, un message passager ne couvre ni la barre ni la photo.
//  Base INVENTÉE : `baseFiches()` du banc ecrans-verre-2 (vendue sans achat N°3119, vendue reliée N°3120, en vente
//  sur 2 sites N°3102) + les cas qui cassent : sans photo (N°3103), titre très long et prix à 4 chiffres (N°3104),
//  6 sites (N°3105), tout pas su (N°3106). 390 tactile, 1512 et 1280, clair et sombre.
//  `CAS=3102,3106` `LARGEURS=390` `THEMES=clair` `SHOTS=<dossier>` `DSF=2` · `BANC_DIST=<dist>` (l'arbre d'avant : ROUGE) ·
//  `MUTATION=faits|photo|pleins|onglets|plus|montee` (chacune rougit son contrôle). Un banc ne meurt pas, il rapporte.
//  ── MIS À JOUR LE 1er JANV. 2027 (les exigences restent, les PLACES ont changé) ──
//   · Téléphone : maquette v4 05 (9-10 déc., validée par Julien) — la page porte photo, modèle, « marque · taille · âge », plaque,
//     Prix et Achat, la chaîne, les sites, le plein et « ⋯ » ; Informations et Histoire sont des feuilles, à un toucher sous « ⋯ »
//     (src/natif/ecrans/Fiche.jsx). Le banc les OUVRE et y lit ce qu'il lisait sur la page.
//   · Ordinateur : volet de 560 px à droite, photo de 124 px (26-27 déc., src/natif/refonte-ventes.css §8).
//   · Leboncoin et Vestiaire : plus RIEN à l'écran (30 déc., src/plateformesVisibles.js) — contrôle L1 : la fiche ne les nomme pas.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');

const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const CAS = { 3119: 'vendue sans achat', 3120: 'vendue reliée', 3102: 'en vente sur 2 sites', 3103: 'sans photo', 3104: 'titre très long, 1 250 €', 3105: '6 annonces', 3106: 'tout pas su', 3107: 'Leboncoin seul (site caché)', 3108: 'eBay seul' };
const VOULUS = liste('CAS', Object.keys(CAS).join(','));
const LARGEURS = liste('LARGEURS', '390,1512,1280').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
// (19 nov. soir) Ventes et Aujourd'hui natifs (lots ventes-natif, aujourdhui-propre) : toucher une vente ouvre SON détail de
// vente (colis, versement), d'où la fiche est à un toucher ; ils ne sont plus joués par défaut (`CHEMINS=ventes,journee`).
const CHEMINS = liste('CHEMINS', 'annonces,stock,recherche');
const DSF = Number(process.env.DSF || 1);
const MUT = process.env.MUTATION || '';
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-fiche-directe');
fs.mkdirSync(SHOTS, { recursive: true });
const J = 86400000;
const bilan = { ok: 0, ko: 0 };
const dit = (ok, quoi, detail = '') => { if (ok) bilan.ok++; else bilan.ko++; console.log(`${ok ? '✅' : '❌'} ${quoi}${detail && !ok ? ' — ' + String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 420) : ''}`); return ok; };

// ── La base : celle de la fiche D, plus les cas qui cassent (inventés). ──
function baseDirecte() {
  const b = E.baseFiches();
  const m = b.main[0].data, num = m.vinted_annonce_numeros;
  const uid = b.accounts[0].vinted_user_id;
  const iso = (j) => new Date(Date.now() - j * J).toISOString();
  const photo = (id) => `https://images1.vinted.net/t/${id}/f800/fd.jpeg?s=abc`;
  const lst = b.rows.find((r) => r.id === `harvest_${uid}_listings`);
  const enl = b.rows.find((r) => r.id === `harvest_${uid}_enligne`);
  const lbc = b.rows.find((r) => r.id === 'lbc_listings');
  const enLigne = (id, n, titre, prix, extra = {}, fiche = {}) => {
    lst.data.payload.items.push({ id, title: titre, brand_title: 'Nike', size_title: '', status: 'Bon état', price: { amount: prix, currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false,
      favourite_count: 2, view_count: 30, created_at_ts: iso(20), photo: { url: photo(id), high_resolution: { timestamp: Math.floor((Date.now() - 20 * J) / 1000) } }, ...extra });
    num[id] = { numero: n, num: n, accountId: String(uid), numberedAt: iso(20), title: titre, photo: extra.photo === null ? '' : photo(id), ...fiche };
    if (enl) { enl.data.ids.push(id); enl.data.items.push({ id, title: titre }); }
    m.vinted_used_nums.push(Number(n));
  };
  // SANS PHOTO — ni l'annonce ni la fiche n'en portent.
  enLigne(7699990013, '3103', 'Asics Gel-Kayano 14 argent taille 41', '95.0', { photo: null }, { buyPrice: '50' });
  // TITRE TRÈS LONG, prix à quatre chiffres, prix d'achat à quatre chiffres.
  enLigne(7699990014, '3104', 'Nike Air Jordan 1 Retro High OG Chicago Lost and Found édition anniversaire avec boîte d’origine et lacets de rechange taille 43 1/3', '1250.0', {}, { buyPrice: '1020', min: '1100' });
  // SIX SITES — Vinted et cinq annonces Leboncoin reliées à la main au même N° (comptes différents).
  enLigne(7699990015, '3105', 'New Balance 550 blanc vert taille 42', '70.0', {}, { buyPrice: '30' });
  for (let k = 1; k <= 5; k++) { const id = 2900000100 + k; lbc.data.items[id] = { subject: 'New Balance 550 blanc vert 42', price: 70 + (k === 5 ? 5 : 0), status: 'active', url: `https://www.leboncoin.fr/ad/chaussures/${id}`, account: 'compte_lbc_' + k, accountName: 'boutique_lbc_' + k }; m.vrm_lbc_liens[id] = '3105'; }
  // TOUT PAS SU — un N° dont la fiche existe, sans annonce lue, sans prix d'achat, sans taille, sans place.
  num[7699990016] = { numero: '3106', num: '3106', accountId: String(uid), numberedAt: iso(40), title: 'Sac en toile', photo: '' };
  m.vinted_used_nums.push(3106);
  // (19 nov., Julien : « Vinted n'est pas la plateforme principale des autres ») L'ARTICLE SANS AUCUNE ANNONCE VINTED.
  // LEBONCOIN SEUL — une annonce Leboncoin reliée au N°3107 (lien posé à la main), son prix d'achat posé par N°.
  lbc.data.items[2900000201] = { subject: 'Salomon XT-6 noir taille 43', price: 120, status: 'active', url: 'https://www.leboncoin.fr/ad/chaussures/2900000201', images: [photo('lbc2900000201')], publieeLe: iso(6), stats: { favoris: 3 }, accountName: 'boutique_lbc' };
  m.vrm_lbc_liens[2900000201] = '3107'; m.vinted_buyprice_by_num = { ...(m.vinted_buyprice_by_num || {}), 3107: '60' }; m.vinted_used_nums.push(3107);
  // EBAY SEUL — une annonce eBay dont le SKU désigne le N°3108 (VRM-3108), sans prix d'achat.
  const garder = (id, data) => { const r = b.rows.find((x) => x.id === id); if (r) return r; const n = { id, data }; b.rows.push(n); return n; };
  garder('ebay_comptes', { rev: 1, comptes: [{ cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_ebay', principal: true, deconnecteLe: null }] });
  const eb = garder('ebay_listings', { capturedAt: Date.now(), items: [] }); eb.data.capturedAt = Date.now(); eb.data.items = [...(eb.data.items || []), { itemId: '5550108', sku: 'VRM-3108', price: '140.00', currency: 'EUR', title: 'Asics Gel-Lyte III crème taille 44', depuis: iso(11), photo: photo('eb5550108'), observateurs: 5 }];
  garder('ebay_orders', { orders: [], capturedAt: Date.now() });
  // Aujourd'hui, un SKU « VRM-3108 » ne désigne un N° que si UNE fiche numérotée le porte (`numEbayLu`, la garde d'identité) :
  // la fiche existe (numérotée avant la mise en ligne), sans aucune annonce Vinted lue. Le modèle « à égalité » (branche
  // claude/annonces-a-egalite) portera le N° par l'annonce du site elle-même ; l'entrée de la fiche (`articleFiche`) est la même.
  num[7699990018] = { numero: '3108', num: '3108', accountId: String(uid), numberedAt: iso(40), title: 'Asics Gel-Lyte III crème taille 44', photo: '' };
  m.vinted_used_nums.push(3108);
  // (19 nov. soir) Le carrousel : l'annonce Vinted du N°3102 porte QUATRE photos (la série `photos` lue par Vinted).
  for (const it of lst.data.payload.items) { const f = num[it.id]; if (f && String(f.numero) === '3102') it.photos = [1, 2, 3, 4].map((k) => ({ url: photo(it.id + '-' + k) })); }
  if (enl) enl.data.n = enl.data.ids.length;
  lst.data.nItems = lst.data.payload.items.length; lst.data.payload.pagination = { total_entries: lst.data.payload.items.length };
  // (19 nov., lot stock-etiquetage) Un meuble et trois paires rangées : dans le Stock, la rangée qui ouvre la fiche est celle
  // d'une paire DANS une case (une rangée « À ranger » range, à la demande de Julien). Inventé ; les autres chemins l'ignorent.
  if (!Array.isArray(m.vrm_meubles) || !m.vrm_meubles.length) {
    m.vrm_meubles = [{ id: 'mF', name: 'Étagère', cols: 4, rows: 2 }];
    const nums = Object.values(num).map((x) => String(x && x.numero || '')).filter((n) => /^\d+$/.test(n)).slice(0, 3);
    m.vrm_slots = Object.assign({}, m.vrm_slots || {}); nums.forEach((n, i) => { if (!m.vrm_slots[n]) m.vrm_slots[n] = { m: 'mF', i }; });
  }
  return b;
}

// (1er janv.) La base de CE banc : Leboncoin étant caché, « en vente sur 2 sites » (N°3102) et « 6 annonces » (N°3105) se jouent avec
// eBay (SKU VRM-{n°}). Les annonces Leboncoin restent DANS LES DONNÉES : c'est ainsi qu'on voit si la fiche les nomme (L1).
// `baseDirecte` ne change pas (quatre autres bancs s'en servent).
function baseFiche() {
  const b = baseDirecte(), eb = b.rows.find((r) => r.id === 'ebay_listings');
  const depuis = new Date(Date.now() - 9 * J).toISOString();
  const pose = (itemId, n, title, price) => eb.data.items.push({ itemId, sku: 'VRM-' + n, price, currency: 'EUR', title, depuis, photo: `https://images1.vinted.net/t/eb${itemId}/f800/fd.jpeg?s=abc`, observateurs: 1 });
  pose('5550102', 3102, 'Adidas Samba OG taille 40', '85.00');
  // (19 déc., « stock sans vendus ») Le Stock ne montre que ce qui est CHEZ LUI : les cases portent des articles en ligne (les N°1 à 3 de
  // `baseDirecte`, partis depuis, n'y ont plus de rangée).
  b.main[0].data.vrm_slots = { 3102: { m: 'mF', i: 0 }, 3103: { m: 'mF', i: 1 }, 3104: { m: 'mF', i: 2 } };
  for (let k = 1; k <= 5; k++) pose('555010' + (50 + k), 3105, 'New Balance 550 blanc vert taille 42', '70.00');
  return b;
}
async function ouvrir(nav, W, sombre, url) {
  const o = await P.ouvrir(nav, { W, sombre, b: baseFiche(), url, api: B.apiVolume, dsf: DSF });
  if (W === 1280) await o.pg.setViewportSize({ width: 1280, height: 800 });
  // Le design de la production (allumé par défaut) : le banc ne juge pas « Ancien design ».
  await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await P.pret(o.pg);
  return o;
}
const fermerToasts = (pg) => pg.evaluate(() => { for (const t of document.querySelectorAll('.vrm-toast')) t.click(); }).catch(() => {});
async function muter(pg) {
  // (1er janv.) Posé EN LIGNE : une règle `!important` hors couche perd contre celles de `@layer vrm-natif` — ces mutations ne mordaient plus.
  const force = (sel, prop, val) => pg.evaluate(([sel, prop, val]) => document.querySelectorAll(sel).forEach((e) => e.style.setProperty(prop, val, 'important')), [sel, prop, val]);
  if (MUT === 'faits') await force('[data-fd-faits], [data-v4-case]', 'display', 'none');
  if (MUT === 'photo') await force('[data-fiche-heros], [data-fiche-heros-photo]', 'min-height', '1200px');
  if (MUT === 'pleins') await pg.evaluate(() => { const f = document.querySelector('[data-fiche-paire]'); const t = f && f.querySelector('[data-fd-actions-ouvrir]'); if (t) t.setAttribute('data-fd-plein', ''); });
  if (MUT === 'onglets') await pg.evaluate(() => { const f = document.querySelector('[data-fiche-paire]'); const g = f && f.querySelector('[data-fd-faits], [data-v4-case]'); if (g) { const t = document.createElement('div'); t.setAttribute('role', 'tablist'); t.innerHTML = '<button role="tab">Argent</button>'; g.before(t); g.hidden = true; } });
  // « Choisir une action » rangé derrière un « ⋯ » (caché) : les gestes ne sont plus à un toucher.
  if (MUT === 'plus') await force('[data-fd-actions-ouvrir]', 'display', 'none');
}

// ── La mesure de la fiche, DANS la page. ──
function mesurerFiche() {
  const f = document.querySelector('[data-fiche-paire]');
  if (!f) return null;
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const c = getComputedStyle(e); return r.width > 1 && r.height > 1 && c.visibility !== 'hidden' && c.display !== 'none' && !e.closest('[hidden]'); };
  const R = (e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), b: Math.round(r.bottom), r: Math.round(r.right) }; };
  const boite = R(f);
  const dansEcran = (e) => { if (!vis(e)) return false; const r = e.getBoundingClientRect(); return r.top >= boite.y - 1 && r.bottom <= Math.min(innerHeight, boite.b) + 1; };
  const plus = f.querySelector('[data-fd-plus]');
  const horsPlus = (e) => !(plus && plus.contains(e));
  const faits = [...f.querySelectorAll('[data-fd-fait]')].map((e) => ({ cle: e.getAttribute('data-fd-fait'), su: e.getAttribute('data-fd-fait-su') === '1', porte: e.getAttribute('data-fd-fait-porte') || '', txt: e.innerText.replace(/\s+/g, ' ').trim(), vu: dansEcran(e), ...R(e), bouton: e.tagName === 'BUTTON' }));
  const pleins = [...f.querySelectorAll('[data-fd-plein]')].filter(vis).filter(horsPlus);
  const texte = (e) => (e ? e.innerText.replace(/[  ]/g, ' ') : '');
  const montants = (t) => [...new Set((t.match(/[+−-]?\d[\d ]*(?:,\d+)?\s?€|\b\d{1,2} (?:janv|févr|mars|avr|mai|juin|juil|août|sept|oct|nov|déc)\.?/g) || []).map((x) => x.replace(/\s+/g, ' ').trim()))];
  const page = f.cloneNode(true); page.querySelectorAll('[data-fd-plus]').forEach((x) => x.remove());
  const dPage = document.createElement('div'); dPage.style.cssText = 'position:fixed;left:-9999px;top:0;width:390px'; dPage.append(page); document.body.append(dPage);
  const tPage = texte(page); dPage.remove();
  const sonde = (() => { const z = document.querySelector('.vrm-toasts'); if (!z) return null; const b = document.createElement('div'); b.className = 'vrm-toast';
    b.style.cssText = 'display:flex;align-items:center;gap:10px;padding:12px 16px;max-width:520px;width:100%;box-sizing:border-box;border:1px solid transparent';
    b.innerHTML = '<span class="vrm-toast-icon">i</span><span>24 nouvelles paires numérotées · N°3245, 3246, 3247, 3248, 3249 +19 · à écrire sur leurs rangements</span>'; z.prepend(b);
    const bulles = [...z.children].filter(vis).map(R);
    const zones = [f.querySelector('[data-fd-barre], .n-barre-titre'), f.querySelector('[data-fiche-heros], [data-fd-galerie]')].filter(vis).map(R); b.remove();
    const coupe = (a, c) => a.x < c.r && c.x < a.r && a.y < c.b && c.y < a.b;
    return { place: z.getAttribute('data-toasts-place'), bulles, zones: zones.length, couvre: zones.filter((r) => bulles.some((t) => coupe(t, r))).length }; })();
  const cadre = f.firstElementChild && f.scrollHeight;
  return {
    num: f.getAttribute('data-fiche-paire'), W: innerWidth, H: innerHeight, boite, hauteur: f.scrollHeight, cadre,
    onglets: [...f.querySelectorAll('[role="tab"], [role="tablist"]')].filter(vis).filter((e) => !e.closest('[data-fiche-plus]')).length,
    photo: (() => { const e = f.querySelector('[data-fiche-heros-photo]'); return e ? { ...R(e), vu: dansEcran(e), image: e.getAttribute('data-fiche-heros-photo') === '1', bouton: e.tagName === 'BUTTON' } : null; })(),
    plaque: (() => { const e = f.querySelector('[data-fiche-grand-num]'); return e ? { txt: e.innerText.replace(/\s/g, ''), vu: dansEcran(e) } : null; })(),
    titre: (() => { const e = f.querySelector('[data-fd-titre]'); if (!e) return null; const lh = parseFloat(getComputedStyle(e).lineHeight) || 24; return { vu: dansEcran(e), lignes: Math.round(e.getBoundingClientRect().height / lh), txt: e.innerText.slice(0, 40) }; })(),
    etats: [...f.querySelectorAll('[data-fd-etat]')].filter(vis).map((e) => ({ vu: dansEcran(e), ambre: e.getAttribute('data-fd-ambre') === '1', txt: e.innerText })),
    faits, sites: (() => { const e = f.querySelector('[data-fd-sites]'); return e ? { n: Number(e.getAttribute('data-fd-sites')), annonces: Number(e.getAttribute('data-fd-sites-annonces') || e.getAttribute('data-fd-sites')), vu: dansEcran(e), rangees: [...e.querySelectorAll('[data-fiche-site]')].filter(vis).length, pasLus: (e.querySelector('[data-fd-sites-pas-lus]') || { getAttribute: () => '' }).getAttribute('data-fd-sites-pas-lus'), ...R(e) } : null; })(),
    // (21 nov., fiche-sites) une rangée par site : les rangées « pas publiée » / « pas lu » ne sont pas des annonces.
    sitesTous: [...f.querySelectorAll('[data-fiche-site]')].filter(vis).map((x) => x.getAttribute('data-fiche-site') + ':' + x.getAttribute('data-fiche-site-etat')),
    sitesListe: [...f.querySelectorAll('[data-fiche-site]')].filter(vis).filter((x) => !/^(pas-publiee|pas-su|retiree)$/.test(x.getAttribute('data-fiche-site-etat'))).map((x) => x.getAttribute('data-fiche-site') + ':' + x.getAttribute('data-fiche-site-etat')),
    texte: (() => { const c = f.cloneNode(true); c.querySelectorAll('[data-fd-plus], [data-fiche-plus]').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' '); })(),
    // (21 nov., fiche-sites — choix 5 de Julien) « Sur les sites » nomme les QUATRE sites (Vinted « Pas publiée » compris) :
    // A3 juge le reste de la fiche (aucun « relie à Vinted »).
    // (23 nov., revue UX #11/#12) vues et favoris lus dans « Sur les sites » (une colonne chacun) ; le prix d'achat en LIGNE d'Informations.
    sitesVF: [...f.querySelectorAll('[data-fiche-site]')].filter(vis).map((x) => ({ vues: ((x.querySelector('.nf-c-vues') || {}).innerText || '').replace(/\D/g, ''), fav: ((x.querySelector('.nf-c-fav') || {}).innerText || '').replace(/\D/g, '') })),
    interetInfos: !!f.querySelector('[data-nf-infos] [data-fd-fait="interet"]'), achatInfos: !!f.querySelector('[data-nf-infos] [data-nf-ligne-prix="achat"] [data-fd-fait="achat"]'),
    achatPastille: !!f.querySelector('.nf-pastilles [data-fd-fait="achat"], .nf-pastilles [data-fd-fait="mini"]'),
    texteHorsSites: (() => { const c = f.cloneNode(true); c.querySelectorAll('[data-fd-plus], [data-fiche-plus], [data-fd-sites]').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' '); })(),
    sous: ((f.querySelector('[data-fd-v4-sous]') || {}).innerText || '').trim(), titreEntier: ((f.querySelector('[data-fd-titre]') || {}).innerText || '').replace(/\s+/g, ' ').trim(),
    chaine: (() => { const c = f.querySelector('ol.cl'); if (!c) return null; const t = (k) => { const e = c.querySelector(k); return { txt: e ? e.innerText.replace(/\s/g, '') : '', vu: dansEcran(e) }; }; return { achat: t('[data-cl-moment="achat"] .cl-prix'), vente: t('[data-cl-moment="vente"] .cl-prix'), gain: t('.cl-gain') }; })(),
    etatSite: (() => { const e = [...f.querySelectorAll('[data-fiche-site]')].find((x) => !/^(pas-publiee|pas-su|retiree)$/.test(x.getAttribute('data-fiche-site-etat'))); if (!e) return null; const p = f.querySelector('[data-fd-pouce]'), k = e.getBoundingClientRect(); return { etat: e.getAttribute('data-fiche-site-etat'), bas: Math.round(k.bottom), limite: Math.round(p ? p.getBoundingClientRect().top : innerHeight) }; })(),
    pleins: pleins.map((b) => ({ txt: b.innerText.trim(), vu: dansEcran(b), ...R(b) })),
    action: (f.querySelector('[data-fd-action]') || { getAttribute: () => '' }).getAttribute('data-fd-action'),
    tuiles: [...f.querySelectorAll('[data-fd-tuile]')].map((t) => ({ k: t.getAttribute('data-fd-tuile'), page: horsPlus(t) && vis(t), h: Math.round(t.getBoundingClientRect().height) })),
    histoire: (() => { const e = f.querySelector('[data-fd-histoire]'); return e ? { etat: e.getAttribute('data-fd-histoire'), vues: [...e.querySelectorAll('[data-fiche-hist-etape]')].filter(vis).map((x) => x.getAttribute('data-fiche-hist-etape')), total: Number((e.querySelector('[data-fiche-hist]') || { getAttribute: () => 0 }).getAttribute('data-fiche-hist')), toutVoir: !!e.querySelector('[data-fd-tout-voir]') } : null; })(),
    plusOuvrir: [...f.querySelectorAll('[data-fd-plus-ouvrir]')].filter(vis).length,
    actionsOuvrir: (() => { const e = f.querySelector('[data-fd-actions-ouvrir]'); return e ? { vu: dansEcran(e), h: Math.round(e.getBoundingClientRect().height) } : null; })(),
    plusSeul: plus ? montants(texte(plus)).filter((x) => !tPage.replace(/\s+/g, ' ').includes(x)) : [],
    zeros: faits.filter((x) => !x.su && /(^|\s)[+−-]?0(,00)?\s?€/.test(x.txt)).map((x) => x.cle),
    deborde: document.scrollingElement.scrollWidth - innerWidth,
    hors: [...f.querySelectorAll('*')].filter(vis).filter((e) => !e.closest('[data-fiche-messages]')).filter((e) => { const r = e.getBoundingClientRect(); if (r.right <= boite.r + 1 && r.left >= boite.x - 1) return false; for (let a = e.parentElement; a && a !== f; a = a.parentElement) { const c = getComputedStyle(a); if (/auto|scroll|hidden|clip/.test(c.overflowX)) return false; } return true; }).map((e) => (e.className || e.tagName) + ' « ' + (e.innerText || '').slice(0, 20) + ' »').slice(0, 4),
    rognes: [...f.querySelectorAll('*')].filter(vis).filter((e) => e.children.length === 0 && (e.innerText || '').trim().length > 1 && e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(getComputedStyle(e).overflowX) && getComputedStyle(e).textOverflow !== 'ellipsis').map((e) => (e.innerText || '').slice(0, 24)).slice(0, 4),
    toast: sonde,
  };
}

// (10 déc., maquette v4 05) AU TÉLÉPHONE : « ⋯ » → Informations, « ⋯ » → Histoire (puis « Tout voir » → « Par étape »). Chaque feuille
// s'ouvre par un VRAI toucher, se lit, se ferme (Échap) — et la fiche est toujours là.
async function feuille(pg, quoi, dossier) {
  const F = `[data-fd-v4-feuille="${quoi}"]`;
  await pg.locator('[data-fiche-paire] [data-fd-v4-plus]:visible').first().tap({ timeout: 6000 });
  await pg.locator(`[data-fd-v4-${quoi}]:visible`).first().tap({ timeout: 6000 });
  await pg.waitForSelector(F + (quoi === 'infos' ? ' [data-nf-infos]' : ' [data-fd-histoire]'), { timeout: 6000 });
  await pg.waitForTimeout(500);
  const lue = () => pg.evaluate((F) => {
    const e = document.querySelector(F); const vis = (x) => !!x && x.getClientRects().length > 0; if (!e) return null;
    const h = e.querySelector('[data-fiche-hist]');
    return { texte: e.innerText.replace(/\s+/g, ' '), achatLigne: !!e.querySelector('[data-nf-ligne-prix="achat"] [data-fd-fait="achat"]'), interet: !!e.querySelector('[data-fd-fait="interet"]'),
      faits: [...e.querySelectorAll('[data-fd-fait]')].filter(vis).map((x) => ({ cle: x.getAttribute('data-fd-fait'), su: x.getAttribute('data-fd-fait-su') === '1', porte: x.getAttribute('data-fd-fait-porte') || '', txt: x.innerText.replace(/\s+/g, ' ').trim() })),
      vues: [...e.querySelectorAll('[data-fiche-hist-etape]')].filter(vis).map((x) => x.getAttribute('data-fiche-hist-etape')), total: Number(h ? h.getAttribute('data-fiche-hist') : 0), toutVoir: !!e.querySelector('[data-fd-tout-voir]'),
      etapes: Object.fromEntries([...e.querySelectorAll('[data-fiche-etape]')].map((x) => [x.getAttribute('data-fiche-etape'), x.innerText.replace(/\s+/g, ' ')])) };
  }, F);
  const r = await lue();
  if (quoi === 'histoire') {
    await pg.locator(F + ' [data-fd-tout-voir]').first().tap({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(400);
    await pg.locator(F + ' [data-fiche-vue-choix="etapes"]').first().tap({ timeout: 4000 }).catch(() => {}); await pg.waitForTimeout(400);
    const d = await lue(); if (d) { r.etapes = d.etapes; r.texte += ' ' + d.texte; }
  }
  if (dossier) await pg.screenshot({ path: dossier });
  for (let i = 0; i < 2 && await pg.locator(F).count(); i++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(600); }
  return r;
}
// La taille de chaque article, telle que son annonce la dit (`baseDirecte`).
const TAILLES = { 3119: '36', 3120: '37', 3102: '40', 3103: '41', 3104: '43 1/3', 3105: '42', 3107: '43', 3108: '44' };
const CACHES = /leboncoin|\blbc\b|vestiaire/i;

function jugerFiche(m, n, suf, tel) {
  if (!dit(!!m && m.num === n, `F0 ${suf} : la fiche du N°${n} est rendue`, m && m.num)) return;
  const cles = m.faits.map((x) => x.cle);
  const I = tel ? m.infos : null, H = tel ? m.hist : null;   // les deux feuilles du téléphone
  if (tel && !dit(!!I && !!H && m.reste === true, `V ${suf} : « ⋯ » ouvre Informations et Histoire, et la fiche est toujours là après`, { infos: !!I, histoire: !!H, reste: m.reste, err: m.errFeuilles })) return;
  if (tel) m.histoire = { vues: H.vues, total: H.total, toutVoir: H.toutVoir };
  const faitsInfos = tel ? I.faits : m.faits;
  const il = (k) => (k === 'mini' || k === 'place' ? null : m.faits.find((x) => x.cle === k)) || faitsInfos.find((x) => x.cle === k);
  const annonces = m.sitesListe.filter((x) => !/^(leboncoin|vestiaire):/.test(x));   // les annonces des sites OUVERTS
  const gain = m.chaine && /\d/.test(m.chaine.gain.txt) ? m.chaine.gain : null;
  // (19 nov. soir — Julien : « c'est de la merde la fiche de la paire » ⇒ fiche PRODUIT, photo en grand.) Au premier écran :
  // la photo, le N°, le titre, l'état, le PRIX et ses pastilles (mini, achat, bénéfice), le plein et « Choisir une action ».
  // Le reste (taille, place, favoris, sites, histoire) en un défilement : avant 1,5 écran.
  const benef = cles.includes('si-vendue') ? 'si-vendue' : 'benefice';
  const essentiels = ['prix', 'achat', benef].concat(cles.includes('mini') ? ['mini'] : []);
  const attendus = essentiels.concat(['taille', 'quand', 'place']);
  dit(m.onglets === 0, `P1 ${suf} : plus d'onglets (Argent · Sites · Histoire) — tout est sur la fiche`, String(m.onglets));
  if (tel) {
    const t = m.titreEntier + ' ' + m.sous, T = TAILLES[n];
    dit(il('prix') && il('achat') && il('place'), `F1 ${suf} : prix, achat et place sont là`, m.faits.concat(I.faits).map((x) => x.cle).join());
    dit(T ? new RegExp('(^|\\D)' + T.replace(/[/]/g, '.') + '($|\\D)').test(t) : il('taille') && !il('taille').su, `F1 ${suf} : sa taille (${T || 'pas dite'}) se lit sous le titre (sinon « pas dite » dans Informations)`, t);
    dit(/^(3119|3120)$/.test(n) ? H.vues.includes('vendue') : /\d+ jours?/.test(m.sous) || (/^(3103|3106)$/.test(n) && il('quand') && !il('quand').su && /— \S+ \S+/.test(il('quand').txt)), `F1 ${suf} : depuis quand (jours en ligne sous le titre, la vente dans l'histoire, sinon « — » et sa raison)`, { sous: m.sous, h: H.vues.join(), q: il('quand') });
    if (n !== '3106' && n !== '3108' && n !== '3119') dit(!!gain || /\+\d[\d\s]*(,\d\d)?\s?€/.test(H.etapes.benefice || '') || I.faits.some((x) => /benefice|si-vendue/.test(x.cle) && x.su), `F1 ${suf} : le bénéfice (prévu quand il n'est pas vendu) se lit quelque part sur la fiche`, { chaine: m.chaine, etape: H.etapes.benefice, infos: I.faits.map((x) => x.cle).join() });
    dit(['prix', 'achat'].every((k) => m.faits.find((x) => x.cle === k && x.vu)) && (n !== '3120' || (gain && gain.vu)), `F2 ${suf} : Prix et Achat${n === '3120' ? ', et le bénéfice,' : ''} au premier écran, sans défiler ni toucher`, { f: m.faits.map((x) => `${x.cle}@${x.y}`).join(' '), gain });
  } else {
    dit(attendus.every((k) => il(k)), `F1 ${suf} : les faits attendus sont là (${cles.join(', ')})`, attendus.filter((k) => !il(k)).join(','));
    // (26 déc.) L'achat est au premier écran par sa ligne d'Informations OU par la chaîne « Achat → Annonce → Vente » (le même montant).
    const vu = (k) => il(k) && (il(k).vu || (k === 'achat' && !!m.chaine && m.chaine.achat.vu && m.chaine.achat.txt === il(k).txt.replace(/\s/g, '')));
    dit(essentiels.every(vu), `F2 ${suf} : le prix et ses pastilles (${essentiels.join(', ')}) au premier écran, sans défiler ni toucher`, { f: m.faits.filter((x) => essentiels.includes(x.cle) && !x.vu).map((x) => `${x.cle}@${x.y}-${x.b}`).join(' '), chaine: m.chaine });
  }
  dit(m.faits.every((x) => x.b <= m.H * 1.5 + 1), `F2 ${suf} : chaque autre fait avant 1,5 écran`, m.faits.filter((x) => x.b > m.H * 1.5).map((x) => `${x.cle}@${x.b}`).join(' '));
  dit(!!m.photo && m.photo.vu && !!m.plaque && m.plaque.vu && new RegExp((tel ? '^(N°)?' : '^N°') + n + '$').test(m.plaque.txt) && !!m.titre && m.titre.vu, `F3 ${suf} : en-tête produit — photo, N°, titre`, { photo: m.photo, plaque: m.plaque, titre: m.titre });
  // (maquette v4 05) Au téléphone, l'état est celui de la rangée du site (« En ligne », « Vendue ») ; une vente reliée le dit par sa chaîne.
  if (!tel) dit(m.etats.filter((e) => /\S/.test(e.txt)).length >= 1 && m.etats.every((e) => e.vu), `F3 ${suf} : l'état est au premier écran`, m.etats);
  else if (n !== '3106' && n !== '3107') dit((!!m.chaine && m.chaine.vente.vu && /\d/.test(m.chaine.vente.txt)) || (!!m.etatSite && m.etatSite.bas <= m.etatSite.limite + 1), `F3 ${suf} : l'état (en ligne, vendue) est au premier écran, au-dessus des boutons`, m.etatSite);
  if (tel) dit(!!m.photo && m.photo.w >= m.W - 1 && (m.photo.image ? m.photo.h >= Math.min(m.W, m.H * 0.33) - 1 : m.photo.h >= m.W * 0.5), `F3 ${suf} : la photo en grand — toute la largeur, carrée (${m.photo && m.photo.w} × ${m.photo && m.photo.h})`);
  if (n !== '3106') dit(!!m.sites && m.sites.rangees === m.sites.n && m.sites.n >= 1 && m.sites.y <= m.H * 1.5, `F4 ${suf} : les sites (${m.sites && m.sites.n}) en tableau, une rangée par site, avant 1,5 écran`, m.sites);
  if (n === '3105') dit(!!m.sites && annonces.length === 6, `F4 ${suf} : six annonces, six rangées`, m.sitesListe);
  // (30 déc., Julien : « rien de visuellement présent » — src/plateformesVisibles.js) Leboncoin et Vestiaire : ni rangée, ni nom, nulle part.
  const toutTexte = m.texte + (tel ? ' ' + I.texte + ' ' + H.texte : '') + ' ' + m.sitesListe.join(' ') + ' ' + (m.sitesTous || []).join(' ');
  dit(!CACHES.test(toutTexte), `L1 ${suf} : la fiche ne nomme ni Leboncoin ni Vestiaire (sites cachés depuis le 30 déc.)`, [...new Set(toutTexte.match(/.{0,18}(leboncoin|\blbc\b|vestiaire).{0,24}/gi) || [])].slice(0, 5).join(' ¦ '));
  if (m.action) dit(m.pleins.length === 1 && m.pleins[0].vu, `F5 ${suf} : le bouton principal (« ${m.pleins[0] && m.pleins[0].txt} ») est au premier écran`, m.pleins);
  dit(m.pleins.length <= 1, `Q1 ${suf} : un seul plein`, m.pleins.map((x) => x.txt).join(' | '));
  // Un fait pas su : « Ajouter » (ou « Relier ») quand il se corrige — c'est la porte ; sinon « — » et sa raison. Jamais 0.
  // (23 nov., revue UX #11) La porte d'un prix (achat, mini) est un CHAMP vide « — € » posé dans Informations : il se tape sur place.
  // Au téléphone, la case Prix / Achat vide n'écrit que « — » (jamais un 0) ; la raison ou la porte est dans Informations.
  const pasSus = (tel ? I.faits : m.faits).filter((x) => !x.su);
  const zerosInfos = tel ? I.faits.filter((x) => !x.su && /(^|\s)[+−-]?0(,00)?\s?€/.test(x.txt)) : [];
  dit(!zerosInfos.length, `F6 ${suf} : aucun « 0 € » pour un fait pas su`, zerosInfos.map((x) => x.txt).join());
  dit(pasSus.every((x) => (x.porte ? /Ajouter|Relier/.test(x.txt) || ((x.porte === 'achat' || x.porte === 'mini') && /^—\s?€$/.test(x.txt)) : /—/.test(x.txt) && x.txt.replace(/—/g, '').trim().split(' ').length >= 2)) && !m.zeros.length && !(tel && m.faits.some((x) => !x.su && !/^—\s/.test(x.txt))), `F6 ${suf} : un fait pas su dit « Ajouter » (s'il se corrige) ou « — » et sa raison, jamais 0`, pasSus.map((x) => x.txt).join(' | '));
  dit(!!m.actionsOuvrir && m.actionsOuvrir.vu, `P2 ${suf} : « Choisir une action » est au premier écran (les gestes à un toucher)`, m.actionsOuvrir);
  dit(!m.plusSeul.length, `P3 ${suf} : aucun montant ni date seulement derrière « ⋯ »`, m.plusSeul.join(' | '));
  dit(m.plusOuvrir === 0, `P4 ${suf} : aucun menu « ⋯ »`, String(m.plusOuvrir));
  dit(!!m.histoire && m.histoire.vues.length <= 6 && (m.histoire.total <= 6 || (m.histoire.vues.length === 6 && m.histoire.toutVoir)), `F7 ${suf} : (1er déc., lot frise) l'histoire repliée à ses 6 étapes les plus récentes (${m.histoire && m.histoire.vues.join(' → ')}) et « Tout voir »`, m.histoire);
  // 2 écrans au plus ; chaque site au-delà de deux est une rangée d'information de plus (≈ 56 px), jamais cachée (F4).
  const plafond = Math.round(m.H * 2 + 56 * Math.max(0, ((m.sites && m.sites.n) || 0) - 2));
  if (tel) dit(m.hauteur <= plafond + 1, `Q2 ${suf} : la fiche entière tient sur 2 écrans${plafond > m.H * 2 ? ' (+ une rangée par site au-delà de deux)' : ''} (${m.hauteur} px ≤ ${plafond})`);
  dit(m.deborde <= 1 && !m.hors.length && !m.rognes.length, `Q3 ${suf} : rien ne déborde, aucun texte rogné`, { page: m.deborde, hors: m.hors, rognes: m.rognes });
  if (tel) dit(!!m.toast && m.toast.zones >= 2 && m.toast.couvre === 0, `Q4 ${suf} : un message passager ne couvre ni la barre ni la photo de la fiche`, m.toast);
  if (n === '3119') dit(il('achat') && !il('achat').su && il('achat').porte && (tel ? /^Bénéfice\b/i.test(H.etapes.benefice || '') && !/\d\s?€/.test(H.etapes.benefice) && H.etapes.benefice.replace(/bénéfice|—/gi, '').trim().split(' ').length >= 2 : il('benefice') && !il('benefice').su), `F8 ${suf} : vendue sans achat — « Achat — » est la porte, le bénéfice dit « — » et pourquoi`, m.faits.map((x) => x.txt).join(' | ') + (tel ? ' / ' + H.etapes.benefice : ''));
  if (n === '3120') dit((tel || (il('benefice') && il('benefice').su && /\+58(,00)?\s?€/.test(il('benefice').txt))) && !!gain && /\+58(,00)?€/.test(gain.txt) && !/au moins/i.test(m.texte + (tel ? H.texte : '')) && m.action === 'bordereau', `F8 ${suf} : vendue reliée — bénéfice +58 €, jamais « au moins », plein « bordereau »`, { b: il('benefice'), gain, a: m.action });
  // (23 nov., revue UX #12) vues et favoris dits UNE fois : dans « Sur les sites », plus dans Informations.
  if (m.sites) dit(!(tel ? I.interet : m.interetInfos) && m.sitesVF.length > 0, `R12 ${suf} : vues et favoris une seule fois (tableau « Sur les sites »), pas dans Informations`, { infos: m.interetInfos, sites: m.sitesVF });
  dit((tel ? I.achatLigne : m.achatInfos) && !m.achatPastille, `R11 ${suf} : le prix d'achat est une vraie ligne d'Informations (plus une puce à côté du prix)`, { ligne: m.achatInfos, puce: m.achatPastille });
  if (n === '3102') dit(m.action === 'baisser' && il('mini') && (tel ? /\b4 favoris/.test(H.etapes.favoris || '') && /\b61 vues/.test(H.etapes.favoris || '') : m.sitesVF.some((x) => x.vues === '61') && m.sitesVF.some((x) => x.fav === '4')) && [...annonces].sort().join() === 'ebay:en-ligne,vinted:en-ligne', `F8 ${suf} : en vente sur 2 sites — prix mini, favoris · vues (4 · 61), plein « baisser »`, { a: m.action, f: cles, mini: !!il('mini'), annonces, fav: tel ? H.etapes.favoris : m.sitesVF });
  if (n === '3104') dit(il('prix') && /1\s?250(,00)?\s?€/.test(il('prix').txt) && il('achat') && /1\s?020(,00)?\s?€/.test(il('achat').txt), `F8 ${suf} : prix à quatre chiffres écrits en entier`, m.faits.map((x) => x.txt).join(' | '));
  if (n === '3103') dit(!!m.photo && !m.photo.image && m.photo.vu, `F8 ${suf} : sans photo — la place de la photo reste (une image dessinée), rien ne saute`, m.photo);
  if (n === '3107' || n === '3108') {
    const site = n === '3107' ? 'leboncoin' : 'ebay';
    dit(!!m.titre && !/jamais servi|sans titre/i.test(m.titre.txt) && m.titre.txt.trim().length > 6 && !!m.photo && m.photo.image, `A1 ${suf} : l'article a SON titre et SA photo (ceux de son annonce ${site})`, { t: m.titre, p: m.photo });
    // (30 déc.) L'article connu par Leboncoin seul garde son prix et ses jours ; son site, lui, ne se nomme plus (L1).
    dit(il('prix') && il('prix').su && (tel ? /\d+ jours?/.test(m.sous) : il('quand') && il('quand').su) && (n === '3107' ? annonces.length === 0 : annonces.join() === 'ebay:en-ligne'), `A2 ${suf} : prix, jours en ligne${n === '3108' ? ' et site' : ''} lus sur son annonce — rien de vide`, { f: m.faits.map((x) => x.txt), sous: m.sous, s: m.sitesListe });
    dit(!/vinted/i.test(m.texteHorsSites), `A3 ${suf} : rien ne dit « Vinted » hors « Sur les sites » (ni « relie à Vinted »)`, (m.texteHorsSites.match(/.{0,30}vinted.{0,30}/i) || [''])[0]);
    dit(!!m.actionsOuvrir && m.actionsOuvrir.vu && m.pleins.length === 1, `A4 ${suf} : « Choisir une action » et UN bouton principal`, m.pleins);
    if (n === '3107') dit(il('achat') && il('achat').su && /60(,00)?\s?€/.test(il('achat').txt) && (tel || (il('si-vendue') && il('si-vendue').su)), `A5 ${suf} : achat 60 € (posé par N°)${tel ? '' : ', bénéfice prévu'}`, m.faits.map((x) => x.txt).join(' | '));
    if (n === '3108') dit(il('achat') && !il('achat').su && il('achat').porte === 'achat', `A5 ${suf} : « Achat — » se tape sur place, sans annonce Vinted`, il('achat'));
  }
  if (n === '3106') dit(new Set(m.faits.concat(tel ? I.faits : []).filter((x) => !x.su).map((x) => x.cle)).size >= 5, `F8 ${suf} : tout pas su — cinq faits au moins disent « — »`, m.faits.map((x) => x.txt).join(' | '));
}

// Une cible dont la zone de toucher dépasse le dessin (`::before { inset: -8px -4px }`, src/natif/relie.css) se juge à ce que le doigt
// ou la souris ATTEINT : on touche au-dessus et au-dessous du dessin, à la hauteur minimale. Ne vaut que pour « ✓ Relié ».
async function vraimentPetites(pg, cibles, min) {
  if (!cibles.some((c) => /vrm-relie\[/.test(c.quoi))) return cibles;
  const ok = await pg.evaluate((min) => [...document.querySelectorAll('[data-fiche-paire] button.vrm-relie')].filter((e) => e.getClientRects().length).every((e) => { e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return [-min / 2 + 1, min / 2 - 1].every((d) => { const t = document.elementFromPoint(x, y + d); return !!t && e.contains(t); }); }), min);
  return ok ? cibles.filter((c) => !/vrm-relie\[/.test(c.quoi)) : cibles;
}

async function ouvrirParNum(pg, n) {
  await pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: x })), n);
  await pg.waitForSelector(`[data-fiche-paire="${n}"]`, { timeout: 12000 }).catch(() => {});
  await pg.waitForSelector(`[data-fiche-paire="${n}"][data-n-etat="ouverte"], [data-fiche-paire="${n}"]:not([data-n-etat])`, { timeout: 4000 }).catch(() => {});
  await pg.waitForFunction(() => !document.querySelector('[data-fd-propose="lecture"], [data-fiche-lecture-en-cours="1"]'), null, { timeout: 12000 }).catch(() => {});
  await pg.waitForTimeout(1300);
}

// U — UN SEUL TOUCHER depuis chaque liste.
async function unToucher(nav, chemin, W, sombre) {
  const suf = `${chemin}-${W}-${sombre ? 'sombre' : 'clair'}`;
  const url = { annonces: '/?tab=annonces', ventes: '/?tab=ventes', stock: '/?tab=garage', journee: '/?tab=journee', recherche: '/?tab=journee' }[chemin];
  let o;
  try {
    o = await ouvrir(nav, W, sombre, url);
    const pg = o.pg;
    await pg.waitForTimeout(2200); await fermerToasts(pg);
    if (chemin === 'recherche') { await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-article', { detail: '3102' }))); await pg.waitForSelector('[data-tout-annonce]', { timeout: 12000 }).catch(() => {}); await pg.waitForTimeout(600); }
    // (19 nov., lot stock-etiquetage) Le Stock s'ouvre sur ses meubles, et le toucher d'une rangée « À ranger » RANGE (Julien) :
    // la rangée qui ouvre la fiche est celle des paires déjà dans une case (segment « Paires »).
    // (26 déc.) Au téléphone, le Stock montre ses meubles dessinés : toucher la CASE ouvre la fiche de l'article qui y est.
    if (chemin === 'stock') { const seg = pg.locator('[data-sr-segment] .n-segmente-choix:visible').last(); if (await seg.count()) await seg.click({ timeout: 5000 }).catch(() => {});
      await pg.waitForSelector('[data-sr-ligne][data-fl-num], [data-v4st-case]', { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(700); }
    // Annonces natives (une liste pour tous les sites) : la rangée porte `data-eg-numero` ; les autres listes `data-fl-num`.
    const sel = chemin === 'recherche' ? '[data-tout-annonce]' : '[data-fiche-ligne][data-fl-num], [data-sr-ligne][data-fl-num], [data-v4st-case], [data-eg-article]:not([data-eg-numero=""]), [data-tt-ligne]';
    await pg.waitForSelector(sel, { timeout: 20000, state: 'attached' }).catch(() => {}); await pg.waitForTimeout(600);
    // La rangée VISIBLE (celle qu'un doigt atteint) et le N° qu'elle porte, par identité.
    const chercher = ([sel, rech]) => { for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(); if (r.width < 40 || r.height < 30 || r.top < 110 || r.bottom > innerHeight - 110) continue;
      // (11 nov., Julien : « quand je clique sur les photos, je ne veux pas voir la loupe mais la photo en plus grand ») La PHOTO s'ouvre en
      // grand ; le reste de la rangée ouvre la fiche. On touche donc hors de la photo et hors de ses petits boutons (N°, « ⋯ »).
      const x = Math.min(innerWidth - 8, r.left + Math.min(r.width * 0.5, 190)); let y = 0;
      for (const part of [0.5, 0.94, 0.9, 0.85]) { const yy = r.top + r.height * part, t = document.elementFromPoint(x, yy); const b = t && t.closest('button, a, [role="button"]'); if (t && e.contains(t) && (e.matches('[data-v4st-case]') || !t.closest('img, [data-vrm-vignette], .n-ad-photo')) && (!b || b === e || b.contains(e) || b.getBoundingClientRect().width > r.width * 0.6)) { y = yy; break; } }
      if (!y) continue;
      const porte = e.matches('[data-tt-ligne]') ? e.querySelector('[data-inv-n]:not([data-inv-n=""])') : null;
      const num = rech ? '3102' : e.matches('[data-v4st-case]') ? (/^\s*(\d+)\b/.exec(e.innerText) || [])[1] : (e.getAttribute('data-fl-num') || e.getAttribute('data-eg-numero') || (porte && porte.getAttribute('data-inv-n')) || ''); if (!num || num.includes(',')) continue; return { x, y, num }; } return null; };
    let cible = await pg.evaluate(chercher, [sel, chemin === 'recherche']);
    // À l'ordinateur, une liste peut commencer plus bas que le premier écran : on défile jusqu'à sa première rangée (comme lui).
    if (!cible) { await pg.evaluate((sel) => { const e = [...document.querySelectorAll(sel)].find((x) => x.getClientRects().length); if (e) e.scrollIntoView({ block: 'center' }); }, sel); await pg.waitForTimeout(700); cible = await pg.evaluate(chercher, [sel, chemin === 'recherche']); }
    if (!cible) await pg.screenshot({ path: path.join(SHOTS, `u-${suf}-sans-rangee.png`) });
    if (!dit(!!cible, `U ${suf} : une rangée d'article est à l'écran`)) return;
    if (MUT === 'montee') await pg.evaluate(() => document.addEventListener('click', (e) => { if (e.target.closest('[data-fiche-ligne]')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true));
    if (o.tel) await pg.touchscreen.tap(cible.x, cible.y); else await pg.mouse.click(cible.x, cible.y);
    await pg.waitForSelector('[data-fiche-paire]', { timeout: 6000 }).catch(() => {});
    await pg.waitForTimeout(900);
    const r = await pg.evaluate(() => { const f = document.querySelector('[data-fiche-paire]'); const vis = (e) => e && e.getClientRects().length;
      return { num: f ? f.getAttribute('data-fiche-paire') : null, faits: f ? f.querySelectorAll('[data-fd-fait]').length : 0, montee: [...document.querySelectorAll('[data-sb-avant="1"], [data-sb-avant-corps], [data-sr-fiche]')].filter(vis).length,
        autres: [...document.querySelectorAll('[role="dialog"]')].filter(vis).filter((d) => !d.closest('[data-fiche-paire]') && !d.hasAttribute('data-fiche-paire') && !/recherche|loupe/i.test(d.className + (d.getAttribute('aria-label') || ''))).map((d) => (d.getAttribute('aria-label') || d.className || '').slice(0, 40)) }; });
    await pg.screenshot({ path: path.join(SHOTS, `u-${suf}.png`) });
    // (maquette v4 05) au téléphone la page porte deux faits, Prix et Achat ; le reste est sous « ⋯ » (jugé en F1).
    dit(r.num === cible.num && r.faits >= (W < 600 ? 2 : 5) && r.montee === 0, `U ${suf} : UN toucher sur la rangée du N°${cible.num} ouvre SA fiche, ses faits visibles, sans étape intermédiaire`, r);
    if (o.erreurs.length) console.log(`   (erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')})`);
  } catch (err) { dit(false, `U ${suf} : ouverture`, String(err.message || err).slice(0, 200)); }
  finally { if (o) await o.ctx.close().catch(() => {}); }
}

// S — LES VALEURS SE CHANGENT SUR PLACE.
async function surPlace(nav, sombre) {
  const suf = `sur-place-390-${sombre ? 'sombre' : 'clair'}`;
  let o;
  try {
    o = await ouvrir(nav, 390, sombre, '/?tab=journee');
    const pg = o.pg; await fermerToasts(pg);
    // « Achat — » d'une paire en vente sans prix d'achat : la base de volume en a (N°1205 n'a pas de prix d'achat).
    await ouvrirParNum(pg, '1205'); await fermerToasts(pg);
    const avant = await pg.evaluate(() => { const c = document.querySelector('[data-fiche-paire] [data-fd-fait="achat"]'); return c ? { su: c.getAttribute('data-fd-fait-su'), porte: c.getAttribute('data-fd-fait-porte'), r: c.getBoundingClientRect().top } : null; });
    dit(!!avant && avant.su === '0' && avant.porte === 'achat', `S1 ${suf} : « Achat — » est une porte (N°1205, sans prix d'achat)`, avant);
    // (déc. 2026, « choisir l'achat ou saisir le prix ») Achat vide ⇒ UN toucher ouvre « Relier un achat » pour CE N° : le prix vient alors
    // de SON reçu, par identité (décision du 19 nov.). La saisie à la main est dans « ⋯ » → Informations, à sa place dans la ligne.
    await pg.locator('[data-fiche-paire] [data-fd-fait="achat"]').first().tap({ timeout: 4000 }).catch(() => {});
    await pg.waitForFunction(() => { const f = document.querySelector('[data-relier-glisser]'); return f && /1205/.test(f.innerText) && /Relier\s*$/m.test(f.innerText); }, null, { timeout: 15000 }).catch(() => {}); await pg.waitForTimeout(500);
    const lier = await pg.evaluate(() => { const f = document.querySelector('[data-relier-glisser]'); return f ? { brut: f.innerText.replace(/\s+/g, ' ').slice(0, 200), vu: f.getClientRects().length, n: /N°\s?1205(?!\d)/.test(f.innerText), relier: [...f.querySelectorAll('*')].filter((b) => !b.children.length && b.getClientRects().length && /^Relier$/.test((b.textContent || '').trim())).length } : null; });
    dit(!!lier && lier.n && lier.relier > 0, `S2 ${suf} : UN toucher sur « Achat — » ouvre les achats à relier à CE N°`, lier);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(700);
    await ouvrirParNum(pg, '1205'); await fermerToasts(pg);
    const taperInfos = async (n, k, texte) => {
      const F = '[data-fd-v4-feuille="infos"]';
      if (!(await pg.locator(F + ':visible').count())) { await pg.locator(`[data-fiche-paire="${n}"] [data-fd-v4-plus]:visible`).first().tap({ timeout: 5000 }); await pg.locator('[data-fd-v4-infos]:visible').first().tap({ timeout: 5000 }); await pg.waitForTimeout(700); }
      const avantR = await pg.evaluate(([F, k]) => { const c = document.querySelector(`${F} [data-fd-fait="${k}"]`); return c ? c.getBoundingClientRect().top : null; }, [F, k]);
      await pg.locator(`${F} [data-fd-fait="${k}"]`).first().tap({ timeout: 5000 }); await pg.waitForTimeout(400);
      const p = await pg.evaluate(([F, k]) => { const c = document.querySelector(`${F} [data-fd-fait="${k}"] [data-fd-fait-champ]`), f = document.querySelector('[data-fiche-paire]');
        return { champ: !!c, focus: !!c && document.activeElement === c, taille: c ? parseFloat(getComputedStyle(c).fontSize) : 0, haut: c ? c.getBoundingClientRect().top : null, fiche: f ? f.getAttribute('data-fiche-paire') : null }; }, [F, k]);
      await pg.keyboard.type(texte); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1200);
      return { ...p, avantR };
    };
    const pendant = await taperInfos('1205', 'achat', '45');
    dit(pendant.champ && pendant.focus && pendant.taille >= 16 && pendant.fiche === '1205' && Math.abs(pendant.haut - pendant.avantR) < 60, `S2 ${suf} : dans Informations, UN toucher ouvre le champ À SA PLACE (16 px au moins, la fiche reste)`, pendant);
    await pg.waitForFunction(() => { const c = document.querySelector('[data-fiche-paire] [data-fd-fait="achat"]'); return c && c.getAttribute('data-fiche-resume-achat') === '4500'; }, null, { timeout: 8000 }).catch(() => {});
    const apres = await pg.evaluate(() => { const f = document.querySelector('[data-fiche-paire]'); const c = f && f.querySelector('[data-fd-fait="achat"]');
      const m = JSON.parse(localStorage.getItem('vinted_annonce_numeros') || '{}'); const e = Object.values(m).find((x) => x && String(x.numero) === '1205');
      return { achat: c ? c.getAttribute('data-fiche-resume-achat') : null, txt: c ? c.innerText.replace(/\s+/g, ' ') : '', range: e ? String(e.buyPrice || '') : null, fiche: f ? f.getAttribute('data-fiche-paire') : null }; });
    await pg.screenshot({ path: path.join(SHOTS, `s-${suf}.png`) });
    dit(apres.achat === '4500' && /45,00\s?€/.test(apres.txt) && apres.fiche === '1205', `S3 ${suf} : « 45 » + Entrée ⇒ Achat 45 € écrit sur la fiche, toujours ouverte`, apres);
    // « Prix mini » de l'annonce en ligne (N°3102) : la même saisie sur place.
    for (let k = 0; k < 3 && await pg.locator('[data-fiche-paire]').count(); k++) { await pg.keyboard.press('Escape'); await pg.waitForTimeout(600); }
    await ouvrirParNum(pg, '3102'); await fermerToasts(pg);
    await taperInfos('3102', 'mini', '70');
    await pg.waitForFunction(() => { const c = document.querySelector('[data-fd-v4-feuille="infos"] [data-fd-fait="mini"]'); return c && c.getAttribute('data-fd-fait-su') === '1'; }, null, { timeout: 8000 }).catch(() => {});
    const mini = await pg.evaluate(() => { const c = document.querySelector('[data-fd-v4-feuille="infos"] [data-fd-fait="mini"]'); return c ? { su: c.getAttribute('data-fd-fait-su'), txt: c.innerText.replace(/\s+/g, ' ') } : null; });
    dit(!!mini && mini.su === '1' && /70(,00)?\s?€/.test(mini.txt), `S4 ${suf} : « Prix mini » se tape sur place (70 €)`, mini);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(600);
    // Le prix : UN toucher sur la valeur ouvre « Prix partout », son champ prêt.
    await pg.locator('[data-fiche-paire="3102"] [data-fd-fait="prix"]').first().tap({ timeout: 4000 }).catch(() => {});
    // (22 nov., dernière passe) Depuis le 20 nov. (« toutes les actions de plateforme dans le panneau de l'extension »), le
    // champ du nouveau prix n'existe dans « Prix partout » que pour eBay (route serveur) ; les autres sites y ont leur lien
    // vers le panneau. La garantie reste : UN toucher ouvre « Prix partout » de CE N° ; s'il y a eBay, son champ est prêt.
    await pg.waitForSelector('[data-prix-partout="3102"]', { timeout: 6000 }).catch(() => {});
    await pg.waitForFunction(() => { const f = document.querySelector('[data-prix-partout="3102"]'); if (!f) return false; if (!f.querySelector('[data-prix-site="ebay"]')) return true; const c = f.querySelector('[data-prix-champ]'); return c && document.activeElement === c; }, null, { timeout: 2500 }).catch(() => {});
    const px = await pg.evaluate(() => { const f = document.querySelector('[data-prix-partout="3102"]'); const ebay = !!(f && f.querySelector('[data-prix-site="ebay"]')); const c = f && f.querySelector('[data-prix-champ]'); return { feuille: !!f, ebay, champ: !!c, focus: !!c && document.activeElement === c }; });
    dit(px.feuille && (!px.ebay || (px.champ && px.focus)), `S5 ${suf} : toucher la valeur du prix ouvre « Prix partout » de CE N° (et, avec eBay, son champ prêt à taper)`, px);
    if (o.erreurs.length) console.log(`   (erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')})`);
  } catch (err) { dit(false, `S ${suf} : ouverture`, String(err.message || err).slice(0, 200)); }
  finally { if (o) await o.ctx.close().catch(() => {}); }
}


// I — « il faut que ça rende bien sur iPhone et ordi » (Julien, 19 nov. soir). Chaque appareil, clair et sombre :
//   iPhone 390 × 844 et 430 × 932 en application installée (zone sûre haut 47 / bas 34), iPhone 390 en onglet Safari
//   (barre d'adresse en bas : 390 × 664 utiles, pas de zone sûre dans la page), ordinateur 1512 × 900 et 1280 × 800.
// Contrôles : photo de toute la largeur (téléphone) sans bande vide, titre et prix jamais coupés, rien sous l'encoche ni sous
// la barre du bas, le plein visible sans défiler, cibles ≥ 44 (36 à la souris), aucun défilement de côté.
const APPAREILS = [
  { nom: 'iphone-390-app', W: 390, H: 844, haut: 47, bas: 34, tel: true },
  { nom: 'iphone-390-safari', W: 390, H: 664, haut: 0, bas: 0, tel: true },
  { nom: 'iphone-430-app', W: 430, H: 932, haut: 47, bas: 34, tel: true },
  { nom: 'ordi-1512', W: 1512, H: 900, haut: 0, bas: 0, tel: false },
  { nom: 'ordi-1280', W: 1280, H: 800, haut: 0, bas: 0, tel: false },
];
async function appareil(nav, A, sombre) {
  const th = sombre ? 'sombre' : 'clair';
  let o;
  try {
    o = await P.ouvrir(nav, { W: A.tel ? 390 : 1512, sombre, b: baseFiche(), url: '/?tab=journee', api: B.apiVolume, dsf: DSF });
    await o.pg.evaluate(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
    await o.pg.setViewportSize({ width: A.W, height: A.H });
    await o.pg.reload({ waitUntil: 'domcontentloaded' }); await P.pret(o.pg);
    // La zone sûre d'un iPhone (encoche, barre du bas) : celle que lit l'app (`--n-haut-sur`, `--n-bas-sur`).
    // (26 déc.) La fiche du téléphone lit aussi `env(safe-area-inset-*)` en direct : on pose la zone sûre du NAVIGATEUR, pas seulement les jetons.
    if (A.haut || A.bas) { const cdp = await o.ctx.newCDPSession(o.pg); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: A.haut, topMax: A.haut, bottom: A.bas, bottomMax: A.bas } });
      await o.pg.addStyleTag({ content: `:root,:root:root{--n-haut-sur:${A.haut}px!important;--n-bas-sur:${A.bas}px!important}` }); }
    for (const n of (process.env.CAS_APPAREILS || '3102,3104,3120').split(',')) {
      const suf = `${A.nom} ${th} N°${n}`;
      await fermerToasts(o.pg); await ouvrirParNum(o.pg, n); await fermerToasts(o.pg); await o.pg.waitForTimeout(400);
      await o.pg.screenshot({ path: path.join(SHOTS, `appareil-${A.nom}-${th}-${n}.png`) });
      const m = await o.pg.evaluate(({ haut, bas }) => {
        const f = document.querySelector('[data-fiche-paire]'); if (!f) return null;
        const R = (e) => (e ? e.getBoundingClientRect() : null);
        const gal = R(f.querySelector('.nf-defile, .gp-cadre')), im = f.querySelector('.nf-defile img, .gp-photo img'), cadreI = R(im);
        // La photo PEINTE (object-fit: contain laisse des bandes que la boîte de l'image cache).
        const k = im && im.naturalWidth ? (getComputedStyle(im).objectFit === 'contain' ? Math.min(cadreI.width / im.naturalWidth, cadreI.height / im.naturalHeight) : 0) : 0;
        const img = cadreI && { width: k ? im.naturalWidth * k : cadreI.width, height: k ? im.naturalHeight * k : cadreI.height }, rf = R(f);
        const titre = f.querySelector('[data-fd-titre]'), prix = f.querySelector('.nf-prix-valeur');
        const prixV = f.querySelector('[data-v4-case="prix"] .n-v4-case-v'), retour = R(f.querySelector('.n-barre-retour')), plein = R(f.querySelector('[data-fd-plein]')), choisir = R(f.querySelector('[data-fd-actions-ouvrir]'));
        return { W: innerWidth, H: innerHeight, gal: gal && { x: gal.left, w: gal.width, h: gal.height }, img: img && { w: img.width, h: img.height },
          titreCoupe: titre ? titre.scrollHeight > titre.clientHeight + 1 || titre.scrollWidth > titre.clientWidth + 1 : null,
          prixCoupe: (prix || prixV) ? [prix || prixV].some((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth) : null, fx: rf.left, fw: rf.width,
          retourHaut: retour ? retour.top : null, plein: plein ? { haut: plein.top, bas: plein.bottom } : null, choisirBas: choisir ? choisir.bottom : null,
          cote: document.scrollingElement.scrollWidth - innerWidth, defile: f.scrollWidth - f.clientWidth, haut, bas };
      }, { haut: A.haut, bas: A.bas });
      if (!dit(!!m, `I ${suf} : la fiche est rendue`)) continue;
      if (A.tel) dit(!!m.gal && m.gal.x <= 0.5 && Math.abs(m.gal.w - m.W) <= 1 && m.gal.h >= Math.min(m.W, m.H * 0.33) - 1 && !!m.img && m.img.w >= m.gal.w - 1 && m.img.h >= m.gal.h - 1, `I1 ${suf} : la photo prend toute la largeur, sans bande vide`, { gal: m.gal, img: m.img });
      else dit(!!m.gal && m.gal.w >= 120 && m.gal.x - m.fx >= 0 && m.gal.x - m.fx <= m.fw * 0.15 && !!m.img && m.img.w >= m.gal.w - 1 && m.img.h >= m.gal.h - 1, `I1 ${suf} : la galerie à gauche du volet (124 px depuis le 26 déc.), la photo la remplit`, { gal: m.gal, img: m.img, fx: m.fx });
      dit(m.titreCoupe === false && m.prixCoupe === false, `I2 ${suf} : titre et prix jamais coupés`, { t: m.titreCoupe, p: m.prixCoupe });
      dit(m.retourHaut != null && m.retourHaut >= m.haut - 0.5, `I3 ${suf} : rien sous l'encoche (le retour à ${Math.round(m.retourHaut)} px, zone sûre ${m.haut})`);
      dit(!!m.plein && m.plein.bas <= m.H - m.bas + 0.5 && m.plein.haut >= m.haut, `I4 ${suf} : le plein visible sans défiler, au-dessus de la barre du bas`, m.plein);
      dit(m.choisirBas != null && m.choisirBas <= m.H - m.bas + 0.5, `I4 ${suf} : « Choisir une action » visible sans défiler`, String(m.choisirBas));
      dit(m.cote <= 1 && m.defile <= 1, `I5 ${suf} : aucun défilement de côté`, { page: m.cote, fiche: m.defile });
      // (les messages passagers rangés dans la fiche ont leur propre dessin : jugés ailleurs, pas ici)
      await o.pg.addStyleTag({ content: '[data-fiche-messages]{display:none!important}' });
      const q = await o.pg.evaluate(P.mesurer, { tactile: A.tel, sombre, racines: ['[data-fiche-paire]'] });
      q.cibles = await vraimentPetites(o.pg, q.cibles, A.tel ? 44 : 36);
      dit(!q.cibles.length, `I6 ${suf} : cibles ≥ ${A.tel ? 44 : 36} px (${q.nCibles})`, q.cibles.slice(0, 4));
      dit(!q.contraste.length, `I7 ${suf} : contrastes ≥ 4,5:1 (${q.nTextes} textes)`, q.contraste.slice(0, 4));
    }
    if (o.erreurs.length) console.log(`   (erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')})`);
  } catch (err) { dit(false, `I ${A.nom} ${th} : ouverture`, String(err.message || err).slice(0, 200)); }
  finally { if (o) await o.ctx.close().catch(() => {}); }
}

module.exports = { baseDirecte, baseFiche, mesurerFiche, CAS };
if (require.main === module) (async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    if (!process.env.SANS_FICHES) for (const W of LARGEURS) for (const th of THEMES) {
      let o;
      try {
        o = await ouvrir(nav, W, th === 'sombre', '/?tab=journee');
        for (const n of VOULUS) {
          const suf = `N°${n} (${CAS[n] || '?'}) ${W} ${th}`;
          await fermerToasts(o.pg);
          await ouvrirParNum(o.pg, n); await fermerToasts(o.pg); await o.pg.waitForTimeout(300);
          await muter(o.pg);
          await o.pg.screenshot({ path: path.join(SHOTS, `fiche-${n}-${W}-${th}.png`) });
          const m = await o.pg.evaluate(mesurerFiche);
          if (W < 600 && m) {
            try { m.infos = await feuille(o.pg, 'infos', path.join(SHOTS, `infos-${n}-${W}-${th}.png`)); m.hist = await feuille(o.pg, 'histoire', path.join(SHOTS, `histoire-${n}-${W}-${th}.png`)); } catch (e) { m.errFeuilles = String(e.message || e).split('\n')[0]; }
            m.reste = await o.pg.evaluate((n) => !!document.querySelector(`[data-fiche-paire="${n}"]`), n);
            if (!m.reste || m.errFeuilles) await ouvrirParNum(o.pg, n);
          }
          jugerFiche(m, n, suf, W < 600);
          // Q5 — cibles et contrastes, par la mesure commune (design-passe) : la fiche seule.
          const cache = await o.pg.addStyleTag({ content: '[data-fiche-messages]{display:none!important}' });
          const q = await o.pg.evaluate(P.mesurer, { tactile: W < 600, sombre: th === 'sombre', racines: ['[data-fiche-paire]'] });
          await cache.evaluate((e) => e.remove()).catch(() => {});
          q.cibles = await vraimentPetites(o.pg, q.cibles, W < 600 ? 44 : 36);
          // G — UN toucher sur « Choisir une action » : la feuille des gestes (rangées), puis Échap.
          await o.pg.evaluate(() => { const b = document.querySelector('[data-fiche-paire] [data-fd-actions-ouvrir]'); if (b) b.click(); }); await o.pg.waitForTimeout(500);
          const g = await o.pg.evaluate(() => [...document.querySelectorAll('[data-fd-actions="1"] [data-fd-tuile]')].filter((e) => e.getClientRects().length).map((e) => e.getAttribute('data-fd-tuile')));
          if (W === LARGEURS[0] && th === THEMES[0]) await o.pg.screenshot({ path: path.join(SHOTS, `actions-${n}-${W}.png`) });
          dit(g.length >= (n === '3106' || n === '3119' ? 2 : 3), `G ${suf} : un toucher sur « Choisir une action » montre ses gestes (${g.join(', ')})`);
          await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(400);
          dit(!q.cibles.length, `Q5 ${suf} : chaque cible fait ${W < 600 ? 44 : 36} px (${q.nCibles} mesurées)`, q.cibles.slice(0, 4));
          dit(!q.contraste.length, `Q6 ${suf} : contrastes ≥ 4,5:1 sur le fond rendu (${q.nTextes} textes)`, q.contraste.slice(0, 4));
          dit(!q.coupes.length && !q.rognes.length, `Q7 ${suf} : aucun mot coupé, aucun chiffre rogné`, [...q.coupes, ...q.rognes].slice(0, 4));
          await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(500);
          await o.pg.evaluate(() => { const b = document.querySelector('[data-fiche-paire] [data-fiche-fermer], [data-fiche-paire] [data-fiche-retour]'); if (b) b.click(); }); await o.pg.waitForTimeout(400);
        }
        if (o.erreurs.length) console.log(`   (erreurs de page : ${o.erreurs.slice(0, 2).join(' | ')})`);
      } catch (err) { dit(false, `fiches ${W} ${th} : ouverture`, String(err.message || err).slice(0, 200)); }
      finally { if (o) await o.ctx.close().catch(() => {}); }
    }
    if (!process.env.SANS_TOUCHER) for (const ch of CHEMINS) { await unToucher(nav, ch, 390, false); if (ch === 'annonces' || ch === 'stock') await unToucher(nav, ch, 1512, false); }
    if (!process.env.SANS_SAISIE) for (const th of THEMES) await surPlace(nav, th === 'sombre');
    if (!process.env.SANS_APPAREILS) for (const A of APPAREILS.filter((x) => !process.env.APPAREILS || process.env.APPAREILS.split(',').includes(x.nom))) for (const th of THEMES) await appareil(nav, A, th === 'sombre');
  } finally { await nav.close(); P.srv.close(); }
  console.log(`\n${bilan.ok} ✅ · ${bilan.ko} ❌ (captures : ${SHOTS})`);
  process.exit(bilan.ko ? 1 : 0);
})();
