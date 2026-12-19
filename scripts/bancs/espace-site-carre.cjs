// ════════════════════════════════════════════════════════════════════════════
//  BANC « espace-site-carre » (17 déc.) — l'onglet d'un site en cases carrées (src/ecrans/EspaceSite.jsx ;
//  récit : docs/passation/2026-12-17-sites-et-vinted.md). Base INVENTÉE (harnais `_ux-harnais.cjs`, rien ne sort).
//  Il MESURE (data-*, rectangles, nombres) :
//   K1 les cases dans l'ordre de l'usage du jour (Vinted : ventes, messages, achats, annonces, favoris, republier) ;
//   K2 toutes de la MÊME taille et CARRÉES (largeur = hauteur, comme les widgets d'iPhone) : 2 colonnes à 390 ; à 1512 des cases
//      de ~190 px sur UNE rangée qui remplit la colonne de la page (K2b) ;
//   K3 AUCUN MOUVEMENT depuis la première image de l'espace jusqu'à « prêt » (chaque case et chaque chiffre gardent leur
//      rectangle à chaque image ; CLS de l'espace = 0), y compris quand une publication ARRIVE page ouverte ;
//   K5b les cases ne touchent pas le bord de l'écran ; K8 le nom du site en titre visible (téléphone ET ordinateur), K8b 20 px
//      d'air au moins sous lui ;
//   K4 les nombres sont ceux des propriétaires (`vrm_colis_aposter[site]`, `vrm_colis_retirer.total`), « — » quand pas su ;
//   K5 rien ne déborde : un chiffre à six chiffres tient dans sa case (jamais coupé), le libellé et l'unité aussi ;
//   K6 chaque case ≥ 44 px, nommée (aria-label avec son nombre), aucun bouton plein, aucun texte d'accent coloré ;
//   K7 aucune attente qui reste : à « prêt », plus aucune case en lecture (une barre grise éternelle est un défaut) ;
//   K9 chaque « — » dit sa raison sous « Pourquoi ? » (et rien quand tout est lu) ; K10 Favoris = le cœur du menu.
//   (17 déc. soir, Ma journée pour modèle) K11 chiffre lu ≥ 40 px (≥ 30 réduit, six chiffres) gras et net, libellé et unité plus petits en gris clair ≥ 4,5:1 ;
//   K12 la même tuile d'icône de 28 px ; K13 une case à geste au plus (plus claire, chiffre plus gras), K13b aucun contour ; K14 la ligne utile seulement quand elle est sue ;
//   K15 la phrase du compte (« compte_essai · lu à 13:27 ») ; K16 la bande « Dernières ventes » de ce site (cachée sans vente sue).
//  Scénarios : lu · grand (six chiffres) · passu (publications vieilles) · vide (aucun compte) · arrive (publication posée
//  page ouverte) · lbc (l'espace Leboncoin).
//  `BANC_DIST`, `LARGEURS=390,1512`, `THEMES=clair,sombre`, `SHOTS=<dossier>`, `SCENARIOS=…`.
//  Mutation : `BANC_MUTATION=hauteur` (cases à hauteur libre) ⇒ K2/K3 rouges ; `BANC_MUTATION=coupe` (chiffre sans réduction,
//  case étroite) ⇒ K5 rouge ; `BANC_MUTATION=contour` (le filet d'encre d'avant sur la case à geste) ⇒ K13b rouge. Un banc ne meurt pas : il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';   // le design par défaut de l'app (consigne du 17 déc.)
const path = require('path'), fs = require('fs');
const H = require('./_ux-harnais.cjs');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || (5390 + Math.floor(Math.random() * 200));
const SHOTS = process.env.SHOTS || '';
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const SCENARIOS = liste('SCENARIOS', 'lu,grand,passu,vide,arrive,lbc');
const MUTATION = process.env.BANC_MUTATION || '';
const CSS_MUT = { hauteur: ':root:root:root body .vrm-esc-case{aspect-ratio:auto!important;height:auto!important}:root:root:root body .vrm-esc-attente{height:40px!important;display:block!important}',
  coupe: ':root:root:root body .vrm-esc-n-long{font-size:52px!important}',
  contour: ':root:root:root body .vrm-esc-case[data-esc-action]{box-shadow:inset 0 0 0 1.5px currentColor!important}' }[MUTATION] || '';
let ko = 0, ok = 0; const rouges = [];
const dit = (bon, quoi, det) => { if (bon) ok++; else { ko++; rouges.push(quoi); } console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det !== undefined ? ' — ' + String(typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 500) : ''}`); };
const capture = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };
const nav0 = async () => chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox'] });
const iso = H.iso;
const AIDES_OFF = { v: 1, off: { visite: true, glossaire: true, conseil: true }, vues: {} };
const PLAT = { sites: ['vinted', 'leboncoin', 'vestiaire'], at: iso(0) };
const main = () => H.MAIN({ vrm_aides_accueil: AIDES_OFF, vrm_plateformes_affichees: PLAT, vrm_parcours_nouveau: { etape: 'pret', fini: true, finiLe: iso(0), vues: [] } });
const ORDRE = { vinted: ['ventes', 'messages', 'achats', 'annonces', 'favoris', 'republier'], leboncoin: ['ventes', 'messages', 'annonces'] };

const pubs = (o) => {
  const at = Date.now() - (o.vieux ? 14 * 3600e3 : 600e3);
  const dv = (i) => ({ cle: 'Vinted:' + (6100 + i), site: 'vinted', ts: Date.now() - (i + 1) * 3600e3, prix: (40 + i * 5) + ',00 €', photo: '', num: i === 0 ? '12' : '', marque: 'Nike', titre: 'Vente ' + i });
  return { vrm_dernieres_ventes: { parSite: { vinted: [0, 1, 2].map(dv), leboncoin: [], vestiaire: [] }, at },
    vrm_favoris_nouveaux: { n: o.f, at }, vrm_republier_proposees: { n: o.p, at }, vrm_colis_aposter: { total: o.v + o.l, enRetard: 0, vinted: o.v, ebay: null, leboncoin: o.l, vestiaire: null, at },
    vrm_colis_retirer: { total: o.r, prets: o.r, sansCode: 0, aVerifier: 0, urgents: 0, enVerification: 0, colis: [], verif: [], vus: [], vusTx: [], finis: [], at } };
};
// Ce que l'extension a lu sur vinted.fr (les lignes `harvest_*` que la coque relit pour « en ligne » et les non lues, à la FORME
// de scripts/bancs/_base-volume.cjs) : 12 annonces en ligne, 3 conversations non lues. Sans elles la coque ne finit jamais sa
// lecture et Messages / Annonces resteraient en attente — ce que le banc doit voir finir.
const UIDV = '9001';
const lu = (msAgo) => new Date(Date.now() - msAgo).toISOString();
const moisson = (ventesDuJour = 0) => {
  const items = Array.from({ length: 12 }, (_, i) => ({ id: 7000 + i, title: 'Article ' + i, brand_title: 'Marque', size_title: '42', status: 'Très bon état',
    price: { amount: '40.0', currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, favourite_count: 1, view_count: 10, created_at_ts: lu((i + 1) * 86400e3),
    photo: { url: 'https://images1.vinted.net/t/' + (7000 + i) + '/f800/p.jpeg?s=abc', high_resolution: { timestamp: Math.floor((Date.now() - (i + 1) * 86400e3) / 1000) } } }));
  const convs = Array.from({ length: 8 }, (_, i) => ({ id: 8100 + i, unread: i < 3, updated_at: lu(i * 3600e3), opposite_user: { id: 9100 + i, login: 'acheteur' + i }, item_count: 1, description: 'Bonjour' }));
  return [
    { id: `harvest_${UIDV}_listings`, data: { capturedAt: lu(60e3), nItems: items.length, payload: { items, pagination: { total_entries: items.length } } } },
    { id: `harvest_${UIDV}_enligne`, data: { capturedAt: lu(60e3), complet: true, n: 12, ids: items.map((x) => x.id), items: items.map((x) => ({ id: x.id, title: x.title })) } },
    { id: `harvest_${UIDV}_orders_sold`, data: { capturedAt: lu(120e3), nItems: ventesDuJour, payload: { my_orders: Array.from({ length: ventesDuJour }, (_, i) => ({ transaction_id: 6100 + i, item_id: 7100 + i, title: 'Vente ' + i, price: { amount: '40.0', currency_code: 'EUR' }, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: lu(60e3 * (i + 1)) })) } } },
    { id: `harvest_${UIDV}_inbox`, data: { capturedAt: lu(60e3), payload: { conversations: convs, pagination: { current_page: 1 } } } },
  ];
};
const SC = {
  lu: { site: 'vinted', dernieres: 3, ventesJour: 3, info: { ventes: '3' }, action: 'ventes', compte: 'compte_essai · ', local: pubs({ v: 18, l: 2, r: 3, f: 4, p: 5 }), attendu: { ventes: '18', achats: '3', messages: '3', annonces: '12', favoris: '4', republier: '5' } },
  grand: { site: 'vinted', dernieres: 3, local: pubs({ v: 123456, l: 2, r: 987654, f: 12345, p: 99999 }), attendu: { ventes: '123456', achats: '987654', favoris: '12345', republier: '99999' } },
  passu: { site: 'vinted', local: pubs({ v: 18, l: 2, r: 3, f: 4, p: 5, vieux: true }), attendu: { ventes: '', achats: '' }, etats: { ventes: 'passu', achats: 'passu', favoris: 'passu', republier: 'passu' } },
  vide: { site: 'vinted', comptes: [], local: {}, attendu: {}, etats: { ventes: 'passu', achats: 'passu', messages: 'passu', annonces: 'passu', favoris: 'passu', republier: 'passu' } },
  arrive: { site: 'vinted', dernieres: 3, local: {}, plusTard: pubs({ v: 7, l: 1, r: 2, f: 1, p: 0 }), attendu: { ventes: '7', achats: '2', favoris: '1', republier: '0' } },
  lbc: { site: 'leboncoin', local: pubs({ v: 18, l: 2, r: 3, f: 4, p: 5 }), attendu: { ventes: '2' }, etats: { messages: 'passu' } },
};

const instrumenter = (pg) => pg.addInitScript((css) => {
  if (css) { const pose = () => { const st = document.createElement('style'); st.textContent = css; (document.head || document.documentElement).appendChild(st); }; if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pose); else pose(); }
  const E = window.__esc = { shifts: [], vu: null, rects: null, bouge: 0, quoi: [], images: 0 };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { const srcs = (e.sources || []).map((x) => x.node).filter(Boolean); E.shifts.push({ t: e.startTime, v: e.value, input: e.hadRecentInput, dans: srcs.some((n) => n.isConnected && n.closest && n.closest('[data-espace-site]')) }); } }).observe({ type: 'layout-shift', buffered: true }); } catch (_) {}
  const mesure = () => [...document.querySelectorAll('[data-espace-site] .vrm-esc-case, [data-espace-site] .vrm-esc-n, [data-espace-site] .vrm-esc-libelle, [data-espace-site] .vrm-esc-unite')]
    .map((e) => { const z = e.getBoundingClientRect(); return [Math.round(z.left), Math.round(z.top + (window.scrollY || 0)), Math.round(z.width), Math.round(z.height)]; });
  const tour = () => {
    const g = document.querySelector('[data-espace-site] .vrm-esc-grille');
    if (g && g.getBoundingClientRect().height > 0 && !g.closest('.vrm-attente-cache')) {
      const m = mesure();
      if (!E.rects) { E.rects = m; E.vu = performance.now(); }
      else { E.images++; if (m.length !== E.rects.length) { E.bouge++; E.quoi.push('nombre ' + E.rects.length + '→' + m.length); E.rects = m; } else m.forEach((r, i) => { const a = E.rects[i]; const d = Math.max(...r.map((v, k) => Math.abs(v - a[k]))); if (d > 0.5) { E.bouge++; if (E.quoi.length < 6) E.quoi.push(i + ':' + a.join(',') + '→' + r.join(',')); } }); E.rects = m; }
    }
    requestAnimationFrame(tour);
  };
  requestAnimationFrame(tour);
}, CSS_MUT);

const sonde = (pg) => pg.evaluate(() => {
  const g = document.querySelector('[data-espace-site]'); if (!g) return null;
  const cases = [...g.querySelectorAll('.vrm-esc-case')].map((b) => { const z = b.getBoundingClientRect(); const n = b.querySelector('.vrm-esc-n');
    const deb = [...b.querySelectorAll('.vrm-esc-n, .vrm-esc-libelle, .vrm-esc-unite')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.className + ':' + e.textContent);
    const zn = n.getBoundingClientRect(); const sort = zn.right > z.right + 0.5 || zn.left < z.left - 0.5;
    return { cle: b.getAttribute('data-espace-site-rubrique'), etat: b.getAttribute('data-esc-etat'), n: b.getAttribute('data-esc-n'), texte: n.textContent, aria: b.getAttribute('aria-label') || '',
      l: Math.round(z.left), t: Math.round(z.top), w: Math.round(z.width), h: Math.round(z.height), deb, sort, plein: b.matches('.sb-btn-plein,[data-n-variante="plein"]'), trace: (b.querySelector('.vrm-esc-ic svg') || {}).innerHTML || '',
      action: b.hasAttribute('data-esc-action'), info: (b.querySelector('[data-esc-info]') || { getAttribute: () => null }).getAttribute('data-esc-info'),
      ic: (() => { const i = b.querySelector('.vrm-esc-ic'); if (!i) return null; const z2 = i.getBoundingClientRect(); return [Math.round(z2.width), Math.round(z2.height)]; })(),
      styles: (() => { const lum = (c) => { const srgb = /^color\(srgb/.test(String(c)); const m = String(c).match(/[\d.]+/g); const [r, gg, bb] = m.slice(0, 3).map((v) => { v = srgb ? +v : +v / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * gg + 0.0722 * bb; };
        const ratio = (a, c) => { const x1 = lum(a), y1 = lum(c); return Math.round(((Math.max(x1, y1) + 0.05) / (Math.min(x1, y1) + 0.05)) * 10) / 10; };
        const fond = getComputedStyle(b).backgroundColor, sn = getComputedStyle(n), sl = getComputedStyle(b.querySelector('.vrm-esc-libelle')), su = getComputedStyle(b.querySelector('.vrm-esc-unite'));
        const sb = getComputedStyle(b); return { long: n.classList.contains('vrm-esc-n-long'), contour: (sb.boxShadow !== 'none' ? sb.boxShadow : '') + (parseFloat(sb.borderTopWidth) || parseFloat(sb.borderLeftWidth) ? ' bord' : '') + (sb.outlineStyle !== 'none' && parseFloat(sb.outlineWidth) ? ' trait' : ''), fond, nT: parseFloat(sn.fontSize), nP: +sn.fontWeight, nR: ratio(sn.color, fond), lT: parseFloat(sl.fontSize), lR: ratio(sl.color, fond), uT: parseFloat(su.fontSize), uR: ratio(su.color, fond) }; })() }; });
  // La phrase du compte : sa ligne (sans bloc d'identité) ou la ligne du bloc d'identité A (src/ecrans/IdentiteSite.jsx), même texte.
  const lc0 = g.querySelector('[data-esc-compte]'), li = g.querySelector('[data-identite] .vrm-ids-ligne');
  const lc = lc0 || (li ? { getAttribute: () => 'un', textContent: li.textContent } : null);
  const dv = g.querySelector('[data-esc-dernieres]'); const dvPrix = dv ? [...dv.querySelectorAll('.n-v4-photos-pied > span')].map((x) => x.textContent).filter(Boolean) : [];
  const dvCases = dv ? [...dv.querySelectorAll('[data-esc-vente]')].map((b) => { const z = b.getBoundingClientRect(); return { w: Math.round(z.width), h: Math.round(z.height), vide: !b.textContent.trim() && !b.querySelector('img') }; }) : [];
  const E = window.__esc || {};
  const cls = (E.shifts || []).filter((x) => !x.input && x.dans && E.vu != null && x.t >= E.vu - 1).reduce((a, x) => a + x.v, 0);
  const pq = g.querySelector('[data-esc-pourquoi]');
  const hs = [...document.querySelectorAll('.vrm-main h1, .vrm-main h2')].filter((h) => { const z = h.getBoundingClientRect(); return z.width > 0 && z.height > 0 && getComputedStyle(h).visibility !== 'hidden' && /\S/.test(h.textContent); });
  const gz = (g.querySelector('.vrm-esc-grille') || g).getBoundingClientRect();
  const au = hs.map((h) => h.getBoundingClientRect()).filter((z) => z.bottom <= gz.top + 1).sort((p, q) => q.bottom - p.bottom)[0];
  const titreEcart = au ? Math.round(gz.top - au.bottom) : null;
  return { dernieres: dv ? { n: dv.getAttribute('data-esc-dernieres'), prix: dvPrix, cases: dvCases } : null, compte: lc ? { etat: lc.getAttribute('data-esc-compte'), texte: lc.textContent } : null, titreEcart, pourquoi: pq ? pq.getAttribute('data-esc-pourquoi') : null, pourquoiTexte: pq ? [...pq.querySelectorAll('p')].map((p) => p.textContent) : [], cases, bouge: E.bouge, quoi: E.quoi, images: E.images, cls: +cls.toFixed(4), titre: (g.querySelector('h1,h2') || {}).textContent || '', titreVu: [...document.querySelectorAll('.vrm-main h1, .vrm-main h2')].some((h) => { const z = h.getBoundingClientRect(); const st = getComputedStyle(h); return z.width > 0 && z.height > 0 && st.visibility !== 'hidden' && +st.opacity > 0 && /\S/.test(h.textContent) && z.top < (g.querySelector('.vrm-esc-grille') || g).getBoundingClientRect().top; }) };
});

async function scenario(nav, nom, W, th) {
  const s = SC[nom]; const T = `[${nom} ${W} ${th}]`;
  const base = { lignes: [main(), ...(s.comptes && !s.comptes.length ? [] : moisson(s.ventesJour || 0))], comptes: s.comptes || H.COMPTE, panne: null };
  const o = await H.ouvrir(nav, { PORT, W, sombre: th === 'sombre', base, tab: 'espace_' + s.site, local: s.local, creeLe: iso(90) });
  await instrumenter(o.pg);
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await H.attendre(o.pg, () => o.pg.evaluate(() => !!document.querySelector('[data-espace-site] .vrm-esc-case')), 25000);
  if (s.plusTard) {
    await o.pg.waitForTimeout(1500);
    await o.pg.evaluate((p) => { for (const [k, v] of Object.entries(p)) { localStorage.setItem(k, JSON.stringify(v)); window.dispatchEvent(new CustomEvent('vrm:save', { detail: { k } })); } window.dispatchEvent(new CustomEvent('vrm:colis')); }, s.plusTard);
  }
  const att = Object.keys(s.attendu);
  await H.attendre(o.pg, async () => { const x = await sonde(o.pg); return !!x && att.every((k) => { const c = x.cases.find((y) => y.cle === k); return c && c.n === s.attendu[k]; })
    && Object.entries(s.etats || {}).every(([k, e]) => { const c = x.cases.find((y) => y.cle === k); return c && c.etat === e; }); }, 15000);
  await o.pg.waitForTimeout(1200);
  await o.pg.mouse.move(2, 2);
  const x = await sonde(o.pg);
  if (!x || !x.cases.length) { dit(false, `${T} K0 l'espace en cases s'affiche`, x); await capture(o.pg, `esc-${nom}-${W}-${th}`); await o.ctx.close(); return; }
  const C = x.cases;
  dit(JSON.stringify(C.map((c) => c.cle)) === JSON.stringify(ORDRE[s.site]), `${T} K1 l'ordre de l'usage du jour`, C.map((c) => c.cle));
  const hs = new Set(C.map((c) => c.h)), ws = new Set(C.map((c) => c.w)), cols = new Set(C.map((c) => c.l)).size;
  const forme = W < 700 ? Math.abs(C[0].w - C[0].h) <= 1 && C[0].w >= 150 && C[0].w <= 190 : C[0].h >= 170 && C[0].h <= 190 && C[0].w >= 240 && C[0].w <= 320;
  dit(hs.size === 1 && ws.size === 1 && forme, `${T} K2 cases de même taille, ${W < 700 ? 'carrées' : 'grandes (~180 px de haut, 960 px au plus)'} (${[...ws]}×${[...hs]})`, { hs: [...hs], ws: [...ws] });
  const rangs = new Set(C.map((c) => c.t)).size;
  if (W < 700) dit(cols === 2, `${T} K2b 2 colonnes`, cols);
  else dit(cols === Math.min(3, C.length) && rangs === Math.ceil(C.length / 3), `${T} K2b 3 colonnes × ${Math.ceil(C.length / 3)} rangée(s) à l'ordinateur`, { cols, rangs });
  dit(x.bouge === 0 && x.cls === 0 && x.images > 10, `${T} K3 rien ne bouge de la première image à « prêt » (${x.images} images, CLS ${x.cls})`, { bouge: x.bouge, quoi: x.quoi, cls: x.cls });
  const malLus = att.filter((k) => { const c = C.find((y) => y.cle === k); return !c || c.n !== s.attendu[k]; });
  dit(!malLus.length, `${T} K4 nombres des propriétaires ${JSON.stringify(s.attendu)}`, C.map((c) => c.cle + '=' + c.etat + ':' + c.texte));
  for (const [k, e] of Object.entries(s.etats || {})) { const c = C.find((y) => y.cle === k); dit(!!c && c.etat === e && (e !== 'passu' || c.texte === '—'), `${T} K4b ${k} « ${e} »${e === 'passu' ? ' s’écrit —' : ''}`, c); }
  dit(C.every((c) => !c.deb.length && !c.sort), `${T} K5 rien ne déborde ni n'est coupé`, C.filter((c) => c.deb.length || c.sort).map((c) => c.cle + ' ' + c.deb.join(',')));
  const gMin = Math.min(...C.map((c) => c.l)), dMax = Math.max(...C.map((c) => c.l + c.w));
  dit(gMin >= 12 && dMax <= W - 12, `${T} K5b les cases gardent la marge de l'écran (${gMin} · ${W - dMax})`, { gauche: gMin, droite: W - dMax });
  dit(x.titreVu, `${T} K8 le nom du site est un titre visible au-dessus des cases`, x.titre);
  dit(x.titreEcart != null && x.titreEcart >= 20, `${T} K8b de l'air entre le titre et les cases (${x.titreEcart} px ≥ 20)`, x.titreEcart);
  dit(C.every((c) => c.w >= 44 && c.h >= 44 && c.aria.length > 2 && !c.plein), `${T} K6 cibles ≥ 44, nommées, aucun plein`, C.map((c) => c.aria));
  dit(!C.some((c) => c.etat === 'lecture'), `${T} K7 aucune attente qui reste (${C.filter((c) => c.etat === 'lecture').map((c) => c.cle)})`, C.map((c) => c.cle + '=' + c.etat));
  const sansC = C.filter((c) => c.etat === 'passu').map((c) => c.cle);
  dit(sansC.length ? x.pourquoi === sansC.join(',') && x.pourquoiTexte.length === sansC.length && x.pourquoiTexte.every((t) => t.length > 8) : x.pourquoi === null,
    `${T} K9 chaque « — » dit sa raison sous « Pourquoi ? » (${sansC.join(',') || 'aucun'})`, { pourquoi: x.pourquoi, sansC });
  const fav = C.find((c) => c.cle === 'favoris');
  if (fav) dit(fav.trace.includes('M19 14c1.49'), `${T} K10 Favoris porte le cœur du menu`, fav.trace.slice(0, 60));
  // (17 déc. soir) Ma journée pour modèle.
  dit(C.every((c) => c.styles.nT >= (c.styles.long ? 30 : 40) && (c.etat !== 'lu' || (c.styles.nP >= 700 && c.styles.nR >= (th === 'sombre' ? 12 : 10))) && c.styles.lT < c.styles.nT && c.styles.uT < c.styles.nT && c.styles.lR >= 4.5 && c.styles.uR >= 4.5),
    `${T} K11 chiffre gros, gras et net ; libellé et unité plus petits, gris clair ≥ 4,5:1`, C.map((c) => c.cle + ':' + JSON.stringify(c.styles)));
  dit(C.every((c) => c.ic && c.ic[0] === 28 && c.ic[1] === 28), `${T} K12 la même tuile d’icône de 28 px partout`, C.map((c) => c.cle + ':' + c.ic));
  const actions = C.filter((c) => c.action).map((c) => c.cle);
  const ca = C.find((c) => c.action), autres = C.filter((c) => !c.action);
  dit(actions.length <= 1 && (s.action === undefined || actions[0] === s.action) && (!ca || (autres.every((c) => c.styles.fond !== ca.styles.fond) && ca.styles.nP > Math.max(...autres.map((c) => c.styles.nP)))),
    `${T} K13 une case à geste au plus (${actions.join(',') || 'aucune'}), plus claire et son chiffre plus gras`, C.map((c) => c.cle + ':' + c.styles.fond + '/' + c.styles.nP));
  dit(C.every((c) => !c.styles.contour), `${T} K13b aucun contour sur aucune case (« les contours moches »)`, C.filter((c) => c.styles.contour).map((c) => c.cle + ':' + c.styles.contour));
  const infos = Object.fromEntries(C.filter((c) => c.info).map((c) => [c.cle, c.info]));
  dit(JSON.stringify(infos) === JSON.stringify(s.info || {}), `${T} K14 la petite ligne utile, seulement quand elle est sue ${JSON.stringify(s.info || {})}`, infos);
  if (s.site === 'vinted') dit(!!x.compte && (s.compte ? x.compte.etat === 'un' && x.compte.texte.startsWith(s.compte) && /\d\d:\d\d$/.test(x.compte.texte) : x.compte.etat !== 'lecture'), `${T} K15 la phrase du compte « ${x.compte && x.compte.texte} »`, x.compte);
  const nDv = s.dernieres || 0;
  dit(nDv ? !!x.dernieres && x.dernieres.n === String(nDv) && x.dernieres.prix.length === nDv && x.dernieres.cases.every((c) => c.w > 40 && Math.abs(c.w - c.h) <= 1 && !c.vide) : !x.dernieres,
    `${T} K16 « Dernières ventes » de ce site ${nDv ? '(' + nDv + ', le prix sous chacune, aucune vignette vide)' : 'absente (aucune vente sue)'}`, x.dernieres);
  const ariaN = C.filter((c) => c.etat === 'lu').every((c) => c.aria.replace(/\s/g, '').includes(c.n));
  dit(ariaN, `${T} K6b le nombre est dit au lecteur d'écran`, C.map((c) => c.aria));
  await capture(o.pg, `esc-${nom}-${W}-${th}`);
  if (o.journal.erreurs.length) dit(false, `${T} aucune erreur de page`, o.journal.erreurs);
  await o.ctx.close();
}

(async () => {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) { console.log('KO  dist/ absent : npm run build d’abord'); process.exit(1); }
  const srv = H.serveur(DIST); await new Promise((r) => srv.listen(PORT, r));
  let nav = await nav0();
  // Un onglet tué par la machine (mémoire partagée avec d'autres bancs : « Target crashed ») se REJOUE une fois, navigateur neuf ;
  // un second échec est rapporté. Ce n'est jamais un vert donné : le scénario entier rejoue et mesure.
  for (const W of LARGEURS) for (const th of THEMES) for (const s of SCENARIOS) {
    for (let essai = 0; essai < 2; essai++) {
      const avant = ko;
      try { await scenario(nav, s, W, th); break; } catch (e) {
        const m = String(e && e.message || e);
        if (essai === 0 && /crash|closed/i.test(m)) { console.log(`..  [${s} ${W} ${th}] onglet tué (${m.slice(0, 60)}) : rejoué`); ko = avant; try { await nav.close(); } catch (_) {} nav = await nav0(); continue; }
        dit(false, `[${s} ${W} ${th}] le scénario a pu jouer`, m); break;
      }
    }
  }
  await nav.close(); srv.close();
  console.log(`\n${ok} OK · ${ko} KO${rouges.length ? '\nRouges : ' + rouges.slice(0, 20).join(' | ') : ''}`);
  process.exit(ko ? 1 : 0);
})();
