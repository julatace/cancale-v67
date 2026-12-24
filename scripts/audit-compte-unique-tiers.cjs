#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
// AUDIT : UN COMPTE VINTED = UN COMPTE VRM, AUSSI POUR KOPS / V-TOOLS / SOUK (24 déc. 2026, compte-unique-tiers)
//   node scripts/audit-compte-unique-tiers.cjs            (les contrôles)
//   node scripts/audit-compte-unique-tiers.cjs --prouve   (chaque règle réaffaiblie dans une COPIE ⇒ ROUGE)
//   AUDIT_RACINE=<arbre> node scripts/audit-compte-unique-tiers.cjs   (juger un autre arbre, p. ex. le train d'avant)
// ═════════════════════════════════════════════════════════════════════════════
// Julien (23 déc., 17 h 00) : « un compte Vinted par compte VRM ». La porte des gestes le tenait (audit-compte-vinted-unique) ;
// les lignes lues chez un outil tiers (Kops, V-Tools, Souk) n'étaient confrontées à rien. EXÉCUTE le VRAI handler
// api/compte.js (`POST ?mode=lignes-tiers`, CLAUDE.md §4.10) — session, accès, offre, registre, écriture — sur une fausse
// base à la forme PostgREST (aucune donnée réelle, dépôt PUBLIC) :
//   K1 un compte Vinted relié à UN AUTRE compte VRM, nommé par son identifiant ou par son pseudo (carte de l'outil) : retiré
//      de la ligne avant l'écriture ; le reste s'écrit ; le refus est DIT (réponse : raison, phrase, geste) et NOTÉ dans SES
//      lignes (`vrm_vinted_litige_{id}`, la carte de l'app) ; jamais l'autre propriétaire ;
//   K2 un pseudo seul, rattaché par le LOGIN exact du registre : la conversation retirée, le compte recalculé ; une ligne
//      qui n'est QUE ce compte n'est pas écrite ; un login voisin (casse, « _ » joker) ne refuse rien ;
//   K3 le vrai propriétaire écrit tout ; un compte neuf (relié à personne) passe ;
//   K4 registre muet : abonnement obligatoire ⇒ 503, RIEN d'écrit ; avant l'ouverture des paiements, rien ne change ;
//   K5 offre sans Kops ⇒ le refus de la porte (`kops`), rien d'écrit ; la ligne d'un AUTRE compte VRM ⇒ refusée ;
//   K6 un litige déjà noté n'est pas réécrit (une carte masquée ne revient pas à chaque capture) ;
//   K7 LA RÈGLE EST UNE : la route appelle `decisionServeur` (aucune comparaison de propriétaire recopiée) ;
//      `--prouve` réaffaiblit `verdictCompteVinted` ⇒ cet audit ET la porte des gestes rougissent.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const RACINE_DEPOT = path.resolve(__dirname, '..');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : RACINE_DEPOT;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d !== undefined && !c ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String(e && e.stack || e).split('\n').slice(0, 3).join(' ')); } };

const F_OFFRES = 'api/_lib/offres-serveur.js', F_TIERS = 'api/_lib/tiers-comptes.js';
const MUTATIONS = [
  ['la règle dit toujours « libre »', F_OFFRES, "export const verdictCompteVinted = (owner, chez) => (chez === undefined ? undefined : (chez && chez !== String(owner) ? 'autre' : 'libre'));", "export const verdictCompteVinted = (owner, chez) => (chez === undefined ? undefined : 'libre');"],
  ['le pseudo jamais rattaché au registre', F_TIERS, '    if (!idsDuLogin.has(k)) idsDuLogin.set(k, await lireLogin(ref.pseudo));', '    if (!idsDuLogin.has(k)) idsDuLogin.set(k, []);'],
  ['le pseudo d’un compte refusé gardé', F_TIERS, '  const pseudosAutres = new Set(autres.flatMap((v) => [...(pseudoDe.get(v) || [])]));', '  const pseudosAutres = new Set();'],
  ['rien retiré avant l’écriture', F_TIERS, '    const data = autres.length ? ligneSans(r.lt.famille, r.data, estRefuse) : r.data;', '    const data = r.data;'],
  ['refus jamais noté', F_TIERS, "    try { await ecrireLignes(comptesRefuses.map(", "    if (false) try { await ecrireLignes(comptesRefuses.map("],
  ['litige réécrit à chaque capture', F_TIERS, "source: outil, ...(c.pseudo ? { pseudo: c.pseudo } : {}) } })), true);", "source: outil, ...(c.pseudo ? { pseudo: c.pseudo } : {}) } })), false);"],
  ['login muet ⇒ permis', F_TIERS, "    if (ids === undefined) { if (acc && acc.obligatoire === true && !acc.proprietaire) return repondre(503, { ok: false, raison: 'pas-su', rien: true }); continue; }", '    if (ids === undefined) continue;'],
  ['ligne d’un autre compte VRM acceptée', F_TIERS, '    if (!lt || lt.owner !== String(u.id) || !objet(l.data))', '    if (!lt || !objet(l.data))'],
];
if (process.argv.includes('--prouve')) {
  const copier = (dest) => { for (const d of ['api', 'src', 'public']) fs.cpSync(path.join(RACINE_DEPOT, d), path.join(dest, d), { recursive: true }); fs.copyFileSync(path.join(RACINE_DEPOT, 'package.json'), path.join(dest, 'package.json')); try { fs.symlinkSync(path.join(RACINE_DEPOT, 'node_modules'), path.join(dest, 'node_modules')); } catch (_) {} };
  const lancer = (dest, script = __filename) => { try { execFileSync(process.execPath, [script], { env: { ...process.env, AUDIT_RACINE: dest }, stdio: 'pipe', timeout: 120000 }); return 0; } catch (e) { return String(e.stdout || '').split('\n').filter((l) => l.startsWith('❌')); } };
  const temoin = fs.mkdtempSync(path.join(os.tmpdir(), 'cut-')); copier(temoin);
  const t = lancer(temoin); console.log((t === 0 ? '✅' : '❌') + ' témoin : la copie non mutée est verte' + (t === 0 ? '' : '\n      ' + t.slice(0, 3).join('\n      '))); fs.rmSync(temoin, { recursive: true, force: true });
  let n = 0;
  for (const [nom, fichier, avant, apres] of MUTATIONS) {
    const dest = fs.mkdtempSync(path.join(os.tmpdir(), 'cut-mut-')); copier(dest);
    const f = path.join(dest, fichier), src = fs.readFileSync(f, 'utf8');
    if (!src.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte visé introuvable`); fs.rmSync(dest, { recursive: true, force: true }); continue; }
    fs.writeFileSync(f, src.replace(avant, apres));
    const r = lancer(dest);
    // La règle une : la MÊME mutation rougit aussi la porte des gestes.
    const r2 = fichier === F_OFFRES ? lancer(dest, path.join(RACINE_DEPOT, 'scripts', 'audit-compte-vinted-unique.cjs')) : 1;
    if (r !== 0 && r2 !== 0) { n++; console.log(`✅ mutation « ${nom} » → ${r.length} rouge(s)${fichier === F_OFFRES ? ` ici, ${r2.length} à la porte des gestes` : ''}\n      ${r[0] || ''}`); }
    else console.log(`❌ mutation « ${nom} » : ${r === 0 ? 'cet audit reste VERT' : 'la porte des gestes reste VERTE'}`);
    fs.rmSync(dest, { recursive: true, force: true });
  }
  console.log(`\n${n}/${MUTATIONS.length} mutations attrapées.`);
  process.exit(t === 0 && n === MUTATIONS.length ? 0 : 1);
}

// ── Le monde INVENTÉ ─────────────────────────────────────────────────────────
process.env.SUPABASE_SERVICE_KEY = 'sb_secret_banc_cut';
process.env.SUPABASE_URL = 'https://banc.supabase.test';
const id = (n) => `${String(n).padStart(8, '0')}-0000-4000-8000-000000000000`;
const A = id(21), B = id(22);
const VA = '7001', VB = '7002', VNEUF = '7003';
const JETONS = { 'aa.bb.A': A, 'aa.bb.B': B };
let base;
const remise = () => {
  base = {
    vinted: { [VA]: { owner: A, login: 'loginA' }, [VB]: { owner: B, login: 'loginB' } },
    abonnements: { [B]: actif(), [A]: actif() }, acces: { obligatoire: true }, app: {}, ecritures: [], pannes: {}, appels: [],
  };
};
const actif = () => ({ statut: 'active', fin_periode: new Date(Date.now() + 20 * 86400e3).toISOString(), plan: 'pro' });
const rep = (o, s = 200) => new Response(typeof o === 'string' ? o : JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json' } });
const corpsDe = (o) => { try { return JSON.parse(String(o.body || '')); } catch (_) { return null; } };
const entete = (o, k) => { const h = (o && o.headers) || {}; for (const [n, v] of Object.entries(h)) if (n.toLowerCase() === k) return String(v); return ''; };
global.fetch = async (url, o = {}) => {
  const brut = String(url), u = decodeURIComponent(brut), m = (o.method || 'GET').toUpperCase();
  base.appels.push(m + ' ' + u);
  if (u.endsWith('/auth/v1/user')) { const t = entete(o, 'authorization').replace(/^Bearer /, ''); return JETONS[t] ? rep({ id: JETONS[t], email: 'banc@exemple.test' }) : rep({}, 401); }
  if (u.includes('/rest/v1/rpc/vrm_acces')) return rep({ acces: true, obligatoire: base.acces.obligatoire, proprietaire: false });
  const owner = (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1];
  if (u.includes('/rest/v1/abonnements')) return rep(owner && base.abonnements[owner] ? [base.abonnements[owner]] : []);
  if (u.includes('/rest/v1/essais_sans_carte') || u.includes('/rest/v1/essais_gratuits')) return rep([]);
  if (u.includes('/rest/v1/vinted_accounts')) {
    if (base.pannes.vinted) return rep('<html>522</html>', 522);
    const v = (/vinted_user_id=eq\.(\d+)/.exec(u) || [])[1];
    if (v) return rep(base.vinted[v] ? [{ owner: base.vinted[v].owner }] : []);
    const l = (/login=eq\.([^&]+)/.exec(u) || [])[1];
    // `eq.` : égalité EXACTE (casse comprise, « _ » n'est pas un joker) — comme PostgREST.
    if (l != null && base.pannes.login) return rep('<html>522</html>', 522);
    if (l != null) return rep(Object.entries(base.vinted).filter(([, x]) => x.login === l).map(([k]) => ({ vinted_user_id: k })));
    return rep(Object.entries(base.vinted).filter(([, x]) => x.owner === owner).map(([k]) => ({ vinted_user_id: k })));
  }
  if (u.includes('/rest/v1/rpc/vrm_ecritures_prendre')) return rep(1);
  if (u.includes('/rest/v1/rpc/')) return rep(null, 404);
  if (u.includes('/rest/v1/app_data') && m === 'POST') {
    if (entete(o, 'apikey') !== 'sb_secret_banc_cut' && !/sb_secret_banc_cut/.test(entete(o, 'authorization'))) return rep({ message: 'RLS' }, 403);
    const lignes = corpsDe(o); const ignorer = /resolution=ignore-duplicates/.test(entete(o, 'prefer'));
    for (const l of lignes) { const k = l.owner + '|' + l.id; base.ecritures.push(k); if (ignorer && base.app[k]) continue; base.app[k] = l.data; }
    return rep('', 201);
  }
  return rep([], 404);
};
const faireRes = () => { const r = { code: null, corps: null }; r.status = (n) => { r.code = n; return r; }; r.json = (x) => { r.corps = x; return r; }; r.setHeader = () => {}; r.end = () => r; return r; };
const requete = (jeton, corps) => { const buf = Buffer.from(JSON.stringify(corps), 'utf8'); return { method: 'POST', query: { mode: 'lignes-tiers' }, headers: { authorization: 'Bearer ' + jeton, 'content-type': 'application/json' }, async *[Symbol.asyncIterator]() { yield buf; } }; };

const achats = (owner) => ({
  id: `harvest_${owner}_achats_tiers_t3`,
  data: {
    type: 'achats_tiers', outil: 'kops', v: 1,
    comptes: { ['id:' + VA]: { id: VA, pseudo: 'kopsA' }, ['id:' + VB]: { id: VB, pseudo: 'kopsB' }, 'p:inconnu': { id: '', pseudo: 'inconnu' } },
    achats: {
      'tx:111111': { cle: 'tx:111111', tx: '111111', compteId: VA, compte: 'kopsA', titre: 'chez A (identifiant)' },
      'tx:222222': { cle: 'tx:222222', tx: '222222', compte: 'kopsA', titre: 'chez A (pseudo de la carte de l’outil)' },
      'tx:333333': { cle: 'tx:333333', tx: '333333', compteId: VB, compte: 'kopsB', titre: 'chez B' },
      'tx:444444': { cle: 'tx:444444', tx: '444444', titre: 'aucun compte nommé' },
      // Un pseudo que la carte des comptes ne donne pas, mais qu'un achat porte À CÔTÉ de l'identifiant de A.
      'tx:666666': { cle: 'tx:666666', tx: '666666', compteId: VA, compte: 'aliasA', titre: 'chez A (identifiant + autre pseudo)' },
      'tx:777777': { cle: 'tx:777777', tx: '777777', compte: 'aliasA', titre: 'chez A (cet autre pseudo seul)' },
    },
    ecartes: {}, inconnues: {}, ailleurs: {},
  },
});
const messages = (owner) => ({
  id: `harvest_${owner}_messages_tiers_t2`,
  data: { type: 'messages_tiers', outil: 'vtools', v: 1, n: 4, conversations: {
    '9000001': { id: '9000001', compte: 'loginA', autre: 'x1' },
    '9000002': { id: '9000002', compte: 'loginB', autre: 'x2' },
    '9000003': { id: '9000003', compte: 'LOGINA', autre: 'x3' },     // casse différente : PAS le login de A (égalité exacte)
    '9000004': { id: '9000004', compte: 'login_', autre: 'x4' },     // « _ » n'est pas un joker
  } },
});
const conv = (owner) => ({ id: `harvest_${owner}_convtiers_t2_9000001`, data: { conv: '9000001', compte: 'loginA', statut: 'Livrée' } });

(async () => {
  let compte;
  try { compte = (await import('file://' + path.join(RACINE, 'api', 'compte.js'))).default; }
  catch (e) { dit(false, 'api/compte.js se charge', e.message); console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }
  const appel = async (jeton, lignes) => { const r = faireRes(); await compte(requete(jeton, { lignes }), r); return r; };
  const ecrite = (owner, idl) => base.app[owner + '|' + idl];

  await essaie('K1', async () => {
    remise();
    const l = achats(B);
    const r = await appel('aa.bb.B', [l]);
    dit(r.code === 200 && r.corps && r.corps.ok === true, 'K1 la route répond (200) pour un vendeur Tout VRM', { code: r.code, corps: r.corps });
    const d = ecrite(B, l.id);
    dit(!!d, 'K1 la ligne de Kops est écrite (ce qui est à lui)', Object.keys(base.app));
    dit(d && !d.comptes['id:' + VA] && !!d.comptes['id:' + VB] && !!d.comptes['p:inconnu'], 'K1 le compte de A est retiré de la carte des comptes ; le sien et l’inconnu restent', d && Object.keys(d.comptes));
    dit(d && !d.achats['tx:111111'] && !d.achats['tx:222222'], 'K1 ses achats retirés, par identifiant ET par pseudo de la carte de l’outil', d && Object.keys(d.achats));
    dit(d && !d.achats['tx:666666'] && !d.achats['tx:777777'], 'K1 … et par un pseudo que l’outil a écrit à côté de son identifiant', d && Object.keys(d.achats));
    dit(d && !!d.achats['tx:333333'] && !!d.achats['tx:444444'], 'K1 les achats de son compte et l’achat sans compte restent', d && Object.keys(d.achats));
    const cr = (r.corps && r.corps.comptesRefuses) || [];
    dit(cr.length === 1 && cr[0].id === VA && cr[0].raison === 'compte-autre' && cr[0].pseudo === 'kopsA', 'K1 le refus est DIT : quel compte, `compte-autre`', cr);
    dit(cr[0] && /déjà relié à un autre compte VRM/.test(cr[0].message || '') && /support/.test(cr[0].message || ''), 'K1 … avec la phrase de la porte et le geste (écrire au support)', cr[0] && cr[0].message);
    const lit = ecrite(B, 'vrm_vinted_litige_' + VA);
    dit(!!lit && lit.vinted_user_id === VA && lit.source === 'kops' && lit.pseudo === 'kopsA' && !!Date.parse(lit.at), 'K1 le refus est NOTÉ dans SES lignes (la carte « déjà relié » de l’app)', lit);
    const tout = JSON.stringify({ c: r.corps, app: Object.entries(base.app).filter(([k]) => k.startsWith(B)) });
    dit(!tout.includes(A), 'K1 ni la réponse ni ses lignes ne portent le compte VRM de l’autre', '');
    dit(!Object.keys(base.app).some((k) => k.startsWith(A + '|')), 'K1 rien n’est écrit chez l’autre compte VRM');
  });

  await essaie('K2', async () => {
    remise();
    const lm = messages(B), lc = conv(B);
    const r = await appel('aa.bb.B', [lm, lc]);
    const d = ecrite(B, lm.id);
    dit(r.code === 200 && d && !d.conversations['9000001'], 'K2 pseudo seul, rattaché au LOGIN exact du registre : la conversation retirée', { code: r.code, c: d && Object.keys(d.conversations) });
    dit(d && !!d.conversations['9000002'] && !!d.conversations['9000003'] && !!d.conversations['9000004'], 'K2 la sienne reste ; un login de casse voisine ou « login_ » ne refuse rien (égalité exacte)', d && Object.keys(d.conversations));
    dit(d && d.n === 3, 'K2 le nombre de conversations recalculé', d && d.n);
    dit(!ecrite(B, lc.id) && r.corps.refusees.includes(lc.id) && r.corps.raisons[lc.id] === 'compte-autre', 'K2 une ligne qui n’est QUE ce compte (sa conversation) n’est pas écrite, et c’est dit', r.corps);
    dit((r.corps.comptesRefuses || []).some((c) => c.id === VA && c.pseudo === 'loginA') && !!ecrite(B, 'vrm_vinted_litige_' + VA), 'K2 refus dit et noté', r.corps.comptesRefuses);
    dit(ecrite(B, 'vrm_vinted_litige_' + VA).source === 'vtools', 'K2 la source notée est l’outil lu (V-Tools)', ecrite(B, 'vrm_vinted_litige_' + VA));
  });

  await essaie('K3', async () => {
    remise();
    const l = achats(A), lm = messages(A);
    // Pour A : 7002 (de B) est celui de l'autre ; 7003 (neuf) passe.
    l.data.comptes['id:' + VNEUF] = { id: VNEUF, pseudo: 'neuf' }; l.data.achats['tx:555555'] = { cle: 'tx:555555', tx: '555555', compteId: VNEUF };
    const r = await appel('aa.bb.A', [l, lm]);
    const d = ecrite(A, l.id), dm = ecrite(A, lm.id);
    dit(r.code === 200 && d && !!d.comptes['id:' + VA] && !!d.achats['tx:111111'] && !!d.achats['tx:222222'], 'K3 le vrai propriétaire écrit ses comptes et ses achats', { code: r.code, d: d && Object.keys(d.achats) });
    dit(d && !!d.comptes['id:' + VNEUF] && !!d.achats['tx:555555'], 'K3 un compte relié à personne passe', d && Object.keys(d.comptes));
    dit(dm && !!dm.conversations['9000001'] && !dm.conversations['9000002'], 'K3 chez A, c’est le compte de B qui est retiré (la règle est la même dans les deux sens)', dm && Object.keys(dm.conversations));
  });

  await essaie('K4', async () => {
    remise(); base.pannes.vinted = true;
    const l = achats(B);
    const r = await appel('aa.bb.B', [l]);
    dit(r.code === 503 && r.corps.raison === 'pas-su' && !ecrite(B, l.id) && !base.ecritures.length, 'K4 registre muet, abonnement obligatoire ⇒ 503, RIEN d’écrit', { code: r.code, corps: r.corps, e: base.ecritures });
    remise(); base.pannes.vinted = true; base.acces.obligatoire = false;
    const r2 = await appel('aa.bb.B', [l]);
    const d = ecrite(B, l.id);
    dit(r2.code === 200 && d && Object.keys(d.achats).length === 6, 'K4 registre muet, paiements pas ouverts ⇒ rien ne change (tout écrit, comme avant)', { code: r2.code, corps: r2.corps });
    // Le login seul muet (l'identifiant répond) : les lignes qui ne nomment les comptes que par leur pseudo.
    remise(); base.pannes.login = true;
    const lm = messages(B);
    const r3 = await appel('aa.bb.B', [lm]);
    dit(r3.code === 503 && r3.corps.raison === 'pas-su' && !base.ecritures.length, 'K4 login pas lu, abonnement obligatoire ⇒ 503, RIEN d’écrit', { code: r3.code, corps: r3.corps, e: base.ecritures });
    remise(); base.pannes.login = true; base.acces.obligatoire = false;
    const r4 = await appel('aa.bb.B', [lm]);
    dit(r4.code === 200 && ecrite(B, lm.id) && Object.keys(ecrite(B, lm.id).conversations).length === 4, 'K4 login pas lu, paiements pas ouverts ⇒ rien ne change', { code: r4.code, corps: r4.corps });
  });

  await essaie('K5', async () => {
    remise(); delete base.abonnements[B];   // B au Gratuit : Kops est dans Tout VRM
    const l = achats(B);
    const r = await appel('aa.bb.B', [l]);
    dit(r.code === 403 && r.corps.raison === 'kops' && !base.ecritures.length, 'K5 offre sans Kops ⇒ le refus de la porte, rien d’écrit', { code: r.code, corps: r.corps });
    remise();
    const vole = achats(A);
    const r2 = await appel('aa.bb.B', [vole]);
    dit(r2.code === 200 && r2.corps.refusees.includes(vole.id) && r2.corps.raisons[vole.id] === 'demande' && !base.ecritures.length, 'K5 la ligne d’un AUTRE compte VRM est refusée, rien d’écrit', { code: r2.code, corps: r2.corps });
  });

  await essaie('K6', async () => {
    remise();
    base.app[B + '|vrm_vinted_litige_' + VA] = { vinted_user_id: VA, at: '2026-12-01T10:00:00.000Z', source: 'extension' };
    await appel('aa.bb.B', [achats(B)]);
    dit(ecrite(B, 'vrm_vinted_litige_' + VA).at === '2026-12-01T10:00:00.000Z', 'K6 un litige déjà noté n’est pas réécrit (sa carte masquée ne revient pas à chaque capture)', ecrite(B, 'vrm_vinted_litige_' + VA));
  });

  await essaie('K7', async () => {
    const src = fs.readFileSync(path.join(RACINE, F_TIERS), 'utf8').replace(/\/\/.*$/gm, '');
    dit(/import \{[^}]*\bdecisionServeur\b[^}]*\} from '\.\/offres-serveur\.js'/.test(src) && /decider\(u\.id, acc, 'kops', 'vinted', \{ compte, verifier: true \}\)/.test(src), 'K7 la route demande la porte des gestes pour chaque compte (`decisionServeur`, sorte kops, vérification)');
    dit(!/vinted_accounts/.test(src) && !/chez\s*!==|owner\s*!==\s*String\(owner\)/.test(src), 'K7 aucune lecture du registre ni comparaison de propriétaire recopiée dans la route');
    const off = fs.readFileSync(path.join(RACINE, F_OFFRES), 'utf8');
    dit(/verdictCompteVinted\(owner, chez\) === 'autre'/.test(off), 'K7 la porte des gestes juge par la même fonction (`verdictCompteVinted`)');
  });

  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
