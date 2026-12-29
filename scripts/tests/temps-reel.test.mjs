// (11 nov., temps réel) La veille des lignes du vendeur (src/tempsReel.js).
// Le banc scripts/bancs/temps-reel.cjs juge le vrai navigateur.
// node --test scripts/tests/temps-reel.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import { creerVeille, ouvrirCanal, quoiDe, SUJET_CANAL, requeteVeille, SEL_VEILLE, versionVeille, veilleVivante, noterLue, noterRealtimeVivant, oublierNeuf } from '../../src/tempsReel.js';

function horloge(t0 = Date.parse('2026-11-11T12:00:00Z')) {
  const h = { t: t0, timers: [] };
  h.maintenant = () => h.t;
  h.minuteur = (f, ms) => { const x = { f, at: h.t + ms }; h.timers.push(x); return x; };
  h.annuler = (x) => { h.timers = h.timers.filter((y) => y !== x); };
  h.avancer = (ms) => { h.t += ms; for (const x of h.timers.slice().sort((a, b) => a.at - b.at)) if (x.at <= h.t) { h.timers = h.timers.filter((y) => y !== x); x.f(); } };
  return h;
}
const iso = (t) => new Date(t).toISOString();
const ligne = (id, t, rev = 1) => ({ id, updated_at: iso(t), cap: iso(t), rev: String(rev), sup: null, pg: null });

function monter(h, rows) {
  const recus = []; const bornes = [];
  const srv = { rows, panne: false };
  const v = creerVeille({ uid: 'U', maintenant: h.maintenant, minuteur: h.minuteur, annuler: h.annuler,
    lireDepuis: async (x) => { bornes.push(x); return srv.panne ? null : srv.rows.filter((r) => r.updated_at > x || r.cap > x).map((r) => ({ ...r })); },
    diffuser: (d) => recus.push(d) });
  return { v, recus, bornes, srv };
}

test('quoiDe : chaque famille utile, rien pour le bruit', () => {
  assert.deepEqual(quoiDe('harvest_42_orders_sold'), { quoi: 'ventes', uid: '42' });
  assert.deepEqual(quoiDe('harvest_42_orders_purchased'), { quoi: 'achats', uid: '42' });
  assert.deepEqual(quoiDe('harvest_42_listings'), { quoi: 'annonces', uid: '42' });
  assert.deepEqual(quoiDe('harvest_42_txn_99'), { quoi: 'ventes', uid: '42' });
  assert.deepEqual(quoiDe('import_vinted_42'), { quoi: 'import', uid: '42' });
  assert.equal(quoiDe('harvest_42_wreq_api_v2_x'), null);
  assert.equal(quoiDe('harvest_42_seen_urls'), null);
  // (5 déc., échelle — « une seule sonde ») `main` est signalée (`nuage`, une ligne par vendeur, sans compte Vinted) : son
  // seul lecteur sur signal, `relireNuage`, compare d'abord la VERSION scalaire — une écriture de cet appareil ne relit rien.
  assert.deepEqual(quoiDe('main'), { quoi: 'nuage', uid: null });
  assert.equal(quoiDe('main_x'), null);
  assert.equal(quoiDe('xmain'), null);
  // (5 déc., échelle) Les familles des relectures de fond passées sur signal.
  assert.deepEqual(quoiDe('email_sale_tx123456789'), { quoi: 'ventesmail', uid: null });
  assert.deepEqual(quoiDe('panel_comptes_etat'), { quoi: 'etatcompte', uid: null });
  assert.deepEqual(quoiDe('panel_diag_capture'), { quoi: 'diag', uid: null });
  assert.deepEqual(quoiDe('vrm_blocked_accounts'), { quoi: 'comptes', uid: undefined });
  assert.deepEqual(quoiDe('harvest_424242_profile'), { quoi: 'comptes', uid: '424242' });
  assert.equal(quoiDe('panel_comptes_etat_x'), null);
});
test('la sonde voit `majAt` (état des comptes, diagnostic) ; une ligne qui n\'a que `majAt` change de version quand il change', () => {
  const q = requeteVeille('u1', '2026-12-05T10:00:00.000Z');
  assert.match(q, /meta->>majAt\.gt\./);
  assert.match(SEL_VEILLE, /mj:meta->>majAt/);
  const a = versionVeille({ id: 'panel_comptes_etat', updated_at: '2026-01-01T00:00:00Z', mj: '2026-12-05T10:00:01Z' });
  const b = versionVeille({ id: 'panel_comptes_etat', updated_at: '2026-01-01T00:00:00Z', mj: '2026-12-05T10:05:00Z' });
  assert.notEqual(a, b);
  // Une ligne sans `majAt` garde EXACTEMENT sa version d'avant (aucun signal rejoué au déploiement).
  assert.equal(versionVeille({ id: 'x', updated_at: 'u', cap: 'c' }), JSON.stringify(['u', 'c', null, null, null]));
});
test('veille vivante : 5 min sans réponse ; 15 min tant que le temps réel est joint', () => {
  noterLue(1000000);
  noterRealtimeVivant(false);
  assert.equal(veilleVivante(1000000 + 4 * 60000), true);
  assert.equal(veilleVivante(1000000 + 6 * 60000), false);
  noterRealtimeVivant(true);
  assert.equal(veilleVivante(1000000 + 12 * 60000), true);
  assert.equal(veilleVivante(1000000 + 16 * 60000), false);
  noterRealtimeVivant(false);
  oublierNeuf();
});

test('1er sondage : ce qui était là avant l’ouverture n’est pas « neuf » ; ce qui change ensuite l’est', async () => {
  const h = horloge(); const t = h.t;
  const m = monter(h, [ligne('harvest_1_orders_sold', t - 60000)]);
  await m.v.sonder();
  assert.equal(m.recus.length, 0);
  h.avancer(25000);
  m.srv.rows[0] = ligne('harvest_1_orders_sold', h.t, 2);
  await m.v.sonder();
  assert.equal(m.recus.length, 1);
  assert.deepEqual(m.recus[0].ids, ['harvest_1_orders_sold']);
  assert.deepEqual(m.recus[0].quoi, [{ quoi: 'ventes', uid: '1' }]);
  // Rien de changé ⇒ rien.
  h.avancer(25000); await m.v.sonder();
  assert.equal(m.recus.length, 1);
});

test('1er sondage : une ligne écrite APRÈS l’ouverture est signalée', async () => {
  const h = horloge(); const m = monter(h, []);
  h.avancer(2000); m.srv.rows.push(ligne('harvest_7_listings', h.t));
  await m.v.sonder();
  assert.equal(m.recus.length, 1);
  assert.deepEqual(m.recus[0].quoi, [{ quoi: 'annonces', uid: '7' }]);
});

test('lecture ratée ⇒ aucun signal, aucune version oubliée', async () => {
  const h = horloge(); const m = monter(h, [ligne('harvest_1_orders_sold', h.t - 1000)]);
  await m.v.sonder();
  m.srv.panne = true; h.avancer(25000);
  const r = await m.v.sonder();
  assert.equal(r.ok, false); assert.equal(m.recus.length, 0);
  assert.equal(m.v._etat().vus, 1);
  m.srv.panne = false; await m.v.sonder();
  assert.equal(m.recus.length, 0, 'version inchangée : rien');
});

test('budget : jamais deux signaux pour une ligne en moins de 10 s ; le second part à la fin du délai', async () => {
  const h = horloge(); const m = monter(h, []);
  await m.v.sonder();
  m.v.recu(ligne('harvest_1_orders_sold', h.t + 1, 1));
  assert.equal(m.recus.length, 1);
  h.avancer(2000); m.v.recu(ligne('harvest_1_orders_sold', h.t, 2));
  h.avancer(1000); m.v.recu(ligne('harvest_1_orders_sold', h.t, 3));
  assert.equal(m.recus.length, 1, 'retenu');
  h.avancer(6999); assert.equal(m.recus.length, 1);
  h.avancer(10); assert.equal(m.recus.length, 2, 'parti, une fois');
  assert.ok(m.recus[1].at - m.recus[0].at >= 10000);
  h.avancer(60000); assert.equal(m.recus.length, 2);
});

test('la fenêtre est bornée (jamais toute la base)', async () => {
  const h = horloge(); const m = monter(h, []);
  await m.v.sonder();
  assert.ok(Date.parse(m.bornes[0]) >= h.t - 10 * 60000 - 1);
});

// (11 déc., Julien : « j'ai reçu un bordereau par mail … ça ne se met pas à jour, je peux pas l'imprimer sur VRM »)
// MESURÉ sur sa base : `email_bord_25090145006` écrit à 16:20 UTC (PDF, même n° de transaction que la vente lue), mais
// l'écran Ventes restait sur « vers le 15 déc. » sans bordereau. La sonde ne lisait que les 10 DERNIÈRES MINUTES : l'app
// de l'iPhone cachée plus longtemps (Vinted, une autre app), la sonde du retour ne voyait plus le bordereau, et aucun
// écran ne le relisait. La sonde reprend désormais à la dernière lecture RÉUSSIE (moins une marge), 24 h au plus.
test('retour après une longue absence : ce qui a été écrit PENDANT est signalé (pas seulement les 10 dernières minutes)', async () => {
  const h = horloge(); const t0 = h.t;
  const m = monter(h, [ligne('email_bord_1', t0 - 3600000)]);
  await m.v.sonder();                       // 1re lecture : la base de l'écran
  assert.equal(m.recus.length, 0);
  h.avancer(30 * 60000);                    // 30 min en arrière-plan (aucune sonde)
  m.srv.rows.push(ligne('email_bord_25090145006', h.t - 25 * 60000));   // arrivé 5 min après le départ
  await m.v.sonder();                       // retour au premier plan
  assert.equal(m.recus.length, 1, 'le bordereau arrivé pendant l’absence est signalé');
  assert.deepEqual(m.recus[0].ids, ['email_bord_25090145006']);
  assert.deepEqual(m.recus[0].quoi, [{ quoi: 'bordereaux', uid: null }]);
  // La borne part de la dernière lecture réussie (moins la marge), pas de « maintenant − 10 min ».
  assert.ok(Date.parse(m.bornes[1]) <= t0, 'borne = dernière lecture réussie − marge');
});
test('rattrapage : une lecture ratée ne déplace pas la reprise ; jamais plus de 24 h en arrière', async () => {
  const h = horloge(); const t0 = h.t;
  const m = monter(h, []);
  await m.v.sonder();
  h.avancer(20 * 60000);
  m.srv.panne = true; await m.v.sonder();   // ratée : la reprise reste à t0
  m.srv.panne = false;
  m.srv.rows.push(ligne('harvest_42_orders_sold', t0 + 5 * 60000, 2));
  h.avancer(60000); await m.v.sonder();
  assert.equal(m.recus.length, 1, 'écrit pendant la panne, vu après');
  assert.ok(Date.parse(m.bornes[2]) <= t0);
  h.avancer(3 * 86400000); await m.v.sonder();   // trois jours cachée
  assert.ok(Date.parse(m.bornes[3]) >= h.t - 24 * 3600000 - 1, 'jamais plus de 24 h');
});

test('arreter() : plus rien ne part', async () => {
  const h = horloge(); const m = monter(h, []);
  await m.v.sonder(); m.v.arreter();
  m.v.recu(ligne('harvest_1_orders_sold', h.t + 5));
  m.srv.rows.push(ligne('harvest_1_orders_sold', h.t + 5)); await m.v.sonder();
  assert.equal(m.recus.length, 0);
});

// ── Le canal Realtime (protocole Phoenix), sur une fausse prise ───────────────
function fausseWS() {
  const prises = [];
  function WS(url) { this.url = url; this.readyState = 0; this.envoyes = []; prises.push(this); }
  WS.prototype.send = function (t) { this.envoyes.push(JSON.parse(t)); };
  WS.prototype.close = function () { this.readyState = 3; if (this.onclose) this.onclose(); };
  WS.prototype.ouvrir = function () { this.readyState = 1; this.onopen(); };
  WS.prototype.recevoir = function (o) { this.onmessage({ data: JSON.stringify(o) }); };
  return { WS, prises };
}
test('canal : rejoint SON sujet privé avec le jeton ; ne prend que les lignes de SON vendeur', () => {
  const { WS, prises } = fausseWS(); const lignes = [];
  const c = ouvrirCanal({ url: 'https://x.supabase.co', cleApi: 'cle', jeton: () => 'JWT', uid: 'U1', surLigne: (r) => lignes.push(r), WS, intervalle: () => 1, arretIntervalle: () => {} });
  const p = prises[0]; assert.match(p.url, /^wss:\/\/x\.supabase\.co\/realtime\/v1\/websocket\?apikey=cle/);
  p.ouvrir();
  const j = p.envoyes[0];
  assert.equal(j.event, 'phx_join'); assert.equal(j.topic, `realtime:${SUJET_CANAL}U1`);
  assert.equal(j.payload.config.private, true); assert.equal(j.payload.access_token, 'JWT');
  p.recevoir({ topic: j.topic, event: 'phx_reply', ref: j.ref, payload: { status: 'ok' } });
  assert.equal(c.etat(), 'joint');
  p.recevoir({ topic: j.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'ligne', payload: { id: 'harvest_1_orders_sold', owner: 'U1', rev: '2' } } });
  p.recevoir({ topic: j.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'ligne', payload: { id: 'harvest_9_orders_sold', owner: 'AUTRE', rev: '2' } } });
  p.recevoir({ topic: 'realtime:vrm-lignes:AUTRE', event: 'broadcast', payload: { event: 'ligne', payload: { id: 'x', owner: 'U1' } } });
  assert.deepEqual(lignes.map((l) => l.id), ['harvest_1_orders_sold']);
  c.fermer(); assert.equal(c.etat(), 'ferme');
});
test('canal refusé (migration pas posée) ⇒ ne réessaie plus', () => {
  const { WS, prises } = fausseWS(); let relances = 0;
  ouvrirCanal({ url: 'https://x.supabase.co', cleApi: 'cle', jeton: () => 'JWT', uid: 'U1', surLigne: () => {}, WS, minuteur: () => { relances++; return 1; }, intervalle: () => 1, arretIntervalle: () => {} });
  const p = prises[0]; p.ouvrir(); const j = p.envoyes[0];
  p.recevoir({ topic: j.topic, event: 'phx_reply', ref: j.ref, payload: { status: 'error', response: { reason: 'Unauthorized' } } });
  assert.equal(relances, 0); assert.equal(prises.length, 1);
});

// (16 nov., lot vitesse-lectures) Les familles ajoutées et la passerelle Leboncoin/Vestiaire.
import { famillesARejouer, installerPasserelleVeille, DEJA_MS } from '../../src/passerelleVeille.js';
test('quoiDe : Messages (par compte), Leboncoin, Vestiaire, e-mails ; le reste de leurs lignes n\'est pas signalé', () => {
  assert.deepEqual(quoiDe('harvest_42_inbox'), { quoi: 'messages', uid: '42' });
  assert.deepEqual(quoiDe('lbc_ventes'), { quoi: 'lbc', uid: null });
  assert.deepEqual(quoiDe('lbc_listings'), { quoi: 'lbc', uid: null });
  assert.deepEqual(quoiDe('vc_offres'), { quoi: 'vestiaire', uid: null });
  assert.deepEqual(quoiDe('email_reception_0123456789abcdef'), { quoi: 'emails', uid: null });
  // (28 déc., v18) UNE conversation (son fil, n° ou uuid) est signalée à part — le fil OUVERT est relu (src/tempsReel.js `filTouche`,
  // audit-v18-ventes-messages M4) ; aucun écran n'écoute 'conversation' pour relire la boîte. Une forme voisine reste du bruit.
  assert.deepEqual(quoiDe('harvest_42_conv_9'), { quoi: 'conversation', uid: '42' });
  assert.deepEqual(quoiDe('harvest_42_conv_ab-CD-12'), { quoi: 'conversation', uid: '42' });
  for (const bruit of ['lbc_a_retirer', 'lbc_recon', 'lbc_catalogue', 'vc_recon', 'vc_brut_x', 'vc_envoi', 'email_journal', 'email_reception_zz', 'harvest_42_conv_', 'harvest_42_conv_9_x', 'harvest_x_conv_9', 'harvest_42_inbox_x']) assert.equal(quoiDe(bruit), null, bruit);
});
test('passerelle : une famille rejouée une fois, jamais juste après un vrai signal de l\'extension', () => {
  const t = 1e6;
  assert.deepEqual(famillesARejouer([{ quoi: 'lbc' }, { quoi: 'lbc' }, { quoi: 'vestiaire' }, { quoi: 'ventes' }], {}, t), ['lbc', 'vestiaire']);
  assert.deepEqual(famillesARejouer([{ quoi: 'lbc' }], { lbc: t - 1000 }, t), []);
  assert.deepEqual(famillesARejouer([{ quoi: 'lbc' }], { lbc: t - DEJA_MS }, t), ['lbc']);
  assert.deepEqual(famillesARejouer([{ quoi: 'messages' }, { quoi: 'emails' }], {}, t), []);
  // La vraie fenêtre (EventTarget) : le signal rejoué porte `source:'veille'` ; un vrai signal juste avant l'empêche.
  const ecoutes = new Map(); const envoyes = [];
  const win = { CustomEvent: class { constructor(n, o) { this.type = n; this.detail = o && o.detail; } },
    addEventListener: (n, f) => { ecoutes.set(n, [...(ecoutes.get(n) || []), f]); }, removeEventListener: (n, f) => ecoutes.set(n, (ecoutes.get(n) || []).filter((g) => g !== f)),
    dispatchEvent: (e) => { if (e.type === 'vrm:ext') envoyes.push(e.detail); for (const f of ecoutes.get(e.type) || []) f(e); return true; } };
  let maintenant = t;
  const off = installerPasserelleVeille(win, () => maintenant);
  win.dispatchEvent(new win.CustomEvent('vrm:neuf', { detail: { quoi: [{ quoi: 'lbc' }] } }));
  assert.deepEqual(envoyes, [{ type: 'maj', quoi: 'lbc', source: 'veille' }]);
  maintenant += 1000; win.dispatchEvent(new win.CustomEvent('vrm:neuf', { detail: { quoi: [{ quoi: 'lbc' }] } }));
  assert.equal(envoyes.length, 1);
  win.dispatchEvent(new win.CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'vestiaire' } }));   // vrai signal de l'extension
  maintenant += 1000; win.dispatchEvent(new win.CustomEvent('vrm:neuf', { detail: { quoi: [{ quoi: 'vestiaire' }] } }));
  assert.equal(envoyes.filter((x) => x.source === 'veille' && x.quoi === 'vestiaire').length, 0);
  off();
  maintenant += DEJA_MS * 2; win.dispatchEvent(new win.CustomEvent('vrm:neuf', { detail: { quoi: [{ quoi: 'lbc' }] } }));
  assert.equal(envoyes.filter((x) => x.source === 'veille').length, 1);
});
