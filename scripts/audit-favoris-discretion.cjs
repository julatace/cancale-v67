#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  5.455.7 (Julien, 27 nov. 23:10 : « pouvoir envoyer plein de messages aux favoris sans crainte de se faire embêter »)
//  LA DISCRÉTION, DE BOUT EN BOUT — un AUDIT, aucun réglage relâché (CLAUDE.md §3 « Plafond d'actions », « Discrétion »).
//  Exécuté sur le vrai background.js (scripts/_fond-vm.cjs) et la vraie file du serveur :
//   D1 la pause entre deux favoris : 20 à 60 s par défaut, au hasard, jamais deux fois de suite la même (500 tirages)
//   D2 les défauts de SA cadence : 15 favoris/h, 50 actions/h, pause 20–60 s ; plafond dur 15/h ; réserve 5 ; plafond du jour
//   D3 le temps d'écriture : 5 à 45 s pour une série, toujours tiré
//   D4 pause sur 403 et 429, arrêt sur une vérification (captcha / activité automatisée) — et la file s'arrête (rien de plus)
//   D5 une requête à la fois et le compte de l'onglet : chaque écriture des favoris passe par `vintedPageFavori`
//      (`requeteVinted` + `pageVintedPour`), la garde de l'onglet avant chaque écriture
//   D6 un compte à la fois : une seule file menée par ce navigateur (la carte refuse un 2ᵉ lancement)
//   D7 aucun maquillage refusé au §3 : ni permission `debugger`, ni réécriture d'`isTrusted`, ni empreinte / IP par compte
//  `--mutation=nom` ; `--prouve`.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os'), cp = require('child_process'), vm = require('vm');
const RACINE = path.join(__dirname, '..');
let BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const MUTATIONS = {
  'pause-fixe': ['bg', "const RA_CADENCE_DEFAUT = { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60, repubJour: 30 };", "const RA_CADENCE_DEFAUT = { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 20, repubJour: 30 };"],
  'plafond-30': ['bg', 'const FAVORIS_HEURE_MAX = 15;', 'const FAVORIS_HEURE_MAX = 30;'],
  '403-sans-pause': ['bg', "  if (r.status === 403) return 'vinted_frein';", ''],
  'ecriture-hors-file': ['bg', "  return requeteVinted(estMsg ? 'message' : 'favori', async () => {\n    filsPartageOublier();", "  return (async (_, f) => f())(estMsg ? 'message' : 'favori', async () => {\n    filsPartageOublier();"],
  // (29 déc.) le mode auto n'attend plus la carte, ou la relâche quand l'état de son lot n'est pas su
  'auto-sans-attente': ['bg', 'if (carte && carte.actif && (await carteRetientAgent(carte, maintenant))) {', 'if (false && carte && (await carteRetientAgent(carte, maintenant))) {'],
  'pas-su-relache': ['bg', 'if (!g.ok || !g.json || !g.json.vue || g.json.vue.active) return true;', 'if (!g.ok || !g.json || !g.json.vue || g.json.vue.active) return false;'],
};
const argMut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (process.argv.includes('--prouve')) {
  let rate = 0;
  for (const m of Object.keys(MUTATIONS)) { const r = cp.spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8' }); const rouge = r.status === 1 && /❌ D\d/.test(r.stdout || ''); console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ⇒ ${rouge ? 'rouge' : 'PAS rouge'}`); if (!rouge) rate++; }
  process.exit(rate ? 1 : 0);
}
if (argMut) {
  const M = MUTATIONS[argMut]; if (!M) { console.log('mutation inconnue'); process.exit(2); }
  const s = fs.readFileSync(BG, 'utf8'); if (!s.includes(M[1])) { console.log('mutation introuvable : ' + argMut); process.exit(2); }
  const dest = path.join(os.tmpdir(), `bg-discretion-${argMut}-${process.pid}.js`); fs.writeFileSync(dest, s.split(M[1]).join(M[2])); BG = dest;
  process.on('exit', () => { try { fs.unlinkSync(dest); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d ? '  → ' + String(d).slice(0, 400) : '')); } };
(async () => {
  const { faireFond } = require('./_fond-vm.cjs');
  const UID = '111', ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', access_token: 'jeton' };
  const f = faireFond({ src: BG, connecte: UID, comptes: [ACC], lignes: {}, store: { __commeBleamDefaut: true, __favorisVintex: true } });
  const V = (expr) => vm.runInContext(expr, f.ctx);
  const src = fs.readFileSync(BG, 'utf8');
  // D1 : la pause par défaut (la plage de SA cadence, tirée par le serveur)
  const { delaiRythme, plageValide } = await import(path.join(RACINE, 'api', '_lib', 'favoris-file.js'));
  const cad = V('RA_CADENCE_DEFAUT'), plage = plageValide({ min: cad.pauseMin * 1000, max: cad.pauseMax * 1000 });
  let prec = null, mini = Infinity, maxi = 0, deux = 0;
  for (let i = 0; i < 500; i++) { const d = plage ? delaiRythme(plage, 'jeton-' + i, prec) : null; if (d == null) { deux = -1; break; } if (d === prec) deux++; mini = Math.min(mini, d); maxi = Math.max(maxi, d); prec = d; }
  dit(plage && deux === 0 && mini >= 20000 && maxi <= 60000 && maxi - mini >= 30000, `D1 pause entre deux favoris : ${mini / 1000}–${maxi / 1000} s au hasard, jamais deux fois de suite la même (500 tirages)`, JSON.stringify({ plage, deux, mini, maxi }));
  // D2 : les défauts et les plafonds durs
  dit(cad.favorisHeure === 15 && cad.actionsHeure === 50 && cad.pauseMin === 20 && cad.pauseMax === 60 && V('FAVORIS_HEURE_MAX') === 15 && V('RESERVE_GESTES') === 5 && V('DISCRETION_JOUR_DEFAUT') > 0,
    'D2 défauts inchangés : 15 favoris/h, 50 actions/h, pause 20–60 s ; plafond dur 15/h ; réserve 5 ; plafond du jour', JSON.stringify({ cad, max: V('FAVORIS_HEURE_MAX'), res: V('RESERVE_GESTES'), jour: V('DISCRETION_JOUR_DEFAUT') }));
  // D3 : le temps d'écriture
  const te = [0, 0.5, 0.99].map((h) => V('tempsEcritureMs')('x'.repeat(120), 'serie', () => h)), court = V('tempsEcritureMs')('ok', 'serie', () => 0), long = V('tempsEcritureMs')('x'.repeat(5000), 'serie', () => 1);
  dit(te.every((x) => x >= 5000 && x <= 45000) && court === 5000 && long === 45000 && new Set(te).size === 3, `D3 temps d'écriture tiré, 5 à 45 s (${te.map((x) => Math.round(x / 1000)).join(' / ')} s)`, JSON.stringify({ te, court, long }));
  // D4 : 403, 429, vérification
  const fr = V('freinFavoriAuto');
  const r403 = fr({ status: 403, ok: false, json: {} }), r429 = fr({ status: 429, ok: false, json: {} }), rcap = fr({ status: 403, ok: false, json: { message: 'captcha-delivery datadome' } }), r200 = fr({ status: 200, ok: true, json: { is_suspicious: false } });
  const carte = src.slice(src.indexOf('async function tickFavorisCarte'), src.indexOf('async function favorisPourCarte'));
  dit(r403 === 'vinted_frein' && r429 === 'pause_vinted' && rcap === 'vinted_robot' && r200 === '' && /raison === 'vinted_robot'[\s\S]{0,1200}st2\.robot = \{ at: Date\.now\(\) \}/.test(carte),
    'D4 403 ⇒ pause, 429 ⇒ pause, vérification ⇒ arrêt et la file en pause jusqu’à SON « Reprendre » ; une réponse normale n’est jamais un frein', JSON.stringify({ r403, r429, rcap, r200 }));
  // D5 (5.476, `favorispage`, Julien, 1er déc. : « aucune requête directe à Vinted ») : un favori passe TOUT ENTIER par la page —
  //    chaque geste et chaque lecture par `interfaceVinted` (la file des gestes, puis la file Vinted UNE à la fois, depuis
  //    l'onglet de travail du compte de l'onglet, le compte relu juste avant le geste) ; le chemin d'envoi ne contient plus aucun
  //    `vintedPage(`, `vintedPageFavori(`, ni `fetch(` vers Vinted ; la garde de l'onglet relue avant l'offre et avant le message.
  const fnSrc = (nom) => { const i = src.indexOf('async function ' + nom + '('); if (i < 0) return ''; const j = src.indexOf('\nasync function ', i + 10), k = src.indexOf('\nfunction ', i + 10); return src.slice(i, Math.min(j < 0 ? 1e9 : j, k < 0 ? 1e9 : k)); };
  // 5.549 (Julien, 5 déc. : « fais comme Vintex ») : DEUX chemins. (a) Par défaut, les requêtes de la page (règle de la 5.475) :
  //    les 3 écritures passent par `vintedPageFavori` (liste blanche, file Vinted une à la fois, compte de l'onglet, bail revérifié),
  //    la garde de l'onglet relue avant chacune, aucune autre écriture. (b) En réserve, la page : aucune requête de VRM.
  const exF = fnSrc('executerMessageFavori');
  const iR = exF.indexOf("if((await cheminFavoris())==='requetes'){"), jR = exF.indexOf("favori_page_registre_message");
  const blocR = iR >= 0 && jR > iR ? exF.slice(iR, jR) : '';
  const vpf = fnSrc('vintedPageFavori');
  // 5.694 (18 déc.) : 5 appels = demande, offre, message + la demande REFAITE une fois après la page rechargée (jeton absent,
  //    5.459 ; 401 de la page, 5.694) — toujours la même demande, la même liste blanche, la même file.
  const ecritures = (blocR.match(/vintedPageFavori\(/g) || []).length, autres = (blocR.match(/vintedPage\(acc,'(POST|PUT|DELETE)'/g) || []).length;
  dit(!!blocR && /return requeteVinted\((?:'favori'|estMsg \? 'message' : 'favori'), async \(\) => \{\s*(?:filsPartageOublier\(\);\s*)?(?:\/\/[^\n]*\s*)*(?:if \((?:!estMsg && )?!bailFavoriVivant\(\)\)[^\n]*\s*)?const pg = (?:await (?:pageVintedPour|pageFavoriPour)\(acc\)|estMsg \? await pageVintedPour\(acc\) : await pageFavoriPour\(acc\));/.test(vpf) && /^async function pageFavoriPour\(acc\) \{\s*const pg = await pageVintedPour\(acc\);\s*if \(pg\.refus\) return pg;/.test(fnSrc('pageFavoriPour') || 'async function pageFavoriPour(acc) {\n  const pg = await pageVintedPour(acc);\n  if (pg.refus) return pg;') && ecritures === 5 && autres === 0 && (blocR.match(/await garde\(\)/g) || []).length >= 3 && /if \((?:options\.offre === true \? !ecritureOffrePermise\(methodeE, adresse, options\) : )?!ecritureFavoriPermise\(adresse\)\)/.test(vpf),
    `D5a (requêtes, défaut) les 3 écritures (demande, offre, message) passent par la file Vinted une à la fois depuis l’onglet du compte, la garde relue avant chacune, liste blanche`, JSON.stringify({ ecritures, autres }));
  const chemin = [exF.replace(blocR, ''), ...['sequenceFavoriBleam', 'lireConversationPage', 'lirePageVinted', 'lireArticlePage', 'verifierFavorisAVerifier'].map(fnSrc)].join('\n').split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n');
  const iv = fnSrc('interfaceVintedUne');   // 5.818 : le geste ; `interfaceVinted` l'enveloppe (jamais de rejeu d'un favori)
  const env = fnSrc('interfaceVinted');
  const requetes = (chemin.match(/\bvintedPage(?:Favori)?\(|\bvintedGetHtml\(|fetch\(\s*[`'"]https:\/\/(?:www|api)\.vinted/g) || []).length;
  const gestes = (chemin.match(/interfaceVinted\(acc,\s*'(?:offre|message|favoriOuvrir|favoriListe|favoriLien|favoriAccueil)'/g) || []).length;
  dit(requetes === 0 && gestes >= 6 && /\(d && d\.favori\)\) return r;/.test(env) && !/requeteVinted\(/.test(env) && /requeteVinted\('page', async \(\) => \{/.test(iv) && /compteConnecte\(domaine\)/.test(iv) && (chemin.match(/gardeStricte\(uid,\s*acc,\s*\{\s*lecture:\s*true\s*\}\)/g) || []).length >= 3,
    `D5b (page, réserve) un favori passe tout entier par la page (gestes et lectures par l’interface, une à la fois, compte de l’onglet relu) : aucune requête de VRM vers Vinted dans ce chemin`, JSON.stringify({ requetes, gestes }));
  // D6 : un compte à la fois (une seule file menée par ce navigateur)
  const lancer = src.slice(src.indexOf("if (quoi === 'lancer') {"), src.indexOf("if (quoi === 'arreter') {"));
  // 5.459.1 : une 2ᵉ sélection du MÊME compte s'AJOUTE à la file menée (une seule file, une requête à la fois) ; un AUTRE compte
  //    est refusé tant qu'une file est menée ; le mode auto attend.
  // (29 déc.) Le mode auto attend tant que la file de la carte VIT : `carteRetientAgent` la garde quand c'est « pas su » ou que son lot
  //    est encore actif chez VRM ; seule une série FINIE chez VRM la relâche (lot 7aedea9198, l'agent ne reste plus bloqué par une carte figée).
  const retient = src.slice(src.indexOf('async function carteRetientAgent('), src.indexOf('async function signalerArretAuto('));
  const autoAttend = /if \(carte && carte\.actif && \(await carteRetientAgent\(carte, maintenant\)\)\) \{[^}]*?return fin\('occupe'/.test(src)
    && /if \(!carte \|\| !carte\.actif\) return false;/.test(retient) && /if \(!g\.ok \|\| !g\.json \|\| !g\.json\.vue \|\| g\.json\.vue\.active\) return true;/.test(retient)
    && (retient.match(/return false;/g) || []).length === 3 && /st\.actif = false;[\s\S]*return false;\s*\}\s*$/.test(retient);
  dit(/if \(avant && avant\.actif && avant\.uid !== o\.uid\) return refuse\('deja'/.test(lancer) && autoAttend, 'D6 un compte à la fois : une file menée sur un compte refuse un envoi d’un autre compte (le même compte s’y ajoute) ; le mode auto attend');
  // D7 : rien de ce que le §3 refuse
  const man = JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'manifest.json'), 'utf8'));
  const tous = fs.readdirSync(path.join(RACINE, 'vinted-sync-extension')).filter((x) => x.endsWith('.js') && !/pdf-lib/.test(x)).map((x) => fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', x), 'utf8')).join('\n');
  dit(!(man.permissions || []).includes('debugger') && !/chrome\.debugger\./.test(tous) && !/defineProperty\([^)]{0,80}['"]isTrusted['"]/.test(tous), 'D7 aucun maquillage (§3) : ni `debugger`, ni `isTrusted` réécrit');
  console.log(ko ? `❌ discrétion des favoris : ${ko} rouge(s), ${ok} vert(s)` : `✅ discrétion des favoris : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ D0 a levé : ' + (e && e.stack || e)); process.exit(1); });
