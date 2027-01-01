// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LE PANNEAU ET L'APP DISENT LE MÊME NOMBRE (28 déc., v18-stats)        node scripts/audit-stats-compte.cjs [--mutation]
// ════════════════════════════════════════════════════════════════════════════
// Julien (28 déc.) : « l'extension affiche les données du compte Vinted connecté, l'application fait un global de tous les comptes
// connectés ; tout doit être méticuleusement fiable ». §5 « Les chiffres » : une notion, une règle, un propriétaire ; l'extension
// porte une COPIE fabriquée par script (scripts/recopier-gardes-extension.cjs), jamais une jumelle écrite à la main.
//
// On EXÉCUTE, sur UN monde inventé à trois comptes Vinted (shop_a, shop_b, shop_c — shop_c écarté des totaux) :
//   · l'extension : le VRAI background.js (scripts/_fond-vm.cjs, `carteListes` au nom de CHAQUE compte connecté), la VRAIE page
//     d'Accueil du panneau (vrm-badge.js `accueilHtml`, vrm-accueil.js `page` et `parJour`) ;
//   · l'app : sa règle VENDU (`ventesFaites`, api/_lib/ventes-regle.js — le miroir d'App.jsx vérifié par audit-bilan-semaine) et son
//     écart des comptes (`compteEcarteChoix` sur `comptesHorsTotaux`, la règle de la coque), sur les MÊMES commandes.
// Et on exige, pour chaque compte X et chaque notion (ventes du jour, ventes et CA sur 7 et 30 jours, « au moins ») :
//     panneau(X) === app filtrée sur X ;  app (tous) === somme des panneaux des comptes COMPTÉS (l'écarté n'y est pas).
// Cas limites : vente annulée (en français et en allemand), remboursée (`failed`), en litige (suspendue), au prix illisible, dans une
// autre devise (GBP), en double dans la liste, finalisée sans date de versement, annonce en pause (masquée) ; puis la portée DITE
// (« Ce compte : shop_a », « Tous tes comptes » sur ce qui vient de l'app) et l'âge du bénéfice compté sur les comptes comptés
// (un compte PERSONNEL ou coupé au panneau ne le fait pas vieillir, comme dans l'app).
// Aucune donnée réelle : tout est inventé ici (le dépôt est public).
// §6.1 : `--ext <dossier>` = l'extension d'avant ⇒ ROUGE ; `--mutation` : chaque règle réaffaiblie ⇒ ROUGE.
'use strict';
process.env.TZ = 'Europe/Paris';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const args = process.argv.slice(2), iE = args.indexOf('--ext');
const EXT = iE >= 0 ? path.resolve(args[iE + 1]) : path.join(R, 'vinted-sync-extension');
const M = {
  'regle-app-absente': ['background.js', "        const r = GARDES_APP.ventesFaites({ vinted: [src] });\n        x.vf = r.lignes.length ? true : r.nonComptees.length ? null : false; x.vfEur = r.lignes.length ? r.lignes[0].eur : null;", ''],
  'etat-liste-pas-frais': ['background.js', 'const src = x._frais ? Object.assign({}, o, { status: x._frais.status, transaction_user_status: x._frais.tus }) : o;', 'const src = o;'],
  'au-moins-tu': ['vrm-accueil.js', 'if (t >= de && x.vf === null) partiel = true;', ''],
  'jour-au-moins-tu': ['vrm-badge.js', 'const ventesJourAuMoins = vjSu && vjL.some((x) => x.vf === null);', 'const ventesJourAuMoins = false;'],
  'jour-regle-main': ['vrm-badge.js', 'vjL.filter((x) => (x.vf !== undefined ? x.vf === true : x.etat !== \'annulee\' && x.vendue !== false)).length', 'vjL.filter((x) => x.etat !== \'annulee\' && x.vendue !== false).length'],
  'portee-tue': ['vrm-badge.js', "portee: l.plateforme === 'vinted' && nomCompte !== '—' ? { compte: nomCompte } : null,", 'portee: null,'],
  'age-perso-compte': ['background.js', "const hors = GARDES_APP.comptesHorsTotaux(m.vinted_accounts_hidden || [], m.vrm_roles_comptes)", "const hors = new Set((m.vinted_accounts_hidden || []).map(String))"],
};
if (args.includes('--mutation')) {
  let rates = 0;
  for (const [k, [f, a, b]] of Object.entries(M)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'stats-compte-'));
    try {
      for (const x of fs.readdirSync(EXT)) if (/\.js$/.test(x)) fs.symlinkSync(path.join(EXT, x), path.join(d, x));
      const s = fs.readFileSync(path.join(EXT, f), 'utf8'); if (s.split(a).length !== 2) { console.log(`❌ ${k} : règle introuvable`); rates++; continue; }
      fs.unlinkSync(path.join(d, f)); fs.writeFileSync(path.join(d, f), s.replace(a, () => b));
      let rouge = false; try { execFileSync(process.execPath, [__filename, '--ext', d], { stdio: 'pipe', timeout: 240000 }); } catch (e) { rouge = e.status === 1; }
      console.log(`${rouge ? '✅' : '❌'} mutation ${k} ${rouge ? '⇒ rouge' : 'passe ENCORE'}`); if (!rouge) rates++;
    } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  process.exit(rates ? 1 : 0);
}
const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8'), VB = lire('vrm-badge.js');
const { faireFond } = require('./_fond-vm.cjs');
let ok = 0, ko = 0; const dit = (b, q, d) => { b ? ok++ : ko++; console.log(`  ${b ? '✅' : '❌'} ${q}${b || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
const essai = async (q, f) => { try { await f(); } catch (e) { dit(false, q, String((e && e.stack) || e).slice(0, 400)); } };

// ── Le monde inventé ──────────────────────────────────────────────────────────
const T = Date.now(), H = 3600000, J = 24 * H, iso = (t) => new Date(t).toISOString();
const minuit = (t, k = 0) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k).getTime(); };
// Des heures sûres : jamais à cheval sur minuit (le jour J à midi, ou maintenant si l'on est le matin).
const aJ = (k) => Math.min(T - 60000, minuit(T, -k) + 12 * H);
const COMPTES = [{ vinted_user_id: '111', login: 'shop_a' }, { vinted_user_id: '222', login: 'shop_b' }, { vinted_user_id: '333', login: 'shop_c' }];
const HORS = ['333'];   // shop_c écarté des totaux par son choix (`vinted_accounts_hidden`)
let nTx = 500000;
const v = (k, x = {}) => Object.assign({ transaction_id: ++nTx, conversation_id: nTx + 9000000, item_id: nTx + 1000, title: 'Article ' + nTx, price: { amount: '40.00', currency_code: 'EUR' }, date: iso(aJ(k)), status: 'Commande finalisée', transaction_user_status: 'completed' }, x);
const VENTES = {
  111: [v(0, { price: { amount: '55.50', currency_code: 'EUR' } }), v(0, { status: 'Bordereau d’envoi envoyé au vendeur', transaction_user_status: 'needs_action', price: { amount: '30.00', currency_code: 'EUR' } }),
    v(0, { status: 'Commande annulée', transaction_user_status: 'failed' }),                          // annulée : pas une vente
    v(0, { status: 'Bestellung storniert', transaction_user_status: '' }),                            // annulée aujourd'hui, en allemand
    v(0, { price: { amount: '20.00', currency_code: 'GBP' } }),                                       // vendue aujourd'hui, argent pas su en euros ⇒ « 2+ »
    v(1, { status: 'Bestellung storniert', transaction_user_status: '' }),                            // annulée, en allemand (`statutFr`)
    v(2, { status: 'Le colis est en route', transaction_user_status: 'failed' }),                     // remboursée selon Vinted : « à vérifier », au moins
    v(3, { price: { amount: '25.00', currency_code: 'GBP' } }),                                       // autre devise : vendue, argent pas su en euros
    v(4, { price: null }),                                                                            // prix illisible : vendue, au moins
    v(5, { status: 'Transaction suspendue', transaction_user_status: '' }),                           // litige : hors de l'argent
    v(9, { price: { amount: '18.90', currency_code: 'EUR' } }), v(20, { price: { amount: '64.00', currency_code: 'EUR' } })],
  222: [v(0, { price: { amount: '12.00', currency_code: 'EUR' } }), v(6, { price: { amount: '33.30', currency_code: 'EUR' } }), v(12), v(29, { price: { amount: '99.99', currency_code: 'EUR' } })],
  333: [v(0, { price: { amount: '70.00', currency_code: 'EUR' } }), v(2)],
};
VENTES[222].push(Object.assign({}, VENTES[222][1]));   // la même commande deux fois dans la liste : comptée UNE fois
// Une commande dont la TRANSACTION, relue après la liste, dit « annulée » : l'état le plus frais gagne (§5), pour le panneau ET la règle.
const fraiche = v(1, { status: 'Le colis est en route', transaction_user_status: 'shipped' }); VENTES[111].push(fraiche);
const lignesDe = (main) => {
  const L = { main: Object.assign({ vinted_annonce_numeros: {}, vinted_accounts_hidden: HORS }, main || {}), vinted_listing_dates: {} };
  for (const c of COMPTES) {
    const u = c.vinted_user_id;
    L[`harvest_${u}_orders_sold`] = { type: 'orders_sold', capturedAt: iso(T - 10 * 60000), nItems: new Set(VENTES[u].map((o) => o.transaction_id)).size, payload: { my_orders: VENTES[u] } };
    L[`harvest_${u}_listings`] = { type: 'listings', capturedAt: iso(T - 5 * 60000), nItems: 2, payload: { items: [{ id: 8000 + Number(u), title: 'En vente', price: { amount: '20' }, is_hidden: false, photos: [] }, { id: 9000 + Number(u), title: 'En pause', price: { amount: '20' }, is_hidden: true, photos: [] }] } };
    L[`harvest_${u}_inbox`] = { type: 'inbox', capturedAt: iso(T - 60000), payload: { conversations: [] } };
  }
  L[`harvest_111_txn_${fraiche.transaction_id}`] = { type: 'txn', capturedAt: iso(T - 60000), payload: { transaction: { id: fraiche.transaction_id, status: 520, status_title: 'Commande annulée', item_id: fraiche.item_id } }, status: 520, status_title: 'Commande annulée' };
  return L;
};
const ON = { tab: { id: 7, url: 'https://www.vinted.fr/catalog' } };
const monde = (u, main) => { const f = faireFond({ src: path.join(EXT, 'background.js'), connecte: u, lignes: lignesDe(main), comptes: COMPTES.map((c) => ({ ...c, domain: 'www.vinted.fr' })) }); f.ctx.compteConnecte = async () => u; f.ctx.retourSurVinted = async () => ({ ok: true }); return f; };

// ── La vraie page d'Accueil (vrm-badge.js `accueilHtml` + vrm-accueil.js) — même banc qu'audit-panneau-vrai ───────────────────────
function bloc(debut) {
  const i = VB.indexOf(debut); if (i < 0) return '';
  if (/^(?:const|let) /.test(debut)) { const l = VB.indexOf('\n', i); return VB.slice(i, l); }
  const fin = VB.indexOf('\n  }\n', i), l1 = VB.indexOf('\n', i); return /\}\s*$/.test(VB.slice(i, l1)) ? VB.slice(i, l1) : VB.slice(i, fin + 4);
}
const TU = (k, x) => k + (x ? JSON.stringify(x) : ''), esc = (x) => String(x ?? '');
globalThis.VRM_ACCUEIL = undefined; (0, eval)(lire('vrm-ui.js')); (0, eval)(lire('vrm-accueil.js'));
const A = globalThis.VRM_ACCUEIL;
function accueil(L, { plan = 'pro', chiffres = null } = {}) {
  const src = [bloc('function vrmALire('), bloc('const imprimable = '), bloc('const lotImp9 = '), bloc('function lues9('), bloc('const lectureLue9 = '), bloc('function stockCalc9('), bloc('const jourP9 = '), bloc('function ventesJour9('), bloc('function benef9('), bloc('const AC9_ROUTE = '), bloc('const compteAllumee17 = '), bloc('function nAllumees17('), bloc('const ditAllumees17 = '), bloc('function accueilHtml(')].join('\n');
  const vides = ['restrictionsAccueilHtml', 'revenusHtml31', 'aussiIciHtml6', 'miniIciHtml6', 'progVerifHtml', 'moderationHtml', 'premiersPasHtml', 'numProposesHtml', 'lundiHtml6', 'refusAccueil9', 'barre9', 'offreAccueilHtml', 'noteAccueilHtml', 'etqDit9', 'accueilEtatHtml', 'retraitsTableHtml', 'boutonImp6', 'transpHtml6', 'vig9', 'vignette', 'deposeTxt7'];
  let d = null; const PG = { page: (x) => { d = x.d; return A.page(x); }, CSS_PAGE: '' };
  const f = new Function('listes', 'achatsV', 'chiffres9', 'offre', 'TU', 'esc', 'PG0', `const LOC6 = () => 'fr-FR', etatIaR9 = () => ({ on: null }), venduTete9 = () => undefined, heroVendu9 = () => '', somme9 = () => null; let calcKo9 = 0; const accJours9 = 7, dejaImp9 = {}; ${vides.map((x) => `const ${x} = () => '';`).join('')}
    const globalThis = { VRM_ACCUEIL: PG0, VRM_OFFRES: {} }, offreE = () => offre, toutPlan = (p) => p === 'pro' || p === 'illimite', proPlan = (p) => p === 'pro' || p === 'illimite' || p === 'solo', tel10 = () => false, chargerAchats = () => {}, lireChiffres9 = () => {}, achatsAt = Date.now(), autoItems6 = () => [], bmLu = () => null, compte8 = () => 0, acheteursAccueil9 = () => [], pageMontree6 = () => true, LANGUE_P = () => 'fr-FR',
      NOM_OFFRE = {}, PAGES6 = {}, ETAT_V6 = { pas_su: ['x'] }, eurosL = String, euroTxt = String, depuis = String, impEnVol = false, impEtat = null, calcVol9 = false;
    ${src}\n return accueilHtml({ plateforme: 'vinted', site: {} });`);
  const achats = { compte: '111', ok: true, groupes: COMPTES.map((c) => ({ id: c.vinted_user_id, lecture: { etat: 'lu', at: T }, achats: [] })) };
  return { html: f(L, achats, chiffres, { etat: 'lu', plan, droits: {} }, TU, esc, PG), d };
}

// ── L'app : SA règle, sur les mêmes commandes ─────────────────────────────────
(async () => {
  const VR = await import(path.join(R, 'api', '_lib', 'ventes-regle.js'));
  const RC = await import(path.join(R, 'src', 'rolesComptes.js'));
  const avecCompte = (u) => VENTES[u].map((o) => Object.assign({}, o, { _acc: COMPTES.find((c) => c.vinted_user_id === u) }, o === fraiche ? { status: 'Commande annulée', transaction_user_status: '' } : {}));
  // ⚠️ L'app lit l'état de la liste (`ventesFaites`) ; l'état plus frais de la transaction lui est servi ici tel que le panneau le
  //    voit, pour juger la RÈGLE. L'écart d'ENTRÉE (la coque ne relit pas la transaction pour VENDU) est nommé dans le rapport.
  const toutes = COMPTES.flatMap((c) => avecCompte(c.vinted_user_id));
  const hors = RC.comptesHorsTotaux(HORS, {}), ecarte = (u) => VR.compteEcarteChoix(u, hors, {});
  const app = VR.ventesFaites({ vinted: toutes, cachee: (o) => ecarte(o && o._acc && o._acc.vinted_user_id) });
  const parCompte = (u) => VR.ventesFaites({ vinted: avecCompte(u) });   // le filtre « ce compte » de l'app : ses commandes seules
  const fen = (n) => minuit(T, -(n - 1));
  const notion = (r, n) => {
    const de = n === 1 ? minuit(T) : fen(n), l = r.lignes.filter((x) => x.ts >= de);
    return { n: l.length, c: Math.round(l.reduce((s, x) => s + x.eur, 0) * 100), auMoins: r.nonComptees.some((x) => x.ts == null || x.ts >= de) };
  };
  const ext = {};
  await essai('Le panneau de chaque compte = l’app filtrée sur ce compte', async () => {
    for (const c of COMPTES) {
      const u = c.vinted_user_id, f = monde(u);
      const L = await f.envoyer({ from: 'vrm-badge', action: 'carteListes' }, ON);
      const p = accueil(L), K = p.d && p.d.nombres;
      const a = parCompte(u), e = {};
      for (const n of [7, 30]) { const pj = A.parJour(L.ventes, n, T); e[n] = pj ? { n: pj.n, c: Math.round(pj.eur * 100), auMoins: !!pj.auMoins } : null; }
      e[1] = K ? { n: K.ventesJour, auMoins: !!K.ventesJourAuMoins } : null;
      ext[u] = e;
      for (const n of [1, 7, 30]) {
        const x = notion(a, n), y = e[n];
        const memes = y && y.n === x.n && (n === 1 || y.c === x.c) && y.auMoins === x.auMoins;
        dit(memes, `${c.login} · ${n === 1 ? 'ventes du jour' : `ventes et CA sur ${n} jours`} : panneau ${y ? `${y.n}${y.c != null ? ' · ' + y.c / 100 + ' €' : ''}${y.auMoins ? ' (au moins)' : ''}` : '—'} = app ${x.n}${n === 1 ? '' : ' · ' + x.c / 100 + ' €'}${x.auMoins ? ' (au moins)' : ''}`, { panneau: y, app: x });
      }
      // La page dit le nombre de la règle (data-n du graphique, la tuile du jour) et « 2+ » quand une vente du jour n'a pas d'argent lisible.
      const pj7 = A.parJour(L.ventes, 7, T), g = /data-mz-graphe="7" data-n="(\d+)"/.exec(p.html);
      dit(!!g && Number(g[1]) === (pj7 && pj7.n), `${c.login} · le graphique dessine le nombre de la règle`, g && g[1]);
      const tuile = /data-accueil="v6_ventes_jour" data-n="[^"]*"><span>[\s\S]*?<\/span><b>([^<]*)<\/b>/.exec(p.html);
      dit(!!tuile && tuile[1] === `${K.ventesJour}${K.ventesJourAuMoins ? '+' : ''}`, `${c.login} · la tuile du jour : « ${tuile && tuile[1]} »`, tuile && tuile[1]);
      // LA PORTÉE, DITE : « Ce compte : shop_x ».
      dit(new RegExp(`data-mz-portee="compte">mz_portee_compte\\{"c":"${c.login}"\\}<`).test(p.html), `${c.login} · « Ce compte : ${c.login} » au-dessus des nombres`);
      // 31 déc. (Julien : « dans l'extension où le compte Vinted est connecté, il n'y ait vraiment que les gens du compte Vinted connecté.
      //   Pas les autres. ») <un-compte-regle> : plus aucun chiffre de TOUS les comptes dans le panneau d'UN compte — ni « Tous tes comptes »
      //   sur les colis à retirer, ni sur le bénéfice (celui de CE compte, sur SES ventes). Remplace l'attente du 30 déc.
      dit(!/mz_portee_tous|portee_tous/.test(p.html) && !/data-mz-pro="achats"/.test(p.html), `${c.login} · aucun « Tous tes comptes » dans le panneau d’un compte`, (p.html.match(/.{80}portee_tous.{40}/) || [])[0]);
      // L'annonce en pause (masquée par Vinted) n'est pas « en vente », dans le panneau comme dans la règle <enligne-regle>.
      dit(K && K.enVente === 1, `${c.login} · en vente : 1 (l’annonce en pause n’y est pas)`, K && K.enVente);
    }
  });
  await essai('L’app (tous) = la somme des comptes comptés', async () => {
    for (const n of [1, 7, 30]) {
      const g = notion(app, n), inclus = COMPTES.map((c) => c.vinted_user_id).filter((u) => !ecarte(u));
      const somme = inclus.reduce((s, u) => s + ((ext[u] && ext[u][n] && ext[u][n].n) || 0), 0);
      const sommeC = n === 1 ? null : inclus.reduce((s, u) => s + ((ext[u] && ext[u][n] && ext[u][n].c) || 0), 0);
      const auMoins = inclus.some((u) => ext[u] && ext[u][n] && ext[u][n].auMoins);
      dit(somme === g.n && (n === 1 || sommeC === g.c) && auMoins === g.auMoins, `${n === 1 ? 'ventes du jour' : n + ' jours'} : app ${g.n}${n === 1 ? '' : ' · ' + g.c / 100 + ' €'} = shop_a + shop_b ${somme}${n === 1 ? '' : ' · ' + sommeC / 100 + ' €'} (shop_c écarté)`, { app: g, somme, sommeC, auMoins });
    }
    const avecHors = COMPTES.reduce((s, c) => s + ((ext[c.vinted_user_id] && ext[c.vinted_user_id][30] && ext[c.vinted_user_id][30].n) || 0), 0);
    dit(avecHors > notion(app, 30).n, 'le compte écarté a SES chiffres dans SON panneau, mais n’entre pas dans le total de l’app', { avecHors });
  });
  await essai('Les cas limites, nommés', async () => {
    const a = parCompte('111'), e = ext['111'] && ext['111'][30];
    dit(a.lignes.length === 4 && e && e.n === 4, 'shop_a : 4 ventes comptées (annulée, « storniert », remboursée, litige, GBP, prix illisible, transaction annulée : hors du compte)', { app: a.lignes.length, panneau: e });
    dit(a.nonComptees.length === 4 && e && e.auMoins === true && ext['111'][1].auMoins === true, 'shop_a : 4 ventes faites sans argent lisible (deux en GBP, prix illisible, « à vérifier ») ⇒ « au moins », « 2+ » aujourd’hui', a.nonComptees.map((x) => x.raison));
    const b = parCompte('222');
    dit(b.lignes.length === 4 && ext['222'] && ext['222'][30] && ext['222'][30].n === 4, 'shop_b : la commande en double compte une fois', { app: b.lignes.length, panneau: ext['222'] && ext['222'][30] });
    dit(ext['222'] && ext['222'][30] && ext['222'][30].auMoins === false, 'shop_b : tout est lisible ⇒ jamais « au moins »');
  });
  await essai('L’âge du bénéfice : les comptes comptés par l’app, rien d’autre', async () => {
    const at = T - 2 * J;
    const f = monde('111', { vrm_roles_comptes: { 222: 'perso' } });
    const n = await f.ctx.ventesDepuisCalcul(at);
    const attendu = VR.ventesFaites({ vinted: toutes, cachee: (o) => VR.compteEcarteChoix(o._acc.vinted_user_id, RC.comptesHorsTotaux(HORS, { 222: 'perso' }), {}) }).lignes.length
      + VR.ventesFaites({ vinted: toutes, cachee: (o) => VR.compteEcarteChoix(o._acc.vinted_user_id, RC.comptesHorsTotaux(HORS, { 222: 'perso' }), {}) }).nonComptees.length;
    const depuis = (u) => VENTES[u].filter((o) => Date.parse(o.date) > at && VR.classifyOrderStatus(o.status) !== 'cancelled').length;
    dit(n === depuis('111'), `vendues depuis le calcul : ${n} = celles de shop_a seul (shop_b personnel, shop_c écarté)`, { n, shop_a: depuis('111'), attendu });
  });
  console.log(`\n${ko ? '❌' : '✅'} panneau = app filtrée, sur ${COMPTES.length} comptes : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
