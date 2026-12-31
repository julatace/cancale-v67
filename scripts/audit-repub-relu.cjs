#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : CE QUI ATTEND EST RELU CHEZ VINTED, PAR SON IDENTIFIANT (<repub-relu-regle>, 31 déc.)
//
//  Julien, 31 déc. (5.822) : « quand je réouvre l'extension, il faudrait que ça relise Vinted automatiquement. Là, ça met encore mon
//  manteau en brouillon alors que je l'ai publié à la main. Ça n'a pas suivi le vrai statut de l'article. »
//  Jugé sur le VRAI background.js (scripts/_fond-vm.cjs, faux Vinted, données inventées — le dépôt est public) :
//   R1  le brouillon d'une mise en ligne PROGRAMMÉE publié à la main ⇒ la paire « faite · à la main », la mise en ligne retirée de
//       la file, le coffre porte le nouvel identifiant (le N° suit) ; 0 completion, 0 suppression, même après le tour de la file
//   R2  la paire ARRÊTÉE d'une série, publiée à la main ⇒ faite, la série finie, rien d'envoyé
//   R3  le brouillon supprimé sur Vinted (404) ⇒ « Brouillon supprimé sur Vinted », le geste « Relancer » ; rien ne repart
//   R4  toujours un brouillon ⇒ rien ne change
//   R5  lecture ratée (500) ⇒ rien ne change, « pas su » (null, jamais deviné)
//   R6  le budget de lecture : chaque lecture passe par lui ; plein ⇒ aucune lecture, « relu plus tard » et l'heure ; 4 au plus par
//       passage, un passage par 2 min
//   R7  les paires d'un AUTRE compte ne sont ni lues ni touchées
//   R8  « l'ancienne est peut-être encore en ligne » ⇒ l'ancienne est relue (partie)
//   R9  le panneau ouvert lance la relecture ; Annonces montre en ligne le brouillon relu en ligne après la lecture du dressing
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--prouve` : chaque mutation rend l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'publiee-ignoree': ["if (v === 'en-ligne') await reluPubliee(uid, x);", "if (false) await reluPubliee(uid, x);"],
  'file-gardee': ["if (j.enCoursLe) enVol = true; else delete cur[k];", 'if (j.enCoursLe) enVol = true;'],
  'parti-ignore': ["else if (v === 'parti') await reluBrouillonParti(uid, x);", ''],
  'sans-budget': ["const g = await gardeLecture(uid, acc, 'enligne').catch(() => ({ ok: false, code: 'garde' }));", 'const g = null;'],
  'pas-su-devine': ["if (!it || typeof it !== 'object' || typeof it.is_draft !== 'boolean') return null;", "if (!it || typeof it !== 'object' || typeof it.is_draft !== 'boolean') return 'parti';"],
  'autre-compte': ["g[ATELIER_CLE].v === 1 && String(g[ATELIER_CLE].uid) === uid ?", 'g[ATELIER_CLE].v === 1 ?'],
  'sans-ancienne': ["if (v !== null && x.incertaine && !x.supprime) {", 'if (false) {'],
  'panneau-muet': ["if (plateforme === 'vinted' && !o.fenetre) sansRejet(relireRepubsAttente(u), 'repub_relu');", ''],
  'annonces-vieilles': ["if (x && x.statut === 'brouillon') { x.statut = 'en_vente';", "if (false) { x.statut = 'en_vente';"],
  'max-ignore': ['.sort((x, y) => age(x) - age(y)).slice(0, REPUB_RELU_MAX);', '.sort((x, y) => age(x) - age(y));'],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ R\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-repub-relu-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const JETON = 'jeton-page-banc-0123456789', MIN = 60000, T0 = Date.now(), iso = (t) => new Date(t).toISOString();
const ONGLET = { tab: { id: 7, url: 'https://www.vinted.fr/member/111' }, frameId: 0 };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg'];
// o.paires : { id: { etape, draftId? } } (l'atelier du compte 111) · o.coffres : { id: versBrouillon } · o.attente : jobs
// o.vinted(id) : la réponse de Vinted à la lecture de CET identifiant · o.store : en plus
function monter(o = {}) {
  const lignes = { main: { capturedAt: iso(T0), vinted_annonce_numeros: { 9101: { numero: '41', accountId: '111' } } }, vinted_listing_dates: {}, ...(o.lignes || {}) };
  for (const [id, vb] of Object.entries(o.coffres || {})) lignes[`coffre_${vb.uid || '111'}_${id}`] = { id, title: 'Manteau inventé ' + id, price: 60, desc: 'Très bon état.', photos: PHOTOS, versBrouillon: Object.assign({ at: iso(T0 - 30 * MIN), majAt: iso(T0 - 20 * MIN), publier: true }, vb) };
  for (const vb of Object.values(o.coffres || {})) if (vb.draftId) lignes[`vinted_brouillon_${vb.draftId}`] = { id: vb.draftId, uid: vb.uid || '111', etat: 'brouillon', titre: 'Manteau inventé', ancienId: '' };
  const store = Object.assign({ __repubRequetes: true }, o.store || {});
  if (o.atelier !== false && o.paires) store.vrmAtelierRepub = Object.assign({ v: 1, uid: '111', ids: Object.keys(o.paires), i: 0, espacement: { mode: 'fixe', min: 8, max: 8 }, options: {}, etat: 'arretee', lanceLe: T0 - 40 * MIN, prochain: T0, paires: JSON.parse(JSON.stringify(o.paires)) }, o.serie || {});
  if (o.attente) store.vrmRepubAttente = JSON.parse(JSON.stringify(o.attente));
  const f = faireFond({ src: BG, lignes, store, connecte: '111', comptes: [{ vinted_user_id: '111', login: 'compte_banc', domain: 'www.vinted.fr' }, { vinted_user_id: '222', login: 'autre_banc', domain: 'www.vinted.fr' }], cdn: () => ({ status: 200 }),
    vinted: (e) => {
      const m = /\/item_upload\/items\/(\d+)$/.exec(e.chemin);
      if (e.methode === 'GET' && m) return (o.vinted && o.vinted(m[1])) || { status: 200, body: { item: { id: Number(m[1]), is_draft: true, user_id: 111 } } };
      return { status: 404, body: {} };
    } });
  f.ctx.__vrmPausesVues = [];
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
const lus = (f) => f.j.vinted.filter((v) => v.methode === 'GET' && /item_upload\/items\/\d+$/.test(v.chemin)).map((v) => v.chemin.replace(/.*\/items\//, ''));
const ecrits = (f) => f.j.vinted.filter((v) => v.methode !== 'GET' || /completion|delete|drafts$/.test(v.chemin));
const atelier = (f) => f.store.vrmAtelierRepub || {};
const coffre = (f, id, uid = '111') => ((f.lignes[`coffre_${uid}_${id}`] || {}).versBrouillon) || {};
async function relire(f, uid = '111') { try { return await f.ctx.relireRepubsAttente(uid); } catch (e) { return { erreur: String(e && e.stack || e) }; } }
const EN_LIGNE = (id) => ({ status: 200, body: { item: { id: Number(id), is_draft: false, is_closed: false, user_id: 111 } } });
(async () => {
  console.log('R1 · mise en ligne programmée, brouillon publié à la main');
  { const f = monter({ paires: { 9101: { etape: 'planifiee', at: T0 - 10 * MIN, du: T0 + 20 * MIN } }, serie: { etat: 'cours', i: 1 },
      attente: { 9101: { id: '9101', uid: '111', draftId: '88001', du: T0 + 20 * MIN, num: '41' } },
      coffres: { 9101: { etat: 'brouillon-range', draftId: '88001', supprime: true } }, vinted: (id) => (id === '88001' ? EN_LIGNE(id) : null) });
    const r = await relire(f);
    const p = (atelier(f).paires || {})['9101'] || {};
    dit(lus(f).includes('88001'), 'R1 le brouillon 88001 est relu chez Vinted par son identifiant', JSON.stringify(r) + ' ' + lus(f));
    dit(p.etape === 'fait' && p.parLui === true && String(p.nouvelId) === '88001', 'R1 la paire est « faite · publiée à la main », nouvel identifiant 88001', JSON.stringify(p));
    dit(!(f.store.vrmRepubAttente || {})['9101'], 'R1 sa mise en ligne programmée est retirée de la file', JSON.stringify(f.store.vrmRepubAttente));
    const vb = coffre(f, '9101');
    dit(vb.etat === 'fait' && String(vb.nouvelId) === '88001', 'R1 le coffre porte le nouvel identifiant (le N° suit, src/repriseNumero.js)', JSON.stringify(vb).slice(0, 300));
    try { await f.ctx.miseEnLigneTick(); } catch (_) {}
    dit(ecrits(f).length === 0, 'R1 0 completion, 0 suppression, 0 brouillon envoyés (même après le tour de la file)', JSON.stringify(ecrits(f)));
    dit((((f.store.vrmRepubRelu || {})['111'] || {}).paires || {})['9101'] && f.store.vrmRepubRelu['111'].paires['9101'].etat === 'en-ligne' && Number(f.store.vrmRepubRelu['111'].at) > 0, 'R1 l’heure de la vérification est rangée (« Vérifié sur Vinted à HH:MM »)', JSON.stringify(f.store.vrmRepubRelu));
    dit(atelier(f).relu && Number(atelier(f).relu.at) > 0 && !atelier(f).relu.enVol, 'R1 la carte de la série porte « vérifié à » (et plus « je relis »)', JSON.stringify(atelier(f).relu)); }
  console.log('R2 · paire arrêtée d’une série, publiée à la main');
  { const f = monter({ paires: { 9101: { etape: 'arret', at: T0 - 10 * MIN, code: 'vinted-pause', derniere: 'brouillon' } }, serie: { arret: { id: '9101', code: 'vinted-pause' } },
      coffres: { 9101: { etat: 'a-publier', draftId: '88001', supprime: false, cause: 'suppression-pause-403' } }, vinted: (id) => (id === '88001' ? EN_LIGNE(id) : null) });
    await relire(f);
    const a = atelier(f), p = (a.paires || {})['9101'] || {};
    dit(p.etape === 'fait' && p.parLui === true, 'R2 la paire arrêtée est faite (publiée à la main)', JSON.stringify(p));
    dit(a.etat === 'finie' && a.i === 1 && !a.arret, 'R2 la série la compte faite (finie, 1/1)', JSON.stringify({ e: a.etat, i: a.i, arret: a.arret }));
    dit(ecrits(f).length === 0, 'R2 rien n’est envoyé (ni mise en ligne, ni suppression)', JSON.stringify(ecrits(f))); }
  console.log('R3 · brouillon supprimé sur Vinted');
  { const f = monter({ paires: { 9101: { etape: 'planifiee', at: T0 - 10 * MIN, du: T0 + 20 * MIN } }, serie: { etat: 'cours', i: 1 },
      attente: { 9101: { id: '9101', uid: '111', draftId: '88001', du: T0 + 20 * MIN } },
      coffres: { 9101: { etat: 'brouillon-range', draftId: '88001', supprime: true } }, vinted: (id) => (id === '88001' ? { status: 404, body: {} } : null) });
    await relire(f);
    const p = (atelier(f).paires || {})['9101'] || {};
    dit(p.etape === 'arret' && p.cause === 'brouillon-supprime' && p.brouillonParti === true, 'R3 la paire dit « Brouillon supprimé sur Vinted » (geste « Relancer »)', JSON.stringify(p));
    dit(!(f.store.vrmRepubAttente || {})['9101'], 'R3 la mise en ligne d’un brouillon parti sort de la file', JSON.stringify(f.store.vrmRepubAttente));
    try { await f.ctx.miseEnLigneTick(); } catch (_) {}
    dit(ecrits(f).length === 0, 'R3 rien ne repart seul', JSON.stringify(ecrits(f))); }
  console.log('R4 · toujours un brouillon');
  { const P = { 9101: { etape: 'arret', at: T0 - 10 * MIN, code: 'vinted-pause', derniere: 'brouillon', raison: 'x' } };
    const f = monter({ paires: P, coffres: { 9101: { etat: 'a-publier', draftId: '88001', supprime: false } } });
    await relire(f);
    dit(lus(f).includes('88001') && JSON.stringify(atelier(f).paires['9101']) === JSON.stringify(P['9101']) && coffre(f, '9101').etat === 'a-publier', 'R4 relu, toujours un brouillon : rien ne change', JSON.stringify(atelier(f).paires) + ' ' + lus(f));
    dit(ecrits(f).length === 0, 'R4 rien n’est envoyé'); }
  console.log('R5 · lecture ratée');
  { const P = { 9101: { etape: 'planifiee', at: T0 - 10 * MIN, du: T0 + 20 * MIN } };
    const f = monter({ paires: P, serie: { etat: 'cours', i: 1 }, attente: { 9101: { id: '9101', uid: '111', draftId: '88001', du: T0 + 20 * MIN } },
      coffres: { 9101: { etat: 'brouillon-range', draftId: '88001', supprime: true } }, vinted: () => ({ status: 500, body: 'oups' }) });
    await relire(f);
    const v = ((((f.store.vrmRepubRelu || {})['111'] || {}).paires) || {})['9101'];
    dit(lus(f).includes('88001') && JSON.stringify(atelier(f).paires['9101']) === JSON.stringify(P['9101']) && !!(f.store.vrmRepubAttente || {})['9101'] && coffre(f, '9101').etat === 'brouillon-range', 'R5 lecture ratée : la paire, la file et le coffre ne bougent pas', JSON.stringify({ p: atelier(f).paires, a: f.store.vrmRepubAttente }));
    dit(v && v.etat === null, 'R5 le verdict est « pas su » (null)', JSON.stringify(v)); }
  console.log('R6 · le budget de lecture');
  { const ids = ['9101', '9102', '9103', '9104', '9105', '9106'], P = {}, C = {};
    ids.forEach((id, k) => { P[id] = { etape: 'arret', at: T0 - 10 * MIN, code: 'refus' }; C[id] = { etat: 'a-publier', draftId: String(88001 + k), supprime: false }; });
    const f = monter({ paires: P, coffres: C });
    const gl = f.ctx.gardeLecture; let gardes = 0; f.ctx.gardeLecture = async (...a) => { gardes++; return gl(...a); };
    await relire(f);
    const n1 = lus(f).length;
    dit(n1 > 0 && n1 <= 4, `R6 4 lectures au plus par passage (${n1})`, lus(f));
    dit(gardes >= n1, `R6 chaque lecture est passée par le budget de lecture (${gardes} gardes, ${n1} lectures)`);
    await relire(f);
    dit(lus(f).length === n1, 'R6 un second passage tout de suite ne lit rien (un passage par 2 min)', lus(f));
    const plein = Array.from({ length: 20 }, (_, k) => T0 - (k + 1) * 1000);
    const f2 = monter({ paires: P, coffres: C, store: { vrmLectures: { 111: plein } } });
    const r2 = await relire(f2);
    const st = (f2.store.vrmRepubRelu || {})['111'] || {};
    dit(lus(f2).length === 0, 'R6 budget plein : aucune lecture', lus(f2));
    dit(st.code && /lecture|budget/.test(st.code) && Number(st.jusqua) > Date.now(), `R6 « relu plus tard » et l’heure (${st.code}, ${st.jusqua ? new Date(st.jusqua).toISOString().slice(11, 16) : '—'})`, JSON.stringify(r2)); }
  console.log('R7 · un autre compte');
  { const f = monter({ paires: { 9201: { etape: 'attente', at: T0 - 10 * MIN, reprise: true, draftId: '88201' } }, serie: { uid: '222' },
      coffres: { 9201: { uid: '222', etat: 'a-publier', draftId: '88201', supprime: false } }, vinted: (id) => EN_LIGNE(id) });
    await relire(f, '111');
    dit(!lus(f).includes('88201'), 'R7 le compte de l’onglet (111) ne lit pas le brouillon d’un autre compte', lus(f));
    dit(atelier(f).paires['9201'].etape === 'attente' && coffre(f, '9201', '222').etat === 'a-publier', 'R7 ses paires ne bougent pas');
    await relire(f, '222');
    dit(!lus(f).includes('88201') && atelier(f).paires['9201'].etape === 'attente', 'R7 demandé pour l’autre compte, onglet sur 111 : rien n’est lu (garde du compte de l’onglet)', lus(f)); }
  console.log('R8 · l’ancienne est peut-être encore en ligne');
  { const f = monter({ coffres: { 9101: { etat: 'suppression-incertaine', draftId: '88001', supprime: false, cause: 'suppression-incertaine' } }, vinted: (id) => (id === '9101' ? { status: 404, body: {} } : null) });
    await relire(f);
    const v = ((((f.store.vrmRepubRelu || {})['111'] || {}).paires) || {})['9101'] || {};
    dit(lus(f).includes('9101') && v.ancienne === 'partie', 'R8 l’ancienne est relue : partie', JSON.stringify(v) + ' ' + lus(f));
    dit(ecrits(f).length === 0, 'R8 rien n’est envoyé'); }
  console.log('R9 · le panneau ouvert');
  { const f = monter({ paires: { 9101: { etape: 'planifiee', at: T0 - 10 * MIN, du: T0 + 20 * MIN } }, serie: { etat: 'cours', i: 1 },
      attente: { 9101: { id: '9101', uid: '111', draftId: '88001', du: T0 + 20 * MIN } },
      coffres: { 9101: { etat: 'brouillon-range', draftId: '88001', supprime: true } }, vinted: (id) => (id === '88001' ? EN_LIGNE(id) : null),
      lignes: { harvest_111_listings: { type: 'listings', capturedAt: iso(T0 - 5 * MIN), nItems: 2, complet: true, payload: { items: [
        { id: 88001, title: 'Manteau inventé', price: { amount: '60.0' }, is_draft: true, is_closed: false, is_hidden: false, photos: [] },
        { id: 7001, title: 'Autre annonce inventée', price: { amount: '30.0' }, is_draft: false, is_closed: false, is_hidden: false, photos: [] }] } } } });
    f.ctx.compteConnecte = async () => '111'; f.ctx.retourSurVinted = async () => ({ ok: true }); f.ctx.relireDepuisPanneau = async () => false;
    try { await f.ctx.carteListes({ action: 'carteListes' }, ONGLET); } catch (_) {}
    for (let k = 0; k < 40 && !((f.store.vrmRepubRelu || {})['111'] || {}).at; k++) await new Promise((ok) => setTimeout(ok, 100));
    dit(lus(f).includes('88001'), 'R9 ouvrir le panneau relit ce qui attend', lus(f));
    let l = null; try { l = await f.ctx.carteListes({ action: 'carteListes' }, ONGLET); } catch (e) { l = { erreur: String(e && e.stack) }; }
    const x = ((l && l.annonces && l.annonces.toutes) || []).find((y) => String(y.id) === '88001');
    dit(x && x.statut === 'en_vente' && l.annonces.statuts.brouillon === 0, 'R9 Annonces : le brouillon relu en ligne est montré en ligne (la lecture la plus récente gagne)', JSON.stringify(x || l).slice(0, 300)); }
  console.log(ko ? `\n❌ republier relu : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ republier relu : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
