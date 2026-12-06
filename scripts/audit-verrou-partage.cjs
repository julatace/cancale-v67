// ════════════════════════════════════════════════════════════════════════════
//  LE TOUR PARTAGÉ ENTRE NAVIGATEURS (30 nov., ext. 5.468.0 `verroupartage`)
//
//  Julien installe un ordinateur toujours allumé avec TOUS ses comptes Vinted : un profil
//  Chrome par compte, une extension par profil, toutes branchées au même compte VRM
//  (docs/passation/2026-11-30-ordi-tous-comptes.md). « Un compte à la fois » et « la même
//  série pas partout au même moment » (discrétion validée le 12 nov.) vivaient dans
//  `chrome.storage.local` : PAR PROFIL. Deux profils ne se voyaient pas.
//
//  On EXÉCUTE DEUX FOIS le vrai `background.js` (scripts/_fond-vm.cjs) : deux
//  `chrome.storage.local` DISTINCTS (deux profils), UNE fausse base COMMUNE (le même objet
//  `lignes` : ce que l'un écrit, l'autre le relit ; PATCH conditionnel sur `data->>rev`).
//   P1  deux gestes AUTOMATIQUES (comptes 111 et 222) demandés EN MÊME TEMPS ⇒ UN SEUL passe,
//       l'autre attend avec « Un autre compte vient d’agir… » (sur le code d'avant : les deux
//       passent ⇒ rouge) ;
//   P2  le tour PRIS par l'un (place notée) retient l'autre ~10 min ; le même compte continue ;
//   P3  la même série (favori) passée sur un autre compte ⇒ l'autre attend, après le tour ;
//   P4  lecture de la base ratée (522) ⇒ le geste automatique ATTEND (jamais « libre ») ;
//   P5  écriture ratée (503) ⇒ ATTEND ;
//   P6  tour expiré (profil fermé) ⇒ l'autre repart ;
//   P7  un geste qu'IL lance (`manuel`) n'attend pas le tour partagé (comportement d'avant) ;
//   P8  une porte « pour voir » (`sansPrendre`) ne prend rien et n'écrit rien ;
//   P9  sites séparés : un tour Vinted ne retient ni Vestiaire (`vc:`) ni Leboncoin (`lbc:`) ;
//   P10 budget : un tour déjà à ce compte n'est pas redemandé (aucune écriture de plus).
//  §6.1 — `BG_SRC=<ancien background.js>` : rouge sur main (5.467.0).
//  `--prouve` : chaque mutation doit rendre l'audit ROUGE.
//  Aucune donnée réelle (le dépôt est public) : comptes 111 / 222 inventés.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const args = process.argv.slice(2);
const SRC0 = process.env.BG_SRC ? path.resolve(process.env.BG_SRC) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');

const MUTATIONS = {
  ignore: ['if (!opts.manuel) {\n    let b;', 'if (false) {\n    let b;'],
  pasSuLibre: ["if (r === null) { noterDiag('discretion_partagee_pas_su'); return { quoi: 'partage-pas-su' }; }", "if (r === null) { return null; }"],
  sansCas: ['if (bloque) { _partageLu = { at: t, d }; return undefined; }', 'if (false) { return undefined; }'],
  jamaisExpire: ['Number(v.jusqua) > t && Number(v.at) > t - VERROU_COMPTE_MS - 60000) {\n    return', 'Number(v.jusqua) > -1) {\n    return'],
  manuelAttend: ['if (!opts.manuel) {\n    let b;', 'if (true) {\n    let b;'],
  serie: ["return { quoi: 'serie', ms: Number(s.dernier) + ec - t };", 'return null;'],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 300000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non détectée(s)` : `\n✅ ${Object.keys(MUTATIONS).length}/${Object.keys(MUTATIONS).length} mutations détectées`);
  process.exit(rates ? 1 : 0);
}
let SRC = SRC0;
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) {
  const [de, vers] = MUTATIONS[mut];
  const s = fs.readFileSync(SRC0, 'utf8');
  if (!s.includes(de)) { console.log(`mutation ${mut} : motif introuvable`); process.exit(2); }
  SRC = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'verrou-')), 'background.js');
  fs.writeFileSync(SRC, s.split(de).join(vers));
  const dossier = path.dirname(SRC); process.on('exit', () => { try { fs.rmSync(dossier, { recursive: true, force: true }); } catch (_) {} });
}

let verts = 0, rouges = 0;
const dit = (ok, quoi, detail) => { if (ok) { verts++; console.log('✅ ' + quoi); } else { rouges++; console.log('❌ ' + quoi + (detail !== undefined ? ' — ' + detail : '')); } };
const MIN = 60000;
// Un profil = une instance du fond, SON chrome.storage.local, le compte de SON onglet ; la base est COMMUNE.
function profil(lignes, uid, o = {}) {
  const f = faireFond({ src: SRC, connecte: uid, lignes, ...o });
  // Ni ouverture récente ni rythme : on juge le tour partagé seul.
  delete f.store.vrmOuverture;
  return f;
}
const passe = (r) => r === null;
const attendAutre = (r) => !!(r && r.code === 'discretion' && r.quoi === 'autre-compte' && /^Un autre compte vient d’agir/.test(String(r.error || '')));

(async () => {
  // ── P1 : deux profils, deux comptes, le même instant ────────────────────────
  {
    const lignes = {};
    // Les deux lectures se croisent (20 ms chacune) : les deux voient la ligne VIDE, puis écrivent — le comparer-échanger tranche.
    const lent = { retardLecture: (u) => (/discretion_partagee/.test(u) ? 20 : 0) };
    const A = profil(lignes, '111', lent), B = profil(lignes, '222', lent);
    const [ra, rb] = await Promise.all([A.ctx.porteDiscretion('111', 'offre'), B.ctx.porteDiscretion('222', 'offre')]);
    const nPasse = [ra, rb].filter(passe).length;
    dit(nPasse === 1, 'P1 deux gestes automatiques au même instant sur deux profils ⇒ UN SEUL passe', JSON.stringify({ ra, rb }));
    const autre = passe(ra) ? rb : ra;
    dit(attendAutre(autre) && autre.attendreMs > 9 * MIN, 'P1 l’autre attend ~10 min avec « Un autre compte vient d’agir… »', JSON.stringify(autre));
  }
  // ── P2 : la place notée retient l'autre ; le même compte continue ────────────
  {
    const lignes = {};
    const A = profil(lignes, '111'), B = profil(lignes, '222');
    dit(passe(await A.ctx.porteDiscretion('111', 'republier')), 'P2 le premier geste (111) passe');
    await A.ctx.noterGesteAuto('111', 'republier');
    const rb = await B.ctx.porteDiscretion('222', 'baisse_prix');
    dit(attendAutre(rb) && rb.attendreMs > 9 * MIN && rb.attendreMs <= 10 * MIN, 'P2 un geste automatique de 222 (autre profil) attend le tour de 111', JSON.stringify(rb));
    dit(passe(await A.ctx.porteDiscretion('111', 'offre')), 'P2 le compte qui a le tour continue');
    const d = lignes.discretion_partagee;
    dit(!!(d && d.verrous && d.verrous.vinted && d.verrous.vinted.uid === '111' && Number.isSafeInteger(d.rev)), 'P2 la ligne partagée porte le tour (Vinted, 111) et sa révision', JSON.stringify(d));
    dit(!Object.keys(lignes).includes('main'), 'P2 l’extension n’écrit jamais `main`');
  }
  // ── P3 : la même série, sur un autre compte, après le tour ──────────────────
  {
    const lignes = {};
    const A = profil(lignes, '111'), B = profil(lignes, '222');
    await A.ctx.porteDiscretion('111', 'favori');
    await A.ctx.noterGesteAuto('111', 'favori');
    lignes.discretion_partagee.verrous.vinted.jusqua = Date.now() - 1;   // le tour est fini…
    const rb = await B.ctx.porteDiscretion('222', 'favori');
    dit(!!(rb && rb.code === 'discretion' && rb.quoi === 'serie' && rb.attendreMs > 19 * MIN), 'P3 …mais la même série (favoris) vient de passer sur 111 : 222 attend 20 à 60 min', JSON.stringify(rb));
    dit(passe(await B.ctx.porteDiscretion('222', 'republier')), 'P3 une AUTRE série n’attend pas (tour fini)');
  }
  // ── P4 : lecture ratée ⇒ attend ─────────────────────────────────────────────
  {
    const lignes = {};
    const B = profil(lignes, '222', { lectureKO: (u) => /discretion_partagee/.test(u) });
    const rb = await B.ctx.porteDiscretion('222', 'offre');
    dit(!!(rb && rb.code === 'discretion' && rb.partage === 'pas-su' && rb.attendreMs >= 30000), 'P4 lecture de la base ratée ⇒ le geste automatique ATTEND (jamais « libre »)', JSON.stringify(rb));
    const rv = await B.ctx.porteDiscretion('222', 'offre', { sansPrendre: true });
    dit(!!(rv && rv.partage === 'pas-su'), 'P4 même pour une porte « pour voir »', JSON.stringify(rv));
  }
  // ── P5 : écriture ratée ⇒ attend ────────────────────────────────────────────
  {
    const lignes = {};
    const B = profil(lignes, '222', { ecritureKO: (id) => id === 'discretion_partagee' });
    const rb = await B.ctx.porteDiscretion('222', 'offre');
    dit(!!(rb && rb.code === 'discretion' && rb.partage === 'pas-su'), 'P5 écriture du tour ratée ⇒ ATTEND', JSON.stringify(rb));
  }
  // ── P6 : tour expiré ⇒ repart ───────────────────────────────────────────────
  {
    const lignes = {};
    const A = profil(lignes, '111'), B = profil(lignes, '222');
    await A.ctx.porteDiscretion('111', 'offre'); await A.ctx.noterGesteAuto('111', 'offre');
    dit(attendAutre(await B.ctx.porteDiscretion('222', 'offre')), 'P6 avant : 222 attend le tour de 111');
    const v = lignes.discretion_partagee.verrous.vinted;
    v.jusqua = Date.now() - 1000; v.at = Date.now() - 11 * MIN;            // le profil de 111 a été fermé il y a 11 min
    dit(passe(await B.ctx.porteDiscretion('222', 'offre')), 'P6 tour expiré (profil fermé) ⇒ 222 repart');
    // Une heure aberrante (tour posé « jusqu'en 2099 ») ne bloque pas plus qu'un vrai tour.
    lignes.discretion_partagee.verrous.vinted = { uid: '111', jusqua: Date.now() + 1e12, at: Date.now() - 11 * MIN };
    dit(passe(await B.ctx.porteDiscretion('222', 'offre')), 'P6 un tour pris il y a plus de 10 min ne bloque plus, quelle que soit sa fin écrite');
  }
  // ── P7 : geste manuel inchangé ──────────────────────────────────────────────
  {
    const lignes = {};
    const A = profil(lignes, '111'), B = profil(lignes, '222');
    await A.ctx.porteDiscretion('111', 'favori'); await A.ctx.noterGesteAuto('111', 'favori');
    const n0 = JSON.stringify(lignes.discretion_partagee);
    const rm = await B.ctx.porteDiscretion('222', 'favori', { manuel: true });
    dit(passe(rm), 'P7 un envoi qu’IL lance (manuel) n’attend pas le tour d’un autre navigateur', JSON.stringify(rm));
    const gm = await B.ctx.gardeStricte('222', { domain: 'www.vinted.fr' }, {});
    dit(gm === null, 'P7 SON clic (garde sans sorte) passe');
    await B.ctx.noterGesteAuto('222', 'favori');
    dit(lignes.discretion_partagee.verrous.vinted.uid === '111', 'P7 un geste manuel ne vole pas le tour de l’autre compte', JSON.stringify(lignes.discretion_partagee.verrous));
    dit(JSON.stringify(lignes.discretion_partagee) !== n0 && lignes.discretion_partagee.series.favori.uid === '222', 'P7 …mais il est noté (série) pour les automatiques des autres');
  }
  // ── P8 : « pour voir » ne prend rien ────────────────────────────────────────
  {
    const lignes = {};
    const B = profil(lignes, '222');
    const r = await B.ctx.porteDiscretion('222', 'baisse_prix', { sansPrendre: true });
    dit(passe(r) && lignes.discretion_partagee === undefined && !(B.j.posts || []).flat().includes('discretion_partagee'), 'P8 une porte « pour voir » passe sans rien écrire', JSON.stringify(r));
    const fav = await B.ctx.attenteAvantFavori('222', 1, {});
    dit(lignes.discretion_partagee === undefined, 'P8 `attenteAvantFavori` (lecture) ne prend pas le tour', JSON.stringify(fav));
  }
  // ── P9 : chaque site garde sa porte ─────────────────────────────────────────
  {
    const lignes = {};
    const A = profil(lignes, '111'), B = profil(lignes, '222');
    await A.ctx.porteDiscretion('111', 'favori'); await A.ctx.noterGesteAuto('111', 'favori');
    delete B.store.vrmOuverture;
    dit(passe(await B.ctx.porteDiscretion('vc:222', 'favori')), 'P9 un tour Vinted ne retient pas Vestiaire');
    dit(passe(await B.ctx.porteDiscretion('lbc:moncompte', 'favori')), 'P9 ni Leboncoin');
    await B.ctx.noterGesteAuto('vc:222', 'favori');
    dit(!!(await A.ctx.porteDiscretion('vc:333', 'favori')), 'P9 mais Vestiaire a SA porte partagée (vc:222 tient, vc:333 attend)');
  }
  // ── P10 : budget ────────────────────────────────────────────────────────────
  {
    const lignes = {};
    const A = profil(lignes, '111');
    await A.ctx.porteDiscretion('111', 'offre'); await A.ctx.noterGesteAuto('111', 'offre');
    const rev0 = lignes.discretion_partagee.rev, req0 = A.j.patchs ? A.j.patchs.length : 0;
    for (let i = 0; i < 5; i++) dit(passe(await A.ctx.porteDiscretion('111', 'offre')), `P10 geste ${i + 1} du même compte passe`);
    dit(lignes.discretion_partagee.rev === rev0 && (A.j.patchs ? A.j.patchs.length : 0) === req0, 'P10 un tour déjà à ce compte n’est pas redemandé (aucune écriture)', `${rev0} → ${lignes.discretion_partagee.rev}`);
  }
  console.log(`\n${rouges ? '❌' : '✅'} audit-verrou-partage : ${verts} verts, ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ plantage : ' + (e && e.stack || e)); process.exit(1); });
