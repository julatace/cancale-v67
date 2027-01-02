#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE PANNEAU NE MONTRE QUE LE COMPTE VINTED DE L'ONGLET (31 déc.)        node scripts/audit-un-compte.cjs [--src <background.js>] [--mutation]
// ════════════════════════════════════════════════════════════════════════════
// Julien (31 déc.) : « dans l'extension où le compte Vinted est connecté, il n'y ait vraiment que les gens du compte Vinted connecté.
// Pas les autres. » (et, plus tôt : « il n'y a que les articles de compte »). Remplace CLAUDE.md §3 « Messages, comptes » POUR
// L'EXTENSION seulement ; l'app garde tous les comptes. Marqueur dans le code : <un-compte-regle>.
// Et (Julien, tapé) : les N° de rangement ne se chevauchent JAMAIS d'un compte à l'autre — la NUMÉROTATION reste globale au compte
// VRM (le pool, `prochainLibre`, `cleNum`, les doublons) ; seul l'AFFICHAGE est filtré. Et ne pas gaspiller de données : filtrer
// AVANT de lire, jamais une lecture de plus.
//
// On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) sur une base INVENTÉE (le dépôt est public) à TROIS comptes Vinted :
//   A 70000001 « shop_alpha », B 70000002 « shop_beta » (l'ONGLET), C 70000003 « shop_gamma ».
//   U1 chaque réponse que le panneau demande (une quarantaine d'actions de lecture) ne porte RIEN de A ni de C : ni nom, ni
//      identifiant de compte, d'annonce, de vente, d'achat, de colis, ni montant — sauf la tuile « Tous tes comptes » de Gestion (`cg`,
//      dite, à confirmer par Julien) et la gestion des comptes (Mes comptes) ;
//   U2 les données de B sont bien là (le filtre ne vide pas tout) ;
//   U3 aucune ligne d'un autre compte n'est LUE (harvest_A_*, harvest_C_*), ni le bénéfice ou le mois de TOUS les comptes ;
//   U4 onglet dont le compte n'est pas su ⇒ rien de personnel (jamais un repli sur tous les comptes) ;
//   N1 A et C portent les N° 1 à 40 : un nouvel article de B reçoit le 41 (jamais un N° pris, jamais un trou) ;
//   N2 un doublon de N° entre A et B se voit onglet B ouvert (le titre de A n'est pas dit : « un article ») ;
//   P1 le panneau (vrm-badge.js, vrm-pilule.js) : plus de « Tous mes comptes », le vendu du jour et le bénéfice sont ceux de CE compte
//      (jamais le chiffre de l'app pour tous), le geste en cours d'un autre compte ne s'affiche pas.
//  §6.1 : `--src <arbre d'avant>/vinted-sync-extension/background.js` ⇒ ROUGE ; `--mutation` : chaque règle réaffaiblie ⇒ ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const R = path.join(__dirname, '..');
const args = process.argv.slice(2), iS = args.indexOf('--src');
const SRC = iS >= 0 ? path.resolve(args[iS + 1]) : path.join(R, 'vinted-sync-extension', 'background.js');
const EXT = path.dirname(SRC);
const MUTATIONS = {
  autres: ['background.js', '  const autres = null;', "  const autres = msg && msg.tous ? await lignesComptesCarte(owner, d && d.uid).catch(() => null) : null;"],
  achatsTous: ['background.js', "const comptes = [{ id: uidIci, nom: '' }]", "const comptes = (await getStoredAccounts()).map((a) => ({ id: String(a.vinted_user_id), nom: a.login || '' }))"],
  santeTous: ['background.js', "const s = ici ? await santeComptes(String(ici)) : { comptes: [] };", 'const s = await santeComptes();',
    "comptes: ici ? (s.comptes || []).filter((c) => c && String(c.uid) === String(ici)) : [], vcFavDiag", 'vcFavDiag'],   // deux verrous : les deux tombent
  fileTous: ['background.js', "fileDuCompte(await vueFile(), await compteVintedDeLOnglet(sender).catch(() => null))", 'await vueFile()'],
  retraitsTous: ['background.js', "if (v) return v === uidIci;", 'if (v) return true;'],
  numeroDuCompte: ['background.js', "for (const e of Object.values((main && main.vinted_annonce_numeros) || {})) add(e && e.numero);", "for (const e of Object.values((main && main.vinted_annonce_numeros) || {})) add(e && String(e.accountId) === '70000002' && e.numero);"],
  doublonDuCompte: ['background.js', "GARDES_APP.numerosDouteux({ fiches: fiches || {},", "GARDES_APP.numerosDouteux({ fiches: Object.fromEntries(Object.entries(fiches || {}).filter(([, f]) => !ici || String(f && f.accountId) === String(ici))),"],
  venduTous: ['vrm-badge.js', "const l = lues9(listes), c = ventesJour9(l), h = ventesJour9(l, Date.now() - 864e5)", "lireChiffres9(); const x0 = chiffres9 && chiffres9.benefice; if (x0 && x0.auj) return { ca: x0.auj.ca, n: x0.auj.n, hier: null, age: '', compte: 'tous' }; const l = lues9(listes), c = ventesJour9(l), h = ventesJour9(l, Date.now() - 864e5)"],
  statsTous: ['background.js', "t[2] === iS && aLui((s.d.cpt || [])[t[3]])", 't[2] === iS'],
  piluleTous: ['vrm-pilule.js', "const x = action && e && e.plateforme === 'vinted' && e.site && e.site.id && String(action.uid) === String(e.site.id) ? action : null;", 'const x = action;'],
};
if (args.includes('--mutation')) {
  let rates = 0;
  for (const [k, [f, a, b, a2, b2]] of Object.entries(MUTATIONS)) {
    const d = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'un-compte-'));
    try {
      for (const x of fs.readdirSync(EXT)) fs.symlinkSync(path.join(EXT, x), path.join(d, x));
      const s = fs.readFileSync(path.join(EXT, f), 'utf8'); if (s.split(a).length !== 2 || (a2 && s.split(a2).length !== 2)) { console.log(`❌ ${k} : règle introuvable`); rates++; continue; }
      fs.unlinkSync(path.join(d, f)); fs.writeFileSync(path.join(d, f), (a2 ? s.replace(a2, () => b2) : s).replace(a, () => b));
      const r = spawnSync(process.execPath, [__filename, '--src', path.join(d, 'background.js')], { encoding: 'utf8', timeout: 300000 });
      const rouge = r.status === 1 && /❌/.test(r.stdout || '');
      console.log(`${rouge ? '✅' : '❌'} mutation ${k} ${rouge ? '⇒ rouge' : 'passe ENCORE'}`); if (!rouge) rates++;
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) restée(s) verte(s)` : '\n✅ chaque mutation rend l’audit rouge'); process.exit(rates ? 1 : 0);
}
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0; const dit = (b, q, d) => { b ? ok++ : ko++; console.log(`  ${b ? '✅' : '❌'} ${q}${b || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 500)}`); };

// ── Le monde inventé ────────────────────────────────────────────────────────
const T = Date.now(), H = 3600e3, iso = (t) => new Date(t).toISOString();
const A = '70000001', B = '70000002', C = '70000003';
const NOMS = { [A]: 'shop_alpha', [B]: 'shop_beta', [C]: 'shop_gamma' };
const COMPTES = [A, B, C].map((u) => ({ vinted_user_id: u, login: NOMS[u], domain: 'www.vinted.fr' }));
// Chaque compte a SES identifiants (préfixes 81/82/83), SES titres et SES montants : un seul repère suffit à voir une fuite.
const pre = { [A]: '81', [B]: '82', [C]: '83' }, nomArt = { [A]: 'Alpha', [B]: 'Beta', [C]: 'Gamma' }, prix = { [A]: '913.13', [B]: '42.00', [C]: '937.37' };
const annonces = (u) => Array.from({ length: 3 }, (_, i) => ({ id: Number(pre[u] + '00000' + i), title: `${nomArt[u]} basket ${i}`, price: { amount: prix[u], currency_code: 'EUR' }, is_hidden: false, is_closed: false, photos: [{ url: `https://images1.vinted.net/${pre[u]}${i}.jpg` }] }));
// (1er janv.) « vendue aujourd'hui » : il y a une heure, ou moins quand le jour (à Paris) vient de commencer — à 0 h 39, « une heure avant » est hier.
const DEPUIS_MINUIT = (() => { const [h, m, s] = new Date(T).toLocaleTimeString('fr-FR', { timeZone: 'Europe/Paris', hour12: false }).split(':').map(Number); return ((h % 24) * 3600 + m * 60 + s) * 1000; })(), AUJ = Math.min(H, Math.floor(DEPUIS_MINUIT / 2));
const ventes = (u) => Array.from({ length: 2 }, (_, i) => ({ transaction_id: Number(pre[u] + '10000' + i), conversation_id: Number(pre[u] + '20000' + i), item_id: Number(pre[u] + '00000' + i), title: `${nomArt[u]} vendue ${i}`, price: { amount: prix[u], currency_code: 'EUR' }, date: iso(T - (i ? 30 * H : AUJ)), status: i ? 'Commande finalisée' : 'Bordereau d’envoi envoyé au vendeur', transaction_user_status: i ? 'completed' : 'needs_action', opposite_user: { id: Number(pre[u] + '90000' + i), login: `acheteur_${nomArt[u].toLowerCase()}_${i}` } }));
const achats = (u) => [{ transaction_id: Number(pre[u] + '30000' + 1), conversation_id: Number(pre[u] + '40000' + 1), item_id: Number(pre[u] + '50000' + 1), title: `${nomArt[u]} achetée`, price: { amount: prix[u], currency_code: 'EUR' }, date: iso(T - 5 * H), status: 'Le colis est en route', transaction_user_status: 'shipped', opposite_user: { id: Number(pre[u] + '60000' + 1), login: `vendeur_${nomArt[u].toLowerCase()}` } }];
const inbox = (u) => [{ id: Number(pre[u] + '20000' + 0), unread: true, updated_at: iso(T - H), description: `Bonjour ${nomArt[u]}`, opposite_user: { id: Number(pre[u] + '90000' + 0), login: `acheteur_${nomArt[u].toLowerCase()}_0` }, item_count: 1 }];
// LES N° : A porte 1 à 20, C 21 à 40 (fiches par identité d'annonce) ; B a un N° 5 en DOUBLE avec A (le risque irréversible, §5).
const fiches = {};
for (let n = 1; n <= 40; n++) { const u = n <= 20 ? A : C; fiches[`${pre[u]}7${String(n).padStart(4, '0')}`] = { numero: String(n), accountId: u, title: `${nomArt[u]} rangée ${n}` }; }
fiches[`${pre[B]}000000`] = { numero: '5', accountId: B, title: 'Beta basket 0' };
const lignes = () => {
  const L = {
    main: { vinted_annonce_numeros: JSON.parse(JSON.stringify(fiches)), vinted_used_numeros: [], vinted_sale_overrides: {},
      // Ce que l'APP publie pour TOUS les comptes : jamais au panneau d'un compte.
      vrm_benefice_jours: { v: 4, at: T, jours: { [iso(T).slice(0, 10)]: [3, 913131, 0, 3, 1000, 913131, 0, 0] }, encours: {} },
      vrm_colis_retirer: { at: T - H, total: 3, vus: [], finis: [], colis: [
        [iso(T + 3 * 864e5).slice(0, 10), T - 2 * H, 'mondialrelay', `v:${A}:${pre[A]}300001`, 1, '', '', 'Alpha achetée', 0, [A, `${pre[A]}300001`, 913.13, '']],
        [iso(T + 3 * 864e5).slice(0, 10), T - 2 * H, 'mondialrelay', `v:${C}:${pre[C]}300001`, 1, '', '', 'Gamma achetée', 0, [C, `${pre[C]}300001`, 937.37, '']],
        [iso(T + 3 * 864e5).slice(0, 10), T - 2 * H, 'mondialrelay', `v:${B}:${pre[B]}300001`, 1, '', '', 'Beta achetée', 0, [B, `${pre[B]}300001`, 42, '']]] } },
    widget_stats: { mois: { ca: 913131, n: 77 }, capturedAt: iso(T) },
  };
  for (const u of [A, B, C]) {
    L[`harvest_${u}_listings`] = { type: 'listings', capturedAt: iso(T - 5 * 60000), nItems: 3, payload: { items: annonces(u) } };
    L[`harvest_${u}_orders_sold`] = { type: 'orders_sold', capturedAt: iso(T - 5 * 60000), nItems: 2, payload: { my_orders: ventes(u) } };
    L[`harvest_${u}_orders_purchased`] = { type: 'orders_purchased', capturedAt: iso(T - 5 * 60000), nItems: 1, payload: { my_orders: achats(u) } };
    L[`harvest_${u}_inbox`] = { type: 'inbox', capturedAt: iso(T - 60000), payload: { conversations: inbox(u) } };
    L[`harvest_${u}_billing`] = { type: 'billing', capturedAt: iso(T - 60000), payload: { balance: { amount: prix[u] } } };
  }
  return L;
};
const store = () => ({
  vrmJournal: { [A]: [{ t: T - H, s: 'offre_acceptee', p: 913 }], [B]: [{ t: T - H, s: 'offre_acceptee', p: 42 }], [C]: [{ t: T - H, s: 'offre_acceptee', p: 937 }] },
  vrmExclusMembres: { at: T, l: [{ site: 'vinted', id: `${pre[A]}9999`, compte: A }, { site: 'vinted', id: `${pre[C]}9999`, compte: C }, { site: 'vinted', id: `${pre[B]}9999`, compte: B }] },
  vrmActionEnCours: { v: 1, uid: A, actif: true, enCours: true, sorte: 'baisse', fait: 1, total: 9, maj: T },
  // La file des gestes : ce qui a été fait pour A, C et B (la file de l'extension sert TOUS les comptes ; le panneau, celui de l'onglet).
  vrmFile: { v: 1, pause: '', pauseAt: 0, entrees: [], faites: [A, C, B].map((u, i) => ({ id: 'f' + i, sorte: 'baisse', site: 'vinted', uid: u, num: '', itemId: `${pre[u]}000000`, titre: `${nomArt[u]} basket 0`, etat: 'fait', fin: T - H })) },
});
// Ce qui trahit A ou C : leur identifiant, leur nom, un identifiant d'objet (81…/83…), un titre, un montant.
const FUITE = new RegExp([A, C, NOMS[A], NOMS[C], 'Alpha', 'Gamma', 'alpha', 'gamma', '913[.,]13', '937[.,]37', '9131[.,]31', '\\b81\\d{5,}', '\\b83\\d{5,}'].join('|'));
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/catalog' }, frameId: 0 };
function monde(uid) {
  const f = faireFond({ src: SRC, lignes: lignes(), store: store(), connecte: uid, comptes: COMPTES, permis: true,
    vrm: (q) => (q.mode === 'permis' ? { status: 200, body: { ok: true, plan: 'pro', quota: null } } : null) });
  f.ctx.retourSurVinted = async () => ({ ok: true });
  f.ctx.offrePanneau = async () => ({ etat: 'lu', plan: 'pro', droits: { plateformes: ['vinted'], kops: true, numerosVrm: true, stock: true, compta: true } });
  f.ctx.iaOffertesReste = async () => null;
  const lus = []; const sb = f.ctx.sbGet; if (typeof sb === 'function') f.ctx.sbGet = async (u, ...x) => { lus.push(String(u)); return sb(u, ...x); };
  return { f, lus };
}
const avant = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r({ __delai: true }), ms))]);
// Les lectures que le panneau demande au fond (vrm-badge.js) : celles qui ne font que LIRE.
const ACTIONS = [['etat'], ['carteListes', { tous: true }], ['carteAchats'], ['santeCarte'], ['iaVue', { comptes: true }], ['fileLire'], ['pauseToutVue'], ['iaJournal'], ['membresExclus'],
  ['gestionLire'], ['accueilChiffres'], ['accueilEtat'], ['favorisCarte'], ['favorisMembres'], ['relancesCarte'], ['acheteursVue'], ['bilanAuto'], ['vacancesCarte'], ['miniEtat'], ['panneauEtat'],
  ['offresPage'], ['triConversations'], ['moderationCarte'], ['brouillonsCarte'], ['cloudCarte'], ['publierAussiEtat'], ['lbcRepubEtat'], ['premiersPas'], ['reponsesRapides'], ['apprisLire'],
  ['commeBleamLire'], ['offreCarte'], ['noteAcheteur'], ['prixMiniCarte'], ['vcSupprEtat'], ['lundiLu'], ['observation'], ['accueilVu'], ['capteReglage'], ['reglagesFavoris']];
// Ce que Julien doit encore confirmer (montré, dit) : la tuile « Tous tes comptes » (Gestion → `cg`), les chiffres de SA compta (URSSAF : une
// personne, tous comptes) — retirés du contrôle, et nommés dans le rapport.
const aConfirmer = (k, r) => { if (k !== 'gestionLire' || !r || typeof r !== 'object') return r; const c = JSON.parse(JSON.stringify(r)); for (const x of ['cg', 'main', 'pub', 'ext']) if (c.d && x in c.d) delete c.d[x]; for (const x of ['cg', 'main', 'pub', 'ext']) delete c[x]; return c; };

(async () => {
  console.log('U — les réponses du fond, onglet sur B (shop_beta)');
  const { f, lus } = monde(B);
  const reps = {};
  for (const [a, extra] of ACTIONS) {
    const r = await avant(f.envoyer(Object.assign({ from: 'vrm-badge', action: a }, extra || {}), ONGLET), 8000).catch((e) => ({ __err: String(e && e.message) }));
    reps[a] = r;
  }
  const fuites = Object.entries(reps).map(([k, r]) => [k, JSON.stringify(aConfirmer(k, r) === undefined ? null : aConfirmer(k, r)) || '']).filter(([, s]) => FUITE.test(s)).map(([k, s]) => [k, (s.match(new RegExp('.{0,60}(' + FUITE.source + ').{0,40}')) || [''])[0]]);
  dit(!fuites.length, `U1 aucune réponse au panneau ne porte A ni C (${ACTIONS.length} lectures : noms, identifiants, titres, montants)`, fuites);
  const L = reps.carteListes || {}, Ac = reps.carteAchats || {};
  dit(L.compte && String(L.compte.id) === B && L.autres == null, 'U1 « Tous les comptes » demandé : le compte de l’onglet seul, `autres` vide', { compte: L.compte, autres: L.autres });
  dit(Array.isArray(Ac.groupes) && Ac.groupes.length === 1 && String(Ac.groupes[0].id) === B, 'U1 Achats : le groupe de B seul', (Ac.groupes || []).map((g) => g.id));
  const s = JSON.stringify(reps);
  dit(/Beta basket/.test(s) && /Beta vendue/.test(s) && /Beta achetée/.test(s), 'U2 les annonces, ventes et achats de B sont là (le filtre ne vide pas tout)', { ann: /Beta basket/.test(s), v: /Beta vendue/.test(s), a: /Beta achetée/.test(s) });
  const ret = ((Ac.retraits && Ac.retraits.liste) || []).map((x) => x.id);
  dit(ret.length === 1 && ret[0] === `v:${B}:${pre[B]}300001`, 'U2 colis à retirer : celui de B seul', ret);
  const fa = (((reps.fileLire || {}).file || {}).faites || []).map((x) => x.titre);
  dit(fa.length === 1 && fa[0] === 'Beta basket 0', 'U2 la file des gestes : ceux de B seul', fa);
  // (à confirmer par Julien) la compta de Gestion (URSSAF, CA déclaré : UNE personne, tous ses comptes) relit `main` — retirée du contrôle.
  const autresLus = lus.map(decodeURIComponent).filter((u) => !/vinted_urssaf_mois/.test(u)).filter((u) => new RegExp(`harvest_(${A}|${C})_|vrm_benefice_jours|widget_stats`).test(u));
  dit(!autresLus.length, 'U3 aucune ligne d’un autre compte lue, ni le bénéfice ni le mois de TOUS les comptes (filtrer AVANT de lire)', autresLus.map(decodeURIComponent).slice(0, 6));

  console.log('U4 — onglet dont le compte n’est pas su');
  { const m = monde(null); m.f.ctx.compteConnecte = async () => null;
    const out = [];
    for (const a of ['carteAchats', 'santeCarte', 'fileLire', 'pauseToutVue', 'iaJournal', 'membresExclus']) { const r = await avant(m.f.envoyer({ from: 'vrm-badge', action: a }, ONGLET), 8000).catch(() => null); out.push([a, JSON.stringify(r) || '']); }
    const bad = out.filter(([, x]) => /Alpha|Beta|Gamma|shop_|\b8[123]\d{5,}/.test(x));
    dit(!bad.length, 'U4 compte pas su ⇒ rien de personnel, jamais un repli sur tous les comptes', bad.map(([a, x]) => [a, x.slice(0, 160)])); }

  console.log('N — la numérotation reste GLOBALE au compte VRM');
  { const n = await f.ctx.reserverNumeroPourOnglet(7, 'www.vinted.fr').catch((e) => ({ err: String(e) }));
    dit(n && n.ok && n.numero === '41', `N1 A et C portent 1 à 40 : le nouvel article de B reçoit le 41 (reçu : ${n && (n.numero || n.raison || n.err)})`, n);
    const m2 = monde(B); const n2 = m2.f.ctx.prochainNumeroDe(m2.f.lignes.main, { attente: { 41: { uid: C, at: iso(T) } }, items: {} });
    dit(n2 === '42', 'N1 un 41 déjà montré à C (réservé) ⇒ B reçoit le 42, jamais un N° qui chevauche', n2);
    const dt = f.ctx.douteDesNumeros(['5'], f.lignes.main.vinted_annonce_numeros, B);
    dit(dt && dt.doubles && dt.doubles.length === 1 && dt.doubles[0].num === '5' && (dt.doubles[0].titres || []).length === 2, 'N2 un doublon de N° entre A et B se voit onglet B ouvert', dt);
    dit(dt && !FUITE.test(JSON.stringify(dt)) && (dt.doubles[0].titres || []).includes('Beta basket 0'), 'N2 … le titre de B est dit, celui de A non (« un article »)', dt); }

  console.log('P — le panneau');
  const lireExt = (x) => { try { return fs.readFileSync(path.join(EXT, x), 'utf8'); } catch (_) { return ''; } };
  const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
  const VB = sansCom(lireExt('vrm-badge.js')), VP = lireExt('vrm-pilule.js');
  dit(!/action: 'carteListes'[^}]*tous:/.test(VB) && !/data-portee-b=/.test(VB) && !/\bautresHtml\(/.test(VB), 'P1 plus de « Tous mes comptes » au panneau (ni bascule, ni liste des autres)');
  // Le vendu du jour : on EXÉCUTE vendu9 avec, côté app, 150 € publiés pour TOUS les comptes, et 42 € vendus aujourd'hui par B.
  const bloc = (debut) => { const i = VB.indexOf(debut); if (i < 0) return ''; if (/^(?:const|let) /.test(debut)) return VB.slice(i, VB.indexOf('\n', i)); return VB.slice(i, VB.indexOf('\n  }\n', i) + 4); };
  let V = null;
  try {
    const src = [bloc('const jourP9 = '), bloc('function ventesJour9('), bloc('function lues9('), bloc('function vendu9(')].join('\n');
    const fn = new Function('listes', 'chiffres9', `const LISTES = false, enPro9 = () => true, lireChiffres9 = () => {}, TU = (k) => k, calcKo9 = 0, lectureLue9 = () => true, vrmALire = () => false;\n${src}\nreturn vendu9();`);
    const vb = (L.ventes && L.ventes.liste) || [];
    V = fn({ plateforme: 'vinted', compte: { nom: NOMS[B] }, ventes: Object.assign({}, L.ventes, { liste: vb }), annonces: L.annonces }, { benefice: { auj: { n: 3, ca: 150 }, hier: { ca: 90 } } });
  } catch (e) { V = { err: String(e && e.message) }; }
  dit(V && V.ca === 42 && V.n === 1 && V.compte === NOMS[B], `P1 « Vendu aujourd’hui » = celui de B (42 €), jamais les 150 € publiés pour tous les comptes`, V);
  let x = 'absent';
  try {
    const i = VP.indexOf('  function etatDe('), j = VP.indexOf('\n  }\n', i) + 4;
    x = new Function('action', `const U = { serieVoix: () => null }, T = (k) => k, hm = String;\n${VP.slice(i, j)}\nreturn etatDe(null, { plateforme: 'vinted', site: { id: '${B}' } });`)(store().vrmActionEnCours);
  } catch (e) { x = String(e && e.message); }
  dit(x === null, 'P1 la pastille ne dit pas le geste en cours d’un AUTRE compte (A baisse ses prix)', x);
  // (2 janv. 2027 — « 109 000 € » dans les Statistiques du panneau) trois comptes publiés ensemble : le fond n'en donne qu'UN, au centime.
  console.log('S — les Statistiques du panneau : un seul compte');
  { const B3 = require('./bancs/_gestion-donnees.cjs').base('gros', { maintenant: Date.parse('2026-12-26T17:00:00Z') }), g = B3.ventes.filter((v) => v.compte === 'so_vintage'), c = (L) => L.reduce((t, v) => t + Math.round(v.prix * 100), 0);
    const R = require('esbuild').buildSync({ entryPoints: [require('path').join(__dirname, '..', 'src/gestionExt/deltas.js')], bundle: true, write: false, format: 'cjs' }).outputFiles[0].text, X = { exports: {} }; new Function('module', 'exports', R)(X, X.exports);
    const m = monde(B), D = m.f.ctx.GESTION_DELTAS || X.exports, s1 = D.statsDuCompte(B3.s, { site: 'Vinted', noms: ['so_vintage', '9'] }), recu = Object.values(s1.rj).reduce((t, x) => t + x[0], 0), fin = g.filter((v) => v.verse && !v.sansDate);
    dit(s1.v.length === g.length && s1.v.reduce((t, x) => t + x[1], 0) === c(g) && g.length < B3.ventes.length, `S1 ${g.length} ventes sur ${B3.ventes.length}, ${c(g) / 100} € (pas ${c(B3.ventes) / 100} €)`, [s1.v.length, g.length]);
    dit(recu === c(fin), 'S2 le reçu de ce compte, au centime', [recu, c(fin)]);
    dit(!/shop_sophie|atelier_sophie/.test(JSON.stringify(s1)) && s1.pts == null && s1.off == null, 'S3 aucun autre compte nommé, rien de commun à tous'); dit(s1.top.length > 0 && s1.top.every((t) => t[7] === 'so_vintage'), 'S4 ses meilleures ventes seulement');
    dit(D.statsDuCompte(B3.s, { site: 'Vinted', noms: [] }) === null, 'S5 compte pas su ⇒ rien'); }
  console.log(`\n${ko ? '❌' : '✅'} un compte au panneau : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
