// L'Administration, lot 3 (7 déc. 2026) : la VRAIE route `/api/compte?mode=pilotage&quoi=tableau`
// (api/_lib/admin-tableau.js) exécutée contre un faux Supabase. Données INVENTÉES (dépôt public).
// Lancer : node --test scripts/tests/admin-tableau.test.mjs
// Ce qu'il prouve :
//   · un compte qui n'est pas le propriétaire reçoit 403 et RIEN n'est lu avec la clé de service ;
//   · le propriétaire reçoit des AGRÉGATS : aucune adresse, aucun identifiant de vendeur ou de
//     compte Vinted, aucun titre d'article, aucun texte de message ne sort ; aucune ligne entière lue ;
//   · ventes / achats par jour (finalisées, en cours, annulées), l'argent en euros seulement ;
//   · captchas et refus par jour (un même événement de deux navigateurs compté une fois) ;
//   · sondes, incidents, désinscrits, support, communauté, quotas ;
//   · « pas su » ⇒ null avec sa raison, jamais 0 ; la mémoire de 3 minutes et `frais=1`.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = path.dirname(fileURLToPath(import.meta.url));
const PROPRIO = '11111111-1111-4111-8111-111111111111';
const A = '22222222-2222-4222-8222-222222222222';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const JETON = 'banc.' + Buffer.from('{}').toString('base64url') + '.banc';
const MAINTENANT = Date.parse('2026-12-07T10:00:00Z');
const il = (j) => new Date(MAINTENANT - j * 864e5).toISOString();
const SECRET_TITRE = 'Nike Air Max titre-secret';
const SECRET_MSG = 'texte-de-message-secret';

process.env.SUPABASE_SERVICE_KEY = 'cle-service-fictive';
const { default: handler } = await import('../../api/compte.js');
const T = await import('../../api/_lib/admin-tableau.js');

function fauxMonde({ moi = PROPRIO, pannes = {} } = {}) {
  const appels = [];
  const txn = [
    // ventes finalisées aujourd'hui (une en GBP, écartée et comptée), une en cours hier, une annulée, une conversation
    { owner: A, s: '450', t: "Commande finalisée - l'acheteur a validé la commande", d: il(0.1), sens: 'seller', montant: '68.0', devise: 'EUR', titre: SECRET_TITRE },
    { owner: A, s: '450', t: 'Transaction finalisée - L’acheteur a validé la commande', d: il(0.2), sens: 'seller', montant: '12.5', devise: 'EUR' },
    { owner: A, s: '450', t: "Commande finalisée - l'acheteur a validé la commande", d: il(0.3), sens: 'seller', montant: '40.0', devise: 'GBP' },
    { owner: A, s: '230', t: 'Le paiement a été validé', d: il(1.1), sens: 'seller', montant: '30.0', devise: 'EUR' },
    { owner: A, s: '520', t: 'Annulée', d: il(1.2), sens: 'seller', montant: '99.0', devise: 'EUR' },
    { owner: PROPRIO, s: '450', t: 'Commande finalisée', d: il(2.1), sens: 'buyer', montant: '25.0', devise: 'EUR' },
    { owner: A, s: '1', t: '', d: il(0.5), sens: 'seller', montant: '10.0', devise: 'EUR' },
    { owner: A, s: '450', t: 'Commande finalisée', d: il(45), sens: 'seller', montant: '500.0', devise: 'EUR' },   // hors fenêtre
  ];
  const t = {
    transactions: txn.map(({ titre, ...x }) => x),
    enligne: [{ owner: A, total: '120', complet: 'true', at: il(0.2) }, { owner: PROPRIO, total: '30', complet: 'false', at: il(3) }],
    sites: [{ owner: A, id: 'ebay_orders', cap: String(MAINTENANT - 3600e3), maj: null }, { owner: A, id: 'lbc_ventes', cap: null, maj: il(2) }],
    garde: [
      { owner: A, id: 'actions_compte_3900000001_741413b68508c6b6', ev: [{ t: MAINTENANT - 3600e3, s: 'captcha' }, { t: MAINTENANT - 7200e3, s: '429' }, { t: MAINTENANT - 9 * 864e5, s: '403' }], cap: String(MAINTENANT - 3600e3), arr: 'captcha' },
      { owner: A, id: 'actions_compte_3900000001_98b31dfa4ba76857', ev: [{ t: MAINTENANT - 3600e3, s: 'captcha' }, { t: MAINTENANT - 864e5 - 60e3, s: '403' }], cap: null, arr: null },
      { owner: A, id: 'actions_compte_99_pasunnavigateur', ev: [{ t: MAINTENANT - 1000, s: 'captcha' }] },
    ],
    sondes: [{ comp: { base: { etat: 'ok', at: il(0), echecs: 0, incident: null }, emails: { etat: 'panne', at: il(0), echecs: 3, incident: { debut: il(0.1) } } }, inc: [
      { composant: 'emails', debut: il(2), fin: il(1.9), dureeMin: 144 }, { composant: 'base', debut: il(40), fin: il(39.9), dureeMin: 10 },
    ] }],
    suppressions: [{ at: il(3), issue: 'supprime' }, { at: il(50), issue: 'supprime' }, { at: il(1), issue: 'refuse' }],
    signalements: [{ at: il(1), traite: 'false' }, { at: il(40), traite: 'true' }],
    aide: [{ at: il(2) }],
    profils: [{ cree_le: il(10) }, { cree_le: il(100) }],
    conversations: [{ cree_le: il(5) }],
    messages: [{ envoye_le: il(5) }, { envoye_le: il(4) }],
    groupes: [{ cree_le: il(60) }],
    signalementsCommu: [],
  };
  const fetcher = async (url) => {
    const u = new URL(url);
    const chemin = u.pathname + decodeURIComponent(u.search);
    appels.push(chemin);
    if (u.pathname === '/auth/v1/user') return Response.json({ id: moi, email: 'quelquun@exemple.test' });
    if (u.pathname === '/rest/v1/vrm_reglages') return Response.json([]);
    const sert = (k) => (pannes[k] ? new Response('x', { status: 503 }) : Response.json(t[k]));
    const tables = { vrm_communaute_profils: 'profils', vrm_communaute_conversations: 'conversations', vrm_communaute_messages: 'messages', vrm_communaute_groupes: 'groupes', vrm_communaute_signalements: 'signalementsCommu' };
    const tb = u.pathname.replace('/rest/v1/', '');
    if (tables[tb]) return pannes.communaute ? new Response('{}', { status: 404 }) : sert(tables[tb]);
    if (u.pathname === '/rest/v1/app_data') {
      const id = u.searchParams.get('id') || '', or = u.searchParams.get('or') || '', sel = u.searchParams.get('select') || '';
      if (id === 'like.harvest_*_txn_*') { assert.match(sel, /^owner,s:meta->>status,t:meta->>status_title,d:meta->>status_updated_at,sens:data->payload->transaction->>user_side,montant:/); return sert('transactions'); }
      if (id === 'like.harvest_*_enligne') return sert('enligne');
      if (or.includes('ebay_orders')) return sert('sites');
      if (id === 'like.actions_compte_*') return sert('garde');
      if (id === 'eq.statut_sondes') return sert('sondes');
      if (id === 'like.vrm_suppression_*') return sert('suppressions');
      if (id === 'like.signalement_*') { assert.equal(u.searchParams.get('owner'), 'eq.' + PROPRIO); return sert('signalements'); }
      if (id === 'like.demande_aide_*') return sert('aide');
    }
    throw new Error('Appel non prévu : ' + chemin);
  };
  return { fetcher, appels };
}
async function appeler(monde, { query = {} } = {}) {
  const avant = { fetch: globalThis.fetch, now: Date.now, env: { ...process.env } };
  globalThis.fetch = monde.fetcher;
  Date.now = () => MAINTENANT;
  Object.assign(process.env, { SUPABASE_SERVICE_KEY: 'cle-service-fictive', VRM_OWNER_UID: PROPRIO });
  const req = { method: 'GET', query: { mode: 'pilotage', quoi: 'tableau', ...query }, headers: { authorization: 'Bearer ' + JETON } };
  const res = { statusCode: 200, headers: {}, setHeader(k, v) { this.headers[k] = v; }, status(n) { this.statusCode = n; return this; }, json(v) { this.body = v; return this; }, end() { return this; } };
  try { await handler(req, res); return { status: res.statusCode, body: res.body, headers: res.headers }; }
  finally { globalThis.fetch = avant.fetch; Date.now = avant.now; for (const k of Object.keys(process.env)) if (!(k in avant.env)) delete process.env[k]; Object.assign(process.env, avant.env); }
}

test('un compte qui n’est pas le propriétaire : 403, rien n’est lu avec la clé de service', async () => {
  T.viderMemoireTableau();
  const m = fauxMonde({ moi: A });
  const r = await appeler(m);
  assert.equal(r.status, 403);
  assert.equal(r.body.ok, false);
  assert.equal(r.body.activite, undefined, 'aucun chiffre ne sort');
  assert.ok(!m.appels.some((p) => p.startsWith('/rest/v1/app_data') || p.startsWith('/rest/v1/vrm_communaute') || p.startsWith('/auth/v1/admin')), 'rien lu avant la porte : ' + m.appels.join(' ; '));
});

test('même un autre compte qui a déjà vu le propriétaire charger : 403 (la mémoire est derrière la porte)', async () => {
  T.viderMemoireTableau();
  await appeler(fauxMonde());
  const r = await appeler(fauxMonde({ moi: A }));
  assert.equal(r.status, 403);
  assert.equal(r.body.activite, undefined);
});

test('le propriétaire : des agrégats seulement, aucune donnée privée détaillée', async () => {
  T.viderMemoireTableau();
  const m = fauxMonde();
  const r = await appeler(m);
  assert.equal(r.status, 200);
  assert.match(String(r.headers['Cache-Control'] || ''), /no-store/);
  const txt = JSON.stringify(r.body);
  assert.ok(!txt.includes('@'), 'aucune adresse');
  assert.ok(!txt.includes(A) && !txt.includes(PROPRIO), 'aucun identifiant de vendeur');
  assert.ok(!txt.includes('3900000001'), 'aucun identifiant de compte Vinted');
  assert.ok(!txt.includes(SECRET_TITRE) && !txt.includes(SECRET_MSG), 'aucun titre ni message');
  // Une colonne `data` ou `*` dans un select (seule, ou parmi d'autres) = une ligne entière lue.
  const entiere = (x) => { const sel = (/[?&]select=([^&]*)/.exec(x) || [])[1]; return sel != null && sel.split(',').some((c) => /^(\w+:)?(data|\*)$/.test(c.trim())); };
  assert.ok(!m.appels.some(entiere), 'aucune ligne entière lue (§4.4) : ' + m.appels.filter(entiere).join(' ; '));
  assert.ok(m.appels.filter((x) => x.startsWith('/rest/v1/')).every((x) => /Range|order=/.test(x) || /order=/.test(x)), 'chaque lecture porte un ordre stable (pagination)');
});

test('l’activité : ventes et achats par jour, l’argent en euros seulement', async () => {
  T.viderMemoireTableau();
  const r = await appeler(fauxMonde());
  const v = r.body.activite.vinted;
  assert.equal(v.jours.length, 30);
  const auj = v.jours[29], hier = v.jours[28];
  assert.deepEqual(auj.ventes, { finalisees: 3, enCours: 0, annulees: 0, centimes: 8050 }, 'trois finalisées ; la GBP n’entre pas dans l’argent');
  assert.deepEqual(hier.ventes, { finalisees: 0, enCours: 1, annulees: 1, centimes: 0 });
  assert.equal(v.totaux.achats.finalisees, 1); assert.equal(v.totaux.achats.centimes, 2500);
  assert.equal(v.totaux.autresDevises, 1, 'l’autre devise est comptée, jamais convertie');
  assert.equal(v.totaux.conversations, 1, 'une conversation n’est pas une vente');
  assert.equal(v.totaux.ventes.finalisees, 3, 'une vente d’il y a 45 jours est hors fenêtre');
  assert.equal(v.totaux.vendeurs, 1);
  assert.deepEqual(r.body.activite.annonces, { total: 150, comptes: 2, incomplets: 1, plusAncienne: il(3) });
  const ebay = r.body.activite.sites.find((s) => s.site === 'ebay'), lbc = r.body.activite.sites.find((s) => s.site === 'lbc'), vc = r.body.activite.sites.find((s) => s.site === 'vc');
  assert.equal(ebay.vendeurs, 1); assert.equal(ebay.ventesLues, new Date(MAINTENANT - 3600e3).toISOString());
  assert.equal(lbc.ventesLues, il(2)); assert.equal(vc.vendeurs, 0); assert.equal(vc.ventesLues, null);
});

test('la garde : captchas et refus par jour, un même événement compté une fois', async () => {
  T.viderMemoireTableau();
  const r = await appeler(fauxMonde());
  const g = r.body.garde;
  assert.equal(g.jours.length, 7);
  assert.equal(g.totaux.captcha, 1, 'le même captcha vu par deux navigateurs : une fois ; une ligne mal nommée ignorée');
  assert.equal(g.totaux['429'], 1); assert.equal(g.totaux['403'], 1, 'un 403 d’il y a 9 jours sort de la fenêtre de 7 jours');
  assert.equal(g.enVerification, 1); assert.equal(g.comptesTouches, 1);
});

test('sondes, incidents, désinscrits, support, communauté, quotas', async () => {
  T.viderMemoireTableau();
  const r = await appeler(fauxMonde());
  const b = r.body;
  assert.deepEqual(b.sondes.composants.map((c) => c.composant + ':' + c.etat), ['base:ok', 'emails:panne']);
  assert.equal(b.sondes.incidents.length, 1, 'l’incident d’il y a 40 jours sort de l’historique de 30 jours');
  assert.deepEqual({ total: b.desinscrits.total, j30: b.desinscrits.j30 }, { total: 2, j30: 1 }, 'un refus n’est pas une suppression');
  assert.deepEqual(b.support.signalements, { total: 2, recents: 1, nonTraites: 1 });
  assert.deepEqual(b.support.aide, { total: 1, recents: 1 });
  assert.deepEqual(b.communaute.messages, { total: 2, recents: 2 });
  assert.deepEqual(b.communaute.signalements, { total: 0, recents: 0 }, 'zéro lu ≠ pas su');
  assert.equal(b.quotas.fonctions, 12); assert.equal(b.quotas.plafondFonctions, 12);
  assert.equal(b.quotas.egress, null); assert.equal(b.raisons.egress, 'egress-illisible');
  assert.equal(b.quotas.erreursServeur, null); assert.equal(b.raisons.erreursServeur, 'journaux-vercel');
});

test('pas su ⇒ null avec sa raison, jamais 0', async () => {
  T.viderMemoireTableau();
  const r = await appeler(fauxMonde({ pannes: { transactions: true, garde: true, sondes: true, suppressions: true, communaute: true } }));
  assert.equal(r.status, 200);
  assert.equal(r.body.activite.vinted, null); assert.equal(r.body.raisons.activite, 'base');
  assert.equal(r.body.garde, null); assert.equal(r.body.raisons.garde, 'base');
  assert.equal(r.body.sondes, null); assert.equal(r.body.desinscrits, null);
  assert.equal(r.body.communaute.profils, null); assert.equal(r.body.raisons['communaute.profils'], 'base');
  assert.ok(r.body.activite.annonces, 'une panne n’éteint que son bloc');
});

test('la mémoire de 3 minutes, et « frais=1 » qui relit', async () => {
  T.viderMemoireTableau();
  const m = fauxMonde();
  await appeler(m);
  const n1 = m.appels.length;
  const r2 = await appeler(m);
  assert.equal(r2.body.memoire, true);
  assert.equal(m.appels.filter((x) => x.startsWith('/rest/v1/app_data')).length, m.appels.slice(0, n1).filter((x) => x.startsWith('/rest/v1/app_data')).length, 'rien relu dans les 3 minutes');
  const r3 = await appeler(m, { query: { frais: '1' } });
  assert.equal(r3.body.memoire, false);
});

test('la liste des fonctions serverless EST le dossier api/ (plan Hobby : 12 au plus)', () => {
  const dossier = fs.readdirSync(path.join(ICI, '..', '..', 'api')).filter((f) => f.endsWith('.js')).map((f) => f.replace(/\.js$/, '')).sort();
  assert.deepEqual([...T.FONCTIONS_API].sort(), dossier);
  assert.ok(T.FONCTIONS_API.length <= T.PLAFOND_FONCTIONS);
});
