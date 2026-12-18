#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « PREMIERS PAS » (15 déc. 2026) — une case n'est JAMAIS cochée sans donnée reçue
// ═══════════════════════════════════════════════════════════════════════════
// Julien (15 déc.) : le premier jour guidé ; chaque étape se coche SEULE quand VRM le CONSTATE, par une donnée réellement
// reçue, jamais sur un clic « c'est fait ». « Pas su » n'est jamais « fait ». Cet audit EXÉCUTE la règle pure
// src/premiersPas/regle.js et vérifie :
//   A. chaque étape : rien lu ⇒ rien coché ; « pas su » (null) ⇒ jamais fait ; la preuve exacte (une session Leboncoin vue
//      n'est pas « Mes annonces » lues ; une adresse déclarée n'est pas prouvée ; un compte eBay implicite ne prouve rien ;
//      un compte d'achat ne compte pas comme compte de vente) ;
//   B. L'INVARIANT, sur des milliers de combinaisons tirées au hasard (graine fixe) : une étape « fait » a TOUJOURS sa
//      donnée reçue (jamais `undefined` ni `null`) ; « fini » ⇒ chaque étape requise est faite ;
//   C. la carte d'Aujourd'hui : jamais au propriétaire ni sur un « pas su », jamais à un compte d'avant, jamais fermée,
//      jamais en même temps que « Bien démarrer », jamais pendant une lecture ;
//   D. le branchement : la page est MONTÉE (`tab==='premierspas'`), joignable par un lien et depuis les deux menus du
//      compte ; la carte est rendue par « Bien démarrer » ; rien dans l'écran n'écrit « fait » (sa seule écriture : le « × ») ;
//      rien ne s'ouvre seul au démarrage ;
//   E. chaque phrase produite existe dans les cinq langues ; F. le visuel : un seul plein, mouvement réduit respecté,
//      aucune couleur interdite.
//
//   node scripts/audit-premiers-pas.cjs                  tout
//   node scripts/audit-premiers-pas.cjs --mutation=NOM   une règle réaffaiblie (doit rougir)
//   node scripts/audit-premiers-pas.cjs --prouve         chaque mutation doit rougir
//   node scripts/audit-premiers-pas.cjs --arbre=DOSSIER  juge un autre arbre (git archive <avant> | tar -x -C DOSSIER)
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');

const MUTATIONS = {
  'passu-vaut-fait': ["if (b.etat === 'passu') return e(cle, 'passu'", "if (b.etat === 'passu') return e(cle, 'fait'"],
  'session-lbc': ["site('leboncoin', f.leboncoin, (c) => c.annoncesLues)", "site('leboncoin', f.leboncoin, (c) => c.lu)"],
  'lu-sans-date': ['const luA = (v) => { const t = nb(v); return t != null && t > 0; };', 'const luA = (v) => true;'],
  'adresse-declaree': ["ad.filter((a) => a && a.etat === 'prouvee')", 'ad.filter((a) => a)'],
  'abonnement-sans': ["else etAbo = e('abonnement', 'afaire'", "else etAbo = e('abonnement', 'fait'"],
  'ebay-implicite': ['else if (L.some((c) => c && !c.delie && !c.implicite))', 'else if (L.length)'],
  'achat-vaut-vente': ["vinted.filter((c) => c.role !== 'achats')", 'vinted'],
  // (17 déc., accompagnement-app) les premiers gestes
  'prix-sans-prix': ["const prix = n(g.prix) ? e('prix', 'fait'", "const prix = (n(g.prix) || n(g.articles)) ? e('prix', 'fait'"],
  'bordereau-a-poster': ["const bord = n(g.imprimes) ? e('bordereau', 'fait'", "const bord = (n(g.imprimes) || n(g.aPoster)) ? e('bordereau', 'fait'"],
  'urssaf-devine': ["const urssaf = typeof g.regime === 'string' && g.regime ?", "const urssaf = true ?"],
  'nuage-ko-fait': ["if (!g || typeof g !== 'object') return ETAPES_GESTES.map((cle) => e(cle, 'passu'", "if (!g || typeof g !== 'object') return ETAPES_GESTES.map((cle) => e(cle, 'fait'"],
  'maj-vaut-fait': ["if (b.etat === 'fait' && b.raison === 'maj') return e(cle, 'afaire'", "if (b.etat === 'fait' && b.raison === 'maj') return e(cle, 'fait'"],
  'installee-pas-faite': ["if (i.cas === 'installee') return [e('installer', 'fait')];", "if (i.cas === 'installee') return [e('installer', 'afaire')];"],
  'installer-ordinateur': ["if (!i || typeof i !== 'object' || !i.cas) return [];", "if (!i || typeof i !== 'object') return [];"],
  'carte-proprio': ['if (exemple || proprietaire !== false || bienDemarrer) return false;', 'if (exemple || proprietaire === true) return false;'],
};

// (17 déc.) les mutations de src/installer/tuto.js (le cas de l'appareil).
const MUTATIONS_TUTO = {
  'safari-dans-une-app': ["if (DANS_UNE_APP.test(u)) return 'iphone-autre';", ''],
  'ipad-oublie': ["return /\\bMacintosh\\b/.test(u) && Number(pointsTactiles) > 1;", 'return false;'],
  'menu-devine': ["if (!m) return 'les-deux';", "if (!m) return 'points';"],
  'installee-ignoree': ["if (installee) return 'installee';", ''],
  'inscription-partout': ["if (cas !== 'iphone-safari' || deja ||", "if (!cas || deja ||"],
  'inscription-deux-fois': ["if (cas !== 'iphone-safari' || deja || astucesCoupees", "if (cas !== 'iphone-safari' || astucesCoupees"],
  'inscription-vieux': ['return age >= -60e3 && age <= DUREE_TUTO_INSCRIPTION;', 'return true;'],
  'inscription-proprio': ["|| exemple || proprietaire !== false) return false;", "|| exemple || proprietaire === true) return false;"],
};
Object.assign(MUTATIONS, Object.fromEntries(Object.keys(MUTATIONS_TUTO).map((k) => [k, MUTATIONS_TUTO[k]])));
const arg = process.argv.slice(2);
const mut = (arg.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const arbre = path.resolve((arg.find((a) => a.startsWith('--arbre=')) || '').split('=')[1] || path.join(__dirname, '..'));
if (arg.includes('--prouve')) {
  let ok = 0;
  for (const m of Object.keys(MUTATIONS)) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m, ...arg.filter((a) => a.startsWith('--arbre='))], { encoding: 'utf8' });
    const rouges = (r.stdout.match(/^❌/gm) || []).length;
    console.log(`${r.status !== 0 && rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges} rouge(s)`);
    if (r.status !== 0 && rouges) ok++;
  }
  console.log(`\n${ok}/${Object.keys(MUTATIONS).length} mutations attrapées.`);
  process.exit(ok === Object.keys(MUTATIONS).length ? 0 : 1);
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, detail = '') => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? '\n     ' + String(detail).slice(0, 400) : ''}`); };
const lire = (rel) => { try { return fs.readFileSync(path.join(arbre, rel), 'utf8'); } catch (_) { return null; } };
const fin = () => { console.log(`\n${verts} verts, ${rouges} rouges.`); process.exit(rouges ? 1 : 0); };
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

(async () => {
  let src = lire('src/premiersPas/regle.js');
  dit(!!src, 'la règle existe : src/premiersPas/regle.js (chaque étape cochée sur une preuve)');
  if (!src) { dit(false, 'sans la règle, aucune case ne peut se juger'); fin(); }
  if (mut && !MUTATIONS_TUTO[mut]) {
    const m = MUTATIONS[mut]; if (!m) { console.log('mutation inconnue : ' + mut); process.exit(2); }
    if (!src.includes(m[0])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); }
    src = src.replace(m[0], m[1]);
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-pp-'));
  fs.writeFileSync(path.join(dir, 'regle.mjs'), src);
  // (16 déc.) la date de début vit dans debut.js (hors du morceau App) : copiée à côté, la règle l'importe.
  fs.writeFileSync(path.join(dir, 'debut.js'), lire('src/premiersPas/debut.js') || '');
  // (17 déc.) le tuto « écran d'accueil » : src/installer/tuto.js (et le navigateur qu'il lit), copiés à côté.
  let srcTuto = lire('src/installer/tuto.js') || '';
  if (mut && MUTATIONS_TUTO[mut]) { const m = MUTATIONS_TUTO[mut]; if (!srcTuto.includes(m[0])) { console.log('❌ ancre de mutation introuvable : ' + mut); process.exit(1); } srcTuto = srcTuto.replace(m[0], m[1]); }
  fs.writeFileSync(path.join(dir, 'tuto.mjs'), srcTuto.replace("'../navigateurIci.js'", "'./navigateurIci.mjs'"));
  fs.writeFileSync(path.join(dir, 'navigateurIci.mjs'), lire('src/navigateurIci.js') || '');
  // Les aides du compte (src/accueilReste/aides.js, pur) : là où « offert » est rangé.
  fs.writeFileSync(path.join(dir, 'aides.mjs'), lire('src/accueilReste/aides.js') || '');
  let R, TU = null, AI = null;
  try { R = await import(pathToFileURL(path.join(dir, 'regle.mjs')).href); try { TU = srcTuto ? await import(pathToFileURL(path.join(dir, 'tuto.mjs')).href) : null; } catch (_) { TU = null; } try { AI = await import(pathToFileURL(path.join(dir, 'aides.mjs')).href); } catch (_) { AI = null; } }
  finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }

  const T = Date.UTC(2026, 11, 15, 10);
  const A = '111', B = '222', C = '333';
  const ok = { etat: 'fait', raison: 'ici' };
  const tout = (o = {}) => ({
    brancher: { installer: ok, connecter: ok }, telephone: false, plateformes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'],
    vinted: [{ vinted_user_id: A, login: 'boutique_a' }, { vinted_user_id: B, login: 'atelier_b' }], roles: {},
    lus: { [A]: T, [B]: T },
    leboncoin: [{ id: 'l1', nom: 'lbc', lu: T, annoncesLues: T }], vestiaire: [{ id: 'v1', nom: 'vc', lu: T }],
    ebay: [{ id: 'principal', nom: 'eb', delie: false }], kops: [], emails: { ok: true, cloisonnee: true, adresses: { 'a@exemple.fr': { etat: 'prouvee' } } },
    abonnement: { etat: 'essai', jours: 3 }, gestes: { prix: 1, articles: 3, imprimes: 1, aPoster: 0, regime: 'micro' }, ...o,
  });
  const et = (f) => R.etapesPremiersPas(f);
  const de = (f, cle) => et(f).find((x) => x.cle === cle) || {};

  // ── A. Chaque étape ─────────────────────────────────────────────────────────
  { const s = R.etatPremiersPas(et(tout()));
    dit(s.fini === true && s.faites === s.total && s.total === 11, 'A1 tout reçu ⇒ « Tout est capté » (11 requises : 8 sites + 3 premiers gestes ; Kops et comptes d’achat facultatifs)', JSON.stringify(s.etapes.map((x) => x.cle + ':' + x.etat))); }
  { const L = et({});
    dit(!L.some((x) => x.etat === 'fait'), 'A2 rien lu ⇒ aucune case cochée', JSON.stringify(L.map((x) => x.cle + ':' + x.etat)));
    dit(R.etatPremiersPas(L).fini === false, 'A2b rien lu ⇒ jamais « fini »'); }
  // (17 déc.) Le robot ne désigne pas une étape plus loin pendant qu'une étape d'AVANT se lit : sinon il saute en arrière.
  { const E = (cle, etat) => ({ cle, etat });
    const c1 = R.etatPremiersPas([E('extension', 'lecture'), E('emails', 'afaire'), E('abonnement', 'fait')]).courante;
    const c2 = R.etatPremiersPas([E('extension', 'fait'), E('brancher', 'attend'), E('emails', 'afaire')]).courante;
    const c3 = R.etatPremiersPas([E('extension', 'afaire'), E('emails', 'lecture')]).courante;
    dit(c1 === null && c2 === 'emails' && c3 === 'extension', 'A2c étape courante dans l’ordre : une étape d’avant en lecture ⇒ aucune (« Je vérifie… »), une en attente est passée', JSON.stringify([c1, c2, c3])); 
    const p1 = R.etatPremiersPas([E('extension', 'fait'), E('vinted', 'lecture'), E('leboncoin', 'afaire')]);
    const p2 = R.etatPremiersPas([E('extension', 'fait'), E('brancher', 'attend'), E('emails', 'afaire')]);
    dit(p1.courante === null && p1.place === 'vinted' && p2.place === 'emails', 'A2d la place de l’étape dite par le robot est tenue pendant sa lecture (aucune rangée qui revient puis repart)', JSON.stringify([p1.place, p2.place]));
    const o1 = R.etatPremiersPas([E('extension', 'fait'), E('vinted', 'afaire'), E('emails', 'afaire'), E('prix', 'afaire')]);
    const o2 = R.etatPremiersPas([E('extension', 'fait'), E('prix', 'afaire'), E('vinted', 'afaire'), E('emails', 'fait')]);
    dit(o1.courante === 'emails' && o2.courante === 'vinted', 'A2e le robot suit l’ordre de l’écran (Étapes, puis sites, puis gestes) : l’étape suivante est la rangée d’en dessous', JSON.stringify([o1.courante, o2.courante])); }
  { const nul = { brancher: { installer: { etat: 'passu' }, connecter: { etat: 'passu' } }, vinted: null, lus: null, leboncoin: null, vestiaire: null, ebay: null, kops: null, emails: null, abonnement: { etat: 'pas-su' }, gestes: null, plateformes: ['vinted', 'leboncoin', 'vestiaire', 'ebay'] };
    const L = et(nul);
    dit(!L.some((x) => x.etat === 'fait'), 'A3 « pas su » partout ⇒ aucune case cochée', JSON.stringify(L.map((x) => x.cle + ':' + x.etat)));
    dit(L.filter((x) => R.requise(x)).every((x) => x.etat === 'passu'), 'A3b « pas su » se dit « pas su » (jamais « à faire » inventé)', JSON.stringify(L.map((x) => x.cle + ':' + x.etat))); }
  dit(de(tout({ brancher: { installer: ok, connecter: { etat: 'passu', raison: 'vrm-passu' } } }), 'brancher').etat === 'passu', 'A4 la connexion pas sue ⇒ « Brancher VRM » pas cochée');
  dit(de(tout({ brancher: { installer: { etat: 'lecture' }, connecter: { etat: 'lecture' } } }), 'extension').etat === 'lecture', 'A4b l’extension en lecture ⇒ « Je vérifie », pas cochée');
  { const v = de(tout({ lus: { [A]: T } }), 'vinted');
    dit(v.etat === 'afaire' && v.n === 1 && v.total === 2 && v.compte === 'atelier_b', 'A5 un compte de vente pas encore lu ⇒ « 1 sur 2 », il est nommé', JSON.stringify(v)); }
  dit(de(tout({ lus: {} }), 'vinted').etat !== 'fait', 'A5b aucune date de lecture ⇒ pas coché');
  dit(de(tout({ lus: { [A]: 0, [B]: '' } }), 'vinted').etat !== 'fait', 'A5c une date nulle ou vide n’est pas une lecture');
  dit(de(tout({ vinted: [] }), 'vinted').etat === 'afaire', 'A5d aucun compte Vinted relié ⇒ « à faire »');
  { const f = tout({ vinted: [{ vinted_user_id: A, login: 'a' }, { vinted_user_id: C, login: 'achat_c' }], roles: { [C]: 'achats' }, lus: { [A]: T } });
    dit(de(f, 'vinted').etat === 'fait', 'A6 le compte de vente lu ⇒ Vinted coché (le compte d’achat n’en fait pas partie)');
    dit(de(f, 'achats').etat === 'afaire' && R.requise(de(f, 'achats')), 'A6b un compte d’achat déclaré pas lu ⇒ « Comptes d’achat » à faire, et compté'); }
  dit(de(tout(), 'achats').etat === 'facultatif' && !R.requise(de(tout(), 'achats')), 'A6c aucun compte d’achat ⇒ facultatif, hors du compte');
  dit(de(tout({ leboncoin: [{ id: 'l1', nom: 'lbc', lu: T, annoncesLues: null }] }), 'leboncoin').etat !== 'fait', 'A7 Leboncoin : une session vue sans « Mes annonces » lues ⇒ pas coché');
  dit(de(tout({ leboncoin: [{ id: 'l1', lu: T, annoncesLues: T }, { id: 'l2', lu: T, annoncesLues: null }] }), 'leboncoin').etat === 'afaire', 'A7b deux comptes Leboncoin, un seul lu ⇒ pas coché');
  dit(de(tout({ leboncoin: [], plateformes: ['vinted'] }), 'leboncoin').etat === 'inutile', 'A7c Leboncoin pas choisi, aucun compte ⇒ hors du compte');
  dit(de(tout({ vestiaire: [{ id: 'v1', lu: null }] }), 'vestiaire').etat !== 'fait', 'A8 Vestiaire sans lecture ⇒ pas coché');
  dit(de(tout({ ebay: [{ id: 'x', delie: true }] }), 'ebay').etat === 'afaire', 'A9 eBay délié ⇒ « relie-le »');
  dit(de(tout({ ebay: [{ id: 'principal', implicite: true }] }), 'ebay').etat !== 'fait', 'A9b un compte eBay implicite ne prouve rien');
  dit(de(tout({ ebay: undefined }), 'ebay').etat === 'lecture', 'A9c registre eBay en lecture ⇒ « Je vérifie »');
  dit(de(tout({ emails: { ok: true, cloisonnee: true, adresses: { 'a@exemple.fr': { etat: 'envoye' } } } }), 'emails').etat === 'afaire', 'A10 une adresse déclarée, pas prouvée ⇒ pas cochée');
  dit(de(tout({ emails: null }), 'emails').etat === 'passu', 'A10b preuves pas lues ⇒ « pas su »');
  dit(de(tout({ abonnement: { etat: 'sans' } }), 'abonnement').etat === 'afaire', 'A11 jamais abonné ⇒ « Commence ton essai »');
  dit(de(tout({ abonnement: { etat: 'chargement' } }), 'abonnement').etat === 'lecture' && de(tout({ abonnement: { etat: 'pas-su' } }), 'abonnement').etat === 'passu', 'A11b abonnement en lecture ou pas su ⇒ pas coché');
  dit(de(tout({ kops: [{ id: 'harvest_1_achats_tiers_t3' }] }), 'kops').etat === 'fait' && R.etatPremiersPas(et(tout())).total === R.etatPremiersPas(et(tout({ kops: [{ id: 'x' }] }))).total, 'A12 Kops lu ⇒ coché, sans changer le total (facultatif)');
  dit(de(tout({ kops: null }), 'kops').etat !== 'fait', 'A12b Kops pas su ⇒ pas coché');

  // ── G. Les premiers gestes (17 déc.) ───────────────────────────────────────
  { const g = (x) => tout({ gestes: { prix: 0, articles: 3, imprimes: 0, aPoster: 0, regime: null, ...x } });
    dit(['prix', 'bordereau', 'urssaf'].every((c) => de(tout({ gestes: undefined }), c).etat === 'lecture'), 'G1 nuage pas encore lu ⇒ les trois gestes « Je vérifie », pas cochés');
    dit(['prix', 'bordereau', 'urssaf'].every((c) => de(tout({ gestes: null }), c).etat === 'passu'), 'G2 lecture du nuage ratée ⇒ « pas su » (jamais « fait », jamais « à faire »)');
    dit(de(g({}), 'prix').etat === 'afaire' && de(g({ prix: 2 }), 'prix').etat === 'fait', 'G3 des articles sans prix d’achat ⇒ à faire ; un prix posé ⇒ coché');
    dit(de(g({ articles: 0 }), 'prix').etat === 'attend' && de(g({ articles: null }), 'prix').etat === 'passu', 'G3b aucun article ⇒ « dès ton premier article » ; articles pas sus ⇒ « pas su »');
    dit(de(g({ aPoster: 2 }), 'bordereau').etat === 'afaire' && de(g({ aPoster: 2 }), 'bordereau').n === 2, 'G4 des colis à poster, rien imprimé ⇒ à faire, avec leur nombre');
    dit(de(g({ aPoster: 0 }), 'bordereau').etat === 'attend' && de(g({ aPoster: null }), 'bordereau').etat === 'attend', 'G4b aucun colis à poster (ou pas su) ⇒ « dès ta première vente », jamais coché');
    dit(de(g({ imprimes: 1 }), 'bordereau').etat === 'fait', 'G4c un bordereau imprimé ⇒ coché');
    dit(de(g({}), 'urssaf').etat === 'afaire' && de(g({ regime: 'micro' }), 'urssaf').etat === 'fait' && de(g({ regime: '' }), 'urssaf').etat === 'afaire', 'G5 statut pas choisi ⇒ à faire (jamais deviné) ; choisi ⇒ coché');
    const s = R.etatPremiersPas(et(g({})));
    dit(!s.fini && s.courante === 'prix', 'G6 sites faits, gestes pas faits ⇒ pas fini, l’étape en cours = le prix d’achat', JSON.stringify(s.courante)); }

  // (17 déc., audit UX n° 3) Une extension dépassée ne s'affiche jamais « Fait ».
  dit(de(tout({ brancher: { installer: { etat: 'fait', raison: 'maj' }, connecter: ok } }), 'extension').etat === 'afaire' && R.clePhrase(de(tout({ brancher: { installer: { etat: 'fait', raison: 'maj' }, connecter: ok } }), 'extension')) === 'pp.s.extension.maj', 'A13 extension pas à la version attendue ⇒ « À mettre à jour », jamais cochée');

  // ── I. Mettre VRM sur l'écran d'accueil (17 déc.) ───────────────────────────
  { dit(et(tout()).every((x) => x.cle !== 'installer') && et(tout({ installer: { cas: null } })).every((x) => x.cle !== 'installer'), 'I1 ordinateur (ou appareil pas lu) ⇒ pas d’étape « écran d’accueil »');
    dit(de(tout({ installer: { cas: 'installee' } }), 'installer').etat === 'fait', 'I2 ouverte depuis l’écran d’accueil ⇒ cochée seule');
    dit(['iphone-safari', 'iphone-autre', 'android', 'android-invite'].every((c) => de(tout({ installer: { cas: c } }), 'installer').etat === 'afaire'), 'I3 téléphone pas installé ⇒ à faire');
    const s = R.etatPremiersPas(et(tout({ installer: { cas: 'iphone-safari' } })));
    dit(!s.fini && s.courante === 'installer', 'I4 tout le reste fait ⇒ l’étape en cours = l’écran d’accueil', JSON.stringify(s.courante));
    dit(!!TU, 'I5 la règle du tuto se charge (src/installer/tuto.js)');
    if (TU) {
      const IOS18 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
      const IOS26 = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1';
      const CRIOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1';
      const INSTA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari/604.1 Instagram 350.0.0.0.0';
      const IPAD = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15';
      const ANDR = 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
      const MAC = IPAD, WIN = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
      dit(TU.casInstallation({ ua: IOS18 }) === 'iphone-safari' && TU.casInstallation({ ua: IPAD, pointsTactiles: 5 }) === 'iphone-safari', 'I6 iPhone ou iPad dans Safari ⇒ les trois gestes');
      dit(TU.casInstallation({ ua: CRIOS }) === 'iphone-autre' && TU.casInstallation({ ua: INSTA }) === 'iphone-autre', 'I7 Chrome sur iPhone, Instagram (navigateur d’une app) ⇒ « Ouvre vrm.center dans Safari »');
      dit(TU.casInstallation({ ua: ANDR, invite: true }) === 'android-invite' && TU.casInstallation({ ua: ANDR }) === 'android', 'I8 Android : le bouton « Installer » du navigateur s’il l’offre, sinon « ⋮ puis Installer »');
      dit(TU.casInstallation({ ua: MAC, pointsTactiles: 0 }) === null && TU.casInstallation({ ua: WIN }) === null, 'I9 ordinateur ⇒ rien');
      dit(TU.casInstallation({ ua: IOS18, installee: true }) === 'installee' && TU.casInstallation({ ua: ANDR, installee: true, invite: true }) === 'installee', 'I10 déjà sur l’écran d’accueil ⇒ « installée », partout');
      dit(TU.menuSafari(IOS26) === 'points' && TU.menuSafari(IOS18) === 'partager' && TU.menuSafari('Mozilla/5.0 (iPhone)') === 'les-deux', 'I11 Safari 26 : « ⋯ puis Partager » ; plus ancien : Partager ; pas su : les deux, dits');
      dit(TU.etapesTuto('iphone-safari', IOS18).map((x) => x.cle).join() === 'partager,accueil,ajouter' && TU.etapesTuto('iphone-safari', IOS26)[0].cle === 'points', 'I12 trois étapes sur iPhone (Partager, « Sur l’écran d’accueil », « Ajouter »)');
      const dicos = {}; for (const l of ['fr', 'en', 'es', 'it', 'de']) dicos[l] = new Set([...(lire(`src/i18n/langues/${l}/premiersPas.js`) || '').matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]));
      const cles = new Set(); for (const c of TU.CAS_INSTALLER) for (const x of TU.etapesTuto(c, IOS18).concat(TU.etapesTuto(c, IOS26), TU.etapesTuto(c, 'iPhone'))) cles.add('pp.inst.e.' + x.cle);
      const manque = []; for (const c of cles) for (const l of Object.keys(dicos)) if (!dicos[l].has(c)) manque.push(`${l}:${c}`);
      dit(!manque.length, 'I13 chaque étape du tuto a sa ligne dans les cinq langues', manque.join(', '));
      // (17 déc., Julien : « quand la personne crée son compte, un tuto… ») OFFERT UNE FOIS À L'INSCRIPTION.
      const H0 = Date.UTC(2026, 11, 17, 10), neuf = new Date(H0 - 3600e3).toISOString(), vieux = new Date(H0 - 5 * 864e5).toISOString();
      const o = (x) => TU.tutoAOffrirInscription({ cas: 'iphone-safari', creeLe: neuf, maintenant: H0, proprietaire: false, ...x });
      dit(typeof TU.tutoAOffrirInscription === 'function' && o({}) === true, 'I14 iPhone Safari, compte créé il y a une heure, jamais offert ⇒ le tuto s’ouvre UNE fois');
      dit(['iphone-autre', 'android', 'android-invite', 'installee', null].every((c) => o({ cas: c }) === false), 'I15 seulement iPhone/iPad dans Safari, pas encore installée (ailleurs : l’étape de Premiers pas suffit)');
      dit(o({ deja: true }) === false && o({ creeLe: vieux }) === false && o({ creeLe: '' }) === false, 'I16 déjà offert, compte d’avant, date pas sue ⇒ jamais');
      dit(o({ proprietaire: true }) === false && o({ proprietaire: undefined }) === false && o({ exemple: true }) === false && o({ astucesCoupees: true }) === false, 'I17 propriétaire (ou pas su), exemple, astuces coupées ⇒ jamais');
      // « Offert » doit SURVIVRE à la relecture des aides (chaque autre geste d'aide réécrit la clé par lireAides) : sinon le tuto
      // revenait au geste d'aide suivant (17 déc. : 'tuto-installer' était écarté par le filtre des noms d'astuces).
      { const vu = AI ? AI.noterAstuceVue(null, TU.VUE_TUTO_INSCRIPTION, '2026-12-17T10:00:00Z') : null;
        const apres = AI && vu ? AI.noterVisiteVue(vu, 'journee') : null;
        dit(!!apres && AI.astuceVue(apres, TU.VUE_TUTO_INSCRIPTION) && AI.astuceVue(AI.lireAides(apres), TU.VUE_TUTO_INSCRIPTION), 'I19 « offert » rangé dans les aides survit à leur relecture (un autre geste d’aide ne le perd pas)'); }
      const A0 = sansCommentaires(lire('src/App.jsx') || '');
      dit(/tutoAOffrirInscription\(\{ cas: lireInstallerIci\(\)\.cas/.test(A0) && /if \(offrir\) \{ save\(CLE_AIDES, noterAstuceVueTI\(aides, VUE_TUTO_INSCRIPTION\)\); t = setTimeout\(ouvrirTutoInstaller/.test(A0)
        && /if \(!pret \|\| bloque \|\| proprio !== false\) return undefined;/.test(A0) && /<OffreTutoInscriptionApp bloque=\{pnOuvert && /.test(A0),
        'I18 la coque l’offre juste après l’inscription (jamais sur une étape reprise du parcours, jamais si le serveur n’a pas dit « pas propriétaire »), rangé « vu » AVANT d’ouvrir');
    } }

  // ── B. L'invariant, au hasard ───────────────────────────────────────────────
  { let graine = 20261215;
    const hasard = () => { graine = (graine * 1103515245 + 12345) & 0x7fffffff; return graine / 0x7fffffff; };
    const un = (...xs) => xs[Math.floor(hasard() * xs.length)];
    const etB = () => un(undefined, { etat: 'lecture' }, { etat: 'passu' }, { etat: 'afaire', raison: 'x' }, { etat: 'afaire', attend: true }, ok);
    let fautes = [];
    for (let i = 0; i < 4000 && fautes.length < 3; i++) {
      const comptes = un(undefined, null, [], [{ vinted_user_id: A, login: 'a' }], [{ vinted_user_id: A }, { vinted_user_id: C }]);
      const f = {
        brancher: un(undefined, { installer: etB(), connecter: etB() }),
        plateformes: un(null, ['vinted'], ['leboncoin'], ['vinted', 'ebay', 'vestiaire']),
        vinted: comptes, roles: un({}, { [C]: 'achats' }), lus: un(undefined, null, {}, { [A]: T }, { [A]: T, [C]: T }, { [A]: 0 }),
        leboncoin: un(undefined, null, [], [{ id: 'l', lu: T, annoncesLues: null }], [{ id: 'l', annoncesLues: T }]),
        vestiaire: un(undefined, null, [], [{ id: 'v', lu: null }], [{ id: 'v', lu: T }]),
        ebay: un(undefined, null, [], [{ id: 'e', delie: true }], [{ id: 'e', implicite: true }], [{ id: 'e' }]),
        kops: un(undefined, null, [], [{ id: 'k' }]),
        emails: un(undefined, null, { cloisonnee: true, adresses: {} }, { cloisonnee: true, adresses: { x: { etat: 'envoye' } } }, { cloisonnee: true, adresses: { x: { etat: 'prouvee' } } }),
        abonnement: { etat: un(undefined, 'chargement', 'pas-su', 'sans', 'expire', 'essai', 'actif') },
        gestes: un(undefined, null, {}, { prix: 0, articles: 0, imprimes: 0, aPoster: null, regime: null }, { prix: 1, articles: 2, imprimes: 0, aPoster: 3, regime: 'micro' }, { prix: 0, articles: 5, imprimes: 2, aPoster: 0, regime: '' }),
      };
      const L = et(f), s = R.etatPremiersPas(L);
      const recu = {
        extension: () => f.brancher && f.brancher.installer && f.brancher.installer.etat === 'fait',
        brancher: () => f.brancher && f.brancher.connecter && f.brancher.connecter.etat === 'fait',
        vinted: () => Array.isArray(f.vinted) && f.vinted.length > 0 && f.lus && typeof f.lus === 'object' && Object.values(f.lus).some((t) => Number(t) > 0),
        achats: () => Array.isArray(f.vinted) && f.lus && Object.keys(f.roles).some((u) => Number(f.lus[u]) > 0),
        leboncoin: () => Array.isArray(f.leboncoin) && f.leboncoin.length > 0 && f.leboncoin.every((c) => Number(c.annoncesLues) > 0),
        vestiaire: () => Array.isArray(f.vestiaire) && f.vestiaire.length > 0 && f.vestiaire.every((c) => Number(c.lu) > 0),
        ebay: () => Array.isArray(f.ebay) && f.ebay.some((c) => !c.delie && !c.implicite),
        kops: () => Array.isArray(f.kops) && f.kops.length > 0,
        emails: () => f.emails && Object.values(f.emails.adresses || {}).some((a) => a.etat === 'prouvee'),
        abonnement: () => ['essai', 'actif'].includes(f.abonnement.etat),
        prix: () => f.gestes && Number(f.gestes.prix) > 0,
        bordereau: () => f.gestes && Number(f.gestes.imprimes) > 0,
        urssaf: () => f.gestes && typeof f.gestes.regime === 'string' && f.gestes.regime !== '',
      };
      for (const x of L) if (x.etat === 'fait' && !recu[x.cle]()) fautes.push(`${x.cle} coché sans donnée : ${JSON.stringify(f).slice(0, 300)}`);
      if (s.fini && L.some((x) => R.requise(x) && x.etat !== 'fait')) fautes.push('fini avec une étape requise pas faite');
    }
    dit(!fautes.length, 'B1 4 000 combinaisons : une case « fait » a toujours sa donnée reçue ; « fini » ⇒ tout prouvé', fautes.join('\n     ')); }

  // ── C. La carte d'Aujourd'hui ───────────────────────────────────────────────
  { const e0 = R.etatPremiersPas(et(tout({ lus: { [A]: T } })));
    const base = { etat: e0, proprietaire: false, inscritLe: '2026-12-15T08:00:00Z', exemple: false, bienDemarrer: false };
    dit(R.carteAMontrer(base) === true, 'C1 compte neuf, pas fini ⇒ la carte se montre');
    dit(R.carteAMontrer({ ...base, proprietaire: true }) === false && R.carteAMontrer({ ...base, proprietaire: null }) === false, 'C2 propriétaire ou « pas su » ⇒ rien');
    dit(R.carteAMontrer({ ...base, inscritLe: '2026-10-01' }) === false && R.carteAMontrer({ ...base, inscritLe: '' }) === false, 'C3 compte d’avant ou date pas sue ⇒ rien');
    dit(R.carteAMontrer({ ...base, reglage: { masque: true } }) === false, 'C4 fermée une fois ⇒ fermée pour de bon');
    dit(R.carteAMontrer({ ...base, bienDemarrer: true }) === false, 'C5 « Bien démarrer » à l’écran ⇒ une carte à la fois');
    dit(R.carteAMontrer({ ...base, etat: R.etatPremiersPas(et(tout())) }) === false, 'C6 tout capté ⇒ la carte part');
    dit(R.carteAMontrer({ ...base, etat: R.etatPremiersPas(et({})) }) === false, 'C7 une lecture en cours ⇒ rien (aucun clignotement)');
    dit(R.carteAMontrer({ ...base, exemple: true }) === false, 'C8 en exemple ⇒ rien');
    // (16 déc., revue de #2117) UN accueil : le parcours plein écran d'un nouveau, commencé et pas fini, EST l'accueil.
    dit(R.carteAMontrer({ ...base, parcours: { etape: 'extension', fini: false, plusTard: null } }) === false, 'C9 parcours d’un nouveau en cours ⇒ la carte se tait (un accueil à la fois)');
    dit(R.carteAMontrer({ ...base, parcours: { etape: 'pret', fini: true, plusTard: null } }) === true && R.carteAMontrer({ ...base, parcours: { etape: 'extension', fini: false, plusTard: '2026-12-15T08:00:00Z' } }) === true,
      'C10 parcours fini (ou mis de côté) ⇒ la carte prend le relais'); }

  // ── D. Le branchement ───────────────────────────────────────────────────────
  const app = sansCommentaires(lire('src/App.jsx') || '');
  const jsx = lire('src/premiersPas/PremiersPas.jsx') || '';
  const jsxCode = sansCommentaires(jsx);
  dit(/tab==='premierspas'&&<GardeEcran nom="premierspas">/.test(app), 'D1 la page est MONTÉE (`tab===\'premierspas\'`)');
  dit(/const ONGLETS_LIENS=\[[^\]]*'premierspas'/.test(app), 'D2 un lien `?tab=premierspas` l’ouvre (et la reprise après rechargement)');
  dit((app.match(/data-pp-menu/g) || []).length >= 2, 'D3 joignable depuis le menu du compte (ordinateur ET téléphone)');
  dit(/<CartePremiersPas\b/.test(app) && /function BienDemarrerApp[\s\S]{0,600}<CartePremiersPas/.test(app), 'D4 Aujourd’hui pose la carte « Premiers pas »');
  // (17 déc., décision du coordinateur — audit UX n° 8/10) UNE couche de guidage : « Bien démarrer » (3 étapes) est retiré,
  // Premiers pas est la seule liste ; « Me guider » l'ouvre. La règle change parce que le produit change.
  { const fnBD = (/function BienDemarrerApp[\s\S]*?\n\}/.exec(app) || [''])[0];
    dit(!!fnBD && !/<BienDemarrer\b|<Accompagnement\b/.test(app) && !/etapesBienDemarrer\(/.test(fnBD), 'D4c UNE couche de guidage : « Bien démarrer » n’est plus rendu nulle part (Premiers pas seul)', fnBD.slice(0, 160));
    // (revue de #2158) Ni « Me guider » à droite (il coupait le titre) : la rangée entière, et la carte entière, ouvrent Premiers pas.
    dit(!/pp\.guider/.test(jsxCode) && /sousTitre=\{cour \? phraseCourte\(cour\) : '\\u00a0'\} fin="chevron"\s*onClick=\{\(\) => aller\('\?tab=premierspas'\)\} attrs=\{\{ 'data-pp-guider': ''/.test(jsxCode)
      && /closest\('\[data-pp-masquer\], \[data-pp-guider\]'\)\)\) aller\('\?tab=premierspas'\)/.test(jsxCode), 'D4d la carte entière (sauf « × ») ouvre Premiers pas, une phrase courte, pas de « Me guider » qui coupe le titre');
    // UN propriétaire du « N sur M » : la page et la carte reçoivent les MÊMES comptes écartés.
    { const A1 = sansCommentaires(lire('src/App.jsx') || '');
      dit(/<EcranPremiersPas comptesVinted=\{[^}]*\} ecarte=\{ecartePremiersPas\}/.test(A1) && /function CartePremiersPasApp[\s\S]{0,200}ecarte=\{ecartePremiersPas\}/.test(A1) && /function BienDemarrerApp[\s\S]{0,200}ecarte=\{ecartePremiersPas\}/.test(A1)
        && /const etat = usePremiersPas\(\{ comptesVinted, ecarte \}\);[\s\S]{0,4000}function CarteLue/.test(jsxCode) === true && /function CarteLue[\s\S]{0,400}usePremiersPas\(\{ comptesVinted, ecarte \}\)/.test(jsxCode), 'D4g la page et la carte comptent avec les mêmes entrées (même « N sur M »)'); } }
  { const sitesG = /const sites = etat\.etapes\.filter\(\(x\) => requise\(x\) && deSite\(x\)\);/.test(jsxCode) && /<Groupe titre=\{tr\('pp\.g\.sites'\)\} attrs=\{\{ 'data-pp-sites'/.test(jsxCode) && /&& !deSite\(x\)\);/.test(jsxCode);
    dit(sitesG && R.ETAPES_SITES && R.ETAPES_SITES.join() === 'vinted,leboncoin,vestiaire,ebay', 'D4e « Relier tes sites » : une rangée par site choisi, chacune son geste (Vinted n’est qu’un site parmi d’autres)');
    dit(R.GESTES_PREMIERS_PAS.extension === 'extension' && /ICONES = \{ extension: 'puzzle'/.test(jsxCode), 'D4f « Installer l’extension » : son bouton dit le même verbe (« Installer »), son icône est une pièce d’extension'); }
  { const ecritures = (jsxCode.match(/\bsave\(([^,)]*)/g) || []).map((x) => x.slice(5).trim());
    dit(ecritures.length >= 1 && ecritures.every((k) => k === 'CLE_BIEN_DEMARRER'), 'D5 l’écran n’écrit QUE son « × » (aucun « c’est fait »)', ecritures.join(', ')); }
  { const auj = lire('src/natif/ecrans/Aujourdhui.jsx') || '', compta = lire('src/ecrans/Comptabilite.jsx') || '';
    dit(/\{pret && premiersPas \? <div className="n-v4-pp" data-pp-v4="">\{premiersPas\}<\/div> : null\}/.test(auj) && /premiersPas=\{!baseKO \? (?:<>)?<CartePremiersPasApp/.test(compta)   /* (17 déc., train #2226) suivie de la carte « Mes sites » dans un fragment */,
      'D4b avec des comptes reliés, Aujourd’hui pose la carte TOUT en bas (la grille v4 n’a pas « Bien démarrer »)'); }
  dit(!/etat\s*:\s*'fait'/.test(jsxCode) && !/setEtat|\.etat\s*=(?!=)/.test(jsxCode), 'D6 aucun toucher ne pose « fait » dans l’écran');
  dit(/const fermerParcoursNouveau=[\s\S]{0,1800}if\(comment==='fin'&&tab!=='premierspas'\) setTab\('premierspas'\)/.test(app), 'D8 la fin du parcours d’un nouveau MÈNE à « Premiers pas » (un accueil, rien de plus au démarrage)');
  dit(/function CarteParcoursApp[\s\S]{0,3000}if \(!pn\.fini\) return[\s\S]{0,300}>= DEBUT_PREMIERS_PAS\) return sinon;/.test(app) && (jsxCode.match(/parcours: lireParcoursNouveau\(/g) || []).length >= 2,
    'D9 parcours fini : sa carte ne revient plus à côté de « Premiers pas » ; la carte lit le parcours');
  dit(!/premierspas['"]\)\s*;?\s*\}\s*,\s*\[\s*\]/.test(app) && !/setTab\('premierspas'\)[^;]*\}\s*,\s*\[/.test(app), 'D7 rien n’ouvre « Premiers pas » seul au démarrage');

  // ── E. Les phrases, dans les cinq langues ───────────────────────────────────
  { const dicos = {};
    for (const l of ['fr', 'en', 'es', 'it', 'de']) {
      const s = lire(`src/i18n/langues/${l}/premiersPas.js`) || '';
      dicos[l] = new Set([...s.matchAll(/^\s*"([^"]+)":/gm)].map((m) => m[1]));
    }
    const cles = new Set(['pp.titre', 'pp.rang', 'pp.masquer', 'pp.fini', 'pp.g.etapes', 'pp.g.autres', 'pp.pourquoi', 'pp.maintenant']);
    for (const c of R.ETAPES_PREMIERS_PAS) cles.add('pp.t.' + c);
    for (const g of Object.values(R.GESTES_PREMIERS_PAS)) cles.add('pp.b.' + g);
    // Toutes les phrases que la règle peut produire (les combinaisons du hasard ci-dessus, et les cas nommés).
    const fs2 = [tout(), {}, tout({ lus: { [A]: T } }), tout({ lus: {} }), tout({ vinted: [] }), tout({ ebay: [{ id: 'x', delie: true }] }), tout({ ebay: [] }),
      tout({ emails: { cloisonnee: true, adresses: {} } }), tout({ emails: { cloisonnee: true, adresses: { x: { etat: 'envoye' } } } }), tout({ abonnement: { etat: 'sans' } }),
      tout({ brancher: { installer: { etat: 'afaire', raison: 'pas-ici' }, connecter: { etat: 'afaire', attend: true } }, leboncoin: [], vestiaire: [] }), tout({ telephone: true }),
      tout({ brancher: { installer: ok, connecter: { etat: 'afaire', raison: 'vrm' } } }), tout({ kops: null }), tout({ vinted: [{ vinted_user_id: A }], lus: {} }), tout({ plateformes: ['vinted'], leboncoin: [], vestiaire: [], ebay: [] }),
      tout({ abonnement: { etat: 'actif' } }), tout({ abonnement: { etat: 'non-branche' } }), tout({ emails: null }),
      tout({ gestes: undefined }), tout({ gestes: null }), tout({ gestes: { prix: 0, articles: 0, imprimes: 0, aPoster: 0, regime: null } }), tout({ gestes: { prix: 0, articles: 4, imprimes: 0, aPoster: 2, regime: null } }), tout({ gestes: { articles: null } })];
    for (const f of fs2) for (const x of et(f)) cles.add(R.clePhrase(x));
    const manque = [];
    for (const c of cles) for (const l of Object.keys(dicos)) if (!dicos[l].has(c)) manque.push(`${l}:${c}`);
    dit(!manque.length, `E1 ${cles.size} phrases et libellés, chacun dans les cinq langues`, manque.join(', '));
    const fr = lire('src/i18n/langues/fr/premiersPas.js') || '';
    const longues = [...fr.matchAll(/^\s*"(pp\.(?:s|t|b)\.[^"]+)":\s*"([^"]+)"/gm)].filter((m) => m[2].split(/\s+/).length > 8).map((m) => m[1]);
    dit(!longues.length, 'E2 une phrase visible = 8 mots au plus (le reste sous « Pourquoi ? »)', longues.join(', '));
    dit(!/\bpaires?\b/i.test(fr), 'E3 « article », jamais « paire »'); }

  // ── F. Le visuel ────────────────────────────────────────────────────────────
  { const css = sansCommentaires(lire('src/premiersPas/premiers-pas.css') || '');
    dit((jsxCode.match(/plein: true|variante="plein"|className="sb-btn-plein/g) || []).length === 1, 'F1 un seul bouton plein (le geste de l’étape en cours)');
    dit(/@media \(prefers-reduced-motion: reduce\)\s*\{[^@]*\.pp-bulle[^}]*animation: none/.test(css) && !/animation[^;]*cligne/.test(css), 'F2 mouvement réduit ⇒ la bulle et les coches sont posées ; le robot ne cligne jamais');
    // (exigence de Julien) Le robot de VRM : le MÊME dessin que celui de l'extension (le crâne, les yeux, le sourire).
    const robot = lire('src/mentor/Robot.jsx') || '', ext = lire('vinted-sync-extension/vrm-capte.js') || '';
    // Le composant UNIQUE du conseiller (src/mentor/Robot.jsx) : ses formes sont celles de l'extension.
    const formes = ['x: 3, y: 7, width: 38, height: 34, rx: 14', 'x: 13.5, y: 18, width: 5.5, height: 9, rx: 2.75', 'M18.5 31q3.5 2.6 7 0'];
    const formesExt = ['x="3" y="7" width="38" height="34" rx="14"', 'x="13.5" y="18" width="5.5" height="9" rx="2.75"', 'M18.5 31q3.5 2.6 7 0'];
    dit(formes.every((t) => robot.includes(t)) && formesExt.every((t) => ext.includes(t)) && /from '\.\.\/mentor\/Robot\.jsx'/.test(jsxCode), 'F4 le robot = le composant du conseiller (src/mentor/Robot.jsx), dessin de l’extension');
    dit((jsxCode.match(/<Robot\b/g) || []).length >= 2, 'F5 la page et la carte font parler le robot');
    // Hauteurs fixes : le bloc de l'étape en cours et sa bulle ne dépendent pas du contenu (CLS 0).
    dit(/\.pp-courante\s*\{[^}]*\bheight:\s*\d+px/.test(css) && /\.pp-bulle\s*\{[^}]*\bheight:\s*\d+px/.test(css), 'F6 le bloc de l’étape en cours a une hauteur fixe');
    dit(!/#2E3339|#22262B|#383E45|orange|#F5A|#FF9|violet|#7C3AED|#8B5CF6/i.test(css + jsxCode), 'F3 aucun orange, aucun violet, aucun des gris refusés');
    // (16 déc., revue de #2117) Le vert est réservé à une hausse : une coche est à l'encre, comme les autres.
    dit(!/--n-vert|#0F6B4C|\bvert\b|green/i.test(css + jsxCode), 'F7 aucune coche verte (le vert = une hausse seulement)');
    // L'étape en cours est dite UNE fois (la bulle) : sa rangée est marquée « Maintenant », sans sa phrase.
    // (revue de #2158) Le robot la dit ; sa rangée n'est plus répétée dans la liste.
    dit(/const tue = fige != null \? fige : etat\.place;/.test(jsxCode) && /if \(fige == null && !etat\.enLecture && etat\.place\) setFige\(etat\.place\)/.test(jsxCode) && /if \(!etat\.fini && tue === x\.cle\) return null;/.test(jsxCode), 'F8 l’étape en cours est dite UNE fois (le robot), sa rangée n’est pas répétée dans la liste');
    // Une rangée éteinte sans geste est un défaut : un site qu'il n'a pas choisi n'est pas dans la liste.
    dit(/const autres = etat\.etapes\.filter\(\(x\) => !requise\(x\) && x\.etat !== 'inutile'\)/.test(jsxCode), 'F9 « Si tu les utilises » : pas de rangée éteinte (un site pas choisi n’y est pas)');
    // La carte d'Aujourd'hui : son titre et son « × » DANS la carte (pas un en-tête de groupe au-dessus d'elle).
    { const carte = (jsxCode.match(/function CarteLue[\s\S]*?\n\}/) || [''])[0];
      dit(/<Groupe className="pp-carte" attrs=/.test(carte) && /<div className="pp-carte-tete">[\s\S]{0,400}data-pp-masquer/.test(carte) && !/<Groupe titre=/.test(carte), 'F10 la carte : titre et « × » dans la carte'); } }
  fin();
})().catch((e) => { console.log('❌ erreur : ' + (e && e.stack || e)); process.exit(1); });
