#!/usr/bin/env node
require(require('path').join(__dirname, '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
// ════════════════════════════════════════════════════════════════════════════
//  audit-compte-restreint — « COMPTE RESTREINT / SUSPENDU / BANNI » (5 déc., ext. 5.553)
//  node scripts/audit-compte-restreint.cjs [--recopie] [--mutation] [--src <bg.js>]
//
//  R. la règle (src/compteRestreint.js) : le bandeau lu dans les cinq langues (la phrase de la capture de Julien
//     d'abord), sa date (chiffres ou mois en lettres), « suspendu », un texte inconnu ⇒ rien ; la levée SEULEMENT
//     après la date et sur SA page de profil rendue sans bandeau ; les gestes refusés ; une notification par épisode.
//  C. le bloc de l'extension est la COPIE exacte du bloc de src (`--recopie` le refait).
//  E. le VRAI background.js dans un vm (scripts/_fond-vm.cjs), pages et profils INVENTÉS (« boutique_a ») :
//       E1 RESTREINT avec date (bandeau de la page) ⇒ rangé dans `panel_comptes_etat`, la route /api/push appelée UNE
//          fois, aucune requête Vinted ;
//       E2 aucun geste AUTOMATIQUE ne part (garde, offres auto, baisses en série, favoris en série, suite de
//          republication, l'agent) ; un CLIC que Vinted interdit (offre, mise en ligne) non plus ; répondre passe ;
//          Leboncoin, Vestiaire et un autre compte ne bougent pas ;
//       E3 BANNI (profil `is_account_banned: true`), sans aucun choix de sa part ⇒ rien d'automatique ;
//       E4 CAPTCHA : la vérification arrête toujours tout (`secu-robot`) ; une page de vérification n'est pas une restriction ;
//       E5 NORMAL : rien de refusé, rien d'écrit, rien envoyé ;
//       E6 LEVÉE : avant la date ou sur une autre page ⇒ rien ; après la date, SA page sans bandeau ⇒ levée, dite UNE
//          fois, et les gestes automatiques qui étaient ALLUMÉS repartent SANS aucun geste de lui (réglages intacts,
//          aucun arrêt « à reprendre » posé) ;
//       E7 FORME INCONNUE du profil (`action_restriction` rempli) ⇒ jamais conclue : notée (clés, types), rien refusé ;
//       E8 base muette ⇒ rien d'écrit.
//  S. la route /api/push, action « comptebloque », EXÉCUTÉE : « Compte boutique_a restreint jusqu'au 9 déc. », une fois ;
//     « restriction levée », une fois.
//  `--mutation` : chaque mutation (règle, fond) rougit un contrôle, et le background.js d'origin/main rougit E.
//  Aucune donnée réelle : tout est inventé (le dépôt est public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const REGLE = path.join(RACINE, 'src', 'compteRestreint.js');
const BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const DEBUT = '// <compte-restreint-regle>', FIN = '// </compte-restreint-regle>';
const argv = process.argv.slice(2);
const bloc = (txt) => { const a = txt.indexOf(DEBUT), b = txt.indexOf(FIN); return a >= 0 && b > a ? txt.slice(a, b + FIN.length) : null; };

if (argv.includes('--recopie')) {
  const s = bloc(fs.readFileSync(REGLE, 'utf8')); const bg = fs.readFileSync(BG, 'utf8'); const b = bloc(bg);
  if (!s || !b) { console.error('balises introuvables'); process.exit(1); }
  fs.writeFileSync(BG, bg.replace(b, s)); console.log('✓ bloc recopié dans background.js'); process.exit(0);
}

let ok = 0, ko = 0;
const muet = () => !!process.env.AUDIT_MUET;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!muet()) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d ? ' — ' + String(d).slice(0, 300) : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom, String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); } };
const H = 3600e3, J = 864e5;
const iso = (t) => new Date(t).toISOString();
const jour = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const jjmmaaaa = (t, sep = ' ') => { const d = new Date(t); return [String(d.getDate()).padStart(2, '0'), String(d.getMonth() + 1).padStart(2, '0'), d.getFullYear()].join(sep); };
// La phrase de la capture de Julien (5 déc.), la date changée : le bandeau ambre de l'app Vinted.
const BANDEAU_FR = (t) => `⚠ Compte restreint jusqu'au ${jjmmaaaa(t)} Ton compte est restreint. Tu ne peux pas ajouter de nouveaux articles, ni modifier ou vendre tes articles existants jusqu'au ${jjmmaaaa(t)}. En savoir plus.`;

async function regle(fichier) {
  if (!muet()) console.log('\nR · la règle (src/compteRestreint.js)');
  const R = await import(pathToFileURL(fichier).href + '?v=' + Math.random());
  const T = Date.now();
  const b1 = R.crBandeau(BANDEAU_FR(Date.UTC(2026, 11, 9, 12)));
  dit(b1 && b1.sorte === 'restreint' && b1.jusqua === '2026-12-09', 'R1 la phrase de la capture ⇒ restreint jusqu’au 2026-12-09', JSON.stringify(b1));
  const cas = [
    ['en', 'Account restricted until 09/12/2026. Your account is restricted.', 'restreint', '2026-12-09'],
    ['es', 'Tu cuenta está restringida hasta el 9 de diciembre de 2026.', 'restreint', '2026-12-09'],
    ['it', 'Il tuo account è limitato fino al 09.12.2026.', 'restreint', '2026-12-09'],
    ['de', 'Dein Konto ist eingeschränkt bis zum 9. Dezember 2026.', 'restreint', '2026-12-09'],
    ['fr mois', 'Ton compte est restreint jusqu’au 1er janvier 2027.', 'restreint', '2027-01-01'],
    ['fr sans date', 'Ton compte est restreint. En savoir plus.', 'restreint', null],
    ['fr suspendu', 'Ton compte a été suspendu. Contacte notre équipe.', 'suspendu', null],
    ['en banned', 'Your account has been banned.', 'suspendu', null],
    ['de gesperrt', 'Dein Konto wurde gesperrt.', 'suspendu', null],
  ];
  for (const [nom, t, s, j] of cas) { const b = R.crBandeau(t); dit(b && b.sorte === s && b.jusqua === j, `R2 ${nom} ⇒ ${s}${j ? ' ' + j : ''}`, JSON.stringify(b)); }
  dit(R.crBandeau('Ton compte est restreint jusqu’au 31 02 2026.').jusqua === null, 'R3 une date impossible (31/02) n’est jamais devinée');
  for (const t of ['Vérifie que tu es un humain', 'Nouveau message de boutique_b', 'Ton article a été masqué', 'Profitez de la livraison gratuite sur votre compte', '']) dit(R.crBandeau(t) === null, `R4 « ${t || '(vide)'} » ⇒ rien de conclu`);
  // La levée
  const hier = T - J, demain = T + J;
  const r0 = { sorte: 'restreint', jusqua: jour(demain), depuis: iso(T - 2 * J), vu: iso(T - 2 * J) };
  dit(R.crLeveePermise(r0, { bandeau: null, page: 'profil' }, T) === false, 'R5 avant la date (fin du jour) ⇒ jamais levée');
  const r1 = { ...r0, jusqua: jour(hier - J) };
  dit(R.crLeveePermise(r1, { bandeau: null, page: 'profil' }, T) === true, 'R6 après la date, SA page sans bandeau ⇒ levée');
  dit(R.crLeveePermise(r1, { bandeau: null, page: 'autre' }, T) === false, 'R6b une AUTRE page sans bandeau ne lève rien');
  dit(R.crLeveePermise(r1, { bandeau: { sorte: 'restreint', jusqua: null }, page: 'profil' }, T) === false, 'R6c le bandeau encore là ne lève rien');
  const sd = { sorte: 'restreint', jusqua: null, depuis: iso(T - H), vu: iso(T - H) };
  dit(R.crLeveePermise(sd, { bandeau: null, page: 'profil' }, T) === false && R.crLeveePermise(sd, { bandeau: null, page: 'profil' }, T + 6 * H) === true, 'R7 sans date : 6 h après le dernier bandeau vu');
  // La fusion
  const n = R.crFusion(undefined, { bandeau: { sorte: 'restreint', jusqua: '2026-12-09' }, page: 'autre' }, T);
  dit(n && n.quoi === 'nouvelle' && n.r.depuis === iso(T) && n.r.jusqua === '2026-12-09', 'R8 premier bandeau ⇒ nouvel épisode daté', JSON.stringify(n));
  dit(R.crFusion(n.r, { bandeau: { sorte: 'restreint', jusqua: '2026-12-09' }, page: 'autre' }, T + 60e3) === null, 'R8b le même bandeau une minute après ⇒ rien à écrire');
  const pro = R.crFusion(n.r, { bandeau: { sorte: 'restreint', jusqua: '2026-12-20' }, page: 'autre' }, T + 60e3);
  dit(pro && pro.quoi === 'nouvelle', 'R8c une NOUVELLE date ⇒ un nouvel épisode (dit à nouveau)');
  dit(R.crFusion(n.r, { bandeau: null, page: 'autre' }, T) === null, 'R8d aucune page sans bandeau ne lève avant l’heure');
  // L'état et les refus
  dit(R.crEtat({ etat: 'banni' }).sorte === 'banni' && R.crEtat({ etat: 'actif', restriction: n.r }).sorte === 'restreint' && R.crEtat({ etat: 'actif', restriction: { ...n.r, fin: iso(T) } }) === null && R.crEtat({ etat: 'passu' }) === null && R.crEtat(undefined) === null, 'R9 état : banni · restreint · levé · pas su');
  const e = R.crEtat({ restriction: n.r });
  dit(R.crRefuse(e, 'auto', '') && R.crRefuse(e, 'serie', 'favori') && R.crRefuse(e, 'clic', 'offre') && R.crRefuse(e, 'clic', 'mise_en_ligne') && !R.crRefuse(e, 'clic', 'reponse') && !R.crRefuse(null, 'auto', ''), 'R10 restreint : tout l’automatique et les clics interdits par Vinted refusés ; répondre passe ; rien de lu ⇒ rien');
  dit(R.crGesteAppInterdit('restreint', 'accepter') && R.crGesteAppInterdit('restreint', 'publier') && !R.crGesteAppInterdit('restreint', 'repondre') && R.crGesteAppInterdit('banni', 'repondre') && !R.crGesteAppInterdit(undefined, 'accepter'), 'R11 l’app : vendre / publier éteints, répondre permis (restreint) ; banni : rien');
  // La notification
  const et = { 111: { etat: 'actif', restriction: n.r } };
  const n1 = R.aNotifierRestrictions({ etats: et, uids: ['111'], cles: {} });
  dit(n1.length === 1 && n1[0].sorte === 'restreint' && n1[0].jusqua === '2026-12-09', 'R12 restreint ⇒ UNE notification', JSON.stringify(n1));
  dit(R.aNotifierRestrictions({ etats: et, uids: ['111'], cles: { [n1[0].cle]: T } }).length === 0, 'R12b déjà dite ⇒ rien');
  dit(R.aNotifierRestrictions({ etats: et, uids: ['999'], cles: {} }).length === 0, 'R12c un compte retiré / pas le sien ⇒ rien');
  const lev = R.aNotifierRestrictions({ etats: { 111: { restriction: { ...n.r, fin: iso(T) } } }, uids: ['111'], cles: { [n1[0].cle]: T } });
  dit(lev.length === 1 && lev[0].sorte === 'leve', 'R13 levée ⇒ UNE notification « levée »', JSON.stringify(lev));
  dit(R.aNotifierRestrictions({ etats: { 111: { restriction: { ...n.r, fin: iso(T - 4 * J) } } }, uids: ['111'], cles: {} }).length === 0, 'R13b une levée vieille de 4 jours ne sonne plus');
  const tx = R.texteNotifRestriction(n1[0], 'boutique_a');
  dit(/Compte boutique_a restreint$/.test(tx.title) && /^Jusqu’au 9 déc\./.test(tx.body) && tx.title.length <= 40 && tx.body.length <= 90, 'R14 « Compte boutique_a restreint · Jusqu’au 9 déc. » (titre ≤ 40, corps ≤ 90)', JSON.stringify(tx));
  dit(/Compte boutique_a suspendu/.test(R.texteNotifRestriction({ sorte: 'suspendu', uid: '111' }, 'boutique_a').title), 'R14b « Compte boutique_a suspendu »');
}

function copie() {
  if (!muet()) console.log('\nC · la copie dans l’extension');
  const a = bloc(fs.readFileSync(REGLE, 'utf8')), b = bloc(fs.readFileSync(BG, 'utf8'));
  dit(!!a && a === b, 'C1 le bloc <compte-restreint-regle> de background.js est la copie exacte de src/compteRestreint.js');
}

async function extension(src) {
  if (!muet()) console.log('\nE · le vrai background.js (vm)');
  const { faireFond } = require('./_fond-vm.cjs');
  const UID = '111';
  const profil = (banni, plus = {}) => ({ user: { id: 111, login: 'boutique_a', is_account_banned: banni, account_status: banni ? 8 : 0, account_ban_date: null, is_on_holiday: false, is_deleted: false, action_restriction: null, restricted_by_terms: false, soft_restricted_by_terms: false, ...plus } });
  const monter = (x = {}) => faireFond({ src, connecte: UID, vrm: () => ({ status: 200, body: { ok: true, envoye: true } }), ...x });
  const pushs = (f) => f.j.vrmApi.filter((e) => /\/api\/push$/.test(e.url) && e.corps && e.corps.action === 'comptebloque');
  const ligne = (f) => ((f.lignes.panel_comptes_etat || {}).comptes || {})[UID] || null;
  const refuse = (r) => !!(r && r.code === 'compte-restreint');
  const attendre = () => new Promise((r) => setTimeout(r, 40));
  const onglet = (chemin) => ({ tab: { id: 7, url: 'https://www.vinted.fr' + chemin } });
  const page = async (f, texte, chemin = '/catalog', membre = '') => { const r = await f.envoyer({ from: 'vrm-restriction', action: 'vu', texte, membre }, onglet(chemin)); await attendre(); return r; };
  const base = () => ({ panel_comptes_etat: { comptes: { [UID]: { etat: 'actif', at: iso(Date.now() - 5 * H), preuve: 'champ profil is_account_banned', depuis: iso(Date.now() - 30 * J) } } },
    main: { vrm_offres_auto: { actif: true }, vrm_regle_baisse: { [UID]: { actif: true } } } });
  const gestesAuto = async (f, u = UID) => {
    const out = {};
    out.garde = await f.ctx.garde(u, { domain: 'www.vinted.fr' });
    out.offreAuto = await f.ctx.secuGeste('vinted', u, 'offre', 'auto');
    out.baisseSerie = await f.ctx.secuGeste('vinted', u, 'baisse', 'serie');
    out.repubSuite = await f.ctx.secuGeste('vinted', u, 'mise_en_ligne', 'suite');
    out.favorisSerie = await f.ctx.gardeStricte(u, { domain: 'www.vinted.fr' }, { sorte: 'favori' });
    out.agent = await f.ctx.pauseCompteBloqueDit(u);
    return out;
  };
  const tousRefuses = (o) => Object.values(o).every(refuse);
  const aucunRefuse = (o) => Object.values(o).every((r) => !refuse(r));
  let fR = null;
  const fin = new Date(); fin.setDate(fin.getDate() + 4);
  await essaie('E1', async () => {
    const f = monter({ lignes: base() });
    fR = f;
    const r = await page(f, BANDEAU_FR(fin.getTime()));
    const l = ligne(f);
    dit(r && r.ok && l && l.restriction && l.restriction.sorte === 'restreint' && l.restriction.jusqua === jour(fin.getTime()) && l.etat === 'actif', 'E1 le bandeau de la page ⇒ « restreint jusqu’au … » rangé dans panel_comptes_etat (la ligne que l’app lit)', JSON.stringify([r, l]));
    dit(pushs(f).length === 1, 'E1b la route /api/push {action:"comptebloque"} appelée une fois', String(pushs(f).length));
    await page(f, BANDEAU_FR(fin.getTime()), '/member/111', '111');
    await page(f, BANDEAU_FR(fin.getTime()), '/catalog');
    dit(pushs(f).length === 1, 'E1c le même bandeau revu ⇒ pas une deuxième notification', String(pushs(f).length));
    dit(f.j.vinted.length === 0, 'E1d aucune requête Vinted', String(f.j.vinted.length));
    dit(f.j.journal.some((t) => /restreint ce compte/.test(t)), 'E1e le journal le dit', JSON.stringify(f.j.journal.slice(-3)));
    await f.ctx.noterEtatCompte(UID, profil(false));   // le profil relu ensuite (actif) ne fait pas oublier la restriction
    await attendre();
    dit(ligne(f).restriction && ligne(f).restriction.sorte === 'restreint' && !ligne(f).restriction.fin, 'E1f le profil relu (« actif ») ne fait PAS oublier la restriction', JSON.stringify(ligne(f)));
  });
  await essaie('E2', async () => {
    const f = fR; if (!f) throw new Error('E1 n’a pas monté');
    const g = await gestesAuto(f);
    dit(tousRefuses(g), 'E2 restreint : AUCUN geste automatique (garde, offre auto, baisse en série, suite de republication, favoris en série, agent)', JSON.stringify(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v && v.code]))));
    dit(/restreint/.test((g.garde && g.garde.error) || ''), 'E2b … et le DIT', g.garde && g.garde.error);
    dit(refuse(await f.ctx.secuGeste('vinted', UID, 'offre', 'clic')) && refuse(await f.ctx.secuGeste('vinted', UID, 'mise_en_ligne', 'clic')), 'E2c un CLIC que Vinted interdit (offre, mise en ligne) est refusé et dit');
    dit(!refuse(await f.ctx.secuGeste('vinted', UID, 'reponse', 'clic')), 'E2d répondre à un acheteur (clic) passe');
    dit(!refuse(await f.ctx.secuGeste('leboncoin', UID, 'baisse', 'serie')) && !refuse(await f.ctx.secuGeste('vestiaire', UID, 'offre', 'auto')), 'E2e Leboncoin et Vestiaire ne bougent pas');
    dit(aucunRefuse(await gestesAuto(f, '222')), 'E2f un AUTRE compte n’est pas touché');
  });
  await essaie('E3', async () => {
    const f = monter({ lignes: base() });
    await f.ctx.noterEtatCompte(UID, profil(true));
    await attendre();
    await f.ctx.chrome.storage.local.remove('vrmPauseBloque');
    const g = await gestesAuto(f);
    dit(ligne(f).etat === 'banni' && tousRefuses(g), 'E3 BANNI (profil lu), sans aucun choix de sa part ⇒ aucun geste automatique', JSON.stringify(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v && v.code]))));
    dit(pushs(f).length === 1, 'E3b une notification (« Vinted a bloqué »)', String(pushs(f).length));
  });
  await essaie('E4', async () => {
    const f = monter({ lignes: base() });
    await f.ctx.chrome.storage.local.set({ vrmSecu: { comptes: { [`vinted:${UID}`]: { robot: { depuis: Date.now() - 60e3 } } } } });
    const g = await f.ctx.garde(UID, { domain: 'www.vinted.fr' });
    dit(g && g.code === 'secu-robot', 'E4 CAPTCHA : la vérification arrête toujours tout', JSON.stringify(g));
    await page(f, 'Vérifie que tu es un humain. Fais glisser le curseur.');
    dit(!(ligne(f) && ligne(f).restriction) && pushs(f).length === 0, 'E4b une page de vérification n’est PAS une restriction (rien rangé, rien envoyé)', JSON.stringify(ligne(f)));
  });
  await essaie('E5', async () => {
    const f = monter({ lignes: base() });
    await f.ctx.noterEtatCompte(UID, profil(false));
    await page(f, '', '/member/111', '111');
    await page(f, 'Nouveau message de boutique_b sur ton compte');
    const g = await gestesAuto(f);
    dit(aucunRefuse(g) && !(ligne(f) && ligne(f).restriction) && pushs(f).length === 0, 'E5 NORMAL : rien refusé, rien rangé, rien envoyé', JSON.stringify(ligne(f)));
  });
  await essaie('E6', async () => {
    const f = monter({ lignes: base() });
    const passe = new Date(); passe.setDate(passe.getDate() - 2);
    // Le bandeau vu il y a trois jours, sa date de fin passée depuis hier.
    await f.ctx.noterRestriction(UID, { bandeau: { sorte: 'restreint', jusqua: jour(passe.getTime()) }, page: 'autre' }, Date.now() - 3 * J);
    await attendre();
    const reglagesAvant = JSON.stringify(f.lignes.main);
    const n0 = pushs(f).length;
    await f.ctx.chrome.storage.local.remove('vrmPauseBloque');
    dit(tousRefuses(await gestesAuto(f)), 'E6 (avant) restreint, la date passée mais pas encore relu ⇒ toujours rien d’automatique');
    await page(f, '', '/member/222', '222');                 // le profil d'un AUTRE
    await page(f, '', '/catalog');                           // une autre page
    dit(!ligne(f).restriction.fin, 'E6b une autre page, le profil d’un autre ⇒ jamais levée', JSON.stringify(ligne(f).restriction));
    await page(f, '', '/member/111', '111');                 // SA page de profil, rendue sans bandeau
    const r = ligne(f).restriction;
    dit(!!(r && r.fin), 'E6c la date passée + SA page de profil sans bandeau ⇒ LEVÉE', JSON.stringify(r));
    dit(pushs(f).length === n0 + 1, 'E6d la levée est dite UNE fois', String(pushs(f).length - n0));
    await page(f, '', '/member/111-boutique-a', '111');
    dit(pushs(f).length === n0 + 1, 'E6e revue ⇒ pas redite');
    const g = await gestesAuto(f);
    dit(aucunRefuse(g) && g.garde === null && g.offreAuto === null, 'E6f levée ⇒ les gestes automatiques ALLUMÉS repartent SANS aucun geste de lui', JSON.stringify(Object.fromEntries(Object.entries(g).map(([k, v]) => [k, v && (v.code || v.error)]))));
    dit(JSON.stringify(f.lignes.main) === reglagesAvant, 'E6g … ses réglages n’ont jamais été touchés (rien à rallumer)');
    const arrets = await f.ctx.chrome.storage.local.get('vrmCaptcha');
    dit(!(arrets.vrmCaptcha && arrets.vrmCaptcha[UID]), 'E6h … aucun arrêt « à reprendre » posé', JSON.stringify(arrets));
  });
  await essaie('E7', async () => {
    const f = monter({ lignes: base() });
    // (9 déc.) Valeur de date FABRIQUÉE loin de toute horloge : « 2026-12-09 » était aussi la date du jour,
    // que `formeInconnue.at` (l'heure où la forme est vue) porte légitimement ⇒ E7b rougissait ce jour-là.
    await f.ctx.noterEtatCompte(UID, profil(false, { action_restriction: { ends_at: '1999-07-14T00:00:00Z', reason: 'texte inventé' } }));
    await attendre();
    const l = ligne(f);
    dit(l && l.etat === 'actif' && !l.restriction && l.formeInconnue && /action_restriction:\{ends_at:string,reason:string\}/.test(l.formeInconnue.sig), 'E7 forme inconnue du profil ⇒ notée (clés et types), JAMAIS conclue', JSON.stringify(l));
    dit(!/texte inventé|1999-07-14/.test(JSON.stringify(l.formeInconnue)), 'E7b … jamais les valeurs');
    dit(aucunRefuse(await gestesAuto(f)) && pushs(f).length === 0, 'E7c … rien refusé, rien envoyé');
  });
  await essaie('E8', async () => {
    const f = monter({ lignes: base(), lectureKO: (u) => /panel_comptes_etat/.test(String(u)) });
    const r = await page(f, BANDEAU_FR(fin.getTime()));
    dit(r && r.ok === false && !((f.lignes.panel_comptes_etat.comptes[UID] || {}).restriction) && pushs(f).length === 0, 'E8 base muette ⇒ rien écrit, rien envoyé (§5)', JSON.stringify(r));
  });
}

// ── S. LA ROUTE /api/push, action « comptebloque », EXÉCUTÉE (§4.10) ─────────
async function serveur() {
  if (!muet()) console.log('\nS · la route /api/push, action « comptebloque », exécutée');
  const OWNER = '11111111-2222-3333-4444-555555555555';
  process.env.SUPABASE_URL = 'https://banc.supabase.test';
  process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
  process.env.VAPID_PRIVATE_KEY = 'YmFuYy1jbGUtcHJpdmVlLWZhY3RpY2UtMzItb2N0ZXQ';
  const webpush = require(path.join(RACINE, 'node_modules', 'web-push'));
  const pushes = [];
  webpush.setVapidDetails = () => {};
  webpush.sendNotification = async (sub, body) => { pushes.push(JSON.parse(body)); return { statusCode: 201 }; };
  const { servirTable } = await import('file://' + path.join(RACINE, 'src', 'exempleBase.js'));
  let tables;
  const ligne = (id, data) => ({ id, owner: OWNER, data, updated_at: new Date().toISOString() });
  const compte = (uid, login) => ({ id: Number(uid), vinted_user_id: String(uid), login, domain: 'www.vinted.fr', owner: OWNER, updated_at: new Date().toISOString() });
  const fetchAvant = global.fetch;
  global.fetch = async (url, opts = {}) => {
    const u = new URL(String(url));
    const rep = (b, st = 200) => new Response(typeof b === 'string' ? b : JSON.stringify(b), { status: st, headers: { 'content-type': 'application/json' } });
    if (u.pathname === '/auth/v1/user') return rep({ id: OWNER, email: 'vendeuse@exemple.test', created_at: '2025-01-10T10:00:00Z' });
    if (u.pathname === '/rest/v1/rpc/vrm_acces_pour') return rep(true);
    const t = u.pathname.replace('/rest/v1/', '');
    if (!tables[t]) return rep([]);
    let corps = null; try { corps = opts.body ? JSON.parse(opts.body) : null; } catch (_) {}
    const pref = String((opts.headers || {}).Prefer || (opts.headers || {}).prefer || '');
    if ((opts.method || '').toUpperCase() === 'POST' && /ignore-duplicates/.test(pref) && Array.isArray(corps) && corps.every((l) => tables[t].lignes.some((x) => x.id === l.id))) return rep([], 201);
    const x = servirTable(tables[t], { methode: (opts.method || 'GET').toUpperCase(), url: u.pathname + u.search, entetes: opts.headers || {}, corps, owner: OWNER });
    return new Response(x.status === 204 || x.body == null ? null : JSON.stringify(x.body), { status: x.status, headers: x.headers });
  };
  try {
    const { default: handler } = await import('file://' + path.join(RACINE, 'api', 'push.js'));
    const appel = async () => {
      let st = 0, js = null;
      const res = { status(c) { st = c; return this; }, json(j) { js = j; return this; }, setHeader() {}, end() {} };
      await handler({ method: 'POST', headers: { authorization: 'Bearer aaa.bbb.ccc', origin: 'https://vrm.center' }, body: { action: 'comptebloque' } }, res);
      return { st, js };
    };
    const SUB = ligne('push_subs', { subs: [{ endpoint: 'https://fcm.googleapis.com/fcm/send/banc', keys: { p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' } }], rev: 1 });
    const T = Date.now();
    const R = { sorte: 'restreint', jusqua: '2026-12-09', depuis: iso(T - H), vu: iso(T - H), preuve: 'bandeau de la page Vinted' };
    tables = { app_data: { lignes: [SUB, ligne('panel_comptes_etat', { comptes: { 111: { etat: 'actif', at: iso(T), restriction: R } } })] }, vinted_accounts: { lignes: [compte(111, 'boutique_a')] } };
    // (29 déc.) La notification traduite (notif-sortes.js, revue api) date la fin au format de la langue, jour de la semaine compris (« mer. 9 déc. ») : la date du 9 reste exigée.
    await essaie('S1', async () => {
      const r = await appel();
      dit(r.st === 200 && pushes.length === 1 && /Compte boutique_a restreint/.test(pushes[0].title) && /^Jusqu’au (?:\p{L}+\. )?9 déc\./u.test(pushes[0].body), 'S1 « Compte boutique_a restreint · Jusqu’au 9 déc. »', JSON.stringify([r, pushes]));
      await appel();
      dit(pushes.length === 1, 'S2 rappelée ⇒ rien de plus (une fois par épisode)', String(pushes.length));
    });
    await essaie('S3', async () => {
      const l = tables.app_data.lignes.find((x) => x.id === 'panel_comptes_etat');
      l.data = { comptes: { 111: { etat: 'actif', at: iso(T), restriction: { ...R, fin: iso(T) } } } };
      await appel();
      dit(pushes.length === 2 && /boutique_a : restriction levée/.test(pushes[1].title), 'S3 levée ⇒ « ✅ boutique_a : restriction levée », une fois', JSON.stringify(pushes));
      await appel();
      dit(pushes.length === 2, 'S3b rappelée ⇒ rien de plus');
    });
  } finally { global.fetch = fetchAvant; }
}

async function tout({ regleFichier = REGLE, src = BG, serveurAussi = true } = {}) {
  await regle(regleFichier);
  copie();
  await extension(src);
  if (serveurAussi) await serveur();
}

const MUTATIONS = [
  ['levée avant la date', 'if (fin != null) return maintenant >= fin;', 'if (fin != null) return true;'],
  ['levée sur n’importe quelle page', "if (!vu || vu.bandeau || vu.page !== 'profil') return false;", 'if (!vu || vu.bandeau) return false;'],
  ['clic interdit permis', "  if (mode !== 'clic') return true;\n  return CR_GESTES_INTERDITS.includes(String(sorte || ''));", "  return mode !== 'clic';"],
  ['automatique permis', "  if (mode !== 'clic') return true;\n", ''],
  ['banni oublié', "  if (ligne.etat === 'banni') return { sorte: 'banni', jusqua: null, depuis: typeof ligne.depuis === 'string' ? ligne.depuis : null };\n", ''],
  ['bandeau français oublié', "/\\bcompte (?:est |a ete )?restreint/, ", ''],
  ['date devinée', '  if (!(y >= 2020 && y <= 2100 && mo >= 1 && mo <= 12 && d >= 1 && d <= 31)) return null;\n  const t = new Date(Date.UTC(y, mo - 1, d));\n  if (t.getUTCFullYear() !== y || t.getUTCMonth() !== mo - 1 || t.getUTCDate() !== d) return null;', ''],
  ['même bandeau = nouvel épisode', "    if (a && !a.fin && a.sorte === b.sorte && (a.jusqua || null) === jusqua) {", '    if (false) {'],
  ['notifié deux fois', 'if (!cles[cle]) out.push({ cle, sorte: r.sorte,', 'out.push({ cle, sorte: r.sorte,'],
];
const MUT_BG = [
  ['automatique pas arrêté', "if (!cbEnPause(lu.choix[k], lu.etats[k])) return restrictionCompteDit(k, 'auto', '');", "if (!cbEnPause(lu.choix[k], lu.etats[k])) return null;"],
  ['clic interdit pas arrêté', "if (pf === 'vinted' && mode === 'clic') { const cr = await restrictionCompteDit(compte, 'clic', sorte); if (cr) return cr; }", ''],
  ['compte de l’onglet ignoré', "const page = String((msg && msg.membre) || '') === k ? 'profil' : 'autre';", "const page = msg && msg.membre ? 'profil' : 'autre';"],
  ['sans notification', '        signalerCompteBloque(true).catch(() => {});\n        _santeMemo = null;', '        _santeMemo = null;'],
  ['mémoire gardée', "      if (f.quoi !== 'vue') {\n        try { await chrome.storage.local.remove(CB_MEMOIRE); } catch (_) {}", "      if (f.quoi !== 'vue') {"],
  ['restriction perdue au profil', "      if (avant && avant.restriction && typeof avant.restriction === 'object') comptes[k].restriction = avant.restriction;\n", ''],
  ['lecture ratée écrit', "if (rows === null) { noterDiag('restriction_lecture_ratee'); return { ok: false, code: 'lecture' }; }", "if (rows === null) { noterDiag('restriction_lecture_ratee'); }"],
  ['forme inconnue conclue', "  const ev = etatDuProfil(json);", "  const ev = formeRestrictionProfil(json) ? { etat: 'banni', preuve: 'forme' } : etatDuProfil(json);"],
];
async function mutation() {
  process.env.AUDIT_MUET = '1';
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-compte-restreint-'));
  let total = 0, rouges = 0;
  const baseR = fs.readFileSync(REGLE, 'utf8');
  const bg = fs.readFileSync(BG, 'utf8');
  for (const [nom, a, b] of MUTATIONS) {
    total++;
    if (!baseR.includes(a)) { console.log('  ❌ mutation introuvable : ' + nom); continue; }
    const r = path.join(tmp, `r-${total}.mjs`);
    const muteSrc = baseR.replace(a, b);
    fs.writeFileSync(r, muteSrc);
    const f = path.join(tmp, `bg-r-${total}.js`);
    fs.writeFileSync(f, bg.replace(bloc(bg), bloc(muteSrc)));
    ok = 0; ko = 0;
    await regle(r).catch(() => { ko++; });
    await extension(f).catch(() => { ko++; });
    const rouge = ko > 0; if (rouge) rouges++;
    console.log((rouge ? '  ✅ ' : '  ❌ ') + `mutation de la règle « ${nom} » ⇒ ${rouge ? 'rouge' : 'RESTE VERTE'}`);
  }
  for (const [nom, a, b] of MUT_BG) {
    total++;
    if (!bg.includes(a)) { console.log('  ❌ mutation introuvable : ' + nom); continue; }
    const f = path.join(tmp, `bg-${total}.js`);
    fs.writeFileSync(f, bg.replace(a, b));
    ok = 0; ko = 0;
    await extension(f).catch(() => { ko++; });
    const rouge = ko > 0; if (rouge) rouges++;
    console.log((rouge ? '  ✅ ' : '  ❌ ') + `mutation du fond « ${nom} » ⇒ ${rouge ? 'rouge' : 'RESTE VERTE'}`);
  }
  // Le code d'avant : background.js d'origin/main (sans la restriction).
  total++;
  const ancien = path.join(tmp, 'background-avant.js');
  let lu = false;
  try { fs.writeFileSync(ancien, cp.execSync('git show origin/main:vinted-sync-extension/background.js', { cwd: RACINE, maxBuffer: 64 << 20 })); lu = true; } catch (_) {}
  if (lu) {
    ok = 0; ko = 0;
    await extension(ancien).catch(() => { ko++; });
    const rouge = ko > 0; if (rouge) rouges++;
    console.log((rouge ? '  ✅ ' : '  ❌ ') + `background.js d'origin/main ⇒ ${rouge ? `rouge (${ko} contrôles)` : 'RESTE VERT'}`);
  } else console.log('  ❌ origin/main illisible');
  console.log(`\n${rouges}/${total} mutations rougissent`);
  process.exit(rouges === total ? 0 : 1);
}

(async () => {
  if (argv.includes('--mutation')) return mutation();
  const i = argv.indexOf('--src');
  await tout({ src: i >= 0 ? path.resolve(argv[i + 1]) : BG });
  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
