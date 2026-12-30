#!/usr/bin/env node
// audit-lire-annonce.cjs — 28 déc. (ext. 5.818 `lireannonce`, <lire-annonce-regle>, <lu-tel-quel-regle>)
//
// Julien : « des erreurs comme ça, on ne peut pas en avoir d'autres » — VRM lui demandait d'OUVRIR une annonce sur Vinted (« enregistre
// une fois », « passe sur Vinted une fois ») alors que l'extension était connectée. La règle jugée ici, sur le VRAI background.js
// (scripts/_fond-vm.cjs) et les vrais modules de l'app :
//   L  la commande « lireAnnonce » : UNE lecture (GET item_upload/items/{id}) par la page, aucune écriture chez Vinted ; la
//      description, les photos (celles de L'ANNONCE seulement) et les codes rangés dans SA fiche (`vinted_item_details`) ; « fait »
//      seulement rangée ; une annonce hors du dressing lu de CE compte, ou un autre compte dans l'onglet : rien n'est lu ;
//      une lecture refusée dit SA raison.
//   I  une lecture « incomplète » (Vinted n'a pas un champ requis) GARDE ce que Vinted a rendu (description, photos, codes).
//   R  la republication : sans photo rangée, l'extension relit l'annonce et part avec SES photos ; un champ que Vinted lui-même n'a
//      pas ⇒ arrêt, « Modifier les articles » de VRM nommé, jamais « Sur Vinted → Modifier » / « enregistre une fois ».
//   C  la liste des couleurs pas lue : l'état réel, jamais « réessaie demain, ou ouvre Vendre ».
//   A  l'app : la voie (src/lireAnnonce.js), « À compléter pour eBay » qui lit les lignes sautées (`itemId`), les écrans qui
//      envoient la commande (Ebay, Automatismes eBay, Republier) et ne demandent plus d'ouvrir l'annonce sur Vinted.
//
//   node scripts/audit-lire-annonce.cjs              → le contrôle
//   node scripts/audit-lire-annonce.cjs --prouve     → sur le code d'avant (98cd6c75e0) : doit être ROUGE
//   node scripts/audit-lire-annonce.cjs --mutation   → chaque mutation de la règle doit rendre ROUGE
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const cp = require('child_process');
const RACINE = path.join(__dirname, '..');
const { faireFond } = require('./_fond-vm.cjs');

const AVANT = '98cd6c75e0';
const nowISO = () => new Date().toISOString();
const PH = ['https://images1.vinted.net/t/01_0121e_hsUzFGeDP3Vk/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_Ka3jojtDMin8/f800/2.jpeg'];
const ETRANGERE = 'https://images1.vinted.net/t/09_0999_autreVendeur/f800/9.jpeg';
const ITEM = (o = {}) => Object.assign({ id: 9101, user_id: 111, title: 'Nike Air Max 1', description: 'Nickel, boîte d’origine', price: { amount: '60.0', currency_code: 'EUR' },
  catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1,
  photos: PH.map((u, i) => ({ id: i + 1, full_size_url: u })), user: { photo: { full_size_url: ETRANGERE } } }, o);
const INTERDIT = /passe sur Vinted|enregistre une fois|Enregistrer une fois|ouvre-la sur Vinted|ouvre Vendre|réessaie demain/i;

function monter({ src, item = ITEM(), dressing = ['9101'], connecte = '111', fiche = null, coffre = false, lecture = null } = {}) {
  const lignes = { main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '41' } } }, vinted_item_details: {},
    harvest_111_listings: { capturedAt: nowISO(), payload: { items: dressing.map((x) => ({ id: Number(x) })) } } };
  if (fiche) lignes.vinted_item_details['9101'] = fiche;
  if (coffre) lignes.coffre_111_9101 = { id: '9101', title: 'Nike Air Max 1', price: 60, desc: 'Nickel, boîte d’origine', photos: PH };
  let n = 500;
  return faireFond({ src, lignes, connecte, cdn: () => ({ status: 200 }), vinted: (e) => {
    if (e.methode === 'GET' && /\/api\/v2\/item_upload\/items\/9101$/.test(e.chemin)) return lecture || (item === null ? { status: 503, body: {} } : { status: 200, body: { item } });
    if (e.methode === 'GET' && /\/api\/v2\/item_upload\/items\/\d+$/.test(e.chemin)) return { status: 200, body: { item: { id: Number(e.chemin.split('/').pop()) } } };
    if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) return { status: 200, body: { id: ++n } };
    if (e.methode === 'POST' && /\/item_upload\/drafts\/?$/.test(e.chemin)) return { status: 200, body: { draft: { id: 88001 } } };
    if (e.methode === 'POST' && /\/completion$/.test(e.chemin)) return { status: 200, body: { code: 0 } };
    if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) return { status: 200, body: {} };
    return { status: 404, body: {} };
  } });
}
const ecritures = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');
const lectures = (f) => f.j.vinted.filter((v) => v.methode === 'GET' && /\/item_upload\/items\/9101$/.test(v.chemin));
const lire = async (f, m = {}) => { try { return await f.ctx.executerCommande({ cmd: 'lireAnnonce', id: '9101', ...m }); } catch (e) { return { erreur: String(e.message) }; } };
const recreer = async (f) => { try { return await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', prix: 54, titre: 'Nike Air Max 1', confirme: true }); } catch (e) { return { erreur: String(e.message) }; } };
const ficheDe = (f) => (f.lignes.vinted_item_details && f.lignes.vinted_item_details['9101']) || {};

async function controles(src, dit) {
  // ── L : la commande « lireAnnonce »
  { const f = monter({ src }); const r = await lire(f); const fi = ficheDe(f);
    dit(r && r.accepte === true && r.etape === 'fait' && r.photos === 2 && r.description === true, 'L1 lireAnnonce : « fait », 2 photos, description lue', JSON.stringify(r));
    dit(lectures(f).length === 1 && ecritures(f).length === 0, 'L1 UNE lecture chez Vinted, aucune écriture', f.j.vinted.map((v) => v.methode + ' ' + v.chemin).join(' | '));
    dit(String(fi.description || '') === 'Nickel, boîte d’origine' && Array.isArray(fi.photos) && fi.photos.length === 2 && fi.photos.every((u) => PH.includes(u)), 'L1 description et photos rangées dans SA fiche (vinted_item_details)', JSON.stringify(fi).slice(0, 200));
    dit(!(fi.photos || []).includes(ETRANGERE), "L1 seules les photos de L'ANNONCE (jamais la photo de profil ou une autre image de la réponse)", JSON.stringify(fi.photos));
    dit(fi.codes && fi.codes.catalog_id === 1234 && fi.codes.package_size_id === 1, 'L1 les codes lus rangés aussi', JSON.stringify(fi.codes || null)); }
  { const f = monter({ src, dressing: ['5555'] }); const r = await lire(f);
    dit(r && r.accepte === false && r.code === 'pas-a-soi' && f.j.vinted.length === 0, 'L2 annonce hors du dressing lu de CE compte : rien n’est lu (§5, par identité)', `${JSON.stringify(r)} n=${f.j.vinted.length}`); }
  { const f = monter({ src }); const r = await lire(f, { uid: '222' });
    dit(r && r.accepte === false && r.code === 'autre-compte' && f.j.vinted.length === 0, 'L3 un autre compte que celui de l’onglet : rien n’est lu', `${JSON.stringify(r)} n=${f.j.vinted.length}`); }
  { const f = monter({ src, item: null }); const r = await lire(f);
    dit(r && r.accepte === false && /503/.test(String(r.raison || '')) && !INTERDIT.test(String(r.raison || '')) && !Object.keys(ficheDe(f)).length, 'L4 lecture refusée par Vinted : SA raison (le statut), rien de rangé, jamais « ouvre-la »', JSON.stringify(r)); }
  { const f = monter({ src, lecture: { status: 404, body: {} } }); const r = await lire(f);
    dit(r && r.etape === 'absente' && ecritures(f).length === 0, 'L5 annonce supprimée chez Vinted : dit, rien d’écrit', JSON.stringify(r)); }

  // ── I : une lecture « incomplète » garde ce que Vinted a rendu
  { const f = monter({ src, item: ITEM({ package_size_id: null }) }); const r = await lire(f); const fi = ficheDe(f);
    dit(r && r.etape === 'fait' && r.incomplet === true, 'I1 lecture incomplète (taille du colis absente chez Vinted) : « fait », marquée incomplète', JSON.stringify(r));
    dit(String(fi.description || '').length > 5 && Array.isArray(fi.photos) && fi.photos.length === 2 && fi.codes && fi.codes.catalog_id === 1234 && Array.isArray(fi.codes.color_ids) && fi.codes.color_ids[0] === 1,
      'I1 description, photos, catégorie et couleur GARDÉES (jamais jetées parce qu’un autre champ manque)', JSON.stringify(fi).slice(0, 260)); }

  // ── R : la republication prend ce que la relecture a rendu
  { const f = monter({ src, coffre: false }); const r = await recreer(f);
    const brouillons = f.j.vinted.filter((v) => v.methode === 'POST' && /\/item_upload\/drafts\/?$/.test(v.chemin));
    const photos = f.j.vinted.filter((v) => v.methode === 'POST' && /\/api\/v2\/photos$/.test(v.chemin));
    dit(r && r.etape === 'fait' && photos.length === 2 && brouillons.length === 1, 'R1 aucune photo rangée : l’annonce relue, la republication part avec SES photos', `${JSON.stringify(r).slice(0, 220)} photos=${photos.length}`); }
  { const f = monter({ src, coffre: true, item: ITEM({ color_ids: [], photos: [] }) }); const r = await recreer(f);
    // 30 déc. (<copie-pure-regle>, Julien : « une BD… la question ne se pose pas sur la couleur ») : l'annonce part TELLE QUELLE, sans couleur.
    dit(r && r.accepte === true && r.code !== 'couleur-absente' && !/couleur/.test(String(r.raison || '')),
      'R2 Vinted n’a pas de couleur : l’annonce est republiée telle quelle (copie pure), jamais un arrêt « couleur » de VRM', JSON.stringify(r).slice(0, 300)); }
  { const f = monter({ src, coffre: true, item: ITEM({ package_size_id: null }) }); const r = await recreer(f);
    const tx = [String(r && r.raison || ''), String(r && r.question && r.question.geste || '')].join(' ');
    // 30 déc. (<copie-pure-regle>) : plus de liste de champs « requis » de VRM ; un arrêt (le formulaire de réserve ne sait pas remplir un
    //    champ absent) ne dit jamais « Vinted refuserait », ne touche à rien, et ne renvoie jamais sur Vinted.
    dit(r && !/Sur Vinted → « Modifier »/.test(tx) && !INTERDIT.test(tx) && !/Vinted refuserait/.test(tx) && (r.accepte === true || ecritures(f).length === 0),
      'R3 un champ que Vinted n’a pas : jamais « Vinted refuserait » de VRM, rien touché sans brouillon, jamais « Sur Vinted → Modifier »', tx.slice(0, 300)); }
  { const f = monter({ src, coffre: true, item: null }); const r = await recreer(f);
    dit(r && r.accepte === false && !INTERDIT.test(String(r.raison || '')) && ecritures(f).length === 0, 'R4 relecture refusée : SA raison, aucun geste', JSON.stringify(r).slice(0, 260)); }

  // ── C : la liste des couleurs
  { const f = monter({ src });
    const fn = f.ctx.raisonCouleursPasLues;
    const t = typeof fn === 'function' ? [fn({ quoi: 'recent', essaiAt: Date.now() - 3600e3 }), fn({ quoi: 'refus', status: 401 }), fn({ quoi: 'refus', status: 503 }), fn({ quoi: 'garde', raison: 'limite de lecture' }), fn({})] : [];
    dit(t.length === 5 && t.every((x) => typeof x === 'string' && x.length > 10 && !INTERDIT.test(x)) && /\d+ h \d\d/.test(t[0]) && /Session Vinted expirée/.test(t[1]) && /503/.test(t[2]) && /limite de lecture/.test(t[3]),
      'C1 couleurs pas lues : l’état réel (heure du dernier essai, session, statut, limite), jamais « réessaie demain, ou ouvre Vendre »', JSON.stringify(t).slice(0, 300)); }
  { const s = fs.readFileSync(src || path.join(RACINE, 'vinted-sync-extension/background.js'), 'utf8');
    dit(!/réessaie demain, ou ouvre Vendre/.test(s), 'C2 la phrase « réessaie demain, ou ouvre Vendre » n’existe plus dans l’extension'); }
}

async function controlesApp(dit, racine = RACINE) {
  const lit = (f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return ''; } };
  let L = null; try { L = await import(path.join(racine, 'src/lireAnnonce.js')); } catch (_) {}
  dit(!!L && L.CAP_LIRE_ANNONCE === 'lireannonce' && L.voieLireAnnonce({ sait: 'ok', connecte: true }).ok === true
    && L.voieLireAnnonce({ sait: 'ok', connecte: false }).raison === 'pasConnecte' && L.voieLireAnnonce({ sait: 'retard', connecte: true }).raison === 'retard'
    && L.voieLireAnnonce({ sait: 'absente', connecte: true }).raison === 'absente', 'A1 la voie : ok seulement extension à jour ET connectée ; sinon SA raison (absente · retard · pas connectée)');
  if (L) {
    const vus = []; const cmd = async (m) => { vus.push(m); return { accepte: true, etape: 'fait', photos: 3, description: true }; };
    const memo = new Map(); const [a, b] = await Promise.all([L.lireUneFois(memo, cmd, { uid: '111', id: '9101' }), L.lireUneFois(memo, cmd, { uid: '111', id: '9101' })]);
    dit(vus.length === 1 && vus[0].cmd === 'lireAnnonce' && vus[0].id === '9101' && a.ok && b.ok && a.photos === 3, 'A2 une lecture par annonce et par écran (deux demandes ⇒ UNE commande « lireAnnonce »)', JSON.stringify(vus));
    const ko = await L.lireAnnonceExt(async () => ({ accepte: false, code: 'pas-a-soi', raison: 'pas à toi' }), { id: '9101' });
    dit(!ko.ok && ko.raison === 'pas à toi' && ko.code === 'pas-a-soi', 'A2 un refus de l’extension rend SA raison', JSON.stringify(ko));
    const muette = await L.lireAnnonceExt(async () => null, { id: '9101' });
    dit(!muette.ok && muette.raison === null, 'A2 extension muette ⇒ « pas su » (null), jamais « fait »', JSON.stringify(muette));
  }
  let RP = null; try { RP = await import(path.join(racine, 'src/ebay/recapPublier.js')); } catch (_) {}
  const j = [{ at: nowISO(), moteur: 'vinted', itemId: '9101', num: '41', etat: 'saute', raison: 'photos-pas-lues' }];
  const ac = RP && typeof RP.aCompleterEbay === 'function' ? RP.aCompleterEbay(j) : [];
  dit(ac.length === 1 && ac[0].vinted === '9101' && ac[0].raison === 'photos-pas-lues', '« À compléter pour eBay » lit les lignes sautées du passage (`itemId`, la forme du serveur)', JSON.stringify(ac));
  const app = lit('src/App.jsx'), eb = lit('src/ecrans/Ebay.jsx'), ae = lit('src/ebay/AutomatismesEbay.jsx'), rp = lit('src/ecrans/Republier.jsx');
  dit(/lireannonce:\s*'5\.818\.0'/.test(app), 'A3 EXT_CAPACITES porte `lireannonce` (5.818.0)');
  dit(!/ebm\.photos\.ouvreVinted/.test(eb) && /lireAnnonceExt\(/.test(eb), 'A4 eBay (formulaire) : la commande « lireAnnonce », plus « ouvre-la sur Vinted »');
  dit(/useLectureVinted\(/.test(ae) && (app.match(/lectureVinted=\{LECTURE_VINTED_APP\}/g) || []).length === 2, 'A5 Automatismes eBay : les annonces qui attendent description/photos sont lues (les deux écrans de l’app passent la voie)');
  dit(/lireUneFois\(memoLecture\.current, vmrCmd/.test(rp) && /lectureVinted=\{lectureVinted\}/.test(rp), 'A6 Republier : photos ou description manquantes ⇒ lues par l’extension');
  let fr = null; try { fr = (await import(path.join(racine, 'src/i18n/langues/fr.js'))).default; } catch (_) {}
  const cles = ['ebx.photosRecupereesOuvreAnnonce', 'eauto.raison.description-pas-lue', 'eauto.raison.photos-pas-lues', 'rg.photos.aucune', 'rg.photos.rateGeste', 'rg.photos.seuleCouverture', 'rg.photos.manque', 'rg2.photos.pourquoi', 'rg2.photos.pourquoiNeutre', 'ebm.photos.relitExt', 'ebm.photos.rouvrirBrouillon', 'lireAnnonce.raison.pasConnecte'];
  const mauvais = fr ? cles.filter((k) => typeof fr[k] !== 'string' || /ouvre-la sur Vinted|passe sur Vinted|enregistre une fois|ouvre l[’']annonce sur Vinted/i.test(fr[k])) : cles;
  dit(!mauvais.length, 'A7 les textes (fr) ne demandent plus d’ouvrir l’annonce sur Vinted', mauvais.join(', '));
}

async function lancer(src, racine) {
  let ok = 0, ko = 0;
  const dit = (c, m, d) => { if (c) { ok++; if (!process.env.MUET) console.log('  ✅ ' + m); } else { ko++; if (!process.env.MUET) console.log('  ❌ ' + m + (d ? '  → ' + d : '')); } };
  await controles(src, dit);
  if (racine !== false) await controlesApp(dit, racine || RACINE);
  return { ok, ko };
}

(async () => {
  const arg = process.argv;
  if (arg.includes('--prouve')) {
    const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'lire-annonce-avant-'));
    cp.execSync(`git archive ${AVANT} | tar -x -C ${dossier}`, { cwd: RACINE, maxBuffer: 256 * 1024 * 1024 });
    process.env.MUET = '1';
    const r = await lancer(path.join(dossier, 'vinted-sync-extension/background.js'), dossier);
    fs.rmSync(dossier, { recursive: true, force: true });
    console.log(r.ko ? `✅ preuve : sur ${AVANT}, ${r.ko} contrôle(s) rouge(s) (${r.ok} verts)` : `❌ preuve : le code d'avant passe tout — le contrôle ne peut pas échouer`);
    process.exit(r.ko ? 0 : 1);
  }
  if (arg.includes('--mutation')) {
    const bg = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/background.js'), 'utf8');
    const M = [
      ['la commande n’est plus routée', "if (msg && msg.cmd === 'lireAnnonce') return await lireAnnonceVinted(msg);", ''],
      ['réponse incomplète jetée', "noterDiag('recette_incomplete_gardee'); await ranger(", "noterDiag('recette_incomplete_gardee'); void ("],
      ['plus de fiche rangée (complète)', '  await ranger(f);\n', '\n'],
      ['une image hors de l’annonce prise', ".filter(urlImageVinted))].slice(0, 20) : [];", `.filter(urlImageVinted)), "${ETRANGERE}"].slice(0, 20) : [];`],
      ['l’annonce d’un autre acceptée', "if (!d.parId[id] && !(f0 && String(f0.accountId || '') === uid)) return", "if (false) return"],
      ['geste de question remis à « Sur Vinted »', "...(rg.question.options ? {} : { geste: raisonVintedSansChamp(rg.manque) })", ''],
      ['photos du recréer plus relues', "appris = await apprendreRecetteVinted(acc, uid, id);\n    const phV", "appris = null;\n    const phV"],
    ];
    let rouges = 0;
    for (const [nom, de, vers] of M) {
      if (!bg.includes(de)) { console.log(`  ⚠️ mutation « ${nom} » : motif introuvable`); continue; }
      const mut = bg.replace(de, vers);
      const f = path.join(os.tmpdir(), `bg-mut-lire-${process.pid}.js`); fs.writeFileSync(f, mut);
      process.env.MUET = '1';
      let r; try { r = await lancer(f, false); } catch (e) { r = { ko: 1, ok: 0 }; }
      fs.rmSync(f, { force: true });
      console.log(r.ko ? `  ✅ mutation « ${nom} » ⇒ ${r.ko} rouge(s)` : `  ❌ mutation « ${nom} » : tout reste vert`); if (r.ko) rouges++;
    }
    process.exit(rouges === M.length ? 0 : 1);
  }
  const r = await lancer(process.env.BG_SRC || undefined);
  console.log(r.ko ? `\n❌ audit-lire-annonce : ${r.ko} rouge(s), ${r.ok} vert(s)` : `\n✅ audit-lire-annonce : ${r.ok} contrôles — l’extension lit l’annonce, jamais « ouvre-la sur Vinted »`);
  process.exit(r.ko ? 1 : 0);
})();
