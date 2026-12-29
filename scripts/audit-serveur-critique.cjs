// ════════════════════════════════════════════════════════════════════════════
// AUDIT CRITIQUE DU SERVEUR (27 déc. 2026) — les dix défauts trouvés ce jour-là, chacun EXÉCUTÉ sur des données inventées.
//   node scripts/audit-serveur-critique.cjs [--mutation]      AUDIT_RACINE=<arbre> juge un autre arbre (le code d'avant ⇒ rouge)
// ════════════════════════════════════════════════════════════════════════════
//  S1 eBay → Gérer : hors de l'offre, une règle automatique ne tourne plus ; elle ne s'ALLUME pas à 9,99 € ; elle s'ÉTEINT toujours.
//  S2 Factures : hors de l'offre, aucun numéro NEUF, l'envoi seul est en pause et le dit ; déjà émise : relue ; l'avoir jamais coupé.
//  S3 IA : une réponse coupée ou illisible n'est ni comptée ni gardée en mémoire.
//  S4 IA : un refus de Google (non facturé) rend la réserve ; un délai la GARDE (le plafond reste une borne haute) ; une relance
//     gratuite ratée ne fait pas payer la suivante.
//  S5 une réponse proposée à une offre (montant relu + texte) = UN crédit, dans l'app (n° ou uuid) et dans l'extension.
//  S6 Gratuit : un message pas parti rend SA place, une fois, la tentative en cours seulement ; sans la migration 082, rien ne casse.
//  S7 confidentialité et CGV : chaque usage de l'IA en ligne et ce qui est envoyé sont dits.
//  S8 les phrases de vente nomment la bonne offre et le bon prix.
//  S10 migration 082 (PostgreSQL jetable) : rendu une fois, jamais sous zéro, service seul ; la garde des flux coupe vraiment.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const B = require('./_banc-abonnements.cjs');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const imp = (f) => import('file://' + path.join(R, f));
let ok = 0, ko = 0;
const dit = (c, n, d) => { if (c) ok++; else ko++; if (!c || !process.env.AUDIT_SILENCE) console.log(`${c ? '✅' : '❌'} ${n}${!c && d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : ''}`); };
const partie = async (nom, f) => { try { await f(); } catch (e) { dit(false, `${nom} : le banc s'exécute`, String((e && e.stack) || e).slice(0, 400)); } };

const NEUTRE = '00000000-0000-0000-0000-000000000000', PROPRIO = '00000000-0000-4000-8000-0000000000aa';
const uid = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const rep = (c, s = 200) => new Response(typeof c === 'string' ? c : JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
const res = () => { const r = { code: 0, corps: null, entetes: {} }; r.setHeader = (k, v) => { r.entetes[k] = v; }; r.status = (c) => { r.code = c; return r; }; r.json = (o) => { r.corps = o; return r; }; r.send = (o) => { r.corps = o; return r; }; r.end = () => r; return r; };

// La base inventée : abonnements, lignes `app_data` (projections simples), quotas ; tout appel ailleurs est refusé.
const W = { abos: {}, app: new Map(), rpc: [], sans082: false, comptes: {} };
const cleL = (o, id) => o + '|' + id;
const projeter = (d, sel) => { if (!sel || sel === 'data') return { data: d }; const x = {}; for (const p of sel.split(',')) { const [al, ch] = p.includes(':') ? p.split(/:(.*)/) : [p, p]; if (ch === 'data') { x[al] = d; continue; } const ks = ch.split(/->>?/).slice(1); let v = d; for (const k of ks) v = v == null ? null : v[k]; if (ks.length) x[al] = v === undefined ? null : v; } return x; };
async function faux(url, o = {}) {
  const u = decodeURIComponent(String(url)), m = String(o.method || 'GET').toUpperCase(), h = o.headers || {};
  const jeton = String(h.Authorization || h.authorization || '').replace('Bearer ', '');
  const moi = /^a\.b\./.test(jeton) ? uid(Number(jeton.split('.')[2])) : '';
  if (!/supabase/.test(u)) return rep({ erreur: 'ailleurs' }, 500);
  if (u.includes('/auth/v1/user')) return moi ? rep({ id: moi, email: 'v@exemple.test', email_confirmed_at: '2026-01-01T00:00:00Z' }) : rep({}, 401);
  if (u.includes('/vrm_reglages')) return rep(/abonnement_obligatoire/.test(u) ? [{ valeur: '1' }] : [{ valeur: PROPRIO }]);
  if (u.includes('/rpc/vrm_acces_pour')) return rep(true);
  if (u.includes('/rpc/vrm_acces')) return rep({ obligatoire: true, proprietaire: false, acces: true, lecture: true });
  if (u.includes('/rpc/vrm_quota_rendre')) { W.rpc.push(JSON.parse(o.body)); return W.sans082 ? rep({ code: 'PGRST202' }, 404) : rep(true); }
  if (u.includes('/rpc/')) return rep(null);
  const ow = (/owner=eq\.([0-9a-f-]{36})/.exec(u) || [])[1] || moi, id = (/[?&]id=eq\.([^&]+)/.exec(u) || [])[1];
  if (u.includes('/rest/v1/abonnements')) return rep(W.abos[ow] ? [{ ...W.abos[ow], owner: ow }] : []);
  if (u.includes('/rest/v1/vinted_accounts')) { const v = (/vinted_user_id=eq\.(\d+)/.exec(u) || [])[1]; return rep(v && W.comptes[v] ? [{ owner: W.comptes[v], vinted_user_id: v }] : []); }
  if (!u.includes('/rest/v1/app_data')) return rep([]);
  if (m === 'GET') { if (!id) return rep([]); const d = W.app.get(cleL(ow, id)); const sel = (/select=([^&]+)/.exec(u) || [])[1]; return rep(d ? [{ id, owner: ow, ...projeter(d, sel) }] : []); }
  if (m === 'POST') { for (const l of [].concat(JSON.parse(o.body))) W.app.set(cleL(l.owner, l.id), l.data); return rep([{ id }], 201); }
  if (m === 'PATCH') { W.app.set(cleL(ow, id), JSON.parse(o.body).data); return rep([{ id }]); }
  return rep([]);
}
const vendeur = (n, plan, site) => { const o = uid(n); W.abos[o] = { plan, statut: 'active', fin_periode: '2099-01-01T00:00:00Z', impaye_depuis: null, comptes_vendeurs: site ? { plateforme: site } : {} }; return { o, j: 'a.b.' + n }; };

// ── La base de l'IA (la même règle que la migration 067) ──
function baseIa() {
  const s = { cpt: {}, gen: {}, dep: 0, glob: 0 };
  s.rpc = async (n, p) => {
    if (n === 'vrm_ia_regler') { const d = Math.max(p.p_reserve - Math.max(p.p_reel, 0), 0); s.dep = Math.max(s.dep - d, 0); s.glob = Math.max(s.glob - d, 0); return { ok: true, data: true }; }
    if (n === 'vrm_ia_rendre') { const g = s.gen[p.p_generation]; if (!g || g.d !== 1) return { ok: true, data: false }; delete s.gen[p.p_generation]; if (g.credit) s.cpt[g.s]--; return { ok: true, data: true }; }
    const g = s.gen[p.p_generation]; let credit = false;
    if (g) { if (g.a !== p.p_article || g.s !== p.p_sorte) return { ok: true, data: { ok: false, raison: 'generation' } }; if (g.d >= p.p_demandes_max) return { ok: true, data: { ok: false, raison: 'generation-finie' } }; }
    else credit = p.p_sorte !== 'annonce' || Object.values(s.gen).filter((x) => x.a === p.p_article && x.s === p.p_sorte).length % p.p_gen_par_credit === 0;
    const n0 = s.cpt[p.p_sorte] || 0;
    if (credit && n0 >= p.p_total) return { ok: true, data: { ok: false, raison: 'quota' } };
    if (s.dep + p.p_cout_micro > p.p_budget_micro) return { ok: true, data: { ok: false, raison: 'budget' } };
    if (g) g.d++; else s.gen[p.p_generation] = { a: p.p_article, s: p.p_sorte, credit, d: 1 };
    if (credit) s.cpt[p.p_sorte] = n0 + 1;
    s.dep += p.p_cout_micro; s.glob += p.p_cout_micro;
    return { ok: true, data: { ok: true, credit, utilise: s.cpt[p.p_sorte] || 0 } };
  };
  return s;
}
let nIa = 500, horloge = Date.parse('2026-12-10T10:00:00Z');
async function bancIa(M, google) {
  const o = uid(++nIa), s = baseIa(); let appels = 0;
  const deps = { utilisateurDe: async () => ({ id: o }), cle: 'cle-inventee', palier: 'payant', modele: M.MODELE_DEFAUT, cache: M.creerCacheIa(), proprietaire: async () => PROPRIO,
    verdictsBanc: async () => ({ [M.MODELE_DEFAUT]: { pret: true, reel: true, complet: true, consignes: M.EMPREINTE_CONSIGNES } }),
    lireAbonnement: async () => ({ plan: 'pro', statut: 'active', fin_periode: '2099-01-01T00:00:00Z' }), articleConnu: async () => true, modifierJournal: async () => true, rpc: s.rpc,
    maintenant: () => (horloge += 61000), fournisseur: async (d) => M.fournisseurGemini(d, async () => { appels++; const g = await b.google(); if (g === 'delai') throw new Error('TimeoutError'); return g; }) };
  const b = { s, o, google, appels: () => appels, n: 0 };
  b.poster = async (corps) => { const r = res(); await M.routeIaEnLigne({}, r, corps, deps); return r; };
  b.annonce = (texte = 'Titre : Nike') => b.poster({ action: 'demande', sorte: 'annonce', article: 'annonce:123', generation: 'gen' + String(++b.n).padStart(9, '0'), texte, schema: { type: 'object', properties: { titre: { type: 'string', maxLength: 90 } } } });
  return b;
}
const reponseGoogle = (texte, fin = 'STOP') => async () => rep({ candidates: [{ finishReason: fin, content: { parts: [{ text: texte }] } }], usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 40 } });

(async () => {
  if (process.argv.includes('--mutation')) return muter();
  process.env.SUPABASE_SERVICE_KEY = 'cle-de-service-inventee'; process.env.SUPABASE_URL = 'https://banc.supabase.co';
  delete process.env.VRM_OWNER_UID;
  process.env.EBAY_APP_ID = ''; process.env.EBAY_CERT_ID = '';
  globalThis.fetch = faux;
  const warn = console.warn; console.warn = () => {};

  // ── S1 ────────────────────────────────────────────────────────────────────
  await partie('S1', async () => {
    const E = (await imp('api/ebay.js')).default, PV = await imp('api/_lib/plan-vendeur.js');
    const demander = async (v, reglages) => { const r = res(); await E({ method: 'POST', query: {}, headers: { authorization: 'Bearer ' + v.j }, body: { action: 'gererregler', reglages, confirme: true } }, r); return r; };
    const refusOffre = (r) => [402, 403].includes(r.code) && /^(offre|abonnement)/.test(String(r.corps && r.corps.reason));
    const A = { retour: { actif: true, motifs: ['WRONG_SIZE'] } }, Z = { retour: { actif: false } };
    const pv = vendeur(1, 'pro', 'vinted'), sv = vendeur(2, 'extension', 'vinted'), se = vendeur(3, 'extension', 'ebay'), pe = vendeur(4, 'pro', 'ebay');
    const e1 = await demander(pv, Z), e2 = await demander(sv, Z), e3 = await demander(se, Z);
    dit(![e1, e2, e3].some(refusOffre), 'S1 ÉTEINDRE une règle eBay n’est refusé par aucune offre (site changé, 9,99 €)', [e1.corps, e2.corps, e3.corps]);
    const a1 = await demander(se, A), a2 = await demander(pv, A), a3 = await demander(pe, A);
    dit(refusOffre(a1) && refusOffre(a2) && !refusOffre(a3), 'S1 l’ALLUMER : refusé à 9,99 € eBay et quand eBay n’est pas dans l’offre, permis à 19,99 € eBay', [a1.corps, a2.corps, a3.corps]);
    dit(await PV.moteurEbayOuvert(pv.o) === false && await PV.moteurEbayOuvert(se.o) === false && await PV.moteurEbayOuvert(pe.o) === true, 'S1 le moteur : fermé hors offre, ouvert à 19,99 € eBay');
    const cron = lire('api/ship-reminders.js'), appel = (cron.split('passageGererEbay({')[1] || '').split('\n      });')[0].split('} catch')[0];
    dit(/acces:\s*async \(o\) => \(\(await accesVendeur\(o\)\) === false \? false : moteurEbayOuvert\(o, 'autoregler'\)\)/.test(appel), 'S1 le passage horaire de Gérer lit l’accès ET l’offre');
    const G = await imp('api/_lib/ebay-gerer.js'); let touche = 0;
    await G.passageGererEbay({ lire: async () => [{ owner: pv.o }], acces: async (o) => PV.moteurEbayOuvert(o, 'autoregler'), lireComptes: async () => { touche++; return undefined; }, lireDonnee: async () => { touche++; return undefined; }, comptesActifs: () => [] });
    dit(touche === 0, 'S1 vendeur hors offre : aucun compte eBay lu, aucun retour accepté');
  });

  // ── S2 ────────────────────────────────────────────────────────────────────
  await partie('S2', async () => {
    const F = await imp('api/_lib/factures-auto.js'), FP = await imp('api/_lib/facture-pro.js'), FA = await imp('api/_lib/facture-autres.js');
    const s = vendeur(11, 'extension', 'vinted'), p = vendeur(12, 'pro', 'vinted');
    const cfg = { nom: 'Boutique Exemple', envoi: { defaut: 'auto' } };
    for (const v of [s, p]) W.app.set(cleL(v.o, 'vrm_pro_facture'), cfg);
    const auto = async (v) => F.factureAutoVendeur(v.o, { seulement: ['123456789'], env: {} });
    const rs = await auto(s), rp = await auto(p);
    const j = [...W.app.entries()].filter(([k]) => k.startsWith(s.o + '|')).map(([, d]) => d && d.pause && d.pause.code).filter(Boolean);
    dit(rs.pause === 'offre' && rs.envoyees === 0 && j.includes('offre') && rp.pause !== 'offre', 'S2 envoi seul : à 9,99 € PAUSE dite et rangée, rien ne part ; à 19,99 € les règles d’avant', [rs, rp, j]);
    const F1 = async (v, corps) => { const r = res(); await FP.routeFacturePro({ method: 'POST' }, r, { vendeur: { id: v.o }, corps, acces: true, cloisonnee: true }); return r; };
    const F2 = async (v, corps) => { const r = res(); await FA.routeFactureAutre({ method: 'POST' }, r, { vendeur: { id: v.o }, corps, acces: true, cloisonnee: true }); return r; };
    const n1 = await F1(s, { action: 'emettre', tx: '123456789', confirme: true }), n2 = await F2(s, { action: 'emettre', plateforme: 'leboncoin', ref: '12345678', confirme: true });
    const n3 = await F1(p, { action: 'emettre', tx: '123456789', confirme: true });
    dit(n1.code === 402 && n1.corps.erreur === 'offre' && n2.code === 402 && n2.corps.erreur === 'offre' && n3.code !== 402, 'S2 aucun numéro neuf hors offre (Vinted et autres sites) ; 19,99 € jamais refusé pour l’offre', [n1.corps, n2.corps, n3.corps]);
    const S = await imp('src/facturePro/sources.js');
    const piece = (n) => ({ contenu: { numero: n, acheteur: { nom: 'Camille Exemple' }, vendeur: { nom: 'Boutique Exemple' }, lignes: [{ designation: 'Article', unite: 10, total: 10 }], totaux: { ht: 10, tva: null, ttc: 10 } }, number: n, emiseLe: '2026-12-01' });
    W.app.set(cleL(s.o, FP.idFacture('123456789')), piece('F-1'));
    W.app.set(cleL(s.o, S.idFactureAutre('leboncoin', '12345678')), piece('F-2'));
    const d1 = await F1(s, { action: 'emettre', tx: '123456789', confirme: true }), d2 = await F2(s, { action: 'emettre', plateforme: 'leboncoin', ref: '12345678', confirme: true });
    dit(d1.code === 200 && d1.corps.deja === true && d2.code === 200 && d2.corps.deja === true, 'S2 déjà émise : rendue telle quelle, même hors offre', [d1.corps, d2.corps]);
    const g = res(); await FP.routeFacturePro({ method: 'GET' }, g, { vendeur: { id: s.o }, corps: null, acces: true, cloisonnee: true });
    const av = await F1(s, { action: 'avoir', tx: '123456789', confirme: true }), li = await F1(s, { action: 'liens-vues' }), av2 = await F2(s, { action: 'avoir', plateforme: 'leboncoin', ref: '12345678', confirme: true });
    dit(g.code !== 402 && ![av, li, av2].some((x) => x.code === 402), 'S2 lecture, avoir et lien : jamais coupés par l’offre', [g.code, av.corps, li.corps, av2.corps]);
  });

  // ── S3, S4 ────────────────────────────────────────────────────────────────
  await partie('S3-S4', async () => {
    const M = await imp('api/_lib/ia-en-ligne.js');
    for (const [nom, g] of [['coupée (plafond de jetons)', reponseGoogle('{"titre":"Nike","descr', 'MAX_TOKENS')], ['illisible', reponseGoogle('{"titre":"Nike')], ['coupée par un filtre', reponseGoogle('{"titre":"Nike"}', 'SAFETY')]]) {
      const b = await bancIa(M, g); const x = await b.annonce(), y = await b.annonce();
      dit(x.code === 502 && y.code === 502 && !b.s.cpt.annonce && b.appels() === 2, `S3 réponse ${nom} : dite ratée, aucun crédit, jamais resservie de la mémoire`, [x.code, y.code, b.s.cpt, b.appels()]);
      dit(b.s.dep === 2 * (await imp('api/_lib/plan-regle.js')).coutReelMicro({ promptTokenCount: 900, candidatesTokenCount: 40 }), `S3 réponse ${nom} : sa dépense réelle reste comptée`, b.s.dep);
    }
    { const b = await bancIa(M, reponseGoogle('{"titre":"Nike"}')); const x = await b.annonce(); dit(x.code === 200 && b.s.cpt.annonce === 1, 'S3 une réponse entière : servie, un crédit', x.corps); }
    { const b = await bancIa(M, async () => rep('{}', 503)); let r; for (let i = 0; i < 260; i++) { r = await b.annonce('x'.repeat(1500)); if (r.code !== 502) break; if (i % 15 === 14) await patienter(); }
      dit(r.code === 502 && b.s.dep === 0 && b.s.glob === 0, 'S4 panne de Google (503) : la réserve est rendue, le mois n’est pas mangé (compte et tout VRM)', [r.code, r.corps, b.s.dep]); }
    { const b = await bancIa(M, async () => 'delai'); await b.annonce(); await b.annonce(); dit(b.s.dep > 0 && b.s.glob === b.s.dep && !b.s.cpt.annonce, 'S4 délai ou réseau : le crédit est rendu, la RÉSERVE reste (le plafond global protège)', b.s.dep); }
    { const b = await bancIa(M, reponseGoogle('{"titre":"a"}')); await b.annonce('a'); b.google = async () => rep('{}', 503); await b.annonce('b'); await b.annonce('c'); b.google = reponseGoogle('{"titre":"d"}'); await b.annonce('d'); await b.annonce('e');
      dit(b.s.cpt.annonce === 1, 'S4 deux relances ratées n’usent pas les relances comprises', b.s.cpt); }
  });

  // ── S5 (et l'identité en uuid) ────────────────────────────────────────────
  await partie('S5', async () => {
    const M = await imp('api/_lib/ia-en-ligne.js'), RA = await imp('src/reponseAcheteurApp.js'), I = await imp('src/iaEnLigne.js');
    const U = '0f8fad5b-d9cb-469f-a165-70867728950e';
    dit(I.identiteArticle({ conversation: U.toUpperCase() }) === 'conv:' + U && I.identiteArticle({ conversation: '123456' }) === 'conv:123456' && I.identiteArticle({ conversation: 'autre chose' }) === '', 'S5 l’identité d’une conversation : son n° ou son uuid entier, rien d’autre');
    dit(M.lireIdentite(I.identiteArticle({ conversation: U }), 'reponse')?.valeur === U, 'S5 le serveur reconnaît l’uuid envoyé par l’app');
    for (const conv of ['123456', U]) {
      const b = await bancIa(M, reponseGoogle('{"montant":60,"message":"Bonjour, je peux descendre un peu."}'));
      const fetcher = async (_u, o) => { const r = await b.poster(JSON.parse(o.body)); return { ok: true, json: async () => r.corps }; };
      const z = await RA.proposerReponse({ mode: 'manuel', conv, messages: [{ deMoi: false, texte: 'Bonjour, vous le faites à 60 € ?' }], article: { titre: 'Nike Air Max', marque: 'Nike', taille: '42', prix: 80 }, enLigne: true, plancherC: 5000,
        ia: { etatModele: async () => 'absente' }, iaEnLigne: { actif: true, entetes: {}, fetcher } });
      dit(z.plan.geste === 'negocier' && b.appels() === 2 && b.s.cpt.reponse === 1, `S5 une offre à négocier : deux questions, UN crédit (${conv.length > 20 ? 'uuid' : 'n°'})`, [z.plan.geste, b.appels(), b.s.cpt]);
    }
    const bg = lire('vinted-sync-extension/background.js');
    const fn = (nom) => { const i = bg.indexOf('async function ' + nom + '('); return i < 0 ? '' : bg.slice(i, bg.indexOf('\n}\n', i) + 2); };
    const gens = []; const ctx = new Function('raAppelEnLigne', 'raEtatIA', 'raEnLigneActive', 'estIdConv', 'raLireJson', 'raGeneration', 'raTourChrome', 'iaDeposer', fn('raTourEnLigne') + fn('raDemanderIA') + ';return raDemanderIA;');
    let k = 0; const dem = ctx(async (c) => { gens.push(c.generation); return { ok: true, texte: '{}' }; }, async () => 'absente', async () => true, () => true, (t) => JSON.parse(t), () => 'neuve' + String(++k).padStart(6, '0'), async () => null, () => {});
    await dem('s', 't', null, 'fr', '1', 'commune1234'); await dem('s', 't', null, 'fr', '1', 'commune1234'); await dem('s', 't', null, 'fr', '1');
    dit(gens[0] === 'commune1234' && gens[1] === 'commune1234' && gens[2] && gens[2] !== 'commune1234', 'S5 extension : la génération donnée est celle envoyée ; sans elle, une neuve', gens);
    dit(/RAC_SCHEMA_MONTANT, plan\.langue, conv, genIa(?:, ditIA)?\)/.test(bg) && /raRediger\(\{[^\n]*article: conv, generation: genIa(?:, dit: ditIA)? \}\)/.test(bg) && /raDemanderIA\([^\n]*RAC_SCHEMA_REPONSE, plan\.langue, article, generation(?:, dI)?\)/.test(fn('raRediger')), 'S5 extension : le montant relu et la réponse écrite portent la MÊME génération');
  });

  // ── S6 ────────────────────────────────────────────────────────────────────
  await partie('S6', async () => {
    const FR = await imp('api/_lib/favoris.js'), FF = await imp('api/_lib/favoris-file.js'), OS = await imp('api/_lib/offres-serveur.js');
    const { createHash } = require('crypto');
    const V = '4242424', v = { o: uid(21), j: 'a.b.21' }; W.comptes[V] = v.o;
    const id = 'favoris_file_' + createHash('sha256').update(V).digest('hex');
    const J = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
    const cible = { itemId: '900', recipientId: '800', notificationId: 'n1', initiator: 'x' };
    const armer = (jeton, autorise = true) => { const t = Date.now(); let d = FF.lancerFile(null, { owner: v.o, targets: [cible], message: 'Bonjour', intervalleMinutes: 6, maintenant: t }).data; d = FF.reserverFile(d, { owner: v.o, maintenant: t, jeton }).data; if (autorise) d.enCours.autorise = true; W.app.set(cleL(NEUTRE, id), d); };
    const finir = async (corps) => { W.rpc = []; const r = res(); await FR.routeFavoris({ method: 'POST', query: { uid: V }, headers: { authorization: 'Bearer ' + v.j }, body: { action: 'terminer', ...corps } }, r); return { r, n: W.rpc.length, rpc: W.rpc }; };
    if (OS.oublierRendre) OS.oublierRendre();
    armer(J(1)); let x = await finir({ jeton: J(1), resultat: 'ignore', raison: 'annonce_indisponible', ecrits: 0 });
    const attendus = [v.o, OS.ownerCompteVinted(V)].sort().join();
    dit(x.r.code === 200 && x.rpc.map((p) => p.p_owner).sort().join() === attendus && x.rpc.every((p) => p.p_cle === 'fav:' + J(1) && p.p_action === 'favori'), 'S6 rien n’est parti : la place est rendue, au compte VRM et au compte Vinted', [x.r.corps, x.rpc]);
    x = await finir({ jeton: J(1), resultat: 'ignore', raison: 'annonce_indisponible', ecrits: 0 });
    dit(x.n === 0, 'S6 le même jeton rejoué ne rend rien', x.rpc);
    for (const [nom, c] of [['envoyé', { resultat: 'envoye', ecrits: 0 }], ['incertain', { resultat: 'incertain', ecrits: 0 }], ['une écriture partie', { resultat: 'refuse', raison: 'vinted_refus', ecrits: 1 }], ['nombre d’écritures pas su', { resultat: 'refuse', raison: 'vinted_refus' }]]) {
      armer(J(2)); const y = await finir({ jeton: J(2), ...c }); dit(y.r.code === 200 && y.n === 0, `S6 ${nom} : la place reste prise`, [y.r.corps, y.rpc]); }
    W.sans082 = true; armer(J(3)); x = await finir({ jeton: J(3), resultat: 'refuse', raison: 'onglet_vinted', ecrits: 0 });
    armer(J(4)); const z = await finir({ jeton: J(4), resultat: 'refuse', raison: 'onglet_vinted', ecrits: 0 });
    dit(x.r.code === 200 && z.r.code === 200 && x.n === 1 && z.n === 0, 'S6 migration 082 pas appliquée : réponse normale, la fonction absente n’est plus redemandée', [x.r.code, x.n, z.n]);
    W.sans082 = false;
  });

  // ── S7 ────────────────────────────────────────────────────────────────────
  await partie('S7', async () => {
    const M = await imp('api/_lib/ia-en-ligne.js'); const net = (h) => h.replace(/<[^>]*>/g, '');
    const cgv = net((lire('public/legal/cgv.html').split('id="ia-en-ligne"')[1] || '').split('</p>')[0]), brut = lire('public/legal/confidentialite.html'), conf = net((brut.split('id="ia-en-ligne"')[1] || '').split('</p>')[0]);
    const rang = net((brut.split('<tr>').find((x) => /API Gemini, niveau payant/.test(x) && /IA en ligne des offres/.test(x)) || ''));
    const MOTS = { annonce: /rédiger une annonce/, categorie: /rédiger une annonce/, prix: /prix/, reponse: /réponse à un acheteur/, favori: /messages aux favoris/, favori_lot: /messages aux favoris/ };
    const manque = Object.keys(M.SORTE_COMPTEE).filter((k) => !MOTS[k] || ![cgv, conf, rang].every((t) => MOTS[k].test(t)));
    dit(manque.length === 0, 'S7 CGV et confidentialité nomment CHAQUE usage que la route accepte', manque);
    dit([cgv, rang].every((t) => /la marque, la taille et l’état de l’article/.test(t) && /trois de tes propres messages/.test(t) && /huit de tes ventes/.test(t)), 'S7 ce qui est envoyé pour un favori et pour un prix est dit (CGV, sous-traitants)');
    dit(/message aux favoris écrit par l’IA en ligne compte comme une réponse/.test(cgv) === (M.SORTE_COMPTEE.favori === 'reponse') && /estimation de prix, comme une demande d’annonce/.test(cgv) === (M.SORTE_COMPTEE.prix === 'annonce'), 'S7 les CGV disent ce qu’un favori et un prix décomptent, comme le serveur');
    dit(!/trois choses, et à rien d’autre/.test(conf) && !/dans aucun journal/.test(rang) && /journal de l’IA/.test(rang), 'S7 plus de « trois choses » ni de « aucun journal » (il y a le journal de l’IA)');
    dit(/série de messages préparée d’un coup compte comme une seule réponse/.test(cgv) === (M.SORTE_COMPTEE.favori_lot === 'reponse'), 'S7 les CGV disent ce qu’une série de messages décompte');
    const v = (/CGV_VERSION = '(\d{4})-(\d\d)-(\d\d)\.(\d+)'/.exec(lire('api/compte.js')) || []);
    dit(v[4] && lire('public/legal/cgv.html').includes(`(version ${v[4]})`), 'S7 la version des CGV acceptée au paiement est celle de la page', v[0]);
  });

  // ── S8 ────────────────────────────────────────────────────────────────────
  await partie('S8', async () => {
    const c = lire('api/compte.js'), e = lire('api/ebay.js');
    const sur = /Tu as changé de plateforme[^`]*`/.exec(c) || [''];
    dit(/Elite \(24,99 €\)/.test(sur[0]) && !/: Pro\./.test(sur[0]), 'S8 « vendre sur les deux sites » : Elite, jamais Pro (un seul site)', sur[0].slice(-90));
    dit(!/« Une plateforme » et « Toutes les plateformes »/.test(c.replace(/^\s*\/\/.*$/gm, '')), 'S8 la compta : les offres d’aujourd’hui, plus les anciens noms');
    const f = ['fr', 'en', 'es', 'it', 'de'].filter((l) => !/ebs\.offreChoisisCommePlateforme": "[^"]*24[.,]99/.test(lire(`src/i18n/langues/${l}/ebayServeur.js`)));
    dit(!f.length && !/eBay \(25 €\)/.test(e), 'S8 Vinted et eBay : 24,99 € (serveur et cinq langues)', f);
    const T = await imp('api/_lib/ebay-textes.js'); const phrase = (/error: '(eBay n’est pas dans ton offre : choisis[^']*)'/.exec(e) || [])[1];
    dit(!!phrase && lire('api/_lib/ebay-textes.js').includes(`"${phrase}": "offreChoisisCommePlateforme"`) && !!T, 'S8 la phrase du serveur garde sa traduction', phrase);
    const po = await imp('api/_lib/plateformes-ouvertes.js'), bv = lire('src/Bienvenue.jsx'), carte = (bv.split("cle: 'plateformes'")[1] || '').split("cle: 'numeros'")[0];
    dit(!po.ebayOuvertATous() || !/eBay[^."\]]*bientôt|\['eBay', 'bientôt'\]/.test(carte.replace(/\/\/.*$/gm, '')), 'S8 la visite de bienvenue ne dit plus eBay « bientôt » une fois ouvert');
  });

  // ── S10 (migrations, PostgreSQL jetable) ──────────────────────────────────
  await partie('S10', async () => {
    const f82 = fs.readdirSync(path.join(R, 'supabase/migrations')).find((x) => /^082-/.test(x));
    dit(!!f82, 'S10 la migration 082 existe'); if (!f82) return;
    const { demarrer, schemaProd } = require('./_pg-jetable.cjs'); const pg = demarrer('vrm-serveur-critique-');
    try {
      const { Q, run } = pg; schemaProd(Q); const mig = (f) => lire('supabase/migrations/' + f);
      const s63 = mig('063-offres-gratuit-extension.sql'), a = s63.indexOf('create table if not exists public.quotas_gratuits ('), z = s63.indexOf('-- ── 3. L\'essai sans carte');
      Q(s63.slice(a, z));
      Q(`create table public.vrm_reglages (cle text primary key, valeur text); insert into public.vrm_reglages values ('abonnement_obligatoire','1'),('proprietaire','${PROPRIO}');
         create table public.abonnements (owner uuid primary key, plan text, statut text); create table public.essais_sans_carte (owner uuid, plan text, debut timestamptz, fin timestamptz);
         create table public.essais_prolonges (owner uuid primary key); create table public.essais_gratuits (cle text primary key, owner uuid, abonnement_stripe text, cree timestamptz default now());
         create function public.vrm_partenaire_acces(u uuid) returns boolean language sql stable as $$ select u = '${uid(77)}'::uuid $$;`);
      const m82 = run(mig(f82)), m82b = run(mig(f82)); dit(m82.ok && m82b.ok && run(`select count(*) from pg_proc where proname = 'vrm_flux_legers'`).out === '0', 'S10 082 rejouable ; sans la 076, elle n’installe aucune garde de flux', m82.err || m82b.err);
      const o = uid(60), S = 'set role service_role; ', prendre = (c, p = 'M2026-12') => run(S + `select public.vrm_quota_prendre('${o}','favori','${p}',2,'${c}')`).out, rendre = (c) => run(S + `select public.vrm_quota_rendre('${o}','favori','${c}')`).out, n = (p = 'M2026-12') => run(`select coalesce((select n from public.quotas_gratuits where owner='${o}' and periode='${p}'),-9)`).out;
      prendre('fav:a'); prendre('fav:b');
      dit(prendre('fav:c') === '-1' && rendre('fav:a') === 't' && n() === '1' && rendre('fav:a') === 'f' && n() === '1', 'S10 une place rendue une seule fois, puis libre', n());
      dit(prendre('fav:c') === '2' && rendre('fav:inconnue') === 'f' && n() === '2', 'S10 une clé jamais prise ne rend rien');
      prendre('fav:v', 'M2026-11'); rendre('fav:v'); Q(`update public.quotas_gratuits set n = 0 where periode = 'M2026-12'`); rendre('fav:b');
      dit(n('M2026-11') === '0' && n() === '0', 'S10 rendue dans SA période, jamais sous zéro', [n('M2026-11'), n()]);
      dit(['authenticated', 'anon'].every((r) => !run(`set role ${r}; select public.vrm_quota_rendre('${o}','favori','fav:c')`).ok), 'S10 aucun navigateur ne peut rendre une place');
      const flux = (nom) => { const ecrire = (u, id) => { run(`set role authenticated; set "request.jwt.claim.sub" = '${u}'; insert into public.app_data (owner,id,data) values ('${u}','${id}','{}')`); return run(`select count(*) from public.app_data where owner='${u}' and id='${id}'`).out === '1'; };
        const st = uid(++nIa), pr = uid(++nIa), de = uid(++nIa), gr = uid(++nIa);
        Q(`insert into public.abonnements values ('${st}','extension','active'),('${pr}','pro','active'),('${de}','extension','active'); insert into public.essais_gratuits (cle, owner, abonnement_stripe) values ('dessus:${de}','${de}','dessus:pro');`);
        dit(!ecrire(st, 'harvest_5_billing') && !ecrire(gr, 'harvest_5_releve_2026-12') && ecrire(st, 'harvest_5_orders_sold') && ecrire(pr, 'harvest_5_billing'), `S10 ${nom} : le porte-monnaie est sauté à 9,99 € et au Gratuit, gardé à 19,99 €, le reste intact`);
        return { de, ecrire }; };
      const r76 = run(mig('076-flux-legers.sql')); dit(r76.ok, 'S10 la 076 s’applique', r76.err); flux('076 corrigée');
      const s80 = mig('080-essai-prolonge.sql'), bloc = s80.slice(s80.indexOf('do $do$')); Q(bloc);
      const r = run(mig(f82)); dit(r.ok, 'S10 la 082 après la 080', r.err); const x = flux('082 après la 080');
      dit(x.ecrire(x.de, 'harvest_5_billing') && (run(`delete from public.app_data where owner='${uid(77)}'`), x.ecrire(uid(77), 'harvest_5_billing')), 'S10 l’essai de l’offre du dessus et un créateur partenaire gardent leurs lignes');
      dit(run(S + `insert into public.app_data (owner,id,data) values ('${o}','harvest_5_billing','{}')`).ok && run(`select count(*) from public.app_data where owner='${o}'`).out === '1', 'S10 le serveur écrit librement');
    } finally { try { pg.arreter(); } catch (_) {} }
  });

  console.warn = warn;
  console.log(`\n${ko ? '❌' : '✅'} audit-serveur-critique : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();

// Le frein en mémoire (par minute, heure réelle) ne doit pas masquer ce qu'on mesure : l'heure du processus avance.
const vraiMaintenant = Date.now; let decale = 0;
async function patienter() { decale += 61000; Date.now = () => vraiMaintenant() + decale; }

function muter() {
  const de = (a, b) => (s) => s.split(a).join(b);
  const F82 = 'supabase/migrations/082-rendre-quota-et-garde-flux.sql';
  const restees = B.prouverMutations(__filename, path.join(__dirname, '..'), [
    ['le passage Gérer ne lit que l’accès', 'api/ship-reminders.js', (s) => s.replace(/(budgetMs: tempsGerer,[\s\S]{0,260}?)acces: async \(o\) => [^\n]*/, '$1acces: accesVendeur,')],
    ['éteindre refusé hors offre', 'api/_lib/ebay-gerer.js', de("action === 'gererregler' && !reglesGererAllumees(b && b.reglages)", 'false')],
    ['une règle s’allume à 9,99 €', 'api/ebay.js', de("actionPe === 'gererregler' && droitsDuPlan(plan, 'ebay').automatismes === false", 'false')],
    ['factures seules malgré l’offre', 'api/_lib/factures-auto.js', de('if (await horsOffre(owner)) {', 'if (false) {')],
    ['numéro neuf hors offre', 'api/_lib/facture-pro.js', de('if (await comptaFermee(owner))', 'if (false)')],
    ['numéro neuf hors offre (autres sites)', 'api/_lib/facture-autres.js', de('if (await comptaFermee(owner))', 'if (false)')],
    ['réponse coupée acceptée', 'api/_lib/ia-en-ligne.js', de("if (fin && fin !== 'STOP')", 'if (false)')],
    ['JSON illisible accepté', 'api/_lib/ia-en-ligne.js', de('if (schema && !jsonLisible(t))', 'if (false)')],
    ['une panne mange le budget', 'api/_lib/ia-en-ligne.js', de("['http', 'modele-retire'].includes(sortie.raison) ? 0", 'false ? 0')],
    ['un délai rend la réserve', 'api/_lib/ia-en-ligne.js', de("['http', 'modele-retire']", "['http', 'modele-retire', 'reseau']")],
    ['relance gratuite ratée non rendue', 'api/_lib/ia-en-ligne.js', de("      await Promise.resolve(deps.rpc('vrm_ia_rendre'", "      if (pris.data.credit === true) await Promise.resolve(deps.rpc('vrm_ia_rendre'")],
    ['deux générations par réponse', 'src/reponseAcheteurApp.js', de('c.iaEnLigne, c.conv, generation)', 'c.iaEnLigne, c.conv)')],
    ['uuid coupé', 'src/iaEnLigne.js', de('court(conversation, 40)', 'court(conversation, 20)')],
    ['place rendue après un envoi', 'api/_lib/favoris.js', de("!['envoye','incertain'].includes(t.resultat)&&t.ecrits===0", 'true')],
    ['ancien jeton rend une place', 'api/_lib/favoris.js', de('rienParti&&e&&e.owner===owner&&e.jeton===c.jeton?c.jeton', 'rienParti?c.jeton')],
    ['place jamais rendue', 'api/_lib/favoris.js', de('if(rendrePlace)await', 'if(false)await')],
    ['favoris tus dans la confidentialité', 'public/legal/confidentialite.html', de('messages aux favoris', 'messages')],
    ['Pro vend partout', 'api/compte.js', de('dès maintenant : Elite (24,99 €).', 'dès maintenant : Pro.')],
    ['rendu deux fois', F82, de('  delete from public.quotas_gratuits_cles k where', '  perform 1 from public.quotas_gratuits_cles k where')],
    ['rendu ouvert aux vendeurs', F82, de('grant execute on function public.vrm_quota_rendre(uuid, text, text) to service_role', 'grant execute on function public.vrm_quota_rendre(uuid, text, text) to service_role, authenticated')],
    ['garde sur current_user', F82, de("coalesce(pg_catalog.current_setting('role', true), '') <> 'authenticated'", "current_user <> 'authenticated'")],
  ]);
  console.log(restees.length ? `\n❌ mutations non vues : ${restees.join(' · ')}` : '\n✅ toutes les mutations sont vues');
  process.exit(restees.length ? 1 : 0);
}
