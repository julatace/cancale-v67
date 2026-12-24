// ════════════════════════════════════════════════════════════════════════════
// AUDIT : « UN ARTICLE DORT » (22 déc. 2026, lot finitions-22dec — Julien : « alerte sur les articles qui stagnent »)
//         node scripts/audit-article-dort.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════
// EXÉCUTE src/articleDort.js et api/_lib/dort-notif.js (fausse base, faux envoi, jours qui passent) :
//   A1 le verdict est REPRIS de baisseConseillee (baisser à X € plancher Y, offre aux favoris, republier) ; le reste : rien ;
//   A2 eBay : `dormantesDe` (0 vente LUE) ⇒ « remettre en vente » ; « ventes pas lues » ⇒ rien ;
//   A3 ÉTEINTE par défaut : sans `push_prefs.dort === true`, rien ne part ;
//   A4 JAMAIS DEUX FOIS LE MÊME ARTICLE : rappelé le lendemain, la semaine suivante, depuis un 2e appareil ⇒ rien ;
//   A5 … sauf s'il se remet à dormir après une baisse (prix lu plus bas) ;
//   A6 au plus UNE par jour, qui regroupe (« 2 articles dorment ») ;
//   A7 mémo illisible ou pas écrit ⇒ rien ; « Personne n'a vu cette annonce » l'a dit ⇒ rien ;
//   A8 aucun prix à la mise en ligne (moins de 30 jours ⇒ aucun verdict) ; aucun titre envoyé ni écrit ;
//   A9 le branchement : la route, la famille, eBay, l'app (Annonces), l'interrupteur, le lien du toucher.
// `--prouve` : chaque mutation (appliquée au fichier, puis remise) doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const ENFANT = process.env.AUDIT_DORT_ENFANT === '1';
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!ENFANT) console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + String(d).slice(0, 260) : '')); };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
const imp = (f) => import('file://' + path.join(R, f));
const J = 864e5, T0 = Date.parse('2026-12-21T10:00:00Z');

// Une fausse base (le mémo du serveur) et un faux envoi : ce qu'une vraie journée ferait.
function banc({ prefs = { dort: true }, baisseDit = null, ecritOk = true, lisible = true } = {}) {
  const rows = { vrm_baisse_dit: baisseDit }, envois = [];
  return {
    rows, envois,
    deps: (maintenant) => ({ prefs: async () => prefs, active: async () => true, maintenant,
      getRow: async (id) => (lisible ? (rows[id] === undefined ? null : JSON.parse(JSON.stringify(rows[id]))) : undefined),
      ecrire: async (id, data) => { if (!ecritOk) return false; rows[id] = JSON.parse(JSON.stringify(data)); return true; },
      pousser: async (n) => { envois.push(n); return { sent: 1 }; } }),
  };
}

async function regle() {
  const D = await imp('src/articleDort.js'), B = await imp('src/baisseConseillee.js');
  const e1 = D.entreeVinted({ compte: '123', id: '45678', prix: { amount: '40.00' }, d: { decision: 'baisser', sugg: 36, plancher: 30 }, num: '12' });
  dit(e1 && e1.verdict === 'baisser' && e1.suggC === 3600 && e1.plancherC === 3000 && e1.prixC === 4000, 'A1 « baisser » : le prix conseillé et le plancher de baisseConseillee, tels quels', JSON.stringify(e1));
  dit(D.verdictVinted({ decision: 'garder', geste: 'favoris' }).verdict === 'favoris' && D.verdictVinted({ decision: 'garder', geste: 'republier' }).verdict === 'republier', 'A1b « offre aux favoris », « republier d’abord » : les gestes de baisseConseillee');
  dit(D.verdictVinted({ decision: 'garder', geste: 'offres', sugg: 36 }) === null && D.verdictVinted({ decision: 'garder', geste: null, sugg: 36 }) === null, 'A1e « garder » (une offre en cours, pas en retard) reste « garder » même avec un prix calculé : jamais transformé en baisse');
  dit(D.verdictVinted({ decision: 'garder', geste: 'offres' }) === null && D.verdictVinted({ decision: 'achat', geste: 'achat' }) === null && D.verdictVinted({ decision: 'garder', geste: null }) === null, 'A1c une offre en cours, un achat pas saisi, « pas en retard » : pas un article qui dort');
  dit(D.entreeEbay({ itemId: '123456789012', prix: 55, dort: true, num: '7' }).verdict === 'republier' && D.entreeEbay({ itemId: '123456789012', prix: 55, dort: false }) === null, 'A2 eBay : 0 vente LUE ⇒ remettre en vente ; ventes pas lues ⇒ rien');
  const jeune = B.baisseConseillee({ conseil: { sugg: 36, plancher: 30 }, prix: 40, ageJours: 12, vues: 300, favoris: 0 });
  dit(D.entreeVinted({ compte: '1', id: '45678', prix: 40, d: jeune }) === null, 'A8 aucun prix à la mise en ligne : en ligne depuis 12 jours ⇒ aucun verdict');
  const t1 = D.texteDort([e1]);
  dit(t1 && t1.title === 'Un article dort' && /N°12 · Vinted · Baisser à 36 € \(plancher 30 €\)/.test(t1.body), 'A1d les mots : « N°12 · Vinted · Baisser à 36 € (plancher 30 €) »', JSON.stringify(t1));
  dit(!('titre' in e1) && D.entreesPropres([{ ...e1, titre: 'Veste en jean' }]).every((x) => !('titre' in x)), 'A8b aucun titre envoyé ni gardé (identité, prix, verdict, N°)');
  dit(D.vueDort([e1]).vue === 'dorment' && D.vueDort([D.entreeEbay({ itemId: '123456789012', prix: 55, dort: true })]).vue === 'ebaydormantes', 'A9 le toucher ouvre le geste existant : « Qui dorment » de Vinted, ou d’eBay');
}

async function serveur() {
  const N = await imp('api/_lib/dort-notif.js'), D = await imp('src/articleDort.js');
  const a = D.entreeVinted({ compte: '123', id: '45678', prix: 40, d: { decision: 'baisser', sugg: 36, plancher: 30 }, num: '12' });
  const b = D.entreeVinted({ compte: '123', id: '99999', prix: 25, d: { decision: 'garder', geste: 'republier' } });
  const c = D.entreeEbay({ itemId: '123456789012', prix: 55, dort: true });
  // A3 éteinte par défaut.
  { const x = banc({ prefs: {} }); const r = await N.notifierDort({ entrees: [a], ...x.deps(T0) }); dit(!r.envoye && !x.envois.length, 'A3 éteinte par défaut : rien ne part', JSON.stringify(r)); }
  { const x = banc({ prefs: null }); await N.notifierDort({ entrees: [a], ...x.deps(T0) }); dit(!x.envois.length, 'A3b réglages pas sus ⇒ le défaut (éteinte)'); }
  // A4 jamais deux fois.
  const x = banc();
  let r = await N.notifierDort({ entrees: [a], ...x.deps(T0) });
  dit(r.envoye && x.envois.length === 1, 'A4 allumée : l’article part une fois', JSON.stringify(r));
  await N.notifierDort({ entrees: [a], ...x.deps(T0 + 3600e3) });
  await N.notifierDort({ entrees: [a], ...x.deps(T0 + J) });
  await N.notifierDort({ entrees: [a], ...x.deps(T0 + 8 * J) });
  await N.notifierDort({ entrees: [{ ...a }], ...x.deps(T0 + 40 * J) });
  dit(x.envois.length === 1, 'A4b le même article, rappelé le jour même, le lendemain, à 8 et 40 jours (autre appareil) : jamais une 2e fois', x.envois.map((e) => e.body).join(' | '));
  // A5 après une baisse.
  const aBas = { ...a, prixC: 3600, suggC: 3400, plancherC: 3000 };
  r = await N.notifierDort({ entrees: [aBas], ...x.deps(T0 + 60 * J) });
  dit(r.envoye && x.envois.length === 2 && /34 €/.test(x.envois[1].body), 'A5 baissé à 36 € et il dort encore : il resonne (une fois)', JSON.stringify(r));
  await N.notifierDort({ entrees: [aBas], ...x.deps(T0 + 61 * J) });
  dit(x.envois.length === 2, 'A5b … puis plus jamais au même prix');
  // A6 une par jour, regroupée.
  const y = banc();
  await N.notifierDort({ entrees: [a], ...y.deps(T0) });
  r = await N.notifierDort({ entrees: [a, b, c], ...y.deps(T0 + 3600e3) });
  dit(!r.envoye && y.envois.length === 1, 'A6 un 2e appel le même jour, avec des articles neufs : rien (une par jour)', JSON.stringify(r));
  r = await N.notifierDort({ entrees: [a, b, c], ...y.deps(T0 + J) });
  dit(r.envoye && y.envois.length === 2 && y.envois[1].title === '2 articles dorment' && r.n === 2, 'A6b le lendemain : UNE notification « 2 articles dorment » (l’article déjà dit n’y est pas)', JSON.stringify(y.envois[1]));
  dit(/tab=annonces/.test(y.envois[1].url) && /vue=dorment/.test(y.envois[1].url) && y.envois[1].cat === 'dort', 'A9b le toucher : Annonces, « Qui dorment » ; catégorie « dort »', y.envois[1].url);
  const z = banc(); await N.notifierDort({ entrees: [c], ...z.deps(T0) });
  dit(z.envois.length === 1 && /site=ebay/.test(z.envois[0].url) && /vue=ebaydormantes/.test(z.envois[0].url) && /eBay · Le remettre en vente/.test(z.envois[0].body), 'A9c eBay seul : « Qui dorment » d’eBay', JSON.stringify(z.envois[0]));
  // A7 gardes.
  { const w = banc({ lisible: false }); const q = await N.notifierDort({ entrees: [a], ...w.deps(T0) }); dit(!q.envoye && !w.envois.length, 'A7 mémo illisible ⇒ rien', JSON.stringify(q)); }
  { const w = banc({ ecritOk: false }); const q = await N.notifierDort({ entrees: [a], ...w.deps(T0) }); dit(!q.envoye && !w.envois.length, 'A7b mémo pas écrit ⇒ rien (écrit AVANT d’envoyer)', JSON.stringify(q)); }
  { const w = banc({ baisseDit: { jour: '2026-12-20', cles: { [a.cle]: T0 - 2 * J } } }); await N.notifierDort({ entrees: [a], ...w.deps(T0) }); dit(!w.envois.length, 'A7c « Personne n’a vu cette annonce » l’a dit il y a 2 jours : pas une 2e notification'); }
  { const w = banc(); await N.notifierDort({ entrees: [a], ...w.deps(T0) }); dit(!JSON.stringify(w.rows.vrm_dort_dit).includes('Veste'), 'A8c le mémo du serveur ne garde aucun titre'); }
}

function branchement() {
  const P = sansCommentaires(lire('api/push.js')), T = lire('api/_lib/notif-textes.js'), E = sansCommentaires(lire('api/_lib/ebay-dormantes.js')), EB = sansCommentaires(lire('api/ebay.js'));
  const C = sansCommentaires(lire('src/ecrans/Comptabilite.jsx')), RG = sansCommentaires(lire('src/ecrans/Reglages.jsx')), A = sansCommentaires(lire('src/App.jsx'));
  dit(/if \(body\.action === 'dort'\) \{\s*const r = await notifierDortDuVendeur\(body\);/.test(P), 'A9d la route /api/push (action « dort »), pas une 13ᵉ fonction');
  dit(/\n  dort: 'rappels',\n/.test(T), 'A9e la catégorie « dort » dans la famille « Rappels » (couper les rappels la coupe aussi)');
  dit(/liste\.filter\(\(a\) => a\.dort === true && \(!a\.devise \|\| a\.devise === 'EUR'\) && a\.prixC\)/.test(E) && /notifierDort:\(entrees\)=>notifierDortDuVendeur\(\{entrees\}\)/.test(EB), 'A9f eBay : les dormantes (0 vente LUE, en euros) de la lecture « Qui dorment »');
  dit(/if \(only !== 'annonces' \|\| extrasBc === undefined \|\| !decisionsBaisse\.size/.test(C) && /const d = decisionsBaisse\.get\(String\(it\.id\)\); if \(!d\) continue; const e = entreeVinted\(/.test(C), 'A9g l’app : les décisions DÉJÀ rendues (decisionsBaisse), sur Annonces, ventes comparables lues');
  dit(/const on = !!\(prefs && prefs\.dort === true\); const nom = tr\('dort\.notif\.titre'\);/.test(RG), 'A9h l’interrupteur « Un article dort » (éteint tant qu’il ne l’allume pas)');
  dit(/else if\(vue==='dorment'\) demanderVue\('dorment'\); else if\(vue==='ebaydormantes'\)/.test(A), 'A9i le lien du toucher est lu par l’app (vue=dorment, vue=ebaydormantes)');
}

const MUT = [
  ['article redit chaque jour', 'src/articleDort.js', "    if (d && !(d.prixC && e.prixC < d.prixC)) return false;            // déjà dit, et pas baissé depuis\n", ''],
  ['plus d’une par jour', 'src/articleDort.js', "  if (m.jour === jour) return { raison: 'déjà une aujourd’hui' };\n", ''],
  ['allumée par défaut', 'api/_lib/dort-notif.js', "prefs.dort === true);", "prefs.dort !== false);"],
  ['envoyée sans mémo écrit', 'api/_lib/dort-notif.js', "  if (!(await ecrire(MEMO_DORT_DIT, d.memoApres))) return { envoye: false, n: 0, raison: 'mémo non écrit — rien envoyé' };", "  await ecrire(MEMO_DORT_DIT, d.memoApres);"],
  ['doublon avec « Personne n’a vu »', 'src/articleDort.js', "    if (Number.isFinite(b) && maintenant - b < BAISSE_DIT_JOURS * JOUR) return false;   // l'autre notification l'a dit\n", ''],
  ['verdict recalculé (garder ⇒ baisser)', 'src/articleDort.js', "  if (d.decision === 'baisser' && Number.isFinite(Number(d.sugg)))", "  if ((d.decision === 'baisser' || d.decision === 'garder') && Number.isFinite(Number(d.sugg)))"],
  ['eBay ventes pas lues', 'src/articleDort.js', "  if (!a || a.dort !== true) return null;", "  if (!a) return null;"],
  ['jamais redit après baisse', 'src/articleDort.js', "if (d && !(d.prixC && e.prixC < d.prixC)) return false;", "if (d) return false;"],
];

(async () => {
  if (PROUVE && !ENFANT) {
    let rouges = 0;
    for (const [nom, f, a, b] of MUT) {
      const p = path.join(R, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(a)) { console.log('❌ mutation impossible (motif absent) : ' + nom); process.exit(2); }
      fs.writeFileSync(p, t.replace(a, b));
      let rouge = false;
      try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_DORT_ENFANT: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; }
      finally { fs.writeFileSync(p, t); }
      console.log((rouge ? '  ✅ rouge : ' : '  ❌ RESTE VERT : ') + nom); if (rouge) rouges++;
    }
    console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${MUT.length - rouges} mutation(s) restent vertes`);
    process.exit(rouges === MUT.length ? 0 : 1);
  }
  console.log('── La règle (src/articleDort.js exécuté)'); await regle();
  console.log('── Le serveur (api/_lib/dort-notif.js exécuté, jours qui passent)'); await serveur();
  console.log('── Le branchement'); branchement();
  console.log(ko ? `❌ audit-article-dort : ${ok} verts, ${ko} rouge(s)` : `✅ audit-article-dort : ${ok} verts, 0 rouge`);
  process.exit(ko ? 1 : 0);
})();
