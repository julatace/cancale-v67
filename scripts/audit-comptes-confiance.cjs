// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT — LOT « COMPTES ET CONFIANCE » (24 déc., propositions 72, 74, 76, 82, 86, 89 validées par Julien)
//
//  A. security.txt (86)    : contact = src/contact.js, expiration future et à moins d'un an, politique = /securite,
//                            la page /securite servie et à la même adresse.
//  B. autorisations (89)   : /confiance liste CHAQUE autorisation du manifeste de l'extension, avec sa phrase,
//                            recopiée par script (une autorisation ajoutée sans phrase ⇒ rouge, EXÉCUTÉ sur une copie).
//  C. économiseur (82)     : src/photoTaille.js EXÉCUTÉ avec `navigator.connection.saveData` : jamais une taille plus
//                            grande, 1 pixel par point ; sans lui, rien ne change ; aucun écran préchargé.
//  D. e-mail (74)          : Réglages → e-mail : PUT /auth/v1/user { email } avec le lien de retour ; l'adresse en
//                            attente (`new_email`) dite ; textes par tr() dans les 5 langues.
//  E. pannes (76)          : api/_lib/statut-abonnes.js EXÉCUTÉ : opt-in (rien sans choix), début et fin, lien signé
//                            qui ne désinscrit que CE compte (forgé ⇒ refusé), List-Unsubscribe, « pas su » ⇒ rien ;
//                            routes dans api/compte.js (aucune fonction api/ de plus), passage des sondes branché.
//  F. import (72)          : src/importStock.js EXÉCUTÉ : reconnu SEULEMENT par lien ou n° d'annonce (50 titres
//                            identiques ne relient rien), prix d'achat posé seulement s'il est vide (relu à l'écriture),
//                            jamais deviné, aperçu reconnu / non reconnu, rien n'est écrit hors du clic « Importer ».
//
//  `node scripts/audit-comptes-confiance.cjs`             — l'audit
//  `CC_RACINE=<arbre> node scripts/audit-comptes-confiance.cjs` — juger un autre arbre (l'avant doit être ROUGE)
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = process.env.CC_RACINE || path.join(__dirname, '..');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
let verts = 0, rouges = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else rouges++; console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail !== undefined ? ' — ' + JSON.stringify(detail).slice(0, 300) : ''}`); };
const imp = async (f) => { try { return await import(pathToFileURL(path.join(R, f)).href); } catch (e) { return { __erreur: String(e && e.message || e) }; } };

(async () => {
  // ── A. security.txt et /securite ──────────────────────────────────────────
  console.log('── A. security.txt et la page « signaler une faille »');
  const contact = (/export\s+const\s+CONTACT_EMAIL\s*=\s*['"]([^'"]*)['"]/.exec(lire('src/contact.js')) || [])[1] || '';
  const st = lire('public/.well-known/security.txt');
  const champ = (k) => ((new RegExp('^' + k + ':\\s*(.+)$', 'mi')).exec(st) || [])[1] || '';
  dit(!!st && champ('Contact') === 'mailto:' + contact && !!contact, 'A1 security.txt : Contact = l’adresse de src/contact.js', champ('Contact'));
  const exp = Date.parse(champ('Expires'));
  dit(Number.isFinite(exp) && exp - Date.now() > 30 * 864e5 && exp - Date.now() < 366 * 864e5, 'A2 Expires : dans le futur (plus de 30 jours) et à moins d’un an (RFC 9116)', champ('Expires'));
  dit(champ('Policy') === 'https://vrm.center/securite' && champ('Canonical') === 'https://vrm.center/.well-known/security.txt', 'A3 Policy = /securite, Canonical = son adresse');
  let vercel = null; try { vercel = JSON.parse(lire('vercel.json')); } catch (_) {}
  dit(!!vercel && (vercel.rewrites || []).some((x) => x.source === '/securite' && x.destination === '/securite.html'), 'A4 vercel.json : /securite → /securite.html');
  const ps = lire('public/securite.html');
  dit(!!ps && ps.includes(`href="mailto:${contact}"`) && /<script\b[^>]*src="\/confiance\.js"><\/script>/.test(ps) && ![...ps.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].some((m) => m[1].trim()), 'A5 /securite : la même adresse, aucun script en ligne (le thème seulement)');
  dit(lire('public/sitemap.xml').includes('https://vrm.center/securite<'), 'A6 /securite dans le plan du site');
  const autresPerso = (st + ps).match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || [];
  dit(autresPerso.length > 0 && autresPerso.every((e) => e === contact), 'A7 aucune autre adresse que le contact générique', autresPerso);

  // ── B. Les autorisations de l'extension sur /confiance ─────────────────────
  console.log('\n── B. /confiance : chaque autorisation de l’extension, avec pourquoi');
  let pages = null; try { pages = require(path.join(R, 'scripts/pages-confiance.cjs')); } catch (_) {}
  dit(!!pages && typeof pages.verifier === 'function', 'B1 le script des pages de confiance existe');
  const conf = lire('public/confiance.html');
  let man = null; try { man = JSON.parse(lire('vinted-sync-extension/manifest.json')); } catch (_) {}
  const perms = man ? [...(man.permissions || []), ...(man.optional_permissions || [])] : [];
  const manquantes = perms.filter((p) => !conf.includes(`data-autorisation="${p}"`));
  dit(perms.length > 0 && !manquantes.length, `B2 les ${perms.length} autorisations du manifeste sont sur la page`, manquantes);
  const sites = ['vinted', 'leboncoin', 'vestiaire', 'vrm', 'transporteurs', 'images'];
  dit(sites.every((s) => conf.includes(`data-autorisation-site="${s}"`)), 'B3 les sites demandés (Vinted, Leboncoin, Vestiaire, VRM, transporteurs, photos) y sont, avec pourquoi');
  dit(!!pages && pages.verifier().length === 0, 'B4 la page et security.txt sont exactement ceux que le code donne', pages ? pages.verifier() : null);
  dit(man && conf.includes(`data-autorisations-version="">${man.version}<`), 'B5 la page dit la version du manifeste lue');
  if (pages) {
    // Mutation EXÉCUTÉE : une autorisation ajoutée au manifeste sans phrase ⇒ le script rougit.
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-'));
    for (const f of ['vinted-sync-extension/manifest.json', 'public/confiance.html', 'public/securite.html', 'public/.well-known/security.txt', 'src/contact.js']) {
      fs.mkdirSync(path.dirname(path.join(t, f)), { recursive: true }); try { fs.copyFileSync(path.join(R, f), path.join(t, f)); } catch (_) {}
    }
    const m2 = JSON.parse(fs.readFileSync(path.join(t, 'vinted-sync-extension/manifest.json'), 'utf8'));
    m2.permissions.push('history'); m2.host_permissions.push('https://*.exemple-inconnu.com/*');
    fs.writeFileSync(path.join(t, 'vinted-sync-extension/manifest.json'), JSON.stringify(m2));
    const src = fs.readFileSync(path.join(R, 'scripts/pages-confiance.cjs'), 'utf8');
    fs.mkdirSync(path.join(t, 'scripts')); fs.writeFileSync(path.join(t, 'scripts/pages-confiance.cjs'), src);
    const prev = process.env.PAGES_RACINE; process.env.PAGES_RACINE = t;
    delete require.cache[path.join(t, 'scripts/pages-confiance.cjs')];
    const e = require(path.join(t, 'scripts/pages-confiance.cjs')).verifier();
    if (prev === undefined) delete process.env.PAGES_RACINE; else process.env.PAGES_RACINE = prev;
    dit(e.some((x) => /history/.test(x)) && e.some((x) => /exemple-inconnu/.test(x)), 'B6 (exécuté) une autorisation ou une adresse ajoutée sans phrase ⇒ rouge', e);
    fs.rmSync(t, { recursive: true, force: true });
  }

  // ── C. L'économiseur de données ────────────────────────────────────────────
  console.log('\n── C. l’économiseur de données du téléphone');
  const ed = await imp('src/economieDonnees.js');
  const pt = await imp('src/photoTaille.js');
  dit(typeof ed.economiseDonnees === 'function', 'C1 src/economieDonnees.js lit navigator.connection.saveData', ed.__erreur);
  if (typeof pt.photoPour === 'function' && typeof pt.noterPhotos === 'function') {
    const petite = 'https://images1.vinted.net/t/01_abc/150x210/123.jpeg?s=1', grande = 'https://images1.vinted.net/t/01_abc/f800/123.jpeg?s=2';
    pt.noterPhotos([petite, grande]);
    const nav = (saveData) => { Object.defineProperty(globalThis, 'navigator', { value: saveData === undefined ? {} : { connection: { saveData } }, configurable: true, writable: true }); };
    nav(false);
    const sans = pt.photoPour(petite, 600), fSans = pt.facteurEcran();
    nav(true);
    const avec = pt.photoPour(petite, 600), plein = pt.pleineTaille(petite), fAvec = pt.facteurEcran();
    nav(undefined);
    const safari = pt.photoPour(petite, 600);
    dit(sans === grande && safari === grande, 'C2 sans économiseur (ou navigateur qui ne le dit pas) : la grande taille, comme avant', { sans, safari });
    dit(avec === petite && plein === petite, 'C3 économiseur allumé : jamais une taille plus grande que celle reçue (liste et plein écran)', { avec, plein });
    dit(fAvec === 1 && fSans >= 2, 'C4 économiseur allumé : 1 pixel par point (aucune haute définition)', { fAvec, fSans });
  } else dit(false, 'C2 src/photoTaille.js exécutable', pt.__erreur);
  const app = lire('src/App.jsx');
  const iP = app.indexOf('function prechargerOnglets('), corps = iP >= 0 ? app.slice(iP, iP + 900) : '';
  const iE = corps.indexOf('if (economiseDonnees()) return;'), iM = corps.indexOf('_ongletsPrecharges = true');
  dit(iE > 0 && iE < iM, 'C5 aucun écran préchargé quand l’économiseur est allumé (avant toute file de préchargement)');

  // ── D. Changer son e-mail de connexion ─────────────────────────────────────
  console.log('\n── D. changer son e-mail de connexion');
  const rg = lire('src/ecrans/Reglages.jsx');
  const iA = rg.indexOf('const authSetEmail'), fA = rg.slice(iA, iA + 1600);
  dit(iA > 0 && /avecRetour\('user'\)/.test(fA) && /method:\s*'PUT'/.test(fA) && /JSON\.stringify\(\{\s*email:/.test(fA), 'D1 la demande part à Supabase (PUT /auth/v1/user { email }) avec le lien de retour vers l’app');
  dit(/enAttente:\s*typeof j\.new_email/.test(fA) && /const lireEmailEnAttente/.test(rg) && /j\.new_email/.test(rg.slice(rg.indexOf('const lireEmailEnAttente'), rg.indexOf('const lireEmailEnAttente') + 700)), 'D2 l’adresse en attente de confirmation est lue chez Supabase (`new_email`), jamais « changée » avant');
  dit(/id:'email'[\s\S]{0,400}tr\('cc\.email\.enAttente'/.test(rg) && /'data-email-en-attente'/.test(rg), 'D3 la rangée « e-mail » dit l’adresse en attente');
  dit(/M==='email' \? tr\('cc\.email\.titre'\)/.test(rg) && /tr\('cc\.email\.aide'\)/.test(rg) && !/Adresse e-mail invalide\./.test(rg) && /tr\('cc\.email\.meme'\)/.test(rg), 'D4 la feuille parle par tr() (titre, aide, même adresse refusée)');
  const cles = ['cc.email.titre', 'cc.email.enAttente', 'cc.email.aide', 'cc.statut.lib', 'cc.imp.reconnue', 'cc.imp.importer'];
  const langues = ['fr', 'en', 'es', 'it', 'de'];
  const parLangue = {};
  for (const l of langues) { const m = await imp(`src/i18n/langues/${l}/comptesConfiance.js`); parLangue[l] = (m && m.default) || {}; }
  dit(langues.every((l) => cles.every((k) => typeof parLangue[l][k] === 'string' && parLangue[l][k].trim())) && langues.every((l) => lire(`src/i18n/langues/${l}.js`).includes('...ecran_comptes_confiance')), 'D5 les textes existent dans les 5 langues et sont branchés');
  dit(!/\bpaires?\b/i.test(JSON.stringify(parLangue.fr)), 'D6 on dit « article », jamais « paire »');

  // ── E. Être prévenu des pannes ─────────────────────────────────────────────
  console.log('\n── E. être prévenu des pannes (opt-in, désinscription en un clic)');
  const sa = await imp('api/_lib/statut-abonnes.js');
  if (typeof sa.prevenirAbonnes !== 'function') dit(false, 'E1 api/_lib/statut-abonnes.js exécutable', sa.__erreur);
  else {
    const S = 'cle-de-service-du-banc';
    const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
    const j = sa.jetonDesabonnement(A, S);
    dit(sa.lireJetonDesabonnement(j, S) === A && sa.lireJetonDesabonnement(j.replace(A, B), S) === null && sa.lireJetonDesabonnement(j, 'autre-cle') === null && sa.lireJetonDesabonnement('x', S) === null, 'E1 le lien signé ne désinscrit que CE compte ; un jeton forgé ou d’une autre clé est refusé');
    const avant = { composants: { base: { incident: null }, emails: { incident: { debut: '2026-12-24T08:00:00Z' } } } };
    const apres = { composants: { base: { incident: { debut: '2026-12-24T09:00:00Z' } }, emails: { incident: null, at: '2026-12-24T09:10:00Z' } }, incidents: [{ composant: 'emails', debut: '2026-12-24T08:00:00Z', fin: '2026-12-24T09:10:00Z' }] };
    const ch = sa.changementsStatut(avant, apres);
    dit(ch.debut.length === 1 && ch.debut[0].composant === 'base' && ch.fin.length === 1 && ch.fin[0].composant === 'emails' && ch.fin[0].at === '2026-12-24T09:10:00Z', 'E2 début et fin d’un incident vus entre deux états des sondes');
    const rien = sa.changementsStatut(apres, apres);
    dit(!rien.debut.length && !rien.fin.length, 'E3 un incident qui continue ne renvoie rien (deux e-mails par panne, pas plus)');
    const envois = [];
    const deps = { pret: true, service: S, lister: async () => [A, B, '00000000-0000-0000-0000-000000000000'], adresse: async (o) => (o === A ? { etat: 'ok', email: 'a@exemple.test', langue: 'de' } : { etat: 'non-confirmee', email: 'b@exemple.test', langue: 'fr' }), envoyer: async (m) => { envois.push(m); return { issue: 'envoye' }; } };
    const r = await sa.prevenirAbonnes(ch, deps);
    const lien = sa.lienDesabonnement(A, S);
    dit(envois.length === 2 && envois.every((m) => m.a === 'a@exemple.test'), 'E4 seulement les abonnés à adresse CONFIRMÉE (jamais le propriétaire neutre) : un e-mail de début, un de fin', { n: envois.length, r });
    dit(envois.every((m) => m.entetes['List-Unsubscribe'] === `<${lien}>` && m.entetes['List-Unsubscribe-Post'] === 'List-Unsubscribe=One-Click' && m.texte.includes(lien)), 'E5 chaque e-mail porte le lien de désinscription en un clic (et l’en-tête RFC 8058)');
    dit(/Störung/.test(envois[0].sujet) && /wieder/.test(envois[1].sujet), 'E6 dans la langue du compte', envois.map((m) => m.sujet));
    const e2 = []; const r2 = await sa.prevenirAbonnes(ch, { ...deps, lister: async () => null, envoyer: async (m) => { e2.push(m); return { issue: 'envoye' }; } });
    dit(!e2.length && /pas lus/.test(r2.raison || ''), 'E7 liste des abonnés pas lue ⇒ rien ne part (« pas su » ne vaut pas « tous »)');
    const e3 = []; await sa.prevenirAbonnes(ch, { ...deps, pret: false, envoyer: async (m) => { e3.push(m); return { issue: 'envoye' }; } });
    dit(!e3.length, 'E8 envoi non configuré ⇒ rien');
    // Les routes : opt-in (une ligne absente ⇒ pas abonné), session exigée.
    const ecrits = [];
    const dr = { utilisateurDe: async (q) => (q.sess ? { id: A } : null), lire: async () => ({}), ecrire: async (o, d) => { ecrits.push([o, d]); return true; }, pret: true };
    const g0 = await sa.routeStatutAbonnement({ method: 'GET' }, null, dr);
    const g1 = await sa.routeStatutAbonnement({ method: 'GET', sess: 1 }, null, dr);
    const p1 = await sa.routeStatutAbonnement({ method: 'POST', sess: 1 }, { abonne: true }, dr);
    const g2 = await sa.routeStatutAbonnement({ method: 'GET', sess: 1 }, null, { ...dr, lire: async () => null });
    dit(g0.code === 401 && g1.corps.abonne === false && p1.code === 200 && ecrits.length === 1 && ecrits[0][0] === A && ecrits[0][1].abonne === true && g2.corps.abonne === null, 'E9 opt-in : sans choix ⇒ pas abonné ; session exigée ; SON choix écrit sur SON compte ; lecture ratée ⇒ « pas su »');
  }
  const cp = lire('api/compte.js');
  const iD = cp.indexOf('async function statutDesabonner'), fD = cp.slice(iD, iD + 1400);
  dit(iD > 0 && fD.indexOf("'question'") > 0 && fD.indexOf("'question'") < fD.indexOf('ecrireAboStatut(owner'), 'E10 le lien ouvert (GET) montre une page à un bouton ; la désinscription part du POST (bouton ou messagerie)');
  dit(/mode === 'statut-abonnement'/.test(cp) && /mode === 'statut-desabonner'/.test(cp), 'E11 les routes vivent dans api/compte.js');
  const fonctions = fs.readdirSync(path.join(R, 'api')).filter((f) => f.endsWith('.js'));
  dit(fonctions.length <= 12, `E12 aucune fonction api/ de plus (${fonctions.length} ≤ 12)`);
  const ss = lire('api/_lib/statut-sondes.js'), sr = lire('api/ship-reminders.js');
  dit(/changementsStatut\(precedent, etat\)/.test(ss) && ss.indexOf('changementsStatut(precedent, etat)') > ss.indexOf('if (!ecrit) return') && /prevenir: \(ch\) => prevenirAbonnes\(ch,/.test(sr) && /data->>abonne=eq\.true/.test(sr), 'E13 le passage des sondes prévient les abonnés APRÈS avoir écrit l’état (vu une fois)');
  const sth = lire('public/statut.html');
  dit(/href="\/\?tab=settings&amp;vue=notifications"/.test(sth) && /RETOUR_VUE === 'notifications' \? 'notifications'/.test(rg) && /'data-reglage-statut-abo'/.test(rg), 'E14 la page Statut mène au réglage (elle ne lit toujours aucune session) ; le réglage est dans Notifications');
  const mt = await imp('api/_lib/mail-textes.js');
  dit(typeof mt.tm === 'function' && langues.every((l) => String(mt.tm(l, 'desinsc.pannes') || '').length > 20 && !/desinsc\./.test(mt.tm(l, 'desinsc.pannes')) && /VRM/.test(mt.tm(l, 'statut.sujetDebut', { noms: 'x' }))), 'E15 la page de désinscription et les e-mails existent dans les 5 langues');

  // ── F. Importer son stock : reconnu par l'annonce ──────────────────────────
  console.log('\n── F. importer son stock : reconnu SEULEMENT par lien ou n° d’annonce');
  const is = await imp('src/importStock.js');
  if (typeof is.creerApercu !== 'function' || typeof is.poserCompletes !== 'function') dit(false, 'F1 src/importStock.js : la règle « à compléter » exécutable', is.__erreur || Object.keys(is));
  else {
    const fiches = { '4000000001': { numero: '12' }, '4000000002': { numero: '13', buyPrice: '20,00' }, '4000000003': { numero: '14' } };
    const couts = { '14': '9,00' };
    const ident = new Map(); const fp = new Map();
    for (const [id, f] of Object.entries(fiches)) { ident.set('vinted:' + id, 'annonce Vinted'); ident.set('id:' + id, 'annonce Vinted'); const x = { cle: id, numero: f.numero, prixAchat: f.buyPrice || couts[f.numero] || '' }; fp.set('vinted:' + id, x); fp.set('id:' + id, x); }
    const entete = ['Titre', "Lien de l'annonce", "Identifiant d'annonce", "Prix d'achat"];
    const rows = [entete,
      ['Nike Air Max 90', 'https://www.vinted.fr/items/4000000001-nike-air-max', '', '35,50'],   // reconnue, prix vide ⇒ à compléter
      ['Nike Air Max 90', 'https://www.vinted.fr/items/4000000002-nike', '', '30'],             // reconnue, prix saisi ⇒ gardé
      ['Nike Air Max 90', '', '4000000003', '11'],                                                // reconnue par le n°, prix au N° ⇒ gardé
      ...Array.from({ length: 50 }, () => ['Nike Air Max 90', '', '', '35,50']),                 // 50 titres identiques, sans lien
    ];
    const colonnes = is.reconnaitreColonnes('stock', entete);
    const L = is.apercu('stock', { rows, colonnes, identitesPrises: ident, fichePrise: (k) => fp.get(k) || null, numeroDe: (b) => b, numeroPris: () => '', numerosNeufs: true });
    const etats = L.map((l) => l.etat);
    dit(etats[0] === 'complete' && L[0].complete && L[0].complete.cle === '4000000001' && L[0].complete.buyPrice === '35,50', 'F1 une ligne reconnue par SON lien, prix vide dans VRM ⇒ « à compléter » avec le prix du fichier', L[0]);
    dit(etats[1] === 'double' && etats[2] === 'double', 'F2 un prix déjà saisi (sur la fiche ou au N°) n’est jamais remplacé', etats.slice(0, 3));
    dit(L.slice(3).every((l) => l.etat !== 'complete' && !l.complete), 'F3 50 lignes au MÊME titre sans lien ni n° : aucune n’est reliée à un article (jamais par le titre)');
    const sansFiche = is.apercu('stock', { rows: rows.slice(0, 2), colonnes, identitesPrises: ident, numeroDe: (b) => b, numeroPris: () => '', numerosNeufs: true });
    dit(sansFiche[0].etat === 'double', 'F4 sans fiche connue pour l’identité : « déjà là », rien posé (pas su ⇒ rien)');
    const sansPrix = is.apercu('stock', { rows: [entete, ['x', 'https://www.vinted.fr/items/4000000001-x', '', 'abc']], colonnes, identitesPrises: ident, fichePrise: (k) => fp.get(k) || null, numeroDe: (b) => b, numeroPris: () => '', numerosNeufs: true });
    dit(sansPrix[0].etat !== 'complete', 'F5 un prix illisible n’est jamais deviné (rien à compléter)');
    const res = is.resume(L);
    dit(res.completes === 1 && res.doubles === 2, 'F6 l’aperçu compte les lignes reconnues à compléter et celles déjà là', res);
    const w = is.ecritures('stock', L, { nouvelId: (() => { let i = 0; return () => 'si_' + (++i); })(), importId: 'imp_t', depart: 100 });
    dit(Array.isArray(w.completes) && w.completes.length === 1 && w.completes[0].cle === '4000000001', 'F7 « Importer » emporte le prix à compléter de la ligne reconnue');
    // Écriture : relue au moment d'écrire — une saisie arrivée entre l'aperçu et le clic gagne.
    const entre = { ...fiches, '4000000001': { numero: '12', buyPrice: '40,00' } };
    const p0 = is.poserCompletes(w.completes, { fiches: entre, couts });
    const p0b = is.poserCompletes(w.completes, { fiches, couts: { ...couts, 12: '41,00' } });
    dit(!Object.keys(p0.poses).length && !Object.keys(p0b.poses).length && p0b.couts['12'] === '41,00', 'F8 une saisie posée entre l’aperçu et le clic gagne (fiche ou N° relus, jamais écrasés)');
    const p1 = is.poserCompletes(w.completes, { fiches, couts });
    dit(Object.keys(p1.poses).length === 1 && p1.couts['12'] === '35,50' && p1.couts['14'] === '9,00' && Object.keys(p1.couts).length === 2, 'F9 le prix est rangé au N° de l’article, rien d’autre ne change (les fiches et leurs N° jamais réécrits)');
    const imp1 = { id: 'imp_t', type: 'stock', ids: [], couts: p1.poses };
    const a0 = is.annulerImport(imp1, { stock: [], couts: { ...p1.couts, 12: '36,00' }, imports: [imp1] });
    const a1 = is.annulerImport(imp1, { stock: [], couts: p1.couts, imports: [imp1] });
    dit(a0.couts['12'] === '36,00' && !('12' in a1.couts) && a1.couts['14'] === '9,00', 'F10 « Annuler » retire le prix posé par l’import, jamais une correction de sa main');
  }
  const rp = lire('src/ecrans/ReglagesPanneaux.jsx');
  const appels = [...rp.matchAll(/poserCompletes\(/g)].map((m) => m.index);
  const iEcr = rp.indexOf('  ecrire: async (mode, w) => {'), iAnn = rp.indexOf('  annuler: async (imp) => {');
  dit(appels.length === 1 && appels[0] > iEcr && appels[0] < iAnn, 'F11 rien n’est écrit hors du clic « Importer » (la pose vit dans l’écriture de l’import, seule)');
  dit(/const fichesPrisesImport/.test(rp) && /if \(!lbc\.has\(id\)\) m\.set\('id:' \+ id, x\)/.test(rp) && /fichePrise: fichesPrisesImport\(\)/.test(rp), 'F12 un n° d’annonce seul qui désigne aussi une annonce Leboncoin est ambigu : aucune fiche');
  const ui = lire('src/composants/ImportStock.jsx');
  dit(/data-imps-completes=\{res\.completes\}/.test(ui) && /disabled=\{!aFaire \|\| ecriture\}/.test(ui) && /data-imps-reconnue/.test(ui), 'F13 l’aperçu montre les lignes reconnues avant SON clic, et le bouton les compte');

  console.log(`\n${rouges ? '❌' : '✅'} ${verts} vert(s), ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})();
