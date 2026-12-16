// ═══════════════════════════════════════════════════════════════════════════
// LEBONCOIN — « REPUBLIER SUR LEBONCOIN », SUR SON CHOIX (4 déc., ext. 5.539, `lbcrepublier`)
//   node scripts/audit-lbc-republier.cjs [--src background.js] [--badge vrm-badge.js]
//   node scripts/audit-lbc-republier.cjs --prouve   (réaffaiblit chaque garde : chacune doit rougir)
// ═══════════════════════════════════════════════════════════════════════════
// On EXÉCUTE le VRAI background.js (scripts/_fond-vm.cjs) : le lot de republication (`republierLbcCarte` →
// `republierLbcLot` → `republierUneLbc` → `remettreRepubLbc`), le VRAI `publierDepuisApp` (le dépôt sans booster de toujours),
// le vrai stockage. Seuls le monde extérieur et les chemins déjà jugés ailleurs sont remplacés : la file Leboncoin
// (`buildLbcData`, sa règle est jugée par audit-publier-app / audit-lbc-fiche), la suppression elle-même
// (`supprimeLbcDepuisApp`, jugée par audit-lbc-supprimer) — un témoin qui NOTE l'ordre et ce qui était rangé à cet instant.
// Ce qui doit rester vrai :
//   A  sans SA confirmation « sans retour » : rien n'est copié, rien n'est supprimé (la confirmation est rendue) ;
//   B  LA COPIE (photos, texte, prix, N°, référence) est rangée et RELUE AVANT la suppression ; sans copie complète,
//      rien n'est supprimé ;
//   C  le N° reste : la remise part avec le MÊME N° et la même référence ; une fiche qui a changé de N° ⇒ rien n'est publié ;
//   D  jamais deux fois : un second toucher sur la même annonce ne retouche rien ; un lot à la fois ;
//   E  une suppression pas vue (« pas sûr ») ne remet RIEN (ce serait un doublon) ; un refus arrête le lot ;
//   F  le dépôt part SANS booster (`publier: true` de lbc.js, aucune option payante dans la fiche) ;
//   G  le panneau : « Republier sur Leboncoin » ≤ 10, SA confirmation d'abord ; l'onglet doit être leboncoin.fr.
// Identifiants INVENTÉS (le dépôt est public).
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const F = {
  src: arg('--src', path.join(RACINE, 'vinted-sync-extension', 'background.js')),
  badge: arg('--badge', path.join(RACINE, 'vinted-sync-extension', 'vrm-badge.js')),
};

if (process.argv.includes('--prouve')) {
  const MUT = [
    // B : la suppression AVANT la copie (la copie rangée après coup).
    ['supprimeAvantCopie', 'src', [["  try { await majRepubLbc(id, { etape: 'copie', copie, code: null, raison: null }); } catch (_) { return { id, etape: 'refuse', code: 'stockage', raison: RAISON_STOCKAGE }; }\n  const rel = await lireRepubLbc();\n  if (!rel || !rel[id] || !rel[id].copie || rel[id].copie.numero !== copie.numero) { await majRepubLbc(id, null).catch(() => {}); return { id, etape: 'refuse', code: 'stockage', raison: RAISON_STOCKAGE }; }\n  await majRepubLbc(id, { etape: 'suppression' });\n", "  await majRepubLbc(id, { etape: 'suppression' });\n"],
      ["  await majRepubLbc(id, { etape: 'supprimee' });\n", "  await majRepubLbc(id, { etape: 'supprimee', copie });\n"]]],
    // B : une copie incomplète (sans photos) passe quand même.
    ['copieSansPhotos', 'src', "  if (!photos.length) manque.push('photos');\n", ''],
    // A : la confirmation « sans retour » sautée.
    ['sansConfirmation', 'src', "    if (msg.sansRetour !== true) {\n      const rows = await sbGet('app_data?id=eq.lbc_listings&select=items:data->items');", "    if (false) {\n      const rows = await sbGet('app_data?id=eq.lbc_listings&select=items:data->items');"],
    // C : le N° de la fiche remise n'est plus comparé à celui de la copie.
    //    (les DEUX gardes : la fiche relue avant le dépôt, puis la fiche du dépôt ouvert)
    ['numeroPasCompare', 'src', [["  if (cleNum(it.numero) !== cleNum(copie.numero) || String(it.ref || '') !== copie.ref) return aRemettre('numero-change', RAISONS_REPUB_LBC['numero-change']);\n", ''],
      ["  if (!pend || !pend.ad || cleNum(pend.ad.numero) !== cleNum(copie.numero) || String(pend.ad.ref || '') !== copie.ref) {", '  if (!pend || !pend.ad) {']]],
    // D : jamais deux fois — la liste des annonces déjà passées n'est plus lue.
    ['deuxFois', 'src', "    const deja = ids.filter((id) => etat[id] && LBC_REPUB_TENUES.includes(etat[id].etape) && Date.now() - Number(etat[id].at || 0) < LBC_REPUB_GARDE_MS);", '    const deja = [];'],
    // E : une suppression « pas sûr » remet quand même.
    ['incertainRemet', 'src', "  if (!s || s.etape !== 'fait') {\n    const refus", "  if (!s || (s.etape !== 'fait' && s.etape !== 'incertain')) {\n    const refus"],
    // G : le panneau envoie sans la confirmation du fond.
    ['panneauSansConfirmation', 'badge', "action: 'republierLbcCarte', ids: ids.slice(0, 10), confirme: true }", "action: 'republierLbcCarte', ids: ids.slice(0, 10), confirme: true, sansRetour: true }"],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lbc-republier-prouve-'));
  let tous = true;
  for (const [nom, cle, avant, apres] of MUT) {
    let txt = fs.readFileSync(F[cle], 'utf8');
    const paires = Array.isArray(avant) ? avant : [[avant, apres]];
    if (!paires.every(([a]) => txt.includes(a))) { console.log(`❌ mutation ${nom} : texte introuvable`); tous = false; continue; }
    for (const [a, b] of paires) txt = txt.replace(a, b);
    const fichier = path.join(tmp, nom + '-' + path.basename(F[cle]));
    fs.writeFileSync(fichier, txt);
    const args = [__filename, '--' + cle, fichier];
    for (const k of Object.keys(F)) if (k !== cle) args.push('--' + k, F[k]);
    const r = spawnSync(process.execPath, args, { encoding: 'utf8', timeout: 240000 });
    const rouges = ((r.stdout || '').match(/^❌/gm) || []).length;
    const ok = r.status !== 0 && rouges > 0;
    if (!ok) tous = false;
    console.log(`${ok ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouges} contrôle(s) rouge(s)${ok ? '' : ' — LA GARDE N’EST PAS PROTÉGÉE'}`);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(tous ? '\n✅ chaque garde réaffaiblie fait rougir l’audit' : '\n❌ une mutation passe inaperçue');
  process.exit(tous ? 0 : 1);
}

let ko = 0, ok = 0;
const dit = (bon, nom, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${nom}${!bon && det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)) : ''}`); };
const essaie = async (nom, fn) => { try { return await fn(); } catch (e) { dit(false, nom, 'a levé : ' + (e && e.message)); return null; } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const MON = '8442aaaa-0000-4000-8000-000000000001';
const LBC1 = '2000000001', LBC2 = '2000000002';
const ONGLET_LBC = { tab: { id: 31, url: 'https://www.leboncoin.fr/compte/part/mes-annonces' } };
const ONGLET_VINTED = { tab: { id: 32, url: 'https://www.vinted.fr/member/1' } };
const ficheVinted = (vid, num) => ({ id: vid, numero: num, ref: 'VRM-' + num, account: '111', title: 'Baskets montantes T42', description: 'Très bon état, boîte d’origine.', price: '80', category: '2', marque: 'Marque', taille: '42', etat: 'bon', couleur: 'blanc', photos: ['https://images1.vinted.net/t/' + vid + '-1.jpg', 'https://images1.vinted.net/t/' + vid + '-2.jpg'], aDescription: true });
const annonceLbc = (id) => ({ id, status: 'active', subject: 'Baskets montantes T42', price: 80, images: ['https://img.leboncoin.fr/api/v1/' + id + '.jpg'], account: 'lbc-account:' + MON, url: 'https://www.leboncoin.fr/ad/chaussures/' + id });

// Un banc : la base, la file Leboncoin (sa règle : une paire déjà publiée n'est pas dans la file, sauf pour l'annonce à
// republier — `repubLbc`), le témoin de la suppression.
function banc({ suppr = () => ({ accepte: true, etape: 'fait' }), fiches = { [LBC1]: ficheVinted('5550001', '12'), [LBC2]: ficheVinted('5550002', '13') }, depotFini = true, apresUnmark = null } = {}) {
  const lignes = { lbc_listings: { items: { [LBC1]: annonceLbc(LBC1), [LBC2]: annonceLbc(LBC2) } } };
  const b = faireFond({ src: F.src, lignes, store: {}, onglets: [] });
  const { ctx, store } = b;
  const posted = new Set(Object.values(fiches).flatMap((f) => [f.id, f.numero]));
  const evts = [];
  ctx.chargerCataloguesPlateformes = async () => {};
  ctx.viderFiches = async () => {};
  ctx.compteConnecte = async () => null;
  ctx.secuRobotDit = async () => null;
  ctx.secuGeste = async () => null;
  ctx.lbcRepubPause = async () => { await attendre(2); };
  ctx.lbcRepubAttendre = async () => { await attendre(3); };
  ctx.readPostedData = async () => ({ echec: false, ids: [...posted], limit: null, plan: null });
  ctx.unmarkLbcPosted = async (k) => { posted.delete(String(k)); evts.push({ quoi: 'unmark', k: String(k) }); if (apresUnmark) apresUnmark(fiches); return true; };
  ctx.buildLbcData = async (opts = {}) => {
    const rid = opts && opts.repubLbc ? String(opts.repubLbc) : '';
    const queue = [];
    for (const [lid, f] of Object.entries(fiches)) {
      if (!f) continue;
      const libre = !posted.has(f.id) && !posted.has(f.numero);
      if (libre || lid === rid) queue.push(JSON.parse(JSON.stringify(f)));
    }
    const out = { queue, removals: [], unlinked: [], stats: {}, postedList: [...posted] };
    if (rid) out.repub = { id: rid, vue: true, cles: fiches[rid] ? [String(fiches[rid].numero)] : [] };
    return out;
  };
  // Le témoin de la suppression : l'ordre, et la copie rangée À CET INSTANT.
  ctx.supprimeLbcDepuisApp = async (m) => {
    const x = (store.vrmLbcRepub || {})[m.id] || null;
    evts.push({ quoi: 'supprime', id: m.id, confirme: m.confirme, sansRetour: m.sansRetour, repub: m.repub, copieRangee: !!(x && x.copie && x.copie.numero && x.copie.photos && x.copie.photos.length && x.copie.description), numeroCopie: x && x.copie ? x.copie.numero : null });
    return suppr(m);
  };
  // lbc.js : la page de dépôt se remplit et publie — « fait » quand la confirmation de Leboncoin est vue.
  const vieDepot = setInterval(async () => {
    const p = store.vrmPendingAd;
    if (!p || !p.ad || p.__vu) return;
    p.__vu = true;
    evts.push({ quoi: 'depot', id: String(p.ad.id), numero: String(p.ad.numero), ref: String(p.ad.ref), publier: p.ad.publier === true, ad: JSON.parse(JSON.stringify(p.ad)) });
    if (depotFini) await ctx.majCmd('lbc:' + String(p.ad.id), { etape: 'fait' });
    else await ctx.majCmd('lbc:' + String(p.ad.id), { etape: 'abandonne' });
  }, 5);
  const fin = () => clearInterval(vieDepot);
  return { ...b, evts, posted, fiches, fin };
}

(async () => {
  // ── A : sans SA confirmation « sans retour » : la confirmation, rien d'autre ──
  await essaie('A', async () => {
    const b = banc();
    const r = await b.ctx.republierLbcCarte({ ids: [LBC1], confirme: true }, ONGLET_LBC);
    await attendre(30);
    dit(r && r.accepte === false && r.code === 'sans-retour' && r.confirmation && r.confirmation.ok && r.confirmation.irreversible === true,
      'A sans « sans retour » : le fond rend SA confirmation (titre, ce qui reste, « sans retour »)', r);
    dit(!b.evts.length && !b.store.vrmLbcRepub && !b.store.vrmPendingAd, 'A … et rien n’est copié, supprimé ni déposé', b.evts);
    const r2 = await b.ctx.republierLbcCarte({ ids: [LBC1], sansRetour: true }, ONGLET_LBC);
    dit(r2 && r2.accepte === false && r2.code === 'confirmation' && !b.evts.length, 'A sans `confirme` : refusé, rien ne part', r2);
    const r3 = await b.ctx.republierLbcCarte({ ids: [LBC1], confirme: true, sansRetour: true }, ONGLET_VINTED);
    dit(r3 && r3.accepte === false && r3.code === 'onglet' && !b.evts.length, 'A depuis un autre onglet que leboncoin.fr : refusé', r3);
    const onze = Array.from({ length: 11 }, (_, i) => String(2000000100 + i));
    const r4 = await b.ctx.republierLbcCarte({ ids: onze, confirme: true, sansRetour: true }, ONGLET_LBC);
    dit(r4 && r4.accepte === false && r4.code === 'trop' && !b.evts.length, 'A plus de 10 par toucher : refusé', r4);
    b.fin();
  });

  // ── B, C, F : le chemin entier — copie, suppression, remise même N°, sans booster ──
  await essaie('B', async () => {
    const b = banc();
    const r = await b.ctx.republierLbcLot({ ids: [LBC1, LBC2], confirme: true, sansRetour: true, attendre: true });
    b.fin();
    const sup = b.evts.filter((e) => e.quoi === 'supprime');
    const dep = b.evts.filter((e) => e.quoi === 'depot');
    dit(r && r.etape === 'fait' && sup.length === 2 && dep.length === 2, 'B le lot de deux : deux suppressions, deux remises, « fait »', { r, evts: b.evts.map((e) => e.quoi) });
    dit(sup.every((e) => e.copieRangee === true), 'B la copie (photos, texte, prix, N°) est RANGÉE avant chaque suppression', sup);
    dit(sup.every((e) => e.confirme === true && e.sansRetour === true && e.repub === true), 'B la suppression passe par le chemin gardé, confirmée, marquée « republication »', sup);
    const ordre = b.evts.map((e) => e.quoi + ':' + (e.id || e.k || ''));
    const i1 = ordre.indexOf('supprime:' + LBC1), d1 = ordre.indexOf('depot:5550001'), i2 = ordre.indexOf('supprime:' + LBC2);
    dit(i1 >= 0 && d1 > i1 && i2 > d1, 'B une à la fois : supprimer → remettre la première, PUIS la seconde', ordre);
    dit(dep[0] && dep[0].numero === '12' && dep[0].ref === 'VRM-12' && dep[1] && dep[1].numero === '13' && dep[1].ref === 'VRM-13', 'C chaque remise garde SON N° et SA référence VRM', dep.map((d) => [d.numero, d.ref]));
    dit(dep.every((d) => d.publier === true && !Object.keys(d.ad).some((k) => /boost|urgent|option|remonte|vitrine|a_la_une/i.test(k))), 'F le dépôt part SANS booster (`publier: true`, aucune option payante)', dep.map((d) => Object.keys(d.ad)));
    const etat = b.store.vrmLbcRepub || {};
    dit(etat[LBC1] && etat[LBC1].etape === 'fait' && etat[LBC1].copie && etat[LBC1].copie.numero === '12' && etat[LBC1].copie.lbc && etat[LBC1].copie.lbc.images.length === 1,
      'B l’état garde la copie de l’ancienne annonce (ses photos Leboncoin comprises)', etat[LBC1]);
    const e = await b.ctx.etatRepubLbc();
    dit(e && e.ok && e.annonces.length === 2 && e.annonces.every((x) => x.etape === 'fait' && x.numero), 'B le panneau lit l’état (sans photo ni texte entier)', e);
  });

  // ── B (copie incomplète) : sans photos, rien n'est supprimé ──
  await essaie('B2', async () => {
    const f = ficheVinted('5550001', '12'); f.photos = [];
    const b = banc({ fiches: { [LBC1]: f } });
    const r = await b.ctx.republierLbcLot({ ids: [LBC1], confirme: true, sansRetour: true, attendre: true });
    b.fin();
    dit(r && r.etape !== 'fait' && !b.evts.some((e) => e.quoi === 'supprime') && b.store.vrmLbcRepub[LBC1].etape === 'refuse' && /photos/.test(b.store.vrmLbcRepub[LBC1].raison || ''),
      'B une copie sans photos : RIEN n’est supprimé, la raison est dite', { r, evts: b.evts, e: b.store.vrmLbcRepub && b.store.vrmLbcRepub[LBC1] });
    const f2 = ficheVinted('5550001', '12'); f2.ref = 'VRM-99';
    const b2 = banc({ fiches: { [LBC1]: f2 } });
    await b2.ctx.republierLbcLot({ ids: [LBC1], confirme: true, sansRetour: true, attendre: true });
    b2.fin();
    dit(!b2.evts.some((e) => e.quoi === 'supprime'), 'B une référence VRM qui ne porte pas le N° : rien n’est supprimé', b2.evts);
  });

  // ── C : la fiche change de N° entre la suppression et la remise ⇒ rien n'est publié, la copie reste ──
  await essaie('C', async () => {
    const b = banc({ fiches: { [LBC1]: ficheVinted('5550001', '12') }, apresUnmark: (fiches) => { fiches[LBC1].numero = '77'; fiches[LBC1].ref = 'VRM-77'; } });
    const r = await b.ctx.republierLbcLot({ ids: [LBC1], confirme: true, sansRetour: true, attendre: true });
    await attendre(30); b.fin();
    const e = (b.store.vrmLbcRepub || {})[LBC1] || {};
    dit(r && r.etape !== 'fait' && !b.evts.some((x) => x.quoi === 'depot') && e.etape === 'a-remettre' && e.code === 'numero-change' && e.copie && e.copie.numero === '12',
      'C la fiche a changé de N° : RIEN n’est publié, « à remettre », la copie (N° 12) reste', { r, e, evts: b.evts.map((x) => x.quoi) });
  });

  // ── D : jamais deux fois ; un lot à la fois ──
  await essaie('D', async () => {
    const b = banc();
    await b.ctx.republierLbcLot({ ids: [LBC1], confirme: true, sansRetour: true, attendre: true });
    const n0 = b.evts.filter((e) => e.quoi === 'supprime').length;
    const r = await b.ctx.republierLbcLot({ ids: [LBC1], confirme: true, sansRetour: true, attendre: true });
    dit(r && r.accepte === false && r.code === 'deja' && b.evts.filter((e) => e.quoi === 'supprime').length === n0, 'D un second toucher sur la même annonce : rien n’est retouché', r);
    // Deux touchers en même temps : un seul lot part.
    const b2 = banc();
    const [x, y] = await Promise.all([
      b2.ctx.republierLbcLot({ ids: [LBC1], confirme: true, sansRetour: true, attendre: true }),
      b2.ctx.republierLbcLot({ ids: [LBC2], confirme: true, sansRetour: true, attendre: true }),
    ]);
    b.fin(); b2.fin();
    dit([x, y].filter((z) => z && z.code === 'en-cours').length === 1 && b2.evts.filter((e) => e.quoi === 'supprime').length === 1, 'D deux lots au même instant : un seul part (une republication à la fois)', [x, y]);
  });

  // ── E : « pas sûr » ne remet rien ; un refus arrête le lot ──
  await essaie('E', async () => {
    const b = banc({ suppr: () => ({ accepte: true, etape: 'incertain' }) });
    const r = await b.ctx.republierLbcLot({ ids: [LBC1, LBC2], confirme: true, sansRetour: true, attendre: true });
    await attendre(30); b.fin();
    dit(!b.evts.some((e) => e.quoi === 'depot') && b.store.vrmLbcRepub[LBC1].etape === 'incertain', 'E suppression pas vue : RIEN n’est remis (pas de doublon), « pas sûr »', { r, evts: b.evts.map((e) => e.quoi) });
    dit(b.evts.filter((e) => e.quoi === 'supprime').length === 1, 'E … et la seconde annonce n’est pas touchée', b.evts.map((e) => e.quoi));
    const b2 = banc({ suppr: () => ({ accepte: false, code: 'plafond', raison: 'déjà 10 suppressions Leboncoin cette heure-ci' }) });
    await b2.ctx.republierLbcLot({ ids: [LBC1, LBC2], confirme: true, sansRetour: true, attendre: true });
    b2.fin();
    dit(b2.evts.filter((e) => e.quoi === 'supprime').length === 1 && !b2.evts.some((e) => e.quoi === 'depot') && b2.store.vrmLbcRepub[LBC1].etape === 'refuse', 'E un refus (plafond) : rien n’est parti, le lot s’arrête, la raison est dite', b2.store.vrmLbcRepub);
    // Le dépôt ne va pas au bout : « à remettre » ; « Remettre » (SON toucher) le relance une fois, sans supprimer.
    const b3 = banc({ depotFini: false });
    await b3.ctx.republierLbcLot({ ids: [LBC1], confirme: true, sansRetour: true, attendre: true });
    const e3 = b3.store.vrmLbcRepub[LBC1];
    dit(e3 && e3.etape === 'a-remettre' && e3.copie, 'E dépôt pas allé au bout : « à remettre », la copie gardée', e3);
    b3.store.vrmPendingAd = null;
    const n0 = b3.evts.filter((e) => e.quoi === 'supprime').length;
    const rr = await b3.ctx.remettreLbcCarte({ id: LBC1, confirme: true }, ONGLET_LBC);
    b3.fin();
    dit(b3.evts.filter((e) => e.quoi === 'supprime').length === n0 && b3.evts.filter((e) => e.quoi === 'depot').length === 2 && rr && rr.etape !== 'fait',
      '« Remettre » relance le dépôt (jamais une suppression)', { rr, evts: b3.evts.map((e) => e.quoi) });
  });

  // ── G : le panneau ──
  await essaie('G', async () => {
    const s = fs.readFileSync(F.badge, 'utf8');
    // 5.662 (`lbcgrille`) : la demande porte aussi SES réponses aux critères (facultatives) — toujours SANS « sans retour ».
    const dem = /function demanderRepubLbc6\(ids(?:, reponses)?\) \{([\s\S]*?)\n  \}/.exec(s);
    dit(!!dem && /action: 'republierLbcCarte', ids: ids\.slice\(0, 10\), confirme: true(?: \}|, \.\.\.\(rep \? \{ reponses: rep \} : \{\}\) \})/.test(dem[1]) && !/sansRetour/.test(dem[1]) && /code === 'sans-retour'/.test(dem[1]),
      'G le premier envoi du panneau ne porte PAS « sans retour » : le fond rend SA confirmation d’abord', dem && dem[1]);
    dit(/if \(c\.k === 'republier_lbc'\) \{[\s\S]{0,300}action: 'republierLbcCarte', ids: c\.ids\.slice\(0, 10\), confirme: true, sansRetour: true/.test(s), 'G seul « Oui, republier » (la confirmation affichée) renvoie avec « sans retour »');
    dit(/k === 'republier_lbc' && ids\.length <= 10/.test(s) && /site === 'leboncoin' \? \['baisser', 'republier_lbc'/.test(s), 'G « Republier sur Leboncoin » au menu du panneau Leboncoin, 10 au plus');
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-lbc-republier : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
