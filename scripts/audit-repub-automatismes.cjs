#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES AUTOMATISMES DE LA REPUBLICATION (audit du 14 déc., défauts confirmés)
//
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) face à un faux Vinted, par le chemin par défaut (les requêtes
//  de la page, `repubrequetes`) :
//   C1  sans « Modifier le prix », le prix part TEL QUEL (le plancher ne remonte jamais un prix qu'il n'a pas touché) ;
//       avec une baisse, le plancher l'arrête, jamais au-dessus du prix de départ
//   C2  titre et prix de base = l'annonce EN LIGNE lue (une baisse récente n'est pas défaite par un coffre plus ancien) ;
//       la baisse relue réécrit le prix du coffre
//   C3  des mises en ligne planifiées dues ensemble (après une veille) ne partent pas en rafale : une par passe et par
//       compte, les suivantes espacées de 60 à 180 s ; une place réservée il y a plus de 15 min est redatée
//   C4  un empêchement passager à l'heure de la mise en ligne (autre compte dans l'onglet) garde le job, reporté ;
//       revenu sur le bon compte, la mise en ligne part une seule fois
//   C5  l'atelier suit la mise en ligne planifiée : « fait » ⇒ la paire est faite et relue avant la suivante (pause
//       « en vérification ») ; refusée ⇒ la série s'arrête
//   C6  « parti » noté AVANT le brouillon : un fond tué pendant le POST ⇒ « Reprendre » ne dit pas « intacte », une
//       relance ne refait pas de brouillon
//   C7  « Reprendre » refait un brouillon perdu par les requêtes quand c'est le chemin choisi (aucun formulaire)
//  `AUDIT_BG=<chemin>` juge un autre background.js (le code d'avant : rouge). `--mutation=nom` ; `--prouve` : chaque
//  mutation doit rendre l'audit rouge. Données inventées (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
let BG = process.env.AUDIT_BG || path.join(__dirname, '..', 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'c1-plancher-sans-option': ['else if (msg.prix != null && plOk && prix < pl) prix = pl;', 'else if (plOk && prix < pl) prix = pl;'],
  'c1-plancher-au-dessus': ['if (pctOp < 0 && plOk && prix < pl) prix = Math.min(prix0, pl);', 'if (pctOp < 0 && plOk && prix < pl) prix = pl;'],
  'c2-prix-du-coffre': ['const prixBase = isFinite(prixLu) && prixLu > 0 ? prixLu : Number(sauve && sauve.price);', 'const prixBase = Number(sauve && sauve.price);'],
  'c2-titre-du-coffre': ["const titreBase = titreLu || (sauve && sauve.title) || '';", "const titreBase = (sauve && sauve.title) || '';"],
  'c2-baisse-sans-coffre': ['try { await prixCoffreRelu(uid, id, pr); } catch (_) {}', ''],
  'c3-rafale': ['if (t - d < ecart) { cur[j.id] = { ...j, du: d + ecart, espaceDe: d };', 'if (false) { cur[j.id] = { ...j, du: d + ecart, espaceDe: d };'],
  'c3-dernier-oublie': ['if (r && !r.file && !(r.refaire === true && r.passager === true)) await noterDerniereMiseEnLigne(job.uid);', ''],
  'c3-place-pas-redatee': ['if (job.placeRendue === true || (Number(job.tRes) > 0 && Date.now() - Number(job.tRes) > REDATER_PLACE_MS)) {', 'if (job.placeRendue === true) {'],
  'c4-job-efface': ['if (r && r.refaire === true && r.passager === true) {\n          // (27 déc.)', 'if (false) {\n          // (27 déc.)'],
  'c4-autre-compte-pas-passager': ["const CODES_MISE_EN_LIGNE_PASSAGERS = ['vinted-pause', 'vinted-absent', 'vinted-autre', 'tour'];", "const CODES_MISE_EN_LIGNE_PASSAGERS = ['vinted-pause', 'vinted-absent', 'tour'];"],
  'c5-atelier-ignore': ['try { await atelierApresMiseEnLigne(job, r); } catch (_) {}', ''],
  'c5-sans-dernier': ['if (/^\\d{4,15}$/.test(nouvelId)) a.dernier = {', 'if (false) a.dernier = {'],
  'c6-brouillon-pas-note': ["if (!(await noterEnvoi(uid, id, 'brouillon'))) { await intacte('envoi-pas-note'); return fin({", "if (false) { await intacte('envoi-pas-note'); return fin({"],
  'c6-reprise-intacte': ["if (!draftId && vb.envoi === 'brouillon') {", 'if (false) {'],
  'c6-suppression-pas-notee': ["if (!(await noterEnvoi(uid, id, 'suppression'))) {\n      await majVersBrouillon(uid, id, { etat: 'a-publier', draftId, supprime: false, cause: 'envoi-pas-note', envoi: null });", "if (false) {\n      await majVersBrouillon(uid, id, { etat: 'a-publier', draftId, supprime: false, cause: 'envoi-pas-note', envoi: null });"],
  'c7-toujours-formulaire': ["if (vb.methode === 'requetes' || (await cheminRepub()) === 'requetes') {\n      const photosQ", "if (false) {\n      const photosQ"],
  'c7-supprime-quand-meme': ['  if (!sansSupp) {', '  if (!dupliquer) {'],
  'c5-refus-continue': ["a.etat = 'arretee'; a.finLe = t; a.arret = { id, code, raison: a.paires[id].raison };", ''],
};
const argMut = (() => { const a = process.argv.find((x) => x.startsWith('--mutation=')); return a ? a.slice(11) : ''; })();
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: { ...process.env } });
    const rouge = r.status === 1 && /❌ C\d/.test(r.stdout || '');
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`);
    if (!rouge) rate++;
  }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[0])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-repub-auto-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[0]).join(M[1])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 600) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];
const modeleDe = (id, prix, titre) => ({ item: { id: Number(id), title: titre || 'Nike Air Max 1', description: 'nickel', price: String(prix), currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } });

// o.annonces : { id: { coffre: prix, enLigne: prix, titreCoffre, titreEnLigne } } ; o.vinted : surcharge (e) => réponse | undefined.
function monter(o = {}) {
  const annonces = o.annonces || { 9101: { coffre: 60, enLigne: 60 } };
  const lignes = o.lignes || { main: { capturedAt: nowISO(), vinted_annonce_numeros: {} }, vinted_item_details: {}, vrm_vinted_modele: {} };
  if (!o.lignes) for (const [id, a] of Object.entries(annonces)) {
    lignes[`coffre_111_${id}`] = { id, title: a.titreCoffre || 'Nike Air Max 1', price: a.coffre, desc: 'Nickel, boîte d’origine', photos: PHOTOS };
    lignes.vrm_vinted_modele[id] = { corps: JSON.stringify(modeleDe(id, a.coffre, a.titreCoffre)), at: nowISO(), uid: '111' };
  }
  let n = 500, nb = 88000;
  const store = o.store || (o.chemin ? { vrmRepubChemin: o.chemin } : { __repubRequetes: true });
  const f = faireFond({ src: BG, lignes, store, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      if (o.vinted) { const r = o.vinted(e); if (r !== undefined) return r; }
      let m;
      if (e.methode === 'GET' && (m = /\/item_upload\/items\/(\d+)$/.exec(e.chemin)) && annonces[m[1]]) { const a = annonces[m[1]]; return { status: 200, body: modeleDe(m[1], a.enLigne, a.titreEnLigne || a.titreCoffre) }; }
      if (e.methode === 'GET' && /\/item_upload\/items\/\d+$/.test(e.chemin)) return { status: 200, body: { item: { id: 88001, is_draft: true } } };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { n++; return { status: 200, body: { id: n, orientation: 0, ai_detected: false, c2pa_read_error: 'other', digital_source_type: [] } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin)) { nb++; return { status: 200, body: { draft: { id: nb } } }; }
      if (e.methode === 'POST' && (m = /\/item_upload\/drafts\/(\d+)\/completion$/.exec(e.chemin))) return { status: 200, body: { item: { id: Number(m[1]) } } };
      if (e.methode === 'POST' && /\/items\/\d+\/delete$/.test(e.chemin)) return { status: 200, body: {} };
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) { const ids = []; for (let k = 88001; k <= nb; k++) ids.push({ id: k, is_draft: false }); return { status: 200, body: { items: ids } }; }
      return { status: 404, body: {} };
    } });
  f.ctx.__vrmPausesVues = [];
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  return f;
}
const corpsDe = (f, re) => { const v = f.j.vinted.filter((x) => x.methode === 'POST' && re.test(x.chemin)).pop(); try { return JSON.parse(v.corps); } catch (_) { return null; } };
async function republier(f, extra = {}) {
  try { return await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', confirme: true, ...extra }); } catch (e) { return { erreur: String(e && e.message || e) }; }
}
const prixBrouillon = (f) => { const c = corpsDe(f, /item_upload\/drafts$/); return c && c.draft ? String(c.draft.price) : null; };

process.on('unhandledRejection', (e) => { dit(false, 'C0 exception', e && e.stack); });
(async () => { try {
  console.log('C1 · le plancher ne remonte jamais un prix qu’il n’a pas touché');
  { const f = monter({ annonces: { 9101: { coffre: 50, enLigne: 50 } } }); const r = await republier(f, { plancher: 55 });
    dit(prixBrouillon(f) === '50', 'C1 annonce à 50 €, plancher 55 €, sans « Modifier le prix » ⇒ le brouillon part à 50 €', `${prixBrouillon(f)} ${JSON.stringify(r).slice(0, 200)}`); }
  { const f = monter({ annonces: { 9101: { coffre: 50, enLigne: 50 } } }); const r = await republier(f, { plancher: 45, prixOp: { pct: -20 } });
    dit(prixBrouillon(f) === '45', 'C1 −20 % sur 50 € avec un plancher à 45 € ⇒ 45 € (la baisse s’arrête au plancher)', `${prixBrouillon(f)} ${JSON.stringify(r).slice(0, 200)}`); }
  { const f = monter({ annonces: { 9101: { coffre: 50, enLigne: 50 } } }); const r = await republier(f, { plancher: 55, prixOp: { pct: -10 } });
    dit(prixBrouillon(f) === '50', 'C1 −10 % sur 50 € avec un plancher à 55 € ⇒ 50 € (jamais au-dessus du prix de départ)', `${prixBrouillon(f)} ${JSON.stringify(r).slice(0, 200)}`); }
  { const f = monter({ annonces: { 9101: { coffre: 50, enLigne: 50 } } }); await republier(f, { plancher: 45, prixOp: { pct: -10 } });
    dit(prixBrouillon(f) === '45', 'C1 −10 % sur 50 € au-dessus du plancher ⇒ 45 €', prixBrouillon(f)); }
  { const f = monter({ annonces: { 9101: { coffre: 50, enLigne: 50 } } }); await republier(f, { prix: 40, plancher: 45 });
    dit(prixBrouillon(f) === '45', 'C1 un prix donné garde son plancher, comme avant (40 € demandé, plancher 45 € ⇒ 45 €)', prixBrouillon(f)); }

  console.log('C9 · « −10 % » de l’atelier sur CHACUN des 5 articles de la série (pas seulement le premier)');
  { const ids = ['9201', '9202', '9203', '9204', '9205'], P = { 9201: 60, 9202: 80, 9203: 45, 9204: 100, 9205: 72 };
    const an = {}; for (const id of ids) an[id] = { coffre: P[id], enLigne: P[id] };
    const f = monter({ annonces: an });
    const prep = { ids, espacement: { mode: 'fixe', min: 1, max: 1 }, photo: null, options: { prix: { pct: -10 }, publier: false }, reponses: {} };
    let r0 = null; try { r0 = await f.ctx.atelierDemarrer('111', f.ctx.optionsAtelier ? Object.assign({}, prep, { options: f.ctx.optionsAtelier(prep.options) }) : prep); } catch (e) { r0 = { erreur: String(e && e.message || e) }; }
    const tours = [];
    for (let k = 0; k < 200; k++) { await new Promise((r) => setTimeout(r, 30)); let a = null; try { a = (await f.ctx.chrome.storage.local.get('vrmAtelierRepub')).vrmAtelierRepub; } catch (_) {} if (!a || a.etat !== 'cours') break; a.prochain = 0; await f.ctx.chrome.storage.local.set({ vrmAtelierRepub: a }); let t = null; try { t = await f.ctx.atelierRepubTick(Date.now()); } catch (e) { t = { erreur: String(e && e.message || e) }; } if (t && t.etat !== 'en-vol') tours.push(t.etat); }
    const prixB = f.j.vinted.filter((x) => x.methode === 'POST' && /item_upload\/drafts$/.test(x.chemin)).map((x) => { try { return String(JSON.parse(x.corps).draft.price); } catch (_) { return null; } });
    const attendu = ids.map((id) => String(Math.round(P[id] * 0.9 * 100) / 100));
    dit(prixB.length === 5 && attendu.every((p, i) => prixB[i] === p), 'C9 5 articles, −10 % : 5 brouillons, chacun à son prix × 0,9 (54 · 72 · 40,5 · 90 · 64,8)', JSON.stringify({ r0, tours, prixB, attendu })); }

  console.log('C2 · la base est l’annonce EN LIGNE, pas un coffre plus ancien');
  { const f = monter({ annonces: { 9101: { coffre: 80, enLigne: 72 } } }); const r = await republier(f);
    dit(prixBrouillon(f) === '72', 'C2 coffre à 80 €, en ligne à 72 € (baisse récente), sans option ⇒ le brouillon part à 72 €', `${prixBrouillon(f)} ${JSON.stringify(r).slice(0, 200)}`);
    const cf = f.lignes.coffre_111_9101 || {};
    dit(Number(cf.price) === 72, 'C2 le coffre réécrit avant les gestes porte le prix EN LIGNE (72 €), pas l’ancien', JSON.stringify({ price: cf.price })); }
  { const f = monter({ annonces: { 9101: { coffre: 80, enLigne: 72 } } }); await republier(f, { prixOp: { pct: -10 }, plancher: 50 });
    dit(prixBrouillon(f) === '64.8', 'C2 « −10 % » s’applique au prix EN LIGNE (72 € ⇒ 64,80 €)', prixBrouillon(f)); }
  { const f = monter({ annonces: { 9101: { coffre: 60, enLigne: 60, titreCoffre: 'Nike Air Max 1 ancienne', titreEnLigne: 'Nike Air Max 1 corrigée' } } }); await republier(f);
    const c = corpsDe(f, /item_upload\/drafts$/);
    dit(c && c.draft && c.draft.title === 'Nike Air Max 1 corrigée', 'C2 le titre de base est celui de l’annonce en ligne', c && c.draft && c.draft.title); }
  { const f = monter({ annonces: { 9101: { coffre: 80, enLigne: 72 } }, vinted: (e) => (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin) ? { status: 200, body: { item: { id: 9101, weird: 1 } } } : undefined) });
    await republier(f);
    dit(f.j.diags.some((d) => /repub_prix_du_coffre/.test(String(d))) || !f.j.vinted.some((v) => /drafts$/.test(v.chemin)), 'C2 lecture sans recette ⇒ le coffre sert de base et c’est noté (ou rien ne part)', JSON.stringify(f.j.diags.slice(-8))); }
  { // La baisse relue réécrit le prix du coffre (chemin par défaut : les requêtes de la page).
    const ID = '91010001', CH = `/api/v2/item_upload/items/${ID}`;
    const et = { price: '60.0' };
    const g = faireFond({ src: BG, connecte: '111', comptes: [{ vinted_user_id: '111', domain: 'www.vinted.fr', access_token: 'jeton' }],
      lignes: { [`coffre_111_${ID}`]: { id: ID, title: 'Nike', price: 60, photos: ['a', 'b'] } }, store: { __modifRequetes: true },
      vinted: (e) => {
        if (e.methode === 'GET' && e.chemin === CH) return { status: 200, body: { item: { id: Number(ID), title: 'Nike Air Max 1 blanche', description: 'Très bon état, boîte d’origine.', price: { amount: et.price, currency_code: 'EUR' }, currency: 'EUR', brand: 'Nike', brand_id: 53, catalog_id: 1242, color_ids: [1], item_attributes: [{ code: 'size', ids: [206] }, { code: 'status', ids: [2] }], package_size_id: 3, shipment_prices: { domestic: null, international: null }, ai_photo: false, temp_uuid: 'tu-1', photos: [{ id: 501, orientation: 0, url: 'https://images1.vinted.net/x.jpg' }] } } };
        if (e.methode === 'POST' && e.chemin === '/api/v2/item_upload/attributes') return { status: 200, body: { attributes: [{ code: 'size', configuration: { options: [{ id: 206, title: '42' }] } }, { code: 'status', configuration: { options: [{ id: 2, title: 'Très bon état' }] } }] } };
        if (e.methode === 'PUT' && e.chemin === CH) { try { et.price = JSON.parse(e.corps).item.price; } catch (_) {} return { status: 200, body: { item: { id: Number(ID) } } }; }
        return { status: 404, body: {} };
      } });
    g.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
    let r = null; try { r = await g.ctx.baisserPrixVinted({ cmd: 'baisserPrixVinted', uid: '111', id: ID, prix: 54, prixAvant: 60, confirme: true }); } catch (e) { r = { erreur: String(e) }; }
    const cf = g.lignes[`coffre_111_${ID}`] || {};
    dit(r && r.etape === 'fait' && Number(cf.price) === 54 && Array.isArray(cf.photos) && cf.photos.length === 2, 'C2 baisse relue (60 € ⇒ 54 €) ⇒ le prix du coffre devient 54 €, le reste du coffre gardé', JSON.stringify({ r: r && r.etape, price: cf.price, photos: cf.photos })); }

  // Une republication planifiée (requêtes), puis des copies de son job pour d'autres annonces du même compte.
  async function jobsDus(f, ids, extra = {}) {
    await republier(f);
    const att = f.store.vrmRepubAttente || {}; const j0 = att['9101'];
    if (!j0) return false;
    for (const id of ids) { att[id] = { ...j0, id, draftId: String(88100 + Number(id) % 100), du: Date.now() - 1000, ...extra }; lignesCoffre(f, id); }
    att['9101'] = { ...j0, du: Date.now() - 2000, ...extra };
    return true;
  }
  function lignesCoffre(f, id) { if (!f.lignes[`coffre_111_${id}`]) f.lignes[`coffre_111_${id}`] = { ...f.lignes.coffre_111_9101, id }; }
  const completions = (f) => f.j.vinted.filter((v) => v.methode === 'POST' && /completion$/.test(v.chemin));

  console.log('C3 · pas de rafale après une veille');
  { const f = monter(); const okJ = await jobsDus(f, ['9102', '9103', '9104', '9105']);
    f.j.vinted.length = 0;
    await f.ctx.miseEnLigneTick();
    const att = f.store.vrmRepubAttente || {}; const dern = Number(((f.store.vrmRepubDernierEnLigne || {})['111']) || 0);
    const restes = Object.values(att).map((j) => Number(j.du)).sort((a, b) => a - b);
    dit(okJ && completions(f).length === 1, 'C3 5 mises en ligne dues pour le même compte ⇒ UNE seule part sur cette passe', `${completions(f).length} completion(s)`);
    dit(restes.length === 4 && dern > 0 && restes.every((d) => d - dern >= 60000 && d - dern <= 180000 + 1000), 'C3 les 4 autres reportées entre 60 et 180 s après la dernière (au hasard)', JSON.stringify(restes.map((d) => Math.round((d - dern) / 1000))));
    // Le report échu : la suivante part, une seule, et la suivante encore est espacée de la nouvelle dernière.
    for (const j of Object.values(att)) j.du = Math.min(j.du, Date.now() - 1);
    f.store.vrmRepubDernierEnLigne = { 111: Date.now() - 200000 };
    f.j.vinted.length = 0; await f.ctx.miseEnLigneTick();
    dit(completions(f).length === 1 && Object.keys(f.store.vrmRepubAttente || {}).length === 3, 'C3 passe suivante (écart passé) ⇒ une de plus, pas toutes', `${completions(f).length} ; reste ${Object.keys(f.store.vrmRepubAttente || {}).length}`); }
  { const f = monter({ annonces: { 9101: { coffre: 60, enLigne: 60 }, 9201: { coffre: 60, enLigne: 60 } } }); await republier(f);
    const att = f.store.vrmRepubAttente || {}; const j0 = att['9101'];
    att['9201'] = { ...j0, id: '9201', uid: '222', draftId: '88201', du: Date.now() - 1000 }; j0.du = Date.now() - 2000;
    f.store.vrmRepubDernierEnLigne = { 111: Date.now() - 10000 };
    f.j.vinted.length = 0; const vus = [];
    const gs = f.ctx.finRepubBrouillon; f.ctx.finRepubBrouillon = async (acc, job) => { vus.push(job.uid); return { accepte: true, etape: 'fait', nouvelId: '1' }; };
    await f.ctx.miseEnLigneTick(); f.ctx.finRepubBrouillon = gs;
    dit(!vus.includes('111') && Number((f.store.vrmRepubAttente['9101'] || {}).du) > Date.now() + 30000, 'C3 la mise en ligne du compte qui vient de publier est reportée (les autres comptes ne la débloquent pas)', JSON.stringify({ vus, du: (f.store.vrmRepubAttente['9101'] || {}).du })); }
  { const f = monter(); await republier(f);
    const att = f.store.vrmRepubAttente; const j0 = att['9101']; const vieux = Date.now() - 40 * 60000;
    f.store.vrmActions = { 111: [vieux, vieux, vieux] }; j0.tRes = vieux; j0.du = Date.now() - 1;
    await f.ctx.miseEnLigneTick();
    const l = (f.store.vrmActions || {})['111'] || [];
    dit(completions(f).length === 1 && l.filter((x) => x === vieux).length === 2 && l.some((x) => Date.now() - x < 60000), 'C3 place réservée il y a 40 min ⇒ redatée au moment de la mise en ligne (l’heure glissante dit le geste réel)', JSON.stringify(l.map((x) => Math.round((Date.now() - x) / 60000)))); }
  { const f = monter(); await republier(f);
    const att = f.store.vrmRepubAttente; const j0 = att['9101']; const vieux = Date.now() - 40 * 60000;
    const pleins = Array.from({ length: 50 }, (_, k) => Date.now() - (k + 1) * 30000);
    f.store.vrmActions = { 111: [vieux, ...pleins] }; j0.tRes = vieux; j0.du = Date.now() - 1;
    f.j.vinted.length = 0; await f.ctx.miseEnLigneTick();
    const j1 = (f.store.vrmRepubAttente || {})['9101'];
    dit(completions(f).length === 0 && j1 && Number(j1.du) > Date.now() && j1.placeRendue === true, 'C3 heure pleine au moment de la mise en ligne ⇒ elle attend sa place (gardée, jamais abandonnée)', JSON.stringify({ n: completions(f).length, j1: j1 && { du: j1.du - Date.now(), pr: j1.placeRendue } })); }

  console.log('C4 · un empêchement passager garde la mise en ligne');
  { const f = monter(); await republier(f);
    const att = f.store.vrmRepubAttente; att['9101'].du = Date.now() - 1;
    const cc = f.ctx.compteConnecte; f.ctx.compteConnecte = async () => '222';
    f.j.vinted.length = 0; await f.ctx.miseEnLigneTick();
    const j1 = (f.store.vrmRepubAttente || {})['9101'];
    dit(completions(f).length === 0 && j1 && !j1.enCoursLe && Number(j1.du) > Date.now() + 60000 && j1.essais === 1, 'C4 onglet sur un autre compte à l’heure dite ⇒ le job reste, reporté (2 à 5 min)', JSON.stringify(j1 && { du: Math.round((j1.du - Date.now()) / 1000), essais: j1.essais }));
    const fin0 = (f.store.vrmRepubFins || {})['9101'];
    dit(!fin0, 'C4 aucune « fin » publiée pendant le report', JSON.stringify(fin0));
    f.ctx.compteConnecte = cc; if (j1) j1.du = Date.now() - 1; f.store.vrmRepubDernierEnLigne = {};
    await f.ctx.miseEnLigneTick(); await f.ctx.miseEnLigneTick();
    const fin = (f.store.vrmRepubFins || {})['9101'];
    dit(completions(f).length === 1 && fin && fin.etape === 'fait' && !(f.store.vrmRepubAttente || {})['9101'], 'C4 revenu sur le bon compte ⇒ la mise en ligne part UNE fois, « fait »', JSON.stringify({ n: completions(f).length, fin: fin && fin.etape })); }
  { const f = monter(); await republier(f);
    const att = f.store.vrmRepubAttente; att['9101'] = { ...att['9101'], du: Date.now() - 1, essais: 700, premierEmpeche: Date.now() - 3600000 };
    const cc = f.ctx.compteConnecte; f.ctx.compteConnecte = async () => '222';
    await f.ctx.miseEnLigneTick(); f.ctx.compteConnecte = cc;
    const fin = (f.store.vrmRepubFins || {})['9101'];
    dit(!(f.store.vrmRepubAttente || {})['9101'] && fin && fin.refaire === true, 'C4 au-delà de 700 essais (48 avant le 2 janv. 2027 : une coupure d’un jour laissait l’article hors ligne) ⇒ le job s’arrête et c’est dit (« à reprendre »)', JSON.stringify(fin).slice(0, 200)); }
  { const f = monter(); await republier(f);
    const att = f.store.vrmRepubAttente; att['9101'].du = Date.now() - 1;
    f.store.vrmPauseVinted = undefined;
    f.ctx.lireFreinRepub = async () => ({ jusqua: Date.now() + 3600000, code: 422 });
    const nAvant = f.j.vinted.length, finF = Date.now() + 3600000;
    await f.ctx.miseEnLigneTick(); await f.ctx.miseEnLigneTick();
    // (27 déc., audit v18) Le frein (posé par le refus d'un AUTRE article) arrête tout envoi jusqu'à sa fin, mais n'abandonne plus les
    //    annonces déjà supprimées : elles gardent leur place et repartent seules APRÈS lui.
    const j = (f.store.vrmRepubAttente || {})['9101'];
    dit(f.j.vinted.length === nAvant && j && j.du >= finF - 5000 && !j.enCoursLe, 'C4 le frein de refus : RIEN ne part avant sa fin, et la mise en ligne n’est pas abandonnée', JSON.stringify({ envois: f.j.vinted.length - nAvant, du: j && j.du - finF })); }

  console.log('C5 · l’atelier suit la mise en ligne planifiée');
  async function atelierDeux(o = {}) {
    const f = monter({ annonces: { 9101: { coffre: 60, enLigne: 60 }, 9102: { coffre: 61, enLigne: 61 } }, vinted: o.vinted });
    const C = f.ctx; const lancees = [];
    f.store.vrmAtelierRepub = { v: 1, etat: 'cours', uid: '111', ids: ['9101', '9102'], i: 0, paires: {}, espacement: { mode: 'fixe', min: 2, max: 2 }, prochain: 0, lanceLe: Date.now(), photo: {}, options: {} };
    C.executerCommande = async (m) => { lancees.push(m.id); return C.recreerVinted(m); };
    C.filePausee = async () => false; C.preuvesDuBilan = async () => ({});
    let etatLu = 'masquee'; C.lireVerifAnnonce = async () => etatLu;
    await C.atelierRepubTick(Date.now());
    const att = f.store.vrmRepubAttente || {}; for (const j of Object.values(att)) j.du = Date.now() - 1;
    await C.miseEnLigneTick();
    const a = f.store.vrmAtelierRepub; a.prochain = 0;
    const r2 = await C.atelierRepubTick(Date.now() + 3 * 60000);
    return { f, a: f.store.vrmAtelierRepub, r2, lancees, setLu: (v) => { etatLu = v; } };
  }
  { const { a, r2, lancees } = await atelierDeux();
    const p1 = (a.paires || {})['9101'] || {};
    dit(p1.etape === 'fait' && /^\d+$/.test(String(p1.nouvelId || '')), 'C5 mise en ligne « fait » ⇒ la paire passe de « Mise en ligne prévue » à « faite » (avec la nouvelle annonce)', JSON.stringify(p1));
    dit(r2 && r2.etat === 'pause-verif' && lancees.join() === '9101', 'C5 la nouvelle annonce relue « en vérification » ⇒ la paire suivante ne part pas (pause 5.437)', JSON.stringify({ r2: r2 && r2.etat, lancees })); }
  { const { f, a, r2, lancees } = await atelierDeux({ vinted: (e) => (e.methode === 'POST' && /completion$/.test(e.chemin) ? { status: 422, body: { code: 99, message: 'refus' } } : undefined) });
    const p1 = (a.paires || {})['9101'] || {};
    // 31 déc. (<serie-tient-regle>) : CET article attend SON geste ; le suivant attend la fin du frein (30 min), aucun brouillon ne part. La 2ᵉ mise en ligne refusée arrête la série (audit-serie-tient P3).
    const drafts = f.j.vinted.filter((e) => e.methode === 'POST' && /\/drafts$/.test(e.chemin)).length;
    dit(p1.etape === 'arret' && p1.deCote === true && p1.cachee === true && a.etat === 'cours' && drafts === 1 && (!a.paires['9102'] || a.paires['9102'].etape !== 'fait') && a.prochain > Date.now() + 10 * 60000, 'C5 mise en ligne refusée ⇒ la paire est mise de côté (dite), la suivante attend la fin du frein, aucun autre brouillon', JSON.stringify({ p1, etat: a.etat, lancees, r2 })); }

  console.log('C6 · « parti » noté avant le brouillon (chemin par défaut)');
  { let pendre = true;
    const f = monter({ vinted: (e) => (pendre && e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin) ? new Promise(() => {}) : undefined) });
    republier(f);   // jamais résolue : le service worker « meurt » pendant le POST du brouillon
    for (let k = 0; k < 400 && !f.j.vinted.some((v) => /drafts$/.test(v.chemin)); k++) await new Promise((r) => setTimeout(r, 25));
    await new Promise((r) => setTimeout(r, 50));
    const vb = (f.lignes.coffre_111_9101 || {}).versBrouillon || {};
    dit(f.j.vinted.some((v) => /drafts$/.test(v.chemin)) && vb.envoi === 'brouillon', 'C6 pendant le POST du brouillon, le coffre dit « brouillon parti » (envoi noté AVANT)', JSON.stringify({ etat: vb.etat, envoi: vb.envoi }));
    // 40 min plus tard, un fond neuf (mêmes base et stockage ; les verrous de 30 min sont passés).
    pendre = false;
    const vieux = new Date(Date.now() - 40 * 60000).toISOString();
    const lig = f.lignes; if (lig.coffre_111_9101 && lig.coffre_111_9101.versBrouillon) { lig.coffre_111_9101.versBrouillon.majAt = vieux; lig.coffre_111_9101.versBrouillon.at = vieux; }
    const st = JSON.parse(JSON.stringify(f.store)); delete st.vrmRecreerEnCours;
    const g = monter({ lignes: lig, store: st });
    let rp = null; try { rp = await g.ctx.reprendreRepub({ uid: '111', id: '9101', confirme: true }); } catch (e) { rp = { erreur: String(e) }; }
    dit(rp && rp.etape !== 'intacte' && !/rien n'a été supprimé : relance/.test(String(rp.raison || '')), 'C6 « Reprendre » après la coupure ne dit PAS « intacte » (le brouillon est peut-être chez Vinted)', JSON.stringify(rp).slice(0, 240));
    const st2 = JSON.parse(JSON.stringify(f.store)); delete st2.vrmRecreerEnCours;
    // La relance juge l'état laissé par la coupure (pas celui qu'un « Reprendre » vient d'écrire).
    const lig3 = JSON.parse(JSON.stringify(lig)); lig3.coffre_111_9101.versBrouillon = { ...vb, majAt: vieux, at: vieux };
    const h = monter({ lignes: lig3, store: st2 });
    const rr = await republier(h);
    dit(!h.j.vinted.some((v) => /drafts$/.test(v.chemin)) && rr && rr.accepte === false, 'C6 une relance après la coupure ne refait PAS de brouillon (0 POST)', `${h.j.vinted.filter((v) => /drafts$/.test(v.chemin)).length} POST ; ${JSON.stringify(rr).slice(0, 200)}`); }
  { const f = monter({ vinted: (e) => (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin) ? new Promise(() => {}) : undefined) });
    republier(f);
    for (let k = 0; k < 400 && !f.j.vinted.some((v) => /delete$/.test(v.chemin)); k++) await new Promise((r) => setTimeout(r, 25));
    await new Promise((r) => setTimeout(r, 50));
    const vb = (f.lignes.coffre_111_9101 || {}).versBrouillon || {};
    const ev = f.ctx.etatRepub(vb);
    dit(vb.envoi === 'suppression' && ev.enVol === 'suppression' && ev.bloque === true, 'C6 pendant la suppression, le coffre dit « suppression partie » (en vol, rien ne repart)', JSON.stringify({ envoi: vb.envoi, ev })); }
  { const f = monter(); f.lignes.coffre_111_9101.versBrouillon = undefined;
    const st = f.store; st.vrmRecreerEnCours = { r9101: Date.now() - 60000 };
    const rr = await republier(f);
    dit(!f.j.vinted.some((v) => /drafts$/.test(v.chemin)) && rr && rr.accepte === false && rr.code === 'recreer-incertaine', 'C6 le verrou du brouillon (« r » + id, posé il y a 1 min) bloque aussi une relance', JSON.stringify(rr).slice(0, 200)); }
  { const f = monter({ vinted: (e) => (e.methode === 'POST' && /\/item_upload\/drafts$/.test(e.chemin) ? { status: 422, body: { code: 99, message: 'refus' } } : undefined) });
    await republier(f);
    const vb = (f.lignes.coffre_111_9101 || {}).versBrouillon || {};
    const ev = f.ctx.etatRepub(vb);
    dit(!vb.envoi && ev.bloque === false, 'C6 brouillon REFUSÉ (réponse lue) ⇒ plus « en vol », rien de bloqué', JSON.stringify({ envoi: vb.envoi, ev })); }

  console.log('C7 · « Reprendre » refait un brouillon perdu par le chemin choisi');
  async function refaire(o = {}) {
    const f = monter(o.chemin ? { chemin: o.chemin } : {});
    const vieux = new Date(Date.now() - 3 * 3600000).toISOString();
    const d = { ...modeleDe(9101, 60).item, id: null, assigned_photos: [{ id: 1, orientation: 0 }] };
    f.lignes.coffre_111_9101.versBrouillon = { corps: JSON.stringify({ draft: d, parcel: null }), at: vieux, majAt: vieux, titre: d.title, prix: 60, publier: true, etat: 'a-refaire', uid: '111', methode: o.methode || 'requetes', supprime: true, supprimeLe: vieux, etapes: { coffre: vieux, supprimee: vieux } };
    const onglets0 = (f.j.etapesPage || []).length;
    let r = null; try { r = await f.ctx.refaireBrouillon({ uid: '111', id: '9101', confirme: true }); } catch (e) { r = { erreur: String(e && e.stack || e) }; }
    return { f, r, onglets0 };
  }
  { const { f, r } = await refaire();
    const brou = f.j.vinted.filter((v) => v.methode === 'POST' && /item_upload\/drafts$/.test(v.chemin));
    const job = (f.store.vrmRepubAttente || {})['9101'];
    const vb = (f.lignes.coffre_111_9101 || {}).versBrouillon || {};
    dit(brou.length === 1 && brou.every((v) => v.origine === 'page') && !(f.j.etapesPage || []).length, 'C7 vb « requêtes », ancienne supprimée, brouillon perdu ⇒ « Reprendre » refait le brouillon par la requête de la page, aucun formulaire', `${brou.length} POST ; formulaire ${(f.j.etapesPage || []).length} ; ${JSON.stringify(r).slice(0, 200)}`);
    dit(!f.j.vinted.some((v) => /delete$/.test(v.chemin)), 'C7 aucune suppression (l’ancienne est déjà partie)', f.j.vinted.map((v) => v.chemin).join(' '));
    dit(job && job.chemin === 'requetes' && r && r.etape === 'attente', 'C7 la mise en ligne passe par le job planifié (chemin « requêtes »)', JSON.stringify(job && { chemin: job.chemin }));
    dit(vb.supprime === true && f.ctx.etatRepub(vb).cachee === true, 'C7 l’ancienne reste notée supprimée (la paire est toujours « à remettre en ligne »)', JSON.stringify({ supprime: vb.supprime, etat: vb.etat })); }
  { const { f } = await refaire({ chemin: 'formulaire', methode: 'formulaire' });
    dit(!f.j.vinted.some((v) => v.methode === 'POST' && /item_upload\/drafts$/.test(v.chemin) && v.origine === 'page' && !(f.j.etapesPage || []).length), 'C7 chemin « formulaire » choisi (et paire faite au formulaire) ⇒ le formulaire, comme avant', `${(f.j.etapesPage || []).length}`); }

  } catch (e) { dit(false, 'C0 exception (le banc rapporte)', e && e.stack); }
  console.log(ko ? `\n❌ automatismes de la republication : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ automatismes de la republication : ${ok} contrôles`);
  process.exit(ko ? 1 : 0);
})();
