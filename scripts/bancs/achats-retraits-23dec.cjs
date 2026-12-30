// ═════════════════════════════════════════════════════════════════════════════
//  BANC « À RETIRER : OÙ ALLER, LE QR, LA DATE, LE TITRE » (23 déc., capture iPhone sombre de Julien : « je sais toujours pas où aller »,
//  « QR » écrit en très gros à la place du code, « Date limite pas sue » sur un Chronopost, « Colis Vinted Go » sans l'article, la
//  vignette grise, le haut d'une carte coupé sous l'en-tête). Achats → À retirer, écran natif (`vrm_design_v2`='1'),
//  390 px tactile et 1512 px, clair ET sombre. Base INVENTÉE (dépôt public) ; la vraie FORME des lignes (`email_track_*`,
//  `transp_*`, `harvest_*_suivi_*`, `harvest_*_orders_purchased`).
//    · K1 Chronopost relié par SON n° (photo, titre), code à 6 ; K2 Chronopost, retrait PAR QR (image fournie), sans article ;
//    · K3 Chronopost, aucune date écrite, arrivée lue (⇒ estimation de la garde Chronopost, « Vers le … ») ;
//    · K6 Chronopost, QR annoncé mais image illisible (⇒ « où le trouver ») ;
//    · K8 Vinted Go, point dont seul le commerce est sûr, SANS rue ni code postal (⇒ « Adresse pas reçue », « Suivi chez Vinted Go »,
//      aucun itinéraire inventé) ;
//    · K4 Vinted Go, rien lu du point (⇒ le geste « Suivi » seul, aucun itinéraire inventé) ;
//    · K7 Vinted Go, SA commande reliée par la transaction mais PAS par le même n° (⇒ titre générique, « Relier » sur CET achat).
//  Exigé (data-* et boîtes rendues, jamais un libellé) :
//    O1 adresse pas reçue ⇒ dite + « Suivi chez » (page du transporteur, n° de CE colis) ; O2 « Itinéraire » 1 lien, target=_blank,
//       Plans / Google Maps, sur l'adresse lue ; jamais inventé sur un nom sans ville sûre ; O3 point inconnu : le suivi, aucun itinéraire ;
//    Q1 retrait par QR : « Afficher le QR » (avec l'image fournie), 44 px, jamais une plaque « QR » ; le toucher ouvre le comptoir
//       qui montre le QR en grand ; Q2 QR illisible : la phrase « où le trouver », aucune image cassée ;
//    D1 date pas écrite, arrivée lue : « Vers le … » + la case « ≈ » (l'anneau reste aux dates lues, 20 déc.) + « Pourquoi ? » ;
//    L1 chaque carte porte le logo de SON transporteur (Chronopost ≠ Vinted Go) ;
//    R1 K7 sans le même n° : titre générique (aucun titre d'achat), photo absente, « Relier » proposé sur SON achat seulement ;
//       le toucher ouvre la feuille « Relier » ; K2 (aucune identité) : aucun « Relier » ; P1 K1 : SA photo ;
//    E1 en défilant, aucune carte n'est peinte au-dessus de l'en-tête collant (390 px) ; aucune page plus large que l'écran.
//  SHOTS=<dossier> : captures (regarde-les). BANC_DIST=<dist d'avant> : ROUGE.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const B = require('./_bt-commun.cjs');
const SHOTS = process.env.SHOTS || '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const MS = Date.now(), H = 3600e3, J = 24 * H;
const iso = (t) => new Date(t).toISOString();
const jour = (d) => { const x = new Date(MS + d * J); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
const UID = '111';
B.VUES['t390'] = { W: 390, H: 860, t: true, s: false }; B.VUES['t390-sombre'] = { W: 390, H: 860, t: true, s: true };
const photoDe = (i) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="hsl(${(i * 47) % 360} 45% 55%)"/><text x="60" y="70" font-size="34" text-anchor="middle" fill="#fff">${i}</text></svg>`);
const QR = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const QR_KO = 'AAAAbm90LWFuLWltYWdl';
const TX0 = 7720000;
const K = [
  { k: 'K1', c: 'chronopost', n: '09900000000201', code: 'K73015', limite: 4, arr: 1, lieu: 'DPD Pickup', achat: 1, titre: 'Blazer fictif en laine – Taille 38',
    tr: { lieuNom: 'EPICERIE FICTIVE ACCUEIL', lieuCp: '35999', lieuVille: 'VILLEBANC' } },
  { k: 'K2', c: 'chronopost', n: '09900000000202', code: null, qr: QR, limite: 4, arr: 1, lieu: 'DPD Pickup', achat: null,
    tr: { lieuNom: 'EPICERIE FICTIVE ACCUEIL', lieuCp: '35999', lieuVille: 'VILLEBANC' } },
  { k: 'K3', c: 'chronopost', n: 'XW900000203TS', code: '4821', limite: null, arr: 1, lieu: "TABAC FICTIF DES ESSAIS, 2 rue des Essais, 35997 BANCBOURG", achat: 2, titre: 'Pull fictif rayé – Taille 2' },
  { k: 'K6', c: 'chronopost', n: '09900000000206', code: null, qr: QR_KO, limite: 3, arr: 1, lieu: 'BAR FICTIF DU MARCHE, 9 place du Marché, 35995 MARCHEBANC', achat: null },
  { k: 'K8', c: 'vinted', n: 'VGS0000099000208', code: '552108', limite: 5, arr: 1, lieu: 'LIBRAIRIE FICTIVE DU PONT, GOVILLE', achat: null,
    tr: { lieuNom: 'LIBRAIRIE FICTIVE DU PONT', lieuCp: '', lieuVille: 'GOVILLE' } },
  { k: 'K4', c: 'vinted', n: 'VGS0000099000204', code: '731205', limite: 3, arr: 2, lieu: null, achat: null },
  { k: 'K7', c: 'vinted', n: 'VGS0000099000207', code: '640317', limite: 4, arr: 1, lieu: 'CAVE FICTIVE DU QUAI, 4 quai Exemple, 35994 QUAIBANC', achat: 7, suiviAchat: 'VGS0000099000999', parConv: true, titre: 'Veste fictive en jean – Taille M' },
];

function base(sombre) {
  const accounts = [{ id: 1, vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', updated_at: iso(MS - H), created_at: iso(MS - 900 * H) }];
  const cap = iso(MS - H);
  const achats = K.filter((x) => x.achat).map((x) => ({ transaction_id: TX0 + x.achat, conversation_id: 'c-banc-23-' + x.achat, title: x.titre, price: { amount: '25.0', currency_code: 'EUR' },
    status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", transaction_user_status: 'needs_action', date: iso(MS - 6 * J), photo: { url: photoDe(x.achat) } }));
  const rows = [
    { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: cap, payload: { my_orders: achats } } },
    { id: `harvest_${UID}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: [] } } },
  ];
  for (const x of K) {
    if (x.achat) rows.push({ id: `harvest_${UID}_suivi_${TX0 + x.achat}`, data: { v: 1, n: 1, tx: String(TX0 + x.achat), uid: UID, suivi: x.suiviAchat || x.n, transporteur: x.c === 'vinted' ? 'Vinted Go' : 'Chronopost', capturedAt: cap, source: 'journey',
      dernier: { t: 'Disponible pour retrait', at: iso(MS - x.arr * J), code: 'available_for_pickup' } } });
    rows.push({ id: `email_track_${x.c}_${x.n}`, data: { type: 'suivi', carrier: x.c, suivi: x.n, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `Votre colis ${x.n} est disponible`,
      receivedAt: iso(MS - x.arr * J), emailAt: iso(MS - x.arr * J), arriveLe: iso(MS - x.arr * J), code: x.code, code2: null, lieu: x.lieu, limite: x.limite == null ? null : jour(x.limite), consigne: false,
      artTitle: null, account: 'compte_banc', ...(x.qr ? { qrB64: x.qr, qrType: 'image/png' } : {}), ...(x.achat && !x.parConv ? { transaction: String(TX0 + x.achat) } : {}), ...(x.parConv ? { conv: 'c-banc-23-' + x.achat } : {}) } });
    if (x.tr) rows.push({ id: `transp_${x.c}_${x.n}`, data: { v: 1, rev: 1, carrier: x.c, suivi: x.n, etat: 'disponible', fini: false, detail: null, etatAt: iso(MS - x.arr * J + H), libelle: 'Colis mis à disposition au point de retrait',
      lieuRue: '', pointId: '', limite: null, limiteSure: false, lu: iso(MS - H), source: 'serveur', essai: iso(MS - 600e3), essaiRes: 'ok', essais: 0, voie: 'banc', evenements: [], ...x.tr } });
  }
  return { accounts, rows, main: [{ id: 'main', data: { vinted_dark: !!sombre, vinted_accounts_hidden: [], vinted_pickup_done: {}, vinted_ship_done: {} } }] };
}

const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const groupes = [...document.querySelectorAll('[data-av] [data-av-point]')].filter(vis).map((g) => {
    const L = g.querySelector('[data-av-lieu]'), Li = g.querySelector('[data-av-lieu-inconnu]');
    const a = L && L.querySelector('[data-av-lieu-adresse]'), it = g.querySelector('[data-av-itineraire]'), su = g.querySelector('[data-av-lieu-suivi]');
    return { codes: [...g.querySelectorAll('[data-av-rangee]')].map((r) => r.getAttribute('data-av-rangee-code') || ''), inconnu: !!Li, lieu: !!L,
      adressePasRecue: !!(a && a.getAttribute('data-av-lieu-adresse') === 'pas-lu'), adresse: a ? a.innerText.replace(/\s+/g, ' ').trim() : '',
      itin: it ? { href: it.getAttribute('href'), sur: it.getAttribute('data-av-itineraire-sur') || '', cible: it.getAttribute('target'), h: it.getBoundingClientRect().height } : null,
      suivi: su ? { href: su.getAttribute('href'), t: su.getAttribute('data-av-lieu-suivi'), cible: su.getAttribute('target'), h: su.getBoundingClientRect().height, texte: su.innerText.trim() } : null };
  });
  const cartes = [...document.querySelectorAll('[data-av] [data-av-rangee]')].filter(vis).map((li) => {
    const titre = li.querySelector('[data-av-titre]');
    const bloc = li.querySelector('[data-av-date-bloc]');
    const qa = li.querySelector('[data-av-qr-afficher]'), qo = li.querySelector('[data-av-qr-ou]'), rel = li.querySelector('[data-av-relier-colis]');
    const plaques = [...li.querySelectorAll('.av3-plaque')].filter(vis).map((p) => p.textContent.trim());
    const logo = li.querySelector('[data-transporteur-logo][data-marque]');
    const imgs = [...li.querySelectorAll('img')].filter(vis);
    return { code: li.getAttribute('data-av-rangee-code') || '', titre: titre ? titre.textContent.trim() : '', photo: li.getAttribute('data-av-photo') || '',
      photoImg: !!li.querySelector('[data-av-photo-identite] img'), plaques, logo: logo ? logo.getAttribute('data-marque') : '',
      qrAfficher: qa ? { h: qa.getBoundingClientRect().height, img: !!(qa.querySelector('img') && qa.querySelector('img').naturalWidth > 0), texte: qa.innerText.trim() } : null,
      qrOu: qo ? qo.innerText.trim() : '', imgCassee: imgs.some((i) => i.complete && i.naturalWidth === 0),
      bloc: bloc ? { etat: bloc.getAttribute('data-av-date-bloc'), texte: bloc.innerText.replace(/\s+/g, ' ').trim(), estimee: !!bloc.querySelector('[data-anneau-estimee]'), anneauLu: !!bloc.querySelector('[data-av-anneau]') } : null,
      pq: !!li.querySelector('[data-av-date-pourquoi]'), relier: rel ? { cand: rel.getAttribute('data-av-relier-candidats'), h: rel.getBoundingClientRect().height } : null,
      texte: (li.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 200) };
  });
  return { groupes, cartes, deborde: document.documentElement.scrollWidth > innerWidth + 1 };
});

// E1 : en défilant, ce qui est peint sous l'en-tête collant est l'en-tête lui-même, jamais une carte.
const enteteCouvre = (pg) => pg.evaluate(async () => {
  const tete = document.querySelector('.n-v3-bloc') || document.querySelector('.n-barre-titre');
  if (!tete) return { ok: false, raison: 'pas d’en-tête' };
  const sc = document.scrollingElement; const fautes = []; let essais = 0;
  for (const y of [120, 260, 420, 600, 800, 1000]) {
    sc.scrollTop = y; window.dispatchEvent(new Event('scroll')); await new Promise((r) => setTimeout(r, 120));
    const r = tete.getBoundingClientRect(); if (r.height < 20 || r.top < -2) continue;
    for (const x of [40, 195, 350]) for (const dy of [4, r.height / 2, r.height - 3]) {
      essais++;
      const e = document.elementFromPoint(x, r.top + dy);
      if (e && e.closest('[data-av-rangee], [data-av-point], .av3-lieu') && !tete.contains(e)) fautes.push(`${y}:${x},${Math.round(dy)}`);
    }
  }
  sc.scrollTop = 0;
  return { ok: essais > 0 && !fautes.length, essais, fautes: fautes.slice(0, 6), fond: getComputedStyle(tete).backgroundColor };
});

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const Jn = B.journal('achats-retraits-23dec');
  const kDe = (k) => K.find((y) => y.k === k);
  try {
    for (const vue of (process.env.VUES ? process.env.VUES.split(',') : ['t390-sombre', 't390', 'ordi-sombre', 'ordi'])) {
      const { pg, ctx, J: Jp, V } = await B.ouvrir(nav, vue, base(B.VUES[vue].s));
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); } catch (_) {} });
      try {
        await B.demarrer(pg, ICI, 'achats');
        const vu = await pg.waitForSelector('[data-av]', { timeout: 40000 }).then(() => true).catch(() => false);
        Jn.dit(vue, 'Achats est monté', vu); if (!vu) continue;
        await pg.waitForFunction(() => document.querySelectorAll('[data-av] [data-av-rangee]').length >= 7, null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(2200);
        const m = await lire(pg);
        const carte = (k) => { const x = kDe(k); return m.cartes.find((c) => (x.code ? c.code === x.code : false)) || null; };
        const sansCode = m.cartes.filter((c) => !c.code);
        const k2 = sansCode.find((c) => c.qrAfficher) || sansCode[0] || null, k6 = sansCode.find((c) => c !== k2) || null;
        const grp = (k) => { const x = kDe(k); return m.groupes.find((g) => g.codes.includes(x.code || '')) || null; };
        if (SHOTS) {
          await pg.screenshot({ path: path.join(SHOTS, `r23-${vue}-haut.png`) });
          const vp = pg.viewportSize(); await pg.setViewportSize({ width: vp.width, height: 3000 }); await pg.waitForTimeout(500);
          await pg.screenshot({ path: path.join(SHOTS, `r23-${vue}.png`), fullPage: true });
          await pg.setViewportSize(vp); await pg.waitForTimeout(300);
        }
        // O — où aller
        const g8 = grp('K8'), g4 = grp('K4'), g1 = grp('K1');
        Jn.dit(vue, 'O1 K8 adresse pas reçue : dite, avec « Suivi chez » la page Vinted Go de SON n° (target=_blank, 44 px)',
          !!(g8 && g8.adressePasRecue && g8.suivi && g8.suivi.href === 'https://vintedgo.com/fr/tracking/' + kDe('K8').n && g8.suivi.cible === '_blank' && g8.suivi.h >= 43), JSON.stringify(g8));
        // K8 : le commerce est lu, la ville non (un e-mail « NOM, VILLE » sans code postal ne donne pas de ville sûre) ⇒ aucun plan inventé.
        // (Commerce + ville lus sans ambiguïté ⇒ « Itinéraire » sur « Commerce, Ville » : règle pure, audit-retrait-lieu-exact L2b.)
        Jn.dit(vue, 'O2 K8 commerce sans ville sûre : aucun « Itinéraire » inventé', !!(g8 && !g8.itin), JSON.stringify(g8 && g8.itin));
        Jn.dit(vue, 'O2 K1 adresse lue (code postal) : « Itinéraire » sur l’adresse, aucun « Suivi » de plus', !!(g1 && g1.itin && g1.itin.sur === 'adresse' && !g1.suivi), JSON.stringify(g1));
        Jn.dit(vue, 'O3 K4 rien lu : le geste « Suivi » seul, aucun itinéraire inventé', !!(g4 && g4.suivi && /vintedgo\.com\/fr\/tracking\//.test(g4.suivi.href) && !g4.itin), JSON.stringify(g4));
        // Q — le QR
        Jn.dit(vue, 'Q1 K2 retrait par QR : « Afficher le QR » avec l’image fournie, 44 px ; jamais une plaque « QR »',
          !!(k2 && k2.qrAfficher && k2.qrAfficher.img && k2.qrAfficher.h >= 43) && m.cartes.every((c) => !c.plaques.some((p) => /^QR$/i.test(p))), JSON.stringify(k2 && { qa: k2.qrAfficher, pl: k2.plaques }));
        Jn.dit(vue, 'Q2 K6 QR illisible : où le trouver (e-mail Chronopost ou app Vinted), aucune image cassée', !!(k6 && k6.qrOu && /Chronopost/.test(k6.qrOu) && !k6.qrAfficher && !k6.imgCassee), JSON.stringify(k6 && { ou: k6.qrOu, qa: k6.qrAfficher, casse: k6.imgCassee }));
        // D — la date estimée
        const k3 = carte('K3');
        // (30 déc.) La carte de l'ordinateur est en `content-visibility: auto` (refonte du 26 déc.) : hors de l'écran, son texte n'est pas
        // peint et `innerText` rend « ». Le bloc de la date se lit carte MISE EN VUE (ce qu'il voit en y arrivant), jamais par textContent.
        if (k3 && k3.bloc && !k3.bloc.texte) {
          await pg.evaluate(() => { const li = document.querySelector('[data-av] [data-av-rangee-code="4821"]'); if (li) li.scrollIntoView({ block: 'center' }); });
          await pg.waitForFunction(() => { const b = document.querySelector('[data-av] [data-av-rangee-code="4821"] [data-av-date-bloc]'); return !!b && b.innerText.trim().length > 0; }, null, { timeout: 5000 }).catch(() => {});
          k3.bloc.texte = await pg.evaluate(() => { const b = document.querySelector('[data-av] [data-av-rangee-code="4821"] [data-av-date-bloc]'); return b ? b.innerText.replace(/\s+/g, ' ').trim() : ''; });
          await pg.evaluate(() => { document.scrollingElement.scrollTop = 0; });
        }
        Jn.dit(vue, 'D1 K3 aucune date écrite, arrivée lue : « Vers le … », la case « ≈ » (jamais l’anneau d’une date lue), « Pourquoi ? », jamais « Jusqu’au <date> »',
          !!(k3 && k3.bloc && k3.bloc.etat === 'estimee' && k3.bloc.estimee && !k3.bloc.anneauLu && /Vers le \S+/.test(k3.bloc.texte) && !/Jusqu.au/.test(k3.bloc.texte) && k3.pq), JSON.stringify(k3 && { b: k3.bloc, pq: k3.pq }));
        // L — le logo de SON transporteur
        Jn.dit(vue, 'L1 chaque carte : le logo de SON transporteur (Chronopost ≠ Vinted Go)', ['K1', 'K3', 'K8', 'K4', 'K7'].every((k) => { const c = carte(k); return c && c.logo === kDe(k).c; }) && !!k2 && k2.logo === 'chronopost',
          JSON.stringify(m.cartes.map((c) => [c.code, c.logo])));
        // R / P — titre, photo, Relier
        const k7 = carte('K7'), k1 = carte('K1');
        Jn.dit(vue, 'R1 K7 sans le même n° : titre générique, aucune photo, « Relier » sur SON achat seulement (44 px)',
          !!(k7 && !/Veste fictive/.test(k7.titre) && !k7.photo && k7.relier && k7.relier.cand === String(TX0 + 7) && k7.relier.h >= 43), JSON.stringify(k7));
        Jn.dit(vue, 'R1 K2 sans aucune identité : aucun « Relier »', !!k2 && !k2.relier, JSON.stringify(k2 && k2.relier));
        Jn.dit(vue, 'P1 K1 relié par SON n° : SA photo et SON titre', !!(k1 && k1.photo === photoDe(1) && k1.photoImg && /Blazer fictif/.test(k1.titre)), JSON.stringify(k1 && [k1.titre, k1.photo.slice(0, 20)]));
        Jn.dit(vue, 'aucune page plus large que l’écran', !m.deborde);
        if (V.t) { const e = await enteteCouvre(pg); Jn.dit(vue, 'E1 en défilant, aucune carte peinte au-dessus de l’en-tête collant', e.ok, JSON.stringify(e));
          const mv = await pg.evaluate(async () => { const tete = document.querySelector('.n-v3-bloc') || document.querySelector('.n-barre-titre'); const gs = [...document.querySelectorAll('[data-av] [data-av-point]')]; const g = gs[gs.length - 2] || gs[0];
            if (!tete || !g) return null; g.scrollIntoView({ block: 'start' }); await new Promise((r) => setTimeout(r, 250)); const r = { tete: Math.round(tete.getBoundingClientRect().bottom), point: Math.round(g.getBoundingClientRect().top) }; document.scrollingElement.scrollTop = 0; return r; });
          Jn.dit(vue, 'E1 un point mis en vue s’arrête SOUS l’en-tête, jamais dessous', !!mv && mv.point >= mv.tete - 1, JSON.stringify(mv)); }
        // Q1 / R1 — les touchers
        if (k2 && k2.qrAfficher) {
          // (30 déc.) Refonte du 26–27 déc. : les colis d'un même point sont EMPILÉS (src/natif/ecrans/PilePoint.jsx) ; celles du dessous
          // « ne se touchent ni ne se lisent avant d'être déroulées ». Le QR d'une carte du dessous : « Dérouler » SA pile d'abord.
          const pile = await pg.evaluate(() => { const q = document.querySelector('[data-av] [data-av-qr-afficher]'); const p = q && q.closest('[data-av-pile-ouverte="0"]');
            if (!p) return false; p.setAttribute('data-banc-pile', ''); return true; });
          if (pile) {
            await pg.locator('[data-banc-pile] [data-av-derouler="derouler"]').first().click({ timeout: 5000 }).catch(() => {});
            await pg.waitForFunction(() => !!document.querySelector('[data-banc-pile][data-av-pile-ouverte="1"]'), null, { timeout: 5000 }).catch(() => {});
          }
          await pg.locator('[data-av] [data-av-qr-afficher]').first().scrollIntoViewIfNeeded().catch(() => {});
          // Le toucher tombe sur le bouton lui-même (rien ne le couvre) : attendu une fois la pile déroulée et le rail arrivé.
          await pg.waitForFunction(() => { const q = document.querySelector('[data-av] [data-av-qr-afficher]'); if (!q) return false; const r = q.getBoundingClientRect(); const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && q.contains(h); }, null, { timeout: 5000 }).catch(() => {});
          await pg.locator('[data-av] [data-av-qr-afficher]').first().click({ timeout: 5000 }).catch(() => {});
          await pg.waitForTimeout(1200);
          const grandQr = await pg.evaluate(() => [...document.querySelectorAll('[role="dialog"] img, .n-feuille img, [aria-modal="true"] img')].some((i) => i.naturalWidth > 0 && i.getBoundingClientRect().width >= 120 && /^data:image\/png/.test(i.getAttribute('src') || '')));
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `r23-${vue}-comptoir.png`) });
          Jn.dit(vue, 'Q1 un toucher sur « Afficher le QR » : le comptoir montre le QR en grand', grandQr);
          await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(800);
          if (await B.feuilleOuverte(pg)) { await pg.goBack().catch(() => {}); await pg.waitForTimeout(800); }
        }
        if (k7 && k7.relier) {
          await pg.locator('[data-av] [data-av-relier-colis]').first().scrollIntoViewIfNeeded().catch(() => {});
          await pg.locator('[data-av] [data-av-relier-colis]').first().click({ timeout: 5000 }).catch(() => {});
          await pg.waitForTimeout(1500);
          const f = await pg.evaluate(() => { const e = document.querySelector('[data-relier-colis]'); return e ? { suivi: e.getAttribute('data-relier-colis'), n: e.getAttribute('data-relier-colis-n') } : null; });
          if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, `r23-${vue}-relier.png`) });
          Jn.dit(vue, 'R1 « Relier » ouvre la feuille sur CE n°, avec SON achat seulement', !!(f && f.suivi === kDe('K7').n && f.n === '1'), JSON.stringify(f));
        }
        Jn.dit(vue, 'aucune erreur de page', !Jp.erreurs.filter((x) => !/^warning\b/i.test(String(x))).length, Jp.erreurs.slice(0, 3).join(' | '));
      } catch (e) { Jn.dit(vue, 'le banc a tourné', false, String(e && e.message || e).slice(0, 300)); }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  process.exit(Jn.fin(SHOTS || null) ? 1 : 0);
})();
