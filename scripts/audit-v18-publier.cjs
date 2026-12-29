#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT — LES SIX CONSTATS DE L'AUDIT DE L'EXTENSION SUR LA PUBLICATION (27 déc., lot publications)
//  F1  200 publications finies n'empêchent plus la suivante ; une file vraiment pleine REFUSE (« file-pleine »), sans rien perdre ;
//  F2  une série en pause n'arrête pas les tâches directes derrière elle (les autres comptes : audit-publications-attente) ;
//  F3  « Mettre en ligne » : en vérification, à relire ou déjà faite ⇒ publiée, avec la phrase juste ; une tâche coincée se répare ;
//  F4  une catégorie sans taille ne demande pas la taille ; un lot refusé nomme l'article et dit lesquels sont prêts ;
//  F5  une garde passagère reporte le lot à SON heure (aucun article perdu) ; la prudence l'arrête au premier refus ;
//  F6  « Arrêter » pendant le formulaire : le brouillon n'est PAS publié.
//  Le VRAI background.js (scripts/_fond-vm.cjs), base inventée. `--prouve` (ou rien) : rejoué sous mutation. `--sans-mutations`.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..'), BG = path.join(R, 'vinted-sync-extension/background.js');
const cleNum = (v) => String(v == null ? '' : v).trim().toUpperCase();
const J1 = 'data:image/jpeg;base64,' + Buffer.from('photo-inventee').toString('base64');

async function controles(bg = BG, bavard = false) {
  let ok = 0, ko = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) { ok++; if (bavard) console.log('✅ ' + m); } else { ko++; rouges.push(m); if (bavard) console.log('❌ ' + m + (d !== undefined ? `\n   ${(JSON.stringify(d) || '').slice(0, 320)}` : '')); } };
  const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' : le code répond', String(e && e.message)); } };
  const t = Date.now();
  const fiche = (id, numero, o = {}) => ({ id, numero, origine: 'en-attente', titre: 'Sac en toile ' + numero, description: 'Très bon état, propre.', categorie: 'Femmes > Sacs', marque: 'Sans marque', taille: '', etat: 'Très bon état', couleurs: ['Bleu'], colis: 'petit', prix: 20, depot: { photos: ['p1'], couverture: 'p1', prepareeAt: new Date(t).toISOString() }, ...o });
  const fond = ({ fiches = {}, jobs = {}, lignes = {} } = {}) => {
    const F = faireFond({ src: bg, connecte: '111', lignes: { main: { vrm_fiches_neuves: fiches, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} }, vrm_aussi_file: { v: 1, rev: 1, jobs }, ...lignes }, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }] });
    const C = F.ctx; const ses = {};
    C.chrome.storage.session = { get: async (k) => ({ [k]: ses[k] }), set: async (o) => { Object.assign(ses, o); }, remove: async (k) => { delete ses[k]; } };
    C.relaisSessionOwner = async () => 'owner-banc'; C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() }); C.compteConnecte = async () => '111'; C.compteOngletCapte = async () => ({ p: 'vinted', id: '111' });
    C.photosStudioToutes = async () => [{ id: 'p1', img: J1 }]; C.vracFichesDepot = async () => ({}); C.lireResa = async () => ({ items: {} });
    C.ongletCarte = (s) => (s && s.tab ? { url: s.tab.url } : null); C.pauseFormulaire = async () => {}; C.avecActionPlein = async (a, b, fn) => fn(); C.idsDepot = async () => null;
    C.relireEnLigneDepot = async () => ({ etat: 'ok', ecarts: [] }); C.poserDepotAction = async () => {};
    return { F, C, jobs: () => { const l = F.lignes.vrm_aussi_file; return (l.data || l).jobs; }, lot: async () => (await C.chrome.storage.local.get('vrmDepotLot')).vrmDepotLot };
  };
  const sender = { id: 'x', tab: { id: 7, url: 'https://www.vinted.fr/' } };
  const job = (n, o = {}) => ({ site: 'vinted', brouillon: 'ea' + n + 'aaaaa', numero: String(n), compte: '111', reponses: {}, pct: 0, etat: 'attente', at: t - 1e6 + Number(n), maj: t - 1e6, ...o });

  // ── F1 ──
  await essai('F1', async () => {
    const { C } = fond();
    const vieux = {}; for (let i = 1; i <= 200; i++) vieux['vinted:' + i] = job(i, { etat: 'fait', id: '7' + i, maj: t - (300 - i) * 1000 });
    const d = C.faDemande({ site: 'vinted', brouillon: 'eabc12345', numero: '201', compte: '111' }, { jobs: vieux }, t, cleNum);
    const apres = C.faLigne({ jobs: { ...vieux, [d.cle]: d.job } }).jobs;
    dit(d.ok && !!apres['vinted:201'] && (C.faProchaine({ jobs: { ...vieux, [d.cle]: d.job } }, 'vinted', t) || {}).cle === 'vinted:201', 'F1 : la 201e publication reste dans la file et part', { d, n: Object.keys(apres).length });
    const plein = {}; for (let i = 1; i <= 200; i++) plein['vinted:' + i] = job(i);
    const r = C.faDemande({ site: 'vinted', brouillon: 'eabc12345', numero: '201', compte: '111' }, { jobs: plein }, t, cleNum);
    plein['vinted:999'] = job(999); const n = Object.keys(C.faLigne({ jobs: plein }).jobs).length;
    dit(r.ok === false && r.code === 'file-pleine' && n === 201, 'F1 : 200 articles attendent vraiment ⇒ refusé et dit ; aucun article en attente n’est jamais coupé', { r, n });
  });

  // ── F2 ──
  await essai('F2', async () => {
    const { C, jobs } = fond({ fiches: { ea1aaaaa: fiche('ea1aaaaa', '1'), ea2aaaaa: fiche('ea2aaaaa', '2') }, jobs: { 'vinted:1': job(1, { attendre: true, confirme: t, confirmePar: 'robot' }), 'vinted:2': job(2) } });
    await C.chrome.storage.local.set({ vrmRobotPub: { v: 1, id: 'rp', at: t, site: 'vinted', compte: '111', cles: ['vinted:1'], prochain: 0, pause: true } });
    const partis = []; C.faVintedTache = async (p) => { partis.push(p.job.numero); return { site: 'vinted' }; };
    await C.aussiFileTick('banc');
    dit(partis.join() === '2' && jobs()['vinted:1'].etat === 'attente', 'F2 : une série en pause laisse partir la demande directe derrière elle', partis);
  });

  // ── F3 ──
  for (const [rep, phrase, nom] of [[{ accepte: true, etape: 'verification', itemId: '7000001' }, /vérifie/, 'en vérification'], [{ accepte: true, etape: 'a-relire', itemId: '7000001' }, /pas encore relue/, 'à relire'], [{ accepte: false, code: 'deja', raison: 'déjà mis en ligne' }, /^$/, 'déjà mise en ligne'], [{ accepte: true, etape: 'fait', itemId: '7000001' }, /^$/, 'relue']]) await essai('F3', async () => {
    const lignes = { vinted_brouillon_5550001: { etat: 'brouillon', ficheId: 'ea1aaaaa', itemId: '7000001' } };
    const jb = { 'vinted:1': job(1, { etat: 'brouillon', id: '5550001', enLigne: t }) };
    const A = fond({ fiches: { ea1aaaaa: fiche('ea1aaaaa', '1') }, jobs: jb, lignes }); A.C.publierBrouillon = async () => rep; A.C.itemDuBrouillon = A.C.itemDuBrouillon || (async () => '');
    await A.C.aussiFileTick('banc'); const j = A.jobs()['vinted:1'];
    dit(j.etat === 'fait' && j.id === '7000001' && phrase.test(j.raison || ''), `F3 : « Mettre en ligne » touché dans VRM, ${nom} ⇒ publiée, la phrase juste`, j);
    const B = fond({ fiches: { ea1aaaaa: fiche('ea1aaaaa', '1', { taille: 'U' }) }, jobs: { 'vinted:1': job(1, { etat: 'brouillon', id: '5550001' }) }, lignes }); B.C.publierBrouillon = async () => rep; B.C.prixMiniCarte = async () => ({ ok: true, articles: [{ connu: 10 }] });
    B.C.fichesDepotLues = async () => [{ id: 'ea1aaaaa', numero: '1', titre: 'x', depose: 'brouillon', draftId: '5550001', manquePublier: [] }];
    const r = await B.C.prMettreEnLigne({ cle: 'vinted:1', confirme: true }, sender); const k = B.jobs()['vinted:1'];
    dit(r.ok === true && k.etat === 'fait' && k.id === '7000001', `F3 : … et depuis le panneau, ${nom}`, { r, k });
  });
  await essai('F3', async () => {
    const A = fond({ jobs: { 'vinted:1': job(1, { etat: 'brouillon', id: '5550001', enLigne: t }) } }); A.C.publierBrouillon = async () => ({ accepte: true, etape: 'echec', raison: 'Vinted a refusé' });
    await A.C.aussiFileTick('banc'); dit(A.jobs()['vinted:1'].etat === 'brouillon' && /refusé/.test(A.jobs()['vinted:1'].raison), 'F3 : un VRAI refus reste un refus (la tâche reste en brouillon, la raison dite)', A.jobs()['vinted:1']);
    const B = fond({ jobs: { 'vinted:1': job(1, { etat: 'brouillon', id: '5550001' }) }, lignes: { vinted_brouillon_5550001: { etat: 'publie', itemId: '7000001' } } });
    B.C.fichesDepotLues = async () => [{ id: 'ea1aaaaa', numero: '1', titre: 'x', depose: 'en-ligne', draftId: '5550001', manquePublier: [] }];
    let n = 0; B.C.publierBrouillon = async () => { n++; return { accepte: true, etape: 'fait' }; };
    const r = await B.C.prMettreEnLigne({ cle: 'vinted:1', confirme: true }, sender);
    dit(r.ok === true && !n && B.jobs()['vinted:1'].etat === 'fait' && B.jobs()['vinted:1'].id === '7000001', 'F3 : une tâche coincée (déjà en ligne) se répare, sans rien renvoyer', { r, n, j: B.jobs()['vinted:1'] });
  });

  // ── F4 ──
  await essai('F4', async () => {
    const F = { ea1aaaaa: fiche('ea1aaaaa', '1'), ea2aaaaa: fiche('ea2aaaaa', '2', { categorie: 'Femmes > Robes', titre: 'Robe rouge' }), ea3aaaaa: fiche('ea3aaaaa', '3', { categorie: 'Hommes > Chapeaux', catalogId: '33' }), ea4aaaaa: fiche('ea4aaaaa', '4', { categorie: 'Hommes > Gants', catalogId: '44' }) };
    const A = fond({ fiches: F, lignes: { vinted_champs_33: { champs: [{ code: 'color', titre: 'Couleur', requis: true }] } } });
    A.C.prGrillePour = async (c) => (/Sacs/.test(c) ? { cat: '20', grille: { options: [], sansTaille: true } } : /Gants/.test(c) ? { cat: '44', grille: null } : /Robes/.test(c) ? { cat: '10', grille: { options: [{ id: 1, t: 'M' }], sansTaille: false } } : { cat: '33', grille: null });
    const l = await A.C.fichesDepotLues(); const m = (id) => ((l || []).find((x) => x.id === id) || {}).manquePublier;
    dit(l && !m('ea1aaaaa').length && !m('ea3aaaaa').length && m('ea2aaaaa').join() === 'taille' && m('ea4aaaaa').join() === 'taille', 'F4 : un sac (ou un schéma sans taille) est prêt sans taille ; une robe, ou une catégorie pas lue, la demande toujours', { sac: l && m('ea1aaaaa'), robe: l && m('ea2aaaaa'), chapeau: l && m('ea3aaaaa') });
    A.C.depotTick = async () => ({});
    const r = await A.C.depotLancer({ ids: ['ea1aaaaa', 'ea2aaaaa'], mode: 'publier', confirme: true }, sender);
    dit(r.ok === false && r.code === 'pas-pretes' && r.pas.length === 1 && r.pas[0].titre === 'Robe rouge' && /taille/.test(r.pas[0].raison) && (r.pretes || []).join() === 'ea1aaaaa', 'F4 : un lot refusé nomme l’article et le champ, et dit lesquels sont prêts', r);
    const B = fond({ fiches: { ea1aaaaa: F.ea1aaaaa }, jobs: { 'vinted:1': job(1) } }); B.C.prGrillePour = A.C.prGrillePour; let lance = 0; B.C.depotTick = async () => { lance++; };
    await B.C.aussiFileTick('banc'); dit(lance === 1, 'F4 : par la file aussi, le sac part (plus de « à choisir : la taille »)', B.jobs()['vinted:1']);
  });

  // ── F5, F6 : le lot ──
  const lotDe = async (creer, o = {}) => {
    const F = { ea1aaaaa: fiche('ea1aaaaa', '1', { taille: 'U' }), ea2aaaaa: fiche('ea2aaaaa', '2', { taille: 'U' }) };
    const A = fond({ fiches: F }); const pub = [];
    A.C.creerVintedFiche = (m, s) => creer(m, A, s); A.C.publierBrouillon = async (m) => { pub.push(m.draftId); return { accepte: true, etape: 'fait', itemId: '7000001' }; };
    await A.C.chrome.storage.local.set({ vrmDepotLot: { v: 1, uid: '111', ids: ['ea1aaaaa', 'ea2aaaaa'], i: 0, mode: 'publier', etat: 'cours', prochain: 0, lanceLe: t, fiches: { ea1aaaaa: { etape: 'attente', numero: '1', preuves: {} }, ea2aaaaa: { etape: 'attente', numero: '2', preuves: {} } }, ...o } });
    return { ...A, pub };
  };
  const brouillon = { accepte: true, etape: 'fait', draftId: '5550001', lie: true, aFinir: [], relu: { titre: 'x' }, ecarts: [], ordrePhotos: 'bon', attendu: {} };
  await essai('F5', async () => {
    const reprise = Date.now() + 25 * 60000; let n = 0;
    const A = await lotDe(async () => (n++ ? brouillon : { accepte: false, code: 'secu-rodage', raison: 'compte récent : 10 gestes par heure', jusqua: reprise }));
    await A.C.depotTick(); let l = await A.lot();
    dit(l.etat === 'cours' && l.i === 0 && l.fiches.ea1aaaaa.etape === 'attente' && l.prochain >= reprise && l.attente && l.attente.jusqua === l.prochain, 'F5 : garde passagère ⇒ l’article attend, le lot reprend à l’heure de la garde, dite', l);
    await A.C.depotTick(); dit(n === 1, 'F5 : … rien n’est retenté avant cette heure', n);
    await A.C.depotTick(reprise + 5 * 60000); l = await A.lot();
    dit(l.fiches.ea1aaaaa.etape === 'fait' && l.i === 1 && !l.attente, 'F5 : … et il part tout seul à la reprise', l);
    const P = await lotDe(async () => ({ accepte: false, code: 'secu-prudence', raison: 'prudence', jusqua: reprise })); await P.C.depotTick(); const lp = await P.lot();
    dit(lp.etat === 'arretee' && lp.fiches.ea2aaaaa.etape === 'attente', 'F5 : la prudence arrête le lot au premier refus (les suivants ne sont pas dits « échoués »)', lp);
    const Q = await lotDe(async () => ({ accepte: false, code: 'secu-rodage', raison: 'r', jusqua: reprise }), { aussi: 'vinted:1', ids: ['ea1aaaaa'] }); await Q.C.depotTick(); const lq = await Q.lot();
    dit(lq.etat !== 'cours' && Q.C.faDepotIssue(lq.fiches.ea1aaaaa, 'publier').code === 'secu-rodage', 'F5 : une tâche de la file rend son refus passager à la file (jamais deux reprises)', lq);
  });
  await essai('F6', async () => {
    const A = await lotDe(async (m, X) => { await X.C.depotArreter(); return brouillon; }); await A.C.depotTick(); const l = await A.lot();
    dit(!A.pub.length && l.fiches.ea1aaaaa.etape === 'brouillon-arret' && /pas publié/.test(l.fiches.ea1aaaaa.raison) && l.etat === 'arretee', 'F6 : « Arrêter » pendant le formulaire ⇒ le brouillon n’est pas mis en ligne, et c’est dit', { p: A.pub, l });
    let st = null; const B = await lotDe(async (m, X) => { X.C.gardeStricte = async () => null; await X.C.depotArreter(); st = await X.C.arretFormulaire('111', { vinted_user_id: '111', domain: 'www.vinted.fr' }); return { accepte: false, code: st && st.code, raison: 'arrêté' }; }); await B.C.depotTick(); const lb = await B.lot();
    dit(st && st.code === 'depot-arrete' && !B.pub.length && lb.fiches.ea2aaaaa.etape === 'attente', 'F6 : l’arrêt est vu entre deux champs du formulaire', { st, lb });
    const D = await lotDe(async () => brouillon); await D.C.depotTick(); dit(D.pub.length === 1, 'F6 : sans « Arrêter », la publication va au bout (témoin)', D.pub);
  });
  return { ok, ko, rouges };
}
const MUT = [
  ['F1 la coupe aveugle', 'if (l.length > FA_MAX) {', 'l = l.slice(0, FA_MAX); if (l.length > FA_MAX) {'],
  ['F1 la file pleine rend ok', "!(faPlace(L) > 0)", 'false'],
  ['F2 la série en pause bloque', 'if (await prTourVenu(q.job)) { p = q; break; }', '{ if (await prTourVenu(q.job)) p = q; break; }'],
  ['F3 seulement « fait »', 'PUBLIEE_ETAPES.has(rp.etape)) || rp.code', "rp.etape === 'fait') || rp.code"],
  ['F3 un refus vaut publiée', 'const miseEnLigneFaite = (rp) => !!rp && (', 'const miseEnLigneFaite = (rp) => !!rp || ('],
  ['F4 sans la grille', "manquesDepot(f, n, 'publier', grilles[kG])", "manquesDepot(f, n, 'publier')"],
  ['F4 la grille pas lue vaut « sans taille »', "? { options: [], sansTaille: true } : null;\n}\nconst ficheSansCorps", "? { options: [], sansTaille: true } : { options: [], sansTaille: true };\n}\nconst ficheSansCorps"],
  ['F5 plus de report', 'if (DEPOT_REPORT.has(code)', 'if (false'],
  ['F5 la prudence continue', "'secu-prudence', 'secu-arret', ", ''],
  ['F6 l’arrêt n’est pas relu', "if (await depotArreteParLui()) { await fin(", 'if (false) { await fin('],
];
(async () => {
  const r = await controles(BG, true); let manque = 0;
  if (!process.argv.includes('--sans-mutations')) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'v18pub-')), src = fs.readFileSync(BG, 'utf8');
    for (const [nom, de, vers] of MUT) {
      if (!src.includes(de)) { console.log('❌ mutation introuvable : ' + nom); manque++; continue; }
      const f = path.join(dir, 'bg.js'); fs.writeFileSync(f, src.replace(de, () => vers)); let m; try { m = await controles(f); } catch (e) { m = { ko: 1, rouges: [String(e)] }; }
      if (m.ko) console.log(`✅ mutation « ${nom} » ⇒ ${m.ko} rouge(s)`); else { manque++; console.log(`❌ mutation « ${nom} » : aucun contrôle ne la voit`); }
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`\n${r.ko || manque ? '❌' : '✅'} audit-v18-publier : ${r.ok} verts, ${r.ko} rouge(s) ; ${MUT.length - manque}/${MUT.length} mutations vues`);
  process.exit(r.ko || manque ? 1 : 0);
})();
