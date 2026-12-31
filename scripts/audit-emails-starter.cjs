#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES E-MAILS DÈS STARTER (9,99 €), DANS L'APP (26 déc. ; 31 déc. : l'onglet de l'extension est parti dans l'app)
//  La VRAIE route et le VRAI bloc du fond, sur une base inventée (scripts/_mails-faux.cjs). La grille attendue est écrite ICI.
//   D  qui a droit à quoi : offre par offre, site par site (écran de l'app, route, extension), pas su, sans session ;
//   F  à 9,99 € : ni N° VRM, ni bénéfice, ni chiffre d'affaires, ni total d'argent ; les gestes Pro mènent à l'offre ;
//   T  le tri : l'étiquette d'une ligne (`rangEmail`) et le filtre du serveur (`filtreRang`) disent la même chose ;
//   L  lu / non lu : jamais les lignes d'un autre, une lecture ratée n'écrit rien ;
//   R  relier : la chaîne du filtre Gmail couvre tous les expéditeurs que la réception sait classer, sans courrier personnel ;
//   X  l'extension : aucune permission neuve, rien de rangé ; plus d'onglet E-mails (31 déc., Julien : « les mails peuvent être dans
//      l'app pour tout le monde et pas dans l'extension ») : ses rangées ouvrent l'écran de l'app ; le film du tuto complet, ou rien.
//  `--prouve` : chaque règle affaiblie doit rendre l'audit ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), { pathToFileURL } = require('url'), { execFileSync } = require('child_process');
const RACINE = process.env.AUDIT_RACINE ? path.resolve(process.env.AUDIT_RACINE) : path.join(__dirname, '..');
const X = require('./_mails-faux.cjs'), imp = (f) => import(pathToFileURL(path.join(RACINE, f)).href), lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
let ko = 0, n = 0; const ok = (c, m, d) => { n++; if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${c || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400)}`); };
const MUTATIONS = [
  ['l’écran fermé à 9,99 € Vinted', 'api/_lib/plan-regle.js', "'adistance', 'emails']", "'adistance']"], ['l’écran fermé à 9,99 € eBay', 'api/_lib/plan-regle.js', "'vintedaccounts', 'parrainage', 'emails']", "'vintedaccounts', 'parrainage']"],
  ['le Gratuit lit ses e-mails dans l’extension', 'api/_lib/plan-regle.js', 'emails: PLAN_EXTENSION,', 'emails: PLAN_GRATUIT,'], ['Starter privé d’e-mails', 'api/_lib/plan-regle.js', 'emails: PLAN_EXTENSION,', 'emails: PLAN_PRO,'],
  ['le N° VRM sort à 9,99 €', 'api/_lib/emails-offre.js', "droits.numeros !== false ||", "true ||"], ['« pas su » ouvre l’extension', 'api/email-rattacher.js', 'if (porte.pasSu) { indispo(res); return; }', ''],
  ['un litige rangé dans « Autres »', 'api/_lib/boite-email.js', "return FAMILLES_LITIGE.includes(r.f) ? 'litiges' : 'autres';", "return 'autres';"], ['le filtre oublie les e-mails sans famille', 'api/_lib/boite-email.js', 'data->resume->>f.is.null,data->resume->>f.not.in', 'data->resume->>f.not.in'],
  ['un colis à retirer par l’acheteur dans « À retirer »', 'api/_lib/boite-email.js', "r.st === 'available' && !r.sens ?", "r.st === 'available' ?"], ['un colis à aller chercher ouvre l’offre Pro', 'src/abonnement/porteApp.js', "return !!ecran && ecranAppOuvert(portee, ecran);", 'return true;'],
  ['La Poste oubliée dans le filtre', 'src/relierBoite.js', "filtre: ['colissimo', 'laposte.fr']", "filtre: ['colissimo']"], ['le filtre prend laposte.net', 'src/relierBoite.js', "'laposte.fr'], domaines", "'laposte'], domaines"],
  ['toute la boîte par défaut', 'src/relierMaBoite.js', "surligne: 0, sansBouton: true", 'surligne: 1, sansBouton: true'], ['l’essai vérifie le filtre', 'src/adresseReception.js', 'd && d.dernier && dansLeFiltre(d.dernier.de) ?', 'd && d.dernier ?'], ['l’onglet E-mails revient dans le panneau', 'vinted-sync-extension/vrm-badge.js', "    if (k === 'emails') return false;", "    if (k === 'emails') return !LISTES;"], ['la rangée E-mails ne mène plus à l’app', 'vinted-sync-extension/vrm-badge.js', "const MAILS_APP9 = 'https://vrm.center/?tab=emails';", "const MAILS_APP9 = '#';"], ['le fond relit encore la boîte pour le panneau', 'vinted-sync-extension/background.js', "  mailsAdresse: () => mailsAdresse() });", "  mailsLire: (m) => routeMails({ mode: 'journal' }), mailsAdresse: () => mailsAdresse() });"],
];
if (process.argv.includes('--prouve')) {
  const D = fs.mkdtempSync(path.join(process.env.TMPDIR || require('os').tmpdir(), 'mails-')); let bon = 0;
  for (const d of ['api', 'src', 'vinted-sync-extension', 'scripts', 'public/tuto']) if (fs.existsSync(path.join(RACINE, d))) fs.cpSync(path.join(RACINE, d), path.join(D, d), { recursive: true, filter: (f) => !/\/(bancs|films|fx)(\/|$)|\.(png|jpg|zip|woff2)$/.test(f) });
  fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(D, 'package.json')); fs.symlinkSync(fs.realpathSync(path.join(RACINE, 'node_modules')), path.join(D, 'node_modules'));
  for (const [nom, f, a, b] of MUTATIONS) { const p = path.join(D, f), s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log(`❌ mutation « ${nom} » : texte introuvable`); continue; } fs.writeFileSync(p, s.replace(a, b)); let rouge = false; try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: D, SANS_COPIE: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; } fs.writeFileSync(p, s); if (rouge) bon++; console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'ROUGE (attrapée)' : 'pas vue'}`); }
  fs.rmSync(D, { recursive: true, force: true }); console.log(`--prouve : ${bon}/${MUTATIONS.length}`); process.exit(bon === MUTATIONS.length ? 0 : 1);
}
(async () => {
  const R = await imp('api/_lib/plan-regle.js'), B = await imp('api/_lib/boite-email.js'), P = await imp('src/abonnement/porteApp.js'), appeler = await X.chargerRoute(RACINE);
  // ── D
  const GRILLE = [['gratuit', 'vinted', false, true], ['extension', 'vinted', true, false], ['extension', 'ebay', true, false], ['pro', 'vinted', true, true], ['pro', 'ebay', true, true], ['illimite', 'vinted', true, true]];   // offre, site, l'extension lit, N° VRM
  for (const [plan, site, lit, num] of GRILLE) {
    const m = X.monde({ plan }); m.site = site; const e = await appeler(m, { query: { mode: 'journal', par: 'extension', tri: 'tout' } });
    ok(lit ? e.code === 200 && e.corps.emails.length === 16 : e.code === 403 && e.corps.raison === 'offre' && !m.appels.some((x) => /email_reception/.test(x)), `D1 extension, ${plan} ${site} : ${lit ? 'ses e-mails' : 'l’offre, rien n’est lu'}`, e);
    const a = await appeler(m, { query: { mode: 'journal' } }); ok(a.code === 200 && (plan === 'gratuit' || JSON.stringify(a.corps).includes('"n":"142"') === num), `D2 app, ${plan} ${site} : ${plan === 'gratuit' ? 'inchangé (écran flouté)' : num ? 'avec le N° VRM' : 'sans le N° VRM'}`);
    if (plan !== 'gratuit') ok(R.ecranAppOuvert(R.porteeApp(plan, site), 'emails') === true, `D3 app, ${plan} ${site} : l’écran E-mails est ouvert`);
    const ad = await appeler(m, { query: { mode: 'adresse-unique', par: 'extension' } }); ok(lit ? ad.code === 200 && ad.corps.pret : ad.code === 403, `D4 adresse VRM dans l’extension, ${plan} ${site}`);
  }
  { const m = X.monde(); m.planKo = true; const e = await appeler(m, { query: { mode: 'journal', par: 'extension' } }), a = await appeler(m, { query: { mode: 'journal' } }); ok(e.code === 503 && a.code === 200, 'D5 offre pas lue : l’extension réessaie, l’app d’un abonné reste ouverte', [e.code, a.code]); }
  { const m = X.monde({ plan: 'gratuit', obligatoire: false }), p = X.monde({ plan: 'gratuit', proprietaire: true }); ok((await appeler(m, { query: { mode: 'journal', par: 'extension' } })).code === 200 && (await appeler(p, { query: { mode: 'journal', par: 'extension' } })).code === 200, 'D6 abonnement pas exigé, ou propriétaire : ouvert'); }
  { const m = X.monde(); ok((await appeler(m, { query: { mode: 'journal', par: 'extension' }, jeton: '' })).code === 401, 'D7 sans session : refusé'); m.panne = true; ok((await appeler(m, { query: { mode: 'journal', par: 'extension' } })).code === 503, 'D8 base muette : 503, jamais une liste vide'); }
  // ── F
  { const m = X.monde(), j = (await appeler(m, { query: { mode: 'journal', par: 'extension', tri: 'tout' } })).corps, t = JSON.stringify(j), v = j.emails.find((e) => e.resume && e.resume.tx === '900002');
    ok(!/"n":|"nt":|num-titre|benef|marge|chiffre|"SECRET|AUTRE VENDEUR/i.test(t) && j.droits.numeros === false && j.droits.achats === false, 'F1 à 9,99 € : ni N° VRM, ni bénéfice, ni chiffre d’affaires, ni e-mail d’un autre'); ok(v && v.etat === 'integre', 'F2 une alerte qui ne parlait que du N° VRM disparaît avec lui');
    const u = (await appeler(m, { query: { mode: 'journal', par: 'extension', lire: X.id(1), html: '1' } })).corps; ok(u.email && !('n' in u.email.resume) && u.email.resume.tx === '900001', 'F3 l’e-mail ouvert : le N° VRM retiré, le n° de transaction gardé');
    ok(m.lignes.find((l) => l.id === X.id(1)).data.resume.n === '142', 'F4 rien n’est effacé en base : le N° revient avec l’offre Pro');
    const g = (k, p) => P.gesteEmailMontre(p, { k }); ok(g('achat', 'extension') && g('num', 'extension') && !g('retrait', 'extension') && !g('vente', 'extension') && g('vente', 'ebay') && g('retrait', 'complete') && g('vente', 'complete'), 'F5 app à 9,99 € : l’achat et le N° mènent à Pro ; un colis à aller chercher n’ouvre jamais une offre'); }
  // ── T
  { const m = X.monde(), faux = []; let total = 0; for (const k of B.RANGS_TRI) { const j = (await appeler(m, { query: { mode: 'journal', par: 'extension', tri: k } })).corps; total += j.emails.length; for (const e of j.emails) if (B.rangEmail(e) !== k) faux.push(k + ' ← ' + e.subject); if (j.compteurs.parRang[k] !== j.emails.length) faux.push('nombre ' + k); }
    ok(!faux.length && total === X.EMAILS.length, `T1 ${X.EMAILS.length} e-mails, ${B.RANGS_TRI.length} rangs : le filtre du serveur et l’étiquette disent la même chose, chacun dans un seul`, faux.concat(total));
    const rang = (i) => B.rangEmail({ type: X.EMAILS[i][0], resume: X.EMAILS[i][4] }); ok(rang(0) === 'retirer' && rang(5) === 'litiges' && rang(7) === 'litiges' && rang(10) === 'route' && rang(11) === 'litiges' && rang(15) === 'litiges' && rang(14) === 'autres', 'T2 à retirer, litige, remboursement, retour, autres : au bon rang');
    ok((await appeler(m, { query: { mode: 'journal', tri: 'nimporte' } })).code === 400, 'T3 un rang inconnu est refusé'); }
  // ── L
  { const m = X.monde(), at = m.lignes.find((l) => l.id === X.id(0)).data.at, g = [{ k: 'lu', id: X.id(0), at }]; ok((await appeler(m, { method: 'POST', query: { mode: 'lus' }, body: { gestes: g } })).code === 200 && m.lignes.filter((l) => l.id === 'vrm_emails_lus').every((l) => l.owner === X.MOI), 'L1 lu : rangé chez lui');
    const av = m.ecrits.length; m.panne = true; ok((await appeler(m, { method: 'POST', query: { mode: 'lus' }, body: { gestes: g } })).code === 503 && m.ecrits.length === av, 'L2 lecture ratée : rien d’écrit'); m.panne = false;
    ok((await appeler(m, { method: 'POST', query: { mode: 'lus' }, body: { gestes: [{ k: 'lu', id: 'main', at }] } })).code === 400 && m.ecrits.length === av, 'L3 un identifiant qui n’est pas un e-mail : refusé'); const gr = X.monde({ plan: 'gratuit' }); ok((await appeler(gr, { method: 'POST', query: { mode: 'lus' }, body: { gestes: g } })).code === 403 && !gr.ecrits.length, 'L4 Gratuit : refusé, rien d’écrit'); }
  // ── R
  { const { FILTRE_VENTE } = await imp('src/relierBoite.js'), { DOMAINES_AUTHENTIFIES } = await imp('api/_lib/expediteur-authentifie.js'), M = await imp('src/relierMaBoite.js');
    // La recherche de Gmail : des mots entiers, coupés à chaque signe ; « laposte.fr » = ces deux mots, à la suite.
    const mots = (s) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), pris = (de) => FILTRE_VENTE.split(' OR ').some((x) => (' ' + mots(de).join(' ') + ' ').includes(' ' + mots(x).join(' ') + ' '));
    const oublies = DOMAINES_AUTHENTIFIES.flatMap((d) => ['no-reply@' + d, 'info@relay.' + d]).filter((d) => !pris(d)); ok(!oublies.length, `R1 la chaîne du filtre couvre les ${DOMAINES_AUTHENTIFIES.length} domaines que la réception reconnaît`, oublies);
    const perso = ['marie@laposte.net', 'papa@gmail.com', 'conseiller@banque.fr', 'rh@entreprise.com', 'startups@media.fr'].filter(pris); ok(!perso.length && FILTRE_VENTE.length < 1400, 'R2 aucun courrier personnel pris', perso);
    const AR = await imp('src/adresseReception.js'), f = (de) => AR.etatFiltre({ dernier: de ? { de } : null }); ok(f('Vinted <no-reply@vinted.fr>') === 'verifie' && f('x@relay.vinted.com') === 'verifie' && f('noreply_at_vestiairecollective_com_ab12@privaterelay.appleid.com') === 'verifie' && f('Vinted <moi@gmail.com>') === 'attente' && f('a@laposte.net') === 'attente' && f('') === 'attente' && AR.etatFiltre(null) === 'attente', 'R6 « Filtre vérifié » : seulement l’e-mail d’un expéditeur du filtre, jamais l’essai, un nom affiché, ni une lecture ratée');
    const g = M.ETAPES_MESSAGERIE.gmail, c = g.map((e) => e.geste); ok(c.join() === 'ouvrir,copier,code,,ouvrir,filtre,' && g[3].scene.items[g[3].scene.surligne] === 'relier.sc.desactiver' && g[3].variante === 'gmailtout' && M.ETAPES_MESSAGERIE.gmailtout.length === 4, 'R3 Gmail : par défaut un filtre, « Désactiver le transfert » laissé ; toute la boîte en second choix', c);
    const v = M.varianteDe({ id: 'gmail.4', variante: 'gmailtout' }); ok(v.ecran === 'gmailtout.4' && M.varianteDe({ id: 'gmailtout.4', variante: 'gmail' }).ecran === 'gmail.4', 'R4 passer de l’un à l’autre sans recommencer');
    const cles = Object.values(M.ETAPES_MESSAGERIE).flat().flatMap((e) => [e.cle + '.titre', e.cle + '.phrase', ...((e.scene && e.scene.items) || [])]), manque = []; for (const l of ['fr', 'en', 'es', 'it', 'de']) { const D = (await imp(`src/i18n/langues/${l}/emailsMail.js`)).default; for (const k of cles) if (!D[k]) manque.push(l + ' ' + k); } ok(!manque.length, 'R5 chaque étape a ses textes dans les cinq langues', manque); }
  // ── X
  { const man = JSON.parse(lire('vinted-sync-extension/manifest.json') || '{}'), v = lire('vinted-sync-extension/vrm-mails.js'), bg = lire('vinted-sync-extension/background.js'), a = bg.indexOf('<mails-ext-regle>'), bloc = a < 0 ? '' : bg.slice(a, bg.indexOf('</mails-ext-regle>'));
    ok((man.permissions || []).sort().join() === 'alarms,contextMenus,cookies,downloads,notifications,offscreen,power,scripting,storage,tabs,unlimitedStorage' && !JSON.stringify(man).match(/mail\.google|outlook|icloud|identity/), 'X1 aucune permission neuve, aucune messagerie appelée', man.permissions);
    // (28 déc., `panneaudemande`) Les fichiers du panneau ouvert (FICHIERS_PANNEAU) arrivent à la place du chargeur, au premier besoin : la suite jugée est celle que la page reçoit.
    const fp = (() => { const m = /^const FICHIERS_PANNEAU = (\[[^\n]*?\]); *\/\/ <fichiers-panneau>/m.exec(bg); try { return m ? JSON.parse(m[1]) : []; } catch (_) { return []; } })();
    const recu = (js) => { const l = (js || []).slice(), c = l.indexOf('vrm-panneau-charge.js'); if (c >= 0) l.splice(c, 0, ...fp); return l; };
    // (31 déc.) X2 : plus d'onglet E-mails dans le panneau — aucun fichier vrm-mails* (paquet, manifestes, fichiers du panneau), aucune
    //    page « emails » ; la colonne, « Mon compte », l'état vide des Achats et la recherche (Ctrl K) ouvrent l'écran E-mails de l'app.
    const fichiers = fs.existsSync(path.join(RACINE, 'vinted-sync-extension')) ? fs.readdirSync(path.join(RACINE, 'vinted-sync-extension')) : [], b = lire('vinted-sync-extension/vrm-badge.js'), pg = lire('vinted-sync-extension/vrm-pages.js');
    const declares = (man.content_scripts || []).flatMap((c) => recu(c.js)).concat(fp);
    ok(!fichiers.some((f) => /^vrm-mails/.test(f)) && !declares.some((f) => /^vrm-mails/.test(f)) && /if \(k === 'emails'\) return false;/.test(b) && !/ongletListe === 'emails'/.test(b) && !/VRM_MAILS/.test(b + lire('vinted-sync-extension/vrm-panneau-charge.js')), 'X2 le panneau n’a plus d’onglet E-mails : aucun fichier, aucune page', fichiers.filter((f) => /mails/.test(f)));
    const versApp = (b.match(/MAILS_APP9 = 'https:\/\/vrm\.center\/\?tab=emails'/g) || []).length === 1 && /data-mails-app="colonne"/.test(b) && /data-mails-app="achats"/.test(b) && /k === 'emails'\) \{ try \{ window\.open\(MAILS_APP9/.test(b) && /href="https:\/\/vrm\.center\/\?tab=emails" target="_blank" rel="noopener" data-pg9-r="emails"/.test(pg) && !/data-onglet-b="emails"/.test(b + pg);
    ok(versApp, 'X3 la colonne, « Mon compte », l’état vide des Achats et la recherche ouvrent l’écran E-mails de l’app (vrm.center/?tab=emails)');
    ok(bloc && !/storage\.local\.set/.test(bloc) && !/mailsLire|mailsOuvrir|mailsLus/.test(bg) && /mailsAdresse: \(\) => mailsAdresse\(\)/.test(bg), 'X4 le fond ne garde que l’adresse VRM de « Mon compte » : rien n’est rangé, la boîte n’est plus relue pour le panneau');
    const { VIDEOS, videoTuto } = await imp('src/tutoVideo.js'), manque = Object.keys(VIDEOS).flatMap((k) => { const x = videoTuto(k); return [x.src, x.affiche, ...x.pistes.map((p) => p.src)]; }).filter((f) => !fs.existsSync(path.join(RACINE, 'public', f))); ok(!manque.length && videoTuto('outlook') === null, 'X5 le film du tuto : complet (affiche, 5 sous-titres), ou absent sans rien afficher', manque); }
  console.log(ko ? `❌ ${ko} rouge(s) sur ${n}` : `✅ audit-emails-starter : ${n} contrôles verts`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
