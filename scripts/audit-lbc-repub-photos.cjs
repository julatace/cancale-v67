// ═══════════════════════════════════════════════════════════════════════════
// LEBONCOIN — SES PHOTOS RETOUCHÉES DANS VRM, À LA REPUBLICATION (21 déc., ext. `repubretoucheslbc`)
//   node scripts/audit-lbc-repub-photos.cjs [--src background.js] [--badge vrm-badge.js] [--ui vrm-ui.js]
//   node scripts/audit-lbc-repub-photos.cjs --prouve   (réaffaiblit chaque garde : chacune doit rougir)
// ═══════════════════════════════════════════════════════════════════════════
// Julien a validé que le plan des photos de « Republier » (tourner, recadrer, retirer, réordonner — choisi dans la feuille de
// l'app) vaut aussi quand il republie sur Leboncoin. L'app RANGE le plan (`vrm_repub_photos_lbc`, sous l'identifiant de
// l'annonce Leboncoin) ; le panneau lance (SA confirmation « sans retour ») ; le fond relit le plan AVANT toute suppression.
// On EXÉCUTE le VRAI background.js (scripts/_fond-vm.cjs) : `republierLbcLot` → `copieRepubLbc` → `planPhotosRepubLbc` →
// la suppression (témoin) → `remettreRepubLbc` (→ le VRAI `publierDepuisApp`, chemin Vinted) ou `deposerCopieLbc` (sans
// Vinted), puis le VRAI message `photoBytes` de lbc.js (`photosDepotLbc`). Remplacés : la file Vinted (`buildLbcData`), la
// lecture de la page Leboncoin (`lbcLecture`), `lireMain`, la suppression, le téléchargement des octets (`photosEnOctets`, jugé
// par audit-photos-*) et le rendu des pixels (`photoRetouchee`, la règle de l'app `rendreRetouche`, jugée par
// audit-republier-retouche) — des témoins qui NOTENT ce qu'ils reçoivent.
// Ce qui doit rester vrai :
//   P1  un plan : la remise part avec SES photos (SON ordre, les retirées absentes) et SES retouches, rendues au dépôt ;
//       la confirmation du panneau dit « photos retouchées dans VRM » ; le plan est retiré de la ligne une fois « fait » ;
//   P2  la liste relue diffère de celle qu'il a vue (une photo en plus, une photo gardée absente) ⇒ RIEN n'est supprimé,
//       aucune photo touchée, la raison est dite ;
//   P3  aucun plan ⇒ les photos de toujours, intactes (aucune retouche, aucune ligne de plus dans la confirmation) ;
//   P4  le chemin Vinted (fiche Vinted reprise) applique le plan de la même façon ;
//   P5  la ligne du plan pas relue ⇒ rien n'est supprimé (« pas su » ne vaut pas « pas de plan ») ;
//   P6  une suppression refusée GARDE le plan (rien n'est perdu) ;
//   P7  un plan de plus de 7 jours ne vaut plus ;
//   P8  au dépôt : une liste qui n'est pas celle de la fiche ⇒ rien retouché ; une retouche qui ne se rend pas ⇒ la photo ne
//       part pas (jamais l'originale à la place) ;
//   P9  le panneau : la ligne « Photos retouchées dans VRM » (5 langues), seulement quand le fond la donne ;
//   P10 un message ne porte jamais les photos d'une republication (argument interne seulement).
// Identifiants INVENTÉS (le dépôt est public).
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const EXT = path.join(RACINE, 'vinted-sync-extension');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : d; };
const F = {
  src: arg('--src', path.join(EXT, 'background.js')),
  badge: arg('--badge', path.join(EXT, 'vrm-badge.js')),
  ui: arg('--ui', path.join(EXT, 'vrm-ui.js')),
};

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['planPasLu', 'src', "  const pp = await planPhotosRepubLbc(id, copie);\n  if (!pp.ok) { await majRepubLbc(id, { etape: 'refuse', code: pp.code, raison: pp.raison }); return { id, etape: 'refuse', code: pp.code, raison: pp.raison }; }\n  if (pp.plan) copie.planVrm = pp.plan;\n", ''],
    ['pasStrict', 'src', "  const a = GARDES_APP.appliquerPlanPhotos(Array.isArray(copie && copie.photos) ? copie.photos : [], [], p);", "  const a = GARDES_APP.appliquerPlanPhotos(Array.isArray(copie && copie.photos) ? copie.photos : [], [], p, false);"],
    ['lectureRateeIgnoree', 'src', "  if (rows === null) return { ok: false, code: 'plan-lecture',", "  if (rows === null) return { ok: true, plan: null, code: 'plan-lecture',"],
    ['retouchePasRendue', 'src', "    if (!r || !ph[i] || !ph[i].b64) continue;", "    if (true) continue;"],
    ['echecEnvoieOriginale', 'src', "    } catch (_) { ph[i] = { url: ph[i].url, erreur: 'retouche impossible' }; }", "    } catch (_) {}"],
    ['listePasComparee', 'src', "  if (!l.length || l.some((u, i) => u !== String(ad.photos[i] || ''))) return ph;", "  if (!l.length) return ph;"],
    ['planOublieTropTot', 'src', "  return { ok: true, plan: { photos: a.urls.slice(0, 20), retouches: a.retouches.slice(0, 20) } };", "  await oublierPlanPhotosLbc(id);\n  return { ok: true, plan: { photos: a.urls.slice(0, 20), retouches: a.retouches.slice(0, 20) } };"],
    ['cheminVintedSansPlan', 'src', "copie.planVrm ? { photosRepub: copie.planVrm } : null); } catch (_) { p = null; }", "null); } catch (_) { p = null; }"],
    ['planDuMessage', 'src', "  if (lbc && interne && interne.photosRepub && Array.isArray(interne.photosRepub.photos)", "  if (lbc && (interne = interne || msg) && interne.photosRepub && Array.isArray(interne.photosRepub.photos)"],
    ['planSansAge', 'src', " || !(Date.now() - Number(e.at || 0) < LBC_PLAN_PHOTOS_MS)) return { ok: true, plan: null };", ") return { ok: true, plan: null };"],
    ['badgeSansLigne', 'badge', "${annConfirme.k === 'republier_lbc' && Number(cs.photosVrm) > 0 ? `<p class=\"note5\" data-lr-photos-vrm=\"${esc(String(Number(cs.photosVrm)))}\">${esc(TU('lr_photos_vrm'))}</p>` : ''}", ''],
    ['confirmationMuette', 'src', "avecPlan.length ? { photosVrm: avecPlan.length } : {}", "{}"],
  ];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lbc-repub-photos-prouve-'));
  let tous = true;
  for (const [nom, cle, avant, apres] of MUT) {
    let txt = fs.readFileSync(F[cle], 'utf8');
    if (!txt.includes(avant)) { console.log(`❌ mutation ${nom} : texte introuvable`); tous = false; continue; }
    txt = txt.replace(avant, apres);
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
const dit = (bon, nom, det) => { if (bon) ok++; else ko++; console.log(`${bon ? '✅' : '❌'} ${nom}${!bon && det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)).slice(0, 900) : ''}`); };
const essaie = async (nom, fn) => { try { return await fn(); } catch (e) { dit(false, nom, 'a levé : ' + (e && e.message)); return null; } };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const b64 = (s) => Buffer.from(s, 'binary').toString('base64');
const deb64 = (s) => Buffer.from(String(s || ''), 'base64').toString('binary');

const MON = '8442aaaa-0000-4000-8000-000000000001';
const SEUL = '2000000001', AVEC_V = '2000000003';
const CREEE = '2999999999';
const TEXTE = 'Baskets montantes portées trois fois, semelle intacte, lacets d’origine. Boîte d’origine.';
// Les photos de l'annonce Leboncoin (page relue) et leurs IDENTITÉS (l'adresse sans sa requête, src/republier/retouchePhoto.js).
const uL = (id, i) => `https://img.leboncoin.fr/api/v1/lbcpb1/images/${id}-${i}.jpg?rule=ad-large`;
const kL = (id, i) => `https://img.leboncoin.fr/api/v1/lbcpb1/images/${id}-${i}.jpg`;
// Les photos d'une fiche Vinted (identité : le dossier `01_abc12_…`).
const uV = (i) => `https://images1.vinted.net/t/0${i}_abc1${i}_AbCdEf${i}x/f800/170000000${i}.jpeg?s=x`;
const kV = (i) => `0${i}_abc1${i}_AbCdEf${i}x`;
const annonceBase = (id, extra = {}) => Object.assign({ id, status: 'active', subject: 'Baskets montantes T42', price: 80, body: TEXTE, images: [uL(id, 1)], account: 'lbc-account:' + MON, lbcUser: MON, url: 'https://www.leboncoin.fr/ad/chaussures/' + id }, extra);
const pageAnnonce = (id, n = 3, extra = {}) => Object.assign({
  list_id: Number(id), subject: 'Baskets montantes T42', body: TEXTE, price: [80], status: 'active', category_id: '53', category_name: 'Chaussures',
  images: { urls_large: Array.from({ length: n }, (_, i) => uL(id, i + 1)), urls: [] },
  attributes: [{ key: 'shoe_type', value: 'homme', value_label: 'Homme' }, { key: 'shoe_size', value: '42', value_label: '42' }],
  owner: { user_id: MON, type: 'private' }, location: { city: 'Vannes', zipcode: '56000' },
}, extra);
const GRILLE_53 = require('./_grille-lbc-fixture.cjs').configGrille([
  { cle: 'shoe_type', label: 'Univers', obligatoire: true, choix: [['femme', 'Femme'], ['homme', 'Homme']] },
  { cle: 'shoe_size', label: 'Pointure', obligatoire: true, choix: [['41', '41'], ['42', '42']] },
]);
const ficheVinted = { id: '5550001', numero: '12', ref: 'VRM-12', account: '111', title: 'Baskets T42', description: 'Fiche Vinted.', price: '80', category: 'Chaussures', photos: [uV(1), uV(2), uV(3)], aDescription: true };
const ONGLET_DEPOT = (tabId) => ({ tab: { id: tabId, url: 'https://www.leboncoin.fr/deposer-une-annonce/confirmation' }, frameId: 0, id: 'ext' });
const RET = { q: 1, rot: 2.5 };

function banc({ plans = null, page = (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce(id)) }), vinted = false, suppr = () => ({ accepte: true, etape: 'fait' }), lectureKO = () => false, retoucheKO = false } = {}) {
  const lignes = {
    lbc_listings: { items: { [SEUL]: annonceBase(SEUL), [AVEC_V]: annonceBase(AVEC_V, { ref: '12' }) } },
    lbc_ventes: { ventes: {} },
    vinted_lbc_posted: { ids: vinted ? ['5550001', '12'] : [] },
    lbc_publiees: { publiees: {} },
  };
  if (plans) lignes.vrm_repub_photos_lbc = { v: 1, plans, at: Date.now() };
  const b = faireFond({ src: F.src, lignes, store: {}, onglets: [], lectureKO });
  const { ctx, store } = b;
  const evts = [], rendus = [];
  const posted = new Set(vinted ? ['5550001', '12'] : []);
  ctx.chargerCataloguesPlateformes = async () => {};
  ctx.viderFiches = async () => {};
  ctx.compteConnecte = async () => null;
  ctx.secuRobotDit = async () => null;
  ctx.secuGeste = async () => null;
  ctx.lbcRepubPause = async () => { await attendre(2); };
  ctx.lbcRepubAttendre = async () => { await attendre(3); };
  ctx.lireMain = async () => ({ vinted_annonce_numeros: vinted ? { 5550001: { numero: '12' } } : {}, vinted_pairs_lost: {}, vrm_ville: '', vrm_lbc_liens: {}, vrm_numerotation: null });
  ctx.readPostedData = async () => ({ echec: false, ids: [...posted], limit: null, plan: null });
  ctx.unmarkLbcPosted = async (k) => { posted.delete(String(k)); return true; };
  ctx.buildLbcData = async (opts = {}) => {
    const rid = opts && opts.repubLbc ? String(opts.repubLbc) : '';
    const queue = vinted && (rid === AVEC_V || (!posted.has('5550001') && !posted.has('12'))) ? [JSON.parse(JSON.stringify(ficheVinted))] : [];
    const out = { queue, removals: [], unlinked: [], stats: {}, postedList: [...posted] };
    if (rid) { const ad = lignes.lbc_listings.items[rid]; out.repub = { id: rid, vue: true, cles: ad && ad.ref ? [String(ad.ref)] : [] }; }
    return out;
  };
  ctx.lbcLecture = async (compte, quoi, id) => { if (quoi === 'grille') return { ok: true, grille: JSON.stringify(GRILLE_53) }; evts.push({ quoi: 'lecture', id }); return page(id); };
  ctx.supprimeLbcDepuisApp = async (m) => { evts.push({ quoi: 'supprime', id: m.id }); return suppr(m); };
  // Les octets lus (témoin) et le rendu des pixels (témoin : la règle de l'app est jugée ailleurs).
  ctx.photosEnOctets = async (urls) => (urls || []).map((u) => ({ url: u, b64: b64('ORIG:' + u), type: 'image/jpeg', taille: 10 }));
  ctx.photoRetouchee = async (blob, r) => { const t = Buffer.from(await blob.arrayBuffer()).toString('binary'); rendus.push({ t, r }); if (retoucheKO) throw new Error('toile'); return new Blob(['RET:' + t]); };
  const vieDepot = setInterval(async () => {
    const p = store.vrmPendingAd;
    if (!p || !p.ad || p.__vu) return;
    p.__vu = true;
    const ad = JSON.parse(JSON.stringify(p.ad));
    evts.push({ quoi: 'depot', id: String(ad.id), ad });
    // lbc.js demande les octets de SES photos (le VRAI message) avant de publier.
    const rep = await b.envoyer({ from: 'cancale-lbc', action: 'photoBytes', urls: (ad.photos || []).slice(0, 15), max: 15 }, ONGLET_DEPOT(7));
    evts.push({ quoi: 'octets', rep });
    if (ad.source === 'lbc') {
      const job = (await ctx.lireCmds())['lbc:' + ad.id] || {};
      store.vrmLbcCreee = { adId: CREEE, at: Date.now(), tabId: job.tabId };
      await b.envoyer({ from: 'cancale-lbc', action: 'markPosted', id: ad.id, numero: ad.numero || '' }, ONGLET_DEPOT(job.tabId));
    } else await ctx.majCmd('lbc:' + String(ad.id), { etape: 'fait' });
  }, 5);
  return { ...b, evts, rendus, fin: () => clearInterval(vieDepot) };
}
const lot = (b, ids) => b.ctx.republierLbcLot({ ids, confirme: true, sansRetour: true, attendre: true });
const planLbc = (id, extra = {}) => ({ [id]: Object.assign({ plan: { vues: [kL(id, 1), kL(id, 2), kL(id, 3)], photos: [{ k: kL(id, 3), r: RET }, { k: kL(id, 1) }] }, at: Date.now(), compte: MON }, extra) });
const decode = (rep) => ((rep && rep.photos) || []).map((p) => (p.b64 ? deb64(p.b64) : 'ERR:' + p.erreur));

(async () => {
  // ── P1 : un plan, sans Vinted : SES photos, SES retouches ──
  await essaie('P1', async () => {
    const b = banc({ plans: planLbc(SEUL) });
    const c0 = await b.ctx.republierLbcLot({ ids: [SEUL], confirme: true });
    dit(c0 && c0.code === 'sans-retour' && c0.confirmation && c0.confirmation.photosVrm === 1 && !b.evts.length,
      'P1 la confirmation (rien parti) dit qu’une annonce porte SES photos retouchées dans VRM', c0 && c0.confirmation);
    const r = await lot(b, [SEUL]);
    await attendre(60); b.fin();
    const q = b.evts.map((e) => e.quoi);
    const dep = b.evts.find((e) => e.quoi === 'depot');
    const oct = b.evts.find((e) => e.quoi === 'octets');
    const etat = (b.store.vrmLbcRepub || {})[SEUL] || {};
    dit(r && r.etape === 'fait' && etat.etape === 'fait', 'P1 la republication va au bout (« fait »)', { r, etat, q });
    dit(dep && JSON.stringify(dep.ad.photos) === JSON.stringify([uL(SEUL, 3), uL(SEUL, 1)]),
      'P1 la remise part avec SES photos : SON ordre (la 3e en couverture), la 2e retirée', dep && dep.ad.photos);
    dit(dep && Array.isArray(dep.ad.retouches) && dep.ad.retouches.length === 2 && dep.ad.retouches[0] && dep.ad.retouches[0].q === 1 && dep.ad.retouches[0].rot === 2.5 && dep.ad.retouches[1] === null,
      'P1 … et SES retouches, photo pour photo (la couverture tournée, l’autre intacte)', dep && dep.ad.retouches);
    const o = decode(oct && oct.rep);
    dit(o.length === 2 && o[0] === 'RET:ORIG:' + uL(SEUL, 3) && o[1] === 'ORIG:' + uL(SEUL, 1) && b.rendus.length === 1 && b.rendus[0].r.q === 1 && b.rendus[0].r.cadre === 'original',
      'P1 au dépôt, lbc.js reçoit la couverture RENDUE avec SA retouche (bornée), l’autre telle que lue', { o, rendus: b.rendus });
    const restant = ((b.lignes.vrm_repub_photos_lbc || {}).plans || {})[SEUL];
    dit(!restant, 'P1 une fois « fait », le plan est retiré de la ligne (il a servi)', b.lignes.vrm_repub_photos_lbc);
  });

  // ── P2 : la liste relue a changé ⇒ rien n'est supprimé ──
  await essaie('P2', async () => {
    const cas = [
      ['une photo en plus sur l’annonce', planLbc(SEUL), (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce(id, 4)) })],
      ['une photo gardée absente', planLbc(SEUL), (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce(id, 2)) })],
      ['une photo vue remplacée par une autre', { [SEUL]: { plan: { vues: [kL(SEUL, 1), kL(SEUL, 2), kL('9', 9)], photos: [{ k: kL(SEUL, 1) }] }, at: Date.now() } }, (id) => ({ ok: true, annonce: JSON.stringify(pageAnnonce(id, 3)) })],
    ];
    for (const [nom, plans, page] of cas) {
      const b = banc({ plans, page });
      const r = await lot(b, [SEUL]);
      await attendre(20); b.fin();
      const e = (b.store.vrmLbcRepub || {})[SEUL] || {};
      dit(r && r.etape !== 'fait' && !b.evts.some((x) => x.quoi === 'supprime' || x.quoi === 'depot') && e.etape === 'refuse' && e.code === 'photos-changees' && /Rien n'est supprimé/.test(e.raison || '') && !b.rendus.length,
        `P2 ${nom} : RIEN n’est supprimé, aucune photo touchée, la raison est dite`, { e, q: b.evts.map((x) => x.quoi) });
    }
    const b2 = banc({ plans: { [SEUL]: { plan: { vues: 'x', photos: [] }, at: Date.now() } } });
    await lot(b2, [SEUL]); await attendre(20); b2.fin();
    const e2 = (b2.store.vrmLbcRepub || {})[SEUL] || {};
    dit(e2.code === 'plan-photos' && !b2.evts.some((x) => x.quoi === 'supprime'), 'P2 un plan illisible : rien n’est supprimé', e2);
  });

  // ── P3 : aucun plan ⇒ les photos de toujours ──
  await essaie('P3', async () => {
    const b = banc();
    const c0 = await b.ctx.republierLbcLot({ ids: [SEUL], confirme: true });
    dit(c0 && c0.confirmation && !('photosVrm' in c0.confirmation), 'P3 sans plan, la confirmation n’ajoute aucune ligne', c0 && c0.confirmation);
    const r = await lot(b, [SEUL]);
    await attendre(60); b.fin();
    const dep = b.evts.find((e) => e.quoi === 'depot');
    const o = decode((b.evts.find((e) => e.quoi === 'octets') || {}).rep);
    dit(r && r.etape === 'fait' && dep && JSON.stringify(dep.ad.photos) === JSON.stringify([uL(SEUL, 1), uL(SEUL, 2), uL(SEUL, 3)]) && !('retouches' in dep.ad) && o.every((x) => /^ORIG:/.test(x)) && !b.rendus.length,
      'P3 sans plan : toutes ses photos, dans l’ordre de l’annonce, intactes', { r, ad: dep && dep.ad, o });
  });

  // ── P4 : le chemin Vinted (fiche Vinted reprise) ──
  await essaie('P4', async () => {
    const plans = { [AVEC_V]: { plan: { vues: [kV(1), kV(2), kV(3)], photos: [{ k: kV(2) }, { k: kV(1), r: { contrast: 1.2 } }] }, at: Date.now() } };
    const b = banc({ plans, vinted: true });
    const r = await lot(b, [AVEC_V]);
    await attendre(60); b.fin();
    const dep = b.evts.find((e) => e.quoi === 'depot');
    const o = decode((b.evts.find((e) => e.quoi === 'octets') || {}).rep);
    dit(r && r.etape === 'fait' && dep && dep.id === '5550001' && JSON.stringify(dep.ad.photos) === JSON.stringify([uV(2), uV(1)]) && dep.ad.numero === '12' && dep.ad.ref === 'VRM-12',
      'P4 chemin Vinted : la remise (même N°, même référence) part avec SES photos, dans SON ordre', { r, ad: dep && dep.ad });
    dit(o.length === 2 && o[0] === 'ORIG:' + uV(2) && o[1] === 'RET:ORIG:' + uV(1), 'P4 … et SA retouche rendue au dépôt', o);
  });

  // ── P5 : la ligne du plan pas relue ──
  await essaie('P5', async () => {
    const b = banc({ plans: planLbc(SEUL), lectureKO: (u) => /vrm_repub_photos_lbc/.test(decodeURIComponent(String(u))) });
    const r = await lot(b, [SEUL]);
    await attendre(20); b.fin();
    const e = (b.store.vrmLbcRepub || {})[SEUL] || {};
    dit(r && e.code === 'plan-lecture' && !b.evts.some((x) => x.quoi === 'supprime' || x.quoi === 'depot'), 'P5 ses retouches pas relues : rien n’est supprimé (« pas su » ≠ « pas de plan »)', { e, q: b.evts.map((x) => x.quoi) });
  });

  // ── P6 : une suppression refusée garde le plan ──
  await essaie('P6', async () => {
    const b = banc({ plans: planLbc(SEUL), suppr: () => ({ accepte: false, code: 'plafond', raison: 'plafond' }) });
    await lot(b, [SEUL]); await attendre(20); b.fin();
    const restant = ((b.lignes.vrm_repub_photos_lbc || {}).plans || {})[SEUL];
    dit(restant && restant.plan && !b.evts.some((x) => x.quoi === 'depot'), 'P6 Leboncoin n’a rien supprimé : SON plan reste (il retouchera pour rien sinon)', b.lignes.vrm_repub_photos_lbc);
  });

  // ── P7 : un plan de plus de 7 jours ──
  await essaie('P7', async () => {
    const b = banc({ plans: planLbc(SEUL, { at: Date.now() - 8 * 864e5 }) });
    const r = await lot(b, [SEUL]);
    await attendre(60); b.fin();
    const dep = b.evts.find((e) => e.quoi === 'depot');
    dit(r && r.etape === 'fait' && dep && dep.ad.photos.length === 3 && !('retouches' in dep.ad), 'P7 un plan de plus de 7 jours ne vaut plus : photos d’origine', { r, ad: dep && dep.ad });
  });

  // ── P8 : le dépôt ──
  await essaie('P8', async () => {
    const b = banc();
    b.fin();
    b.store.vrmPendingAd = { ad: { id: SEUL, photos: [uL(SEUL, 3), uL(SEUL, 1)], retouches: [RET, null] }, at: Date.now() };
    const autre = await b.envoyer({ from: 'cancale-lbc', action: 'photoBytes', urls: [uL(SEUL, 1), uL(SEUL, 3)], max: 15 }, ONGLET_DEPOT(7));
    dit(decode(autre).every((x) => /^ORIG:/.test(x)) && !b.rendus.length, 'P8 une liste qui n’est pas celle de la fiche : rien n’est retouché', decode(autre));
    const b2 = banc({ retoucheKO: true });
    b2.fin();
    b2.store.vrmPendingAd = { ad: { id: SEUL, photos: [uL(SEUL, 3), uL(SEUL, 1)], retouches: [RET, null] }, at: Date.now() };
    const ko2 = decode(await b2.envoyer({ from: 'cancale-lbc', action: 'photoBytes', urls: [uL(SEUL, 3), uL(SEUL, 1)], max: 15 }, ONGLET_DEPOT(7)));
    dit(ko2[0] === 'ERR:retouche impossible' && ko2[1] === 'ORIG:' + uL(SEUL, 1), 'P8 une retouche qui ne se rend pas : CETTE photo ne part pas (jamais l’originale à sa place)', ko2);
  });

  // ── P9 : le panneau ──
  await essaie('P9', async () => {
    const badge = fs.readFileSync(F.badge, 'utf8'), ui = fs.readFileSync(F.ui, 'utf8');
    dit(/annConfirme\.k === 'republier_lbc' && Number\(cs\.photosVrm\) > 0 \? `<p class="note5" data-lr-photos-vrm="[^`]*">\$\{esc\(TU\('lr_photos_vrm'\)\)\}<\/p>` : ''/.test(badge),
      'P9 la confirmation du panneau ajoute la ligne « photos retouchées dans VRM », seulement quand le fond la donne');
    const m = /lr_photos_vrm: \{([^}]*)\}/.exec(ui);
    dit(m && ['fr', 'en', 'es', 'it', 'de'].every((l) => new RegExp(l + ': "[^"]{4,}"').test(m[1])) && /fr: "Photos retouchées dans VRM\."/.test(m[1]), 'P9 la ligne existe en 5 langues', m && m[1]);
  });

  // ── P10 : un message ne porte jamais les photos d'une republication ──
  await essaie('P10', async () => {
    const b = banc({ vinted: true });
    b.ctx.readPostedData = async () => ({ echec: false, ids: [], limit: null, plan: null });
    b.ctx.buildLbcData = async () => ({ queue: [JSON.parse(JSON.stringify(ficheVinted))], removals: [], unlinked: [], stats: {}, postedList: [] });
    await b.ctx.publierDepuisApp({ cmd: 'lbcPublier', id: '5550001', confirme: true, photosRepub: { photos: [uV(3)], retouches: [RET] } });
    await attendre(40); b.fin();
    const dep = b.evts.find((e) => e.quoi === 'depot');
    dit(dep && dep.ad.photos.length === 3 && !('retouches' in dep.ad), 'P10 `photosRepub` dans un message est ignoré (argument interne seulement)', dep && dep.ad);
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-lbc-repub-photos : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
