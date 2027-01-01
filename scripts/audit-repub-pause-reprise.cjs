#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER : LA PAUSE DE VINTED N'EST PLUS UN PROBLÈME, LE BROUILLON N'EST JAMAIS REFAIT,
//  LA RÉOUVERTURE FINIT CE QUI ATTENDAIT (30 déc., extension 5.8xx — <repub-pause-brouillon-regle>,
//  <cause-ralentir-regle>, <reprise-brouillons-regle>)
//
//  Julien : « ça a remarché quand j'ai appuyé sur réessayer, mais ça remet encore que la publication n'a pas abouti alors que
//  ça a bien mis en brouillon » ; « je sais pas si c'est vraiment Vinted qui a demandé de ralentir, mais corrige ce problème,
//  ça ne doit pas en être un » ; « si jamais on ferme l'extension, que l'extension au moment où on la réouvre publie bien l'article ».
//
//  On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) face à un faux Vinted à état. Données inventées (dépôt public).
//   C1  brouillon créé, puis la suppression reçoit 429 : le coffre GARDE le brouillon (« a-publier », son identifiant), jamais
//       « fait » ; l'ancienne n'est pas supprimée ; code « vinted-pause » (pas un refus) ; aucun frein de VRM posé en plus
//   C2  « Réessayer » ensuite (recreerVinted) : AUCUN second brouillon (un seul POST /drafts)
//   C3  « Reprendre » à la fin de la pause : CE brouillon (aucun nouveau), l'ancienne supprimée, puis la mise en ligne
//   C4  le retour (pop-up) : jamais « Rien n'est parti » ni « Réessayer » quand le brouillon existe — « l'ancienne est toujours
//       en ligne, le brouillon est gardé »
//   C5  la même chose par le formulaire (chemin de réserve)
//   B1  les causes : 429 = « ralentir » ; 403 = « bloqué » ; le frein de VRM après un refus = le frein de VRM ; jamais confondus
//   B2  la série : une vraie pause pendant un article ⇒ la série ATTEND (jamais « arrêtée »), l'article garde SA place, la cause
//       réelle est au journal (statut, adresse, étape) ; à la fin de la pause il repart DE SON BROUILLON (aucun second)
//   B3  une coupure réseau (rien de prouvé parti) ⇒ un nouvel essai après un délai tiré au hasard, puis de plus en plus espacé (31 déc.)
//   K1  (photo du 30 déc. : « compte introuvable » au milieu d'une série) la lecture des comptes VRM ratée deux fois puis réussie :
//       relue dans le même appel, la série continue seule, rien n'est dit
//   K2  ratée à chaque fois : RIEN ne part chez Vinted, la série ATTEND (30–90 s, cause « compte »), UNE seule info — « je ne
//       reconnais pas encore le compte », jamais « le site a refusé » ni « je n'ai pas pu vérifier » ; relue ensuite ⇒ elle repart
//   K3  un clic : lecture ratée ⇒ « compte-pas-lu » (pas su) ; liste LUE sans ce compte ⇒ « absente », « pas relié à VRM »
//   K4  (2e photo : un onglet « Extension VRM retirée » ouvert) CETTE extension sans session VRM ⇒ « session » : « reconnecte-toi »,
//       jamais « compte introuvable » ni « pas su » ; une AUTRE copie de VRM qui agit ⇒ « retrait » ; rien n'est envoyé
//   R1  service worker tué pendant l'attente du brouillon : rien n'est perdu (chrome.storage.local), rien ne part avant l'heure
//   R2  navigateur fermé au-delà de l'heure : à la réouverture, mise en ligne dans 20–90 s (au hasard), UNE fois
//   R3  brouillon supprimé à la main entre-temps : rien n'est envoyé, et c'est dit
//   R4  seconde réouverture après la mise en ligne : rien ne repart (jamais deux mises en ligne)
//  `--src <background.js>` : juge une autre copie (le code d'avant : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { faireFond } = require('./_fond-vm.cjs');
const BG = (() => { const i = process.argv.indexOf('--src'); return i > 0 ? path.resolve(process.argv[i + 1]) : path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'); })();
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const JETON = 'jeton-page-banc-0123456789';
const nowISO = () => new Date().toISOString();
const MODELE = { item: { id: 9101, title: 'Basket test 42', description: 'Très bon état, boîte', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } };
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_testAAAA0001/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_testBBBB0002/f800/2.jpeg'];

// Un faux Vinted À ÉTAT : `o.supp` (fonction ou statut) répond à la suppression ; le brouillon 88001 existe une fois créé.
function monter(o = {}) {
  const v = { ancienne: 'en-ligne', brouillon: o.brouillonDeja ? 'brouillon' : 'absent', nDrafts: 0, nPhotos: 500 };
  const lignes = Object.assign({ main: { capturedAt: nowISO(), vinted_annonce_numeros: { '9101': { numero: '41' } } }, vinted_item_details: {},
    coffre_111_9101: { id: '9101', uid: '111', title: 'Basket test 42', price: 60, desc: 'Très bon état, boîte', photos: PHOTOS, ...(o.vb ? { versBrouillon: o.vb } : {}) },
    vrm_vinted_modele: { '9101': { corps: JSON.stringify(MODELE), at: nowISO(), uid: '111' } } }, o.lignes || {});
  const store = Object.assign(o.formulaire ? {} : { __repubRequetes: true }, o.store || {});
  const st = (x, d) => (typeof x === 'function' ? x() : x == null ? d : x);
  const f = faireFond({ src: BG, lignes, store, cdn: () => ({ status: 200 }),
    vinted: (e) => {
      if (e.methode === 'GET' && /\/item_upload\/items\/9101$/.test(e.chemin)) return v.ancienne === 'en-ligne' ? { status: 200, body: MODELE } : { status: 404, body: {} };
      if (e.methode === 'GET' && /\/item_upload\/items\/88001$/.test(e.chemin)) {
        if (o.lectureBrouillon) return st(o.lectureBrouillon);
        return v.brouillon === 'absent' || v.brouillon === 'supprime' ? { status: 404, body: {} } : { status: 200, body: { item: { id: 88001, is_draft: v.brouillon !== 'en-ligne', photos: [{ id: 701, orientation: 0 }, { id: 702, orientation: 0 }] } } };
      }
      if (e.methode === 'GET' && /\/item_upload\/(colors)$/.test(e.chemin)) return { status: 404, body: {} };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 200, body: { attributes: [] } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) { const s = st(o.photo, 200); if (s !== 200) return { status: s, body: {} }; return { status: 200, body: { id: ++v.nPhotos, orientation: 0, ai_detected: false, c2pa_read_error: false, digital_source_type: null } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts\/?$/.test(e.chemin)) { v.nDrafts++; v.brouillon = 'brouillon'; return { status: 200, body: { draft: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/item_upload\/drafts\/\d+\/completion$/.test(e.chemin)) { const s = st(o.completion, 200); if (s === 200) v.brouillon = 'en-ligne'; return { status: s, body: s === 200 ? { item: { id: 88001 } } : {} }; }
      if (e.methode === 'POST' && /\/items\/9101\/delete$/.test(e.chemin)) { const s = st(o.supp, 200); if (s === 200) v.ancienne = 'partie'; return { status: s, body: {} }; }
      if (e.methode === 'GET' && /\/wardrobe\/111\/items/.test(e.chemin)) return { status: 200, body: { items: v.brouillon === 'en-ligne' ? [{ id: 88001, is_draft: false }] : [] } };
      return { status: 404, body: {} };
    } });
  f.ctx.document = { cookie: 'anon_id=anon-banc', querySelector: (q) => (q === 'meta[name="csrf-token"]' ? { getAttribute: () => JETON } : null), scripts: [] };
  f.v = v;
  return f;
}
const n = (f, re, m = 'POST') => f.j.vinted.filter((x) => x.methode === m && re.test(x.chemin)).length;
const DRAFTS = /\/item_upload\/drafts\/?$/, SUPP = /\/items\/9101\/delete$/, MEL = /\/completion$/;
const vb = (f) => (f.lignes.coffre_111_9101 && f.lignes.coffre_111_9101.versBrouillon) || {};
const recreer = (f, extra = {}) => f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', num: '41', prix: 54, titre: 'Basket test 42', confirme: true, ...extra }).catch((e) => ({ erreur: String(e && e.message) }));
const reprendre = (f, extra = {}) => f.ctx.reprendreRepub({ cmd: 'reprendreRepub', uid: '111', id: '9101', num: '41', confirme: true, ...extra }).catch((e) => ({ erreur: String(e && e.message) }));
const finPause = (f) => { delete f.store.vrmPauseVinted; f.store.vrmFreinRepub = {}; f.store.vrmVerrouRecreer = {}; };
const publierDus = async (f) => { const a = f.store.vrmRepubAttente || {}; for (const k of Object.keys(a)) a[k].du = Date.now() - 1; try { await f.ctx.miseEnLigneTick(); } catch (_) {} };
const retourDe = async (f, code, extra = {}) => { const c0 = await f.ctx.constatRepublication('111', '9101'); return f.ctx.echecRassurant('republier', Object.assign({ code }, extra, c0)); };
const freinPose = (f) => { const fr = f.store.vrmFreinRepub || {}; return Object.keys(fr).some((k) => fr[k] && Number(fr[k].jusqua) > Date.now()); };

(async () => {
  console.log('C — le brouillon créé, puis Vinted demande une pause sur la suppression');
  for (const [nom, formulaire] of [['requêtes de la page (défaut)', false], ['formulaire (réserve)', true]]) {
    let sS = 429; const f = monter({ supp: () => sS, formulaire });
    const r = await recreer(f, formulaire ? { methode: 'formulaire' } : {});
    const b = vb(f);
    dit(n(f, DRAFTS) === 1 && b.draftId === '88001' && b.etat !== 'fait' && b.supprime !== true && f.v.ancienne === 'en-ligne', `C1 ${nom} : le coffre GARDE le brouillon (${b.etat}, ${b.draftId}) ; l'ancienne toujours en ligne`, JSON.stringify({ r, b: { e: b.etat, d: b.draftId, s: b.supprime, c: b.cause } }));
    dit(r && r.code === 'vinted-pause' && r.refaire === true && r.draftId === '88001' && !freinPose(f), `C1 ${nom} : « vinted-pause » (la pause de Vinted, pas un refus), à reprendre, aucun frein de VRM en plus`, JSON.stringify({ code: r && r.code, refaire: r && r.refaire, frein: f.store.vrmFreinRepub }));
    const ret = await retourDe(f, String((r && r.code) || 'sans-reponse'), { statut: 429 });
    dit(ret.cause === 'pause' && ret.phrase === 'change_brouillon' && ret.geste !== 'reessayer' && !/intact_rien/.test(ret.phrase), `C4 ${nom} : le retour dit « l'ancienne est toujours en ligne, le brouillon est gardé », jamais « Rien n'est parti » ni « Réessayer »`, JSON.stringify(ret));
    finPause(f);
    const r2 = await recreer(f, formulaire ? { methode: 'formulaire' } : {});
    dit(n(f, DRAFTS) === 1 && !(r2 && r2.etape === 'fait'), `C2 ${nom} : « Réessayer » après la pause ne refait AUCUN brouillon (1 POST /drafts)`, JSON.stringify({ drafts: n(f, DRAFTS), r2: r2 && (r2.code || r2.etape) }));
    finPause(f); sS = 200;
    const r3 = await reprendre(f, formulaire ? { methode: 'formulaire' } : {});
    if (!formulaire) await publierDus(f);
    dit(n(f, DRAFTS) === 1 && f.v.ancienne === 'partie' && n(f, MEL) === 1 && f.v.brouillon === 'en-ligne', `C3 ${nom} : « Reprendre » finit DE CE brouillon : ancienne supprimée, brouillon en ligne, une fois`, JSON.stringify({ r3: r3 && (r3.etape || r3.code), drafts: n(f, DRAFTS), supp: n(f, SUPP), mel: n(f, MEL), anc: f.v.ancienne, br: f.v.brouillon }));
  }

  console.log('\nB1 — chaque cause dit la sienne');
  { const f = monter();
    const e = (code, x = {}) => f.ctx.echecRassurant('republier', Object.assign({ code, etape: 'coffre' }, x));
    dit(e('vinted-pause', { statut: 429 }).cause === 'pause', 'B1 429 de Vinted ⇒ « le site demande de ralentir »', JSON.stringify(e('vinted-pause', { statut: 429 })));
    dit(e('vinted-pause', { statut: 403 }).cause === 'bloque', 'B1 403 de Vinted ⇒ « Vinted a bloqué la requête (403) », pas « ralentir »', JSON.stringify(e('vinted-pause', { statut: 403 })));
    dit(e('frein-refus').cause === 'frein', 'B1 le frein de VRM après un refus ⇒ « VRM attend après un refus », jamais « le site demande »', JSON.stringify(e('frein-refus')));
    dit(e('plafond').cause === 'plafond' && e('sans-reponse').cause === 'reseau', 'B1 plafond de VRM ⇒ la limite de VRM ; pas de réponse ⇒ « le site n’a pas répondu »');
    const j = Date.now() + 10 * 60000, rr = e('vinted-pause', { statut: 429, jusqua: j });
    dit(rr.geste === 'reprendre_a' && rr.vars.heure === j, 'B1 pause avec son heure : jamais « Réessayer » — « Reprendre à HH:MM »', JSON.stringify(rr));
    const rs = e('vinted-pause', { statut: 429, reprise: j, serieTotal: 6, serieFaits: 5, serieArretes: 0 });
    dit(rs.geste === 'aucun' && rs.vars.seul === 1 && rs.vars.faits === 5 && rs.vars.total === 6 && rs.phrase === 'intact_reprise', 'B1 la série attend seule : « 5 republiés », « reprend tout seul à HH:MM », aucun bouton', JSON.stringify(rs));
    const ri = e('sans-reponse');
    dit(ri.phrase !== 'intact_rien', 'B1 « Rien n’est parti » parle de CET article seulement (intact_rien_article)', ri.phrase); }

  console.log('\nB2 — la série attend la fin de la pause et repart du brouillon');
  { const ATL = (x = {}) => ({ vrmAtelierRepub: Object.assign({ v: 1, uid: '111', ids: ['9101'], i: 0, espacement: { mode: 'fixe', min: 0, max: 0 }, photo: null, options: { photos: true, titre: null, prix: null, cloud: false, publier: true, delai: 0 }, reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now() - 60000, paires: {} }, x) });
    let s = 429; const f = monter({ supp: () => s, store: ATL() });
    f.ctx.atelierVerifAvantSuite = async () => null;
    const t1 = await f.ctx.atelierRepubTick(Date.now()).catch((e) => ({ err: String(e && e.message) }));
    const a = f.store.vrmAtelierRepub || {}, p = (a.paires || {})['9101'] || {}, jl = (a.journal || []).slice(-1)[0] || {};
    const pz = f.store.vrmPauseVinted || {};
    dit(a.etat === 'cours' && p.etape === 'attente' && p.reprise === true && Number(a.prochain) >= Number(pz.jusqua), 'B2 la série n’est PAS arrêtée : l’article attend la fin de la pause, à sa place, avec son brouillon', JSON.stringify({ t1, etat: a.etat, p, prochain: a.prochain, pause: pz.jusqua }));
    dit(jl.statut === 429 && /delete/.test(String((jl.req || {}).c || '')) && jl.id === '9101' && jl.suite === 'reprise', 'B2 le journal de la série garde la vraie cause : 429, l’adresse de la suppression, la suite (reprise)', JSON.stringify(jl));
    s = 200; finPause(f); a.prochain = 0; f.store.vrmAtelierRepub = a;
    await f.ctx.atelierRepubTick(Date.now()).catch(() => {});
    await publierDus(f);
    const a2 = f.store.vrmAtelierRepub || {}, p2 = (a2.paires || {})['9101'] || {};
    dit(n(f, DRAFTS) === 1 && f.v.ancienne === 'partie' && n(f, MEL) === 1 && ['fait', 'planifiee'].includes(p2.etape), 'B2 à la fin de la pause : repris DE SON brouillon (1 seul), ancienne supprimée, mis en ligne une fois', JSON.stringify({ drafts: n(f, DRAFTS), supp: n(f, SUPP), mel: n(f, MEL), p2, etat: a2.etat })); }

  console.log('\nB3 — une coupure réseau : on attend, on réessaie, de plus en plus espacé');
  { const ATL = { vrmAtelierRepub: { v: 1, uid: '111', ids: ['9101'], i: 0, espacement: { mode: 'fixe', min: 0, max: 0 }, photo: null, options: { photos: true, titre: null, prix: null, cloud: false, publier: true, delai: 0 }, reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now() - 60000, paires: {} } };
    const f = monter({ photo: 0, store: ATL });
    f.ctx.atelierVerifAvantSuite = async () => null;
    const t0 = Date.now();
    await f.ctx.atelierRepubTick(t0).catch(() => {});
    const a = f.store.vrmAtelierRepub || {}, p = (a.paires || {})['9101'] || {};
    const d = Number(a.prochain) - t0;
    dit(a.etat === 'cours' && p.etape === 'attente' && p.essaisReseau === 1 && d >= 40000 && d <= 160000 && n(f, DRAFTS) === 0, 'B3 rien de parti, Vinted muet : UN nouvel essai dans 45–150 s (au hasard), la série continue', JSON.stringify({ etat: a.etat, p, d, drafts: n(f, DRAFTS) }));
    a.prochain = 0; f.store.vrmAtelierRepub = a;
    await f.ctx.atelierRepubTick(Date.now()).catch(() => {});
    const a2 = f.store.vrmAtelierRepub || {}, p2 = (a2.paires || {})['9101'] || {};
    // 31 déc. (<serie-tient-regle>, Julien : « l'extension fait que de couper ») : une 2ᵉ coupure n'arrête plus la série — elle attend, plus longtemps, 24 h au plus.
    dit(a2.etat === 'cours' && p2.etape === 'attente' && p2.essaisReseau === 2 && Number(p2.du) - Date.now() > 85000 && n(f, DRAFTS) === 0, 'B3 une deuxième coupure : la série attend, plus espacé, rien de parti (24 h au plus)', JSON.stringify({ etat: a2.etat, p2 })); }

  console.log('\nK — le compte relu, jamais « introuvable » sur une lecture ratée');
  { const ATL = () => ({ vrmAtelierRepub: { v: 1, uid: '111', ids: ['9101'], i: 0, espacement: { mode: 'fixe', min: 0, max: 0 }, photo: null, options: { photos: true, titre: null, prix: null, cloud: false, publier: true, delai: 0 }, reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now() - 60000, paires: {} } });
    const COMPTES = [{ vinted_user_id: '111', login: 'shop_banc', domain: 'www.vinted.fr', access_token: 'jeton' }];
    // la vraie forme : `getStoredAccounts()` rend [] sur une lecture ratée, `getStoredAccounts({ ouNull: true })` rend null
    const comptesRates = (f, nRates) => { let k = 0; f.ctx.getStoredAccounts = async (o) => { k++; if (k <= nRates) return o && o.ouNull ? null : []; return COMPTES.map((a) => Object.assign({}, a, { owner: (f.store.vrmSession || {}).user_id })); }; return () => k; };
    { const f = monter({ store: ATL() }); f.ctx.atelierVerifAvantSuite = async () => null; comptesRates(f, 2);   // ratée 2 fois de suite (une lecture passagère), puis lue
      await f.ctx.atelierRepubTick(Date.now()).catch(() => {});
      await new Promise((o) => setTimeout(o, 100));
      const a = f.store.vrmAtelierRepub || {}, p = (a.paires || {})['9101'] || {};
      const echecs = (f.store.vrmRetours || []).filter((x) => x.issue === 'echec');
      dit(['fait', 'planifiee'].includes(p.etape) && a.etat !== 'arretee' && n(f, DRAFTS) === 1 && !echecs.length, 'K1 comptes pas lus deux fois, puis lus : relus seuls, l’article republié, aucun message d’échec', JSON.stringify({ p: p.etape, etat: a.etat, code: p.code, raison: p.raison, drafts: n(f, DRAFTS), echecs: echecs.map((x) => x.cause) })); }
    { const f = monter({ store: ATL() }); f.ctx.atelierVerifAvantSuite = async () => null; const nLu = comptesRates(f, 1e9);
      const t0 = Date.now();
      await f.ctx.atelierRepubTick(t0).catch(() => {});
      await new Promise((o) => setTimeout(o, 150));
      const a = f.store.vrmAtelierRepub || {}, p = (a.paires || {})['9101'] || {}, d = Number(a.prochain) - t0;
      const ecrit = f.j.vinted.filter((x) => x.methode !== 'GET').length;
      dit(a.etat === 'cours' && p.etape === 'attente' && p.cause === 'compte' && d >= 28000 && d <= 100000 && ecrit === 0 && nLu() >= 3, 'K2 comptes jamais relus : rien n’est envoyé, la série ATTEND (30–90 s) avec la cause « compte » — pas arrêtée', JSON.stringify({ etat: a.etat, p, d, ecrit, lu: nLu() }));
      const r1 = (f.store.vrmRetours || []).filter((x) => x.issue === 'echec');
      dit(r1.length === 1 && r1[0].cause === 'compte_lu' && r1[0].phrase !== 'inconnu' && r1[0].geste === 'aucun' && Number(r1[0].vars && r1[0].vars.heure) > 0, 'K2 UNE info : « je ne reconnais pas encore le compte », son heure, rien à toucher — jamais « le site a refusé » ni « je n’ai pas pu vérifier »', JSON.stringify(r1));
      a.prochain = 0; f.store.vrmAtelierRepub = a;
      await f.ctx.atelierRepubTick(Date.now()).catch(() => {}); await new Promise((o) => setTimeout(o, 150));
      const a2 = f.store.vrmAtelierRepub || {};
      dit(a2.etat === 'cours' && ((a2.paires || {})['9101'] || {}).etape === 'attente' && (f.store.vrmRetours || []).filter((x) => x.issue === 'echec').length === 1, 'K2 toujours pas relu : elle attend encore, sans redire (une info par événement)');
      f.ctx.getStoredAccounts = async () => COMPTES.map((x) => Object.assign({}, x, { owner: (f.store.vrmSession || {}).user_id }));
      a2.prochain = 0; f.store.vrmAtelierRepub = a2;
      await f.ctx.atelierRepubTick(Date.now()).catch(() => {}); await new Promise((o) => setTimeout(o, 150));
      const a3 = f.store.vrmAtelierRepub || {}, p3 = (a3.paires || {})['9101'] || {};
      const res = (f.store.vrmRetours || []).filter((x) => x.issue === 'echec');
      dit(['fait', 'planifiee'].includes(p3.etape) && n(f, DRAFTS) === 1 && res.every((x) => x.resolu === true), 'K2 relu : la série repart SEULE, l’article republié (1 brouillon), l’info d’avant effacée', JSON.stringify({ p3: p3.etape, drafts: n(f, DRAFTS), res: res.map((x) => x.resolu) })); }
    { const f = monter(); comptesRates(f, 1e9);
      const r = await recreer(f);
      dit(r && r.code === 'compte-pas-lu' && !/introuvable/.test(String(r.raison)) && n(f, DRAFTS) === 0, 'K3 un clic, comptes pas lus : « pas su » (compte-pas-lu), rien d’envoyé — jamais « compte introuvable »', JSON.stringify(r));
      f.ctx.getStoredAccounts = async () => [{ vinted_user_id: '999', login: 'autre', owner: (f.store.vrmSession || {}).user_id }];
      const r2 = await recreer(f);
      const t2 = f.ctx.echecRassurant('republier', { code: r2 && r2.code, etape: 'coffre' });
      dit(r2 && r2.code === 'absente' && /pas relié à VRM/.test(String(r2.raison)) && t2.cause === 'compte_absent', 'K3 liste LUE sans ce compte : « absente », « Ce compte Vinted n’est pas relié à VRM » (et jamais « le site a refusé »)', JSON.stringify({ r2, cause: t2.cause })); }
  }

  { const f = monter(); f.ctx.loadSession = async () => null;
    const r = await recreer(f); const t = f.ctx.echecRassurant('republier', { code: r && r.code, etape: 'coffre' });
    dit(r && r.code === 'session' && /reconnecte-toi/.test(String(r.raison)) && t.cause === 'session' && f.j.vinted.filter((x) => x.methode !== 'GET').length === 0, 'K4 sans session VRM : « L’extension n’est pas connectée à VRM : reconnecte-toi », rien d’envoyé', JSON.stringify({ r, cause: t.cause }));
    const g = monter(); g.ctx.copieEnRetrait = async () => ({ origine: 'zip', version: '5.821.3' });
    const r2 = await recreer(g); const t2 = g.ctx.echecRassurant('republier', { code: r2 && r2.code, etape: 'coffre' });
    dit(r2 && r2.code === 'retrait' && /Garde une seule VRM/.test(String(r2.raison)) && t2.cause === 'retrait' && n(g, DRAFTS) === 0, 'K4 une autre copie de VRM agit : « garde une seule VRM », rien d’envoyé', JSON.stringify({ r2, cause: t2.cause })); }

  console.log('\nR — le brouillon qui attend sa mise en ligne, et la réouverture');
  const JOB = (du, x = {}) => ({ vrmRepubAttente: { '9101': Object.assign({ id: '9101', uid: '111', num: '41', draftId: '88001', titre: 'Basket test 42', prix: 54, nPhotos: 2, urls: PHOTOS, chemin: 'requetes',
    corpsCV: JSON.stringify({ draft: { id: 88001, title: 'Basket test 42', description: 'Très bon état, boîte', price: '54', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 701, orientation: 0 }, { id: 702, orientation: 0 }] }, parcel: null, push_up: false, upload_session_id: 'u' }),
    corps: '{}', description: 'Très bon état, boîte', sauve: null, tRes: Date.now() - 60000, du }, x) } });
  const VBA = { etat: 'brouillon-range', draftId: '88001', supprime: true, publier: true, uid: '111', at: new Date(Date.now() - 20 * 60000).toISOString() };
  // R1 — le service worker meurt pendant l'attente : un fond NEUF sur le même stockage ; l'heure n'est pas venue ⇒ rien ne part.
  { const store = JOB(Date.now() + 10 * 60000);
    const f = monter({ brouillonDeja: true, vb: VBA, store });
    f.v.ancienne = 'partie';
    await new Promise((ok) => setTimeout(ok, 50));
    try { await f.ctx.miseEnLigneTick(); } catch (_) {}
    const j = (f.store.vrmRepubAttente || {})['9101'];
    dit(n(f, MEL) === 0 && j && Number(j.du) > Date.now(), 'R1 service worker relancé pendant l’attente : le brouillon attend toujours (rangé dans chrome.storage.local), rien ne part avant l’heure', JSON.stringify({ mel: n(f, MEL), j: j && j.du }));
    j.du = Date.now() - 1; await f.ctx.miseEnLigneTick().catch(() => {});
    dit(n(f, MEL) === 1 && f.v.brouillon === 'en-ligne', 'R1 à l’heure : mis en ligne, une fois', `mel=${n(f, MEL)}`); }
  // R2 — le navigateur fermé 2 h : à la réouverture, l'heure passée devient « maintenant + 20 à 90 s », puis il part, une fois.
  { const store = JOB(Date.now() - 2 * 3600000);
    const f = monter({ brouillonDeja: true, vb: VBA, store });
    f.v.ancienne = 'partie';
    await new Promise((ok) => setTimeout(ok, 80));
    const j = (f.store.vrmRepubAttente || {})['9101'] || {};
    const d = Number(j.du) - Date.now();
    dit(typeof f.ctx.repriseAuDemarrage === 'function' && d >= 15000 && d <= 95000 && n(f, MEL) === 0, 'R2 rouvert après l’heure : remis à maintenant + 20–90 s (au hasard), rien d’envoyé tout de suite', JSON.stringify({ d, mel: n(f, MEL) }));
    j.du = Date.now() - 1; await f.ctx.miseEnLigneTick().catch(() => {});
    dit(n(f, MEL) === 1 && f.v.brouillon === 'en-ligne', 'R2 puis mis en ligne, une fois', `mel=${n(f, MEL)}`);
    // R4 — une seconde réouverture (fond neuf sur le stockage d'après) : rien ne repart.
    const g = monter({ brouillonDeja: true, vb: Object.assign({}, vb(f)), store: JSON.parse(JSON.stringify(f.store)) });
    g.v.ancienne = 'partie'; g.v.brouillon = 'en-ligne';
    await new Promise((ok) => setTimeout(ok, 80));
    await publierDus(g);
    dit(n(g, MEL) === 0, 'R4 seconde réouverture : aucune mise en ligne de plus (jamais deux)', `mel=${n(g, MEL)}`); }
  // R3 — le brouillon supprimé à la main pendant que l'extension était fermée.
  { const f = monter({ brouillonDeja: true, vb: VBA, store: JOB(Date.now() - 1) });
    f.v.ancienne = 'partie'; f.v.brouillon = 'supprime';
    await new Promise((ok) => setTimeout(ok, 50));
    await publierDus(f);
    const fin = (f.store.vrmRepubFins || {})['9101'] || {};
    dit(n(f, MEL) === 0 && fin.code === 'brouillon-disparu' && /plus sur Vinted/.test(String(fin.raison || '')), 'R3 brouillon supprimé à la main : rien n’est envoyé, et c’est dit', JSON.stringify({ mel: n(f, MEL), fin })); }

  console.log('\nS — un article n’a jamais deux états : l’échec d’avant s’efface quand il aboutit');
  { const f = monter({ store: { vrmAtelierRepub: { v: 1, uid: '111', ids: ['9101'], i: 0, espacement: { mode: 'fixe', min: 0, max: 0 }, photo: null, options: { photos: true, titre: null, prix: null, cloud: false, publier: true, delai: 0 }, reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now() - 60000, paires: {} } } });
    f.ctx.atelierVerifAvantSuite = async () => null;
    await f.ctx.publierRetour(f.ctx.echecRassurant('republier', { code: 'vinted-pause', statut: 429, etape: 'coffre' }), { origine: 'clic', uid: '111', cible: '9101', titre: 'N°41' });
    await f.ctx.atelierRepubTick(Date.now()).catch(() => {});
    await new Promise((o) => setTimeout(o, 100));
    const a = f.store.vrmAtelierRepub || {}, p = (a.paires || {})['9101'] || {};
    const l = (f.store.vrmRetours || []).filter((x) => x.cible === '9101' && x.issue === 'echec');
    dit(['planifiee', 'fait'].includes(p.etape) && l.length >= 1 && l.every((x) => x.resolu === true && x.vu === true), 'S1 l’article aboutit (mise en ligne programmée) : son pop-up d’échec d’avant est résolu (plus jamais « Réessayer » sur un article fait)', JSON.stringify({ p: p.etape, l }));
    const capte = fs.readFileSync(path.join(path.dirname(BG), 'vrm-capte.js'), 'utf8');
    dit(/x\.resolu/.test(capte), 'S1 la bulle du robot retire un échec résolu (vrm-capte.js lit `resolu`)'); }

  console.log(`\n${ko ? '❌' : '✅'} audit-repub-pause-reprise : ${ok} ✅, ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
