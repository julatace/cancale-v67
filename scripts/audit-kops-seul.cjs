#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT « KOPS · ACHATS » (11 déc., ext. 5.615 `kopsbilan` — Julien : un compte connu SEULEMENT par Kops doit le dire,
//  « capté via Kops seulement », un compte d'ACHAT). Juge la RÈGLE de src/comptesKopsSeul.js (exécutée) et ses branchements :
//    S1 vu par Kops, aucun compte relié de cet identifiant ni de ce pseudo ⇒ 'kops' (VTools ⇒ 'vtools') ;
//    S2 même identifiant qu'un compte relié ⇒ false (pas « Kops seulement ») ;
//    S3 pseudo seul égal au pseudo d'un compte relié ⇒ null (ambigu : aucune étiquette plutôt qu'une fausse) ;
//    S4 une des deux listes pas lue ⇒ null ; un compte absent de l'outil ⇒ null ;
//    S6 la rangée dit le nombre d'achats rangés pour CE compte (par son identité dans l'outil) et sa date de lecture ;
//    S7 un compte que l'outil ne montre que par son pseudo n'est pas listé une 2e fois à côté du compte de ce pseudo ;
//    S5 l'app pose les listes LUES seulement ; les sélecteurs (ChoixCompte) et « Mes comptes » lisent la règle.
//  `--prouve` : chaque affaiblissement de la règle doit rendre l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const MOD = path.join(R, 'src', 'comptesKopsSeul.js');
const AJ = path.join(R, 'src', 'comptesAjoutes.js');

async function juger(fichier, muet = false, fichierAj = AJ) {
  let ko = 0;
  const dit = (c, m) => { if (!c) ko++; if (!muet) console.log((c ? '  ✅ ' : '  ❌ ') + m); };
  let M = null; try { M = await import(pathToFileURL(fichier).href + '?t=' + Date.now()); } catch (e) { M = null; }
  dit(!!(M && M.sourcesComptes && M.kopsSeul), 'S0 la règle existe (src/comptesKopsSeul.js)');
  if (!M || !M.sourcesComptes) return ko + 1;
  const directs = [{ vinted_user_id: '4001', login: 'boutique_a' }, { vinted_user_id: '4002', login: 'atelier_b' }];
  const tiers = [{ id: '7101', pseudo: 'achat_lea', via: 'kops' }, { id: '4001', pseudo: 'boutique_a', via: 'kops' }, { id: '', pseudo: 'atelier_b', via: 'kops' }, { id: '7202', pseudo: 'achat_vt', via: 'vtools' }, { id: '', pseudo: 'achat_seul', via: 'kops' }];
  const s = M.sourcesComptes(directs, tiers);
  const k = (q) => M.kopsSeul(s, q);
  dit(k({ id: '7101', nom: 'achat_lea' }) === 'kops' && k({ id: '7101' }) === 'kops' && k({ nom: 'achat_lea' }) === 'kops', 'S1 vu par Kops seulement ⇒ « Kops · achats »');
  dit(k({ id: '7202' }) === 'vtools', 'S1 vu par VTools seulement ⇒ « VTools · achats »');
  dit(k({ nom: 'achat_seul' }) === 'kops', 'S1 un pseudo seul que AUCUN compte relié ne porte ⇒ « Kops · achats »');
  dit(k({ id: '4001', nom: 'boutique_a' }) === false && k({ nom: 'boutique_a' }) === false, 'S2 même identifiant qu’un compte relié ⇒ pas « Kops seulement »');
  dit(k({ nom: 'atelier_b' }) === null, 'S3 pseudo seul égal à un compte relié ⇒ pas su (aucune étiquette)');
  dit(M.kopsSeul(M.sourcesComptes(null, tiers), { id: '7101' }) === null && M.kopsSeul(M.sourcesComptes(directs, null), { id: '7101' }) === null, 'S4 une liste pas lue ⇒ pas su');
  dit(k({ id: '9999', nom: 'inconnu' }) === null && k({}) === null, 'S4 un compte absent de l’outil ⇒ pas su');
  dit(M.kopsSeulDe({ id: '7101' }) === null, 'S4 rien de posé dans la page ⇒ aucune étiquette');
  M.poserComptesDirects(directs); dit(M.kopsSeulDe({ id: '7101' }) === null, 'S4 une seule liste posée ⇒ toujours rien');
  M.poserComptesTiers(tiers); dit(M.kopsSeulDe({ id: '7101' }) === 'kops', 'S5 les deux listes posées ⇒ la page sait');
  // S6 — ce que dit la rangée.
  const L = [{ id: 'harvest_o_achats_tiers_t3', capturedAt: '2026-12-11T10:00:00.000Z', comptes: { 'id:7101': { id: '7101', pseudo: 'achat_lea' }, 'p:achat_seul': { id: '', pseudo: 'achat_seul' } },
    achats: { a1: { cle: 'tx:1', compteId: '7101', compte: 'achat_lea' }, a2: { cle: 'tx:2', compteId: '7101', compte: 'achat_lea' }, a3: { cle: 'tx:3', compteId: '', compte: 'achat_seul' }, a4: { cle: 'tx:4', compteId: '7999', compte: 'achat_lea' } } },
    { id: 'harvest_o_achats_tiers_t3', capturedAt: '2026-12-11T09:00:00.000Z', comptes: {}, achats: { a1: { cle: 'tx:1', compteId: '7101' } } },
    { id: 'harvest_o_achats_tiers_t2', capturedAt: '2026-12-11T11:00:00.000Z', comptes: {}, achats: { b1: { cle: 'tx:9', compteId: '7101' } } }];
  const io = M.infosOutil ? (l, q) => M.infosOutil(l, q) : () => undefined;
  const lea = io(L, { id: '7101', nom: 'achat_lea', via: 'kops' });
  dit(!!lea && lea.n === 2 && lea.lu === Date.parse('2026-12-11T10:00:00.000Z'), 'S6 achats de CE compte par son identifiant (un achat compté une fois ; le pseudo d’un AUTRE identifiant ne compte pas ; l’autre outil non plus), lu à la dernière lecture');
  const seul = io(L, { nom: 'achat_seul', via: 'kops' });
  dit(!!seul && seul.n === 1, 'S6 un compte montré par son pseudo seulement : ses achats sans identifiant');
  dit(io(null, { id: '7101', via: 'kops' }) === null && io(L, { id: '1234', via: 'kops' }) === null, 'S6 lignes pas lues, ou compte absent ⇒ rien (jamais un 0 inventé)');
  // S8 — l'étiquette dit ce qui a été CAPTÉ (Julien, 11 déc. : « Kops peut aussi avoir des ventes ») : des achats rangés
  // ⇒ « achats » ; rien de rangé ou pas lu ⇒ aucune étiquette (jamais « achats » d'office).
  const eo = M.etiquetteOutil || (() => 'achats');
  dit(eo(lea) === 'achats' && eo({ n: 0, lu: 1 }) === null && eo(null) === null && eo(undefined) === null, 'S8 étiquette = ce qui est capté : achats rangés ⇒ « achats » ; 0 ou pas su ⇒ aucune');
  M.poserComptesDirects(directs);
  M.poserComptesTiers(tiers.concat([{ id: '7303', pseudo: 'rien_capte', via: 'kops' }]), L);
  const e1 = M.etiquetteKopsSeulDe ? M.etiquetteKopsSeulDe({ id: '7101', nom: 'achat_lea' }) : 'x', e2 = M.etiquetteKopsSeulDe ? M.etiquetteKopsSeulDe({ id: '7303', nom: 'rien_capte' }) : 'x';
  dit(!!e1 && e1.via === 'kops' && e1.quoi === 'achats' && e2 === null, 'S8 les sélecteurs : « Kops · achats » si des achats sont rangés, rien pour un compte Kops sans rien de capté');
  // S7 — une seule rangée par compte.
  let A = null; try { A = await import(pathToFileURL(fichierAj).href + '?t=' + Date.now()); } catch (_) { A = null; }
  const vus = { vinted: [{ id: '4001', nom: 'boutique_a' }, { id: '4002', nom: 'atelier_b' }] };
  const lc = A && A.listeComptes ? A.listeComptes({ vus, ajoutes: [{ site: 'vinted', id: '', pseudo: 'atelier_b', via: 'kops' }, { site: 'vinted', id: '7101', pseudo: 'achat_lea', via: 'kops' }, { site: 'vinted', id: '4001', pseudo: 'boutique_a', via: 'kops' }] }) : [];
  const nb = (p) => lc.filter((r) => String(r.nom).toLowerCase() === p).length;
  dit(lc.length === 3 && nb('atelier_b') === 1 && nb('boutique_a') === 1 && nb('achat_lea') === 1, 'S7 chaque compte une fois (même identifiant ⇒ une rangée ; pseudo seul de l’outil = pseudo d’un compte listé ⇒ pas de 2e rangée)');
  const deux = A && A.listeComptes ? A.listeComptes({ vus: { vinted: [{ id: '4002', nom: 'atelier_b' }, { id: '4003', nom: 'atelier_b' }] }, ajoutes: [{ site: 'vinted', id: '', pseudo: 'atelier_b', via: 'kops' }] }) : [];
  dit(deux.length === 3, 'S7 deux comptes au même pseudo (ambigu) ⇒ on ne choisit pas');
  const aatt = lc.find((r) => r.id === '4002');
  dit(!!aatt && !aatt.via, 'S7 rien n’est relié par le pseudo (la rangée du compte ne prend pas « via Kops »)');
  // Les branchements (sources, commentaires retirés).
  const sans = (f) => fs.readFileSync(path.join(R, f), 'utf8').replace(/\/\/[^\n]*/g, '');
  const app = sans('src/App.jsx'), cc = sans('src/natif/ChoixCompte.jsx'), ad = sans('src/aDistance/EcranADistance.jsx');
  const iL = app.indexOf('memoriserComptesLies(owner, list);'), iCopie = app.indexOf('return comptesCopieHorsLigne(owner); }', iL);
  dit(iL > 0 && app.slice(iL, iL + 400).includes('poserComptesDirects(list)') && !app.slice(app.indexOf('function comptesCopieHorsLigne'), app.indexOf('function comptesCopieHorsLigne') + 600).includes('poserComptesDirects'), 'S5 l’app pose les comptes reliés d’une liste LUE (jamais la copie hors ligne)');
  dit(/if \(c != null\) poserComptesTiers\(out, /.test(app), 'S5 l’app pose les comptes de l’outil seulement s’ils ont été lus');
  dit(/etiquetteKopsSeulDe\(\{ id: c\.id, nom: c\.titre \}\)/.test(cc) && /'kseul\.etiq'/.test(cc), 'S5 chaque sélecteur de compte (ChoixCompte) porte l’étiquette de ce qui est capté');
  dit(/kopsSeul\(sourcesKs, \{ id: r\.id, nom: r\.nom \}\)/.test(ad) && /r\.statut === 'attente'/.test(ad) && /'kseul\.pourquoi'/.test(ad) && /etiquetteOutil\(infosKs\(r, ks\)\)/.test(ad), '« Mes comptes » : l’étiquette sur un compte pas connecté seulement, et son « Pourquoi ? »');
  return ko;
}

(async () => {
  console.log('Kops · achats — src/comptesKopsSeul.js');
  const ko = await juger(MOD);
  if (process.argv.includes('--prouve')) {
    const texte = fs.readFileSync(MOD, 'utf8'), texteAj = fs.readFileSync(AJ, 'utf8');
    const muts = [
      ['etiquette-achats-d-office', "export const etiquetteOutil = (infos) => (infos && Number.isSafeInteger(infos.n) && infos.n > 0 ? 'achats' : null);", "export const etiquetteOutil = (infos) => 'achats';"],
      ['selecteur-sans-capte', "  return e ? { via: ks, quoi: e } : null;", "  return { via: ks, quoi: e || 'achats' };"],
      ['infos-sans-identite', "(i ? String(cid || '') === i : !String(cid || '') && bas(ps) === n)", "(String(cid || '') === i || bas(ps) === n)"],
      ['infos-zero-invente', "return vu ? { n: cles.size, lu: lu || null } : null;", "return { n: cles.size, lu: lu || null };"],
      ['aj:doublon-pseudo', "      if (memes.length === 1) continue;", ""],
      ['aj:pseudo-ambigu-choisi', "      if (memes.length === 1) continue;", "      if (memes.length >= 1) continue;"],
      ['id-relie-ignore', "  if (e.id && s.directs.ids.has(String(e.id))) return false;\n  if (i && s.directs.ids.has(i)) return false;\n", ''],
      ['pseudo-ambigu-etiquete', "  if (bas(e.pseudo) && s.directs.noms.has(bas(e.pseudo))) return null;", ''],
      ['pas-su-vaut-oui', "  if (!s.directs || !Array.isArray(s.tiers)) return null;", "  if (!Array.isArray(s.tiers)) return null;"],
      ['nom-devine', "if (l.length === 1) e = l[0];", "if (l.length) e = l[0]; else e = s.tiers[0];"],
    ];
    let rouge = 0;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kops-seul-'));
    for (const [nom, a, b] of muts) {
      const surAj = nom.startsWith('aj:'), src = surAj ? texteAj : texte;
      if (!src.includes(a)) { console.log(`❌ mutation introuvable : ${nom}`); process.exit(1); }
      const f = path.join(tmp, nom.replace(':', '-') + '.js'); fs.writeFileSync(f, src.replace(a, b));
      let k; try { k = surAj ? await juger(MOD, true, f) : await juger(f, true); } catch (_) { k = 1; }   // une règle qui lève est rouge aussi
      console.log(`  ${k ? '🔴' : '⚪'} mutation ${nom} : ${k} rouge(s)`); if (k) rouge++;
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(rouge === muts.length ? `✅ ${rouge}/${muts.length} mutations rouges` : `❌ ${muts.length - rouge} mutation(s) restée(s) verte(s)`);
    if (rouge !== muts.length) process.exit(1);
  }
  console.log(ko ? `❌ audit-kops-seul : ${ko} rouge(s)` : '✅ audit-kops-seul : tout est vert');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
