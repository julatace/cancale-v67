// ════════════════════════════════════════════════════════════════════════════
//  audit-repub-dans-panneau — 29 déc. (Julien, 5.818.1 : « j'ai appuyé sur Republier pour aller faire les réglages. Ça a coupé
//  l'extension, ça m'a ouvert sur un onglet » ; photo : un onglet « VRM - onglet de travail » sur vinted.COM/items/new alors
//  que son onglet est vinted.fr, « avant même que je commence les réglages »).
//  On EXÉCUTE le vrai `background.js` (`_fond-vm.cjs`) :
//   R1 · le contrôle avant (`atelierVerifier`, ce que « Republier » demande en ouvrant ses réglages) n'ouvre AUCUN onglet,
//        ne fait naviguer aucun onglet et ne prend pas d'onglet de travail ;
//   R2 · au départ, sans onglet Vinted de ce compte : AUCUN onglet de travail n'est ouvert (ni épinglé, ni petite fenêtre) —
//        refus « onglet » (le panneau dit « Ouvre vinted.fr ») ;
//   R3 · le compte rangé sur vinted.com, SON onglet sur vinted.fr (le cookie y nomme CE compte) : c'est SON onglet qui est
//        pris, aucun onglet n'est ouvert ;
//   R4 · la page « Vendre » d'une lecture de grille va sur le pays de l'onglet pris (vinted.fr), jamais sur celui rangé.
//  `--src chemin` : une autre copie de background.js (preuve sur le code d'avant, §6.1).
//  `--mutation verif|creer|pays` : la règle réaffaiblie ⇒ l'audit DOIT être rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const MUT = arg('--mutation');
let src = cheminSource();
const muter = (a, b) => { const t = fs.readFileSync(src, 'utf8'); const m = t.replace(a, b); if (m === t) { console.error('mutation introuvable'); process.exit(2); } src = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'repub-panneau-')), 'background.js'); fs.writeFileSync(src, m); };
if (MUT === 'verif') muter("{ id, lirePage: false }", "{ id, lirePage: true }");
if (MUT === 'creer') muter("if (opts.creer !== true) { noterDiag('travail_pas_ouvert'); return { refus: 'onglet' }; }", '');
if (MUT === 'pays') muter("if (!t && uid) { try { for (const o of await ongletsDuCompte(", "if (false) { try { for (const o of await ongletsDuCompte(");
let ko = 0;
const dit = (ok, quoi, detail) => { console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || detail === undefined ? '' : '  — ' + detail)); if (!ok) ko++; };
const ACC = [{ vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.com', access_token: 'jeton' }];
const SON_ONGLET = () => [{ id: 7, url: 'https://www.vinted.fr/member/111', status: 'complete', active: true, windowId: 1, index: 0 }];
function monter(onglets) {
  const f = faireFond({ src, comptes: ACC, onglets });
  const { ctx } = f;
  ctx.paysDuCompte = async () => 'www.vinted.com';                 // le pays rangé pour le compte (son cookie .com)
  ctx.compteDuPays = async (h) => (/vinted\.(fr|com)$/.test(String(h)) ? '111' : null);   // le cookie nomme CE compte sur .fr
  ctx.compteConnecte = async () => '111';
  ctx.sessionPageExpiree = async () => false;
  ctx.gardeStricte = async () => null; ctx.gardeLecture = async () => null;
  ctx.avecVinted = (fn) => fn();
  ctx.attendreOnglet = async () => true;
  return f;
}
(async () => {
  console.log('« Republier » ouvre ses réglages : aucune page touchée');
  {
    const f = monter(SON_ONGLET());
    const { ctx, j } = f;
    const travail = [];
    const otv0 = ctx.ongletTravailVinted; ctx.ongletTravailVinted = async (...a) => { travail.push(a[2] || {}); return otv0 ? otv0(...a) : { refus: 'onglet' }; };
    let lus = 0;
    ctx.apprendreRecetteVinted = async () => (lus++, { recette: { catalog_id: 1231, brand_id: 1, status_id: 2, size_id: 0, package_size_id: 1, color_ids: [1] }, codes: [], description: 'banc', status: 200 });
    ctx.itemPourRecreer = () => ({ item: { catalog_id: 1231, item_attributes: [], brand_id: 1, status_id: 2, package_size_id: 1, color_ids: [1] } });
    let r = null; try { r = await ctx.atelierVerifier({ ids: ['12345'], tous: ['12345'] }, { tab: SON_ONGLET()[0], frameId: 0, url: SON_ONGLET()[0].url }); } catch (e) { r = { erreur: e.message }; }
    const crees = (j.ongletsCrees || []).map((t) => t.url), navs = (j.navigations || []).map((x) => x.url);
    dit(!crees.length && !navs.length && !travail.length, 'R1 · le contrôle avant n’ouvre, ne fait naviguer, ne prend aucun onglet', JSON.stringify({ crees, navs, travail, r: r && (r.erreur || r.ok) }));
    // 29 déc. (Julien : « il faut que ça attende que je marque vraiment republier, ça fait des requêtes en moins ») : AUCUNE lecture
    //    de Vinted à l'ouverture de l'atelier ; chaque article dit « Vérifié au moment de republier » et le bouton s'ouvre.
    const P = r && r.paires ? Object.values(r.paires) : [];
    dit(lus === 0 && r && r.ok && P.length === 1 && P[0].etat === 'pas-verifie' && /moment de republier/.test(P[0].raison) && !(r.lancer && r.lancer.ok === false), 'R1b · l’atelier ouvert ne demande rien à Vinted (0 lecture), « Vérifié au moment de republier », Republier ouvert', JSON.stringify({ lus, r }));
  }
  console.log('Au départ : SON onglet, jamais un onglet ouvert par VRM');
  {
    // SON onglet fermé pendant un geste (`rouvrir`) : avant, VRM rouvrait lui-même un onglet épinglé (ou une petite fenêtre).
    const f = monter([]);
    const { ctx, j } = f;
    let r = null; try { r = await ctx.ouvrirOngletTravail(ACC[0], '111', { chemin: '/items/new', rouvrir: true }); } catch (e) { r = { erreur: e.message }; }
    const fen = (j.fenetres || []).length || 0;
    dit(r && r.refus === 'onglet' && !(j.ongletsCrees || []).length && !fen, 'R2 · aucun onglet Vinted de ce compte à prendre : rien n’est ouvert, refus « onglet »', JSON.stringify({ r, crees: (j.ongletsCrees || []).map((t) => t.url) }));
  }
  {
    const f = monter(SON_ONGLET());
    const { ctx, j } = f;
    let r = null; try { r = await ctx.ouvrirOngletTravail(ACC[0], '111', { chemin: '/items/new' }); } catch (e) { r = { erreur: e.message }; }
    dit(r && r.tabId === 7 && !(j.ongletsCrees || []).length, 'R3 · compte rangé sur vinted.com, SON onglet vinted.fr : c’est lui qui est pris', JSON.stringify({ r, crees: (j.ongletsCrees || []).map((t) => t.url) }));
  }
  {
    const f = monter(SON_ONGLET());
    const { ctx, j } = f;
    ctx.ongletTravailVinted = async () => ({ tabId: 7 });
    ctx.robotDeLaRequete = async () => null; ctx.pauseVinted = async () => null; ctx.lireActionEnCours = async () => null;
    const allees = []; ctx.naviguerTravail = async (id, url) => { allees.push(url); return false; };
    try { await ctx.grilleParPage('111', ACC[0], 1231); } catch (_) {}
    dit(allees.length === 1 && /^https:\/\/www\.vinted\.fr\/items\/new$/.test(allees[0]), 'R4 · la page « Vendre » va sur le pays de SON onglet (vinted.fr)', JSON.stringify(allees));
  }
  console.log(ko ? `\n❌ ${ko} contrôle(s) en échec` : '\n✅ tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
