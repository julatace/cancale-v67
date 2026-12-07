#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REVUE DE L'EXTENSION, 7 DÉC. (5.564) — la republication et la lecture du dressing.
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) ; les gestes de la page sont remplacés par des doublures
//  qui notent ce qu'on leur demande (aucune page, aucun Vinted).
//   R1  « Refaire » d'une paire dont l'ancienne est DÉJÀ supprimée (comptée au quota du jour) : le quota plein ne la bloque
//       pas (sinon elle reste supprimée, rien en ligne) ; une paire pas encore supprimée reste soumise au quota.
//   R2  « Refaire » qui met en ligne : la place réservée au plafond = 2 gestes (brouillon + « Ajouter »), rendue au prorata.
//   R3  « Reprendre » d'un « fait » écrit par un ÉCHEC (brouillon sans id, brouillon qui ne suit pas la fiche, suppression
//       refusée) : jamais « déjà fait / en ligne ✓ » ; l'annonce est toujours en ligne, le geste est dit.
//   R4  Suppression / mise en ligne par la page arrêtées AVANT tout clic (onglet, script, page qui n'est pas la bonne) :
//       « rien n'est parti », le brouillon attend ; jamais « peut-être supprimée / peut-être en ligne » ni verrou.
//   R5  `listePlusRiche` : une page qui se dit partielle (20 sur 23) ne remplace jamais une liste rangée complète (18 sur 18) ;
//       elle remplace toujours une liste rangée elle-même partielle et plus pauvre.
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). Données inventées.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const { faireFond } = require('./_fond-vm.cjs');
const BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const essai = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' — a levé', e && (e.stack || e.message)); } };
const UID = '111', ID = '4000000001', ACC = { vinted_user_id: UID, login: 'banc', domain: 'www.vinted.fr', access_token: 'jeton' };
const DRAFT = { title: 'Baskets banc', price: { amount: '50.0', currency_code: 'EUR' }, description: 'Une description assez longue pour Vinted.', catalog_id: 1, size_id: 2, brand_id: 3, status_id: 4, package_size_id: 1, color_ids: [1] };
function monde(vb) {
  const lignes = { main: {}, [`coffre_${UID}_${ID}`]: { versBrouillon: Object.assign({ uid: UID, corps: JSON.stringify({ draft: DRAFT }), at: new Date(Date.now() - 3600000).toISOString() }, vb), photos: ['https://images1.vinted.net/t/01_00a_Abcdefgh/f800/1.jpeg'], desc: DRAFT.description } };
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes });
  const c = f.ctx; f.notes = { jour: 0, stricte: [], rendu: [], recreer: [], maj: [], verrou: [], lever: [] };
  c.gardeJourRepub = async () => { f.notes.jour++; return { code: 'quota-jour', raison: 'quota plein (banc)' }; };
  c.gardeStricte = async (u, a, o) => { if (!(o && o.lecture)) { f.notes.stricte.push(o); if (o && o.recu) o.recu.at = 12345; } return null; };
  c.rendreActions = (u, at, n) => { f.notes.rendu.push(n); };
  c.lireFreinRepub = async () => null; c.lireVerrouRecreer = async () => 0; c.avecVinted = (fn) => fn(); c.suiviRepub = () => {};
  c.reglerAvant = async () => ({ manque: [], question: null }); c.refusDejaVu = async () => null; c.semerPreuvesRepub = async () => {};
  c.recreerParFormulaire = async (x) => { f.notes.recreer.push({ versB: x.versB, dejaSupprimee: x.dejaSupprimee }); return { envoyes: f.envoyes == null ? 2 : f.envoyes, r: { accepte: true, etape: 'fait', nouvelId: '4000000099' } }; };
  c.majVersBrouillon = async (u, id, p) => { f.notes.maj.push(p); return true; };
  c.poserVerrouRecreer = async (k) => { f.notes.verrou.push(k); }; c.leverVerrouRecreer = async (k) => { f.notes.lever.push(k); };
  return f;
}
(async () => {
  console.log('R1–R2. « Refaire » d’une paire dont l’ancienne est déjà supprimée');
  await essai('R1', async () => {
    const f = monde({ etat: 'a-refaire', publier: true, supprime: true, supprimeLe: new Date(Date.now() - 600000).toISOString() });
    const r = await f.ctx.refaireBrouillon({ uid: UID, id: ID, confirme: true });
    dit(r && r.code !== 'quota-jour' && f.notes.recreer.length === 1 && f.notes.recreer[0].versB === false, 'R1 l’ancienne déjà supprimée (comptée au quota) ⇒ le quota plein ne bloque pas sa mise en ligne', JSON.stringify({ r, n: f.notes }));
    const s = f.notes.stricte[0] || {};
    dit(Number(s.actions) === 2, 'R2 mise en ligne après le brouillon ⇒ 2 places réservées au plafond (brouillon + « Ajouter »)', JSON.stringify(s));
    const f2 = monde({ etat: 'a-refaire', publier: true, supprime: true }); f2.envoyes = 1;
    await f2.ctx.refaireBrouillon({ uid: UID, id: ID, confirme: true });
    dit(f2.notes.rendu.length === 1 && f2.notes.rendu[0] === 1, 'R2 un seul geste parti ⇒ une place rendue', JSON.stringify(f2.notes.rendu));
    const f3 = monde({ etat: 'a-refaire', publier: false, supprime: false });
    const r3 = await f3.ctx.refaireBrouillon({ uid: UID, id: ID, confirme: true });
    dit(r3 && r3.code === 'quota-jour' && !f3.notes.recreer.length, 'R1 une paire PAS encore supprimée reste soumise au quota du jour', JSON.stringify(r3));
  });

  console.log('R3. « Reprendre » un « fait » écrit par un échec');
  await essai('R3', async () => {
    for (const cause of ['sans-id', 'formulaire-ecart', 'suppression-refusee-403']) {
      const f = monde({ etat: 'fait', cause, methode: 'formulaire', suivi: 2, ...(cause === 'sans-id' ? {} : { draftId: '4000000050' }), publier: true, supprime: false, envoi: null });
      const r = await f.ctx.reprendreRepub({ uid: UID, id: ID, confirme: true });
      dit(r && !(r.accepte && r.etape === 'fait') && r.code === 'a-corriger' && /toujours en ligne/.test(String(r.raison || '')), `R3 « ${cause} » ⇒ jamais « déjà fait » : l’annonce toujours en ligne, le geste dit`, JSON.stringify(r));
    }
    const f = monde({ etat: 'fait', methode: 'formulaire', draftId: '4000000050', nouvelId: '4000000099', publier: true, supprime: true });
    const r = await f.ctx.reprendreRepub({ uid: UID, id: ID, confirme: true });
    dit(r && r.accepte && r.etape === 'fait' && r.deja === true, 'R3 une paire vraiment en ligne reste « déjà fait »', JSON.stringify(r));
  });

  console.log('R4. Arrêtée avant tout clic : rien n’est parti');
  await essai('R4', async () => {
    for (const code of ['identite', 'onglet', 'script']) {
      const f = monde({}); f.ctx.noterEnvoi = async () => true;
      f.ctx.etapeFormulaire = async () => ({ ok: false, code });
      const rd = await f.ctx.supprimerParFormulaire(ACC, UID, ID, 7, '4000000050', false);
      dit(rd && rd.parti === false && rd.r && rd.r.etape === 'echec' && !f.notes.verrou.length && f.notes.maj.some((p) => p.envoi === null && p.supprime === false) && !/PEUT-ÊTRE/.test(rd.r.raison || ''), `R4 suppression arrêtée avant le clic (« ${code} ») ⇒ pas partie, le brouillon attend, aucun verrou`, JSON.stringify({ rd, n: f.notes }));
      const g = monde({}); g.ctx.noterEnvoi = async () => true; g.ctx.arretFormulaire = async () => null; g.ctx.naviguerTravail = async () => true; g.ctx.pauseFormulaire = async () => {};
      g.ctx.etapeFormulaire = async (a, t, e) => (e === 'formulairePret' ? { ok: true } : { ok: false, code });
      const rp = await g.ctx.publierParFormulaire(ACC, UID, ID, 7, '4000000050', { titre: 't', prix: 50 });
      dit(rp && rp.parti === false && rp.r && rp.r.etape === 'brouillon-a-refaire' && g.notes.lever.includes('b4000000050') && !g.notes.maj.some((p) => p.etat === 'mise-en-ligne-incertaine'), `R4 mise en ligne arrêtée avant « Ajouter » (« ${code} ») ⇒ le brouillon attend, verrou levé, jamais « incertaine »`, JSON.stringify({ rp, n: g.notes }));
    }
  });

  console.log('R5. Une page partielle ne remplace pas un dressing rangé complet');
  await essai('R5', async () => {
    const it = (n, d = 0) => Array.from({ length: n }, (_, i) => ({ id: 5000 + d + i }));
    const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes: { [`harvest_${UID}_listings`]: { type: 'listings', capturedAt: new Date().toISOString(), nItems: 18, payload: { pagination: { total_entries: 18 }, items: it(18) } } } });
    const r = await f.ctx.listePlusRiche(`harvest_${UID}_listings`, { items: it(20, 100), pagination: { total_entries: 23 } }, 'items');
    dit(r === false, 'R5 page 1 (20 sur 23) sur une liste rangée complète (18 sur 18) ⇒ refusée', String(r));
    const g = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes: { [`harvest_${UID}_listings`]: { type: 'listings', capturedAt: new Date().toISOString(), nItems: 10, payload: { pagination: { total_entries: 30 }, items: it(10) } } } });
    const r2 = await g.ctx.listePlusRiche(`harvest_${UID}_listings`, { items: it(20, 100), pagination: { total_entries: 30 } }, 'items');
    dit(r2 === true, 'R5 page de 20 sur 30 sur une liste rangée partielle de 10 ⇒ écrite (jamais plus pauvre, comme avant)', String(r2));
    const r3 = await f.ctx.listePlusRiche(`harvest_${UID}_listings`, { items: it(23, 100), pagination: { total_entries: 23 } }, 'items');
    dit(r3 === true, 'R5 la capture complète (23 sur 23) fait foi', String(r3));
  });

  console.log(ko ? `❌ revue de l’extension 5.564 : ${ko} rouge(s), ${ok} vert(s)` : `✅ revue de l’extension 5.564 : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})();
