#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  VESTIAIRE COMME VINTED (11 déc., lot vestiaire-egalite-11dec, ext. 5.610.0)
//  node scripts/audit-vestiaire-egalite.cjs               (le contrôle)
//  node scripts/audit-vestiaire-egalite.cjs --mutations   (chaque règle réaffaiblie ⇒ rouge)
//  VRM_RACINE=<arbre> node …/audit-vestiaire-egalite.cjs  (le contrôle sur un AUTRE arbre : le code d'avant, §6.1)
//
//  Julien (11 déc.) : « Vestiaire Collective doit être traité comme Vinted et les autres sites ». Exigé :
//   A  LE N° D'UNE ANNONCE VESTIAIRE (src/numerosVestiaire.js, exécuté) : le filigrane d'un dossier du studio ⇒ le N° de
//      CE dossier ; pas encore lue alors qu'un dossier filigrané l'attend ⇒ rien à ce passage ; lue sans filigrane ⇒ N°
//      neuf (`prochainLibre` d'App.jsx, le VRAI) ; une identité (référence VRM-n°, lien) GARDE son N° ; 50 annonces au même
//      titre ⇒ jamais par titre ; un N° n'est JAMAIS réattribué (ni du pool, ni d'un dossier retiré) ; le N° d'un dossier
//      déjà porté par une AUTRE annonce Vestiaire présente ⇒ rien ;
//   B  App.jsx : `numeroterVestiaire` lit `photo_marque_vc` et ne donne un N° neuf qu'aux annonces que la règle dit neuves ;
//   C  LE N° SUR LES PAGES VESTIAIRE (le VRAI background.js dans un vm, `infosVcPage`) : seulement les articles du compte
//      DE L'ONGLET, par l'identifiant du produit, prix mini compris ; pas su ⇒ rien ; aucune requête vers Vestiaire ;
//      vc-infos.js déclaré sur vestiairecollective.com, lecture seule (aucun clic, aucune requête) ;
//   D  LES OFFRES (la copie de la règle EXÉCUTÉE par le fond, `oasDecision`) : tout éteint par défaut ; une offre sous le
//      prix mini n'est JAMAIS acceptée ; sans prix mini, jamais acceptée ; la contre-offre Vestiaire reçoit le plancher ;
//   E  LE TAMPON : le bordereau Vestiaire passe par LA fonction de Vinted (`annotateAndDownloadBordereau`) avec SON N°.
//  Données INVENTÉES (dépôt public). Un audit ne meurt pas, il rapporte (`essaie`).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const RACINE = process.env.VRM_RACINE ? path.resolve(process.env.VRM_RACINE) : path.join(__dirname, '..');
process.env.VRM_RACINE_SOURCE = RACINE;
const args = process.argv.slice(2);
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice('--mutation='.length);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d != null && d !== '' && !c ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { return await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); return undefined; } };
const lire = (rel) => { const p = path.join(RACINE, rel); return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : ''; };
// App.jsx découpé : son texte complet (App.jsx + src/ecrans/*.jsx), comme les autres audits.
const texteApp = () => { let s = lire('src/App.jsx'); const d = path.join(RACINE, 'src', 'ecrans'); if (fs.existsSync(d)) for (const f of fs.readdirSync(d).sort()) if (/\.jsx?$/.test(f)) s += '\n' + fs.readFileSync(path.join(d, f), 'utf8'); return s; };

// ── LES MUTATIONS : chacune réaffaiblit UNE règle ────────────────────────────
const rem = (s, a, b, n) => { if (!s.includes(a)) throw new Error('mutation ' + n + ' : ancre introuvable'); return s.split(a).join(b); };
const MUTATIONS = {
  // Le filigrane n'est plus lu : l'annonce du dossier reçoit un N° neuf.
  'filigrane-ignore': { mod: (s) => rem(s, "    if (mid != null) article = registre.get(mid) || null;", "    if (mid != null) article = null;", 'filigrane-ignore') },
  // On n'attend plus la lecture : N° neuf tout de suite, même si un dossier filigrané l'attend.
  'sans-attente': { mod: (s) => rem(s, "    (attend ? out.attendre : out.neufs).push(id);", "    out.neufs.push(id);", 'sans-attente') },
  // Le N° d'un dossier déjà porté par une autre annonce présente est redonné (deux présentes sous un N°).
  'conflit-ignore': { mod: (s) => rem(s, "if (porteur != null && String(porteur) !== id)", "if (false)", 'conflit-ignore') },
  // Un filigrane d'un dossier RETIRÉ redonne son N°.
  'retiree-redonne': { reco: (s) => rem(s, "if (!f || !f.marquees || f.retireeAt ||", "if (!f || !f.marquees ||", 'retiree-redonne') },
  // App.jsx : les annonces « à attendre » reçoivent un N° neuf quand même.
  'app-tous-neufs': { app: (s) => rem(s, "attribuerNumerosVc({ ids: fil.neufs, auto: autoFil,", "attribuerNumerosVc({ ids, auto: autoFil,", 'app-tous-neufs') },
  // Le fond rend le N° d'un article d'un AUTRE compte Vestiaire.
  'fond-autre-compte': { bg: (s) => rem(s, "    if (!aLui) continue;\n    const num = numeroAnnonceVc(", "    const num = numeroAnnonceVc(", 'fond-autre-compte') },
  // Une lecture ratée de la base est prise pour « aucun N° » au lieu de « pas su ».
  'fond-pas-su': { bg: (s) => rem(s, "  if (!Array.isArray(la) || !Array.isArray(lv) || !m) return { ok: false };", "  if (!Array.isArray(la) || !Array.isArray(lv) || !m) return { ok: true, portee: 'compte', infos: {} };", 'fond-pas-su') },
  // La référence rangée (« 44 », sans « VRM- ») n'est plus reconnue : plancher et plaque perdus (le défaut d'avant).
  'ref-forme-ancienne': { bg: (s) => rem(s, "const r = /^(?:VRM-?)?([A-Z]{0,3}\\d{1,6})$/i.exec(", "const r = /^VRM-?([A-Z]?\\d{1,6})$/i.exec(", 'ref-forme-ancienne') },
  // Le moteur d'offres s'allume par défaut.
  'offres-allume': { bg: (s) => rem(s, "    accepter: { actif: a.actif === true,", "    accepter: { actif: a.actif !== false,", 'offres-allume') },
  // Une offre sous le prix mini est acceptée (le seuil oublie le plancher).
  'offres-sous-mini': { bg: (s) => rem(s, "    const seuil = Math.max(pl, Math.ceil(p * (100 - R.accepter.pct) / 100));", "    const seuil = Math.ceil(p * (100 - R.accepter.pct) / 100);", 'offres-sous-mini') },
  // Le bordereau Vestiaire n'est plus tamponné de SON N°.
  'tampon-sans-num': { app: (s) => rem(s, "annotateAndDownloadBordereau(num||'',titre||'',bytes,null,{avantOuverture:verifier,site:'vestiaire'})", "annotateAndDownloadBordereau('',titre||'',bytes,null,{avantOuverture:verifier,site:'vestiaire'})", 'tampon-sans-num') },
  // La page Vestiaire clique (l'extension n'est plus en lecture seule).
  // (F) La personne d'une conversation est prise même quand la clé désigne un AUTRE article.
  'conv-pid-ignore': { ach: (s) => rem(s, "  if (p && p !== m[2]) return '';", "", 'conv-pid-ignore') },
  // (F) L'image « pas de photo » de Vestiaire passe pour une photo (au lieu des initiales).
  'avatar-manquant': { ach: (s) => rem(s, " && !/missing_avatar|default_avatar|avatar_default/i.test(txt(p.photo))", "", 'avatar-manquant') },
  // (F) La frise rend le compte LUI-MÊME comme acheteur.
  'frise-moi': { inj: (s) => rem(s, "if (!/^\\d{3,12}$/.test(id) || (moiId && id === String(moiId)) || (tp && tp !== String(pid))) return '';", "if (!/^\\d{3,12}$/.test(id)) return '';", 'frise-moi') },
  // (F) Le fond range une photo venue d'un autre hôte.
  'personnes-hote': { bg: (s) => rem(s, "const photo = ph === '' ? '' : ph && /^https:\\/\\/images\\.vestiairecollective\\.com\\/(?:[\\w=,.%-]{1,60}\\/){0,6}profil\\/[\\w.-]{1,120}$/i.test(ph) ? ph : null;\n    const ps = x && typeof x.pseudo", "const photo = ph === '' ? '' : ph && /^https:\\/\\//i.test(ph) ? ph : null;\n    const ps = x && typeof x.pseudo", 'personnes-hote') },
  // (F) Une lecture ratée de `vc_personnes` écrit quand même (elle effacerait les personnes déjà rangées).
  'personnes-lecture-ko': { bg: (s) => rem(s, "    const rows = await sbGet('app_data?id=eq.vc_personnes&select=data');\n    if (rows === null) return false;", "    const rows = await sbGet('app_data?id=eq.vc_personnes&select=data');", 'personnes-lecture-ko') },
  // (G) La rangée « à envoyer » d'une vente Vestiaire perd la photo de SON article.
  'photo-vente-perdue': { app: (s) => rem(s, "e.__autre === 'lbc' ? photoArticle(o) : (v.photo || null);", "e.__autre === 'lbc' ? photoArticle(o) : null;", 'photo-vente-perdue') },
  // (G) La règle des colis Vestiaire ne porte plus la photo de la vente.
  'photo-regle-perdue': { regle: (s) => rem(s, "photo: typeof v.photo === 'string' ? v.photo : ''", "photo: ''", 'photo-regle-perdue') },
  'page-clique': { infos: (s) => rem(s, "  const bientot = () =>", "  try { document.querySelector('button') && document.querySelector('button').click(); } catch (_) {}\n  const bientot = () =>", 'page-clique') },
};
if (args.includes('--mutations')) {
  let tuees = 0; const n = Object.keys(MUTATIONS).length;
  for (const nom of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8', env: process.env });
    const rouge = r.status !== 0; if (rouge) tuees++;
    console.log((rouge ? '✅ tuée    ' : '❌ SURVIT  ') + nom + (rouge ? '' : '\n' + String(r.stdout).split('\n').slice(-5).join('\n')));
  }
  console.log(`\n${tuees === n ? '✅' : '❌'} mutations : ${tuees}/${n} tuées`);
  process.exit(tuees === n ? 0 : 1);
}
const M = MUTATION ? MUTATIONS[MUTATION] : null;
if (MUTATION && !M) { console.log('mutation inconnue : ' + MUTATION); process.exit(2); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-vc-egal-'));
process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
// Un module ESM copié (mutation éventuelle), ses imports relatifs vers l'arbre (ou vers une copie mutée).
const charger = async (rel, nom, transforme, remplacements = {}) => {
  const src = path.join(RACINE, rel);
  let s = fs.readFileSync(src, 'utf8');
  if (transforme) s = transforme(s);
  s = s.replace(/from '(\.\.?\/[^']+)'/g, (_, f) => { const abs = path.join(path.dirname(src), f); return `from '${remplacements[abs] || pathToFileURL(abs).href}'`; });
  const f = path.join(tmp, nom + '.mjs'); fs.writeFileSync(f, s);
  return import(pathToFileURL(f).href);
};

(async () => {
  const APP = M && M.app ? M.app(texteApp()) : texteApp();
  const BG0 = lire('vinted-sync-extension/background.js');
  const BG = M && M.bg ? M.bg(BG0) : BG0;
  const { cleNum } = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'numerotation.js')).href);

  // ── A. LA RÈGLE DU N° ───────────────────────────────────────────────────────
  console.log('A. Le N° d’une annonce Vestiaire : identité, filigrane, sinon neuf');
  let recoUrl = null;
  if (M && M.reco) { const r = await essaie('copie de reconnaissance', () => charger('src/atelier/reconnaissance.js', 'reco', M.reco)); if (r) recoUrl = pathToFileURL(path.join(tmp, 'reco.mjs')).href; }
  const mod = await essaie('src/numerosVestiaire.js chargé', () => charger('src/numerosVestiaire.js', 'num', M && M.mod, recoUrl ? { [path.join(RACINE, 'src', 'atelier', 'reconnaissance.js')]: recoUrl } : {}));
  const regle = await essaie('règle Vestiaire chargée', () => charger('api/_lib/vestiaire-regle.js', 'regle'));
  const prochainLibre = await essaie('prochainLibre extrait d’App.jsx', () => {
    const x = /const prochainLibre = \(prisInt, prisCles, pref\) => \{[\s\S]*?\n\};/.exec(APP);
    if (!x) throw new Error('prochainLibre introuvable');
    return vm.runInNewContext(x[0] + '\n;prochainLibre', {});
  });
  const fil = mod && typeof mod.numerosParFiligraneVc === 'function' ? mod.numerosParFiligraneVc : null;
  dit(!!fil, 'A0 la règle `numerosParFiligraneVc` existe (src/numerosVestiaire.js)');
  if (mod && fil && regle && prochainLibre) {
    const t = Date.now(), h = (n) => new Date(t - n * 3600e3).toISOString();
    const FICHES = {
      f37: { id: 'f37', numero: '37', marquees: true, marqueId: 4242, creeAt: h(30), registre: [] },
      f38: { id: 'f38', numero: '38', marquees: true, marqueId: 4243, creeAt: h(30), registre: [] },
      f39: { id: 'f39', numero: '39', marquees: true, marqueId: 4244, creeAt: h(30), retireeAt: h(2) },   // dossier RETIRÉ
    };
    const POOL = [1, 2, 3, 4, 5, 12, 37, 38, 39];
    // Une passe COMPLÈTE comme App.jsx : identité d'abord (`produitsANumeroter`), puis le filigrane, puis les N° neufs.
    const passe = ({ items, marques, sans, fiches = FICHES, auto = {}, portes = new Map(), maintenant = t }) => {
      const ids = mod.produitsANumeroter({ items, ventes: {}, liens: {}, auto, cleNum, etatRetiree: () => false, venteAnnulee: regle.vcVenteAnnulee });
      const f = fil({ ids, marques, sans, fiches, dateDe: (id) => items[id] && (items[id].misEnLigne || items[id].vueDepuis), portesVc: portes, cleNum, maintenant });
      const pris = new Set(), prisK = new Set();
      const add = (v) => { const c = cleNum(v); if (!c) return; prisK.add(c); if (/^\d+$/.test(c)) pris.add(Number(c)); };
      POOL.forEach(add); Object.values(fiches).forEach((x) => add(x && x.numero)); Object.values(mod.carteNumerosVc(auto)).forEach(add);
      for (const it of Object.values(items)) if (it && it.ref) add(it.ref);
      const autoFil = { ...auto }; for (const x of f.filigrane) autoFil[x.id] = { numero: String(x.numero), par: 'filigrane', fiche: x.fiche };
      const r = mod.attribuerNumerosVc({ ids: f.neufs, auto: autoFil, pris, prisCles: prisK, pref: '', prochainLibre, cleNum });
      return { ids, f, carte: mod.carteNumerosVc(r.auto), nouveaux: r.nouveaux };
    };
    const TITRE = 'Baskets en cuir blanc inventées';
    const it = (o = {}) => ({ titre: TITRE, statut: 'on_sale', misEnLigne: h(5), compte: 'vc1', ...o });
    await essaie('A1', () => {
      // 50 annonces au MÊME titre : UNE porte le filigrane du dossier 37, les 49 autres sont lues sans filigrane.
      const items = {}, sans = {}; for (let i = 0; i < 50; i++) { items[String(80000100 + i)] = it(); sans[String(80000100 + i)] = t; }
      delete sans['80000117'];
      const p = passe({ items, marques: { 80000117: 'k4242' }, sans });
      dit(p.carte['80000117'] === '37', 'A1 la photo du dossier 37 ⇒ l’annonce prend le N° 37 (le filigrane, pas un N° neuf)', p.carte['80000117']);
      const autres = Object.entries(p.carte).filter(([id]) => id !== '80000117').map(([, n]) => n);
      dit(autres.length === 49 && new Set(autres).size === 49 && !autres.includes('37'), 'A2 les 49 autres au MÊME titre : 49 N° neufs distincts, aucune ne prend 37 (jamais par titre)', autres.length + ' / ' + new Set(autres).size);
      const servis = new Set(POOL.map(String));
      dit(autres.every((n) => !servis.has(n) && Number(n) > 39), 'A3 aucun N° neuf n’est un N° déjà servi (pool, dossiers, dossier retiré) : du plus haut + 1', autres.slice(0, 4).join(','));
      const titres = {}; for (const id of Object.keys(items)) titres[id] = { ...items[id], titre: 'Autre titre ' + id };
      const p2 = passe({ items: titres, marques: { 80000117: 'k4242' }, sans });
      dit(JSON.stringify(p2.carte) === JSON.stringify(p.carte), 'A4 les titres changés ⇒ exactement les mêmes N° (le titre n’entre nulle part)');
    });
    await essaie('A5', () => {
      // Une IDENTITÉ (référence VRM-12) GARDE son N° même si sa photo porte le filigrane d'un AUTRE dossier.
      const p = passe({ items: { 81000001: it({ ref: '12' }) }, marques: { 81000001: 'k4243' }, sans: {} });
      dit(!p.ids.includes('81000001') && !p.carte['81000001'], 'A5 référence VRM-12 : aucune nouvelle attribution (l’identité garde SON N°, jamais 38)', JSON.stringify(p.carte));
      const deja = passe({ items: { 81000002: it() }, auto: { 81000002: { numero: '5', auto: true } }, marques: { 81000002: 'k4242' }, sans: {} });
      dit(deja.carte['81000002'] === '5' && !deja.f.filigrane.length, 'A6 un N° déjà donné n’est JAMAIS changé par un filigrane lu ensuite', JSON.stringify(deja.carte));
    });
    await essaie('A7', () => {
      // Pas encore lue, déposée APRÈS un dossier filigrané, récente ⇒ attendre (aucun N° à ce passage).
      const p = passe({ items: { 82000001: it({ misEnLigne: h(2) }) }, marques: {}, sans: {} });
      dit(p.f.attendre.includes('82000001') && !p.carte['82000001'], 'A7 photo pas encore lue, un dossier filigrané l’attend ⇒ rien à ce passage (pas su)', JSON.stringify(p.f));
      const vieille = passe({ items: { 82000002: it({ misEnLigne: h(80) }) }, marques: {}, sans: {} });
      dit(!!vieille.carte['82000002'] && vieille.f.neufs.includes('82000002'), 'A8 au-delà de 72 h jamais lue ⇒ un N° neuf (elle ne reste pas sans N°)', JSON.stringify(vieille.f));
      const sansDossier = passe({ items: { 82000003: it({ misEnLigne: h(2) }) }, fiches: {}, marques: {}, sans: {} });
      dit(!!sansDossier.carte['82000003'], 'A9 aucun dossier filigrané ⇒ N° neuf tout de suite (la règle d’avant)', JSON.stringify(sansDossier.f));
      const ratee = passe({ items: { 82000004: it({ misEnLigne: h(2) }) }, marques: null, sans: null });
      dit(ratee.f.attendre.includes('82000004') && !ratee.carte['82000004'], 'A10 lecture des filigranes ratée + dossier filigrané ⇒ rien (« pas su » ne vaut pas « sans »)', JSON.stringify(ratee.f));
    });
    await essaie('A11', () => {
      const p = passe({ items: { 83000001: it() }, marques: { 83000001: 'k4242' }, sans: {}, portes: new Map([[cleNum('37'), '83999999']]) });
      dit(!p.carte['83000001'] && p.f.conflits.length === 1, 'A11 le N° 37 déjà porté par une AUTRE annonce Vestiaire présente ⇒ rien (deux présentes sous un N°)', JSON.stringify(p.f));
      const r = passe({ items: { 83000002: it() }, marques: { 83000002: 'k4244' }, sans: {} });
      dit(!!r.carte['83000002'] && r.carte['83000002'] !== '39', 'A12 filigrane d’un dossier RETIRÉ ⇒ un N° neuf, jamais le N° 39 redonné', r.carte['83000002']);
    });
    const corps = (/export function numerosParFiligraneVc[\s\S]*?\n}\n/.exec(lire('src/numerosVestiaire.js')) || [''])[0];
    dit(corps && !/titre|title|marqueArticle|brand/.test(corps), 'A13 la règle ne lit ni titre, ni marque (identité seulement)');
  }

  // ── B. LE BRANCHEMENT DANS L'APP ───────────────────────────────────────────
  console.log('\nB. App.jsx : la numérotation Vestiaire');
  await essaie('B', () => {
    const f = (/async function numeroterVestiaire\(\) \{[\s\S]*?\n\}\n/.exec(APP) || [''])[0];
    dit(/app_data\?id=eq\.photo_marque_vc&select=m:data->payload->marques,s:data->payload->sans/.test(f), 'B1 `photo_marque_vc` lu projeté (marques, sans) — jamais `select=data`');
    dit(/numerosParFiligraneVc\(\{ ids, marques: marquesVc, sans: sansVc,/.test(f), 'B2 la règle du filigrane décide AVANT tout N° neuf');
    dit(/attribuerNumerosVc\(\{ ids: fil\.neufs,/.test(f), 'B3 seules les annonces que la règle dit NEUVES reçoivent un N° neuf');
    dit(/const sansVc = Array\.isArray\(jm\) \?[\s\S]*: null;/.test(f) && /const marquesVc = Array\.isArray\(jm\) \?[\s\S]*: null;/.test(f), 'B4 lecture ratée ⇒ `null` (pas su), jamais `{}`');
    dit(/load\('vrm_fiches_neuves', \{\}\)[^\n]*add\(e && e\.numero\)/.test(f), 'B5 les N° des dossiers du studio comptent parmi les N° servis');
  });

  // ── C. LE N° SUR LES PAGES VESTIAIRE (le vrai fond) ─────────────────────────
  console.log('\nC. Le fond : `infosVcPage` (plaque N° des pages Vestiaire)');
  await essaie('C', async () => {
    const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
    const src = path.join(tmp, 'background.js'); fs.writeFileSync(src, BG);
    const lignes = {
      main: { vinted_annonce_numeros: { 9001: { numero: '44', min: '80' } }, vrm_vc_numeros: { 84000001: { numero: '37', par: 'filigrane' }, 84000002: { numero: '41', auto: true }, 84000009: { numero: '50', auto: true } }, vrm_vc_liens: {}, vrm_articles_sites: { 'Vestiaire:84000002': { min: '95' } } },
      vc_listings: { items: { 84000001: { titre: 'Même titre', compte: 'vc1' }, 84000002: { titre: 'Même titre', compte: 'vc1' }, 84000003: { titre: 'Même titre', compte: 'vc1' }, 84000004: { titre: 'Même titre', compte: 'vc1', ref: '44' }, 84000009: { titre: 'Même titre', compte: 'vc2' } }, liens: {} },
      vc_ventes: { ventes: { v1: { productId: '84000005', compte: 'vc1', ref: '12' } } },
    };
    let lectureKO = false;
    const URL_VC = 'https://fr.vestiairecollective.com/women-shoes/sneakers/marque/baskets-84000001.shtml';
    const fond = faireFond({ src, lignes, lectureKO: () => lectureKO, store: { vrmVcOnglets: { 8: { compte: 'vc1', at: Date.now() } } }, onglets: [{ id: 8, url: URL_VC, status: 'complete' }] });
    const vc = { tab: { id: 8, url: URL_VC }, frameId: 0, url: URL_VC };
    const ids = ['84000001', '84000002', '84000003', '84000004', '84000005', '84000009', '99999999'];
    const r = await fond.envoyer({ from: 'cancale-vc', action: 'vcInfos', ids }, vc);
    const I = (r && r.infos) || {};
    dit(!!r && r.ok === true, 'C1 le fond répond à la page Vestiaire (`vcInfos`)', JSON.stringify(r));
    dit(I['84000001'] && I['84000001'].num === '37', 'C2 l’annonce numérotée par filigrane : plaque « 37 »', JSON.stringify(I['84000001']));
    dit(I['84000002'] && I['84000002'].num === '41' && I['84000002'].miniC === 9500, 'C3 N° 41 et SON prix mini (95 €) — prix mini posé sur l’annonce Vestiaire', JSON.stringify(I['84000002']));
    dit(I['84000004'] && I['84000004'].num === '44' && I['84000004'].miniC === 8000, 'C4 référence VRM-44 (rangée « 44 », la forme réelle) : N° 44, prix mini de la fiche du N° — aussi pour le plancher des offres', JSON.stringify(I['84000004']));
    dit(I['84000005'] && I['84000005'].num === '12', 'C5 une VENTE du compte (annonce plus listée) : son N° par sa référence', JSON.stringify(I['84000005']));
    dit(!I['84000003'], 'C6 même titre, aucune identité ⇒ aucune plaque (jamais par titre)', JSON.stringify(I['84000003']));
    dit(!I['84000009'] && !I['99999999'], 'C7 l’article d’un AUTRE compte Vestiaire, ou d’un autre vendeur ⇒ aucune plaque', JSON.stringify([I['84000009'], I['99999999']]));
    const autre = await fond.envoyer({ from: 'cancale-vc', action: 'vcInfos', ids }, { tab: { id: 9, url: URL_VC }, frameId: 0, url: URL_VC });
    dit(!!autre && autre.portee === 'hors_compte' && !Object.keys(autre.infos || {}).length, 'C8 onglet dont le compte n’est pas dit ⇒ rien', JSON.stringify(autre));
    const ailleurs = await fond.envoyer({ from: 'cancale-vc', action: 'vcInfos', ids }, { tab: { id: 8, url: 'https://www.vinted.fr/items/1' }, frameId: 0, url: 'https://www.vinted.fr/items/1' });
    dit(!!ailleurs && ailleurs.ok === false, 'C9 une page hors de vestiairecollective.com ⇒ refus', JSON.stringify(ailleurs));
    const cadre = await fond.envoyer({ from: 'cancale-vc', action: 'vcInfos', ids }, { ...vc, frameId: 3 });
    dit(!!cadre && cadre.ok === false, 'C10 un cadre (iframe) ⇒ refus', JSON.stringify(cadre));
    lectureKO = true;
    const ko2 = await fond.envoyer({ from: 'cancale-vc', action: 'vcInfos', ids }, vc);
    lectureKO = false;
    dit(!!ko2 && ko2.ok === false, 'C11 lecture de la base ratée ⇒ « pas su » (ok: false), jamais « aucun N° »', JSON.stringify(ko2));
    dit(!(fond.j.ailleurs || []).some((u) => /vestiaire/i.test(String(u && u.url || u))), 'C12 aucune requête vers Vestiaire');
    const posts = (fond.j.posts || []).length;
    dit(posts === 0, 'C13 aucune écriture en base (lecture seule)', posts + ' écriture(s)');
  });
  await essaie('C-page', () => {
    let mf = {}; try { mf = require(path.join(__dirname, '_sites-facultatifs.cjs')).manifesteComplet(path.join(RACINE, 'vinted-sync-extension')); } catch (_) {}   // 5.793 : déclaré + `SCRIPTS_SITES`
    const cs = (mf.content_scripts || []).find((c) => (c.matches || []).some((m) => /vestiairecollective/.test(m)) && (c.js || []).includes('vc-infos.js'));
    dit(!!cs && (c => c.indexOf('vrm-ui.js') < c.indexOf('vc-infos.js'))(cs.js), 'C14 vc-infos.js déclaré sur vestiairecollective.com (après vrm-ui.js)');
    let s = lire('vinted-sync-extension/vc-infos.js'); if (M && M.infos) s = M.infos(s);
    const code = s.replace(/\/\/[^\n]*/g, '');
    dit(!!s && !/\.click\(|dispatchEvent|fetch\(|XMLHttpRequest|\.submit\(/.test(code), 'C15 vc-infos.js : lecture seule (aucun clic, aucun événement, aucune requête)');
    dit(/attachShadow\(\{ mode: 'closed' \}\)/.test(code) && /action: 'vcInfos'/.test(code), 'C16 plaque dans une ombre fermée, données par le fond seulement');
    dit(/vcnumpage: '5\.\d+\.\d+'/.test(APP) && /vcnumpage:'infosVcPage'/.test(lire('scripts/audit-coherence.cjs')), 'C17 capacité `vcnumpage` déclarée (EXT_CAPACITES, audit-coherence)');
  });

  // ── D. LES OFFRES VESTIAIRE (la copie exécutée par le fond) ──────────────────
  console.log('\nD. Les offres automatiques Vestiaire (éteintes par défaut, jamais sous le prix mini)');
  await essaie('D', () => {
    const bloc = (/\/\/ <offres-auto-sites-regle> — COPIE[^\n]*\n([\s\S]*?)\/\/ <\/offres-auto-sites-regle>/.exec(BG) || [])[1];
    if (!bloc) throw new Error('bloc <offres-auto-sites-regle> introuvable dans background.js');
    const ctx = {}; vm.createContext(ctx); vm.runInContext(bloc + '\n;globalThis.__R = { oasReglage, oasDecision, oasCle, oasComptesAllumes };', ctx);
    const { oasReglage, oasDecision, oasCle, oasComptesAllumes } = ctx.__R;
    const cle = oasCle('vestiaire', '70000001');
    const R0 = oasReglage({}, cle);
    dit(cle === 'vc:70000001' && ['accepter', 'refuser', 'contrer', 'relance'].every((k) => R0[k].actif === false), 'D1 réglage jamais posé ⇒ les 4 moteurs Vestiaire ÉTEINTS', JSON.stringify(R0));
    dit(oasComptesAllumes({ comptes: { [cle]: { accepter: { actif: 'oui' } } } }).length === 0, 'D2 une valeur illisible n’allume rien');
    dit(oasDecision({ offreC: 9900, prixC: 10000, plancherC: 8000, plancherDe: 'mini', R: R0 }).quoi === null, 'D3 éteint ⇒ aucune décision, même au prix');
    let sous = 0, au = 0;
    for (const pct of [100, 0, 5, 10, 15, 20]) {
      const R = oasReglage({ comptes: { [cle]: { accepter: { actif: true, pct } } } }, cle);
      for (const offre of [1000, 5000, 7999]) if (oasDecision({ offreC: offre, prixC: 10000, plancherC: 8000, plancherDe: 'mini', R }).quoi === 'accepter') sous++;
      if (oasDecision({ offreC: 10000, prixC: 10000, plancherC: 8000, plancherDe: 'mini', R }).quoi === 'accepter') au++;
    }
    dit(sous === 0, 'D4 une offre SOUS le prix mini (80 €) n’est JAMAIS acceptée, quel que soit le réglage (18 cas)', sous + ' acceptée(s)');
    dit(au === 6, 'D5 une offre au prix affiché est acceptée quand il l’a allumé (le moteur marche)', au + '/6');
    const R = oasReglage({ comptes: { [cle]: { accepter: { actif: true, pct: 20 } } } }, cle);
    dit(oasDecision({ offreC: 9000, prixC: 10000, plancherC: 8000, plancherDe: 'achat', R }).quoi !== 'accepter' && oasDecision({ offreC: 9000, prixC: 10000, plancherC: null, plancherDe: null, R }).quoi !== 'accepter', 'D6 sans PRIX MINI (achat + 10 % seul, ou rien) ⇒ jamais acceptée');
    const Rk = oasReglage({ comptes: { [cle]: { contrer: { actif: true, preset: 'direct' } } } }, cle);
    const k = oasDecision({ offreC: 5000, prixC: 10000, plancherC: 8000, plancherDe: 'mini', R: Rk });
    dit(k.quoi === 'contrer' && k.prixC >= 8000, 'D7 la contre-offre automatique ne descend jamais sous le plancher', JSON.stringify(k));
    // Le moteur Vestiaire : plancher par identité, puis la garde du prix en mode AUTO dans le geste.
    dit(/async function plancherPourGarde\(site, id, num(?:, prixC = null)?\)[\s\S]{0,2600}if \(site === 'vestiaire'\)[\s\S]{0,900}plancherAnnonceVc\(sid, it, m, liens, parNum(?:, prixC)?\)/.test(BG),   /* (23 déc.) + le prix vu, base de SA règle générale */ 'D8 le plancher Vestiaire = prix mini de L’ANNONCE (`vrm_articles_sites`) ou de la fiche de SON N° — par identité');
    // La contre-offre à la main dans l'app : le plancher passé au geste partagé (SA case + SA confirmation sous le plancher).
    const ov = lire('src/OffresVestiaire.jsx');
    dit(/<GesteContreOffre site="vestiaire"[^>]*plancher=\{plancher\}/.test(ov), 'D9 la contre-offre Vestiaire de l’app reçoit le plancher (le geste partagé avec Vinted : SA case, SA confirmation)');
  });

  // ── E. LE TAMPON DU BORDEREAU VESTIAIRE ─────────────────────────────────────
  console.log('\nE. Le tampon N° sur le bordereau Vestiaire');
  await essaie('E', () => {
    const f = (/async function imprimerBordereauVc\(\{ bordId, num, titre, venteId, original = false \}\) \{[\s\S]*?\n\}\n/.exec(APP) || [''])[0];
    dit(/annotateAndDownloadBordereau\(num\|\|'',titre\|\|'',bytes,null,\{avantOuverture:verifier,site:'vestiaire'\}\)/.test(f), 'E1 le bordereau Vestiaire est tamponné de SON N° par LA fonction des bordereaux Vinted');
    dit(/imprimerBordereauVc\(\{bordId:v\.bordereau\.id,num:v\.num,titre:v\.titre,venteId:v\.id,original\}\)/.test(APP), 'E2 « Imprimer » passe le N° de LA vente (`v.num`, par identité)');
    dit(/const annotateAndDownloadBordereau = async/.test(APP) && /site: 'leboncoin'/.test(APP) && /await annotateAndDownloadBordereau\(numero, title, pdfBuf, pos, opts \|\| \{\}\)/.test(APP), 'E3 la même fonction sert Vinted, Leboncoin et Vestiaire');
  });

  // ── F. L'ACHETEUR VESTIAIRE : SA PHOTO DE PROFIL, PAR SON IDENTIFIANT (11 déc., Julien : « la pp n'apparaît pas ») ──
  console.log('\nF. L’acheteur Vestiaire : photo de profil ou initiales, par SON identifiant seulement');
  const ach = await essaie('src/vestiaire/acheteurVc.js chargé', () => charger('src/vestiaire/acheteurVc.js', 'ach', M && M.ach));
  if (ach) await essaie('F-app', () => {
    const P = 'https://images.vestiairecollective.com/profil/37559730-0123456789abcdef0123456789abcdef.jpg';
    const pers = { 37559730: { photo: P, pseudo: 'lucie_b' }, 11111111: { photo: 'https://images.vestiairecollective.com/profil/missing_avatar.gif', pseudo: 'anna' },
      22222222: { photo: 'https://exemple.com/profil/x.jpg', pseudo: '' }, 33333333: { photo: P } };
    dit(ach.personneIdConvVc('37559730-72987282', '72987282') === '37559730', 'F1 la personne d’une conversation = la 1re moitié de SA clé (l’article concorde)');
    dit(ach.personneIdConvVc('37559730-72987282', '99999999') === '', 'F2 la clé désigne un AUTRE article ⇒ personne (jamais devinée)', ach.personneIdConvVc('37559730-72987282', '99999999'));
    dit(ach.personneIdConvVc('Même titre', '72987282') === '' && ach.personneIdConvVc('', '') === '', 'F3 une clé d’une autre forme (un titre…) ⇒ personne');
    const a = ach.acheteurVenteVc({ acheteurId: '37559730', titre: 'Même titre' }, pers);
    dit(a && a.photo === P && a.pseudo === 'lucie_b', 'F4 la vente porte l’identifiant lu sur SA frise ⇒ sa photo et son pseudo', JSON.stringify(a));
    const m = ach.personneVc('11111111', pers);
    dit(m && m.photo === null && m.pseudo === 'anna', 'F5 l’image « pas de photo » de Vestiaire (missing_avatar) ⇒ pas de photo : ses initiales', JSON.stringify(m));
    dit(ach.personneVc('22222222', pers) === null, 'F6 une photo d’un autre hôte, sans pseudo ⇒ rien (aucun faux visage)');
    dit(ach.acheteurVenteVc({ titre: 'Même titre' }, pers) === null && ach.acheteurVenteVc({ acheteurId: '37559730' }, null) === null, 'F7 vente sans identifiant, ou personnes pas lues ⇒ rien (jamais par le titre)');
  });
  await essaie('F-page', () => {
    let s = lire('vinted-sync-extension/vc-inject.js'); if (M && M.inj) s = M.inj(s);
    const morceau = (nom) => { const x = new RegExp('  function ' + nom + '\\([\\s\\S]*?\\n  \\}\\n').exec(s); if (!x) throw new Error(nom + ' introuvable'); return x[0]; };
    const postes = [];
    const ctx = { moiId: '50000001', location: { origin: 'https://fr.vestiairecollective.com' }, URL, post: (m) => postes.push(m), personnesVcVues: new Map() };
    vm.createContext(ctx);
    vm.runInContext("const DE_VC = (url) => { try { return /(^|\\.)vestiairecollective\\.com$/i.test(new URL(url, location.origin).hostname); } catch (_) { return false; } };\n"
      + ['acheteurDeFrise', 'photoPersonneVc', 'personneVcDe', 'notePersonnesVc'].map(morceau).join('\n') + '\n;globalThis.__F = { acheteurDeFrise, notePersonnesVc };', ctx);
    const { acheteurDeFrise, notePersonnesVc } = ctx.__F;
    const st = (id, pid) => ({ sellerShipment: { actions: { contact: { customerId: id, tracking: { productId: pid } } } } });
    dit(acheteurDeFrise(st(37559730, 72987282), '72987282') === '37559730', 'F8 la frise d’une vente : l’acheteur = `contact.customerId` (forme mesurée)');
    dit(acheteurDeFrise(st('50000001', 72987282), '72987282') === '', 'F9 l’identifiant du compte lui-même n’est jamais pris pour l’acheteur');
    dit(acheteurDeFrise(st(37559730, 11111111), '72987282') === '', 'F10 la frise d’un AUTRE article ⇒ rien');
    notePersonnesVc('https://fr.vestiairecollective.com/api/notification-feed/v2', JSON.stringify({ data: [
      { profileLink: { path: '/membres/profil-37559730.shtml' }, profilePicture: { url: 'https://images.vestiairecollective.com/profil/37559730-0123456789abcdef0123456789abcdef.jpg' }, title: 'Nom affiché' },
      { profileLink: { path: '/membres/profil-11111111.shtml' }, profilePicture: { url: 'https://images.vestiairecollective.com/profil/missing_avatar.gif' } },
      { profileLink: { path: '/membres/profil-50000001.shtml' }, profilePicture: { url: 'https://images.vestiairecollective.com/profil/moi.jpg' } },
      { profileLink: { path: '/ailleurs' }, profilePicture: { url: 'https://images.vestiairecollective.com/profil/z.jpg' } }] }));
    const p1 = (postes[0] && postes[0].personnes) || [];
    dit(p1.length === 2 && p1[0].id === '37559730' && /profil\/37559730-/.test(p1[0].photo) && !p1[0].pseudo && p1[1].photo === '', 'F11 la cloche : la photo PAR le lien du profil ; « missing_avatar » dit « pas de photo » ; ni le compte, ni un lien d’une autre forme, ni le nom affiché', JSON.stringify(p1));
    notePersonnesVc('https://fr.vestiairecollective.com/api/chat/channel/abc', JSON.stringify({ data: { buyer: { id: 22222222, username: 'marc.d', picture: { path: 'https://images.vestiairecollective.com/profil/22222222-aa.jpg' } }, seller: { id: 50000001 } } }));
    const p2 = (postes[1] && postes[1].personnes) || [];
    dit(p2.length === 1 && p2[0].id === '22222222' && p2[0].pseudo === 'marc.d', 'F12 une conversation : `buyer.{id, username, picture}` (l’autre personne)', JSON.stringify(p2));
    const n0 = postes.length;
    notePersonnesVc('https://exemple.com/api/chat/channel/abc', JSON.stringify({ data: { buyer: { id: 33333333, username: 'x' } } }));
    notePersonnesVc('https://fr.vestiairecollective.com/api/products/1', JSON.stringify({ data: { buyer: { id: 33333333, username: 'x' } } }));
    dit(postes.length === n0, 'F13 hors de Vestiaire, ou une autre adresse ⇒ rien n’est pris');
    const code = morceau('notePersonnesVc').replace(/\/\/[^\n]*/g, '');
    dit(!/fetch\(|XMLHttpRequest|\.click\(/.test(code) && (s.match(/notePersonnesVc\(url, t\)/g) || []).length >= 2, 'F14 aucune requête neuve : lu dans les réponses que la page a déjà reçues');
  });
  await essaie('F-fond', async () => {
    const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
    const src = path.join(tmp, 'background-f.js'); fs.writeFileSync(src, BG);
    const P = 'https://images.vestiairecollective.com/profil/37559730-0123456789abcdef0123456789abcdef.jpg';
    const lignes = { vc_personnes: { personnes: { 44444444: { photo: 'https://images.vestiairecollective.com/profil/44444444-bb.jpg', pseudo: 'ancien', at: '2026-12-01T00:00:00Z' } } } };
    let lectureKO = false;
    const URL_VC = 'https://fr.vestiairecollective.com/messages';
    const fond = faireFond({ src, lignes, lectureKO: () => lectureKO, store: { vrmVcOnglets: { 8: { compte: 'vc1', at: Date.now() } } }, onglets: [{ id: 8, url: URL_VC, status: 'complete' }] });
    const vc = { tab: { id: 8, url: URL_VC }, frameId: 0, url: URL_VC };
    const r = await fond.envoyer({ from: 'cancale-vc', action: 'vcPersonnes', personnes: [{ id: '37559730', photo: P }, { id: '11111111', photo: '', pseudo: 'anna' }, { id: '22222222', photo: 'https://exemple.com/profil/x.jpg' }, { id: 'abc', pseudo: 'x' }] }, vc);
    const pe = (lignes.vc_personnes && lignes.vc_personnes.personnes) || {};
    dit(!!r && r.ok === true && pe['37559730'] && pe['37559730'].photo === P, 'F15 le fond range la photo PAR identifiant (`vc_personnes`)', JSON.stringify([r, pe['37559730']]));
    dit(pe['11111111'] && pe['11111111'].photo === '' && pe['11111111'].pseudo === 'anna', 'F16 « pas de photo » rangé comme tel (initiales)', JSON.stringify(pe['11111111']));
    dit(!pe['22222222'] && !pe.abc, 'F17 photo d’un autre hôte, identifiant d’une autre forme ⇒ rien rangé', JSON.stringify([pe['22222222'], pe.abc]));
    dit(pe['44444444'] && pe['44444444'].pseudo === 'ancien', 'F18 les personnes déjà rangées restent (lu, fusionné, réécrit)');
    lectureKO = true;
    const avant = (fond.j.posts || []).length;
    const ko2 = await fond.envoyer({ from: 'cancale-vc', action: 'vcPersonnes', personnes: [{ id: '55555555', pseudo: 'neuf' }] }, vc);
    lectureKO = false;
    dit(!!ko2 && ko2.ok === false && (fond.j.posts || []).length === avant, 'F19 lecture de la base ratée ⇒ AUCUNE écriture (rien d’effacé)', JSON.stringify([ko2, (fond.j.posts || []).length - avant]));
    const ailleurs = await fond.envoyer({ from: 'cancale-vc', action: 'vcPersonnes', personnes: [{ id: '66666666', pseudo: 'x' }] }, { tab: { id: 8, url: 'https://www.vinted.fr/inbox' }, frameId: 0, url: 'https://www.vinted.fr/inbox' });
    const cadre = await fond.envoyer({ from: 'cancale-vc', action: 'vcPersonnes', personnes: [{ id: '66666666', pseudo: 'x' }] }, { ...vc, frameId: 2 });
    dit(ailleurs && ailleurs.ok === false && cadre && cadre.ok === false && !pe['66666666'] && !((lignes.vc_personnes.personnes || {})['66666666']), 'F20 hors de vestiairecollective.com, ou depuis un cadre ⇒ refus');
    dit(!(fond.j.ailleurs || []).some((u) => /vestiaire/i.test(String(u && u.url || u))), 'F21 aucune requête vers Vestiaire');
  });
  await essaie('F-ecrans', () => {
    const regleS = lire('api/_lib/vestiaire-regle.js');
    dit(/acheteurId: typeof v\.acheteurId === 'string' && \/\^\\d\{3,12\}\$\/\.test\(v\.acheteurId\) \? v\.acheteurId : ''/.test(regleS), 'F22 la vente « à envoyer » garde l’identifiant de SON acheteur (`colisVcAPoster`)');
    dit(/acheteurVenteVc\(v, vcEtat && vcEtat\.personnes\)/.test(APP) && /vc_personnes\)&select=[^`]*personnes:data->personnes/.test(APP), 'F23 Ventes : l’acheteur d’une vente Vestiaire par SON identifiant (`vc_personnes` projeté)');
    dit(/personneVc\(personneIdConvVc\(conv, pid\), personnes\)/.test(APP) && /id=eq\.vc_personnes&select=p:data->personnes/.test(APP), 'F24 Messages : la personne d’une conversation Vestiaire par la clé de SA conversation');
    const V = lire('src/natif/ecrans/Ventes.jsx');
    dit(/r\.site === 'vestiaire' && \(r\.acheteurPhoto \|\| r\.acheteur\) \? <AvatarPersonne photo=\{r\.acheteurPhoto\}/.test(V) && /acheteurPhoto: photoAcheteur\(f\.acheteurPhoto\)/.test(lire('src/ventes/modeleVentes.js')), 'F25 la fiche de la vente montre la photo, sinon les initiales, sinon « — »');
    dit(/vcacheteur: '5\.\d+\.\d+'/.test(APP) && /vcacheteur:'rangerVcPersonnes'/.test(lire('scripts/audit-coherence.cjs')), 'F26 capacité `vcacheteur` déclarée (EXT_CAPACITES, audit-coherence)');
  });

  // ── G. LA PHOTO DE L'ARTICLE DE CHAQUE VENTE VESTIAIRE (11 déc., Julien : le sac vendu le 7 déc.) ──
  // Mesuré (lecture seule) : la vente du sac porte sa photo (`…/produit/{id}-1_2.jpg`, la même que son annonce) ; la photo
  // vient de LA vente (son identité, `productId`), jamais d'un titre. La règle exécutée, puis chaque écran qui la montre.
  console.log('\nG. La photo de l’article de chaque vente Vestiaire (par SA vente)');
  await essaie('G', async () => {
    const R = M && M.regle ? await charger('api/_lib/vestiaire-regle.js', 'regle-g', M.regle) : regle;
    const P = 'https://images.vestiairecollective.com/produit/74000001-1_2.jpg';
    const ventes = { 74000001: { productId: '74000001', aExpedier: true, titre: 'Sac', photo: P, compte: 'vc1', date: '2026-12-07T17:23:22+01:00' },
      74000002: { productId: '74000002', aExpedier: true, titre: 'Sac', compte: 'vc1', date: '2026-12-07T18:00:00+01:00' } };
    const L = (R && R.colisVcAPoster({ ventes, liens: {}, lectures: { 'a-expedier': { at: new Date().toISOString(), complet: true } } })) || [];
    const a = L.find((x) => x.id === '74000001'), b = L.find((x) => x.id === '74000002');
    dit(a && a.photo === P, 'G1 la vente « à envoyer » garde la photo de SON article', JSON.stringify(a));
    dit(b && !b.photo, 'G2 même titre, sans photo rangée ⇒ aucune photo empruntée à l’autre vente (jamais par titre)', JSON.stringify(b));
    dit(/e\.__autre === 'lbc' \? photoArticle\(o\) : \(v\.photo \|\| null\);/.test(APP), 'G3 Ventes « à envoyer » : la photo de la vente Vestiaire passe à sa rangée');
    dit((APP.match(/photo: v\.photo \|\| null, titre: v\.titre \|\| 'Article Vestiaire'/g) || []).length >= 3 && /const ph = x\.photo \|\|/.test(APP), 'G4 « En route » et Colis (faites, envoyées, parties) : la photo de la vente');
    dit(/photo: photoArticle\(v\) \|\| null/.test(lire('src/ecrans/VentesToutes.jsx')) && /image=\{x\.photo && Photo \? <Photo src=\{x\.photo\}/.test(lire('src/natif/ecrans/Ventes.jsx')), 'G5 « Toutes » et « Autres en cours » : la photo de la vente');
  });

  console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
