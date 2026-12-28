#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  EXCLURE UNE PERSONNE DES FAVORIS PAR SON PSEUDO (28 déc. 2026, lot exclus)
//  Julien : « Je veux que l'on puisse exclure des personnes aux favoris, en mettant le pseudo de la personne. »
//  La liste est celle des membres exclus (`vrm_crm_exclus`, une ligne par compte VRM, « tous mes comptes » ou « ce compte »).
//  Une entrée peut être un PSEUDO tapé (numéro pas encore vu) : il désigne la personne (sans casse, « @ » retiré) ; dès qu'un
//  favori le montre avec son numéro de membre, le numéro est posé et reste l'identité (un pseudo change, le numéro jamais).
//   X1  la règle (le bloc <exclusion-membre-regle> du VRAI background.js, exécuté) : pseudo, numéro, portée, pas su, résolution ;
//   X2  la route (`exclure` / `reintegrer` de api/_lib/ebay-crm.js) : un pseudo tapé s'enregistre, son numéro le complète
//       (une seule entrée), réintégrer par le pseudo le retire ;
//   X3  la VRAIE route des favoris (api/compte.js?mode=favoris, fausse base) :
//       a. l'aperçu : la personne exclue est « exclu », jamais cochable, hors de « à envoyer » ; son numéro est rendu à résoudre ;
//       b. un envoi À LA MAIN qui l'inclut (écran pas relu) : la réservation la retire (« exclu »), jamais réservée ;
//       c. déjà EN FILE puis exclue : retirée au tour suivant, rien ne lui part ;
//       d. une tâche d'AVANT (sans pseudo noté) : retrouvée par les favoris lus de ce compte ;
//       e. le MODE AUTO : jamais choisie, notée « exclu » ;
//   X4  le VRAI background.js : le message au geste (tâche qui porte le pseudo) ⇒ « ignore / exclu », aucune écriture ; un LOT
//       ne lui est jamais proposé (`lotsFavorisDe`) ;
//   X5  l'écran (src/favorisPilote/pilote.js, src/messages/favorisMessages.js) : « Exclu », pas « En file », pas cochable.
//  `--prouve` : chaque mutation rend l'audit rouge (copies, jamais le dépôt). `--avant=<dossier>` : juge un autre arbre (§6.1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process'), vm = require('vm');
const { pathToFileURL } = require('url');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const args = process.argv.slice(2);
const BG = 'vinted-sync-extension/background.js', REGLE = 'api/_lib/ebay-crm-regle.js';
const MUTATIONS = {
  'regle-sans-pseudo': [[REGLE, "  if (p && pseudosExclusPourCompte(liste, compte).has(p)) return true;\n", ''], [BG, "  if (p && pseudosExclusPourCompte(liste, compte).has(p)) return true;\n", '']],
  'normaliser-refuse-pseudo': [[REGLE, "if ((!id && !pseudo) || vus.has(k)) continue;", "if (!id || vus.has(k)) continue;"]],
  'route-sans-fusion': [['api/_lib/ebay-crm.js', "if ((id && !deja.id) || (pseudo && !deja.pseudo)) {", "if (false) {"]],
  'file-sans-pseudo': [['api/_lib/favoris-file.js', "||pseudosExclus instanceof Set&&pseudosExclus.size&&pseudosExclus.has(pseudoVinted(x.nom))", '']],
  'lancer-sans-nom': [['api/_lib/favoris.js', "return ps?{...t,nom:String(ps).slice(0,80)}:t;", "return t;"]],
  'suivant-sans-favoris-lus': [['api/_lib/favoris.js', "else for(const m of n)exclus.add(m);", "else void n;"]],
  'apercu-sans-exclu': [['api/_lib/favoris-carte.js', "if (ex === true) { nExclus++;", "if (false) { nExclus++;"]],
  'auto-sans-exclu': [['api/_lib/favoris.js', "if(membreVintedExclu(exAuto,uid,pr.cible.recipientId,pseudoFavori(pr.l))===true){sauts.push({...pr,raison:'exclu'});continue;}", '']],
  'geste-sans-pseudo': [[BG, "membreExclu(uid,body.recipientId,'favori',body&&body.nom)", "membreExclu(uid,body.recipientId,'favori')"]],
  'lot-sans-pseudo': [[BG, "if (ex !== false) break; ex = await membreExclu(uid, rcv, 'lot', ps);", "break;"]],
  'ecran-en-file': [['src/favorisPilote/pilote.js', "if (x.exclu === true && (etat === 'attente' || etat === 'choisir' || etat === 'pas')) etat = 'exclu';", '']],
};
if (args.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', timeout: 600000 });
    const rouge = r.status === 1 && /❌ X\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}${rouge ? '' : '\n' + String(r.stdout || '').split('\n').filter((l) => /❌|introuvable/.test(l)).slice(0, 4).join('\n')}`); if (!rouge) rate++;
  }
  console.log(rate ? `❌ --prouve : ${rate} mutation(s) pas attrapée(s)` : `✅ --prouve : ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations attrapées`);
  process.exit(rate ? 1 : 0);
}
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const avant = (args.find((a) => a.startsWith('--avant=')) || '').slice(8);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 600) : '')); } };

// ── La fausse base (la forme d'audit-favoris-tri-fond.cjs : projections, filtres, comparer-et-échanger) ──
const U = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', UIDR = '123';
const H = 3600000, MIN = 60000;
function lirChemin(v, expr) { for (const p of expr.split(/->>|->/).slice(1)) v = v == null ? undefined : (/^\d+$/.test(p) && Array.isArray(v) ? v[Number(p)] : v[p]); return v; }
function contient(a, b) { if (Array.isArray(b)) return Array.isArray(a) && b.every((x) => a.some((y) => contient(y, x))); if (b && typeof b === 'object') return a && typeof a === 'object' && Object.keys(b).every((k) => contient(a[k], b[k])); return a === b; }
function filtre(row, k, v) {
  if (['select', 'limit', 'order', 'on_conflict'].includes(k)) return true;
  const champ = k === 'id' || k === 'owner' ? row[k] : lirChemin(row.data, k);
  const texte = /->>/.test(k) ? (champ == null ? null : typeof champ === 'object' ? JSON.stringify(champ) : String(champ)) : champ;
  if (v.startsWith('eq.')) return String(texte) === v.slice(3);
  if (v.startsWith('in.(')) return v.slice(4, -1).split(',').includes(String(texte));
  if (v.startsWith('like.')) return require('./_like.cjs').likeRegex(v.slice(5)).test(String(texte));
  if (v.startsWith('cs.')) return contient(champ, JSON.parse(v.slice(3)));
  if (v === 'is.null') return champ == null;
  throw new Error('filtre inconnu ' + k + '=' + v);
}
function projette(row, select) {
  if (!select) return row; const out = {};
  for (const c of select.split(',')) { const m = /^(?:([A-Za-z_]\w*):)?(.+)$/.exec(c.trim()); const alias = m[1], expr = m[2];
    if (['id', 'owner', 'data'].includes(expr)) { out[alias || expr] = row[expr]; continue; }
    let v = lirChemin(row.data, expr); if (/->>[^>]*$/.test(expr) && v != null && typeof v !== 'string') v = typeof v === 'object' ? JSON.stringify(v) : String(v);
    out[alias || expr.split(/->>|->/).pop()] = v === undefined ? null : v; }
  return out;
}
function faireBase() {
  const lignes = new Map(); const json = (j, status = 200) => new Response(JSON.stringify(j), { status });
  const fetch = async (url, o = {}) => {
    const u = new URL(url);
    if (!/supabase\.co$/.test(u.hostname)) throw new Error('réseau inattendu ' + u.hostname);
    if (u.pathname.endsWith('/auth/v1/user')) return json({ id: U });
    if (u.pathname.endsWith('/rpc/vrm_acces')) return json({ obligatoire: false, proprietaire: false, acces: true, lecture: true });
    if (u.pathname.endsWith('/vinted_accounts')) return json([{ owner: U, vinted_user_id: UIDR }]);
    const service = o.headers && o.headers.apikey === 'sb_secret_banc', m = o.method || 'GET', params = [...u.searchParams.entries()];
    if (m === 'GET') { let rows = [...lignes.values()].filter((r) => params.every(([k, v]) => filtre(r, k, v))); if (!service) rows = rows.filter((r) => r.owner === U); const lim = Number(u.searchParams.get('limit')) || Infinity; return json(rows.slice(0, lim).map((r) => projette(r, u.searchParams.get('select')))); }
    if (!service) return json({}, 403);
    if (m === 'POST') { const [row] = JSON.parse(o.body); const k = row.owner + '|' + row.id; if (lignes.has(k)) return json({}, 409); lignes.set(k, structuredClone(row)); return new Response(null, { status: 201 }); }
    if (m === 'PATCH') { const rows = [...lignes.values()].filter((r) => params.every(([k, v]) => filtre(r, k, v))); for (const r of rows) r.data = JSON.parse(o.body).data; return json(rows.map((r) => ({ id: r.id }))); }
    return json({}, 405);
  };
  const poser = (id, data, owner = U) => lignes.set(owner + '|' + id, { owner, id, data: structuredClone(data) });
  const lire = (prefixe) => [...lignes.values()].filter((r) => r.id.startsWith(prefixe)).map((r) => r.data);
  return { fetch, poser, lignes, lire };
}
// Trois favoris : Jean_Dupont (301, article 401), Marie (302, 402), Paul (303, 403) — la personne PORTÉE par la notification.
const REGLAGES = { version: 1, envoisActifs: false, message: 'Bonjour {username} !', pourcentage: null, offreMode: null, offreValeur: null, arrondi: false, intervalleMinutes: 0, intervalleMaxMinutes: null };
const GENS = [['n1', 'Jean_Dupont', 301, 401], ['n2', 'Marie', 302, 402], ['n3', 'Paul', 303, 403]];
function monde(b, { maintenant, exclus = null, ordre = GENS }) {
  const notif = ([id, pseudo, user, item], i) => ({ id, user_id: Number(UIDR), body: `${pseudo} a ajouté ton article à ses favoris.`, link: `https://www.vinted.fr/items/${item}/want_it/new?offering_id=${user}`, created_at: new Date(maintenant - (i + 1) * MIN).toISOString() });
  b.poser(`harvest_${UIDR}_notifications`, { uid: UIDR, type: 'notifications', domain: 'www.vinted.fr', payload: { notifications: ordre.map(notif) } });
  b.poser(`vrm_favoris_reglages_${UIDR}`, REGLAGES);
  const items = ordre.map((g) => ({ id: g[3], title: 'Article ' + g[3], price: { amount: '40.0' }, is_closed: false, is_hidden: false, is_draft: false, is_reserved: false }));
  b.poser(`harvest_${UIDR}_listings`, { capturedAt: new Date(maintenant - H).toISOString(), payload: { pagination: { total_entries: items.length }, items } });
  b.poser('main', { vinted_offres_garde: { v: 1, at: maintenant - H, items: [], complet: true, manques: [], ambigus: 0 } });
  b.poser(`harvest_${UIDR}_inbox`, { capturedAt: new Date(maintenant - H).toISOString(), payload: { conversations: [] } });
  if (exclus) b.poser('vrm_crm_exclus', { version: 1, liste: exclus });
}
function appelant(handler) {
  return async (action, extra = {}) => {
    let code, body; const res = { setHeader() {}, status(v) { code = v; return this; }, json(v) { body = v; return this; }, end() { return this; } };
    const corps = JSON.stringify({ action, ...extra });
    const req = { method: 'POST', query: { uid: UIDR, mode: 'favoris' }, headers: { authorization: 'Bearer banc.session.jwt', 'content-type': 'application/json' }, body: JSON.parse(corps),
      on(ev, fn) { if (ev === 'data') fn(Buffer.from(corps)); if (ev === 'end') fn(); return this; }, [Symbol.asyncIterator]: async function* () { yield Buffer.from(corps); } };
    await handler(req, res); return { code, body };
  };
}
const fileDe = (b) => { const f = b.lire('favoris_file_')[0]; return f && f.groupes && f.groupes[U] ? f.groupes[U].jobs : []; };

(async () => {
  // Une COPIE de api/, src, du fond (les mutations s'y posent, jamais dans le dépôt).
  const SRC = avant ? path.resolve(avant) : RACINE;
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'excl-pseudo-'));
  fs.cpSync(path.join(SRC, 'api'), path.join(base, 'api'), { recursive: true });
  fs.cpSync(path.join(SRC, 'src'), path.join(base, 'src'), { recursive: true });
  fs.mkdirSync(path.join(base, 'vinted-sync-extension'));
  fs.copyFileSync(path.join(SRC, BG), path.join(base, BG));
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(base, 'package.json'));
  fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(base, 'node_modules'));
  process.on('exit', () => { try { fs.rmSync(base, { recursive: true, force: true }); } catch (_) {} });
  if (mut) {
    const M = MUTATIONS[mut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
    for (const [f, a, b] of M) { const p = path.join(base, f), s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('❌ X0 mutation introuvable : ' + mut + ' dans ' + f); process.exit(1); } fs.writeFileSync(p, s.split(a).join(b)); }
  }
  const imp = (f) => import(pathToFileURL(path.join(base, f)).href);
  const fond = path.join(base, BG);
  const ancienNow = Date.now;

  console.log('X1. La règle (le bloc du vrai background.js, exécuté)');
  try {
    const t = fs.readFileSync(fond, 'utf8'), DEB = '// <exclusion-membre-regle>', FIN = '// </exclusion-membre-regle>';
    const bloc = t.slice(t.indexOf(DEB), t.indexOf(FIN) + FIN.length);
    const r0 = fs.readFileSync(path.join(base, REGLE), 'utf8'); const blocR = r0.slice(r0.indexOf(DEB), r0.indexOf(FIN) + FIN.length);
    dit(bloc.length > 100 && bloc === blocR, 'X1 le bloc est le même dans la règle partagée et le fond (recopié par script)');
    const c0 = {}; vm.runInNewContext(bloc + '\n;globalThis.__f = { membreVintedExclu, resoudrePseudoExclu };', c0);
    const M = c0.__f;
    const L = [{ site: 'vinted', id: '', pseudo: 'jean_dupont' }, { site: 'vinted', id: '777', pseudo: 'marie' }, { site: 'vinted', id: '', pseudo: 'paul', compte: '111' }];
    dit(M.membreVintedExclu(L, '111', '301', 'Jean_Dupont') === true && M.membreVintedExclu(L, '111', '301', '  @JEAN_DUPONT ') === true, 'X1 un pseudo tapé exclut la personne (sans casse, espaces ni « @ »)');
    dit(M.membreVintedExclu(L, '111', '301', 'jean_dupont2') === false && M.membreVintedExclu(L, '111', '302', 'Lea') === false, 'X1 un autre pseudo n’est pas exclu (jamais une ressemblance)');
    dit(M.membreVintedExclu(L, '111', '777', 'nouveau_pseudo') === true, 'X1 le numéro connu reste l’identité : pseudo changé ⇒ toujours exclu');
    dit(M.membreVintedExclu(L, '111', '303', 'Paul') === true && M.membreVintedExclu(L, '222', '303', 'Paul') === false, 'X1 « ce compte » : le pseudo n’est exclu que sur CE compte');
    dit(M.membreVintedExclu(null, '111', '301', 'Jean_Dupont') === null && M.membreVintedExclu(L, '111', '', 'quelquun') === null, 'X1 liste pas lue, ou ni numéro ni pseudo exclu lisible ⇒ null (l’automatisme s’abstient)');
    const L2 = M.resoudrePseudoExclu(L, 'JEAN_DUPONT', '301');
    dit(Array.isArray(L2) && L2[0].id === '301' && M.resoudrePseudoExclu(L2, 'jean_dupont', '999') === null, 'X1 le numéro vu avec le pseudo est posé une fois, jamais remplacé');
    const R = await imp(REGLE);
    const n = R.normaliserExclus({ liste: [{ site: 'vinted', pseudo: 'Jean_Dupont' }, { site: 'vinted', pseudo: '@jean_dupont' }, { site: 'vinted', id: 'pas un numéro' }, { site: 'vinted', pseudo: 'a b' }] }).liste;
    dit(n.length === 1 && n[0].pseudo === 'jean_dupont' && n[0].id === '', 'X1 la liste garde un pseudo seul (une fois), refuse un texte illisible', n);
  } catch (e) { dit(false, 'X1 exception', e && e.stack); }

  console.log('X2. La route : exclure / réintégrer par pseudo');
  try {
    const { creerCrmEbay } = await imp('api/_lib/ebay-crm.js');
    let ligne = null;
    const crm = creerCrmEbay({ fetcher: async () => ({ ok: false }), accessToken: async () => null, tradingCall: async () => null, apiOrigin: '', lireCommandes: async () => [],
      lireDonnee: async () => ligne, modifierDonnee: async (id, o, fn) => { const v = fn(ligne); if (v !== undefined) ligne = v; return true; } });
    const r1 = await crm.exclure({ site: 'vinted', id: 'Jean_Dupont', confirme: true }, 'o1');
    const l1 = (ligne && ligne.liste) || [];
    dit(r1.status !== 400 && l1.length === 1 && l1[0].pseudo === 'jean_dupont' && !l1[0].id, 'X2 un pseudo tapé s’enregistre (numéro pas encore vu)', l1);
    await crm.exclure({ site: 'vinted', id: '301', pseudo: 'jean_dupont', confirme: true }, 'o1');
    const l2 = (ligne && ligne.liste) || [];
    dit(l2.length === 1 && l2[0].id === '301' && l2[0].pseudo === 'jean_dupont', 'X2 son numéro vu dans un favori complète la MÊME entrée (aucun doublon)', l2);
    await crm.exclure({ site: 'vinted', id: 'https://www.vinted.fr/member/555-paul_x', portee: '111', confirme: true }, 'o1');
    const l3 = (ligne && ligne.liste) || [];
    dit(l3.some((e) => e.id === '555' && e.pseudo === 'paul_x' && e.compte === '111'), 'X2 un lien de profil collé donne le numéro ET le pseudo', l3);
    await crm.reintegrer({ site: 'vinted', pseudo: 'jean_dupont' }, 'o1');
    const l4 = (ligne && ligne.liste) || [];
    dit(l4.length === 1 && l4[0].id === '555', 'X2 réintégrer par le pseudo retire l’entrée', l4);
    const bad = await crm.exclure({ site: 'vinted', id: 'a b c', confirme: true }, 'o1');
    dit(bad.status === 400, 'X2 un texte qui n’est ni pseudo ni lien est refusé, rien n’est écrit', bad.status);
  } catch (e) { dit(false, 'X2 exception', e && e.stack); }

  console.log('X3. La vraie route des favoris (aperçu, à la main, en file, tâche d’avant, mode auto)');
  const { default: handler } = await imp('api/compte.js');
  const T0 = Date.parse('2026-12-28T13:00:00Z');
  const EXCL_PSEUDO = [{ site: 'vinted', id: '', pseudo: 'jean_dupont', note: '', le: T0 }];
  try {
    Date.now = () => T0;
    // a. l'aperçu
    let b = faireBase(); global.fetch = b.fetch; let call = appelant(handler);
    monde(b, { maintenant: T0, exclus: EXCL_PSEUDO });
    const a = await call('apercu');
    const ap = a.body && a.body.apercu, tous = ap && Array.isArray(ap.tous) ? ap.tous : [];
    const jean = tous.find((x) => x.id === 'n1'), marie = tous.find((x) => x.id === 'n2');
    dit(a.code === 200 && jean && jean.exclu === true && jean.cochable === false && marie && marie.cochable === true, 'X3a aperçu : Jean_Dupont « exclu », jamais cochable ; Marie reste cochable', { code: a.code, jean, marie: marie && marie.cochable });
    dit(ap && ap.total === 2 && Array.isArray(ap.selection) && !ap.selection.includes('n1') && ap.exclus === 1, 'X3a … hors de « à envoyer » (2 sur 3), compté à part', ap && { total: ap.total, selection: ap.selection, exclus: ap.exclus });
    dit(ap && Array.isArray(ap.resoudre) && ap.resoudre.some((r) => r.pseudo === 'jean_dupont' && r.id === '301'), 'X3a son numéro (porté par SA notification) est rendu pour être posé sur l’entrée', ap && ap.resoudre);

    // b. à la main, une sélection qui l'inclut (un écran pas relu)
    const lance = await call('lancer', { selection: ['n1', 'n2', 'n3'], reglages: REGLAGES });
    const s1 = await call('suivant', {});
    const jobs = fileDe(b), jj = jobs.find((j) => j.recipientId === '301');
    dit(lance.code === 200 && jj && jj.nom === 'Jean_Dupont', 'X3b le lancement note le pseudo du favori sur sa tâche', { code: lance.code, b: lance.body && lance.body.message, jj });
    dit(jj && jj.etat === 'annule' && jj.raison === 'exclu', 'X3b la réservation la retire de la file (« exclu »)', jj);
    const t1 = s1.body && s1.body.travail;
    dit(s1.code === 200 && t1 && t1.recipientId !== '301', 'X3b la tâche réservée est celle d’un autre : rien ne lui part', { code: s1.code, t1 });

    // c. déjà en file, puis exclue
    b = faireBase(); global.fetch = b.fetch; call = appelant(handler);
    monde(b, { maintenant: T0, exclus: [] });
    await call('lancer', { selection: ['n1', 'n2', 'n3'], reglages: REGLAGES });
    const avantEx = fileDe(b).find((j) => j.recipientId === '301');
    b.poser('vrm_crm_exclus', { version: 1, liste: EXCL_PSEUDO });   // SON geste, enregistré par la route (X2)
    const s2 = await call('suivant', {});
    const apres = fileDe(b).find((j) => j.recipientId === '301');
    dit(avantEx && avantEx.etat === 'attente' && apres && apres.etat === 'annule' && apres.raison === 'exclu' && !(s2.body && s2.body.travail && s2.body.travail.recipientId === '301'), 'X3c déjà en file puis exclue : retirée au tour suivant, jamais réservée', { avant: avantEx && avantEx.etat, apres });

    // d. une tâche d'avant, sans pseudo noté : retrouvée par les favoris lus de CE compte
    b = faireBase(); global.fetch = b.fetch; call = appelant(handler);
    monde(b, { maintenant: T0, exclus: [] });
    await call('lancer', { selection: ['n1', 'n2', 'n3'], reglages: REGLAGES });
    for (const r of b.lignes.values()) if (r.id.startsWith('favoris_file_')) for (const j of r.data.groupes[U].jobs) delete j.nom;
    b.poser('vrm_crm_exclus', { version: 1, liste: EXCL_PSEUDO });
    await call('suivant', {});
    const vieux = fileDe(b).find((j) => j.recipientId === '301');
    dit(vieux && vieux.etat === 'annule' && vieux.raison === 'exclu', 'X3d une tâche d’avant (sans pseudo) : retrouvée par la notification qui porte ce pseudo et son numéro', vieux);

    // d'. en file, puis sa notification sort de la cloche relue (plus de favori lu qui porte son numéro) : le pseudo noté suffit
    b = faireBase(); global.fetch = b.fetch; call = appelant(handler);
    monde(b, { maintenant: T0, exclus: [] });
    await call('lancer', { selection: ['n1', 'n2', 'n3'], reglages: REGLAGES });
    monde(b, { maintenant: T0, exclus: EXCL_PSEUDO, ordre: GENS.slice(1) });
    await call('suivant', {});
    const sorti = fileDe(b).find((j) => j.recipientId === '301');
    dit(sorti && sorti.etat === 'annule' && sorti.raison === 'exclu', 'X3d’ sa notification n’est plus lue : le pseudo noté sur la tâche suffit à la retirer', sorti);

    // e. le mode auto : Jean_Dupont est le favori le plus récent
    b = faireBase(); global.fetch = b.fetch; call = appelant(handler);
    let horloge = T0; Date.now = () => horloge;
    await call('auto_regler', { reglages: { actif: true, attenteMin: 10, attenteMax: 60, heureDebut: 0, heureFin: 24, jours: [1, 2, 3, 4, 5, 6, 7], parJour: 30, parHeure: 12 }, confirme: true });
    horloge = T0 + 3 * H;
    monde(b, { maintenant: horloge, exclus: EXCL_PSEUDO });
    const choisis = [];
    for (let k = 0; k < 4; k++) {
      const t = await call('auto', { extension: { disponible: true } });
      for (const j of fileDe(b)) if (j.auto && !choisis.includes(j.recipientId)) choisis.push(j.recipientId);
      const s = await call('suivant', {}); const tr = s.body && s.body.travail;
      if (tr && tr.jeton) await call('terminer', { jeton: tr.jeton, resultat: 'envoye', ecrits: 2 });
      horloge += 10 * MIN; void t;
    }
    const f = b.lire('favoris_file_')[0], journal = f && f.groupes && f.groupes[U] && f.groupes[U].auto ? f.groupes[U].auto.journal || [] : [];
    dit(choisis.length >= 1 && !choisis.includes('301'), 'X3e mode auto : Jean_Dupont n’est jamais choisi (les autres le sont)', choisis);
    dit(journal.some((x) => x.notificationId === 'n1' && x.raison === 'exclu'), 'X3e … il est noté « exclu » au journal (vu, dit, jamais lâché en silence)', journal.slice(0, 6));
  } catch (e) { dit(false, 'X3 exception', e && e.stack); } finally { Date.now = ancienNow; }

  console.log('X4. Le vrai background.js : le message au geste, les lots');
  try {
    const UID = '111';
    const fav = async (exclus, nom) => {
      const L4 = {}; if (exclus) L4.vrm_crm_exclus = { v: 1, liste: exclus };
      const Fd = faireFond({ src: fond, lignes: L4, connecte: UID, vrm: (req) => (req.mode === 'favoris' ? { status: 200, body: { ok: true, uid: UID, travail: { itemId: '7003', recipientId: '555', nom, initiator: 'favourite_item_notification', message: 'Bonjour !' } } } : { status: 200, body: { ok: true } }) });
      const c = Fd.ctx; c.gardeStricte = async () => null; c.bleamCompte = async () => null;
      let r = null; try { r = await c.executerMessageFavori(UID, { vinted_user_id: UID, domain: 'www.vinted.fr' }, { jeton: '11111111-2222-3333-4444-555555555555', itemId: '7003', recipientId: '555', nom, initiator: 'favourite_item_notification', message: 'Bonjour !' }); } catch (e) { r = { err: e.message }; }
      return { r, ecrits: Fd.j.vinted.filter((v) => v.methode !== 'GET').length };
    };
    const z1 = await fav(EXCL_PSEUDO, 'Jean_Dupont'), z2 = await fav(EXCL_PSEUDO, 'Marie');
    dit(z1.r && z1.r.json && z1.r.json.resultat === 'ignore' && z1.r.json.raison === 'exclu' && z1.ecrits === 0, 'X4 au geste : la tâche porte un pseudo exclu ⇒ « ignore / exclu », aucune écriture chez Vinted', z1.r && z1.r.json);
    dit(!(z2.r && z2.r.json && /exclu/.test(String(z2.r.json.raison || ''))), 'X4 (témoin) un autre pseudo : pas écarté par l’exclusion', z2.r && z2.r.json);
    const ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton', username: 'shop_un' };
    const lots = async (exclus) => {
      const f = faireFond({ src: fond, lignes: { vrm_crm_exclus: { v: 1, liste: exclus } }, connecte: UID, comptes: [ACC] });
      const c = f.ctx;
      const tous = [{ id: 'n1', itemId: '5001', rcv: '501', pseudo: 'Jean_Dupont', prix: 40 }, { id: 'n2', itemId: '5002', rcv: '501', pseudo: 'Jean_Dupont', prix: 50 },
        { id: 'n3', itemId: '5003', rcv: '502', pseudo: 'Marie', prix: 30 }, { id: 'n4', itemId: '5004', rcv: '502', pseudo: 'Marie', prix: 35 }];
      c.apercuCarteFrais = async () => ({ ok: true, apercu: { tous } });
      c.liensFavorisNotif = async () => new Map(tous.map((x) => [x.id, 'https://www.vinted.fr/x']));
      c.destinataireDeFavori = (x) => (tous.find((y) => y.id === x.id) || {}).rcv || '';
      c.lienFavoriProfond = () => null; c.pageFavoriNative = () => null;
      c.offreAutoReglages = async () => ({ mins: { 5001: 30, 5002: 35, 5003: 20, 5004: 20 }, achats: {} });
      c.bleamCompte = async () => ({ lotFavoris: { taux: 10 } });
      c.interfaceVinted = async () => ({ ok: true, conv: 'c1' }); c.gardeStricte = async () => null; c.gardePrixEcriture = async () => ({ ok: true });
      const L = await c.lotsFavorisDe(UID);
      const env = await c.envoyerLotFavori({ uid: UID }, { items: ['5001', '5002'], prix: 81, confirme: true }, '501');
      return { rec: (L && L.lots || []).map((g) => g.receiver).sort(), ok: L && L.ok, env };
    };
    const y1 = await lots(EXCL_PSEUDO), y2 = await lots([]);
    dit(y1.ok && JSON.stringify(y1.rec) === '["502"]' && JSON.stringify(y2.rec) === '["501","502"]', 'X4 lots : la personne au pseudo exclu n’entre dans aucun lot (témoin : elle y entre sans exclusion)', { y1: y1.rec, y2: y2.rec });
    dit(y1.env && y1.env.ok === false, 'X4 … et un lot envoyé vers elle ne part pas', y1.env);
  } catch (e) { dit(false, 'X4 exception', e && e.stack); }

  console.log('X5. L’écran : « Exclu », pas « En file », pas cochable');
  try {
    const P = await imp('src/favorisPilote/pilote.js'), FM = await imp('src/messages/favorisMessages.js');
    const apercu = { tous: [{ id: 'n1', itemId: '401', pseudo: 'Jean_Dupont', exclu: true, cochable: false, envoi: 'en_cours', date: new Date(T0).toISOString() }, { id: 'n2', itemId: '402', pseudo: 'Marie', cochable: true, envoi: 'a_envoyer', date: new Date(T0 - MIN).toISOString() }] };
    const vue = { active: true, lot: 'L1', jobs: [{ notificationId: 'n1', itemId: '401', recipientId: '301', etat: 'attente', lot: 'L1' }] };
    const v = P.vuePilote({ apercu, vue, presences: [], uid: UIDR, porte: { ok: true }, maintenant: T0 });
    const r1 = (v.lignes || []).find((x) => x.id === 'n1'), r2 = (v.lignes || []).find((x) => x.id === 'n2');
    dit(r1 && r1.etat === 'exclu' && r1.cochable === false && r2 && r2.etat === 'choisir', 'X5 une tâche en file d’une personne exclue se dit « exclu », jamais « en file »', { r1, r2: r2 && r2.etat });
    const S = FM.sectionsFavoris(v.lignes || []);
    dit(S.nouveaux.some((x) => x.id === 'n1') && S.cochables === 1, 'X5 Messages → Favoris : on la voit (« Exclu »), elle ne compte pas dans « à envoyer »', { n: S.nouveaux.map((x) => [x.id, x.etat]), c: S.cochables });
    const fr = (await imp('src/i18n/langues/fr/messagesFavoris.js')).default, fc = (await imp('src/i18n/langues/fr/favorisCentre.js')).default;
    dit(fr['mf.etat.exclu'] === 'Exclu' && fc['fc.msg.exclu'] === 'Exclu', 'X5 le libellé est « Exclu » (tr, 5 langues : audit-traduction)');
  } catch (e) { dit(false, 'X5 exception', e && e.stack); }

  console.log(ko ? `❌ audit-exclusion-pseudo : ${ko} rouge(s), ${ok} vert(s)` : `✅ audit-exclusion-pseudo : ${ok} vert(s), 0 rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
