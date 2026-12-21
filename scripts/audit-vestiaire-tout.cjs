#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « ABSOLUMENT TOUT VOIR » DE VESTIAIRE (11 déc., ext. 5.608.0)
//  node scripts/audit-vestiaire-tout.cjs [--mutations] [--racine <arbre>]
//
//  Julien (11 déc.) : le robot doit dire sur quel compte Vestiaire il est connecté ; la photo de profil ; toutes les infos du
//  compte ; les messages, les offres, les ventes (en cours, annulées), les bordereaux, les achats — « absolument tout voir ».
//  Mesuré en lecture seule (formes seulement, docs/passation/2026-12-11-vestiaire-tout.md) :
//   · le robot n'avait AUCUN cas Vestiaire (`nomCompteCapte`) et prenait le bonjour des 4 h avant que la page ait dit son compte ;
//   · `profils_sites` n'existait pas : la page ne demande ni `users/me` ni `users/{id}` ; `seller/stats` porte `userInfo` ;
//   · `vc_achats` n'existait pas : la page « Mes achats » demande `ots/orders`, jamais reconnue.
//  On EXÉCUTE (valeurs INVENTÉES, dépôt public) :
//   P. les lecteurs de PAGE de vc-inject.js (extraits tels quels) : photo redimensionnée, pseudo, `ots/orders` ;
//   F. le VRAI background.js (`_fond-vm.cjs`) : le robot attend le compte sans manger son bonjour, dit le pseudo (sinon le n°),
//      le pseudo n'est rangé que pour le compte de l'onglet, une lecture ratée n'écrit rien, l'achat garde sa photo ;
//   A. l'app (src/vestiaire/compteVc.js, src/comptesLies.js) : pas su ⇒ null (jamais 0), achats jamais lus ⇒ null, une vente
//      d'un autre compte n'entre pas, annulée par la règle de Vestiaire, le pseudo lu nomme le compte.
//  `--racine <arbre>` : juge un autre arbre (le code d'AVANT, §6.1). `--mutations` : chaque mutation doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { pathToFileURL } = require('url');
const { spawnSync } = require('child_process');
const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.join(__dirname, '..');
const MUTATION = (args.find((a) => a.startsWith('--mutation=')) || '').slice('--mutation='.length);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { return await f(); } catch (e) { dit(false, nom, 'a levé : ' + String(e && e.message || e).slice(0, 300)); return undefined; } };
const remplace = (s, avant, apres, nom) => { if (!s.includes(avant)) throw new Error('mutation ' + nom + ' : ancre introuvable'); return s.split(avant).join(apres); };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

const BG = 'vinted-sync-extension/background.js', INJ = 'vinted-sync-extension/vc-inject.js', CVC = 'src/vestiaire/compteVc.js', LIES = 'src/comptesLies.js';
const MUTATIONS = {
  // le robot d'avant : aucun cas Vestiaire, il ne dit jamais le compte
  'robot-sans-vestiaire': { [BG]: (s) => remplace(s, "    if (p === 'vestiaire') { const m = (await chrome.storage.local.get(PSEUDOS_SITES))", "    if (p === 'vestiaire_x') { const m = (await chrome.storage.local.get(PSEUDOS_SITES))", 'robot-sans-vestiaire') },
  // le bonjour pris avant que la page ait dit son compte
  'robot-bonjour-mange': { [BG]: (s) => remplace(s, "  if (!o.id && Number(essai) < CAPTE_ESSAIS_COMPTE) return { ok: true, site: o.p, attendre: true };\n", '', 'robot-bonjour-mange') },
  // le pseudo d'un AUTRE compte rangé
  'pseudo-autre-compte': { [BG]: (s) => remplace(s, "  if (!compteOnglet || id !== String(compteOnglet)) return { ok: false, code: 'autre-compte' };\n  return noterAvatarSite(site, id, url, nom);", '  return noterAvatarSite(site, id, url, nom);', 'pseudo-autre-compte') },
  // le pseudo jeté (seule la photo part, comme en 5.586)
  'pseudo-jete': { [BG]: (s) => remplace(s, "const nom = site === 'vestiaire' && pseudoSiteValide(", "const nom = false && pseudoSiteValide(", 'pseudo-jete') },
  // une photo redimensionnée refusée (la règle de 5.586)
  'photo-redim-refusee': { [INJ]: (s) => remplace(s, "(?:[\\w=,.%-]{1,60}\\/){0,6}profil", "profil", 'photo-redim-refusee') },
  // la page « Mes achats » (`ots/orders`) ignorée
  'achats-ots-ignores': { [INJ]: (s) => remplace(s, " || /^\\/(?:v\\d+\\/)?ots\\/orders\\/?$/i.test(ch);", ';', 'achats-ots-ignores') },
  // la photo d'un achat perdue au rangement
  'achat-photo-perdue': { [BG]: (s) => remplace(s, "      photo: (typeof x.photo === 'string' && /^https:\\/\\/images\\.vestiairecollective\\.com\\//i.test(x.photo) ? x.photo : '') || p.photo || '',   // 5.608\n", '', 'achat-photo-perdue') },
  // l'app : achats jamais lus dits « 0 »
  'achats-pas-su-zero': { [CVC]: (s) => remplace(s, "else if (L.achats === null || L.achats === false || !objet(L.achats)) achats = null;", "else if (L.achats === null || L.achats === false || !objet(L.achats)) achats = 0;", 'achats-pas-su-zero') },
  // l'app : une vente d'un autre compte comptée
  'ventes-autre-compte': { [CVC]: (s) => remplace(s, "    if (c ? c !== String(id) : comptesConnus !== 1) continue;\n", '', 'ventes-autre-compte') },
  // l'app : annulée devinée sur un mot (pas la règle de Vestiaire)
  'annulee-devinee': { [CVC]: (s) => remplace(s, '    if (vcVenteAnnulee(v)) n.annulees++;', "    if (/CANCEL/.test(String(v.etat || '')) || vcVenteAnnulee(v)) n.annulees++;", 'annulee-devinee') },
  // l'app : les annulées jetées (la preuve « vendue » les écarte : la case « Annulées » restait à 0)
  'annulees-jetees': { [CVC]: (s) => remplace(s, 'if (venteVcProuvee(x) || (ecrite && vcVenteAnnulee(x))) out.push(x);', 'if (venteVcProuvee(x)) out.push(x);', 'annulees-jetees') },
  // l'app : une rangée sans liste de Vestiaire comptée annulée
  'annulee-sans-liste': { [CVC]: (s) => remplace(s, 'if (venteVcProuvee(x) || (ecrite && vcVenteAnnulee(x))) out.push(x);', 'if (venteVcProuvee(x) || vcVenteAnnulee(x)) out.push(x);', 'annulee-sans-liste') },
  // l'app : la photo du compte oubliée dans « Réglages du compte » (l'initiale à côté de la photo)
  'photo-reglages-oubliee': { [LIES]: (s) => remplace(s, '...(ph ? { photo: ph } : {})', '', 'photo-reglages-oubliee') },
  // l'app : le pseudo lu ne nomme pas le compte (« n° … » partout)
  'pseudo-non-lu-app': { [LIES]: (s) => remplace(s, "({ plateforme: 'vestiaire', id, nom: pseudo(id), lu,", "({ plateforme: 'vestiaire', id, nom: '', lu,", 'pseudo-non-lu-app') },
};
if (args.includes('--mutations')) {
  let t = 0;
  for (const nom of Object.keys(MUTATIONS)) { const r = spawnSync(process.execPath, [__filename, '--mutation=' + nom, ...(iR >= 0 ? ['--racine', RACINE] : [])], { encoding: 'utf8' }); if (r.status !== 0) t++; else console.log(r.stdout.split('\n').slice(-3).join('\n')); console.log((r.status !== 0 ? '✅ tuée    ' : '❌ SURVIT  ') + nom); }
  const n = Object.keys(MUTATIONS).length; console.log(`\n${t === n ? '✅' : '❌'} mutations : ${t}/${n} tuées`); process.exit(t === n ? 0 : 1);
}
const M = MUTATION ? MUTATIONS[MUTATION] : {};
if (MUTATION && !M) { console.error('mutation inconnue : ' + MUTATION); process.exit(2); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-vc-tout-'));
const lire = (rel) => { const p = path.join(RACINE, rel); if (!fs.existsSync(p)) return null; const s = fs.readFileSync(p, 'utf8'); return M[rel] ? M[rel](s) : s; };
const ecrireTmp = (rel) => { const s = lire(rel); if (s == null) return null; const f = path.join(tmp, rel.replace(/\//g, '__')); fs.writeFileSync(f, s); return f; };
const charger = async (rel) => {
  const src = path.join(RACINE, rel);
  if (!fs.existsSync(src)) return null;
  let s = lire(rel);
  s = s.replace(/from ['"](\.\.?\/[^'"]+)['"]/g, (_, f) => { const abs = path.join(path.dirname(src), f); const relAbs = path.relative(RACINE, abs); return `from '${M[relAbs] ? pathToFileURL(ecrireTmp(relAbs).replace(/$/, '')).href : pathToFileURL(abs).href}'`; });
  const f = path.join(tmp, rel.replace(/\//g, '__') + '.mjs'); fs.writeFileSync(f, s); return import(pathToFileURL(f).href);
};
const extraire = (s, nom) => { const i = s.indexOf('function ' + nom + '('); if (i < 0) return ''; const j = s.indexOf('\n  function ', i + 10); return j > i ? s.slice(i, j) : ''; };

// ── Valeurs INVENTÉES ──────────────────────────────────────────────────────
const MOI = '70000001', AUTRE = '70000002';
const PHOTO = 'https://images.vestiairecollective.com/profil/70000001-banc0001';
const PHOTO_REDIM = 'https://images.vestiairecollective.com/images/resized/w=128,q=75,f=auto,/profil/70000001-banc0001.jpg';
const PSEUDO = 'banc.vendeur';

(async () => {
  // ── P. LES LECTEURS DE PAGE ───────────────────────────────────────────────
  console.log('P. Les lecteurs de la page (vc-inject.js, extraits tels quels)');
  const inj = lire(INJ) || '';
  await essaie('P avatarVcDe', () => {
    const f = vm.runInNewContext('(' + extraire(inj, 'avatarVcDe') + ')');
    dit(f({ id: MOI, picture: { path: '/profil/70000001-banc0001' } }) === PHOTO, 'P1 photo /profil/… ⇒ images.vestiairecollective.com');
    dit(f({ id: MOI, picture: PHOTO_REDIM }) === PHOTO_REDIM, 'P2 photo redimensionnée (seller/stats `userInfo.picture`) acceptée');
    dit(f({ id: MOI, picture: 'https://pub.example.com/profil/x.jpg' }) === '', 'P3 hors images.vestiairecollective.com ⇒ rien');
    dit(f({ id: MOI, picture: { path: '/profil/missing_avatar.gif' } }) === '', 'P4 missing_avatar ⇒ rien');
  });
  await essaie('P pseudoVcDe', () => {
    const src = extraire(inj, 'pseudoVcDe');
    dit(!!src, 'P5 la page lit le PSEUDO public (`username`)');
    if (!src) return;
    const f = vm.runInNewContext('(' + src + ')');
    dit(f({ id: MOI, username: PSEUDO }) === PSEUDO, 'P6 pseudo lu tel quel');
    dit(f({ id: MOI, username: 'a@b.fr' }) === '' && f({ id: MOI, firstname: 'Jean' }) === '', 'P7 jamais un e-mail ni un prénom');
  });
  dit(/const stats = \/\^\\\/\(\?:v\\d\+\\\/\)\?seller\\\/stats\\\/\?\$\/i\.test\(u\.pathname\);/.test(inj) && /posterAvatarVc\(stats \? \(d && d\.userInfo/.test(inj), 'P8 `seller/stats` : le `userInfo` du compte (posterAvatarVc vérifie son id)');
  await essaie('P estListeAchats', () => {
    const f = vm.runInNewContext('(' + extraire(inj, 'estListeAchats') + ')');
    const u = (p) => new URL('https://apiv2.vestiairecollective.com' + p);
    dit(f(u('/ots/orders')) === true, 'P9 `ots/orders` (page « Mes achats ») reconnue comme liste d\'ACHATS');
    dit(f(u('/ots/sales')) === false && f(u('/orders/current-light')) === false, 'P10 ni les ventes, ni le panier');
  });
  dit(/const ph = typeof e\.imageUrl === 'string' && \/\^https:\\\/\\\/images\\\.vestiairecollective\\\.com\\\//.test(inj), 'P11 la photo d\'un achat : `imageUrl` sous images.vestiairecollective.com seulement');

  // ── F. LE VRAI background.js ──────────────────────────────────────────────
  console.log('\nF. Le fond (background.js dans un vm)');
  await essaie('F', async () => {
    const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
    const lignes = {};
    let lectureKO = false;
    const URL_VC = 'https://fr.vestiairecollective.com/my-account/';
    const fond = faireFond({ src: ecrireTmp(BG), lignes, lectureKO: (u) => lectureKO && /profils_sites|vc_achats/.test(String(u)),
      store: {}, onglets: [{ id: 8, url: URL_VC, status: 'complete' }] });
    const vc = { tab: { id: 8, url: URL_VC }, frameId: 0, url: URL_VC };
    const ici = (essai) => fond.envoyer({ from: 'vrm-capte', action: 'capteIci', essai }, vc);
    // 1. La page n'a pas encore dit son compte : le robot attend, le bonjour des 4 h n'est pas pris.
    const r0 = await ici(0);
    dit(!!r0 && r0.attendre === true, 'F1 compte pas encore dit ⇒ « attendre » (le robot redemande)');
    dit(!(fond.store.vrmCapteAllume && fond.store.vrmCapteAllume.vestiaire), 'F2 le bonjour des 4 h n\'est PAS consommé sans compte');
    const src = fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/vrm-capte.js'), 'utf8');
    dit(/if \(r && r\.ok && r\.attendre === true && essai < 3\) \{ setTimeout\(\(\) => bonjour\(essai \+ 1\), 2000\); return; \}/.test(src), 'F3 vrm-capte.js redemande (3 essais, 2 s)');
    // 2. La page dit son compte (vcMoi) : sans pseudo lu, le n° du compte.
    fond.store.vrmVcOnglets = { 8: { compte: MOI, at: Date.now() } };
    const r1 = await ici(0);
    dit(!!r1 && r1.site === 'vestiaire' && r1.premier === true, 'F4 compte connu ⇒ le bonjour (premier) est dit');
    dit(!!r1 && r1.nom === 'n°\u00a0' + MOI, 'F5 sans pseudo lu : « n° {compte} » (jamais un nom deviné)', JSON.stringify(r1 && r1.nom));
    // 3. Un pseudo d'un autre compte n'est jamais rangé.
    await fond.envoyer({ from: 'cancale-vc', action: 'vcAvatar', id: AUTRE, url: '', nom: 'autre.compte' }, vc); await attendre(30);
    dit(!((lignes.profils_sites || {}).vestiaire || {})[AUTRE], 'F6 le pseudo d\'un AUTRE compte n\'est jamais rangé');
    // 4. Lecture de la ligne ratée ⇒ rien écrit.
    lectureKO = true;
    await fond.envoyer({ from: 'cancale-vc', action: 'vcAvatar', id: MOI, url: PHOTO_REDIM, nom: PSEUDO }, vc); await attendre(30);
    dit(lignes.profils_sites === undefined, 'F7 lecture de `profils_sites` ratée ⇒ rien écrit');
    lectureKO = false;
    // 5. Le pseudo et la photo redimensionnée du compte de l'onglet.
    fond.store.vrmAvatarsSites = {};
    await fond.envoyer({ from: 'cancale-vc', action: 'vcAvatar', id: MOI, url: PHOTO_REDIM, nom: PSEUDO }, vc); await attendre(30);
    const e = ((lignes.profils_sites || {}).vestiaire || {})[MOI] || {};
    dit(e.nom === PSEUDO, 'F8 `profils_sites.vestiaire[compte].nom` = le pseudo', JSON.stringify(e));
    dit(!!e.photo && e.photo.url === PHOTO_REDIM, 'F9 la photo redimensionnée est rangée');
    const r2 = await ici(0);
    dit(!!r2 && r2.nom === PSEUDO, 'F10 le robot dit « Allumé sur Vestiaire Collective · pseudo »', JSON.stringify(r2 && r2.nom));
    // 6. Un pseudo seul (sans photo) ne retire pas la photo.
    await fond.envoyer({ from: 'cancale-vc', action: 'vcAvatar', id: MOI, url: '', nom: 'banc.vendeur2' }, vc); await attendre(30);
    const e2 = ((lignes.profils_sites || {}).vestiaire || {})[MOI] || {};
    dit(e2.nom === 'banc.vendeur2' && !!e2.photo && e2.photo.url === PHOTO_REDIM, 'F11 un pseudo seul n\'efface jamais la photo');
    // 7. Les achats (`ots/orders`) gardent leur photo, une lecture ratée n'écrit rien.
    lectureKO = true;
    await fond.envoyer({ from: 'cancale-vc', action: 'vcAchats', achats: [{ id: '90000001', productId: '90000001', nom: 'Article inventé', etat: 'COMPLETED', date: '2026-12-01T10:00:00Z', photo: 'https://images.vestiairecollective.com/produit/90000001-1_1.jpg' }], offset: 0, total: 1, lus: 1, page: '/my-account/purchases/', forme: [], moi: MOI }, vc); await attendre(30);
    dit(lignes.vc_achats === undefined, 'F12 lecture de `vc_achats` ratée ⇒ rien écrit');
    lectureKO = false;
    await fond.envoyer({ from: 'cancale-vc', action: 'vcAchats', achats: [{ id: '90000001', productId: '90000001', nom: 'Article inventé', etat: 'COMPLETED', date: '2026-12-01T10:00:00Z', photo: 'https://images.vestiairecollective.com/produit/90000001-1_1.jpg' }], offset: 0, total: 1, lus: 1, page: '/my-account/purchases/', forme: [], moi: MOI }, vc); await attendre(30);
    const a = ((lignes.vc_achats || {}).achats || {})['90000001'] || {};
    dit(a.photo === 'https://images.vestiairecollective.com/produit/90000001-1_1.jpg', 'F13 l\'achat garde sa photo (Achats la montre)');
    dit((lignes.vc_achats || {}).lecture && lignes.vc_achats.lecture.complet === true, 'F14 une liste entière est dite « complète »');
    dit(!(fond.j.ailleurs || []).some((u) => /vestiaire/i.test(String(u && u.url || u))), 'F15 aucune requête vers Vestiaire');
  });

  // ── A. L'APP ──────────────────────────────────────────────────────────────
  console.log('\nA. L\'app (src/vestiaire/compteVc.js, src/comptesLies.js)');
  await essaie('A', async () => {
    const C = await charger(CVC);
    dit(!!C, 'A0 src/vestiaire/compteVc.js existe');
    if (!C) return;
    const V = (pid, x) => ({ productId: pid, sources: ['ventes'], compte: MOI, titre: 'inventé', ...x });
    const ventes = {
      80000001: V('80000001', { etat: 'ACTION_NEEDED', statutVc: 'shipmentInProgress' }),
      80000002: V('80000002', { etat: 'CANCELLED', statutVc: 'conformityInProgress' }),
      80000003: V('80000003', { etat: 'COMPLETED', statutVc: 'paymentComplete' }),
      80000004: V('80000004', { etat: 'ACTION_NEEDED', compte: AUTRE }),
      80000005: { productId: '80000005', etat: 'ACTION_NEEDED', compte: MOI },   // sans source : pas une vente prouvée
      80000006: V('80000006', { etat: 'CANCELLED', aExpedier: true, sources: ['a-expedier'] }),   // encore « à expédier » : jamais annulée
      80000007: { productId: '80000007', etat: 'CANCELLED', compte: MOI },   // annulée sans liste de Vestiaire : rien
    };
    const lu = { profils: { [MOI]: { nom: PSEUDO, photo: { url: PHOTO_REDIM } }, [AUTRE]: { nom: 'a@b.fr' } }, sante: { [MOI]: { badge: 'EXPERT', vendus: 12, passRate: 0.97, vacances: false } },
      messages: { [MOI]: { messages: 3 } }, offres: { o1: {}, o2: {} }, ventes, achats: false };
    const r = C.resumeCompteVc(MOI, lu, 2);
    dit(r.nom === PSEUDO && r.photo === PHOTO_REDIM, 'A1 le compte : pseudo et photo lus');
    dit(r.infos && r.infos.badge === 'EXPERT' && r.infos.vendus === 12 && r.infos.conformite === 97 && r.infos.vacances === false, 'A2 les infos du compte (badge, vendus, conformité %, vacances)', JSON.stringify(r.infos));
    dit(r.nonLus === 3 && r.offres === 2, 'A3 messages non lus et offres');
    dit(r.ventes && r.ventes.cours === 2 && r.ventes.annulees === 1 && r.ventes.terminees === 1, 'A4 ventes : 2 en cours (dont une « à expédier » au mot annulé), 1 annulée, 1 terminée (autre compte et sans liste de Vestiaire écartés)', JSON.stringify(r.ventes));
    dit(r.achats === null, 'A5 achats jamais lus ⇒ null (« — »), jamais 0');
    dit(C.resumeCompteVc(MOI, { ...lu, achats: { achats: {}, lecture: { complet: true } } }, 2).achats === 0, 'A6 achats lus en entier, aucun ⇒ 0');
    const p = C.resumeCompteVc(MOI, { profils: null, sante: null, messages: null, offres: null, ventes: null, achats: null }, 1);
    dit(p.infos === null && p.nonLus === null && p.offres === null && p.ventes === null && p.achats === null && p.nom === 'n° ' + MOI, 'A7 tout « pas su » ⇒ null partout, le n° du compte');
    const e = C.resumeCompteVc(MOI, {}, 1);
    dit(e.infos === undefined && e.ventes === undefined && e.achats === undefined, 'A8 en cours ⇒ undefined (jamais null ni 0)');
    dit(C.resumeCompteVc(AUTRE, lu, 2).nom === 'n° ' + AUTRE, 'A9 un e-mail n\'est jamais un pseudo');
    const one = C.resumeCompteVc(MOI, { ventes: { 1: { productId: '80000009', sources: ['ventes'], etat: 'ACTION_NEEDED' } } }, 1);
    dit(one.ventes && one.ventes.cours === 1, 'A10 une vente sans compte relevé compte s\'il n\'y a qu\'UN compte');
    const deux = C.resumeCompteVc(MOI, { ventes: { 1: { productId: '80000009', sources: ['ventes'], etat: 'ACTION_NEEDED' } } }, 2);
    dit(deux.ventes && deux.ventes.cours === 0, 'A11 … et n\'entre dans aucun compte s\'il y en a deux');
    const L = await charger(LIES);
    const cl = L.comptesVcLies({ id: MOI, at: '2026-12-11T12:00:00Z', comptes: { [MOI]: '2026-12-11T12:00:00Z' } }, { profils: { [MOI]: { nom: PSEUDO } } }, MOI);
    dit(cl[0] && cl[0].nom === PSEUDO && L.nomCompteLie(cl[0]) === PSEUDO, 'A12 Mes comptes / Connexions : le compte Vestiaire porte son pseudo', JSON.stringify(cl));
    const cp = L.comptesVcLies({ id: MOI, comptes: {} }, { profils: { [MOI]: { nom: PSEUDO, photo: { url: PHOTO_REDIM } }, x: 1 } }, MOI);
    const cpx = L.comptesVcLies({ id: MOI, comptes: {} }, { profils: { [MOI]: { photo: { url: 'https://pub.example.com/profil/x.jpg' } } } }, MOI);
    dit(cp[0] && cp[0].photo === PHOTO_REDIM && cpx[0] && !cpx[0].photo, 'A12b Réglages du compte : la photo de profil Vestiaire (hôte de Vestiaire seulement)', JSON.stringify(cp));
    const cl2 = L.comptesVcLies({ id: MOI, comptes: {} }, {}, MOI);
    // (19 déc., audit de design : « n° compteVc ») sans pseudo, « Compte Vestiaire n° … » (le site nommé, le numéro gardé) ; jamais un identifiant brut.
    dit(cl2[0] && L.nomCompteLie(cl2[0]) === (/^\d{1,15}$/.test(String(MOI)) ? 'Compte Vestiaire n° ' + MOI : 'Compte Vestiaire'), 'A13 sans pseudo lu : « Compte Vestiaire n° … »', L.nomCompteLie(cl2[0] || null));
    dit(L.nomCompteLie({ plateforme: 'vestiaire', id: 'compteVc' }) === 'Compte Vestiaire', 'A13b un identifiant qui n’est pas un numéro ne s’écrit pas (« n° compteVc »)');
    const V4 = fs.readFileSync(path.join(RACINE, 'src/natif/CompteV4.jsx'), 'utf8');
    dit(/vestiaire: \/\^https:\\\/\\\/images\\\.vestiairecollective\\\.com\\\/\(\?:\[\\w=,\.%-\]\{1,60\}\\\/\)\{0,6\}profil/.test(V4), 'A14 l\'app accepte la photo redimensionnée (CompteV4)');
  });

  console.log(`\n${ko ? '❌' : '✅'} audit-vestiaire-tout : ${ok} verts, ${ko} rouge(s)`);
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {}
  process.exit(ko ? 1 : 0);
})();
