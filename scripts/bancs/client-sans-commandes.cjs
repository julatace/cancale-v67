require('./_porte-banc.cjs');
const { ecranPret } = require('./_ecran-pret.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « CLIENT À DEUX COMPTES, SANS COMMANDES » (1er déc. 2026).
//  Un vrai client (2 comptes Vinted reliés le même jour, aucun abonnement) disait
//  « je ne vois ni mes ventes, ni mes achats, ni mon argent ». Depuis le 23 nov.,
//  Vinted répond 404 sur `my_orders` : AUCUNE ligne `harvest_{uid}_orders_*` n'est
//  écrite. Ce banc sert la FORME mesurée en base chez lui (inventée, aucune donnée
//  réelle) : deux comptes, leurs dressings, leurs boîtes, leurs porte-monnaie
//  (`billing` : `balance` / `pending_balance` objets `{amount, currency_code}`,
//  `invoice_lines` vide), la cloche d'un seul compte (5 notifications de 1 475,
//  `per_page=5`), et AUCUNE commande.
//  Ce qu'il exige (§5) :
//   · Argent : « vendu » et « reçu » disent « — » (jamais « 0 € » comme si c'était
//     su) ; le porte-monnaie LU (disponible, en attente) est MONTRÉ en tête de
//     l'écran Argent, compte par compte, sans ouvrir de repli ;
//   · Annonces : « Tous les comptes » montre les annonces des DEUX comptes ;
//   · Messages : les conversations des deux comptes ;
//   · aucun « NaN / undefined / null » à l'écran, aucune erreur JS.
//  `SHOTS=dossier` range une capture par écran (à REGARDER, §6.2).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const { toucherQuestion } = require('./_argent-question.cjs');
const path = require('path');
const PW = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { lancer } = require('./_navigateur.cjs');
process.env.BANC_DESIGN_V2 = 'defaut';   // le design de la production (pas le DOM d'avant le 17 nov.)
process.env.BANC_PORT = process.env.BANC_PORT || String(4100 + Math.floor(Math.random() * 800));
const { ouvrir, INSPECTE, srv, PORT } = require('./nouveau-vendeur.cjs');
const fs = require('fs');
const SHOTS = process.env.SHOTS || '';
const LARGEURS = String(process.env.LARGEURS || '390,1512').split(',').map(Number);

let ko = 0;
const dit = (bon, quoi, det) => { if (!bon) ko++; console.log(`${bon ? 'OK  ' : 'KO  '}${quoi}${!bon && det ? ' — ' + String(det).slice(0, 500) : ''}`); };

const now = Date.now(), iso = (j) => new Date(now - j * 86400000).toISOString(), ts = (j) => Math.floor((now - j * 86400000) / 1000);
const UID_OWNER = '7a1e0c55-2b1d-4c3e-9f00-0000000000aa';
const A = '900111', B = '900222';
const annonce = (i, compte) => ({ id: (compte === A ? 71000 : 72000) + i, title: `Pull laine ${['bleu', 'rouge', 'vert', 'gris'][i % 4]} taille ${['S', 'M', 'L'][i % 3]} n${i}`, price: { amount: String(20 + i) + '.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, is_reserved: false, photo: null, brand_title: 'Sans marque', size_title: ['S', 'M', 'L'][i % 3], status: 'Très bon état', view_count: 10 + i, favourite_count: i % 3, created_at_ts: ts(1 + i) });
const AA = Array.from({ length: 14 }, (_, i) => annonce(i, A)), AB = Array.from({ length: 5 }, (_, i) => annonce(i, B));
const conv = (id, login, desc, h) => ({ id, unread: false, updated_at: iso(h / 24), description: desc, opposite_user: { id: 8000 + id, login } });
const billing = (dispo, attente) => ({ code: 0, balance: { amount: dispo, currency_code: 'EUR' }, history: [], decision: 'allow', reference: 'FR-0000000-0', sca_required: false, invoice_lines: [], starting_date: new Date(now).toISOString().slice(0, 10), pending_balance: { amount: attente, currency_code: 'EUR' }, has_bank_account: true, previous_balance: { amount: '0.0', currency_code: 'EUR' }, taxpayer_restricted: false, has_payments_account: true, invoice_lines_has_more: false });
const notif = (k, j) => ({ id: `0000000${k}-aaaa-bbbb-cccc-00000000000${k}`, body: `acheteuse${k} a ajouté ton article ${AA[k].title} à ses favoris.`, link: `/items/${AA[k].id}/want_it/new?offering_id=${5000 + k}`, is_read: true, user_id: Number(A), updated_at: iso(j) });
const NOTIFS = [notif(1, 0.01), notif(2, 0.02), notif(3, 0.05), notif(4, 0.1)];
const LIGNES = [
  { id: 'main', data: { vrm_bienvenue_vue: { at: iso(0) }, vrm_visite_vue: { at: iso(0) } } },
  { id: `harvest_${A}_profile`, data: { capturedAt: iso(0.01), payload: { user: { id: Number(A), login: 'compte_a' } } } },
  { id: `harvest_${B}_profile`, data: { capturedAt: iso(0.01), payload: { user: { id: Number(B), login: 'compte_b' } } } },
  { id: `harvest_${A}_listings`, data: { capturedAt: iso(0.01), nItems: AA.length, payload: { items: AA, pagination: { current_page: 1, total_pages: 1, total_entries: AA.length, per_page: 96 } } } },
  { id: `harvest_${B}_listings`, data: { capturedAt: iso(0.012), nItems: AB.length, payload: { items: AB, pagination: { current_page: 1, total_pages: 1, total_entries: AB.length, per_page: 96 } } } },
  { id: `harvest_${A}_inbox`, data: { capturedAt: iso(0.01), nItems: 2, payload: { conversations: [conv(301, 'acheteuse_lyon', 'Toujours dispo ?', 3), conv(302, 'marc.b', 'Merci !', 30)] } } },
  { id: `harvest_${B}_inbox`, data: { capturedAt: iso(0.012), nItems: 1, payload: { conversations: [conv(401, 'sneaker_fan', 'Vous faites 18 € ?', 6)] } } },
  { id: `harvest_${A}_billing`, data: { uid: A, type: 'billing', domain: 'www.vinted.fr', capturedAt: iso(0.01), payload: billing('770.63', '4139.92') } },
  { id: `harvest_${B}_billing`, data: { uid: B, type: 'billing', domain: 'www.vinted.fr', capturedAt: iso(0.012), payload: billing('0.0', '312.3') } },
  { id: `harvest_${A}_notifications`, data: { uid: A, type: 'notifications', domain: 'www.vinted.fr', capturedAt: iso(0.01), payload: { code: 0, notifications: [...NOTIFS, { id: 'autre-1', body: 'un vendeur a mis en ligne de nouveaux articles', link: '/member/1', is_read: true, user_id: Number(A), updated_at: iso(0.2) }], pagination: { per_page: 5, total_pages: 295, current_page: 1, total_entries: 1475 } } } },
  { id: `harvest_${A}_favoris_archive`, data: { uid: A, type: 'notifications', domain: 'www.vinted.fr', limite: false, sync: null, archiveVersion: 1, archiveRev: 2, capturedAt: iso(0.01), sourceUrl: 'https://api.vinted.fr/inbox-notifications/v1/notifications?page=1&per_page=5', creations: [], lecturesLiees: [], payload: { notifications: NOTIFS } } },
];
const COMPTES = [
  { id: 1, vinted_user_id: A, login: 'compte_a', domain: 'www.vinted.fr', owner: UID_OWNER, updated_at: iso(0), created_at: iso(0.05) },
  { id: 2, vinted_user_id: B, login: 'compte_b', domain: 'www.vinted.fr', owner: UID_OWNER, updated_at: iso(0), created_at: iso(0.05) },
];

const aller = async (pg, t) => { await pg.evaluate((x) => window.dispatchEvent(new CustomEvent('vrm:aller', { detail: '?tab=' + x })), t); await ecranPret(pg, '', { max: 20000 }); await pg.waitForTimeout(1500); };
const shot = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.png'), fullPage: true }); };

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await lancer(PW, { executablePath: process.env.BANC_CHROMIUM || '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    for (const W of LARGEURS) {
      const T = `[${W}px]`;
      const base = { lignes: JSON.parse(JSON.stringify(LIGNES)), comptes: COMPTES, ecritures: 0 };
      const o = await ouvrir(nav, { W, sombre: true, base, tab: 'journee' });
      // Le relais serveur de Vinted : `my_orders` répond 404 depuis le 23 nov. (forme vue en production).
      await o.pg.route('**/api/vinted-proxy', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, status: 404, data: null }) }));
      await ecranPret(o.pg, '', { max: 20000 });

      // ── ARGENT ─────────────────────────────────────────────────────────────
      await aller(o.pg, 'argent');
      await shot(o.pg, `csc-argent-${W}`);
      const lireAr = () => o.pg.evaluate(() => {
        const vis = (e) => !!e && e.getClientRects().length > 0 && !e.closest('[hidden]');
        const fait = (id) => { const e = [...document.querySelectorAll(`[data-v2-argent-fait="${id}"]`)].find(vis); return e ? { v: e.getAttribute('data-v2-argent-valeur'), src: e.getAttribute('data-v2-argent-source') || '', t: e.innerText.replace(/\s+/g, ' ') } : null; };
        const aff = [...document.querySelectorAll('[data-v2-argent-recu]')].find(vis);
        const passu = [...document.querySelectorAll('[data-v2-argent-passu]')].find(vis);
        return { dispo: fait('dispo'), attente: fait('attente'), recu: aff ? aff.getAttribute('data-v2-argent-recu') : null, phrase: ((aff && aff.innerText) || '').replace(/\s+/g, ' '), passu: passu ? passu.getAttribute('data-v2-argent-passu') : '', texte: (document.querySelector('.vrm-main') || document.body).innerText };
      });
      // (4 déc., F9 argent-visuel) Un onglet = une question : le reçu vit sous « À déclarer », le porte-monnaie sous « À venir ».
      // Chaque onglet est touché et lu ; un build d'avant (pas d'onglet) est lu une fois.
      let ar = await lireAr();
      if (await toucherQuestion(o.pg, 'declare')) {
        const D = await lireAr(); await toucherQuestion(o.pg, 'attends'); const A = await lireAr();
        await toucherQuestion(o.pg, 'vendu'); const V = await lireAr(); await toucherQuestion(o.pg, 'gagne'); const G = await lireAr();
        ar = { ...D, dispo: A.dispo, attente: A.attente, passu: A.passu, texte: [V, G, D, A].map((x) => x.texte || '').join('\n') };
      }
      // Le reçu du mois : pas su (aucune vente lue) ⇒ « — », jamais 0 ; et la raison vraie (Vinted ne donne pas la liste), pas « ouvre Ventes ».
      dit(ar.recu === '' || ar.recu === null, `${T} Argent : le reçu du mois dit « — » (ventes pas lues), jamais 0`, JSON.stringify({ recu: ar.recu }));
      dit(!/ouvre Ventes/i.test(ar.phrase) && /ventes pas encore lues/i.test(ar.phrase), `${T} Argent : la raison est « ventes pas encore lues », pas « ouvre Ventes »`, ar.phrase);
      // Le porte-monnaie LU (billing) est montré même sans commandes : disponible ET en attente (les deux comptes).
      dit(ar.dispo && ar.dispo.v === '77063', `${T} Argent : disponible 770,63 € (porte-monnaie lu)`, JSON.stringify(ar.dispo));
      dit(ar.attente && ar.attente.v === '445222' && ar.attente.src === 'porte-monnaie' && !/à venir/i.test(ar.attente.t), `${T} Argent : en attente 4 452,22 € (porte-monnaie lu, les deux comptes)`, JSON.stringify(ar.attente) + ' passu=' + ar.passu);
      dit(!/(?:Vendu|Reçu)[^\n]{0,40}\n?\s*0(?:,00)?\s*€/.test(ar.texte), `${T} Argent : aucun « 0 € » présenté comme su pour vendu ou reçu`, (/(?:Vendu|Reçu)[^\n]{0,40}\n?\s*0(?:,00)?\s*€/.exec(ar.texte) || [''])[0]);
      const ri = await INSPECTE(o.pg, W < 600);
      dit(!ri.mauvais.length && !ri.regles.length, `${T} Argent : aucun NaN / undefined / null ni « au moins 0 € »`, [...ri.mauvais, ...ri.regles].join(' ¦ '));
      dit(!ri.debord && !ri.dehors.length, `${T} Argent : rien ne déborde`, JSON.stringify(ri.dehors));

      // ── ANNONCES, « Tous les comptes » ─────────────────────────────────────
      await aller(o.pg, 'annonces');
      await shot(o.pg, `csc-annonces-${W}`);
      const an = await o.pg.evaluate(([a, b]) => {
        const t = (document.querySelector('.vrm-main') || document.body).innerText;
        const ids = [...document.querySelectorAll('[data-annonce-id], [data-item-id], [data-id]')].map((e) => e.getAttribute('data-annonce-id') || e.getAttribute('data-item-id') || e.getAttribute('data-id') || '');
        return { a: ids.some((x) => /^71\d{3}$/.test(x)), b: ids.some((x) => /^72\d{3}$/.test(x)), enLigne: (/En ligne\s*\n\s*(\d+)/.exec(t) || /\n(\d+) annonces\n/.exec(t) || [])[1] || '', texte: t.slice(0, 600) };
      }, [A, B]);
      dit((an.a && an.b) || an.enLigne === '19', `${T} Annonces : « Tous les comptes » montre les annonces des DEUX comptes (19 en ligne)`, JSON.stringify({ a: an.a, b: an.b, enLigne: an.enLigne, texte: an.texte.slice(0, 200) }));

      // ── MESSAGES ───────────────────────────────────────────────────────────
      await aller(o.pg, 'messages');
      await shot(o.pg, `csc-messages-${W}`);
      const me = await o.pg.evaluate(() => (document.querySelector('.vrm-main') || document.body).innerText);
      dit(/acheteuse_lyon/.test(me) && /sneaker_fan/.test(me), `${T} Messages : les conversations des deux comptes`, me.slice(0, 300));

      // ── VENTES / ACHATS : « pas lues », jamais « aucune vente » ─────────────
      for (const [tab, nom] of [['ventes', 'Ventes'], ['achats', 'Achats']]) {
        await aller(o.pg, tab);
        await shot(o.pg, `csc-${tab}-${W}`);
        const r = await INSPECTE(o.pg, W < 600);
        dit(!r.mauvais.length && !r.regles.length, `${T} ${nom} : aucun NaN / undefined / null ni zéro creux`, [...r.mauvais, ...r.regles].join(' ¦ '));
      }
      dit(!o.journal.erreurs.length, `${T} aucune erreur JS`, o.journal.erreurs.join(' ¦ '));
      await o.ctx.close();
    }
  } catch (e) { dit(false, 'le banc a pu aller au bout', String(e && e.stack).slice(0, 400)); }
  await nav.close(); srv.close();
  console.log(ko ? `\n❌ client sans commandes : ${ko} défaut(s)` : '\n✅ client sans commandes : rien à signaler');
  process.exit(ko ? 1 : 0);
})();
