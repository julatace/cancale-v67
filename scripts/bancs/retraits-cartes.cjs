// ═════════════════════════════════════════════════════════════════════════════
//  BANC « CARTES À RETIRER » (22 déc., capture de Julien, iPhone sombre : « Disponible jusq… » coupé sur chaque carte à côté de
//  l'anneau « 4 j », la boîte grise, deux colis Chronopost sous « Point Chronopost » alors que le commerce est connu ; « <la ville> c'est la
//  ville, donc ça doit mettre la ville et le point relais »). Achats → À retirer, 320 / 390 / 430 px tactile, clair ET sombre, + 1512.
//  Base INVENTÉE (dépôt public) — quatre points :
//    · P1 « commerce + ville lus » : l'e-mail Chronopost ne nomme que le RÉSEAU (« DPD Pickup »), le suivi Chronopost du MÊME n° nomme
//      le commerce et la ville ⇒ « Villebanc · Epicerie Fictive Accueil ». Deux colis : K1 relié à un achat par SON n° (photo, titre
//      long, code à 6 caractères), K2 sans article (« Colis Chronopost », QR seul) ;
//    · P2 « ville seule » : l'e-mail ne donne qu'une zone et une rue ⇒ « Bancbourg · — » + « Pourquoi ? » ; K3 sans date limite lue ;
//    · P3 « rien lu » : aucun lieu nulle part ⇒ « — · lieu pas lu » + « Pourquoi ? » ; K4 Vinted Go, code à 6 chiffres ;
//    · P4 un point ordinaire (« Portbanc · Tabac Fictif du Port »), K5 Mondial Relay, titre court.
//  Exigé (data-* et boîtes rendues) :
//    H1 chaque en-tête = « Ville · Commerce » attendu ; jamais le nom du réseau (« Point Chronopost », « Point Vinted Go ») ;
//    H2 ce qui manque a SON « Pourquoi ? » (P2 commerce, P3 tout) ; un point = un en-tête ;
//    D1 une date lue = UNE info : l'anneau + « Jusqu’au <jour> <n> » dans le talon, jamais « Disponible… », jamais deux fois ;
//    D2 date pas lue : même place, « Jusqu’au — » + « Pourquoi ? » ;
//    T1 aucun texte coupé (rognage, « … ») ; T2 le titre tient en 2 lignes au plus, aucun mot cassé en deux ;
//    C1 la plaque du code est entière, dans la carte, sans chevaucher le titre ; aucune page plus large que l'écran ;
//    P1 la photo de l'achat relié par identité (K1), la boîte sans identité (K2) ; L1 le logo du transporteur sur chaque carte.
//  SHOTS=<dossier> : captures (regarde-les). BANC_DIST=<dist d'avant> : ROUGE (H1, D1, D2…).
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
for (const [k, W] of [['t320', 320], ['t390', 390], ['t430', 430]]) { B.VUES[k] = { W, H: 860, t: true, s: false }; B.VUES[k + '-sombre'] = { W, H: 860, t: true, s: true }; }
const photoDe = (i) => 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="hsl(${(i * 47) % 360} 45% 55%)"/><text x="60" y="70" font-size="34" text-anchor="middle" fill="#fff">${i}</text></svg>`);
// Un QR inventé (un carré noir sur blanc, en PNG 1×1 agrandi) : la forme que l'app range (`qrB64`).
const QR = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const TX0 = 7710000;
const TITRE_LONG = 'Blazer croisé fictif en laine camel coupe ajustée – Taille 38';
const K = [
  { k: 'K1', c: 'chronopost', n: '09900000000101', code: 'K73015', limite: 4, arr: 1, lieu: 'DPD Pickup', achat: 1, titre: TITRE_LONG,
    tr: { lieuNom: 'EPICERIE FICTIVE ACCUEIL', lieuCp: '35999', lieuVille: 'VILLEBANC' } },
  { k: 'K2', c: 'chronopost', n: '09900000000102', code: null, qr: true, limite: 4, arr: 1, lieu: 'DPD Pickup', achat: null,
    tr: { lieuNom: 'EPICERIE FICTIVE ACCUEIL', lieuCp: '35999', lieuVille: 'VILLEBANC' } },
  { k: 'K3', c: 'chronopost', n: 'XW900000103TS', code: '4821', limite: null, arr: 1, lieu: "Parc d'activité Le Champ Fictif, 2 rue des Essais, 35997 BANCBOURG", achat: 2, titre: 'Pull fictif rayé – Taille 2' },
  { k: 'K4', c: 'vinted', n: 'VGS0000099000104', code: '731205', limite: 3, arr: 2, lieu: null, achat: null },
  { k: 'K5', c: 'mondialrelay', n: '99000105', code: '5512', limite: 2, arr: 1, lieu: 'TABAC FICTIF DU PORT, 3 RUE EXEMPLE, 35996 PORTBANC', achat: 3, titre: 'Bottines fictives – Taille 39' },
];
const ATTENDU = [
  { k: ['K1', 'K2'], ville: 'Villebanc', commerce: 'Epicerie Fictive Accueil', manque: '' },
  { k: ['K3'], ville: 'Bancbourg', commerce: '', manque: 'commerce' },
  { k: ['K4'], ville: '', commerce: '', manque: 'tout' },
  { k: ['K5'], ville: 'Portbanc', commerce: 'Tabac Fictif du Port', manque: '' },
];

function base() {
  const accounts = [{ id: 1, vinted_user_id: UID, login: 'compte_banc', domain: 'www.vinted.fr', updated_at: iso(MS - H), created_at: iso(MS - 900 * H) }];
  const cap = iso(MS - H);
  const achats = K.filter((x) => x.achat).map((x) => ({ transaction_id: TX0 + x.achat, conversation_id: 'c-banc-rc-' + x.achat, title: x.titre, price: { amount: '25.0', currency_code: 'EUR' },
    status: "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais", transaction_user_status: 'needs_action', date: iso(MS - 6 * J), photo: { url: photoDe(x.achat) } }));
  const rows = [
    { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: cap, payload: { my_orders: achats } } },
    { id: `harvest_${UID}_orders_sold`, data: { capturedAt: cap, payload: { my_orders: [] } } },
  ];
  for (const x of K) {
    if (x.achat) rows.push({ id: `harvest_${UID}_suivi_${TX0 + x.achat}`, data: { v: 1, n: 1, tx: String(TX0 + x.achat), uid: UID, suivi: x.n, transporteur: x.c === 'vinted' ? 'Vinted Go' : x.c === 'mondialrelay' ? 'Mondial Relay' : 'Chronopost', capturedAt: cap, source: 'journey',
      dernier: { t: 'Disponible pour retrait', at: iso(MS - x.arr * J), code: 'available_for_pickup' } } });
    rows.push({ id: `email_track_${x.c}_${x.n}`, data: { type: 'suivi', carrier: x.c, suivi: x.n, status: 'available', statusLabel: 'Arrivé au point de retrait', subject: `Votre colis ${x.n} est disponible`,
      receivedAt: iso(MS - x.arr * J), emailAt: iso(MS - x.arr * J), arriveLe: iso(MS - x.arr * J), code: x.code, code2: null, lieu: x.lieu, limite: x.limite == null ? null : jour(x.limite), consigne: false,
      artTitle: null, account: 'compte_banc', ...(x.qr ? { qrB64: QR, qrType: 'image/png' } : {}), ...(x.achat ? { transaction: String(TX0 + x.achat) } : {}) } });
    if (x.tr) rows.push({ id: `transp_${x.c}_${x.n}`, data: { v: 1, rev: 1, carrier: x.c, suivi: x.n, etat: 'disponible', fini: false, detail: null, etatAt: iso(MS - x.arr * J + H), libelle: 'Colis mis à disposition au point de retrait',
      lieuRue: '', pointId: '', limite: null, limiteSure: false, lu: iso(MS - H), source: 'serveur', essai: iso(MS - 600e3), essaiRes: 'ok', essais: 0, voie: 'banc', evenements: [], ...x.tr } });
  }
  return { accounts, rows, main: [{ id: 'main', data: { vinted_dark: true, vinted_accounts_hidden: [], vinted_pickup_done: {}, vinted_ship_done: {} } }] };
}

const lire = (pg) => pg.evaluate(() => {
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none'; };
  const boite = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, w: r.width, h: r.height }; };
  const groupes = [...document.querySelectorAll('[data-av] [data-av-point]')].filter(vis).map((g) => {
    const ent = g.querySelector('[data-av-ent]');
    return { ent: ent ? { ville: ent.getAttribute('data-av-ent-ville') || '', commerce: ent.getAttribute('data-av-ent-commerce') || '', manque: ent.getAttribute('data-av-ent-manque') || '' } : null,
      texteTete: ((ent || g.querySelector('.n-v4-lab, .av3-point')) || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim(),
      pourquoi: g.querySelector('[data-av-ent-pourquoi]') ? g.querySelector('[data-av-ent-pourquoi]').getAttribute('data-av-ent-pourquoi') : '',
      codes: [...g.querySelectorAll('[data-av-rangee]')].map((r) => r.getAttribute('data-av-rangee-code') || ''),
      // (22 déc., retrait-lieu-exact) le lieu exact sous l'en-tête
      lieu: (() => { const L = g.querySelector('[data-av-lieu]'); if (!L) return null; const a = L.querySelector('[data-av-lieu-adresse]'), h = L.querySelector('[data-av-lieu-horaires]'), it = L.querySelector('[data-av-itineraire]');
        return { src: L.getAttribute('data-av-lieu-source'), manque: L.getAttribute('data-av-lieu-manque') || '', adresse: a ? a.innerText.replace(/\s+/g, ' ').trim() : '', adressePasLue: !!(a && a.getAttribute('data-av-lieu-adresse') === 'pas-lu'),
          horairesPasLus: !!(h && h.getAttribute('data-av-lieu-horaires') === 'pas-lu'), horairesTexte: h ? h.innerText.trim() : '', itin: it ? it.getAttribute('href') : '', itinH: it ? it.getBoundingClientRect().height : 0, dansCarte: L.getBoundingClientRect().right <= innerWidth + 1 }; })() };
  });
  const cartes = [...document.querySelectorAll('[data-av] [data-av-rangee]')].filter(vis).map((li) => {
    const titre = li.querySelector('[data-av-titre]');
    const tl = titre ? parseFloat(getComputedStyle(titre.closest('.n-v3-ligne-titre') || titre).lineHeight) || 20 : 20;
    // Un mot cassé en deux : un mot dont les boîtes de texte tiennent sur deux lignes.
    const sT = titre ? getComputedStyle(titre.closest('.n-v3-ligne-titre') || titre) : null;
    const casseRegle = !!sT && (sT.overflowWrap === 'anywhere' || sT.wordBreak === 'break-all' || sT.wordBreak === 'break-word' || sT.hyphens === 'auto');
    let casse = casseRegle ? ['(règle : ' + sT.overflowWrap + '/' + sT.wordBreak + '/' + sT.hyphens + ')'] : [];
    if (titre) { const w = document.createTreeWalker(titre, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const re = /\S+/g; let m; while ((m = re.exec(n.data))) { const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length); const tops = new Set([...rg.getClientRects()].map((r) => Math.round(r.top))); if (tops.size > 1) casse.push(m[0]); } } }
    const coupes = [...li.querySelectorAll('*')].filter(vis).filter((e) => { const s = getComputedStyle(e); const t = (e.textContent || '').trim(); if (!t || e.classList.contains('vrm-sr')) return false;
      const rogne = (s.overflowX !== 'visible' || s.textOverflow === 'ellipsis') && e.scrollWidth > e.clientWidth + 1 && (e.children.length === 0 || s.textOverflow === 'ellipsis');
      const lignes = s.webkitLineClamp && s.webkitLineClamp !== 'none' && e.scrollHeight > e.clientHeight + 2;
      // le TITRE peut s'arrêter à deux lignes (entre deux mots, T2) : c'est sa règle ; tout le reste doit être lu en entier.
      if (e.closest('.n-v3-ligne-titre')) return false;
      return rogne || lignes || /…$/.test(t); }).map((e) => (e.textContent || '').trim().slice(0, 40));
    const bloc = li.querySelector('[data-av-date-bloc]');
    const pl = li.querySelector('[data-av-code], .av3-plaque');
    const imgs = [...li.querySelectorAll('img')].filter(vis).filter((i) => !i.closest('.av3-qr, [data-av-qr]')).map((i) => i.getAttribute('src') || '');
    const logo = li.querySelector('[data-transporteur-logo][data-marque]');
    const txt = (li.innerText || '').replace(/\s+/g, ' ').trim();
    const boiteT = titre ? boite(titre.closest('.n-v3-ligne-titre') || titre) : null;
    return { code: li.getAttribute('data-av-rangee-code') || '', photo: li.getAttribute('data-av-photo') || '', imgs, carte: boite(li), titre: titre ? { ...boite(titre), b: boiteT.b, r: boiteT.r, lignes: Math.round(boiteT.h / tl), texte: titre.textContent.trim() } : null, casse,
      coupes, bloc: bloc ? { etat: bloc.getAttribute('data-av-date-bloc'), texte: bloc.innerText.replace(/\s+/g, ' ').trim(), anneau: !!bloc.querySelector('[data-av-anneau], .av3-anneau-vide') } : null,
      pqDate: !!li.querySelector('[data-av-date-pourquoi]'), disponible: /Disponible jusq/i.test(txt), plaque: pl ? { ...boite(pl), texte: pl.textContent.trim(), sw: pl.scrollWidth, cw: pl.clientWidth } : null,
      logo: logo ? logo.getAttribute('data-marque') : '', texte: txt.slice(0, 200) };
  });
  return { groupes, cartes, deborde: document.documentElement.scrollWidth > innerWidth + 1 };
});

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  const Jn = B.journal('retraits-cartes');
  const codeDe = (k) => { const x = K.find((y) => y.k === k); return x.code || ''; };
  try {
    for (const vue of (process.env.VUES ? process.env.VUES.split(',') : ['t320-sombre', 't390-sombre', 't430-sombre', 't320', 't390', 't430', 'ordi-sombre'])) {
      const { pg, ctx, J: Jp } = await B.ouvrir(nav, vue, base());
      try {
        await B.demarrer(pg, ICI, 'achats');
        const vu = await pg.waitForSelector('[data-av]', { timeout: 40000 }).then(() => true).catch(() => false);
        Jn.dit(vue, 'Achats est monté', vu); if (!vu) continue;
        await pg.waitForFunction(() => document.querySelectorAll('[data-av] [data-av-rangee]').length >= 5, null, { timeout: 30000 }).catch(() => {});
        await pg.waitForTimeout(2200);
        const m = await lire(pg);
        if (SHOTS) {
          const vp = pg.viewportSize(); await pg.setViewportSize({ width: vp.width, height: 2400 }); await pg.waitForTimeout(500);
          await pg.screenshot({ path: path.join(SHOTS, `retraits-cartes-${vue}.png`), fullPage: true });
          await pg.setViewportSize(vp); await pg.waitForTimeout(300);
        }
        // H1 / H2 — les en-têtes, par les colis qu'ils portent (l'identité du point, jamais son libellé)
        for (const a of ATTENDU) {
          const codes = a.k.map(codeDe).filter(Boolean);
          const g = m.groupes.find((x) => codes.length ? codes.every((c) => x.codes.includes(c)) : x.codes.includes('')) || m.groupes.find((x) => a.k.some((k) => x.codes.includes(codeDe(k))));
          Jn.dit(vue, `H1 en-tête de ${a.k.join('+')} : « ${a.ville || '—'} · ${a.commerce || '—'} »`, !!g && !!g.ent && g.ent.ville === a.ville && g.ent.commerce === a.commerce && g.ent.manque === a.manque,
            JSON.stringify(g && { ent: g.ent, tete: g.texteTete }));
          Jn.dit(vue, `H2 ${a.k.join('+')} : « Pourquoi ? » ${a.manque ? 'pour ' + a.manque : 'absent'}`, !!g && g.pourquoi === a.manque, JSON.stringify(g && g.pourquoi));
        }
        Jn.dit(vue, 'H1 jamais le nom du réseau en en-tête', m.groupes.length >= 4 && m.groupes.every((g) => !/Point (Chronopost|Vinted Go|Mondial Relay|relais)\b/i.test(g.texteTete)), JSON.stringify(m.groupes.map((g) => g.texteTete)));
        // LX — (22 déc., retrait-lieu-exact) le lieu exact : adresse complète, horaires (ou « pas lus »), source, Itinéraire seulement avec une adresse lue
        { const gDe = (k) => m.groupes.find((x) => x.codes.includes(codeDe(k)));
          const g5 = gDe('K5'), g3 = gDe('K3'), g1 = gDe('K1'), g4 = gDe('K4');
          Jn.dit(vue, 'LX1 K5 : le commerce, la rue, « 35996 Portbanc », source e-mail, horaires « pas lus » dits', !!(g5 && g5.lieu && /35996/.test(g5.lieu.adresse) && /Portbanc/i.test(g5.lieu.adresse) && /RUE EXEMPLE/i.test(g5.lieu.adresse) && g5.lieu.src === 'email' && g5.lieu.horairesPasLus && g5.lieu.horairesTexte), JSON.stringify(g5 && g5.lieu));
          Jn.dit(vue, 'LX2 « Itinéraire » : un lien Plans / Google Maps sans clé, 44 px, quand l’adresse est lue', !!(g5 && g5.lieu && /^https:\/\/(maps\.apple\.com\/\?daddr=|www\.google\.com\/maps\/dir\/\?api=1&destination=)/.test(g5.lieu.itin) && !/key=/.test(g5.lieu.itin) && g5.lieu.itinH >= 43 && g3 && g3.lieu && g3.lieu.itin), JSON.stringify([g5 && g5.lieu, g3 && g3.lieu]));
          Jn.dit(vue, 'LX3 K1+K2 (commerce lu chez Chronopost, sans rue) : « 35999 Villebanc », source : le transporteur (l’e-mail ne nommait que le réseau)', !!(g1 && g1.lieu && /35999/.test(g1.lieu.adresse) && g1.lieu.src === 'transporteur'), JSON.stringify(g1 && g1.lieu));
          Jn.dit(vue, 'LX4 K4 (rien lu) : aucun lieu inventé, aucun itinéraire', !!g4 && (!g4.lieu || (!g4.lieu.itin && g4.lieu.adressePasLue)), JSON.stringify(g4 && g4.lieu));
          Jn.dit(vue, 'LX5 le bloc du lieu tient dans l’écran', m.groupes.every((g) => !g.lieu || g.lieu.dansCarte), JSON.stringify(m.groupes.map((g) => g.lieu && g.lieu.dansCarte))); }
        // D1 / D2 — la date
        const parK = (k) => m.cartes.find((x) => x.code === codeDe(k)) || (k === 'K2' ? m.cartes.find((x) => !x.code) : null);
        const lues = ['K1', 'K2', 'K4', 'K5'].map(parK);
        Jn.dit(vue, 'D1 date lue : l’anneau + « Jusqu’au <jour> <n> », une fois, jamais « Disponible… »',
          lues.every((c) => c && c.bloc && c.bloc.etat === 'lue' && c.bloc.anneau && /Jusqu.au \S+\.? \d{1,2}/.test(c.bloc.texte) && !c.disponible && (c.texte.match(/Jusqu.au/g) || []).length === 1),
          JSON.stringify(lues.map((c) => c && { b: c.bloc, dispo: c.disponible })));
        const k3 = parK('K3');
        // (23 déc.) K3 n'a pas de date écrite mais son ARRIVÉE est lue : l'estimation de la garde Chronopost, « Vers le … » (banc
        // achats-retraits-23dec D1) ; « Jusqu’au — » reste la forme d'une date ni écrite ni estimable — même place, jamais inventée.
        Jn.dit(vue, 'D2 date pas écrite : à la même place, « Vers le … » (estimée) ou « Jusqu’au — », + « Pourquoi ? »', !!k3 && !!k3.bloc && ((k3.bloc.etat === 'pas-sue' && /Jusqu.au —/.test(k3.bloc.texte)) || (k3.bloc.etat === 'estimee' && /Vers le \S+/.test(k3.bloc.texte) && !/Jusqu.au/.test(k3.bloc.texte))) && k3.pqDate && !/Date limite pas sue/.test(k3.texte),
          JSON.stringify(k3 && { b: k3.bloc, pq: k3.pqDate, t: k3.texte }));
        // T1 / T2 — rien coupé, titre ≤ 2 lignes sans mot cassé
        Jn.dit(vue, 'T1 aucun texte coupé sur une carte', m.cartes.length >= 5 && m.cartes.every((c) => !c.coupes.length), JSON.stringify(m.cartes.map((c) => [c.code, c.coupes])));
        Jn.dit(vue, 'T2 titre sur 2 lignes au plus, aucun mot cassé', m.cartes.every((c) => c.titre && c.titre.lignes <= 2 && !c.casse.length), JSON.stringify(m.cartes.map((c) => c.titre && [c.titre.texte.slice(0, 30), c.titre.lignes, c.casse])));
        // C1 — la plaque
        const pl = m.cartes.filter((c) => c.plaque);
        Jn.dit(vue, 'C1 plaque entière, dans la carte, sans chevaucher le titre ; aucune page plus large',
          pl.length >= 4 && pl.every((c) => c.plaque.sw <= c.plaque.cw + 1 && c.plaque.l >= c.carte.l - 1 && c.plaque.r <= c.carte.r + 1 && (!c.titre || c.plaque.t >= c.titre.b - 1 || c.plaque.l >= c.titre.r - 1)) && !m.deborde,
          JSON.stringify({ deborde: m.deborde, p: pl.map((c) => [c.plaque.texte, Math.round(c.plaque.l), Math.round(c.plaque.r), Math.round(c.carte.r)]) }));
        // P1 / L1
        const k1 = parK('K1'), k2 = parK('K2');
        Jn.dit(vue, 'P1 K1 relié par son n° : SA photo ; K2 sans identité : la boîte', !!k1 && k1.photo === photoDe(1) && k1.imgs.includes(photoDe(1)) && !!k2 && !k2.photo && !k2.imgs.length, JSON.stringify({ k1: k1 && [k1.photo.slice(0, 30), k1.imgs.length], k2: k2 && [k2.photo, k2.imgs.length] }));
        Jn.dit(vue, 'L1 le logo du transporteur sur chaque carte (chronopost, vinted, mondialrelay)', ['K1', 'K2', 'K3', 'K4', 'K5'].every((k) => { const c = parK(k); return c && c.logo === K.find((x) => x.k === k).c; }), JSON.stringify(m.cartes.map((c) => [c.code, c.logo])));
        Jn.dit(vue, 'aucune erreur de page', !Jp.erreurs.filter((x) => !/^warning\b/i.test(String(x))).length, Jp.erreurs.slice(0, 3).join(' | '));
      } catch (e) { Jn.dit(vue, 'le banc a tourné', false, String(e && e.message || e).slice(0, 300)); }
      await ctx.close();
    }
  } finally { await nav.close(); srv.close(); }
  process.exit(Jn.fin(SHOTS || null) ? 1 : 0);
})();
