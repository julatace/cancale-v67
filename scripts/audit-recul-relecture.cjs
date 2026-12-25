// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES RELECTURES DE LA BASE S'ESPACENT QUAND RIEN NE BOUGE (24 déc., prop. 40 « charge »)
//      node scripts/audit-recul-relecture.cjs [--src background.js]
//
//  Le VRAI background.js (`_fond-vm.cjs`, fausse base à état, horloge avancée). Bloc <recul-relecture-regle>.
//   P  les paliers : calme < 2 min ⇒ le rythme d'avant ; puis 1, 2, 4 min au plus ; horloge revenue en arrière ⇒ rythme
//      d'avant ; stockage illisible ⇒ rythme d'avant ;
//   S  une heure de repos, un tic toutes les 30 s : les versions des lignes de travail lues ≤ 35 fois (120 avant) ;
//   C  l'app écrit (`rev` monte) pendant le calme : vue au plus 4 min après ; dès qu'elle est vue, chaque tic relit ;
//   E  l'extension écrit elle-même une ligne suivie (`modifierLigneCas`) ⇒ la relecture suivante est immédiate ;
//   K  une lecture des versions RATÉE n'écrit rien (la dernière lecture réussie reste) ; hors recul elle rend null ;
//   F  la porte de fraîcheur d'un geste automatique : réglage changé pendant le calme ⇒ refus « attends », rien ne part,
//      puis la nouvelle valeur est lue ; rien de changé ⇒ passe ; versions illisibles ⇒ refus ; relues il y a < 35 s ⇒
//      aucune lecture ; exécutée par `porteDiscretion` au GESTE, jamais pour son clic (`manuel`) ni un passage qui regarde ;
//   T  le signal temps réel (migration 040) d'une ligne suivie réveille les relectures ; celui d'un autre vendeur, non ;
//   X  le prix de référence : relu au plus toutes les 5 min (avant : à chaque appel) ;
//   V  le permis « vérifier » s'espace au calme ; un GESTE redemande toujours le serveur ;
//   M  l'app qui parle à l'extension et le panneau (popup) réveillent les relectures.
//  Aucune donnée réelle (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const vm = require('vm'), fs = require('fs'), os = require('os'), path = require('path');
const { spawnSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource(process.argv);
// `--prouve` : chaque mutation réaffaiblit la règle dans une COPIE de background.js et relance l'audit dessus (§6.1).
const MUTATIONS = {
  'pas de recul (toujours relire)': ["      if (d > VERSIONS_BASE_MS && age >= 0 && age < d) {", "      if (false) {"],
  'recul sans plafond (palier final 1 h)': ['[Infinity, 240000]', '[Infinity, 3600000]'],
  'recul dès la première minute': ['[[2 * 60000, 0], [10 * 60000, 60000]', '[[0, 0], [10 * 60000, 60000]'],
  'porte de fraîcheur retirée du geste': ["  if (!opts.sansPrendre && !opts.manuel) { const pf = await porteFraicheur(); if (pf) return pf; }\n", ''],
  'porte : versions illisibles = passe': ["if (v === null) { noterDiag('fraicheur_pas_lue'); return refus(", "if (v === null) { return null; return refus("],
  'porte : changement vu par un autre ignoré': ['if (dc >= 0 && dc < FRAICHEUR_CHANGE_MS)', 'if (false)'],
  'écriture de l’extension ne réveille pas': ["if (RECUL_LIGNES.includes(id)) await reveilRelecture('ecriture');", ''],
  'temps réel d’un autre vendeur accepté': ["if (r && String(r.owner || '') === moi && RECUL_LIGNES.includes(String(r.id || '')))", "if (r && RECUL_LIGNES.includes(String(r.id || '')))"],
  'prix de référence : date pas rangée': ["        try { await chrome.storage.local.set({ [PRIX_REF_CLE]: { refs: fusionPrixRef(refs, null), lu } }); } catch (_) {}\n      }", '      }'],
  'permis : le geste prend la réponse rangée': ["  if (opts.verifier && vu && Date.now() - Number(vu.at || 0) < (await delaiRelecture(PERMIS_VERIF_TTL_MS))", "  if (vu && Date.now() - Number(vu.at || 0) < (await delaiRelecture(PERMIS_VERIF_TTL_MS))"],
  'stockage illisible = recul': ["catch (_) { return b; }\n  const evt", "catch (_) { return 240000; }\n  const evt"],
  'panneau ne réveille pas': ["  if (msg && msg.from === 'cancale-popup') { try { reveilRelecture('panneau').catch(() => {}); } catch (_) {} }", ''],
};
if (process.argv.includes('--prouve')) {
  const base = fs.readFileSync(SRC, 'utf8'); let pris = 0;
  for (const [nom, [de, vers]] of Object.entries(MUTATIONS)) {
    // (train ext 19) la mutation du prix de référence n'a pas d'objet sur un fond sans cette base (arrive par le train app 7).
    if (!base.includes(de) && /prix de référence/.test(nom) && !/PRIX_REF_LIGNE/.test(base)) { pris++; console.log(`·  mutation « ${nom} » : pas de base des prix de référence dans ce fond (train app 7)`); continue; }
    if (!base.includes(de)) { console.log(`❌ mutation « ${nom} » : ancre introuvable`); continue; }
    const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mut-recul-')), 'background.js');
    fs.writeFileSync(f, base.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename, '--src', f], { encoding: 'utf8', timeout: 600000 });
    const rouges = ((r.stdout || '').match(/❌/g) || []).length;
    const tombe = r.status !== 0 && rouges > 0; if (tombe) pris++;
    console.log(`${tombe ? '✅' : '❌'} mutation « ${nom} » ⇒ ${tombe ? rouges + ' rouge(s)' : 'VERTE'}`);
    fs.rmSync(path.dirname(f), { recursive: true, force: true });
  }
  const n = Object.keys(MUTATIONS).length;
  console.log(pris === n ? `\n✅ ${pris}/${n} mutations attrapées` : `\n❌ ${n - pris} mutation(s) non attrapée(s)`);
  process.exit(pris === n ? 0 : 1);
}
let ok = 0, ko = 0;
const dit = (bon, quoi, d) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : ''}`); } };
const OWNER = 'owner-banc';

function monter({ ws = null } = {}) {
  let ko0 = null;
  const F = faireFond({ src: SRC, lectureKO: (u) => (ko0 ? ko0(decodeURIComponent(u)) : false),
    globales: ws ? { WebSocket: ws } : null,
    lignes: {
      main: { rev: 5, vinted_bleam: { comptes: { 1: { favMessages: 'a' } } } },
      vrm_repub_programme: { rev: 2, attentes: [], programmes: {} },
      vrm_reglages_auto: { rev: 3, at: 1, cles: {} },
    } });
  vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return r() + (globalThis.__decalage || 0); }; })();', F.ctx);
  F.ctx.__decalage = 0;
  F.avancer = (ms) => { F.ctx.__decalage += ms; };
  F.lu = [];
  const avant = F.ctx.fetch;
  F.ctx.fetch = async (u, o) => { const url = decodeURIComponent(String(u)); if (/\/rest\/v1\/app_data/.test(url) && String((o && o.method) || 'GET') === 'GET') F.lu.push(url); return avant(u, o); };
  F.compte = (re) => F.lu.filter((u) => re.test(u)).length;
  F.poserKO = (f) => { ko0 = f; };
  return F;
}
const VERS = /id=in\.\(main,vrm_repub_programme,vrm_reglages_auto\)&select=id,r:data->>rev/, BLEAM = /id=eq\.main&select=vinted_bleam/, PREF = /id=eq\.vrm_prix_ref/;
const fn = (F, n) => typeof F.ctx[n] === 'function';
const bleam = (m) => (m && m.vinted_bleam && m.vinted_bleam.comptes && m.vinted_bleam.comptes[1] ? m.vinted_bleam.comptes[1].favMessages : null);

(async () => {
  console.log('Recul des relectures de la base — ' + SRC);
  {
    const F = monter();
    const manque = ['delaiRelecture', 'reveilRelecture', 'porteFraicheur', 'versionsLignesTravail'].filter((n) => !fn(F, n));
    dit(!manque.length, '0 `delaiRelecture`, `reveilRelecture`, `porteFraicheur` existent', manque);
    // Le code d'avant n'a pas ces fonctions : seules les MESURES (S1, X1, V1) s'y jouent — elles doivent y rougir sur la règle.
    if (manque.length) {
      const F2 = monter();
      for (let i = 0; i < 120; i++) { F2.avancer(30000); await F2.ctx.versionsLignesTravail(); }
      dit(F2.compte(VERS) <= 35, `S1 une heure au repos : versions lues ${F2.compte(VERS)} fois (≤ 35)`, F2.compte(VERS));
      const F3 = monter();
      for (let i = 0; i < 8; i++) { await F3.ctx.prixRefsOuvrir(); F3.avancer(30000); }
      dit(F3.compte(PREF) === 1, `X1 prix de référence : ${F3.compte(PREF)} lecture(s) en 4 min (1 attendue)`, F3.compte(PREF));
      const F4 = monter();
      for (let i = 0; i < 60; i++) { await F4.ctx.permisGeste('offre', 'vinted', { verifier: true, compte: '111' }); F4.avancer(60000); }
      const nv = F4.j.vrmApi.filter((e) => e.mode === 'permis').length;
      dit(nv <= 30, `V1 une heure au calme : ${nv} demandes « vérifier » (≤ 30)`, nv);
      console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1);
    }
  }
  // ── P : les paliers ──────────────────────────────────────────────────────
  {
    const F = monter();
    const d0 = await F.ctx.delaiRelecture(30000);
    F.avancer(3 * 60000); const d3 = await F.ctx.delaiRelecture(30000);
    F.avancer(12 * 60000); const d15 = await F.ctx.delaiRelecture(30000);
    F.avancer(45 * 60000); const d60 = await F.ctx.delaiRelecture(30000);
    const d60b = await F.ctx.delaiRelecture(600000);
    dit(d0 === 30000 && d3 === 60000 && d15 === 120000 && d60 === 240000, 'P1 calme 0 / 3 / 15 / 60 min ⇒ 30 s (comme avant), 1, 2, 4 min', { d0, d3, d15, d60 });
    dit(d60b === 600000, 'P2 jamais moins que le rythme d’avant de la chose relue', d60b);
    F.store.vrmReculRelecture = { evt: Date.now() + 3600000 + (F.ctx.__decalage || 0) };
    dit(await F.ctx.delaiRelecture(30000) === 30000, 'P3 horloge revenue en arrière (dernier évènement « dans le futur ») ⇒ rythme d’avant');
    const get0 = F.ctx.chrome.storage.local.get;
    F.ctx.chrome.storage.local.get = () => Promise.reject(new Error('stockage KO'));
    let dK = null; try { dK = await F.ctx.delaiRelecture(30000); } catch (_) { dK = 'leve'; }
    F.ctx.chrome.storage.local.get = get0;
    dit(dK === 30000, 'P4 stockage illisible ⇒ rythme d’avant (« pas su » ne vaut pas « rien ne bouge »)', dK);
  }
  // ── S, C : une heure de repos, puis l'app écrit ─────────────────────────
  {
    const F = monter();
    const tic = async () => { F.avancer(30000); return F.ctx.versionsLignesTravail(); };
    for (let i = 0; i < 120; i++) await tic();
    const n = F.compte(VERS);
    dit(n <= 35 && n >= 15, `S1 une heure au repos (120 tics) : versions lues ${n} fois (≤ 35 ; 120 avant)`, n);
    // C : l'app écrit `main` en plein calme (4 min de recul).
    F.lignes.main = { rev: 6, vinted_bleam: { comptes: { 1: { favMessages: 'b' } } } };
    const n0 = F.compte(VERS); let vu = -1;
    for (let i = 0; i < 10; i++) { const v = await tic(); if (v && v.main && /"6"/.test(v.main)) { vu = i; break; } }
    dit(vu >= 0 && vu <= 8, `C1 l’app écrit pendant le calme : vue au tic ${vu + 1} (≤ 4 min)`, { vu, lus: F.compte(VERS) - n0 });
    const n1 = F.compte(VERS);
    for (let i = 0; i < 3; i++) await tic();
    dit(F.compte(VERS) - n1 === 3, 'C2 dès que le changement est vu, chaque tic relit pendant 2 min (rythme d’avant)', F.compte(VERS) - n1);
  }
  // ── E : l'extension écrit elle-même ──────────────────────────────────────
  {
    const F = monter();
    for (let i = 0; i < 80; i++) { F.avancer(30000); await F.ctx.versionsLignesTravail(); }
    F.avancer(30000); await F.ctx.versionsLignesTravail();
    const n0 = F.compte(VERS);
    F.avancer(30000); await F.ctx.versionsLignesTravail();
    const enRecul = F.compte(VERS) === n0;
    const w = await F.ctx.modifierLigneCas('vrm_reglages_auto', (d) => Object.assign({}, d, { cles: { x: { v: 1 } } }));
    F.avancer(30000); await F.ctx.versionsLignesTravail();
    dit(enRecul && w === true && F.compte(VERS) === n0 + 1, 'E1 en recul, l’extension écrit une ligne suivie ⇒ la relecture suivante est faite', { enRecul, w, lus: F.compte(VERS) - n0 });
  }
  // ── K : lecture ratée ────────────────────────────────────────────────────
  {
    const F = monter();
    F.poserKO((u) => VERS.test(u));
    const v = await F.ctx.versionsLignesTravail();
    dit(v === null && F.store.vrmVersionsLues === undefined, 'K1 hors recul, versions illisibles ⇒ null, rien rangé', { v, rangees: F.store.vrmVersionsLues });
    F.poserKO(null);
    F.avancer(30000); await F.ctx.versionsLignesTravail();
    const r0 = JSON.stringify(F.store.vrmVersionsLues);
    for (let i = 0; i < 60; i++) { F.avancer(30000); F.poserKO(i % 2 ? (u) => VERS.test(u) : null); await F.ctx.versionsLignesTravail(); F.poserKO((u) => VERS.test(u)); }
    F.poserKO((u) => VERS.test(u));
    F.avancer(10 * 60000); const vk = await F.ctx.versionsLignesTravail();
    const r1 = F.store.vrmVersionsLues;
    dit(vk === null && r1 && r1.owner === OWNER && Number(r1.at) <= Date.now() + F.ctx.__decalage, 'K2 lecture ratée APRÈS le délai permis ⇒ null (jamais l’ancienne lecture vendue pour neuve), rien réécrit', { vk, r0: r0 && r0.slice(0, 60) });
    F.poserKO(null);
  }
  // ── F : la porte de fraîcheur ───────────────────────────────────────────
  {
    const F = monter();
    for (let i = 0; i < 60; i++) { F.avancer(30000); await F.ctx.versionsLignesTravail(); }
    const m0 = await F.ctx.lireMain(['vinted_bleam']);
    await F.ctx.versionsLignesTravail({ frais: true });   // une vraie lecture, puis 10 s
    F.avancer(10000);
    const nA = F.compte(VERS);
    const p0 = await F.ctx.porteFraicheur();
    dit(p0 === null && F.compte(VERS) === nA, 'F1 versions relues il y a moins de 35 s ⇒ la porte passe sans lecture', { p0, lus: F.compte(VERS) - nA });
    F.avancer(90000);
    const p1 = await F.ctx.porteFraicheur();
    dit(p1 === null && F.compte(VERS) === nA + 1, 'F2 rien de changé ⇒ la porte relit UNE fois et passe', { p1, lus: F.compte(VERS) - nA });
    // L'app change un réglage pendant le calme ; le moteur a encore l'ancienne valeur rangée.
    F.lignes.main = { rev: 9, vinted_bleam: { comptes: { 1: { favMessages: 'nouveau' } } } };
    F.avancer(90000);
    const mAvant = await F.ctx.lireMain(['vinted_bleam']);   // servi par le recul : l'ancienne valeur
    const p2 = await F.ctx.porteFraicheur();
    dit(bleam(m0) === 'a' && bleam(mAvant) === 'a', 'F3 (préalable) en recul, le moteur lit encore l’ancienne valeur rangée', { m0: bleam(m0), mAvant: bleam(mAvant) });
    dit(!!p2 && p2.ok === false && p2.code === 'discretion' && p2.quoi === 'relire' && p2.rienParti === true && Number(p2.attendreMs) > 0 && !!p2.error,
      'F4 réglage changé pendant le calme ⇒ le geste est refusé « attends » (discrétion), rien ne part, une phrase', p2);
    const mApres = await F.ctx.lireMain(['vinted_bleam']);
    dit(bleam(mApres) === 'nouveau', 'F5 … et le passage suivant lit la NOUVELLE valeur', bleam(mApres));
    // Versions illisibles au moment du geste (après le calme).
    for (let i = 0; i < 60; i++) { F.avancer(30000); await F.ctx.versionsLignesTravail(); }
    F.avancer(90000); F.poserKO((u) => VERS.test(u));
    const p3 = await F.ctx.porteFraicheur();
    F.poserKO(null);
    dit(!!p3 && p3.ok === false && p3.quoi === 'relire' && p3.rienParti === true, 'F6 versions illisibles au moment du geste ⇒ rien ne part (« pas su » ≠ « rien n’a changé »)', p3);
    // Par porteDiscretion : au GESTE seulement.
    F.lignes.main = { rev: 10, vinted_bleam: { comptes: { 1: { favMessages: 'encore' } } } };
    for (let i = 0; i < 60; i++) { F.avancer(30000); await F.ctx.versionsLignesTravail(); }
    F.lignes.main = { rev: 11, vinted_bleam: { comptes: { 1: { favMessages: 'encore2' } } } };
    F.avancer(90000);
    const vraie = F.ctx.porteFraicheur; let appels = 0;
    F.ctx.porteFraicheur = async (...a) => { appels++; return vraie(...a); };
    const regarde = await F.ctx.porteDiscretion('111', 'offre', { sansPrendre: true });
    const sonClic = await F.ctx.porteDiscretion('111', 'offre', { manuel: true });
    const appelsAvantGeste = appels;
    const geste = await F.ctx.porteDiscretion('111', 'offre', {});
    dit(!(regarde && regarde.quoi === 'relire') && !(sonClic && sonClic.quoi === 'relire') && appelsAvantGeste === 0 && appels === 1,
      'F7 `porteDiscretion` : ni le passage qui regarde ni SON clic ne passent par la porte de fraîcheur ; le geste, une fois', { regarde: regarde && regarde.quoi, sonClic: sonClic && sonClic.quoi, appelsAvantGeste, appels });
    dit(!!geste && geste.quoi === 'relire' && geste.rienParti === true, 'F8 `porteDiscretion` au GESTE automatique : réglage changé ⇒ refusé, rien ne part', geste && { code: geste.code, quoi: geste.quoi });
  }
  // ── F9 : le changement vu par un AUTRE lecteur entre la décision du moteur et son geste ─────
  {
    const F = monter();
    for (let i = 0; i < 70; i++) { F.avancer(30000); await F.ctx.versionsLignesTravail(); }
    const mMoteur = await F.ctx.lireMain(['vinted_bleam']);          // le moteur décide (servi par le recul)
    F.lignes.main = { rev: 20, vinted_bleam: { comptes: { 1: { favMessages: 'coupe' } } } };
    F.avancer(5 * 60000);
    await F.ctx.versionsLignesTravail();                              // une autre tâche relit et voit le changement
    F.avancer(5000);
    const p = await F.ctx.porteFraicheur();                           // le geste du moteur, 5 s plus tard
    dit(bleam(mMoteur) === 'a' && !!p && p.quoi === 'relire' && p.rienParti === true, 'F9 changement vu par une autre tâche après une lecture servie par le recul ⇒ le geste attend (rien ne part)', { m: bleam(mMoteur), p });
    F.avancer(61000);
    await F.ctx.versionsLignesTravail({ frais: true });
    dit(await F.ctx.porteFraicheur() === null, 'F10 … une minute plus tard (le moteur a relu), le geste passe');
  }
  // ── T : le signal temps réel ─────────────────────────────────────────────
  {
    const prises = [];
    class FauxWS { constructor(u) { this.url = u; this.readyState = 1; this.envoyes = []; prises.push(this); setTimeout(() => { if (this.onopen) this.onopen(); }, 0); } send(x) { this.envoyes.push(JSON.parse(x)); } close() { this.readyState = 3; if (this.onclose) this.onclose(); } }
    const F = monter({ ws: FauxWS });
    if (!fn(F, 'distCanalOuvrir')) dit(false, 'T0 `distCanalOuvrir` existe');
    else {
      F.ctx.distanceTick = async () => ({});   // le rattrapage de la file à distance : hors sujet ici
      F.ctx.distCanalOuvrir(OWNER);
      await new Promise((r) => setTimeout(r, 30));
      const ws = prises[0];
      const join = ws && ws.envoyes.find((m) => m.event === 'phx_join');
      const sujet = join && join.topic;
      if (join) ws.onmessage({ data: JSON.stringify({ topic: sujet, event: 'phx_reply', ref: join.ref, payload: { status: 'ok' } }) });
      await F.ctx.delaiRelecture(30000);   // le premier évènement est posé ici
      F.avancer(40 * 60000);
      const evt0 = F.store.vrmReculRelecture && F.store.vrmReculRelecture.evt;
      const avantD = await F.ctx.delaiRelecture(30000);
      const diffuser = (id, owner) => ws.onmessage({ data: JSON.stringify({ topic: sujet, event: 'broadcast', payload: { event: 'ligne', payload: { id, owner, rev: '7' } } }) });
      diffuser('main', 'autre-vendeur');
      await new Promise((r) => setTimeout(r, 30));
      const apresAutre = await F.ctx.delaiRelecture(30000);
      diffuser('vrm_reglages_auto', OWNER);
      await new Promise((r) => setTimeout(r, 30));
      const apres = await F.ctx.delaiRelecture(30000);
      dit(!!join && avantD === 240000 && apresAutre === 240000, 'T1 le signal d’un AUTRE vendeur ne réveille rien', { join: !!join, avantD, apresAutre, evt0: !!evt0 });
      dit(apres === 30000, 'T2 le signal temps réel d’une ligne suivie (la sienne) ⇒ rythme d’avant', apres);
    }
  }
  // ── X : prix de référence ────────────────────────────────────────────────
  {
    const F = monter();
    // (train ext 19) La base des prix de référence (`prixRefsOuvrir`, ligne `vrm_prix_ref`) arrive par le train app 7 : sur un
    // fond qui n'a NI la fonction NI la ligne, il n'y a rien à espacer (dit, pas rougi). Fonction absente mais ligne lue ⇒ rouge.
    const SRC_BG = require('fs').readFileSync(require('path').join(__dirname, '..', 'vinted-sync-extension', 'background.js'), 'utf8');
    if (!fn(F, 'prixRefsOuvrir') && !/PRIX_REF_LIGNE/.test(SRC_BG)) console.log('  ·  X0 pas de base des prix de référence dans ce fond (arrive par le train app 7) : rien à mesurer');
    else if (!fn(F, 'prixRefsOuvrir')) dit(false, 'X0 `prixRefsOuvrir` existe');
    else {
      // Les moteurs ouvrent la base des références sans toujours la fermer (rien de neuf à ranger) : c'est ce chemin-là.
      for (let i = 0; i < 8; i++) { await F.ctx.prixRefsOuvrir(); F.avancer(30000); }
      const n4 = F.compte(PREF);
      F.avancer(2 * 60000); await F.ctx.prixRefsOuvrir();
      dit(n4 === 1 && F.compte(PREF) === 2, `X1 prix de référence : 1 lecture en 4 min, relu après 5 min (avant : à chaque appel)`, { en4min: n4, apres5: F.compte(PREF) });
    }
  }
  // ── V : le permis « vérifier » ───────────────────────────────────────────
  {
    const F = monter();
    const permis = () => F.j.vrmApi.filter((e) => e.mode === 'permis');
    for (let i = 0; i < 60; i++) { await F.ctx.permisGeste('offre', 'vinted', { verifier: true, compte: '111' }); F.avancer(60000); }
    const nv = permis().length;
    dit(nv <= 30 && nv >= 8, `V1 une heure au calme : ${nv} demandes « vérifier » (≤ 30 ; 60 avant)`, nv);
    const n0 = permis().length;
    for (let i = 0; i < 3; i++) await F.ctx.permisGeste('offre', 'vinted', { compte: '111' });
    dit(permis().length - n0 === 3, 'V2 un GESTE redemande toujours le serveur (3 gestes, 3 demandes)', permis().length - n0);
  }
  // ── M : l'app et le panneau réveillent ───────────────────────────────────
  {
    const F = monter();
    F.avancer(40 * 60000); await F.ctx.delaiRelecture(30000);
    F.store.vrmReculRelecture = { evt: Date.now() + F.ctx.__decalage - 40 * 60000 };
    const avantP = await F.ctx.delaiRelecture(30000);
    await new Promise((r) => { try { F.envoyer({ from: 'cancale-popup', action: 'etatPopupInconnu' }, null, () => r()); } catch (_) { r(); } setTimeout(r, 50); });
    await new Promise((r) => setTimeout(r, 30));
    const apresP = await F.ctx.delaiRelecture(30000);
    dit(avantP === 240000 && apresP === 30000, 'M1 le panneau (popup) ouvert ⇒ rythme d’avant', { avantP, apresP });
    const src = fs.readFileSync(SRC, 'utf8');
    const ext = /onMessageExternal\.addListener\([\s\S]{0,900}?reveilRelecture\('app'\)/.test(src);
    dit(ext, 'M2 l’app qui parle à l’extension (onMessageExternal) réveille les relectures');
  }
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log(e && e.stack); process.exit(1); });
