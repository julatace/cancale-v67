// ════════════════════════════════════════════════════════════════════════════
//  « POSTÉ DANS LA CONVERSATION » — LA ROUTE EXÉCUTÉE (29 nov., lot factures-acheteur-2)
//
//  Loi 10 : le VRAI `api/compte.js` (handler par défaut, `mode=facture-pro`, action `conversation-envoyee`) est
//  EXÉCUTÉ contre une fausse base à la FORME réelle (app_data owner/id/data, `select=` projeté, PATCH conditionné
//  par `data->>rev` et `return=representation`, POST 409, `cs.` sur `my_orders`), avec la session vérifiée par
//  `/auth/v1/user`, la sonde de cloisonnement et `vrm_acces_pour`. Données inventées.
//   1. sans session ⇒ 401, rien d'écrit ;
//   2. sans l'identifiant du message rendu par la plateforme ⇒ 400, rien d'écrit ;
//   3. lecture KO (la pièce, la commande) ⇒ 503 et la base est IDENTIQUE octet pour octet ;
//   4. écriture KO ⇒ 503, la pièce reste « pas postée » ;
//   5. la preuve ⇒ 200, `conv` noté, la commande « fait » ; double appel ⇒ UNE écriture ; une autre preuve ⇒ 409 ;
//   6. deux appels EN MÊME TEMPS (deux preuves) ⇒ un seul gagne ;
//   7. la session d'un AUTRE vendeur ⇒ jamais sa pièce à lui (lue sous SON owner), rien d'écrit.
//  Sur le code d'avant (`git archive`), l'action n'existe pas : 400 « action inconnue » ⇒ ROUGE.
//  Usage : node scripts/bancs/facture-conversation-route.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = process.env.BANC_RACINE || path.join(__dirname, '..', '..');

const MOI = '0a0a0a0a-1111-4222-8333-444455556666', AUTRE = '0b0b0b0b-1111-4222-8333-444455556666';
const JETONS = { 'aaa.bbb.moi': MOI, 'aaa.bbb.autre': AUTRE };
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };

const base = new Map();
const panne = { lire: null, ecrire: null };
const ecritures = [];
const cle = (o, i) => `${o}|${i}`;
const val = (data, chemin) => { let v = { data }; for (const seg of chemin.split(/->>?/)) v = v == null ? undefined : v[seg]; return v; };
const contient = (a, b) => (Array.isArray(b) ? Array.isArray(a) && b.every((x) => a.some((y) => contient(y, x))) : b && typeof b === 'object' ? a && typeof a === 'object' && Object.entries(b).every(([k, v]) => contient(a[k], v)) : a === b);
const projeter = (r, selBrut) => Object.fromEntries((selBrut || 'data').split(',').map((x) => {
  const [al, src] = x.includes(':') ? x.split(':') : [x.split(/->>?/).pop(), x];
  if (src === 'id') return [al, r.id]; if (src === 'owner') return [al, r.owner]; if (src === 'data') return [al, r.data];
  const v = val(r.data, src);
  return [al, v == null ? null : /->>[A-Za-z_0-9]+$/.test(src) && typeof v !== 'string' ? String(v) : v];
}));
const rep = (code, corps) => ({ ok: code >= 200 && code < 300, status: code, json: async () => corps, text: async () => JSON.stringify(corps), headers: { get: () => null } });
global.fetch = async (u, o = {}) => {
  const url = new URL(String(u));
  const methode = (o.method || 'GET').toUpperCase();
  const h = o.headers || {};
  if (url.pathname.endsWith('/auth/v1/user')) {
    const j = String(h.Authorization || h.authorization || '').replace(/^Bearer\s+/, '');
    return JETONS[j] ? rep(200, { id: JETONS[j], email: 'vendeur@exemple.invalid', email_confirmed_at: '2026-01-01T00:00:00Z' }) : rep(401, {});
  }
  if (url.pathname.endsWith('/rest/v1/rpc/vrm_acces_pour')) return rep(200, true);
  if (!url.pathname.endsWith('/rest/v1/app_data')) return rep(404, {});
  const q = url.searchParams;
  if (methode === 'GET' && q.get('select') === 'owner' && q.get('limit') === '1') return rep(200, [{ owner: MOI }]);
  const idq = q.get('id') || ''; const owner = (q.get('owner') || '').replace(/^eq\./, '');
  const autres = [...q.entries()].filter(([k]) => !['id', 'owner', 'select', 'on_conflict', 'order', 'limit'].includes(k)).map(([k, v]) => `${k}=${v}`);
  if (methode === 'GET') {
    if (panne.lire && panne.lire.test(idq)) return rep(522, '<html>');
    let lignes = [...base.entries()].map(([k, d]) => { const i = k.indexOf('|'); return { owner: k.slice(0, i), id: k.slice(i + 1), data: d }; }).filter((r) => r.owner === owner);
    if (idq.startsWith('eq.')) lignes = lignes.filter((r) => r.id === idq.slice(3));
    else if (idq.startsWith('like.')) { const re = new RegExp('^' + idq.slice(5).replace(/[.]/g, '\\.').replace(/\*/g, '.*') + '$'); lignes = lignes.filter((r) => re.test(r.id)); }
    for (const f of autres) {
      const m = /^(data(?:->>?[A-Za-z_]+)+)=(eq|cs|gte)\.(.*)$/.exec(f);
      if (!m) throw new Error('filtre inconnu du banc : ' + f);
      lignes = lignes.filter((r) => { const x = val(r.data, m[1]); return m[2] === 'eq' ? String(x) === m[3] : m[2] === 'gte' ? x != null && String(x) >= m[3] : contient(x, JSON.parse(m[3])); });
    }
    return rep(200, lignes.map((r) => projeter(r, q.get('select'))));
  }
  if (panne.ecrire && panne.ecrire.test(idq || 'POST')) return rep(500, { message: 'panne' });
  if (methode === 'POST') {
    const lignes = JSON.parse(o.body); const fusion = /merge-duplicates/.test(h.Prefer || h.prefer || '');
    for (const l of lignes) if (base.has(cle(l.owner, l.id)) && !fusion) return rep(409, {});
    for (const l of lignes) { base.set(cle(l.owner, l.id), JSON.parse(JSON.stringify(l.data))); ecritures.push(l.id); }
    return rep(201, null);
  }
  if (methode === 'PATCH') {
    const id = idq.replace(/^eq\./, ''); const k = cle(owner, id);
    if (!base.has(k)) return rep(200, []);
    const d = base.get(k);
    const passe = autres.every((f) => { let m; if ((m = /^data->>rev=eq\.(.*)$/.exec(f))) return String(d.rev) === m[1]; if (f === 'data->>rev=is.null') return d.rev == null; throw new Error('filtre PATCH inconnu : ' + f); });
    await new Promise((r) => setTimeout(r, 5));   // une écriture prend du temps : deux appels se croisent vraiment
    if (!passe || JSON.stringify(base.get(k)) !== JSON.stringify(d)) return rep(200, []);
    base.set(k, JSON.parse(o.body).data); ecritures.push(id);
    return rep(200, [{ id }]);
  }
  if (methode === 'DELETE') { base.delete(cle(owner, idq.replace(/^eq\./, ''))); return rep(204, null); }
  return rep(405, {});
};

const res = () => { const r = { code: 0, corps: null }; r.setHeader = () => {}; r.status = (c) => { r.code = c; return { json: (j) => { r.corps = j; return r; }, send: () => r, end: () => r }; }; return r; };
(async () => {
  process.env.SUPABASE_SERVICE_KEY = 'cle-service-du-banc';
  const { default: handler } = await import(pathToFileURL(path.join(RACINE, 'api', 'compte.js')).href);
  const MC = await import(pathToFileURL(path.join(RACINE, 'src', 'facturePro', 'messageConversation.js')).href).catch(() => null);
  const appel = async (corps, jeton = 'aaa.bbb.moi') => { const r = res(); await handler({ method: 'POST', query: { mode: 'facture-pro' }, headers: jeton ? { authorization: `Bearer ${jeton}` } : {}, body: corps }, r); return r; };
  const TX = '7600000001'; const ID = `email_invoice_tx${TX}`; const IDC = `cmd_fconv_tx${TX}`;
  const contenu = { type: 'facture', numero: 'FA-2026-0120', acheteur: { nom: 'Camille Exemple', adresse: '8 rue des Exemples\n75011 Paris', email: 'camille@exemple.invalid' }, vendeur: { nom: 'Atelier Exemple' }, lignes: [{ designation: 'Paire (exemple)', quantite: 1, unite: 4500, total: 4500 }], totaux: { ht: 4500, tva: null, ttc: 4500 }, emiseLe: '2026-11-20T11:00:00.000Z' };
  base.set(cle(MOI, ID), { type: 'facture_pro', number: 'FA-2026-0120', status: 'emise', contenu, emiseLe: '2026-11-20T11:00:00.000Z', transaction: TX, rev: 'r1' });
  base.set(cle(AUTRE, ID), { type: 'facture_pro', number: 'FA-2026-0001', status: 'emise', contenu, emiseLe: '2026-11-20T11:00:00.000Z', transaction: TX, rev: 'x1' });
  const lien = await appel({ action: 'lien', confirme: true, id: ID });
  dit(lien.code === 200 && lien.corps.lien, '0 la pièce a son lien (route existante)', JSON.stringify(lien.corps));
  if (MC) base.set(cle(MOI, IDC), MC.nouvelleCommandeConv({ owner: MOI, compte: '123', tx: TX, conversation: '990001', piece: ID, numero: 'FA-2026-0120', message: 'Bonjour Camille, https://vrm.center/f/x', maintenant: Date.parse('2026-11-29T10:00:00Z') }));
  const photo = () => JSON.stringify([...base.entries()].filter(([k]) => !k.startsWith('00000000')).sort());

  const p0 = photo();
  const s = await appel({ action: 'conversation-envoyee', id: ID, conversation: '990001', message: '55501' }, '');
  dit(s.code === 401 && photo() === p0, '1 sans session ⇒ 401, rien d’écrit', String(s.code));
  const sp = await appel({ action: 'conversation-envoyee', id: ID, conversation: '990001' });
  dit(sp.code === 400 && sp.corps.erreur === 'preuve' && photo() === p0, '2 sans l’identifiant du message ⇒ 400, rien d’écrit', JSON.stringify(sp.corps));
  for (const [nom, re] of [['la pièce', new RegExp(`eq\\.${ID}$`)], ['la commande', new RegExp(`eq\\.${IDC}$`)]]) {
    panne.lire = re;
    const k = await appel({ action: 'conversation-envoyee', id: ID, conversation: '990001', message: '55501' });
    panne.lire = null;
    dit(k.code === 503 && photo() === p0, `3 lecture KO (${nom}) ⇒ 503, la base IDENTIQUE`, `${k.code} ${JSON.stringify(k.corps)}`);
  }
  panne.ecrire = new RegExp(`eq\\.${ID}$`);
  const w = await appel({ action: 'conversation-envoyee', id: ID, conversation: '990001', message: '55501' });
  panne.ecrire = null;
  dit(w.code === 503 && !base.get(cle(MOI, ID)).conv && base.get(cle(MOI, IDC)) && base.get(cle(MOI, IDC)).etat === 'attente', '4 écriture KO ⇒ 503, la pièce reste « pas postée »', `${w.code}`);
  const avant = ecritures.length;
  const [a, b] = await Promise.all([
    appel({ action: 'conversation-envoyee', id: ID, conversation: '990001', message: '55501' }),
    appel({ action: 'conversation-envoyee', id: ID, conversation: '990001', message: '55777' }),
  ]);
  const codes = [a.code, b.code].sort().join();
  const pieceEcrite = ecritures.slice(avant).filter((x) => x === ID).length;
  const p = base.get(cle(MOI, ID));
  dit(codes === '200,409' && pieceEcrite === 1 && p.conv && ['55501', '55777'].includes(p.conv.message), '6 deux preuves EN MÊME TEMPS ⇒ une seule gagne, une écriture', JSON.stringify({ codes, pieceEcrite, conv: p.conv }));
  const gagnant = p.conv.message;
  const n1 = ecritures.length;
  const bis = await appel({ action: 'conversation-envoyee', id: ID, conversation: '990001', message: gagnant });
  const autreP = await appel({ action: 'conversation-envoyee', id: ID, conversation: '990001', message: '55999' });
  dit(bis.code === 200 && bis.corps.deja === true && autreP.code === 409 && ecritures.length === n1 && base.get(cle(MOI, IDC)).etat === 'fait' && base.get(cle(MOI, ID)).envoi.via === 'conversation',
    '5 la preuve ⇒ noté (conv, envoi « conversation », commande « fait ») ; double appel ⇒ une fois ; autre preuve ⇒ 409', JSON.stringify([bis.corps, autreP.corps]));
  const pAutre = JSON.stringify(base.get(cle(AUTRE, ID)));
  const x = await appel({ action: 'conversation-envoyee', id: ID, conversation: '990001', message: '11111' }, 'aaa.bbb.autre');
  dit(x.code === 409 && JSON.stringify(base.get(cle(AUTRE, ID))) === pAutre && base.get(cle(MOI, ID)).conv.message === gagnant, '7 la session d’un AUTRE vendeur ne touche jamais la pièce du premier', `${x.code} ${JSON.stringify(x.corps)}`);
  console.log(ko ? `❌ ${ko} rouge(s), ${ok} vert(s)` : `✅ ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc planté : ' + ((e && e.stack) || e)); process.exit(1); });
