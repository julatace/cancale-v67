#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « JE VEUX POUVOIR REPUBLIER SANS RISQUE, FAIS ÇA BIEN » (Julien, 29 nov., ext. 5.464.0 — `repubsansrisque`)
//
//  Le VRAI background.js dans un vm (scripts/_fond-vm.cjs). La page de Vinted est un FAUX formulaire (`__vrmFormulaire`,
//  l'interface de vrm-formulaire.js) branché sur un faux Vinted À ÉTAT (l'ancienne annonce, le brouillon). Données
//  inventées (dépôt public).
//
//  Un service worker TUÉ se joue vraiment : le 1er fond reste bloqué sur un geste (une promesse qui ne revient jamais),
//  puis un 2e fond NEUF part des MÊMES lignes de base, du même stockage du navigateur et du même onglet de travail —
//  exactement ce qu'un Chrome retrouve après la mort du worker. On compte les gestes sur les DEUX fonds.
//
//    K1  tué pendant les champs (après le coffre) — rien d'irréversible : « Reprendre » la refait entière, une fois
//    K2  tué après « Sauvegarder le brouillon » (réponse perdue, rangée par la page) : pas de second brouillon
//    K2b idem, réponse introuvable : « intacte, un brouillon peut-être en trop », aucune nouvelle republication à l'aveugle
//    K3  tué après « Supprimer » : l'ancienne relue (partie), mise en ligne une fois, jamais une seconde suppression
//    K4  tué après « Ajouter » : le brouillon relu (en ligne) ⇒ rien ne repart ; le coffre de la nouvelle est complet
//    K5  « Tout arrêter » entre la suppression et la mise en ligne : visible (« cachée »), Reprendre = une mise en ligne,
//        le N° suit, le coffre de la nouvelle garde photos et description
//    C1  captcha avant le brouillon : « intacte » (pas « fait ») ; Reprendre la relance après la vérification
//    C2  captcha avant la suppression : le brouillon attend ; Reprendre = suppression + mise en ligne
//    F1  403 sur la mise en ligne : pause posée, la paire « cachée » est listée dans le panneau avec SON Reprendre
//    T1  l'onglet de travail ne s'ouvre plus sur l'ancienne : « à finir » (pas « fait ») ; Reprendre finit
//    D1  « Reprendre » touché deux fois : une seule mise en ligne
//    A1  l'atelier retrouve une paire « en cours » après la mort du worker : jamais relancée de zéro, reprise seule de son étape
//    N1  une nouvelle republication d'une annonce pas finie (40 min plus tard, autre Chrome) : refusée, « Reprendre »
//    E1  la base ne reçoit pas la preuve du brouillon : la copie du navigateur la garde, pas de second brouillon
//    O1  l'ordre reste coffre → brouillon → suppression → mise en ligne, « parti » noté avant chaque geste
//  `--prouve` : rouge sur la branche de départ (origin/claude/ext-connexion-panneau) ET par mutation.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { faireFond } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const argBg = (() => { const i = process.argv.indexOf('--bg'); return i > 0 ? process.argv[i + 1] : process.env.BG_SRC || ''; })();
const BG = argBg ? path.resolve(argBg) : path.join(RACINE, 'vinted-sync-extension', 'background.js');
const SILENCE = !!process.env.SILENCE;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; if (!SILENCE) console.log('✅ ' + m); } else { ko++; if (!SILENCE) console.log('❌ ' + m + (d ? '  → ' + String(d).slice(0, 500) : '')); } };
const copie = (x) => JSON.parse(JSON.stringify(x));
const UID = '111', ID = '9101', DRAFT = 88001;
const MODELE = JSON.stringify({ item: { id: 9101, title: 'Basket test 42', description: 'Très bon état, boîte', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, brand: 'Marque test', color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } });
const PHOTOS = ['https://images1.vinted.net/t/01_0121e_testAAAA0001/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_testBBBB0002/f800/2.jpeg'];
const CATALOGUE = JSON.stringify({ catalogs: [{ id: 1, title: 'Hommes', catalogs: [{ id: 1234, title: 'Baskets test' }] }] });
const BLOQUE = () => new Promise(() => {});   // le worker meurt pendant ce geste : la réponse ne revient jamais

function lignesDepart() {
  return { main: { capturedAt: new Date().toISOString(), vinted_annonce_numeros: { [ID]: { numero: '41' } } }, vinted_item_details: {}, vrm_vinted_modele: { [ID]: { corps: MODELE, at: new Date().toISOString(), uid: UID } }, vinted_catalogue: { corps: CATALOGUE },
    [`coffre_${UID}_${ID}`]: { id: ID, uid: UID, title: 'Basket test 42', price: 60, desc: 'Très bon état, boîte', photos: PHOTOS } };
}
// Un fond (un service worker) : `monde` = ce qui survit à sa mort (base, stockage, onglets, faux Vinted, session de la page).
function monter(monde, o = {}) {
  const v = monde.v;
  const f = faireFond({ src: BG, lignes: monde.lignes, connecte: UID, store: monde.store, onglets: monde.onglets, cdn: () => ({ status: 200 }), ecritureKO: o.ecritureKO || (() => false),
    vinted: (e) => {
      if (e.methode === 'GET' && new RegExp(`/api/v2/item_upload/items/${ID}$`).test(e.chemin)) return v.ancienne === 'en-ligne' ? { status: 200, body: { item: { id: Number(ID), is_draft: false } } } : { status: 404, body: {} };
      if (e.methode === 'GET' && new RegExp(`/api/v2/item_upload/items/${DRAFT}$`).test(e.chemin)) return v.brouillon ? { status: 200, body: { item: { id: DRAFT, is_draft: v.brouillon !== 'en-ligne' } } } : { status: 404, body: {} };
      return { status: 404, body: {} };
    } });
  f.pas = monde.pas; f.saisis = {};
  f.ctx.__vrmFormulaire = async (etape, d) => {
    monde.pas.push({ f: o.nom || '?', etape, quoi: d && d.quoi });
    if (o.page) { const x = await o.page(etape, d, f, monde); if (x !== undefined) return x; }
    if (etape === 'ouvrirVente' || etape === 'formulairePret') return { ok: true };
    if (etape === 'photos') return { ok: true, n: d.photos.length };
    if (etape === 'champ') { f.saisis[d.quoi] = d; return { ok: true }; }
    if (etape === 'brouillon') { v.brouillon = 'brouillon'; const rep = repBrouillon(f.saisis); monde.sess['b' + ID] = rep; return { ok: true, rep }; }
    if (etape === 'supprimer') { v.ancienne = 'partie'; const rep = { status: 200, ok: true, json: { code: 0 } }; monde.sess['s' + ID] = rep; return { ok: true, rep }; }
    if (etape === 'publier') { v.brouillon = 'en-ligne'; const rep = { status: 200, ok: true, json: { item: { id: DRAFT } } }; monde.sess['p' + DRAFT] = rep; return { ok: true, rep }; }
    if (etape === 'reponse') { const x = monde.sess[String(d && d.cle).replace(/^/, '')]; return x && monde.sessionGardee !== false ? { ok: true, rep: x } : { ok: false, code: 'sans-reponse' }; }
    return { ok: false, code: 'etape' };
  };
  f.ctx.notifierApp = async () => {};
  return f;
}
function repBrouillon(s) {
  const draft = { id: null, title: s.titre && s.titre.valeur, description: s.description && s.description.valeur, price: s.prix && String(s.prix.valeur), catalog_id: s.categorie && s.categorie.id, brand_id: s.marque && s.marque.id, color_ids: s.couleurs && s.couleurs.ids, package_size_id: s.colis && s.colis.id, item_attributes: [{ code: 'size', ids: s.taille ? [s.taille.id] : [] }, { code: 'condition', ids: s.etat ? [s.etat.id] : [] }] };
  return { status: 200, ok: true, json: { draft: { id: DRAFT } }, corps: JSON.stringify({ draft }) };
}
function monde0() { return { lignes: lignesDepart(), store: { __commeBleamDefaut: true }, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], v: { ancienne: 'en-ligne', brouillon: null }, pas: [], sess: {} }; }
const recreer = (f, x = {}) => f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: UID, id: ID, num: '41', confirme: true, ...x }).catch((e) => ({ erreur: String(e && e.stack || e) }));
const reprendre = (f, x = {}) => f.ctx.reprendreRepub({ cmd: 'reprendreRepub', uid: UID, id: ID, num: '41', confirme: true, ...x }).catch((e) => ({ erreur: String(e && e.stack || e) }));
const vb = (m) => (m.lignes[`coffre_${UID}_${ID}`] || {}).versBrouillon || {};
const n = (m, e, fond) => m.pas.filter((p) => p.etape === e && (!fond || p.f === fond)).length;
// Il a fait la vérification sur vinted.fr (l'arrêt captcha et la couche de sécurité levés, comme SA reprise le fait).
const leverVerification = (m) => {
  for (const k of ['vrmCaptcha', 'vrmPauseVinted', 'vrmPrudence']) delete m.store[k];
  const t = Date.now(); m.store.vrmSecu = { presence: { vinted: t, vestiaire: t, leboncoin: t } };
  for (const k of Object.keys(m.lignes)) if (/^actions_compte_/.test(k) && m.lignes[k] && typeof m.lignes[k] === 'object') { delete m.lignes[k].captcha; delete m.lignes[k].arret; }   // le carnet partagé du compte aussi
};
const attendre = async (cond, ms = 20000) => { const fin = Date.now() + ms; while (!cond()) { if (Date.now() > fin) return false; await new Promise((r) => setTimeout(r, 5)); } return true; };
// Le 1er fond meurt pendant `etape` (après l'avoir faite, si `apres`) : on attend qu'il y soit, puis on garde le monde.
async function tuerPendant(etape, { apres = true, quoi } = {}) {
  const m = monde0();
  const f1 = monter(m, { nom: 'f1', page: (e, d, f, mm) => {
    if (e !== etape || (quoi && d.quoi !== quoi)) return undefined;
    if (apres) { if (e === 'brouillon') { mm.v.brouillon = 'brouillon'; mm.sess['b' + ID] = repBrouillon(f.saisis); } if (e === 'supprimer') mm.v.ancienne = 'partie'; if (e === 'publier') mm.v.brouillon = 'en-ligne'; }
    return BLOQUE();
  } });
  recreer(f1);
  const vu = await attendre(() => m.pas.some((p) => p.etape === etape && (!quoi || p.quoi === quoi)));
  await new Promise((r) => setTimeout(r, 30));
  // Ce qui survit : la base, le stockage du navigateur, les onglets (l'onglet de travail reste ouvert), Vinted, la session de la page.
  return { m: { lignes: m.lignes, store: m.store, onglets: m.onglets, v: m.v, pas: m.pas, sess: m.sess }, vu };
}

async function auditer() {
  // O1 — le chemin normal : l'ordre, « parti » noté puis effacé par sa preuve, le coffre de la nouvelle complet.
  { const m = monde0(); const f = monter(m, { nom: 'f1' }); const r = await recreer(f);
    const e = vb(m).etapes || {}; const t = (x) => Date.parse(x || '');
    const nouv = m.lignes[`coffre_${UID}_${DRAFT}`] || {};
    dit(r && r.etape === 'fait' && vb(m).suivi === 2 && !vb(m).envoi && t(e.coffre) <= t(e.brouillon) && t(e.brouillon) <= t(e.supprimee) && t(e.supprimee) <= t(e.enLigne)
      && m.pas.map((p) => p.etape).filter((x) => ['brouillon', 'supprimer', 'publier'].includes(x)).join('>') === 'brouillon>supprimer>publier', 'O1 — coffre → brouillon → suppression → mise en ligne ; « parti » effacé par chaque preuve', JSON.stringify({ r: r && (r.etape || r.code), vb: vb(m) }).slice(0, 400));
    const jl = ((m.store.vrmRepubJournal || {})[`${UID}_${ID}`]) || {};
    dit(jl.run === vb(m).at && jl.draftId === String(DRAFT) && jl.supprime === true && jl.nouvelId === String(DRAFT) && !jl.envoi, 'O2 — la copie du navigateur suit le même passage (brouillon, suppression, en ligne)', JSON.stringify(jl));
    dit(Array.isArray(nouv.photos) && nouv.photos.length === 2 && /Très bon état/.test(nouv.desc || ''), 'O3 — le coffre de la NOUVELLE annonce garde ses 2 photos et sa description', JSON.stringify(nouv).slice(0, 300)); }

  // K1 — tué pendant les champs : rien d'irréversible ; Reprendre (de l'atelier) la refait entière, une seule fois.
  { const { m, vu } = await tuerPendant('champ', { quoi: 'titre', apres: false });
    const f2 = monter(m, { nom: 'f2' });
    const r = await reprendre(f2, { relancer: true });
    dit(vu && r && r.etape === 'fait' && n(m, 'brouillon') === 1 && n(m, 'supprimer') === 1 && n(m, 'publier') === 1 && vb(m).etat === 'fait' && m.v.brouillon === 'en-ligne', 'K1 — tué pendant les champs ⇒ « Reprendre » la refait entière : 1 brouillon, 1 suppression, 1 mise en ligne', JSON.stringify({ r: r && (r.etape || r.code || r.erreur), raison: r && r.raison, b: n(m, 'brouillon'), s: n(m, 'supprimer'), p: n(m, 'publier') })); }

  // K2 — tué après le brouillon : la réponse rangée par la page est relue, PAS de second brouillon.
  { const { m, vu } = await tuerPendant('brouillon');
    const f2 = monter(m, { nom: 'f2' });
    const r = await reprendre(f2);
    dit(vu && r && r.etape === 'fait' && n(m, 'brouillon') === 1 && n(m, 'supprimer') === 1 && n(m, 'publier') === 1 && String(vb(m).draftId) === String(DRAFT), 'K2 — tué après « Sauvegarder le brouillon » ⇒ la réponse rangée par la page est relue : aucun second brouillon, puis suppression et mise en ligne', JSON.stringify({ r: r && (r.etape || r.code || r.erreur), raison: r && r.raison, b: n(m, 'brouillon'), s: n(m, 'supprimer'), p: n(m, 'publier'), vb: vb(m) }).slice(0, 500)); }

  // K2b — même chose, la réponse introuvable : jamais un second brouillon à l'aveugle, l'ancienne intacte, c'est dit.
  { const { m, vu } = await tuerPendant('brouillon'); m.sessionGardee = false;
    // 40 min plus tard, depuis un autre Chrome (aucun verrou local) : une NOUVELLE republication ne part pas.
    const ilYa = new Date(Date.now() - 40 * 60000).toISOString(); const c = m.lignes[`coffre_${UID}_${ID}`]; c.versBrouillon.at = ilYa; c.versBrouillon.majAt = ilYa;
    const autre = { ...m, store: { __commeBleamDefaut: true } };
    const fA = monter(autre, { nom: 'fA' }); const rN = await recreer(fA);
    dit(vu && rN && rN.accepte === false && rN.code === 'a-reprendre' && n(m, 'brouillon') === 1, 'K2b — brouillon parti sans réponse, 40 min plus tard depuis un autre Chrome : une nouvelle republication est REFUSÉE (« Reprendre »), aucun second brouillon', JSON.stringify({ r: rN && (rN.code || rN.etape), raison: rN && rN.raison, b: n(m, 'brouillon') }));
    const f2 = monter(m, { nom: 'f2' }); const r = await reprendre(f2);
    dit(r && r.etape === 'intacte' && r.peutExister === true && n(m, 'brouillon') === 1 && n(m, 'supprimer') === 0 && m.v.ancienne === 'en-ligne' && vb(m).intacte === true, 'K2b — réponse introuvable ⇒ « intacte, un brouillon est peut-être en trop » : rien supprimé, rien recréé', JSON.stringify({ r: r && (r.etape || r.code || r.erreur), raison: r && r.raison, vb: vb(m) }).slice(0, 400)); }

  // K3 — tué après « Supprimer » (réponse perdue) : l'ancienne relue (partie), mise en ligne une fois.
  { const { m, vu } = await tuerPendant('supprimer');
    // le verrou local a expiré (navigateur rouvert le lendemain) : la preuve vient de Vinted, pas d'un minuteur.
    delete m.store.vrmRecreerEnCours;
    const f2 = monter(m, { nom: 'f2' }); const r = await reprendre(f2);
    dit(vu && r && r.etape === 'fait' && n(m, 'brouillon') === 1 && n(m, 'supprimer') === 1 && n(m, 'publier') === 1 && vb(m).supprime === true, 'K3 — tué après « Supprimer » ⇒ l’ancienne relue (partie), aucune seconde suppression, une mise en ligne', JSON.stringify({ r: r && (r.etape || r.code || r.erreur), raison: r && r.raison, s: n(m, 'supprimer'), p: n(m, 'publier') })); }

  // K4 — tué après « Ajouter » : le brouillon relu est en ligne ⇒ rien ne repart ; le coffre de la nouvelle est écrit, complet.
  { const { m, vu } = await tuerPendant('publier');
    delete m.store.vrmRecreerEnCours;   // le verrou de 30 min a expiré (le lendemain, ou un autre Chrome)
    const f2 = monter(m, { nom: 'f2' }); const r = await reprendre(f2);
    const nouv = m.lignes[`coffre_${UID}_${DRAFT}`] || {};
    dit(vu && r && r.etape === 'fait' && n(m, 'publier') === 1 && n(m, 'supprimer') === 1 && vb(m).etat === 'fait' && String(vb(m).nouvelId) === String(DRAFT), 'K4 — tué après « Ajouter » ⇒ le brouillon relu chez Vinted (en ligne) : aucune seconde mise en ligne', JSON.stringify({ r: r && (r.etape || r.code || r.erreur), raison: r && r.raison, p: n(m, 'publier'), vb: vb(m) }).slice(0, 400));
    dit(Array.isArray(nouv.photos) && nouv.photos.length === 2 && /Très bon état/.test(nouv.desc || '') && nouv.recreeDe === ID, 'K4b — le coffre de la nouvelle (photos, description, « recréée de ») est écrit même si le worker est mort avant', JSON.stringify(nouv).slice(0, 300)); }

  // K5 — « Tout arrêter » entre la suppression et la mise en ligne : la paire est « cachée », listée, et Reprendre la remet en ligne.
  { const m = monde0();
    const f1 = monter(m, { nom: 'f1', page: (e, d, f, mm) => { if (e === 'supprimer') { mm.v.ancienne = 'partie'; mm.store.vrmToutArrete = { on: true, at: Date.now() }; return { ok: true, rep: { status: 200, ok: true, json: { code: 0 } } }; } return undefined; } });
    const r1 = await recreer(f1);
    const ev = f1.ctx.etatRepub ? f1.ctx.etatRepub(vb(m)) : null;
    dit(r1 && r1.refaire === true && n(m, 'publier') === 0 && ev && ev.etat === 'arretee' && ev.cachee === true && ev.derniere === 'supprimee' && ev.geste === 'reprendre', 'K5 — « Tout arrêter » après la suppression ⇒ arrêtée après « supprimée », dite CACHÉE, geste « Reprendre »', JSON.stringify({ r1: r1 && (r1.etape || r1.code), ev }));
    delete m.store.vrmToutArrete;
    const f2 = monter(m, { nom: 'f2' });
    const l = f2.ctx.repubsAFinir ? await f2.ctx.repubsAFinir(UID) : null;
    dit(Array.isArray(l) && l.length === 1 && l[0].id === ID && l[0].cachee === true && l[0].geste === 'reprendre' && l[0].derniere === 'supprimee', 'K5b — le panneau la liste dans « À finir » (cachée, arrêtée après la suppression)', JSON.stringify(l));
    const r = await reprendre(f2);
    const nouv = m.lignes[`coffre_${UID}_${DRAFT}`] || {};
    dit(r && r.etape === 'fait' && n(m, 'brouillon') === 1 && n(m, 'supprimer') === 1 && n(m, 'publier') === 1 && Array.isArray(nouv.photos) && nouv.photos.length === 2 && /Très bon état/.test(nouv.desc || ''), 'K5c — Reprendre = UNE mise en ligne (rien refait) ; le coffre de la nouvelle garde photos et description', JSON.stringify({ r: r && (r.etape || r.code || r.erreur), raison: r && r.raison, p: n(m, 'publier'), nouv: nouv }).slice(0, 400));
    }

  // C1 — captcha avant le brouillon : « intacte » (jamais « fait »), Reprendre la relance entière après la vérification.
  { const m = monde0(); let captcha = true;
    const f1 = monter(m, { nom: 'f1', page: (e) => (e === 'brouillon' && captcha ? { ok: false, code: 'captcha' } : undefined) });
    const r1 = await recreer(f1);
    dit(r1 && r1.code === 'verification' && vb(m).etat === 'fait' && vb(m).intacte === true && n(m, 'supprimer') === 0, 'C1 — captcha avant le brouillon ⇒ la paire est « intacte » (rien n’a bougé), pas « déjà faite »', JSON.stringify({ r1: r1 && r1.code, vb: vb(m) }).slice(0, 300));
    captcha = false; leverVerification(m);
    const f2 = monter(m, { nom: 'f2' }); const r = await reprendre(f2);
    dit(r && r.etape === 'fait' && n(m, 'brouillon') === 2 && n(m, 'supprimer') === 1 && n(m, 'publier') === 1, 'C1b — « Reprendre » après la vérification ⇒ la paire est refaite et va au bout (pas « déjà fait »)', JSON.stringify({ r: r && (r.etape || r.code || r.erreur), raison: r && r.raison })); }

  // C2 — captcha avant la suppression : le brouillon attend ; Reprendre = suppression + mise en ligne (aucun second brouillon).
  { const m = monde0(); let captcha = true;
    const f1 = monter(m, { nom: 'f1', page: (e) => (e === 'supprimer' && captcha ? { ok: false, code: 'captcha' } : undefined) });
    await recreer(f1);
    captcha = false; leverVerification(m);
    const f2 = monter(m, { nom: 'f2' }); const r = await reprendre(f2);
    dit(r && r.etape === 'fait' && n(m, 'brouillon') === 1 && n(m, 'supprimer') === 2 && n(m, 'publier') === 1 && m.v.ancienne === 'partie', 'C2 — captcha avant la suppression ⇒ Reprendre : la suppression puis la mise en ligne, sur le brouillon EXISTANT', JSON.stringify({ r: r && (r.etape || r.code || r.erreur), raison: r && r.raison, b: n(m, 'brouillon') })); }

  // F1 — 403 sur la mise en ligne : la pause est posée ; la paire (cachée) reste listée avec SON « Reprendre ».
  { const m = monde0();
    const f1 = monter(m, { nom: 'f1', page: (e) => (e === 'publier' ? { ok: true, rep: { status: 403, ok: false, json: {} } } : undefined) });
    const r1 = await recreer(f1);
    const l = f1.ctx.repubsAFinir ? await f1.ctx.repubsAFinir(UID) : null;
    dit(r1 && n(m, 'publier') === 1 && m.store.vrmPauseVinted && Array.isArray(l) && l.length === 1 && l[0].cachee === true && l[0].derniere === 'supprimee', 'F1 — 403 sur « Ajouter » ⇒ pause de Vinted posée, la paire cachée listée dans « À finir »', JSON.stringify({ r1: r1 && (r1.etape || r1.code), l })); }

  // T1 — l'onglet de travail ne s'ouvre plus sur l'ancienne (après le brouillon) : « à finir », et Reprendre finit.
  { const m = monde0(); let casse = true;
    const f1 = monter(m, { nom: 'f1' });
    const upd = f1.ctx.chrome.tabs.update;
    f1.ctx.chrome.tabs.update = async (id, o) => { if (casse && o && new RegExp(`/items/${ID}$`).test(String(o.url || ''))) throw new Error('No tab'); return upd(id, o); };
    await recreer(f1);
    casse = false;
    const f2 = monter(m, { nom: 'f2' }); const r = await reprendre(f2);
    dit(vb(m).etat === 'fait' && r && r.etape === 'fait' && n(m, 'brouillon') === 1 && n(m, 'supprimer') === 1 && n(m, 'publier') === 1, 'T1 — onglet perdu avant la suppression ⇒ « à finir » (pas « fait ») ; Reprendre : suppression + mise en ligne du brouillon existant', JSON.stringify({ r: r && (r.etape || r.code || r.erreur), raison: r && r.raison, s: n(m, 'supprimer'), p: n(m, 'publier') })); }

  // D1 — « Reprendre » touché deux fois : une seule mise en ligne.
  { const m = monde0();
    const f1 = monter(m, { nom: 'f1', page: (e, d, f, mm) => { if (e === 'supprimer') { mm.v.ancienne = 'partie'; mm.store.vrmToutArrete = { on: true, at: Date.now() }; return { ok: true, rep: { status: 200, ok: true, json: { code: 0 } } }; } return undefined; } });
    await recreer(f1); delete m.store.vrmToutArrete; delete m.store.vrmRecreerEnCours;
    const f2 = monter(m, { nom: 'f2' });
    const [ra, rb] = await Promise.all([reprendre(f2), reprendre(f2)]);
    dit(n(m, 'publier') === 1 && [ra, rb].some((x) => x && x.etape === 'fait' && !x.deja) && [ra, rb].every((x) => x && (x.etape === 'fait' || x.code === 'en-cours')), 'D1 — « Reprendre » touché deux fois ⇒ une seule mise en ligne (l’autre attend ou trouve « déjà fait »)', JSON.stringify({ ra: ra && (ra.etape || ra.code), rb: rb && (rb.etape || rb.code), p: n(m, 'publier') })); }

  // A1 — l'atelier retrouve une paire « en cours » après la mort du worker : AUCUN geste à ce tour, elle attend quelques secondes et repart de
  //      son étape prouvée (31 déc., <serie-tient-regle> : avant, la série entière s'arrêtait) ; jamais relancée de zéro.
  { const { m, vu } = await tuerPendant('supprimer');
    m.store.vrmAtelierRepub = { v: 1, uid: UID, ids: [ID, '9202'], i: 0, espacement: { mode: 'fixe', min: 1, max: 1 }, photo: null, lettre: false, reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now() - 60000, paires: { [ID]: { etape: 'cours', at: Date.now() - 60000 } } };
    delete m.store.vrmRecreerEnCours;
    const f2 = monter(m, { nom: 'f2' }); const n0 = m.pas.length;
    const t = await f2.ctx.atelierRepubTick(Date.now());
    const p = m.store.vrmAtelierRepub.paires[ID] || {};
    dit(vu && m.pas.length === n0 && p.etape === 'attente' && p.cause === 'interrompue' && p.reprise === true && p.derniere === 'brouillon' && Number(p.du) - Date.now() <= 20000 && m.store.vrmAtelierRepub.etat === 'cours', 'A1 — l’atelier retrouve la paire « en cours » d’un worker mort ⇒ AUCUN geste, elle repart seule dans 5–20 s, depuis « brouillon »', JSON.stringify({ t, p, gestes: m.pas.length - n0 })); }

  // P1/P2 (26 déc., « 0 sur 3, réessayer ça marche pas ») — Vinted en pause AVANT la 1re annonce ⇒ la série attend et repart seule ; « Réessayer » la remet en route.
  { const m = monde0(); const f = monter(m, { nom: 'f1' }); const J = Date.now() + 9 * 60000, n0 = m.pas.length;
    const serie = () => ({ v: 1, uid: UID, ids: [ID, '9202'], i: 0, espacement: { mode: 'fixe', min: 1, max: 1 }, photo: null, reponses: {}, etat: 'cours', prochain: 0, lanceLe: Date.now(), paires: {} });
    m.store.vrmPauseVinted = { jusqua: J, depuis: Date.now(), palier: 0 }; m.store.vrmAtelierRepub = serie();
    const t = await f.ctx.atelierRepubTick(Date.now()); const a = m.store.vrmAtelierRepub;
    dit(a.etat === 'cours' && a.prochain >= J && !a.paires[ID] && m.pas.length === n0, 'P1 — pause de Vinted ⇒ la série ATTEND (aucun geste, rien d’arrêté), reprise après la pause', JSON.stringify({ t, a, gestes: m.pas.length - n0 }));
    m.store.vrmAtelierRepub = Object.assign(serie(), { etat: 'arretee', arret: { id: ID, code: 'pause' }, paires: { [ID]: { etape: 'arret', code: 'pause', derniere: '' } } });
    m.store.vrmRetours = undefined;
    const r = await f.ctx.atelierReprendre({ id: ID, confirme: true }, { tab: { id: 1, url: 'https://www.vinted.fr/' }, id: 'ext' }); const b = m.store.vrmAtelierRepub;
    dit(r && r.ok === true && b.etat === 'cours' && b.prochain >= J && !b.paires[ID] && m.pas.length === n0, 'P2 — « Réessayer » pendant la pause ⇒ remise en route à la fin de la pause, aucun geste avant', JSON.stringify({ r, b })); }

  // N1 — une nouvelle republication d'une annonce dont la précédente s'est arrêtée après la suppression (vieille de 40 min).
  { const m = monde0();
    const f1 = monter(m, { nom: 'f1', page: (e, d, f, mm) => (e === 'publier' ? { ok: true, rep: { status: 422, ok: false, json: { errors: [] } } } : undefined) });
    await recreer(f1);
    const c = m.lignes[`coffre_${UID}_${ID}`]; const ilYa = new Date(Date.now() - 40 * 60000).toISOString(); c.versBrouillon.at = ilYa; c.versBrouillon.majAt = ilYa;
    const autre = { ...m, store: { __commeBleamDefaut: true } };
    const fA = monter(autre, { nom: 'fA' }); const n0 = m.pas.length; const r = await recreer(fA);
    dit(r && r.accepte === false && r.code === 'a-reprendre' && m.pas.length === n0 && /plus visible/.test(String(r.raison || '')), 'N1 — republier à nouveau une annonce restée cachée ⇒ refusé, « Reprendre la remet en ligne », aucun geste', JSON.stringify({ r: r && (r.code || r.etape), raison: r && r.raison })); }

  // E1 — la base ne reçoit pas la preuve du brouillon : la copie du navigateur la garde ; Reprendre ne refait pas de brouillon.
  { const m = monde0(); let ko = false;
    const f1 = monter(m, { nom: 'f1', ecritureKO: (id) => ko && id === `coffre_${UID}_${ID}`, page: (e, d, f, mm) => {
      if (e === 'brouillon') { ko = true; mm.v.brouillon = 'brouillon'; const rep = repBrouillon(f.saisis); mm.sess['b' + ID] = rep; return { ok: true, rep }; }
      if (e === 'supprimer') return BLOQUE();
      return undefined; } });
    recreer(f1);
    await attendre(() => m.pas.some((p) => p.etape === 'supprimer'));
    ko = false; m.sessionGardee = false; delete m.store.vrmRecreerEnCours;
    const f2 = monter(m, { nom: 'f2' }); const r = await reprendre(f2);
    dit(r && r.etape === 'fait' && n(m, 'brouillon') === 1 && n(m, 'publier') === 1, 'E1 — la base n’a pas reçu l’identifiant du brouillon ⇒ la copie du navigateur le garde : aucun second brouillon, mise en ligne une fois', JSON.stringify({ r: r && (r.etape || r.code || r.erreur), raison: r && r.raison, b: n(m, 'brouillon'), p: n(m, 'publier') })); }
}

// G1 — l'app : un refus « a-reprendre » propose « Reprendre », jamais « Réessayer » (src/repubEtapes.js, la règle pure).
async function auditerApp() {
  const src = process.env.REPUB_ETAPES || path.join(RACINE, 'src', 'repubEtapes.js');
  let g = null; try { const m = await import(require('url').pathToFileURL(src).href); g = m.gesteProbleme({ etat: 'echec', code: 'a-reprendre', raison: 'x' }, null, { reprendre: true, reessayer: true }); } catch (e) { g = { erreur: String(e.message) }; }
  dit(g && g.geste === 'reprendre', 'G1 — l’app : « la republication d’avant n’est pas allée au bout » ⇒ le geste est « Reprendre » (pas « Réessayer »)', JSON.stringify(g));
}
// ── --prouve : rouge sur la branche de départ et par mutation ───────────────
const MUTATIONS = [
  ['tick-relance-de-zero', "    if (a.paires[id] && a.paires[id].etape === 'cours') {", "    if (false) {"],
  ['reprise-sans-relire-brouillon', "    const b = await lireAnnonceRepub(acc, draftId);", "    const b = { etat: 'la', brouillon: true, enLigne: false };"],
  ['reprise-sans-reponse-rangee', "      const o = await etapeFormulaireBrute(acc, tab, 'reponse', { cle: 'b' + id });", "      const o = null;"],
  ['envoi-pas-note', "  if (!(await noterEnvoi(uid, id, 'brouillon'))) {", "  if (false) {"],
  ['intacte-dite-faite', "  const intacte = (cause) => (c.dejaSupprimee ? marquer('a-refaire', { cause, envoi: null }) : marquer('fait', { cause, intacte: true, envoi: null }));", "  const intacte = (cause) => marquer('fait', { cause });"],
  ['nouvelle-sans-blocage', "    if (ev.bloque && msg.dupliquer !== true) {", "    if (false) {"],
  // TROIS défenses contre le double toucher : le verrou de la reprise, le coffre relu dans la file, le brouillon relu chez
  // Vinted — chacune seule suffit (mesuré : en retirer deux laisse D1 vert) ; les trois retirées ⇒ rouge.
  ['reprise-double', "    if (_reprisesEnVol.has(cle)) {", "    if (false) {", "    if (e0.etat === 'en-ligne' || e0.etat === 'brouillon' || e0.etat === 'finie') { noterDiag('reprise_deja_faite');", "    if (false) { noterDiag('reprise_deja_faite');", "    const b = await lireAnnonceRepub(acc, draftId);", "    const b = { etat: 'la', brouillon: true, enLigne: false };"],
  ['coffre-relu-avant-file', "    const lu = await lireCoffreFrais(uid, id);", "    const lu = { vb: vb0, sauve: {} };"],
  ['journal-local-ignore', "function vbAvecJournalLu(vb, jl) {\n  if (!vb || typeof vb !== 'object') return vb || null;", "function vbAvecJournalLu(vb, jl) {\n  return vb || null;"],
  ['arret-avant-supp-fait', "{ await marquer('brouillon-range', { draftId, supprime: false, cause: 'suppression-pas-partie', envoi: null });", "{ await marquer('fait', { draftId, supprime: false, cause: 'suppression-pas-partie' });"],
  ['coffre-nouvelle-vide', "  const urlsR = photosUniques([Array.isArray(sauve.photos) ? sauve.photos : []], 20).urls;", "  const urlsR = [];"],
];
function lancerSur(src) { const r = cp.spawnSync(process.execPath, [__filename, '--bg', src], { env: { ...process.env, SILENCE: '1' }, encoding: 'utf8', timeout: 900000 }); return r.status; }
function prouver() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'repub-sans-risque-'));
  let bien = true;
  for (const ref of ['origin/claude/ext-connexion-panneau', 'origin/main']) {
    const avant = path.join(tmp, ref.replace(/\W/g, '_') + '.js');
    try { fs.writeFileSync(avant, cp.execSync(`git show ${ref}:vinted-sync-extension/background.js`, { cwd: RACINE, maxBuffer: 64 << 20 })); const s = lancerSur(avant); console.log(`${s !== 0 ? '✅' : '❌'} ${ref} ⇒ ${s !== 0 ? 'rouge' : 'VERT (le contrôle ne prouve rien)'}`); if (s === 0) bien = false; } catch (e) { console.log(`⚠️ ${ref} illisible : ${e.message}`); }
  }
  const src = fs.readFileSync(BG, 'utf8');
  for (const [nom, ...paires] of MUTATIONS) {
    let mut = src, manque = false;
    for (let k = 0; k < paires.length; k += 2) { if (!mut.includes(paires[k])) { manque = true; break; } mut = mut.replace(paires[k], paires[k + 1]); }
    if (manque) { console.log(`❌ mutation ${nom} : motif introuvable`); bien = false; continue; }
    const p = path.join(tmp, nom + '.js'); fs.writeFileSync(p, mut);
    const s = lancerSur(p); console.log(`${s !== 0 ? '✅' : '❌'} mutation ${nom} ⇒ ${s !== 0 ? 'rouge' : 'VERT'}`); if (s === 0) bien = false;
  }
  process.exit(bien ? 0 : 1);
}
(async () => {
  await auditer(); await auditerApp();
  console.log(`\n${ko ? '❌' : '✅'} audit-republier-sans-risque : ${ok} verts, ${ko} rouge(s)`);
  if (process.argv.includes('--prouve')) { if (ko) process.exit(1); return prouver(); }
  process.exit(ko ? 1 : 0);
})();
