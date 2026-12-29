#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  audit-train-ext-19 — LES MORCEAUX DU TRAIN EXTENSION 19 (5.802.0), sur le VRAI background.js (scripts/_fond-vm.cjs)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//   A  `apercuapp` : la portée de l'app (`droits.app`) et l'aperçu neutre, gardés seulement à LEUR forme (sinon null) ;
//   B  `tierslignes` : les lignes des outils tiers passent par POST ?mode=lignes-tiers ; acceptée ⇒ écrite ; refusée
//      `compte-autre` ⇒ plus renvoyée et le compte retiré des tampons ; 503 / route absente ⇒ RIEN d'écrit, JAMAIS de repli
//      en écriture directe ; 429 ⇒ attendre ;
//   C  `studiostockage` : une référence `stockage:studio/{uid}/…` relue en data-URL ; le dossier d'un AUTRE ⇒ null sans
//      requête ; 404 ⇒ null (rien ne part avec une photo en moins) ;
//   D  la vigie ne juge plus `/api/v2/my_orders` (fausse alerte) ; E  `status_id` gardé à l'allègement du dressing ;
//   F  `boitecurseur` / `boitearchive` : tête sans curseur = haut de liste ; page suivante = complète ; au-delà de 300 rien
//      n'est jeté (archive) ; archive pas lue ⇒ rien d'écrit ; nom du curseur appris de la page (valeur = next_cursor
//      précédent), pages suivantes tant que `has_next` (5 au plus) ; nom pas appris ⇒ la tête seule, dit ;
//   G  `reapprendre` : toutes les routes mortes ⇒ réapprentissage ; UNE visite dans l'onglet de travail inactif du compte
//      de l'onglet (jamais un onglet actif, jamais 2 fois en 24 h, jamais en pause) ; adresse adoptée par sa forme ⇒ fini ;
//      configuration distante : une table de routes mal formée ⇒ toute la configuration refusée ; signature fausse ⇒ refusée ;
//   H  `gestesite` : sans SA confirmation rien ne part ; avec, POST ?mode=compte-vendeur ;
//   I  textes : la case « accès immédiat » dit la rétractation au prorata (5 langues) ; marque « Bloqué par Vinted » ;
//   J  `stagpanneau` : la règle empaquetée (GARDES_APP.annoncesStagnantes) = celle de l'app sur un même dressing.
//  --prouve : chaque garde affaiblie dans une copie de background.js ⇒ au moins un rouge.
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm'), cp = require('child_process');
const R = path.join(__dirname, '..');
const SRC0 = path.join(R, 'vinted-sync-extension', 'background.js');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource();

const MUTATIONS = {
  'apercu-sans-forme': ["if (!t || !APERCU_CLES.includes(t.cle) || !APERCU_FORMES.includes(t.forme)) return null;", "if (!t) return null;"],
  'tiers-repli-direct': ["  if (!w.ok) { noterDiag('tiers_lignes_' + w.code); return false; }", "  if (!w.ok) { noterDiag('tiers_lignes_' + w.code); return (await supabaseUpsert('app_data', [{ id, data }], 'id')) !== false; }"],
  'tiers-refusee-renvoyee': ["return 'refusee'; }", "return false; }"],
  'studio-autre-dossier': ["session.user_id !== m[1]) return null;", "false) return null;"],
  'vigie-my-orders': ["const VIGIE_POINTS = Object.freeze([\n", "const VIGIE_POINTS = Object.freeze([\n  { p: 'commandes', c: '/api/v2/my_orders', f: 'transactions', re: /^\\/api\\/v2\\/my_orders$/, liste: ['my_orders'], champs: [[['transaction_id'], 'id']] },\n"],
  'status-id-jete': ["  'status_id'];", "  ];"],
  'tete-ignoree': ["function teteDeInbox(neuf) { return pageDeInbox(neuf) === 1 || (pageDeInbox(neuf) === null && !!neuf && neuf.__tete === true); }", "function teteDeInbox(neuf) { return pageDeInbox(neuf) === 1; }"],
  'archive-ratee-ecrit': ["if (ra === null) { noterDiag('inbox_archive_lecture_ratee'); return null; }", "if (ra === null) { noterDiag('inbox_archive_lecture_ratee'); }"],
  'curseur-devine': ["if (!nom) { noterDiag('lecture_boite_curseur_inconnu');", "if (false) { noterDiag('lecture_boite_curseur_inconnu');"],
  'reapprendre-onglet-actif': ["if (!tab || tab.active || tab.discarded) return { fait: false, raison: 'pas-d-onglet-libre' };", "if (!tab || tab.discarded) return { fait: false, raison: 'pas-d-onglet-libre' };"],
  'reapprendre-sans-delai': ["!(t - Number(c[n].visite || 0) < REAPPRENDRE_VISITE_MS)", "true"],
  'config-routes-libres': ["    if (!v.table) return { raison: 'routes' };\n    config.routes = o.routes;", "    config.routes = o.routes;"],
  'ancienne-vendue-dite': ["  if (vp.vendus && vp.vendus.has(String(a))) return false;\n", ""],
  'discretes-ignore': ["  try { if (await notifDiscretesActives()) {", "  try { if (false) {"],
  'parrain-devine': ["const code = typeof r.j.code === 'string' && CODE_PARRAIN_RE_EXT.test(r.j.code) ? r.j.code : null;", "const code = typeof r.j.code === 'string' ? r.j.code : null;"],
  'site-sans-confirme': ["async function changerSiteOffre(msg) {\n  const pf = msg && (msg.plateforme === 'vinted' || msg.plateforme === 'ebay') ? msg.plateforme : '';\n  if (!pf) return { ok: false, code: 'plateforme' };\n  if (msg.confirme !== true) return { ok: false, code: 'confirme' };", "async function changerSiteOffre(msg) {\n  const pf = msg && (msg.plateforme === 'vinted' || msg.plateforme === 'ebay') ? msg.plateforme : '';\n  if (!pf) return { ok: false, code: 'plateforme' };"],
};
if (process.argv.includes('--prouve')) {
  const base = fs.readFileSync(SRC0, 'utf8'); let pris = 0; const n = Object.keys(MUTATIONS).length;
  for (const [nom, [a, b]] of Object.entries(MUTATIONS)) {
    if (!base.includes(a)) { console.log(`❌ mutation ${nom} : motif introuvable`); continue; }
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tx19-')); const f = path.join(d, 'background.js');
    fs.writeFileSync(f, base.replace(a, b));
    const r = cp.spawnSync(process.execPath, [__filename, '--src', f], { encoding: 'utf8', timeout: 300000 });
    const rouge = r.status !== 0; if (rouge) pris++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'rouge — ' + ((r.stdout.match(/❌ [^\n]*/) || [''])[0]).slice(0, 120) : 'VERTE'}`);
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`\n${pris === n ? '✅' : '❌'} ${pris}/${n} mutations rouges`);
  process.exit(pris === n ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); } };
const OWNER = '11111111-2222-4333-8444-555555555555';
const session = () => ({ access_token: 'jeton.banc', refresh_token: 'r', user_id: OWNER, email: 'banc@vrm.test', expires_at: Date.now() + 365 * 864e5 });
const ev = (F, code) => vm.runInContext(code, F.ctx);
const monter = (o = {}) => faireFond(Object.assign({ src: SRC, store: Object.assign({ vrmSession: session() }, o.store || {}) }, o));

(async () => {
  // ── A ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    const F = monter();
    const bon = { version: 1, flou: true, inerte: true, tuiles: [{ cle: 'benefice', icone: 'cash', forme: 'chiffre' }, { cle: 'stock', forme: 'liste', lignes: 3 }, { cle: 'statistiques', forme: 'courbe', points: [0.3, 0.5, 0.4, 0.7] }],
      cible: 'pro', lien: 'https://vrm.center/?tab=settings&reglage=abonnement', textes: { fr: { titre: 'Dans l’app complète', passer: 'Passer à 19,99 €', pourquoi: 'Aperçu, sans tes données', benefice: 'Bénéfice', stock: 'Stock', statistiques: 'Statistiques' } } };
    const a = ev(F, 'apercuAppDe')({ apercuApp: bon });
    dit(a && a.tuiles.length === 3 && a.tuiles[2].points.length === 4 && a.lien === bon.lien && a.textes.fr.passer, 'A1 aperçu à SA forme : gardé (3 tuiles, lien vrm.center, textes)', a);
    dit(ev(F, 'apercuAppDe')({ apercuApp: Object.assign({}, bon, { tuiles: [{ cle: 'ventes_reelles', forme: 'chiffre', valeur: 1234 }] }) }) === null, 'A2 une tuile inconnue (ou portant une valeur) ⇒ null, jamais un défaut inventé');
    dit(ev(F, 'apercuAppDe')({ apercuApp: Object.assign({}, bon, { version: 2 }) }) === null && ev(F, 'apercuAppDe')({}) === null, 'A3 autre version / absent ⇒ null');
    const lienLibre = ev(F, 'apercuAppDe')({ apercuApp: Object.assign({}, bon, { lien: 'https://ailleurs.example/x' }) });
    dit(lienLibre && /^https:\/\/vrm\.center\//.test(lienLibre.lien), 'A4 un lien hors vrm.center n’est jamais rendu (l’écran des offres à la place)', lienLibre && lienLibre.lien);
    const repE = { ok: true, plan: 'extension', droits: { plateformes: ['vinted'], app: 'extension' }, apercuApp: bon };
    const o1 = ev(F, 'offreDeReponse')(repE, 1), o2 = ev(F, 'offreDeReponse')(Object.assign({}, repE, { droits: { plateformes: ['vinted'], app: 'complete' } }), 1), o3 = ev(F, 'offreDeReponse')(Object.assign({}, repE, { droits: { plateformes: ['vinted'] } }), 1);
    dit(o1.portee === 'extension' && o1.apercuApp && o2.portee === 'complete' && o2.apercuApp === null && o3.portee === null && o3.apercuApp === null, 'A5 offre du panneau : portée lue ; l’aperçu seulement à la portée `extension` ; portée absente ⇒ null (pas su)', [o1.portee, !!o1.apercuApp, o2.portee, o2.apercuApp, o3.portee]);
  }
  // ── B ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    let rep = { status: 200, body: { ok: true, acceptees: [], refusees: [], raisons: {}, comptesRefuses: [] } };
    const F = monter({ vrm: async (e) => (e.mode === 'lignes-tiers' ? (typeof rep === 'function' ? rep(e) : rep) : null) });
    const id = `harvest_${OWNER}_achats_tiers_t1`;
    const data = { type: 'achats_tiers', achats: {} };
    const postsDirects = () => F.j.posts.flat().filter((x) => /_tiers_|convtiers/.test(String(x)));
    rep = (e) => ({ status: 200, body: { ok: true, acceptees: e.corps.lignes.map((l) => l.id), refusees: [], raisons: {}, comptesRefuses: [] } });
    const r1 = await ev(F, 'tiersEcrire')(id, data);
    const ap = F.j.vrmApi.filter((e) => e.mode === 'lignes-tiers');
    dit(r1 === true && ap.length === 1 && ap[0].methode === 'POST' && ap[0].corps.lignes[0].id === id && /Bearer /.test(ap[0].headers.Authorization || ''), 'B1 acceptée ⇒ écrite par la route (POST, SA session) — rien en direct', { r1, ap: ap.length });
    dit(postsDirects().length === 0, 'B1b aucune ligne tiers en écriture directe dans la base', postsDirects());
    await F.ctx.chrome.storage.local.set({ vrmTiersAchats: { owner: OWNER, t1: { achats: { a: { compteId: '901', compte: 'autre_pseudo' }, b: { compteId: '902' } }, comptes: { 'id:901': { id: '901', pseudo: 'autre_pseudo' }, 'id:902': { id: '902' } } } } });
    rep = { status: 200, body: { ok: true, acceptees: [], refusees: [id], raisons: { [id]: 'compte-autre' }, comptesRefuses: [{ id: '901', pseudo: 'autre_pseudo', raison: 'compte-autre', message: '…' }] } };
    const r2 = await ev(F, 'tiersEcrire')(id, data);
    const tamp = (await F.ctx.chrome.storage.local.get('vrmTiersAchats')).vrmTiersAchats;
    dit(r2 === 'refusee', 'B2 refusée `compte-autre` ⇒ « refusee » (la ligne ne repart plus)', r2);
    dit(tamp && tamp.t1 && !tamp.t1.achats.a && tamp.t1.achats.b && !tamp.t1.comptes['id:901'] && tamp.t1.comptes['id:902'], 'B3 le compte refusé sort des tampons (ses achats, sa fiche) ; les autres restent', tamp && tamp.t1);
    dit(ev(F, 'tiersRefusesNeufsPris')() === 1 && ev(F, 'tiersRefusesNeufsPris')() === 0, 'B4 dit UNE fois (anomalie `compte-autre` du bilan), pas à chaque paquet');
    for (const [st, nom] of [[503, 'indisponible'], [404, 'route-absente'], [400, 'route-absente'], [403, 'offre']]) {
      rep = { status: st, body: { ok: false } };
      const avant = F.j.posts.length;
      const r = await ev(F, 'tiersEcrire')(id, data);
      dit(r === false && F.j.posts.length === avant, `B5 ${st} (${nom}) ⇒ rien d’écrit (le tampon reste), aucun repli direct`, { r, posts: F.j.posts.length - avant });
    }
    rep = { status: 429, body: { ok: false } };
    await ev(F, 'tiersEcrire')(id, data);
    const n0 = F.j.vrmApi.length; const r6 = await ev(F, 'tiersEcrire')(id, data);
    dit(r6 === false && F.j.vrmApi.length === n0, 'B6 429 ⇒ attendre : rien ne repart avant le délai', F.j.vrmApi.length - n0);
    rep = { reseau: true };
    const F2 = monter({ vrm: async () => ({ reseau: true }) });
    const r7 = await ev(F2, 'tiersEcrire')(id, data);
    dit(r7 === false && F2.j.posts.flat().filter((x) => /_tiers_/.test(String(x))).length === 0, 'B7 route muette (réseau) ⇒ rien d’écrit, jamais en direct', r7);
    const bg = fs.readFileSync(SRC, 'utf8');
    const directs = [...bg.matchAll(/supabaseUpsert\('app_data', \[\{ id: `harvest_\$\{owner\}_(\w+)_/g)].map((m) => m[1]).filter((x) => /achats_tiers|messages_tiers|retours_tiers|convtiers|bordretour/.test(x));
    dit(!directs.length, 'B8 aucune des cinq lignes tiers n’a plus d’écriture directe dans le code', directs);
  }
  // ── C ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    const F = monter();
    const vus = [];
    const avant = F.ctx.fetch;
    F.ctx.fetch = async (u, o) => { const s = String(u); if (/\/storage\/v1\/object\/authenticated\/studio\//.test(s)) { vus.push(s); if (/manque/.test(s)) return { ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0) }; return { ok: true, status: 200, arrayBuffer: async () => new Uint8Array([255, 216, 255, 224, 1, 2, 3]).buffer }; } return avant(u, o); };
    const u1 = await ev(F, 'photoStudioStockage')(`stockage:studio/${OWNER}/124/p1.jpg`);
    dit(typeof u1 === 'string' && /^data:image\/jpeg;base64,/.test(u1) && vus.length === 1, 'C1 sa référence `stockage:studio/…` relue en data-URL (seau privé, SA session)', u1 && u1.slice(0, 40));
    const u2 = await ev(F, 'photoStudioStockage')('stockage:studio/99999999-2222-4333-8444-555555555555/124/p1.jpg');
    dit(u2 === null && vus.length === 1, 'C2 le dossier d’un AUTRE ⇒ null, aucune requête', { u2, vus: vus.length });
    const u3 = await ev(F, 'photoStudioStockage')(`stockage:studio/${OWNER}/124/manque.jpg`);
    const l = await ev(F, 'photosStudioResoudre')([{ img: `stockage:studio/${OWNER}/124/manque.jpg` }]);
    dit(u3 === null && l === null, 'C3 une photo qui ne se relit pas ⇒ null (rien ne part avec une photo en moins)', { u3, l });
    const l2 = await ev(F, 'photosStudioResoudre')([{ img: 'data:image/png;base64,AAAA' }, { img: `stockage:studio/${OWNER}/124/p2.webp`, detoure: `stockage:studio/${OWNER}/124/d2.png` }]);
    dit(Array.isArray(l2) && l2[0].img === 'data:image/png;base64,AAAA' && /^data:image\/webp/.test(l2[1].img) && /^data:image\/png/.test(l2[1].detoure), 'C4 un mélange data-URL / stockage : chaque photo résolue à sa place, l’ancienne gardée telle quelle');
  }
  // ── D / E ──────────────────────────────────────────────────────────────────────────────────────────
  {
    const F = monter();
    const pts = ev(F, 'VIGIE_POINTS');
    dit(Array.isArray(pts) && pts.length > 5 && !pts.some((p) => p.p === 'commandes' || /my_orders$/.test(p.c)), 'D1 la vigie ne juge plus `/api/v2/my_orders` (404 connu depuis le 23 nov. : fausse alerte)', pts.map((p) => p.p));
    await F.ctx.chrome.storage.local.set({ vrmVigie: { e: { a: { p: 'commandes', ch: 'statut:404', n: 20, dern: Date.now() }, b: { p: 'boite', ch: 'genre', n: 3, dern: Date.now() } } } });
    const evs = await ev(F, 'vigieEvenements')();
    dit(Array.isArray(evs) && evs.length === 1 && evs[0].p === 'boite', 'D2 un événement déjà rangé pour le point retiré ne compte plus', evs);
    const l = ev(F, 'alleger')('listings', { items: [{ id: 1, title: 't', status: 'Très bon état', status_id: 2, secret: 'x' }] });
    dit(l.items[0].status_id === 2 && l.items[0].secret === undefined, 'E1 `status_id` gardé à l’allègement du dressing (l’état eBay part de lui)', l.items[0]);
  }
  // ── F ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    const F = monter();
    const c = (id, h, unread = false) => ({ id, updated_at: new Date(Date.UTC(2026, 11, 24, h)).toISOString(), unread, opposite_user: { id: 5 } });
    const avant = { pagination: { has_next: true, next_cursor: 'A' }, conversations: [c(1, 10, true), c(2, 9)] };
    const tete = ev(F, 'fusionnerInbox')(avant, { __tete: true, pagination: { has_next: true, next_cursor: 'B' }, conversations: [c(1, 10, false)] });
    dit(tete.conversations.find((x) => x.id === 1).unread === false && tete.pagination.next_cursor === 'B', 'F1 la TÊTE sans curseur rafraîchit `unread` et la pagination', tete);
    const suite = ev(F, 'fusionnerInbox')(avant, { pagination: { has_next: false }, conversations: [c(1, 10, false), c(3, 1)] });
    dit(suite.conversations.find((x) => x.id === 1).unread === true && suite.conversations.some((x) => x.id === 3) && suite.pagination.next_cursor === 'A', 'F2 une page suivante COMPLÈTE seulement (n’écrase ni `unread` ni la pagination)', suite);
    const al = ev(F, 'alleger')('inbox', { __tete: true, pagination: {}, conversations: [{ id: 9, updated_at: 'x', opposite_users: [{ id: 77, login: 'p' }] }] });
    dit(al.__tete === true && al.conversations[0].opposite_user && al.conversations[0].opposite_user.id === 77, 'F3 la marque de tête et la personne d’en face (`opposite_users`) survivent à l’allègement', al);
    // archive
    const beaucoup = Array.from({ length: 310 }, (_, i) => c(1000 + i, 0).updated_at && { id: 1000 + i, updated_at: new Date(Date.UTC(2026, 10, 1) + i * 60000).toISOString(), opposite_user: { id: 1 } });
    const uid = '4242';
    const F2 = monter({ lignes: { [`harvest_${uid}_inbox`]: { payload: { pagination: null, conversations: [] } } } });
    const f = await ev(F2, 'inboxFusionnee')(`harvest_${uid}_inbox`, { __tete: true, pagination: {}, conversations: beaucoup });
    const arch = F2.lignes[`harvest_${uid}_inbox_archive`];
    dit(f && f.conversations.length === 300 && arch && arch.conversations.length === 10 && arch.conversations.every((x) => x.id < 1010), 'F4 au-delà de 300 rien n’est jeté : les 10 plus anciennes dans `harvest_{uid}_inbox_archive`', { n: f && f.conversations.length, a: arch && arch.conversations.length });
    const F3 = monter({ lignes: { [`harvest_${uid}_inbox`]: { payload: { pagination: null, conversations: [] } } }, lectureKO: (u) => /_inbox_archive/.test(u) });
    const f3 = await ev(F3, 'inboxFusionnee')(`harvest_${uid}_inbox`, { __tete: true, pagination: {}, conversations: beaucoup });
    dit(f3 === null && !F3.lignes[`harvest_${uid}_inbox_archive`], 'F5 archive pas lue ⇒ null : ni la boîte ni l’archive ne sont réécrites', f3);
    // curseur
    const F4 = monter();
    const adr = 'https://api.vinted.fr/messaging/main/inbox';
    await ev(F4, 'apprendreCurseurBoite')(adr, { conversations: [], pagination: { has_next: true, next_cursor: 'curs-1' } });
    const r2 = await ev(F4, 'apprendreCurseurBoite')(adr + '?after=curs-1', { conversations: [], pagination: { has_next: false } });
    dit(r2 && r2.nom === 'after' && (await ev(F4, 'nomCurseurBoite')('/messaging/main/inbox')) === 'after', 'F6 le nom du curseur APPRIS de la page (le paramètre qui porte exactement le next_cursor précédent)', r2);
    const r3 = await ev(F4, 'apprendreCurseurBoite')(adr, { conversations: [], pagination: { has_next: true, next_cursor: 'curs-9' } });
    dit(r3 && r3.tete === true, 'F6b une adresse sans curseur = la tête', r3);
    const lus = [];
    const pages = { 'curs-9': { conversations: [c(21, 3)], pagination: { has_next: true, next_cursor: 'curs-10' } }, 'curs-10': { conversations: [c(22, 2)], pagination: { has_next: false } } };
    const su = await ev(F4, 'pagesSuivantesBoite')(adr, { conversations: [c(20, 4)], pagination: { has_next: true, next_cursor: 'curs-9' } }, async (u) => { lus.push(u); const k = new URL(u).searchParams.get('after'); return { ok: true, status: 200, json: pages[k] }; });
    dit(su.convs.map((x) => x.id).join() === '21,22' && lus.length === 2 && lus.every((u) => /^https:\/\/api\.vinted\.fr\/messaging\/main\/inbox\?after=curs-/.test(u)), 'F7 pages suivantes par curseur tant que `has_next`, une à la fois', { su: su.convs.map((x) => x.id), lus });
    const F5 = monter();
    const lus5 = [];
    const su5 = await ev(F5, 'pagesSuivantesBoite')(adr, { conversations: [c(20, 4)], pagination: { has_next: true, next_cursor: 'curs-9' } }, async (u) => { lus5.push(u); return { ok: true, status: 200, json: { conversations: [] } }; });
    dit(lus5.length === 1 && new URL(lus5[0]).searchParams.get('next_cursor') === 'curs-9' && !new URL(lus5[0]).searchParams.has('after'), 'F8 nom pas appris ⇒ celui MESURÉ le 26 déc. sur la boîte connue (`next_cursor`), rien d’autre', lus5);
    const lus5b = [];
    const su5b = await ev(F5, 'pagesSuivantesBoite')('https://api.vinted.fr/autre/boite', { conversations: [c(20, 4)], pagination: { has_next: true, next_cursor: 'curs-9' } }, async (u) => { lus5b.push(u); return { ok: true, status: 200, json: { conversations: [] } }; });
    dit(su5b.raison === 'curseur-inconnu' && lus5b.length === 0 && (await F5.ctx.chrome.storage.local.get('vrmBoitePages')).vrmBoitePages.raison === 'curseur-inconnu', 'F8b une AUTRE adresse, nom pas appris ⇒ la tête seule, aucune requête devinée, et c’est dit', su5b);
    const lus6 = [];
    const sansFin = await ev(F4, 'pagesSuivantesBoite')(adr, { conversations: [], pagination: { has_next: true, next_cursor: 'x0' } }, async (u) => { lus6.push(u); return { ok: true, status: 200, json: { conversations: [c(30 + lus6.length, 1)], pagination: { has_next: true, next_cursor: 'x' + lus6.length } } }; });
    dit(lus6.length === 14 && sansFin.pages === 15, 'F9 15 pages au plus (la tête + 14) — toute la boîte, 26 déc.', lus6.length);
  }
  // ── G ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    const onglets = [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 9, url: 'https://www.vinted.fr/catalog', status: 'complete', active: false }];
    const F = monter({ onglets, vinted: () => ({ status: 404, body: {} }) });
    const L = await ev(F, 'lireNotion')('annonces', { uid: '111', faire: async () => ({ status: 404, json: {} }) });
    const m1 = (await F.ctx.chrome.storage.local.get('vrmReapprendre')).vrmReapprendre;
    dit(L.ok === false && m1 && m1['111'] && m1['111'].annonces, 'G1 toutes les routes mortes ⇒ la notion passe en réapprentissage (pas su, rien écrit)', { L: L.code, m1 });
    await F.ctx.chrome.storage.local.set({ vrmOngletTravail: { tabId: 9 } });
    F.ctx.activeAccountId = async () => '111';
    const nav = []; F.ctx.naviguerTravail = async (id, url) => { nav.push([id, url]); return true; };
    F.ctx.chrome.tabs.get = async (id) => onglets.find((t) => t.id === id) || null;
    const t1 = await ev(F, 'reapprentissageTick')();
    dit(t1.fait === true && nav.length === 1 && nav[0][0] === 9 && nav[0][1] === 'https://www.vinted.fr/member/111', 'G2 UNE visite : l’onglet de travail (inactif) va sur la page de la notion, au nom du compte de l’onglet', { t1, nav });
    const t2 = await ev(F, 'reapprentissageTick')();
    dit(t2.fait === false && nav.length === 1, 'G3 jamais deux fois en 24 h', t2);
    const F2 = monter({ onglets: [{ id: 9, url: 'https://www.vinted.fr/catalog', status: 'complete', active: true }] });
    await ev(F2, 'demanderReapprentissage')('boite', '111');
    await F2.ctx.chrome.storage.local.set({ vrmOngletTravail: { tabId: 9 } });
    F2.ctx.activeAccountId = async () => '111'; const nav2 = []; F2.ctx.naviguerTravail = async (id, url) => { nav2.push(url); return true; };
    F2.ctx.chrome.tabs.get = async () => ({ id: 9, url: 'https://www.vinted.fr/catalog', active: true });
    const t3 = await ev(F2, 'reapprentissageTick')();
    dit(t3.fait === false && t3.raison === 'pas-d-onglet-libre' && !nav2.length, 'G4 jamais l’onglet qu’il regarde (actif)', t3);
    F2.ctx.chrome.tabs.get = async () => ({ id: 9, url: 'https://www.vinted.fr/catalog', active: false });
    F2.ctx.activeAccountId = async () => '222';
    const t4 = await ev(F2, 'reapprentissageTick')();
    dit(t4.fait === false && t4.raison === 'autre-compte' && !nav2.length, 'G5 jamais au nom d’un autre compte que celui de l’onglet', t4);
    await ev(F, 'apprendreRoute')('annonces', '111', { id: 'appris', hote: 'www', chemin: '/api/v2/wardrobe/{uid}/items_v3' });
    const m2 = (await F.ctx.chrome.storage.local.get('vrmReapprendre')).vrmReapprendre;
    dit(!(m2 && m2['111'] && m2['111'].annonces), 'G6 une adresse adoptée par sa forme ⇒ la notion sort du réapprentissage', m2);
    const base = { format: 1, nom: 'vrm-config-extension', version: 3, emise: '2026-12-24' };
    const fc = ev(F, 'formeConfig');
    const bonne = fc(Object.assign({}, base, { routes: { v: 1, version: 1, notions: { boite: { routes: [{ id: 'nouvelle', hote: 'api', chemin: '/messaging/main/inbox' }], liste: ['conversations'], requis: { id: ['id'] } } } } }));
    const mauvaise = fc(Object.assign({}, base, { routes: { v: 1, version: 1, notions: { boite: { routes: [{ id: 'x', hote: 'evil.example', chemin: '/x' }], liste: ['conversations'], requis: { id: ['id'] } } } } }));
    dit(mauvaise.raison === 'routes' && !mauvaise.config, 'G7 configuration distante : une table de routes mal formée (hôte libre) ⇒ TOUTE la configuration refusée', mauvaise);
    dit(!bonne.config || bonne.config.routes || bonne.raison === 'routes', 'G7b une table bien formée passe dans la configuration (ou est refusée par la règle stricte de la table, jamais adoptée à moitié)', bonne);
    const vs = await ev(F, 'verifierConfig')({ format: 1, cle: 'c1', charge: JSON.stringify(Object.assign({}, base, { routes: {} })), sig: 'A'.repeat(86) + '==' });
    dit(!vs.config && vs.raison === 'signature', 'G8 configuration distante non signée (signature fausse) ⇒ refusée', vs);
  }
  // ── H ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    const F = monter({ vrm: async (e) => (e.mode === 'compte-vendeur' ? { status: 200, body: { ok: true, plateformeSolo: { id: 'vinted' } } } : null) });
    const r0 = await ev(F, 'changerSiteOffre')({ plateforme: 'vinted' });
    dit(r0.ok === false && r0.code === 'confirme' && !F.j.vrmApi.some((e) => e.mode === 'compte-vendeur'), 'H1 sans SA confirmation rien ne part', r0);
    const r1 = await ev(F, 'changerSiteOffre')({ plateforme: 'vinted', confirme: true });
    const e = F.j.vrmApi.find((x) => x.mode === 'compte-vendeur');
    dit(r1.ok === true && e && e.methode === 'POST' && e.corps.plateforme === 'vinted' && e.corps.confirme === true, 'H2 avec elle : POST ?mode=compte-vendeur { plateforme, confirme }', { r1, e: e && e.corps });
    dit((await ev(F, 'changerSiteOffre')({ plateforme: 'amazon', confirme: true })).code === 'plateforme', 'H3 un autre site ⇒ refusé');
  }
  // ── I ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    const ui = fs.readFileSync(path.join(R, 'vinted-sync-extension', 'vrm-ui.js'), 'utf8');
    const l = (/of8_acces: \{([^\n]+)\}/.exec(ui) || [])[1] || '';
    dit(/part non écoulée/.test(l) && /unused part/.test(l) && /parte no transcurrida/.test(l) && /parte non goduta/.test(l) && /nicht genutzte Teil/.test(l), 'I1 la case « accès immédiat » dit la rétractation au prorata (5 langues), comme l’app', l.slice(0, 120));
    const b = /cp8_bloque: \{([^\n]+)\}/.exec(ui);
    dit(b && /Bloqué par Vinted/.test(b[1]) && ['en:', 'es:', 'it:', 'de:'].every((k) => b[1].includes(k)), 'I2 la marque discrète « Bloqué par Vinted » (5 langues)');
  }
  // ── J ──────────────────────────────────────────────────────────────────────────────────────────────
  {
    const F = monter();
    const { annoncesStagnantes } = await import(path.join(R, 'src', 'republier', 'stagnantes.js'));
    const J = 86400000, T = Date.UTC(2026, 11, 24);
    const arts = [
      { numero: '12', annonces: [{ site: 'vinted', id: '501', compte: '111', etat: 'enligne', depuis: T - 45 * J, vues: 12, favoris: 0 }] },
      { numero: '13', annonces: [{ site: 'vinted', id: '502', compte: '111', etat: 'enligne', depuis: T - 5 * J, vues: 3, favoris: 0 }] },
      { numero: '14', annonces: [{ site: 'vinted', id: '503', compte: '111', etat: 'enligne', depuis: T - 90 * J, vues: 400, favoris: 9 }] },
      { numero: '15', annonces: [{ site: 'vinted', id: '504', compte: '111', etat: 'enligne', depuis: T - 60 * J, vues: null, favoris: 0 }] },
    ];
    const app = annoncesStagnantes(arts, { maintenant: T, plafond: 50 });
    const ext = ev(F, 'GARDES_APP').annoncesStagnantes(JSON.parse(JSON.stringify(arts)), { maintenant: T, plafond: 50 });
    const ids = (x) => x.groupes.flatMap((g) => g.lignes.map((l) => l.id)).join();
    dit(app && ext && ids(app) === ids(ext) && ids(ext) === '501' && ext.pasSu === app.pasSu, 'J1 la règle empaquetée = celle de l’app (même liste, même « pas su »)', { app: ids(app), ext: ids(ext), p: [app.pasSu, ext.pasSu] });
    const src = fs.readFileSync(SRC, 'utf8');
    dit(/annonces\.stagnantes = st \? \{/.test(src) && /reste = Math\.max\(0, plafondJ - Math\.max\(loc\.length, base\.length\)\)/.test(src), 'J2 le fond borne N au reste du plafond du jour (local et base, le plus grand)');
  }
  // ── K : « l'ancienne est encore en ligne » seulement pour une ancienne NON vendue (garde de l'app `enLigneNonVendueRC`) ──
  {
    const F = monter();
    const comptes = new Map([['900', new Set(['900'])]]);
    const essai = async (vendus, echec) => ev(F, 'enLigneNonVendueExt')(echec ? { echec: true, vendus: new Set() } : { echec: false, vendus: new Set(vendus) }, comptes, '900');
    dit(/const enLigne = \(a\) => enLigneNonVendueExt\(vp, comptes, a\);/.test(fs.readFileSync(SRC, 'utf8')), 'K0 le robot juge « encore en ligne » par cette garde');
    const a = await essai([], false), b = await essai(['900'], false), c = await essai([], true);
    dit(a === true && b === false && c === null, 'K1 ancienne en ligne ⇒ dite ; PROUVÉE vendue ⇒ jamais « encore en ligne » ; ventes pas lues ⇒ pas su', { a, b, c });
  }
  // ── L : notifications de bureau discrètes (proposition 259) ──────────────────────────────────────────────
  {
    for (const on of [true, false]) {
      const F = monter({ lignes: { push_prefs: { discretes: on } }, notifications: true });
      const crees = [];
      F.ctx.chrome.notifications = { create: (id, o, cb) => { crees.push([id, o]); if (cb) cb(); } };
      await ev(F, 'creerNotifBureau')('vrm-ra-123', { type: 'basic', iconUrl: 'icon-128.png', title: 'acheteuse_7 a accepté', message: 'Offre de 45 € acceptée sur Nike Dunk 42', imageUrl: 'https://images1.vinted.net/x.jpg' });
      const o = crees[0] && crees[0][1];
      if (on) dit(o && o.title === 'Nouveau message' && o.message === 'Ouvre VRM pour voir le détail.' && !o.imageUrl && !/acheteuse|45|Nike/.test(JSON.stringify(o)), 'L1 réglage allumé (la main rendue par l’IA = un message, 29 déc.) : la sorte seule — ni pseudo, ni montant, ni titre, ni image', o);
      else dit(o && /acheteuse_7/.test(o.title) && /45 €/.test(o.message), 'L2 réglage éteint (défaut) : la notification entière, comme avant', o);
    }
    const src = fs.readFileSync(SRC, 'utf8');
    dit(!/chrome\.notifications\.create\('vrm-(?:ra|agent|garde|vc-mod)-/.test(src), 'L3 les notifications à pseudo ou montant (relance, agent, garde, Vestiaire) passent toutes par la règle discrète');
  }
  // ── M : SON lien de parrain (tout-faire 3.1) et « Écrire au support » (3.2) ──────────────────────────────
  {
    let rep = { status: 200, body: { ok: true, installe: true, code: 'ABCD2345' } };
    const F = monter({ vrm: async (e) => (e.mode === 'parrainage' ? rep : null) });
    const r1 = await ev(F, 'parrainLienExt')();
    rep = { status: 200, body: { ok: true, installe: true, code: 'abc' } }; const r2 = await ev(F, 'parrainLienExt')();
    rep = { status: 503, body: { ok: false } }; const r3 = await ev(F, 'parrainLienExt')();
    const g = F.j.vrmApi.filter((e) => e.mode === 'parrainage');
    dit(r1.ok && r1.lien === 'https://vrm.center/r/ABCD2345' && r2.ok && r2.lien === null && r3.ok === false && g.every((e) => e.methode === 'GET'), 'M1 le lien vrm.center/r/<code> seulement pour un code à SA forme ; lecture ratée ⇒ pas su (GET, sa session)', { r1, r2, r3 });
    const b = fs.readFileSync(path.join(R, 'vinted-sync-extension', 'vrm-badge.js'), 'utf8');
    dit(/data-aide6-support/.test(b) && /href="https:\/\/vrm\.center\/\?tab=settings&reglage=support"/.test(b) && /data-of8-mon-lien/.test(b), 'M2 « Écrire au support » dans l’aide, « Ton lien de parrain » dans la feuille des offres');
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-train-ext-19 : ${ok} verts, ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
