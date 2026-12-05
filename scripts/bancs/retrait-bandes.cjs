require('./_porte-banc.cjs');
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  « À RETIRER » EN BANDES (3 déc. 2026 au soir). Julien choisit la proposition B (« des bandes de 72 px ») avec : « mets le QR
//  code dans l'espace vide », « tri par transporteur et point relais », puis « mets pas l'adresse sauf si on clique dessus,
//  peut-être pareil pour l'heure d'ouverture ».
//  Achats · À retirer RENDU sur une base INVENTÉE (e-mails de suivi + achats reliés par le n° de suivi de LEUR transaction),
//  390 tactile et 1512, clair et sombre. Mesures RENDUES (data-* et géométrie, jamais un libellé) :
//    B1 GROUPES : transporteurs rangés par leur colis le plus pressé (Mondial Relay −2 j, Relais Colis 1 j, Chronopost 4 j) ;
//       dans un transporteur, les points par leur colis le plus pressé ; dans un point, les colis par échéance, inconnue en dernier ;
//    B2 chaque bande ≤ 80 px de haut ;
//    B3 le CODE jamais coupé : rien ne déborde de sa case, ni sur le QR ni sur la colonne de droite ; ≥ 16 px ; le code très long
//       passe à la ligne (`is-casse`) plutôt que d'être rogné ;
//    B4 le QR en vignette SEULEMENT s'il existe (aucun faux QR) ; son toucher ouvre le comptoir (le code en grand) ;
//    B5 50 ACHATS IDENTIQUES (même titre, même taille, même prix) : chaque bande porte la photo de SON achat (la transaction reliée
//       par le n° de suivi), jamais celle d'un autre ; le colis sans identité (même titre dans l'e-mail) dit « pas relié », sans photo ;
//    B6 l'adresse et les horaires ne se voient PAS d'abord ; le toucher du nom du point les déplie (Itinéraire compris), un second
//       les replie ;
//    B7 toucher une bande ouvre le détail du point (ses colis, leurs codes) ;
//    B8 aucun orange ni ambre ; aucune erreur de page ;
//    B9 (Julien : « juste mets le logo du transporteur ») chaque groupe porte le logo de SON transporteur (28–32 px), le nom en texte.
//  Mutations (prouvées rouges, voir docs/passation/2026-12-03-style-ile.md §10) : MUT=css-code (code forcé sur une ligne en 30 px)
//  ⇒ B3 ; une build sans tri ⇒ B1 ; une build qui prend la photo sans identité ⇒ B5 ; une build sans repli ⇒ B6.
//  Rouge sur main : aucune bande (`data-bd-colis`) n'y existe. « Un banc ne meurt pas, il rapporte. »
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { ouvrir, base, srv, PORT, chromium } = require('./design-passe.cjs');
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-retrait-bandes');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
const MUT = process.env.MUT || '';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 900) : '')); } return c; };
const attendre = async (pg, f, ms = 60000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, H = 3600000;
const T0 = Date.now();
const iso = (ms) => new Date(T0 + ms).toISOString();
const jourParis = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
// Un QR (petite image PNG valide) : seulement pour les colis qui en ont un.
const QR_B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAAAAADhZOFXAAAAE0lEQVR4nGP4zwCBDAz/0SBJIgB8BB/hqRvM5AAAAABJRU5ErkJggg==';
const TITRE = 'Nike Air Max 90 blanche taille 42';   // LE MÊME titre pour les 50 achats et le colis sans identité
// Les colis INVENTÉS : arrivée lue il y a `arrH` heures, limite lue dans `jours` jours (null = pas de limite dans l'e-mail).
// `tx` = la transaction (parmi les 50 identiques) reliée par SON n° de suivi ; null = aucune identité.
const COLIS = [
  { suivi: 'XW800000001TS', carrier: 'chronopost', code: '978216', lieu: 'RELAIS DU MARCHE, 12 RUE DES LILAS, 35000 RENNES', jours: 4, arrH: 30, tx: 99300007, qr: true },
  { suivi: 'XW800000002TS', carrier: 'chronopost', code: 'AB12CD34EF', lieu: 'RELAIS DU MARCHE, 12 RUE DES LILAS, 35000 RENNES', jours: 5, arrH: 30, tx: 99300031, qr: true },
  { suivi: '87300011', carrier: 'mondialrelay', code: '4521', lieu: 'TABAC DE LA GARE, 3 RUE EXEMPLE, 22100 DINAN', jours: 2, arrH: 50, tx: 99300012 },
  { suivi: '87300033', carrier: 'mondialrelay', code: '3141', lieu: 'BAR DU DERNIER JOUR, 9 RUE BANC, 56000 VANNES', jours: 0, arrH: 120, tx: 99300044 },
  { suivi: '87300034', carrier: 'mondialrelay', code: '5926', lieu: 'BAR DU DERNIER JOUR, 9 RUE BANC, 56000 VANNES', jours: 3, arrH: 20, tx: null },   // aucune identité
  { suivi: '87300022', carrier: 'mondialrelay', code: '7788', lieu: 'LIBRAIRIE DU PORT, 5 RUE DU QUAI, 29200 BREST', jours: -2, arrH: 200, tx: 99300003 },
  { suivi: '87300055', carrier: 'relaiscolis', code: '2718', lieu: 'EPICERIE DU CANAL, 4 RUE BANC, 44000 NANTES', jours: 1, arrH: 26, tx: 99300049 },
];
const TX50 = Array.from({ length: 50 }, (_, i) => 99300000 + i);
function baseBandes() {
  const b = base();
  const uid = b.accounts[0].vinted_user_id;
  const my = (b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`) || {}).data.payload.my_orders;
  // 50 achats IDENTIQUES (titre, prix, date) : seule la photo (le fichier, qui porte le n° de transaction) les distingue.
  for (const tx of TX50) {
    my.unshift({ transaction_id: tx, conversation_id: tx, title: TITRE, price: { amount: '64.0', currency_code: 'EUR' }, status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais",
      date: iso(-6 * J), photo: { url: `https://images1.vinted.net/t/r${tx}/f800/p.jpeg` }, transaction_user_status: 'needs_action' });
  }
  for (const c of COLIS) {
    const arr = iso(-c.arrH * H);
    b.rows.push({ id: `email_track_${c.carrier}_${c.suivi}`, data: { type: 'suivi', carrier: c.carrier, suivi: c.suivi, status: 'available', statusLabel: 'Arrivé au point de retrait',
      subject: `Votre colis ${c.suivi} est disponible`, receivedAt: arr, emailAt: arr, arriveLe: arr, code: c.code, code2: null, artTitle: TITRE, lieu: c.lieu,
      limite: c.jours == null ? null : jourParis(T0 + c.jours * J), consigne: false, account: '', ...(c.qr ? { qrB64: QR_B64, qrType: 'image/png' } : {}) } });
    if (c.tx) b.rows.push({ id: `harvest_${uid}_suivi_${c.tx}`, data: { n: 1, v: 1, tx: String(c.tx), suivi: c.suivi, source: 'journey', capturedAt: iso(-60000), transporteur: c.carrier,
      etapes: [{ t: 'Disponible pour retrait', at: arr, code: 'available_for_pickup' }], dernier: { t: 'Disponible pour retrait', at: arr, code: 'available_for_pickup' } } });
  }
  return b;
}

const releve = () => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && e.getBoundingClientRect().height > 1;
  const rgba = (c) => { const v = (String(c).match(/[\d.]+/g) || []).map(Number); return v.length >= 3 ? [v[0], v[1], v[2], v[3] == null ? 1 : v[3]] : null; };
  const orange = (c) => { const v = rgba(c); if (!v || v[3] < 0.15) return false; const [r, g, b] = v.slice(0, 3).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; if (d < 0.12) return false;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; if (h < 0) h += 360; return h >= 18 && h <= 52; };
  // Visible = a une taille ET n'est pas rogné à zéro par le repli (`.n-rp-bd-plus-in`, débordement caché).
  const visClip = (e) => { if (!vis(e)) return false; const p = e.closest('.n-rp-bd-plus-in'); if (!p) return true; const a = e.getBoundingClientRect(), c = p.getBoundingClientRect(); return Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1; };
  const racine = document.querySelector('.n-rp-bandes');
  const groupes = [...document.querySelectorAll('[data-bd-transp]')].map((g) => ({ transp: g.getAttribute('data-bd-transp'),
    logo: (() => { const l = g.querySelector('.n-rp-bd-transp [data-marque]'); return l ? { marque: l.getAttribute('data-marque'), h: Math.round(l.getBoundingClientRect().height) } : null; })(),
    nom: ((g.querySelector('.n-rp-bd-transp') || {}).textContent || '').trim(),
    points: [...g.querySelectorAll('[data-bd-bloc]')].map((bl) => ({ nom: (bl.querySelector('[data-bd-point]') || {}).getAttribute ? bl.querySelector('[data-bd-point]').getAttribute('data-bd-point') : '',
      jours: [...bl.querySelectorAll('[data-bd-colis]')].map((li) => li.getAttribute('data-bd-jours')),
      arrivees: [...bl.querySelectorAll('[data-bd-colis]')].map((li) => li.getAttribute('data-bd-arrivee') || ''),
      codes: [...bl.querySelectorAll('[data-bd-colis]')].map((li) => (li.querySelector('code[data-bd-code]') || { getAttribute: () => '' }).getAttribute('data-bd-code')) })) }));
  const bandes = [...document.querySelectorAll('[data-bd-colis]')].map((li) => {
    const corps = li.querySelector('.n-rp-bd-corps'), code = li.querySelector('code[data-bd-code]'), qr = li.querySelector('[data-bd-qr-btn]'), droite = li.querySelector('.n-rp-bd-droite');
    const rc = corps.getBoundingClientRect(), rk = code ? code.getBoundingClientRect() : null, rq = qr ? qr.getBoundingClientRect() : null, rd = droite.getBoundingClientRect();
    const photo = li.querySelector('[data-bd-photo]');
    return { id: li.getAttribute('data-bd-colis'), tx: li.getAttribute('data-bd-tx') || '', identite: li.getAttribute('data-bd-identite'), h: Math.round(rc.height),
      code: code ? { txt: code.getAttribute('data-bd-code'), px: parseFloat(getComputedStyle(code).fontSize), casse: code.classList.contains('is-casse'),
        deborde: code.scrollWidth > code.clientWidth + 1 || code.scrollHeight > code.clientHeight + 1 || rk.right > rc.right + 0.5 || (rq && rk.right > rq.left + 0.5) || rk.right > rd.left + 0.5 } : null,
      qr: li.getAttribute('data-bd-qr') === '1', qrImg: !!(qr && qr.querySelector('img')), qrH: rq ? Math.round(rq.height) : 0,
      photo: photo ? photo.getAttribute('data-bd-photo') : '', img: photo ? (photo.querySelector('img') || {}).src || '' : '', titre: (li.querySelector('[data-bd-titre]') || {}).textContent || '',
      oranges: [li, ...li.querySelectorAll('*')].filter(vis).filter((e) => { const s = getComputedStyle(e); return orange(s.color) || orange(s.backgroundColor); }).length };
  });
  const adressesVues = racine ? [...racine.querySelectorAll('[data-rp-adresse], [data-rp-horaires], [data-rp-itineraire]')].filter(visClip).length : -1;
  return { groupes, bandes, adressesVues, W: innerWidth };
};

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseBandes();
  // B0 la règle elle-même (src/retraitsVue.js, pure) : le plus récent d'abord ; sans arrivée lue, le dernier état prouvé ;
  // aucune date ⇒ en DERNIER (date inconnue, jamais devinée) — même s'il est le plus pressé.
  {
    const vue = await import(require('url').pathToFileURL(path.join(__dirname, '..', '..', 'src', 'retraitsVue.js')).href);
    const c = (k, extra) => ({ k, code: '1' + k.length, ...extra });
    const pts = [
      { nom: 'P1', transporteurs: ['mondialrelay'], arrives: [c('vieux', { arrivee: T0 - 9 * J, limite: jourParis(T0 - J) }), c('sansdate', { limite: jourParis(T0 - 3 * J) }), c('neuf', { arrivee: T0 - H }), c('etat', { etatAt: iso(-2 * J) })] },
      { nom: 'P2', transporteurs: ['chronopost'], arrives: [c('trajet', { trajet: { etapes: [{ lue: true, at: iso(-30 * 60000) }, { lue: false, at: iso(0) }] } })] },
      { nom: 'P3', transporteurs: ['relaiscolis'], arrives: [c('rien', {})] },
    ];
    const g = vue.grouperBandes(pts);
    const ordreG = g.map((x) => x.transp), ordreC = (g.find((x) => x.transp === 'mondialrelay') || { points: [] }).points.flatMap((bl) => bl.colis.map((x) => x.k));
    dit(JSON.stringify(ordreG) === '["chronopost","mondialrelay","relaiscolis"]', `B0 groupes par leur colis le plus récent, sans date en dernier : ${ordreG.join(' → ')}`, g);
    dit(JSON.stringify(ordreC) === '["neuf","etat","vieux","sansdate"]', `B0 colis : arrivée, sinon état prouvé, sans date en dernier : ${ordreC.join(' → ')}`, ordreC);
    const d = typeof vue.dateRangeColis === 'function' ? vue.dateRangeColis({ limite: '2026-12-01' }) : { absente: true };
    dit(d.ms === null && d.source === 'inconnue', 'B0 aucune date lue ⇒ « inconnue », rien deviné (ni la limite, ni aujourd\'hui)', d);
  }
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── À retirer en bandes · ${W} · ${th}`);
      const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: 2 });
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.setItem('vrm_banc_retrait_variante', 'bandes'); localStorage.setItem('vrm_achats_vue', 'tableau'); /* (5 déc.) le défaut est la « liste » de main (4 déc., Julien) ; Achats s'ouvre sur sa vitrine : les bandes vivent sous « Tableau détaillé » */ } catch (_) {} });
      if (MUT === 'css-code') await pg.addInitScript(() => { const f = () => { const s = document.createElement('style'); s.textContent = 'html body .n-rp-bd-code.n-rp-bd-code{font-size:30px!important;white-space:nowrap!important;overflow:visible!important}'; document.head.appendChild(s); }; if (document.head) f(); else document.addEventListener('DOMContentLoaded', f); });
      await pg.reload({ waitUntil: 'domcontentloaded' });
      await pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
      const vu = await attendre(pg, (n) => document.querySelectorAll('[data-bd-colis]').length >= n, 60000, COLIS.length);
      await pg.waitForTimeout(1500);
      const r = await pg.evaluate(releve);
      dit(vu && r.bandes.length === COLIS.length, `les ${COLIS.length} colis en bandes (${r.bandes.length})`, r.bandes.map((x) => x.id));
      // B1 (4 déc., Julien : « le plus récent en haut et le plus vieux en bas ») l'ordre des groupes, des points, des colis :
      // par ARRIVÉE au point (data-bd-arrivee, la date qui range), la plus récente d'abord ; un groupe par son colis le plus récent.
      const ordreT = r.groupes.map((g) => g.transp);
      dit(JSON.stringify(ordreT) === JSON.stringify(['mondialrelay', 'relaiscolis', 'chronopost']), `B1 transporteurs du plus récent : ${ordreT.join(' → ')}`, ordreT);
      dit(r.groupes.length === 3 && r.groupes.every((g) => g.logo && g.logo.marque === g.transp && g.logo.h >= 28 && g.logo.h <= 32 && g.nom.length > 2), 'B9 le LOGO de chaque transporteur (28–32 px), son nom en texte à côté', r.groupes.map((g) => [g.transp, g.logo, g.nom]));
      const mr = r.groupes.find((g) => g.transp === 'mondialrelay');
      const ordreP = mr ? mr.points.map((p) => p.nom) : [];
      dit(ordreP.length === 3 && /BAR/i.test(ordreP[0]) && /TABAC/i.test(ordreP[1]) && /LIBRAIRIE/i.test(ordreP[2]), `B1 points de Mondial Relay du plus récent : ${ordreP.join(' → ')}`, ordreP);
      const ka = (a) => (a === '' ? -Infinity : Number(a));
      const datees = r.groupes.every((g) => g.points.every((p) => p.arrivees.every((a) => a !== '')));
      const triesDedans = r.groupes.every((g) => g.points.every((p) => p.arrivees.every((a, i) => i === 0 || ka(p.arrivees[i - 1]) >= ka(a))));
      const toutes = r.groupes.flatMap((g) => g.points.map((p) => ka(p.arrivees[0])));
      const blocsTries = r.groupes.every((g) => g.points.every((p, i) => i === 0 || ka(g.points[i - 1].arrivees[0]) >= ka(p.arrivees[0])));
      const bar = mr && mr.points.find((p) => /BAR/i.test(p.nom));
      const arrBar = COLIS.filter((c) => /BAR/.test(c.lieu)).sort((x, y) => x.arrH - y.arrH).map((c) => c.code);
      dit(datees && triesDedans && blocsTries && toutes.length === 5 && bar && JSON.stringify(bar.codes) === JSON.stringify(arrBar), `B1 dans un point, les colis du plus récent au plus vieux (BAR : ${bar ? bar.codes.join(' → ') : '?'})`, r.groupes);
      // B2 hauteur
      dit(r.bandes.every((x) => x.h >= 60 && x.h <= 80), 'B2 chaque bande entre 60 et 80 px', r.bandes.map((x) => [x.id, x.h]));
      // B3 code jamais coupé
      dit(r.bandes.every((x) => x.code && !x.code.deborde && x.code.px >= 16), 'B3 aucun code coupé ni débordant, ≥ 16 px', r.bandes.map((x) => [x.id, x.code]));
      const long = r.bandes.find((x) => x.code && x.code.txt === 'AB12CD34EF');
      if (W < 600) dit(long && (long.code.casse || long.code.px < 24) && !long.code.deborde, 'B3 le code long rétrécit puis passe à la ligne (jamais rogné)', long);
      // B4 QR seulement s'il existe
      const avecQr = r.bandes.filter((x) => x.qr).map((x) => x.id).sort();
      const attendusQr = COLIS.filter((c) => c.qr).length;
      dit(avecQr.length === attendusQr && r.bandes.every((x) => x.qr === x.qrImg) && r.bandes.filter((x) => x.qr).every((x) => x.qrH >= 44), `B4 QR en vignette sur ${avecQr.length} bande(s) seulement (attendu ${attendusQr}), cible ≥ 44 px`, r.bandes.map((x) => [x.id, x.qr, x.qrImg, x.qrH]));
      // B5 identité : 50 achats identiques
      const parSuivi = (x) => COLIS.find((c) => String(x.id).includes(c.suivi));
      const mauvaises = r.bandes.filter((x) => { const c = parSuivi(x); if (!c) return true;
        if (!c.tx) return x.identite !== 'aucune' || !!x.photo || !!x.img || x.tx !== '';
        return x.tx !== String(c.tx) || !x.photo.includes('r' + c.tx + '/') || (x.img && !x.img.includes('r' + c.tx)) || TX50.some((t) => t !== c.tx && x.photo.includes('r' + t + '/')); });
      dit(r.bandes.length === COLIS.length && !mauvaises.length, 'B5 50 achats identiques : chaque bande a la photo de SON achat ; le colis sans identité n\'en a aucune', mauvaises);
      const sans = r.bandes.find((x) => x.identite === 'aucune');
      dit(sans && sans.titre && !sans.titre.includes('Nike'), 'B5 sans identité : « pas relié » (jamais le titre de l\'e-mail, partagé par 50 achats)', sans);
      dit(r.bandes.every((x) => !x.oranges), 'B8 aucun orange ni ambre', r.bandes.filter((x) => x.oranges).map((x) => x.id));
      // B6 adresse repliée par défaut, dépliée au toucher, repliée au second
      dit(r.adressesVues === 0, `B6 ni adresse, ni horaires, ni Itinéraire visibles d'abord (${r.adressesVues})`);
      await pg.screenshot({ path: path.join(SHOTS, `bandes-${W}-${th}.png`) });
      const btn = pg.locator('button[data-bd-point]').filter({ hasText: /TABAC/i }).first();
      const fini = (etat) => attendre(pg, (e) => { const b = [...document.querySelectorAll('button[data-bd-point]')].find((x) => /TABAC/i.test(x.textContent)); const p = b && document.getElementById(b.getAttribute('aria-controls'));
        return !!b && b.getAttribute('aria-expanded') === e && !!p && p.getAnimations({ subtree: true }).length === 0; }, 5000, etat);
      await btn.click({ timeout: 5000 }).catch(() => {});
      await fini('true'); await pg.waitForTimeout(100);
      const ouvert = await pg.evaluate(() => { const bl = [...document.querySelectorAll('[data-bd-bloc]')].find((e) => /TABAC/i.test(e.textContent)); if (!bl) return null; const vis = (e) => { if (!e || e.getBoundingClientRect().height <= 4) return false; const p = e.closest('.n-rp-bd-plus-in'); const a = e.getBoundingClientRect(), c = p ? p.getBoundingClientRect() : a; return Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 4; };
        return { exp: bl.querySelector('button[data-bd-point]').getAttribute('aria-expanded'), adresse: vis(bl.querySelector('[data-rp-adresse]')), iti: vis(bl.querySelector('[data-rp-itineraire]')), autres: [...document.querySelectorAll('[data-bd-plus="1"]')].length }; });
      dit(ouvert && ouvert.exp === 'true' && ouvert.adresse && ouvert.iti && ouvert.autres === 1, 'B6 le toucher du point déplie SON adresse et Itinéraire (un seul point ouvert)', ouvert);
      await pg.screenshot({ path: path.join(SHOTS, `point-ouvert-${W}-${th}.png`) });
      await btn.click({ timeout: 5000 }).catch(() => {});
      // Le repli se lit quand l'animation est finie (le ressort peut durer) : on attend l'état, jamais un délai fixe.
      await fini('false');
      await pg.waitForTimeout(100);
      const referme = await pg.evaluate(releve).then((x) => x.adressesVues);
      dit(referme === 0, 'B6 un second toucher replie', referme);
      // B4 toucher le QR ouvre le comptoir
      const qr = pg.locator('[data-bd-qr-btn]').first();
      await qr.click({ timeout: 5000 }).catch(() => {});
      const comptoir = await attendre(pg, () => [...document.querySelectorAll('[role="dialog"], .n-feuille')].some((d) => d.getClientRects().length && /978\s*216/.test(d.textContent)), 8000);
      dit(comptoir, 'B4 toucher le QR ouvre le comptoir sur CE colis (son code en grand)');
      await pg.screenshot({ path: path.join(SHOTS, `qr-${W}-${th}.png`) });
      await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(700);
      // B7 toucher une bande ouvre le détail du point
      await pg.evaluate(() => { const li = [...document.querySelectorAll('[data-bd-colis]')].find((e) => /XW800000001TS/.test(e.getAttribute('data-bd-colis'))); if (li) li.querySelector('.n-rp-bd-corps').click(); });
      const det = await attendre(pg, () => document.querySelectorAll('[data-rp-detail-point] [data-rp-colis]').length >= 2, 8000);
      await pg.waitForTimeout(700);
      const codes = await pg.evaluate(() => [...document.querySelectorAll('[data-rp-detail-point] [data-rp-colis]')].map((li) => (li.getAttribute('data-rp-code') || '').replace(/\s+/g, '')));
      dit(det && codes.includes('978216') && codes.includes('AB12CD34EF'), 'B7 toucher une bande ouvre le détail du point (ses colis, leurs codes)', codes);
      await pg.screenshot({ path: path.join(SHOTS, `detail-${W}-${th}.png`) });
      dit(!erreurs.length, 'B8 aucune erreur de page', erreurs.slice(0, 3));
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
