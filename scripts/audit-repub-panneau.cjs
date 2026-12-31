// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « REPUBLIER » DANS L'APP — LE PANNEAU COMPLET (20 déc. 2026, repub-photos, ext. 5.740 `repubretouches` + `repubreglages`)
//  Julien (20 déc.) : « retoucher moi-même » chaque photo ; le panneau Republier de l'app COMPLET, comme celui de l'extension.
//  EXÉCUTE, sans aucune donnée réelle :
//   R  la règle des réglages (src/republier/reglagesRepub.js) : rien par défaut ; titre au début / à la fin / remplacer ; prix
//      − / + % ; délai seulement pour « brouillon puis en ligne » ; bornes de l'extension ; le titre d'aperçu = celui que
//      l'extension écrira (`titreAtelier` du VRAI background.js) ;
//   C  la règle des commandes (src/aDistance.js, la copie de l'extension est jugée par audit-a-distance D1) : réglages et plan des
//      photos acceptés ensemble ; refusés : prix 0 ou hors bornes, délai avec un mode, « valider », titre trop long, clé inconnue ;
//   E  le VRAI background.js (scripts/_fond-vm.cjs) : la commande d'UNE republication venue de l'app porte `titreOp`, `prixOp`,
//      `delaiPublication` comme l'atelier (`atelierVersCommande`) ; « tout de suite » ne prend pas de délai ; une BAISSE porte SON
//      plancher (prix mini, sinon achat + 10 %, lu dans `main`) ; `main` illisible ⇒ rien ne part ; le plan des photos voyage ;
//   P  le plan des photos (src/republier/photosRepub.js + retouchePhoto.js) : rien touché ⇒ aucun plan ; SON ordre, une retirée,
//      une retouche ⇒ le plan ; l'extension le repose sur SA liste (`appliquerPlanPhotos`) : l'ordre, sans la retirée ; une photo
//      pas vue ⇒ rien ne part (strict).
//  `--src <arbre>` : juge une autre copie (le code d'avant : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), vm = require('vm'), fs = require('fs');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : ''}`); };
const imp = async (f) => { try { return await import('file://' + path.join(RACINE, f)); } catch (e) { return { __err: String(e && e.message || e) }; } };

(async () => {
  const R = await imp('src/republier/reglagesRepub.js'), A = await imp('src/aDistance.js'), PR = await imp('src/republier/photosRepub.js');
  dit(!R.__err && typeof R.optionsDe === 'function', 'R0 · la règle des réglages est trouvée (src/republier/reglagesRepub.js)', R.__err);
  dit(!A.__err && typeof A.adistCommande === 'function', 'C0 · la règle des commandes est trouvée (src/aDistance.js)', A.__err);
  if (R.__err || A.__err) { console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }

  // ── R · LES RÉGLAGES ──────────────────────────────────────────────────────
  dit(R.optionsDe(R.REGLAGES_DEF, '') === null && R.optionsDe({}, 'vite') === null, 'R1 · par défaut RIEN ne voyage (titre, prix et délai de l’annonce)');
  dit(JSON.stringify(R.optionsDe({ titre: { mode: 'prefixe', valeur: 'NEUF ' } }, '')) === JSON.stringify({ titre: { mode: 'prefixe', valeur: 'NEUF ' } }), 'R2 · « Au début » : le texte voyage');
  dit(R.optionsDe({ titre: { mode: 'prefixe', valeur: '   ' } }, '') === null, 'R2 · « Au début » sans texte ⇒ rien');
  dit(JSON.stringify(R.optionsDe({ titre: { mode: 'remplacer', chercher: 'TL', valeur: '' } }, '')) === JSON.stringify({ titre: { mode: 'remplacer', valeur: '', chercher: 'TL' } }) && R.optionsDe({ titre: { mode: 'remplacer', chercher: '', valeur: 'x' } }, '') === null,
    'R3 · « Remplacer » : le mot cherché est obligatoire (remplacer par rien = l’enlever)');
  dit(JSON.stringify(R.optionsDe({ pct: -10 }, 'vite')) === JSON.stringify({ prix: { pct: -10 } }) && R.optionsDe({ pct: 0 }, '') === null && R.reglagesPropres({ pct: 80 }).pct === 0, 'R4 · le prix : − / + %, 0 = inchangé, hors bornes ⇒ inchangé');
  dit(JSON.stringify(R.optionsDe({ delai: 60 }, '')) === JSON.stringify({ delai: 60 }) && R.optionsDe({ delai: 60 }, 'vite') === null && R.optionsDe({ delai: 60 }, 'horsligne') === null && R.optionsDe({ delai: 2 }, '') === null && JSON.stringify(R.optionsDe({ delai: 15 }, '')) === JSON.stringify({ delai: 15 }),
    'R5 · le délai ne voyage que pour « brouillon puis en ligne », et seulement s’il change (2 min par défaut depuis le 31 déc.)');
  dit(R.reglagesPropres({ titre: { mode: 'prefixe', valeur: 'x'.repeat(200) } }).titre.valeur.length === 80, 'R6 · un texte de titre coupé à 80 (la borne de l’extension)');

  // ── E · LE VRAI background.js ─────────────────────────────────────────────
  const { faireFond } = require('./_fond-vm.cjs');
  const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
  const UID = '111';
  const fond = (lignes = {}) => faireFond({ src: BG, lignes, store: {}, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_un', domain: 'www.vinted.fr', access_token: 'j1' }], onglets: [] });
  let f = null; try { f = fond({ main: { vinted_annonce_numeros: { 20017: { numero: '216', min: '30' }, 20018: { numero: '217', price: '50' }, 20019: { numero: '218', price: '50' } }, vinted_buyprice_by_num: { 217: '40', 218: '40' }, vrm_regle_prix: { v: 1, pct: 88 } } });   /* (23 déc.) SA règle générale */ } catch (e) { dit(false, 'E0 · le vrai background.js démarre dans le vm', String(e && e.message || e)); }
  const g = (n) => { try { return vm.runInContext(`typeof ${n} === 'function' ? ${n} : null`, f.ctx); } catch (_) { return null; } };
  const titreAtelier = f && g('titreAtelier'), commandeRepubMode = f && g('commandeRepubMode'), optionsRepubDist = f && g('optionsRepubDist');
  dit(!!(titreAtelier && commandeRepubMode && optionsRepubDist), 'E0 · l’extension a la commande d’une republication avec SES réglages (`optionsRepubDist`)');
  if (titreAtelier) {
    const cas = [['Nike Shox TL Hyper Royal Blue 42', { mode: 'prefixe', valeur: 'NEUF ' }], ['Nike Shox TL', { mode: 'suffixe', valeur: ' · état neuf' }], ['Nike Shox TL TL', { mode: 'remplacer', chercher: 'TL', valeur: 'Tl' }], ['Air  Max', { mode: 'remplacer', chercher: 'Max', valeur: '' }]];
    dit(cas.every(([b, op]) => R.titreApres(b, op) === titreAtelier(b, op)), 'R7 · le titre montré dans l’app = celui que l’extension écrira (`titreAtelier`)', cas.map(([b, op]) => [R.titreApres(b, op), titreAtelier(b, op)]));
    // R8 (20 déc., vu au banc republier-reglages : « Comme neuvesNike ») ce qu'il TAPE dans l'app, sans espace, arrive SÉPARÉ :
    // les options bâties par l'app (optionsDe), passées à la VRAIE règle de l'extension.
    const ecrit = (base, mode, valeur) => { const o = R.optionsDe({ titre: { mode, valeur } }, 'vite'); return o && o.titre ? titreAtelier(base, o.titre) : null; };
    const r8 = [ecrit('Nike Air Max 90', 'prefixe', 'Comme neuves'), ecrit('Nike Air Max 90', 'suffixe', 'TBE'), ecrit('Nike Air Max 90', 'prefixe', 'NEUF '), ecrit('Nike', 'prefixe', 'x'.repeat(80))];
    dit(r8[0] === 'Comme neuves Nike Air Max 90' && r8[1] === 'Nike Air Max 90 TBE' && r8[2] === 'NEUF Nike Air Max 90' && R.optionsDe({ titre: { mode: 'prefixe', valeur: 'x'.repeat(80) } }).titre.valeur.length <= 80 && r8[3] === 'x'.repeat(79) + ' Nike',
      'R8 · « au début » / « à la fin » : le texte tapé arrive séparé du titre par une espace (jamais « Comme neuvesNike »), 80 au plus', r8);
  }

  // ── C · LA COMMANDE ──────────────────────────────────────────────────────
  const plan = { vues: ['ph1', 'ph2', 'ph3'], photos: [{ k: 'ph2' }, { k: 'ph1', r: { q: 1, zoom: 1.2 } }] };
  const cmd = (args) => { const d = { v: 1, geste: 'republier', site: 'vinted', compte: UID, args, pour: '0a1b2c3d-0000-4000-8000-00000000abcd', demandeLe: '2026-12-20T19:00:00.000Z', confirme: true }; d.empreinte = A.adistEmpreinte(d); return A.adistCommande(d); };
  const c1 = cmd({ id: '20017', options: { titre: { mode: 'prefixe', valeur: 'NEUF ' }, prix: { pct: -10 }, delai: 30 }, photos: plan });
  dit(!c1.refus && c1.args.options && c1.args.options.prix.pct === -10 && c1.args.options.delai === 30 && c1.args.photos && c1.args.photos.photos.length === 2, 'C1 · réglages + plan des photos ⇒ une commande, tout rangé', c1);
  const c2 = cmd({ id: '20017', mode: 'vite', options: { prix: { pct: 5 } } });
  dit(!c2.refus && c2.args.mode === 'vite' && c2.args.options.prix.pct === 5, 'C2 · « tout de suite » + prix : acceptée', c2);
  const refus = [
    ['prix 0', { id: '20017', options: { prix: { pct: 0 } } }], ['prix −60 %', { id: '20017', options: { prix: { pct: -60 } } }],
    ['délai avec « tout de suite »', { id: '20017', mode: 'vite', options: { delai: 30 } }], ['délai 0', { id: '20017', options: { delai: 0 } }],
    ['« valider » + réglages', { id: '20017', mode: 'valider', options: { prix: { pct: -5 } } }], ['titre 81 caractères', { id: '20017', options: { titre: { mode: 'prefixe', valeur: 'x'.repeat(81) } } }],
    ['clé inconnue', { id: '20017', options: { description: 'x' } }], ['réglages vides', { id: '20017', options: {} }],
    ['remplacer sans mot', { id: '20017', options: { titre: { mode: 'remplacer', chercher: ' ', valeur: 'x' } } }],
  ];
  const mal = refus.filter(([, a]) => !cmd(a).refus).map(([q]) => q);
  dit(!mal.length, 'C3 · refusées (rien ne part) : prix 0 / hors bornes, délai avec un mode ou nul, « valider », titre trop long, clé inconnue, vide, remplacer sans mot', mal);

  if (f && commandeRepubMode && optionsRepubDist && !c1.refus && !c2.refus) {
    const e1 = commandeRepubMode(UID, c1.args, { num: '216' });
    dit(e1.cmd === 'recreerVinted' && e1.titreOp && e1.titreOp.mode === 'prefixe' && e1.titreOp.valeur === 'NEUF ' && e1.prixOp && e1.prixOp.pct === -10 && e1.delaiPublication === 30 && e1.photos && e1.num === '216',
      'E1 · la commande de l’app devient celle de l’atelier : `titreOp`, `prixOp`, `delaiPublication`, SES photos, le N°', e1);
    const e2 = commandeRepubMode(UID, c2.args, null);
    dit(e2.delaiPublication === 0 && e2.prixOp && e2.prixOp.pct === 5, 'E2 · « tout de suite » garde SON court délai au hasard (0 ⇒ 45–75 s), jamais un délai venu d’ailleurs', e2);
    const e0 = commandeRepubMode(UID, { id: '20017' }, null);
    dit(!('titreOp' in e0) && !('prixOp' in e0) && !('delaiPublication' in e0) && !('photos' in e0), 'E3 · sans réglage, la commande d’avant, à l’identique');
    const b1 = await optionsRepubDist(UID, { id: '20017', options: { prix: { pct: -10 } } });
    const b2 = await optionsRepubDist(UID, { id: '20018', options: { prix: { pct: -20 } } });
    dit(b1.cmd && b1.cmd.plancher === 30 && b2.cmd && b2.cmd.plancher === 44, 'E4 · une BAISSE porte SON plancher : prix mini (30 €), sinon SA règle générale (88 % de 50 € ⇒ 44 €, jamais l’achat)', { b1: b1.cmd && b1.cmd.plancher, b2: b2.cmd && b2.cmd.plancher });
    let f2 = null; try { f2 = fond({ main: { vinted_annonce_numeros: { 20018: { numero: '217', price: '50' } }, vinted_buyprice_by_num: { 217: '40' } } }); } catch (_) {}
    const b3 = f2 ? await f2.ctx.optionsRepubDist(UID, { id: '20018', options: { prix: { pct: -20 } } }) : null;
    dit(b3 && b3.cmd && b3.cmd.plancher == null, 'E4b · (23 déc.) achat seul, ni prix mini ni règle ⇒ AUCUN plancher « achat + 10 % »', b3 && b3.cmd);
    const h = await optionsRepubDist(UID, { id: '20017', options: { prix: { pct: 10 } } });
    dit(h.cmd && h.cmd.plancher === undefined, 'E5 · une hausse ne lit aucun plancher (la garde du prix de l’extension la juge)');
    const lireMain0 = f.ctx.lireMain; f.ctx.lireMain = async () => null;
    const x = await optionsRepubDist(UID, { id: '20017', options: { prix: { pct: -10 } } });
    f.ctx.lireMain = lireMain0;
    dit(x.refus && x.refus.rienParti === true && !x.cmd, 'E6 · `main` illisible pendant une baisse ⇒ rien ne part (pas su ≠ pas de plancher)', x);
  }

  // ── P · LE PLAN DES PHOTOS ─────────────────────────────────────────────────
  if (!PR.__err) {
    const U = (i) => `https://images1.vinted.net/t/01_0121e_Photo${i}Abc/f800/${i}.jpeg`;
    const liste = PR.__err ? [] : [1, 2, 3].map((i) => ({ k: `01_0121e_Photo${i}Abc`, u: U(i) }));
    const RP = await imp('src/republier/retouchePhoto.js');
    dit(!RP.__err && liste.every((x) => RP.cleDePhoto(x.u) === x.k), 'P0 · l’identité d’une photo : le dossier de son fichier (la règle de l’extension)');
    dit(PR.planDe(null, liste) === null && PR.planDe({}, liste) === null, 'P1 · rien touché ⇒ aucun plan (les photos partent telles que lues)');
    const K = (i) => `01_0121e_Photo${i}Abc`;
    const etat = { ordre: [K(3), K(1), K(2)], retirees: [K(2)], r: { [K(1)]: { q: 1, zoom: 1.5 } } };
    const p = PR.planDe(etat, liste);
    dit(p && JSON.stringify(p.vues) === JSON.stringify([K(1), K(2), K(3)]) && p.photos.map((x) => x.k).join() === [K(3), K(1)].join() && p.photos[1].r && p.photos[1].r.q === 1, 'P2 · SON ordre, la retirée sortie, SA retouche ⇒ le plan', p);
    const c = cmd({ id: '20017', photos: p });
    dit(!c.refus, 'P3 · ce plan passe la règle des commandes', c);
    const GA = f ? (() => { try { return vm.runInContext('GARDES_APP', f.ctx); } catch (_) { return null; } })() : null;
    const app = GA && typeof GA.appliquerPlanPhotos === 'function' ? GA.appliquerPlanPhotos : null;
    if (app) {
      const urls = liste.map((x) => x.u);
      const r1 = c.refus ? null : app(urls, [], c.args.photos);
      const ordre = r1 && Array.isArray(r1.urls) ? r1.urls : r1 && Array.isArray(r1.photos) ? r1.photos.map((x) => x.u || x.url || x) : null;
      dit(!!r1 && r1.ok === true && JSON.stringify(r1.urls) === JSON.stringify([U(3), U(1)]) && r1.retouches && r1.retouches[0] === null && r1.retouches[1] && r1.retouches[1].q === 1,
        'P4 · l’extension repose le plan sur SA liste : la 3 en couverture, puis la 1, la 2 retirée', r1);
      const r2 = c.refus ? null : app(urls.slice(0, 2), [], c.args.photos);
      dit(!!r2 && r2.ok === false && r2.code === 'photos-changees', 'P5 · une photo VUE qui n’est plus dans l’annonce ⇒ rien ne part (la liste a changé depuis qu’il l’a vue)', r2);
    } else dit(false, 'P4 · `appliquerPlanPhotos` trouvé dans le vrai background.js (GARDES_APP)');
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
