#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// AUDIT (1er déc.) — LA SONDE DES CAPTURES SONNE UNE FOIS, ET SE TAIT SUR « PAS SU »
// node scripts/audit-sonde-captures.cjs [--prouve]
//
// Le 23 nov., Vinted a retiré `GET /api/v2/my_orders` (404) : 8 jours sans aucune vente
// ni aucun achat enregistré, pour tous les comptes, sans alerte. Ce banc EXÉCUTE la vraie
// fonction du cron (api/ship-reminders.js `_banc.sondeDesCaptures`, loi §4.10) sur une
// fausse base à la forme de PostgREST (projections `meta->>capturedAt`, `data->reponses`,
// `data->diag`, pagination `Range`, comparer-et-échanger sur `data->>rev`), avec des
// données INVENTÉES à la vraie forme (mesurée le 1er déc., lecture seule) :
//   · 3 comptes actifs (profil, annonces, boîte, relevé, cloche écrits il y a 2 h),
//     commandes figées au 23 nov. 07:13 ;
//   · `harvest_*_seen_urls.reponses["GET /api/v2/my_orders"] = { st: 404, at }`.
// Les envois passent par le VRAI journal des alertes (api/_lib/alertes-production.js),
// la poussée comptée par `_bancSondes.envoyer`, l'e-mail par `_bancSondeCaptures.courriel` :
// aucune vraie notification, aucun vrai e-mail, aucun appel réseau (fetch remplacé).
// Exige : une alerte la 1re fois (texte : ventes, achats, 23 nov., le geste ; la cause — 404 — dans l'e-mail seulement),
// rien ensuite tant que l'incident dure (16 déc. : plus « une fois par jour »), « c'est reparti » une fois à la fin ; RIEN si tout va bien, si une lecture
// est « pas su », si un seul compte, si le 404 vise un objet (`…/{id}`), si l'état
// n'a pas pu être écrit ; la projection publique (/api/sante) dit la panne, et se tait
// quand l'état est périmé.
// `--prouve` : chaque mutation de la règle doit rendre ce banc ROUGE.
// ─────────────────────────────────────────────────────────────────────────────
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');

const MUTATIONS = {
  'pas-su-juge': ['api/_lib/sonde-captures.js', "  if (!Array.isArray(lignes) || !Array.isArray(reponses) || !Array.isArray(diags)) return null;", "  lignes = lignes || []; reponses = reponses || []; diags = diags || [];"],
  'chaque-passage': ['api/_lib/sonde-captures.js', "  return (Array.isArray(problemes) ? problemes : []).filter((p) => clesIncident(p).some((k) => !dits[k]));", "  return (Array.isArray(problemes) ? problemes : []);"],
  // (16 déc.) l'ancienne règle « une fois par jour » : la panne de la boîte est partie deux fois par canal
  'chaque-jour': ['api/_lib/sonde-captures.js', "  for (const [k, v] of Object.entries(objet(p.dits))) if (!finis.has(k)) dits[k] = v;", "  for (const [k, v] of Object.entries(objet(p.dits))) if (!finis.has(k) && v === jour) dits[k] = v;"],
  'pas-su-fini': ['api/_lib/sonde-captures.js', "  if (m) { const t = objet(objet(jugement.types)[m[1]]); return t.etat === 'ok'; }", "  if (m) { const t = objet(objet(jugement.types)[m[1]]); return t.etat !== 'panne'; }"],
  'sans-reparti': ['api/_lib/sonde-captures.js', "  if (revenus.length) {", "  if (false) {"],
  'cause-visible': ['api/_lib/sonde-captures.js', "  return { title: titre, body: corps.slice(0, 240),", "  return { title: titre, body: (corps + (adr.length ? ' (' + adr.map(preuve).join(' ; ') + ')' : '')).slice(0, 240),"],
  'envoi-sans-memo': ['api/_lib/sonde-captures.js', "  if (!(await ecrireEtat(precedent, suite))) return {", "  if (!(await ecrireEtat(precedent, suite)) && false) return {"],
  'un-seul-compte': ['api/_lib/sonde-captures.js', "export const MIN_COMPTES = 2;", "export const MIN_COMPTES = 1;"],
  'objet-juge': ['api/_lib/sonde-captures.js', "&& !/\\{id\\}\\/?$/.test(String(cle || ''))", ""],
  'rien-ne-manque': ['api/_lib/sonde-captures.js', "for (const a of adresses.slice(0, ADRESSES_MAX)) if (manque(a)) problemes.push(", "for (const a of adresses.slice(0, ADRESSES_MAX)) problemes.push("],
  'type-ignore': ['api/_lib/sonde-captures.js', "(frais.length ? 'ok' : 'panne')", "'ok'"],
  'etat-illisible-ignore': ['api/_lib/sonde-captures.js', "  if (precedent === undefined) return {", "  if (precedent === undefined && false) return {"],
  'public-perime': ['api/_lib/sonde-captures.js', "  if (!perime) for (const type of Object.keys(TYPES)) {", "  for (const type of Object.keys(TYPES)) {"],
  'cron-debranche': ['api/ship-reminders.js', "    lireReponses: () => fetchPaginated(REQ_REPONSES),", "    lireReponses: async () => [],"],
  // (23 déc., arrêt fantôme) my_orders (morte depuis le 23 nov.) n'est plus un signal ; « Tout arrêter » est nommé comme cause.
  'my-orders-revient': ['api/_lib/sonde-captures.js', "export const ADRESSES_RETIREES = Object.freeze(['GET /api/v2/my_orders']);", "export const ADRESSES_RETIREES = Object.freeze([]);"],
  'diag-my-orders': ['api/_lib/sonde-captures.js', "export const DIAG_ADRESSE = Object.freeze({});", "export const DIAG_ADRESSE = Object.freeze({ lecture_commandes_absentes_sold: 'GET /api/v2/my_orders', lecture_commandes_absentes_purchased: 'GET /api/v2/my_orders' });"],
  'arret-tu': ['api/_lib/sonde-captures.js', "  if (arret) for (const p of problemes) p.arret = arret;", ""],
  'arret-cron': ['api/ship-reminders.js', "      if (!proprietaire) return null;\n", "      return null;\n"],
  'arret-plus-recent': ['api/_lib/sonde-captures.js', "  const d = c.sort((a, b) => b.at - a.at)[0];\n  return d.on ? { at: d.at", "  const d = c.find((x) => x.on) || c[0];\n  return d.on ? { at: d.at"],
};
if (process.argv.includes('--prouve')) {
  let rouges = 0; const n = Object.keys(MUTATIONS).length;
  for (const [nom, [f, de, vers]] of Object.entries(MUTATIONS)) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-sonde-'));
    for (const x of ['api', 'src', 'scripts', 'package.json']) fs.cpSync(path.join(R, x), path.join(t, x), { recursive: true });
    fs.symlinkSync(fs.realpathSync(path.join(R, 'node_modules')), path.join(t, 'node_modules'));
    const src = fs.readFileSync(path.join(t, f), 'utf8');
    if (!src.includes(de)) { console.log(`❌ mutation « ${nom} » : motif introuvable`); fs.rmSync(t, { recursive: true, force: true }); continue; }
    fs.writeFileSync(path.join(t, f), src.replace(de, vers));
    const r = spawnSync(process.execPath, [path.join(t, 'scripts', 'audit-sonde-captures.cjs')], { env: { ...process.env, AUDIT_RACINE: t }, encoding: 'utf8', timeout: 120000 });
    const rouge = r.status !== 0;
    if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE' : 'encore vert'}${rouge ? ' (' + ((r.stdout || '').split('\n').filter((l) => l.startsWith('❌')).length) + ' contrôles)' : ''}`);
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(`\n${rouges === n ? '✅' : '❌'} ${rouges}/${n} mutations rouges`);
  process.exit(rouges === n ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); };

const JULIEN = '11111111-2222-3333-4444-555555555555';
const VENDEUR2 = '22222222-3333-4444-5555-666666666666';
const NEUTRE = '00000000-0000-0000-0000-000000000000';
process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
process.env.VRM_OWNER_UID = JULIEN;
process.env.CRON_SECRET = 'cle-banc-cron';
for (const k of ['RELANCES_SMTP_HOTE', 'RELANCES_SMTP_UTILISATEUR', 'RELANCES_SMTP_MOT_DE_PASSE', 'RELANCES_EXPEDITEUR', 'VAPID_PRIVATE_KEY', 'AI_API_KEY', 'ANTHROPIC_API_KEY']) delete process.env[k];

// ── La fausse base (owner|id → data), à la forme de PostgREST ───────────────
let base = new Map();
let pannes = [];          // motifs d'URL qui répondent 500
let refuserEcriture = false;
const ecritures = [];
const rep = (c, s = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
const chemin = (obj, ch) => { let v = obj; for (const seg of ch.split(/->>|->/)) v = v == null ? undefined : v[seg]; return v; };
const metaDe = (d) => { const m = {}; if (d && typeof d === 'object') for (const [k, v] of Object.entries(d)) { if (v == null || typeof v === 'object') continue; m[k] = String(v); } return m; };
const valeur = (l, k) => {
  if (k === 'id') return l.id; if (k === 'owner') return l.owner;
  if (k.startsWith('meta->>')) return metaDe(l.data)[k.slice(7)];
  if (k.startsWith('data->>')) { const v = chemin(l.data, k.slice(7)); return v == null ? undefined : String(v); }
  return undefined;
};
const teste = (x, op) => {
  const i = op.indexOf('.'); const o = op.slice(0, i), v = op.slice(i + 1);
  if (o === 'eq') return x === v;
  if (o === 'like') return x != null && require('./_like.cjs').likeRegex(v).test(x);
  if (o === 'is') return v === 'null' ? x == null : true;
  return true;
};
const lignes = () => [...base.entries()].map(([cle, d]) => { const i = cle.indexOf('|'); return { owner: cle.slice(0, i), id: cle.slice(i + 1), data: d }; });
const filtrer = (u) => {
  const conds = [];
  for (const [k, v] of u.searchParams) { if (['select', 'on_conflict', 'limit', 'order', 'offset'].includes(k)) continue; conds.push((l) => teste(valeur(l, k), v)); }
  return lignes().filter((l) => conds.every((c) => c(l)));
};
const projeter = (l, sel) => {
  const o = {};
  for (const part of String(sel || 'data').split(',')) {
    const [alias, ch] = part.includes(':') ? part.split(/:(.+)/) : [part, part];
    if (ch === 'id' || ch === 'owner') { o[alias] = l[ch]; continue; }
    if (ch === 'updated_at') { o[alias] = null; continue; }
    if (ch === 'data') { o[alias] = l.data; continue; }
    if (ch.startsWith('meta->>')) { const v = metaDe(l.data)[ch.slice(7)]; o[alias] = v == null ? null : v; continue; }
    const v = chemin(l.data, ch.replace(/^data(->>|->)/, ''));
    o[alias] = v === undefined ? null : v;
  }
  return o;
};
let lecturesLourdes = 0;
let garderEtat = false;   // (16 déc.) vrai : `baseType` garde l'état de la sonde et le journal (passages successifs d'un même incident)
global.fetch = async (url, opts = {}) => {
  const u = new URL(String(url));
  const m = (opts.method || 'GET').toUpperCase();
  const brut = decodeURIComponent(u.pathname + u.search);
  if (u.pathname === '/rest/v1/vrm_reglages') return rep([{ valeur: JULIEN }]);
  if (u.pathname.startsWith('/auth/')) return rep({}, 404);
  if (u.pathname !== '/rest/v1/app_data') return rep([]);
  for (const p of pannes) if (brut.includes(p)) return new Response('<html>500</html>', { status: 500 });
  if (m === 'GET') {
    const sel = u.searchParams.get('select') || '';
    if (/(^|,)data(,|$)/.test(sel) && /harvest_|ext_appareil/.test(brut)) lecturesLourdes++;   // §4.4 : jamais `select=data` sur ces lignes
    const tout = filtrer(u).sort((a, b) => (a.owner + a.id).localeCompare(b.owner + b.id)).map((l) => projeter(l, sel));
    const r = String((opts.headers || {}).Range || (opts.headers || {}).range || '');
    const mm = /^(\d+)-(\d+)$/.exec(r);
    const lim = Number(u.searchParams.get('limit')) || Infinity;
    const page = mm ? tout.slice(Number(mm[1]), Number(mm[2]) + 1) : tout.slice(0, Math.min(lim, 1000));
    return rep(page);
  }
  if (refuserEcriture) return new Response('{}', { status: 503 });
  const corps = JSON.parse(opts.body || 'null');
  if (m === 'PATCH') {
    const cibles = filtrer(u);
    for (const l of cibles) { base.set(l.owner + '|' + l.id, corps.data); ecritures.push(l.id); }
    return rep(cibles.map((l) => ({ id: l.id })));
  }
  if (m === 'POST') {
    const out = [];
    for (const row of corps) {
      const cle = (row.owner || '') + '|' + row.id;
      if (base.has(cle) && !/merge-duplicates/.test(String((opts.headers || {}).Prefer || ''))) { if (/ignore-duplicates/.test(String((opts.headers || {}).Prefer || ''))) continue; return rep({ code: '23505' }, 409); }
      base.set(cle, row.data); ecritures.push(row.id); out.push({ id: row.id });
    }
    return rep(out, 201);
  }
  return rep([]);
};

// ── Les données inventées (la forme mesurée) ────────────────────────────────
const H = 3600e3;
const MATIN = Date.parse('2026-12-01T05:10:00Z');
const GEL = '2026-11-23T07:13:53.143Z';
function baseType({ maintenant = MATIN, comptes = ['101', '202', '303'], commandes = GEL, my404 = true, objet404 = false, ok200 = false, boite = null, inbox404 = false } = {}) {
  const etatSonde = base.get(`${NEUTRE}|sonde_captures`), journal = base.get(`${JULIEN}|alertes_production`);
  base = new Map();
  if (garderEtat && etatSonde) base.set(`${NEUTRE}|sonde_captures`, etatSonde);
  if (garderEtat && journal) base.set(`${JULIEN}|alertes_production`, journal);
  const frais = new Date(maintenant - 2 * H).toISOString();
  comptes.forEach((uid, i) => {
    const owner = i === 2 ? VENDEUR2 : JULIEN;
    for (const t of ['profile', 'listings', 'inbox', 'billing', 'notifications']) base.set(`${owner}|harvest_${uid}_${t}`, { capturedAt: t === 'inbox' && boite ? boite : frais, payload: { gros: 'x'.repeat(50) } });
    for (const t of ['orders_sold', 'orders_purchased']) base.set(`${owner}|harvest_${uid}_${t}`, { capturedAt: commandes || frais, payload: { my_orders: [{ transaction_id: 1 }] } });
    const reponses = {
      'GET /api/v2/users/current': { st: 200, n: 3, at: frais },
      'GET /api/v2/inbox': inbox404 ? { st: 404, n: 3, at: new Date(maintenant - 3 * H).toISOString() } : { st: 200, n: 3, at: frais },
    };
    if (my404) reponses['GET /api/v2/my_orders'] = { st: 404, n: 5, at: new Date(maintenant - 3 * H).toISOString() };
    if (ok200) reponses['GET /api/v2/my_orders'] = { st: 200, n: 5, at: new Date(maintenant - 3 * H).toISOString() };
    if (objet404) reponses['GET /api/v2/items/{id}'] = { st: 404, n: 1, at: new Date(maintenant - H).toISOString() };
    base.set(`${owner}|harvest_${uid}_seen_urls`, { uid, capturedAt: frais, paths: [], reponses });
  });
  base.set(`${JULIEN}|ext_appareil_0123456789abcdef`, { atMs: maintenant - H, diag: { auj: { jour: '2026-12-01', n: { suivi_lu: 2 } } } });
}

(async () => {
  const sr = await import('file://' + path.join(R, 'api', 'ship-reminders.js'));
  const sc = await import('file://' + path.join(R, 'api', '_lib', 'sonde-captures.js'));
  const pousses = [], mails = [];
  sr._bancSondes.envoyer = async (notif, proprio) => { pousses.push({ notif, proprio }); return { sent: 1 }; };
  sr._bancSondeCaptures.courriel = async (m, proprio) => { mails.push({ ...m, proprio }); return { issue: 'envoye' }; };
  const passe = (t) => sr._banc.sondeDesCaptures(t);
  const remise = () => { pousses.length = 0; mails.length = 0; ecritures.length = 0; pannes = []; refuserEcriture = false; };

  // S1 — la panne du 23 nov. : une alerte, une seule.
  remise(); baseType();
  let r = await passe(MATIN);
  dit(r && r.fait && r.envoye === true, 'S1 panne des commandes : le passage sonne', r);
  dit(pousses.length === 1 && pousses[0].proprio === JULIEN, 'S1 UNE notification, au propriétaire seul', pousses.map((p) => p.proprio));
  const corps = pousses[0] ? String(pousses[0].notif.body || '') : '';
  dit(/ventes/.test(corps) && /achats/.test(corps) && /23 nov\./.test(corps) && /Ouvre Vinted : VRM relit tes commandes seul/.test(corps), 'S1 le texte dit quoi, depuis quand et QUOI FAIRE', corps);
  dit(!/404|my_orders|\/api\//.test(corps), 'S1 la cause technique n’est PAS dans la notification', corps);
  // (23 déc.) `my_orders` (morte depuis le 23 nov., ventes et achats lus par escrow-orders) n'est plus une cause annoncée.
  dit(mails[0] && /Pourquoi \?/.test(mails[0].texte) && !/my_orders/.test(mails[0].texte), 'S1 l’e-mail a son « Pourquoi ? », sans « my_orders » (adresse retirée, plus un signal)', mails[0] && mails[0].texte);
  dit(pousses[0] && pousses[0].notif.cat === 'signalement' && /tab=settings/.test(pousses[0].notif.url || ''), 'S1 rangée dans sa cloche, ouvre Paramètres', pousses[0] && pousses[0].notif);
  dit(mails.length === 1 && /ventes/.test(mails[0].texte) && mails[0].proprio === JULIEN, 'S1 UN e-mail au propriétaire (canal configuré)', mails);
  const journal = base.get(`${JULIEN}|alertes_production`);
  dit(journal && Object.values(journal.alertes || {}).some((a) => a.type === 'captures'), 'S1 l’alerte est au journal des alertes (panneau du propriétaire)', journal && Object.keys(journal.alertes || {}));
  const etat = base.get(`${NEUTRE}|sonde_captures`);
  dit(etat && etat.types && etat.types.ventes.etat === 'panne' && etat.types.achats.etat === 'panne' && etat.types.profil.etat === 'ok' && etat.types.ventes.dernier === GEL, 'S1 l’état rangé : ventes et achats en panne depuis le 23 nov., le profil arrive', etat && etat.types);
  dit(lecturesLourdes === 0, 'S1 aucune lecture `select=data` sur une ligne de capture (§4.4)', lecturesLourdes);

  // S2 — même jour : rien de plus.
  pousses.length = 0; mails.length = 0;
  r = await passe(MATIN + 13 * H);
  dit(r && r.fait && !r.envoye && pousses.length === 0 && mails.length === 0, 'S2 deuxième passage du même jour : muet', { r, n: pousses.length });

  // S3 — (16 déc.) le lendemain, et le surlendemain : RIEN — une alerte par incident, pas par jour.
  r = await passe(MATIN + 24 * H);
  r = await passe(MATIN + 48 * H);
  dit(pousses.length === 0 && mails.length === 0, 'S3 le lendemain et le surlendemain, le même incident n’est PAS redit', { pousses: pousses.length, mails: mails.length });

  // S4 — tout va bien : muet, état « ok ».
  remise(); baseType({ commandes: null, my404: false, ok200: true });
  r = await passe(MATIN);
  dit(r && r.fait && !r.envoye && pousses.length === 0 && mails.length === 0, 'S4 tout va bien : aucune alerte', r);
  const e4 = base.get(`${NEUTRE}|sonde_captures`);
  dit(e4 && Object.values(e4.types).every((t) => t.etat === 'ok') && (e4.problemes || []).length === 0, 'S4 l’état dit « ok » pour chaque type', e4 && e4.types);

  // S5 — « pas su » : lectures ratées ⇒ rien jugé, rien écrit, rien envoyé.
  for (const [nom, motif] of [['seen_urls', 'seen_urls'], ['commandes', 'orders_sold'], ['appareils', 'ext_appareil_']]) {
    remise(); baseType(); pannes = [motif];
    r = await passe(MATIN);
    dit(r && !r.fait && pousses.length === 0 && mails.length === 0 && !base.has(`${NEUTRE}|sonde_captures`), `S5 lecture ${nom} ratée : ni alerte ni feu vert (rien écrit)`, { r, pousses: pousses.length });
  }
  // S5b — état illisible : rien envoyé.
  remise(); baseType(); pannes = ['sonde_captures'];
  r = await passe(MATIN);
  dit(r && !r.fait && pousses.length === 0, 'S5 état de la sonde illisible : rien envoyé', r);

  // S6 — un seul compte : pas su pour ce type.
  remise(); baseType({ comptes: ['101'] });
  r = await passe(MATIN);
  dit(r && r.fait && !r.envoye && pousses.length === 0, 'S6 un seul compte : pas assez pour juger, muet', r);

  // S7 — un 404 qui vise un OBJET (annonce supprimée) sur 3 comptes, commandes fraîches : muet.
  remise(); baseType({ commandes: null, my404: false, objet404: true });
  r = await passe(MATIN);
  dit(r && r.fait && !r.envoye && pousses.length === 0, 'S7 un 404 sur …/items/{id} (l’objet est parti) : muet', r);
  const d7 = sc.capturesProprietaire(base.get(`${NEUTRE}|sonde_captures`), MATIN + H);
  dit(d7 && !d7.adresses.some((a) => /\{id\}/.test(a.cle)), 'S7 l’adresse d’un objet n’est même pas jugée (absente de « Tout va bien ? »)', d7);

  // S8 — (14 déc., Julien : « pourquoi je reçois ça ») l'adresse morte, mais les commandes arrivent ENCORE après
  // son dernier 404 (lues par un autre chemin) : rien ne manque ⇒ muet. Elle reste visible au propriétaire.
  remise(); baseType({ commandes: null, my404: true });
  r = await passe(MATIN);
  dit(pousses.length === 0 && mails.length === 0, 'S8 adresse en 404 mais commandes reçues depuis : muet (rien ne manque)', pousses[0] && pousses[0].notif);
  const d8 = sc.capturesProprietaire(base.get(`${NEUTRE}|sonde_captures`), MATIN + H);
  dit(d8 && !d8.adresses.some((a) => a.cle === 'GET /api/v2/my_orders'), 'S8 (23 déc.) my_orders en 404 n’est plus jugée (retirée : absente de « Tout va bien ? »)', d8);
  // S8b — l'adresse meurt et plus aucune commande n'arrive depuis (encore « ok » : moins de 24 h) : l'alerte précoce sonne.
  remise(); baseType({ commandes: new Date(MATIN - 5 * H).toISOString(), my404: true });
  r = await passe(MATIN);
  dit(pousses.length === 0 && mails.length === 0, 'S8b (23 déc.) my_orders en 404, commandes reçues il y a 5 h : plus d’alerte « une adresse a changé »', pousses[0] && pousses[0].notif);
  // S8c — une adresse SUIVIE (la boîte) meurt et plus rien n'arrive depuis (moins de 24 h) : l'alerte précoce sonne toujours.
  remise(); baseType({ commandes: null, my404: false, boite: new Date(MATIN - 5 * H).toISOString(), inbox404: true });
  r = await passe(MATIN);
  dit(pousses.length === 1 && mails[0] && /\/api\/v2\/inbox répond 404/.test(mails[0].texte), 'S8c une adresse suivie en 404 et plus rien reçu depuis : sonne, même avant 24 h (cause dans l’e-mail)', pousses[0] && pousses[0].notif);

  // S8d — une adresse SUIVIE (la boîte) en 404, mais les messages arrivent APRÈS sa première erreur (autre route) : muet.
  remise(); baseType({ commandes: null, my404: false, inbox404: true });
  r = await passe(MATIN);
  dit(pousses.length === 0 && mails.length === 0, 'S8d adresse suivie en 404 mais données reçues depuis : muet (rien ne manque)', pousses[0] && pousses[0].notif);
  // S9 — l'état n'a pas pu être écrit : rien envoyé (sinon à chaque passage).
  remise(); baseType(); refuserEcriture = true;
  r = await passe(MATIN);
  dit(r && !r.fait && pousses.length === 0 && mails.length === 0, 'S9 état pas écrit : rien envoyé', r);

  // S10 — le compteur des navigateurs (5.485.0) suffit, même sans seen_urls.
  remise(); baseType({ commandes: null, my404: false });
  for (const id of ['aaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbb']) base.set(`${JULIEN}|ext_appareil_${id}`, { atMs: MATIN - H, diag: { auj: { jour: '2026-12-01', n: { lecture_commandes_absentes_sold: 3 } } } });
  r = await passe(MATIN);
  dit(pousses.length === 0, 'S10 « commandes absentes » publié par 2 navigateurs, commandes reçues quand même : muet', pousses[0] && pousses[0].notif);
  // S10b — le compteur des navigateurs ET les commandes muettes depuis plus de 24 h : sonne.
  remise(); baseType({ my404: false });
  for (const id of ['aaaaaaaaaaaaaaaa', 'bbbbbbbbbbbbbbbb']) base.set(`${JULIEN}|ext_appareil_${id}`, { atMs: MATIN - H, diag: { auj: { jour: '2026-12-01', n: { lecture_commandes_absentes_sold: 3 } } } });
  r = await passe(MATIN);
  dit(pousses.length === 1 && mails[0] && !/my_orders/.test(mails[0].texte), 'S10b « commandes absentes » et ventes muettes : sonne (les ventes manquent), sans nommer my_orders', pousses[0] && pousses[0].notif);
  { const e10 = base.get(`${NEUTRE}|sonde_captures`); dit(e10 && !(e10.adresses || []).some((x) => /my_orders/.test(x.cle)) && !(e10.problemes || []).some((x) => x.sorte === 'adresse'), 'S10b (23 déc.) les compteurs « commandes absentes » ne désignent plus my_orders comme adresse morte', e10 && { a: e10.adresses, p: e10.problemes }); }

  // S11 — la projection publique (/api/sante) : la panne dite à tous, puis rien quand c'est périmé.
  remise(); baseType(); await passe(MATIN);
  const d = base.get(`${NEUTRE}|sonde_captures`);
  const pub = sc.capturesPubliques(d, MATIN + H);
  dit(pub && !pub.perime && pub.pannes.map((p) => p.type).sort().join(',') === 'achats,ventes' && pub.pannes[0].depuis === GEL, 'S11 /api/sante dit : ventes et achats en panne depuis le 23 nov.', pub);
  const txt = JSON.stringify(pub);
  dit(!/\b(101|202|303)\b|my_orders|11111111|22222222/.test(txt), 'S11 la projection publique ne porte ni compte, ni vendeur, ni adresse', txt);
  const vieux = sc.capturesPubliques(d, MATIN + 40 * H);
  dit(vieux && vieux.perime && vieux.pannes.length === 0, 'S11 état de plus de 36 h : périmé, il ne dit plus rien', vieux);
  const pro = sc.capturesProprietaire(d, MATIN + H);
  dit(pro && pro.types.find((t) => t.type === 'ventes').etat === 'panne' && !pro.adresses.some((a) => a.cle === 'GET /api/v2/my_orders'), 'S11 le propriétaire voit chaque type ; my_orders n’y est plus (retirée)', pro);

  // S12 — (16 déc.) LA PANNE DE LA BOÎTE : `/api/v2/inbox` répond 404 sur 3 comptes, messages figés au 14 déc.
  //   Julien a reçu l'alerte DEUX fois par canal. Exigé : une fois par incident et par canal ; le geste en mots simples ;
  //   rien tant que ça dure (ni le soir, ni le lendemain, ni sur un passage « pas su ») ; « c'est reparti » UNE fois quand
  //   les messages sont relus ; une nouvelle panne ensuite est redite.
  const T0 = Date.parse('2026-12-16T05:10:00Z'), FIGE = '2026-12-14T09:00:00.000Z';
  remise(); garderEtat = false; base = new Map();
  baseType({ maintenant: T0, commandes: null, my404: false, boite: FIGE, inbox404: true });
  garderEtat = true;
  r = await passe(T0);
  const b1 = pousses[0] ? String(pousses[0].notif.body || '') : '';
  dit(pousses.length === 1 && mails.length === 1, 'S12 la panne de la boîte : UNE notification et UN e-mail', { pousses: pousses.length, mails: mails.length });
  dit(/Les messages ne sont plus lus depuis le 14 déc\./.test(b1) && /Ouvre Vinted sur chaque compte : VRM les relit seul/.test(b1), 'S12 le texte dit quoi, depuis quand, et le geste en mots simples', b1);
  dit(!/404|\/api\/|inbox/.test(b1) && mails[0] && /Pourquoi \? Vinted a changé une adresse \(\/api\/v2\/inbox répond 404 sur 3 comptes\)/.test(mails[0].texte), 'S12 « /api/v2/inbox répond 404 » seulement sous « Pourquoi ? » (e-mail)', { b1, mail: mails[0] && mails[0].texte });
  const passages = [[T0 + 13 * H, 'le soir'], [T0 + 24 * H, 'le lendemain matin'], [T0 + 37 * H, 'le lendemain soir'], [T0 + 72 * H, 'trois jours après']];
  let redits = 0;
  for (const [t] of passages) { pousses.length = 0; mails.length = 0; baseType({ maintenant: t, commandes: null, my404: false, boite: FIGE, inbox404: true }); await passe(t); redits += pousses.length + mails.length; }
  dit(redits === 0, 'S12 tant que ça dure (soir, lendemain, trois jours) : plus rien, sur aucun canal', redits);
  // « Pas su » (un seul compte actif) : ni alerte, ni « c'est reparti ».
  pousses.length = 0; mails.length = 0;
  baseType({ maintenant: T0 + 84 * H, comptes: ['101'], commandes: null, my404: false, boite: FIGE, inbox404: true });
  await passe(T0 + 84 * H);
  dit(pousses.length === 0 && mails.length === 0, 'S12 un passage « pas su » ne dit rien (ni panne, ni « c’est reparti »)', pousses.map((p) => p.notif.body));
  // Les messages relus (il a ouvert ses messages : la route est apprise) : « c'est reparti », une fois.
  pousses.length = 0; mails.length = 0;
  baseType({ maintenant: T0 + 96 * H, commandes: null, my404: false });
  r = await passe(T0 + 96 * H);
  dit(pousses.length === 1 && mails.length === 1 && /Les messages sont de nouveau lus/.test(String(pousses[0] && pousses[0].notif.body)) && /reparti/.test(String(pousses[0] && pousses[0].notif.title)), 'S12 relus : « c’est reparti », UNE notification et UN e-mail', pousses.map((p) => p.notif));
  pousses.length = 0; mails.length = 0;
  baseType({ maintenant: T0 + 109 * H, commandes: null, my404: false });
  await passe(T0 + 109 * H);
  dit(pousses.length === 0 && mails.length === 0, 'S12 « c’est reparti » n’est pas redit', pousses.length);
  // Elle casse de nouveau : redite, une fois.
  pousses.length = 0; mails.length = 0;
  baseType({ maintenant: T0 + 160 * H, commandes: null, my404: false, boite: new Date(T0 + 109 * H).toISOString(), inbox404: true });
  await passe(T0 + 160 * H);
  dit(pousses.length === 1 && mails.length === 1 && /Les messages ne sont plus lus/.test(String(pousses[0] && pousses[0].notif.body)), 'S12 une NOUVELLE panne après le retour est redite, une fois', pousses.map((p) => p.notif.body));
  garderEtat = false;

  // S13 — (23 déc., arrêt fantôme) Chez Julien : favoris et messages plus lus depuis le 21 déc. ; un « Tout arrêter » posé à
  //   21:45 par un ANCIEN navigateur (5.743, muet depuis) restait dans SA ligne `actions_compte_*`. La sonde doit le NOMMER
  //   comme cause, en tête, avec le geste (« Reprendre ») : « Tu as touché « Tout arrêter » le 21 déc. à 22:45 sur Chrome · Mac ».
  const T13 = Date.parse('2026-12-23T05:10:00Z'), FIGE13 = '2026-12-21T21:47:06.000Z', TA = Date.parse('2026-12-21T21:45:28.342Z');
  const poserArrets = ({ app = null, autreOn = true } = {}) => {
    base.set(`${JULIEN}|actions_compte_101_aaaaaaaaaaaaaaaa`, { uid: '101', nav: 'aaaaaaaaaaaaaaaa', at: '2026-12-22T11:32:46.724Z', v: '5.743.0', ta: { on: autreOn, at: TA }, ap: { nav: 'chrome', systeme: 'mac' } });
    base.set(`${JULIEN}|actions_compte_101_bbbbbbbbbbbbbbbb`, { uid: '101', nav: 'bbbbbbbbbbbbbbbb', at: new Date(T13 - H).toISOString(), v: '5.794.0', ap: { nav: 'edge', systeme: 'windows' } });
    base.set(`${VENDEUR2}|actions_compte_303_cccccccccccccccc`, { uid: '303', at: new Date(T13 - H).toISOString(), ta: { on: true, at: TA + 1000 } });
    base.set(`${JULIEN}|main`, { vinted_discretion: app ? { tout: app } : {} });
  };
  const figer = () => { for (const uid of ['101', '202']) { base.set(`${JULIEN}|harvest_${uid}_notifications`, { capturedAt: FIGE13, payload: {} }); base.set(`${JULIEN}|harvest_${uid}_inbox`, { capturedAt: FIGE13, payload: {} }); } base.set(`${VENDEUR2}|harvest_303_notifications`, { capturedAt: FIGE13, payload: {} }); base.set(`${VENDEUR2}|harvest_303_inbox`, { capturedAt: FIGE13, payload: {} }); };
  remise(); base = new Map();
  baseType({ maintenant: T13, commandes: null, my404: true }); figer(); poserArrets();
  r = await passe(T13);
  const b13 = pousses[0] ? String(pousses[0].notif.body || '') : '';
  dit(pousses.length === 1 && /^Tu as touché « Tout arrêter » le 21 déc\. à 22:45 sur Chrome · Mac : touche « Reprendre »/.test(b13), 'S13 « Tout arrêter » d’un ancien navigateur : nommé EN TÊTE (le jour, l’heure de Paris, l’appareil) avec « Reprendre »', b13);
  dit(/favoris/.test(b13) && /messages/.test(b13) && /21 déc\./.test(b13), 'S13 la panne elle-même reste dite (favoris et messages, depuis le 21 déc.)', b13);
  dit(!/my_orders|adresse de Vinted a changé/i.test(b13 + ' ' + String(pousses[0] && pousses[0].notif.title) + ' ' + (mails[0] ? mails[0].texte : '')), 'S13 aucune « adresse changée » sur my_orders (morte depuis le 23 nov.)', { b13, mail: mails[0] && mails[0].texte });
  const e13 = base.get(`${NEUTRE}|sonde_captures`);
  dit(e13 && e13.arret && e13.arret.at === TA && e13.arret.ou === 'extension', 'S13 l’arrêt est rangé dans l’état de la sonde (propriétaire seul)', e13 && e13.arret);
  // L'arrêt d'un AUTRE vendeur ne parle jamais au propriétaire.
  remise(); base = new Map();
  baseType({ maintenant: T13, commandes: null, my404: false }); figer(); poserArrets({ autreOn: false });
  r = await passe(T13);
  const b13b = pousses[0] ? String(pousses[0].notif.body || '') : '';
  dit(pousses.length === 1 && !/Tout arrêter/.test(b13b), 'S13 l’arrêt levé chez lui (et posé chez un autre vendeur) : rien de dit sur « Tout arrêter »', b13b);
  // Levé dans VRM APRÈS l'arrêt du vieux navigateur : la plus récente gagne, rien de dit.
  remise(); base = new Map();
  baseType({ maintenant: T13, commandes: null, my404: false }); figer(); poserArrets({ app: { on: false, at: TA + 60000 } });
  r = await passe(T13);
  dit(pousses.length === 1 && !/Tout arrêter/.test(String(pousses[0] && pousses[0].notif.body)), 'S13 « Reprendre » dans VRM après l’arrêt : l’arrêt n’est plus dit (la plus récente gagne)', pousses[0] && pousses[0].notif.body);
  // Posé dans VRM : « dans VRM ».
  remise(); base = new Map();
  baseType({ maintenant: T13, commandes: null, my404: false }); figer(); poserArrets({ app: { on: true, at: TA + 60000 } });
  r = await passe(T13);
  dit(/« Tout arrêter » le 21 déc\. à 22:46 dans VRM/.test(String(pousses[0] && pousses[0].notif.body)), 'S13 posé dans VRM : « dans VRM »', pousses[0] && pousses[0].notif.body);
  // La lecture de l'arrêt ratée : le reste est jugé, l'arrêt n'est pas dit (pas su ≠ rien).
  remise(); base = new Map();
  baseType({ maintenant: T13, commandes: null, my404: false }); figer(); poserArrets(); pannes = ['actions_compte_'];
  r = await passe(T13);
  dit(pousses.length === 1 && !/Tout arrêter/.test(String(pousses[0] && pousses[0].notif.body)), 'S13 lecture de l’arrêt ratée : la panne est dite, l’arrêt n’est pas inventé', pousses[0] && pousses[0].notif.body);

  console.log(`\n${ok} OK, ${ko} KO`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
