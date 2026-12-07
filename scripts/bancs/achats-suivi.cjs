require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  ACHATS : LE TRANSPORTEUR, LE SUIVI, LE POINT ET LE CODE DE CHAQUE ACHAT (29 nov. 2026, lot achats-suivi)
//  Julien (capture, Achats à l'ordinateur, sombre) : sur ~10 lignes, UNE seule montrait transporteur et n° de suivi ;
//  toutes les autres « — » dans Transporteur, N° de suivi et Code, même « Arrivé » ou « En route ». « Je veux que tu
//  affiches les transporteurs, le code de suivi etc. ; en haut le design des colis à retirer doit être mieux. »
//  Base INVENTÉE aux FORMES mesurées en lecture seule le 29 nov. (nombres seulement) :
//    · 71 achats de novembre ; 20 ont leur ligne `harvest_{uid}_suivi_{tx}` (n° + transporteur) ; 0 a sa transaction ;
//    · l'e-mail Vinted « ton achat t'attend / a été livré » (`email_track_autre_conv-{conversation}`, `source:
//      'vinted-commande'`, carrier « autre », AUCUN n° de suivi) porte le POINT (`lieu`), parfois le CODE, relié à
//      l'achat par SA conversation (une identité) — sur 38 des 51 achats sans ligne de suivi ;
//    · les statuts d'achats sont lus par l'extension dans « Mes commandes » : lus il y a 6 jours.
//  Mesures RENDUES (data-* et nombres, jamais un libellé) — 1512 (tableau) et 390 (rangées), clair et sombre :
//    T1 l'achat AVEC sa ligne de suivi : logo + transporteur, n° de suivi et son lien ;
//    T2 l'achat au point, relié par SA conversation : le POINT et le CODE dans la ligne (avant : « — » partout) ;
//    T3 ce qui n'est pas su porte SA raison (`data-achat-manque`) et la phrase est dite UNE fois en tête, pas sur chaque ligne ;
//    T4 « statuts pas relus depuis N j » dit UNE fois quand la lecture des commandes a plus de 24 h (avant : « à l'instant ») ;
//    T5 « N sur M achats » quand le filtre Statut cache des lignes ;
//    T6 tous les prix au même format (« 20,00 € ») ;
//    T7 la barre collante est OPAQUE : rien ne transparaît dessous après défilement ;
//    T8 un achat sans photo sur sa commande montre celle de SA transaction (identité) ;
//    R1 « À retirer » (tête d'Achats) : un point = une carte, le code (gros), la date limite, le transporteur, rien de caché.
//  `BANC_DIST=<dist d'avant>` pour le juger sur l'ancien build (il DOIT rougir) ; `SHOTS=` les captures.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-achats-suivi');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '1512,390').map(Number);
const THEMES = liste('THEMES', 'sombre,clair');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const J = 86400000, H = 3600000;
const NOW = Date.now();
const iso = (ms) => new Date(NOW + ms).toISOString();
const jour = (ms) => new Date(NOW + ms).toISOString().slice(0, 10);

// Les achats inventés : [clé, tx, conversation, titre, prix, statut Vinted, tus, il y a (j), extra]
const TX = 99410000;
const A = {
  suivi: { tx: TX + 1, conv: 'conv-aaaa0001', titre: 'Nike Dunk Low banc 42', prix: '20.0', status: "Commande expédiée et en cours d'acheminement ! ", tus: 'waiting', j: 3 },
  point: { tx: TX + 2, conv: 'conv-aaaa0002', titre: 'Adidas Gazelle banc 41', prix: '13.67', status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", tus: 'needs_action', j: 6 },
  livre: { tx: TX + 3, conv: 'conv-aaaa0003', titre: 'Asics Gel-1130 banc 43', prix: '11.0', status: "Transaction finalisée - L'acheteur a validé la commande", tus: 'completed', j: 9 },
  route: { tx: TX + 4, conv: 'conv-aaaa0004', titre: 'New Balance 530 banc 40', prix: '25.5', status: "Commande expédiée et en cours d'acheminement ! ", tus: 'waiting', j: 10 },
  paye: { tx: TX + 5, conv: 'conv-aaaa0005', titre: 'Salomon XT-6 banc 44', prix: '48.0', status: 'Paiement validé', tus: 'waiting', j: 12 },
  annule: { tx: TX + 7, conv: 'conv-aaaa0007', titre: 'Vans Old Skool banc 42', prix: '19.0', status: 'Remboursement validé', tus: 'failed', j: 4 },
  chrono: { tx: TX + 6, conv: 'conv-aaaa0006', titre: 'Puma Speedcat banc 39', prix: '30.0', status: "Commande expédiée et en cours d'acheminement ! ", tus: 'waiting', j: 2, sansPhoto: true },
};
const SUIVI_MR = '87410001', SUIVI_CH = 'XW741000006TS';
const CODE_POINT = '482913', CODE_CH = '735512';
function baseSuivi() {
  const b = base();
  const uid = b.accounts[0].vinted_user_id;
  const ligne = b.rows.find((r) => r.id === `harvest_${uid}_orders_purchased`);
  // Les commandes lues il y a 6 jours (l'extension ne les a pas relues depuis) — sur CHAQUE compte.
  for (const a of b.accounts) { const l = b.rows.find((r) => r.id === `harvest_${a.vinted_user_id}_orders_purchased`); if (l) l.data.capturedAt = iso(-6 * J); }
  const achats = ligne.data.payload.my_orders;
  for (const k of Object.keys(A).reverse()) {
    const x = A[k];
    achats.unshift({ transaction_id: x.tx, conversation_id: x.conv, title: x.titre, price: { amount: x.prix, currency_code: 'EUR' }, status: x.status, transaction_user_status: x.tus,
      date: iso(-x.j * J), ...(x.sansPhoto ? {} : { photo: { url: `https://images1.vinted.net/t/a${x.tx}/f800/p.jpeg` } }) });
  }
  // T1 : la ligne de suivi Vinted (n° + transporteur), la forme de l'extension (5.403).
  b.rows.push({ id: `harvest_${uid}_suivi_${A.suivi.tx}`, data: { n: 1, v: 1, tx: String(A.suivi.tx), suivi: SUIVI_MR, source: 'journey', capturedAt: iso(-H), transporteur: 'mondialrelay',
    suivisVinted: [SUIVI_MR], transporteursVinted: ['mondialrelay'], suiviCourant: SUIVI_MR, suivisLusAt: iso(-H),
    etapes: [{ t: 'Colis en transit', at: iso(-20 * H), code: 'in_transit' }], dernier: { t: 'Colis en transit', at: iso(-20 * H), code: 'in_transit' } } });
  // T2 : l'e-mail Vinted « ton achat t'attend » relié par SA conversation (aucun n°), avec le point et le code.
  b.rows.push({ id: `email_track_autre_${A.point.conv}`, data: { type: 'suivi', carrier: 'autre', suivi: '', source: 'vinted-commande', forme: 'ici', conv: A.point.conv, cleLigne: 'conv:' + A.point.conv,
    status: 'available', statusLabel: 'Ton achat t’attend', subject: 'Ton achat t’attend au point relais', receivedAt: iso(-26 * H), emailAt: iso(-26 * H), arriveLe: iso(-26 * H),
    lieu: 'TABAC DU BANC, 3 RUE DES ESSAIS, 22100 DINAN', code: CODE_POINT, limite: jour(2 * J), artTitle: A.point.titre, account: '' } });
  // L'achat livré (forme « livre ») : le point où il a été retiré, aucun n°.
  b.rows.push({ id: `email_track_autre_${A.livre.conv}`, data: { type: 'suivi', carrier: 'autre', suivi: '', source: 'vinted-commande', forme: 'livre', conv: A.livre.conv, cleLigne: 'conv:' + A.livre.conv,
    status: 'delivered', statusLabel: 'Livré', subject: 'Ton achat a été livré', receivedAt: iso(-7 * J), emailAt: iso(-7 * J), lieu: 'PRESSING BANC, 8 AVENUE DES TESTS, 35400 SAINT-MALO', artTitle: A.livre.titre, account: '' } });
  // L'achat Chronopost : ligne de suivi + e-mail du transporteur (point, code, limite) par SON n°, et la photo dans SA transaction.
  b.rows.push({ id: `harvest_${uid}_suivi_${A.chrono.tx}`, data: { n: 1, v: 1, tx: String(A.chrono.tx), suivi: SUIVI_CH, source: 'journey', capturedAt: iso(-H), transporteur: 'chronopost',
    etapes: [{ t: 'Disponible au point relais', at: iso(-5 * H), code: 'available_for_pickup' }], dernier: { t: 'Disponible au point relais', at: iso(-5 * H), code: 'available_for_pickup' } } });
  b.rows.push({ id: `email_track_chronopost_${SUIVI_CH}`, data: { type: 'suivi', carrier: 'chronopost', suivi: SUIVI_CH, status: 'available', statusLabel: 'Arrivé au point de retrait',
    subject: `Votre colis ${SUIVI_CH} est disponible`, receivedAt: iso(-5 * H), emailAt: iso(-5 * H), arriveLe: iso(-5 * H), code: CODE_CH, lieu: 'RELAIS BANC, 12 RUE DES LILAS, 35000 RENNES', limite: jour(5 * J), account: '' } });
  b.rows.push({ id: `harvest_${uid}_txn_${A.chrono.tx}`, data: { capturedAt: iso(-H), payload: { transaction: { id: A.chrono.tx, user_side: 'buyer', item_photo: { url: `https://images1.vinted.net/t/tx${A.chrono.tx}/f800/p.jpeg` }, status: 300, status_title: 'Expédié' } } } });
  return b;
}

const releveTableau = () => {
  const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const t = document.querySelector('[data-achats-tableau]'); if (!t) return null;
  const lignes = [...t.querySelectorAll('[data-achat-tx]')].filter(vis).map((r) => {
    const col = (k) => r.querySelector(`[data-tt-col="${k}"]`);
    const txt = (k) => ((col(k) || {}).innerText || '').trim();
    // (2 déc., lot achats-kops) Le n° de suivi vit DANS la cellule du transporteur (sous le logo), le prix sous le titre de l'article.
    const cSuivi = col('suivi') || (col('transporteur') && col('transporteur').querySelector('[data-achat-suivi]'));
    return { tx: r.getAttribute('data-achat-tx'), transporteur: txt('transporteur'), logo: !!(col('transporteur') && col('transporteur').querySelector('svg, img')), suivi: ((cSuivi || {}).innerText || '').trim(),
      // (1er déc., lot achats-colis) Sous l'intertitre de SON point, le point est écrit dans l'intertitre (une fois), la ligne garde le code.
      lienSuivi: !!(cSuivi && cSuivi.querySelector('a[href]')), retrait: [(() => { let p = r.previousElementSibling; while (p && !p.hasAttribute('data-tt-groupe')) p = p.previousElementSibling; const g = p && p.querySelector('[data-ac-point]'); return g ? g.textContent : ''; })(), txt('retrait') || txt('code')].filter(Boolean).join(' · '), prix: txt('prix') || (((r.querySelector('.n-tt-article-sous') || {}).innerText || '').match(/\d[\d\s]*,\d\d\s?€/) || [''])[0],
      manque: [...r.querySelectorAll('[data-achat-manque]')].map((e) => e.getAttribute('data-achat-manque')),
      photo: (() => { const i = r.querySelector('img'); return i ? i.getAttribute('src') || '' : ''; })() };
  });
  const cols = [...t.querySelectorAll('[data-tt-th]')].filter(vis).map((e) => e.getAttribute('data-tt-th'));
  const nombre = ((t.querySelector('.n-tt-nombre-texte') || {}).textContent || '').trim();
  const pourquoi = [...document.querySelectorAll('[data-achats-manque-phrase]')].filter(vis).map((e) => e.getAttribute('data-achats-manque-phrase'));
  const vieux = [...document.querySelectorAll('[data-achats-statuts-vieux]')].filter(vis).map((e) => e.getAttribute('data-achats-statuts-vieux'));
  const maj = ((t.querySelector('.n-tt-maj, [data-tt-maj]') || {}).textContent || '').trim();
  return { lignes, cols, nombre, pourquoi, vieux, maj };
};

async function monter(nav, W, th, b) {
  const o = await ouvrir(nav, { W, sombre: th === 'sombre', b, url: '/?tab=achats', dsf: W < 600 ? 2 : 1 });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.removeItem('vrm_tableau_achats'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  const b = baseSuivi();
  try {
    for (const W of LARG) for (const th of THEMES) {
      console.log(`\n── Achats · suivi · ${W} · ${th}`);
      const { ctx, pg, erreurs } = await monter(nav, W, th, b);
      const tel = W < 600;
      // R1 — À retirer : les deux colis au point (conversation, n° Chronopost), chacun dans UNE carte.
      const vuR = await attendre(pg, () => document.querySelectorAll('[data-rp-point] [data-rp-colis]').length >= 2, 45000);
      await pg.waitForTimeout(1500);
      const R = await pg.evaluate(([c1, c2]) => {
        const vis = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const cartes = [...document.querySelectorAll('[data-rp-point]')].filter(vis);
        const codes = cartes.flatMap((c) => [...c.querySelectorAll('[data-rp-colis]')].filter(vis).map((li) => li.getAttribute('data-rp-code')));
        const tailleCode = (code) => { const li = document.querySelector(`[data-rp-colis][data-rp-code="${code}"]`); const g = li && li.querySelector('.n-rp-code-g, [data-rp-code-grand]'); return g ? Math.round(parseFloat(getComputedStyle(g).fontSize)) : 0; };
        const debord = cartes.some((c) => { const r = c.getBoundingClientRect(); return [...c.querySelectorAll('*')].filter(vis).some((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && (q.right > r.right + 1 || q.left < r.left - 1); }); });
        const rouge = cartes.some((c) => [...c.querySelectorAll('*')].filter(vis).some((e) => { const m = getComputedStyle(e).color.match(/\d+/g); return m && +m[0] > 180 && +m[1] < 80 && +m[2] < 80; }));
        const sansNom = cartes.filter((c) => c.querySelector('[data-rp-logo="autre"]') || /^\s*Transporteur\b/.test(((c.querySelector('[data-rp-sous-titre]') || {}).textContent || ''))).length;
        return { n: cartes.length, codes, t1: tailleCode(c1), t2: tailleCode(c2), debord, rouge, sansNom,
          limites: cartes.map((c) => !!c.querySelector('[data-rp-rebours], [data-rp-limite-colis]')), logos: cartes.map((c) => !!c.querySelector('.n-rp-logo svg, .n-rp-logo img')) };
      }, [CODE_POINT, CODE_CH]);
      dit(vuR && R.codes.includes(CODE_POINT) && R.codes.includes(CODE_CH) && R.codes.filter((c) => c === CODE_POINT).length === 1, `R1 à retirer : un point = une carte, chaque code une fois (${R.n} cartes, ${R.codes.join(',')})`, R);
      dit(R.t1 >= (tel ? 22 : 28) && R.t2 >= (tel ? 22 : 28), `R1 le code en gros (${R.t1} px, ${R.t2} px ; avant : 19)`, R);
      dit(!R.debord && !R.rouge, 'R1 rien ne déborde de sa carte, aucun rouge', R);
      dit(R.sansNom === 0, `R1 un point dont le transporteur n'est pas nommé (e-mail de Vinted) : l'épingle, jamais « Transporteur » ni un carré vide (${R.sansNom})`, R);
      await pg.screenshot({ path: path.join(SHOTS, `retirer-${W}-${th}.png`) });
      if (!tel) {
        // ── Le tableau
        const vu = await attendre(pg, (tx) => !!document.querySelector(`[data-achats-tableau] [data-achat-tx="${tx}"]`), 30000, String(A.chrono.tx));
        // (1er déc., lot achats-colis) Le tableau est RANGÉ (à retirer par point, en route, historique) : les achats du banc, retrouvés
        // par la recherche, tiennent tous dans la première page.
        await pg.fill('[data-achats-tableau] [data-tt-recherche] input', 'banc').catch(() => {});
        await pg.waitForTimeout(800);
        const T = await pg.evaluate(releveTableau);
        const L = (k) => (T && T.lignes.find((l) => l.tx === String(A[k].tx))) || {};
        dit(vu && /Mondial Relay/.test(L('suivi').transporteur) && L('suivi').logo && L('suivi').suivi.includes(SUIVI_MR) && L('suivi').lienSuivi, `T1 ligne de suivi : transporteur + logo + n° + lien (« ${L('suivi').transporteur} · ${L('suivi').suivi} »)`, L('suivi'));
        dit(/TABAC DU BANC/i.test(L('point').retrait) && L('point').retrait.includes(CODE_POINT), `T2 relié par SA conversation : le point et le code dans la ligne (« ${L('point').retrait} »)`, L('point'));
        dit(/RELAIS BANC/i.test(L('chrono').retrait) && L('chrono').retrait.includes(CODE_CH) && /Chronopost/.test(L('chrono').transporteur), `T2 relié par SON n° : point, code, Chronopost (« ${L('chrono').retrait} »)`, L('chrono'));
        const sansSuivi = ['point', 'livre', 'route', 'paye'].map(L);
        dit(sansSuivi.every((l) => l.manque && l.manque.length > 0) && T.pourquoi.length >= 1 && T.pourquoi.length <= 2, `T3 ce qui manque porte SA raison (${sansSuivi.map((l) => (l.manque || []).join('+')).join(' · ')}), dite une fois en tête (${T.pourquoi.join(',')})`, { sansSuivi, p: T.pourquoi });
        dit(T.vieux.length === 1 && Number(T.vieux[0]) >= 5, `T4 statuts pas relus depuis ${T.vieux[0]} j, dit une fois (barre : « ${T.maj} »)`, T.vieux);
        dit(/\bsur\b/.test(T.nombre), `T5 le filtre Statut cache les annulés : « ${T.nombre} »`, T.nombre);
        const prix = T.lignes.map((l) => l.prix).filter(Boolean);
        dit(prix.length >= 6 && prix.every((p) => /\d,\d\d\s?€/.test(p)), `T6 un seul format de prix (${prix.slice(0, 6).join(' · ')})`, prix.filter((p) => !/\d,\d\d\s?€/.test(p)));
        dit(/tx99410006/.test(L('chrono').photo), `T8 sans photo sur la commande : celle de SA transaction (${L('chrono').photo.slice(0, 60)})`, L('chrono'));
        // T7 — la barre collante est opaque après défilement : aucun pixel de ligne ne passe sous elle.
        await pg.evaluate(() => { const t = document.querySelector('[data-achats-tableau]'); let sc = t; while (sc && sc !== document.documentElement && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight + 2)) sc = sc.parentElement; (sc || document.scrollingElement).scrollTop += t.getBoundingClientRect().top + 900; });
        await pg.waitForTimeout(600);
        const op = await pg.evaluate(() => {
          const c = document.querySelector('[data-achats-tableau] .n-tt-colle'); if (!c) return { absent: true };
          const r = c.getBoundingClientRect();
          const fonds = []; let e = c; while (e && e !== document.body) { fonds.push(getComputedStyle(e).backgroundColor); if (getComputedStyle(e).position === 'sticky') break; e = e.parentElement; }
          const alpha = (s) => { const m = String(s).match(/rgba?\(([^)]+)\)/); if (!m) return 1; const v = m[1].split(',').map(Number); return v.length > 3 ? v[3] : 1; };
          // De HAUT de l'écran au pied de la barre collante : aucune ligne du tableau (ni sa vignette) ne doit être touchable.
          const pts = []; for (let x = r.left + 20; x < r.right - 20; x += 60) for (let y = 0; y < r.bottom - 2; y += 3) { const h = document.elementFromPoint(x, y); if (h && !c.contains(h) && h.closest('[data-achat-tx]')) pts.push([Math.round(x), Math.round(y)]); }
          return { alpha: alpha(getComputedStyle(c).backgroundColor), passe: pts.length, premiers: pts.slice(0, 4), top: Math.round(r.top) };
        });
        dit(!op.absent && op.alpha >= 0.99 && op.passe === 0, `T7 barre collante opaque, rien au-dessus ni dessous (alpha ${op.alpha}, ${op.passe} point de ligne visible)`, op);
        await pg.screenshot({ path: path.join(SHOTS, `tableau-defile-${W}-${th}.png`) });
        await pg.evaluate(() => { window.scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; }); });
        await pg.waitForTimeout(400);
        const el = await pg.$('[data-achats-tableau]');
        if (el) { await el.scrollIntoViewIfNeeded().catch(() => {}); await pg.waitForTimeout(300); }
        await pg.screenshot({ path: path.join(SHOTS, `tableau-${W}-${th}.png`) });
      } else {
        // ── Le téléphone : la rangée dit le transporteur (logo + nom), ou le point. Les rangées se montrent par paquets : on défile.
        const trouve = async (tx) => { for (let i = 0; i < 25; i++) { const ok = await pg.evaluate((t) => { const e = document.querySelector(`.vrm-buy-row[data-achat-tx="${t}"], .ak-carte-tel[data-achat-tx="${t}"]`); if (e) { e.scrollIntoView({ block: 'center' }); return true; } const d = [...document.querySelectorAll('*')].find((x) => /(auto|scroll)/.test(getComputedStyle(x).overflowY) && x.scrollHeight > x.clientHeight + 2); (d || document.scrollingElement).scrollTop += 700; return false; }, tx); if (ok) return true; await pg.waitForTimeout(250); } return false; };
        // (2 déc., lot achats-kops) Au téléphone, une CARTE par achat ; sous l'intertitre de SON point, le point est dans l'intertitre.
        const ligneTel = (tx) => pg.evaluate((t) => { const e = document.querySelector(`.vrm-buy-row[data-achat-tx="${t}"], .ak-carte-tel[data-achat-tx="${t}"]`); if (!e) return null;
          let p = e.previousElementSibling; while (p && !p.hasAttribute('data-tt-groupe')) p = p.previousElementSibling; const g = p && p.querySelector('[data-ac-point]');
          return { txt: e.innerText.replace(/\s+/g, ' ').trim(), logo: !!e.querySelector('[data-achat-transporteur] svg, [data-achat-transporteur] img, .ak-ct-transp svg, .ak-ct-transp img'), point: ((e.querySelector('[data-achat-point]') || {}).textContent || '') || (g ? g.textContent : '') }; }, tx);
        await trouve(String(A.suivi.tx)); const ts = await ligneTel(String(A.suivi.tx));
        dit(!!ts && ts.logo && ts.txt.includes(SUIVI_MR), `T1 tél. : logo du transporteur et n° sur la rangée (« ${ts && ts.txt.slice(0, 90)} »)`, ts);
        await trouve(String(A.point.tx)); const tp = await ligneTel(String(A.point.tx));
        dit(!!tp && /Tabac du Banc/i.test(tp.point), `T2 tél. : le point sur la rangée (« ${tp && tp.point} »)`, tp);
        await trouve(String(A.chrono.tx)); const tc = await ligneTel(String(A.chrono.tx));
        dit(!!tc && tc.logo && /Relais Banc/i.test(tc.point), `T2 tél. : Chronopost et son point (« ${tc && tc.point} »)`, tc);
        const deb = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        dit(deb <= 0, `tél. : aucun défilement horizontal (${deb})`);
        await pg.screenshot({ path: path.join(SHOTS, `rangees-${W}-${th}.png`), fullPage: false });
      }
      dit(erreurs.length === 0, `aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} achats-suivi : ${ok} vert(s), ${ko} rouge(s) — captures ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
