// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « VRM APPRENTIE » (19 déc.) — node scripts/audit-apprentie.cjs [--mutation]
//  Ce que le banc réel (scripts/bancs/apprentie-enregistre.cjs) ne peut pas tout voir, jugé sur le CODE et la RÈGLE :
//   1. autorisations : storage + alarms seulement ; hôtes : Leboncoin, Vestiaire, vrm.center, rien d'autre ; aucune page
//      d'extension qui joint le réseau (connect-src 'none') ;
//   2. LECTURE SEULE sur les sites : aucun clic, aucune frappe, aucun envoi, aucun événement fabriqué, ni debugger/CDP,
//      ni maquillage de `isTrusted` dans ce qui tourne sur leurs pages ; SES gestes seulement (`isTrusted` exigé) ;
//   3. les requêtes : ni cookie, ni en-tête, ni jeton lus ;
//   4. la règle (regle.js), exécutée : champs sensibles, modèles, liste blanche qui fait tomber une valeur glissée ;
//   5. regle-page.js = regle.js, octet pour octet ;
//   6. l'app : le pont écrit dans `vrm_gestes_appris` (jamais `main`), par comparer-et-échanger, avec la MÊME règle ;
//   7. l'extension principale et ses zips ne sont pas touchés par ce lot.
//  --mutation : des copies affaiblies de la règle ⇒ chaque copie doit faire tomber au moins un contrôle.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = path.resolve(__dirname, '..');
const D = path.join(RACINE, 'vrm-apprentie-extension');
const lire = (f) => fs.readFileSync(path.join(D, f), 'utf8');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"\\])\/\/.*$/gm, '$1');

function charger(source) { const ctx = { console, URL, URLSearchParams }; ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(source, ctx); return ctx.VrmApprentieRegle; }

function juger(regleSource) {
  const ko = [], ok = [];
  const dit = (v, quoi, detail) => { (v ? ok : ko).push(quoi + (v || !detail ? '' : ' — ' + detail)); };
  // 1. Autorisations
  const m = JSON.parse(lire('manifest.json'));
  dit(m.manifest_version === 3 && /^1\.\d+\.\d+$/.test(m.version), 'MV3, sa propre version (1.x)', m.version);
  dit(JSON.stringify([...(m.permissions || [])].sort()) === JSON.stringify(['alarms', 'storage']), 'autorisations : storage et alarms seulement', JSON.stringify(m.permissions));
  dit(JSON.stringify([...(m.host_permissions || [])].sort()) === JSON.stringify(['https://*.leboncoin.fr/*', 'https://*.vestiairecollective.com/*', 'https://vrm.center/*']), 'hôtes : Leboncoin, Vestiaire, vrm.center seulement', JSON.stringify(m.host_permissions));
  dit(!m.optional_host_permissions && !m.optional_permissions && !m.externally_connectable && !m.web_accessible_resources, 'aucune autorisation facultative, aucune ressource exposée aux pages');
  const csp = (m.content_security_policy || {}).extension_pages || '';
  dit(/script-src 'self'/.test(csp) && /connect-src 'none'/.test(csp), 'les pages de l’extension ne joignent aucun serveur (connect-src none)', csp);
  const matches = (m.content_scripts || []).flatMap((c) => c.matches);
  dit(matches.every((x) => /^https:\/\/(?:\*\.leboncoin\.fr|\*\.vestiairecollective\.com|vrm\.center)\/\*$/.test(x)), 'les scripts de page ne tournent que sur les deux sites et vrm.center');
  dit((m.content_scripts || []).every((c) => !c.all_frames), 'aucun cadre tiers (all_frames faux)');
  // 2. Lecture seule sur les sites
  const surPage = ['apprentie.js', 'reseau-page.js', 'pont-vrm.js'].map((f) => [f, sansCommentaires(lire(f))]);
  const INTERDIT = [/\.click\s*\(/, /dispatchEvent\s*\(/, /new\s+(?:Mouse|Keyboard|Pointer|Input|Touch|Focus|Submit|Drag)Event/, /\.submit\s*\(/, /requestSubmit/, /execCommand/, /chrome\.debugger/, /defineProperty\([^)]*isTrusted/, /\.(?:value|checked|selectedIndex|innerText|textContent)\s*=(?!=)/, /\.focus\s*\(/, /\.blur\s*\(/, /\.files\s*=(?!=)/, /setFileInputFiles|Input\.dispatch/, /\bfetch\s*\(/, /XMLHttpRequest\s*\(/, /sendBeacon/];
  for (const [f, s] of surPage) {
    // Ce qui est permis : envelopper fetch/XHR (on regarde, la requête de la page part telle quelle) ; écrire SA pastille.
    const t = (f === 'reseau-page.js' ? s.replace(/fetch0\.apply|window\.fetch\s*=|typeof fetch0/g, '') : s).replace(/hote\.__n\.textContent\s*=/g, '');
    const vus = INTERDIT.filter((re) => re.test(t)).map(String);
    dit(!vus.length, `${f} : ne clique, ne tape, n'envoie, ne fabrique rien`, vus.join(' '));
  }
  const app = sansCommentaires(lire('apprentie.js'));
  // Chaque écouteur d'un geste (clic, changement, focus, saisie, sortie, dépôt, envoi) commence par exiger isTrusted.
  const ecouteurs = [...app.matchAll(/function (sur(?:Clic|Change|Focus|Input|Sortie|Depot|Envoi))\(ev\) \{\s*([^\n]*)/g)];
  const sans = ecouteurs.filter((x) => !/^if \(!actif \|\| !ev\.isTrusted\) return;/.test(x[2])).map((x) => x[1]);
  dit(ecouteurs.length === 7 && !sans.length, 'chaque geste noté exige un événement de confiance (isTrusted)', `écouteurs : ${ecouteurs.length}, sans garde : ${sans.join(', ')}`);
  dit(/sender\.tab\.id !== d\.tabId/.test(lire('background.js')), 'seul l’onglet ouvert par SON toucher est écouté');
  dit(/String\(sender\.url \|\| ''\)\.startsWith\(chrome\.runtime\.getURL\('popup\.html'\)\)/.test(lire('background.js')), 'commencer / arrêter : depuis le panneau seulement');
  // 3. Requêtes : ni cookie, ni en-tête, ni jeton
  const res = sansCommentaires(lire('reseau-page.js'));
  dit(!/cookie|getAllResponseHeaders|setRequestHeader|authorization|init\.headers|\.headers\s*\)/i.test(res.replace(/res\.headers\.get\('content-(?:type|length)'\)/g, '').replace(/getResponseHeader\('content-type'\)/g, '')), 'les requêtes : aucun cookie, aucun en-tête, aucun jeton lu');
  dit(/data-vrm-apprentie'\) === '1'/.test(res), 'les requêtes ne sont regardées que pendant un enregistrement');
  // 4. La règle, exécutée
  let R = null;
  try { R = charger(regleSource); } catch (e) { dit(false, 'la règle se charge', e.message); }
  if (R) {
    const s = (d) => R.estSensible(d);
    dit(s({ type: 'password' }) && s({ type: 'tel' }) && s({ type: 'email' }) && s({ autocomplete: 'cc-number' }) && s({ autocomplete: 'postal-code' }) && s({ texte: 'IBAN' }) && s({ texte: 'Code postal ou ville' }) && s({ texte: 'Numéro de téléphone' }) && s({ texte: 'Adresse' }) && s({ texte: 'Prénom' }) && s({ texte: 'Mot de passe' }), 'champs sensibles : mot de passe, téléphone, e-mail, carte, code postal, IBAN, adresse, nom');
    dit(!s({ texte: "Titre de l'annonce subject" }) && !s({ texte: 'Description body' }) && !s({ texte: 'Prix price', type: 'text' }) && !s({ texte: 'Marque brand' }), 'les champs de l’annonce ne sont pas sensibles');
    dit(R.genreDe({ texte: "Titre de l'annonce" }) === 'titre' && R.genreDe({ texte: 'Prix' }) === 'prix' && R.genreDe({ texte: 'Pointure' }) === 'taille' && R.genreDe({ type: 'file' }) === 'photos' && R.genreDe({ tag: 'textarea', texte: 'x' }) === 'description' && R.genreDe({ sensible: true, texte: 'Prix' }) === 'sensible', 'genres : titre, prix, taille, photos, description ; sensible d’abord');
    const fiche = R.ficheSure({ format: 'vrm-geste-appris', site: 'leboncoin', id: 'g-abc123', appris: '2026-12-19T10:00:00Z', depart: 'www.leboncoin.fr/deposer-une-annonce', etapes: [
      { action: 'saisir', page: 'www.leboncoin.fr/deposer-une-annonce', genre: 'titre', cible: { sig: { tag: 'input', name: 'subject', texte: 'titre' }, reperes: [{ par: 'label', v: "titre de l'annonce" }, { par: 'css', v: 'input#subject' }] }, saisie: { modele: '{titre}', longueur: 20, max: 70, valeur: 'Nike Zorglub' }, valeur: 'Nike Zorglub', attente: { ms: 1200 } },
      { action: 'saisir', page: 'www.leboncoin.fr/deposer-une-annonce', genre: 'sensible', cible: { sig: { tag: 'input', type: 'password', name: 'password' }, reperes: [] }, saisie: { modele: '{texte}', longueur: 12, valeur: 'Secret!42' }, attente: { ms: 10 } },
      { action: 'choisir', page: 'www.leboncoin.fr/deposer-une-annonce', genre: 'taille', cible: { sig: { tag: 'li', role: 'option', texte: 'quarante deux' }, reperes: [{ par: 'texte', v: 'quarante deux' }, { par: 'role', role: 'option', nom: 'quarante deux' }] }, option: { modele: '{taille}', nb: 5, texte: 'quarante deux' }, attente: { ms: 10 } },
      { action: 'cliquer', genre: 'bouton', cible: { sig: null, reperes: [] }, attente: { ms: 1 } },
      { action: 'envoyer', page: 'www.leboncoin.fr/deposer-une-annonce', genre: 'bouton', cible: { sig: { tag: 'button', testid: 'submit-ad', texte: 'deposer mon annonce' }, reperes: [] }, attente: { ms: 5 } },
      { action: 'pirater', genre: 'titre', cible: { sig: { tag: 'input' } } },
    ], requetes: [
      { m: 'POST', h: 'api.leboncoin.fr', p: '/api/adsubmit/v1/classifieds', q: ['token'], corps: ['subject:string', 'subject:string=Nike', 'price[]:number', 'phone:0612345678'], st: 200, reponse: ['ad_id:number'], entetes: { authorization: 'Bearer x' } },
      { m: 'GET', h: 'api.leboncoin.fr', p: '/api/x?token=abc' },
    ], fin: { confirmation: { page: 'www.leboncoin.fr/x', titre: 'votre annonce a bien ete deposee', vue: true } }, secret: 'x' });
    const j = JSON.stringify(fiche || {});
    dit(!!fiche && fiche.etapes.length === 4, 'la fiche rebâtie garde les 4 gestes valides (l’inconnu et le sans-repère tombent)', fiche && String(fiche.etapes.length));
    dit(!/zorglub|secret|0612345678|bearer|quarante/i.test(j) && !/"valeur"|"entetes"|"secret"/.test(j), 'une valeur glissée (saisie, option, requête, en-tête) ne passe pas la règle', j.slice(0, 200));
    dit(fiche && fiche.etapes[1].sensible === true && !fiche.etapes[1].saisie, 'un champ sensible : ni valeur ni longueur');
    dit(fiche && fiche.etapes[0].saisie.modele === '{titre}' && fiche.etapes[0].saisie.longueur === 20 && fiche.etapes[0].saisie.max === 70, 'une saisie : son modèle, sa longueur, sa limite');
    dit(fiche && !fiche.etapes[2].option.texte && !fiche.etapes[2].cible.sig, 'l’option choisie de l’annonce n’est ni gardée ni un repère');
    dit(fiche && fiche.requetes.length === 1 && fiche.requetes[0].corps.join() === 'subject:string,price[]:number', 'une requête : sa forme seulement (clés:types)', fiche && JSON.stringify(fiche.requetes));
    dit(fiche && fiche.fin.envoyer === 4 && fiche.resume.complet === true, 'la fin : le geste Publier et la confirmation');
    dit(JSON.stringify(R.formeCorps(JSON.stringify({ a: { b: [{ c: 1 }] }, d: 'x' }))) === JSON.stringify(['a.b[].c:number', 'd:string']) && R.formeCorps('a=1&b%5B%5D=2').join() === 'a:form,b:form', 'la forme d’un corps (JSON, formulaire)');
    const adr = R.formeAdresse('https://api.leboncoin.fr/api/ads/2468013579/images/9f1c2d3e-0000-4000-8000-000000000000?token=abc&page=2');
    dit(adr && adr.p === '/api/ads/{id}/images/{uuid}' && adr.q.join() === 'token,page' && !/abc/.test(JSON.stringify(adr)), 'la forme d’une adresse (identifiants, clés sans valeur)', JSON.stringify(adr));
    dit(!R.requeteUtile('POST', R.formeAdresse('https://www.leboncoin.fr/collect?x=1'), 'leboncoin') && R.requeteUtile('PUT', R.formeAdresse('https://apiv2.vestiairecollective.com/listing/drafts/1/submit'), 'vestiaire') && !R.requeteUtile('POST', R.formeAdresse('https://evil.example/api'), 'leboncoin'), 'le bruit et les autres hôtes sont écartés (Vestiaire « collective » gardé)');
  }
  // 5. Une seule règle
  dit(lire('regle.js') === lire('regle-page.js'), 'regle-page.js est regle.js, octet pour octet', 'node scripts/zip-apprentie.cjs');
  // 6. L'app
  const ecoute = fs.readFileSync(path.join(RACINE, 'src/gestesAppris/ecoute.js'), 'utf8');
  dit(/LIGNE_GESTES = 'vrm_gestes_appris'/.test(ecoute) && !/'main'/.test(sansCommentaires(ecoute)), 'l’app écrit la ligne dédiée `vrm_gestes_appris`, jamais `main`');
  dit(/import '\.\.\/\.\.\/vrm-apprentie-extension\/regle\.js'/.test(ecoute) && /regle\.ficheSure\(g\)/.test(ecoute), 'l’app rebâtit chaque geste par la MÊME règle');
  dit(/modifierLigne\(LIGNE_GESTES/.test(ecoute) && /ev\.source !== window \|\| ev\.origin !== window\.location\.origin/.test(ecoute), 'comparer-et-échanger ; messages de CETTE page seulement');
  dit(/if \(!r\) return;/.test(ecoute), 'une écriture « pas su » ne répond rien (le pont redemande)');
  const appJsx = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8');
  dit(/import\("\.\/gestesAppris\/ecoute\.js"\)/.test(appJsx), 'l’app écoute le pont (chargé à part)');
  // 7. L'extension principale n'est pas touchée
  let diff = '';
  try { diff = require('child_process').execFileSync('git', ['diff', '--name-only', 'origin/main', '--', 'vinted-sync-extension', 'public/VRM-extension.zip', 'public/VRM-extension-webstore.zip'], { cwd: RACINE, encoding: 'utf8' }).trim(); } catch (_) { diff = ''; }
  // (20 déc., train 3) Ce contrôle garde l'extension principale pendant le chantier Apprentie ; une fois Apprentie dans `main`, une
  // branche qui change l'extension principale le fait sous une NOUVELLE version (CLAUDE.md §6 : deux contenus, deux numéros) —
  // jamais en douce. Intacte, ou montée au-dessus de celle de `main`.
  const vers = (t) => ((String(t).match(/"version"\s*:\s*"([\d.]+)"/) || [])[1] || '').split('.').map(Number);
  let vMain = [], vIci = vers(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/manifest.json'), 'utf8'));
  try { vMain = vers(require('child_process').execFileSync('git', ['show', 'origin/main:vinted-sync-extension/manifest.json'], { cwd: RACINE, encoding: 'utf8' })); } catch (_) { /* pas de main : intacte exigée */ }
  const plusHaute = vMain.length === 3 && vIci.length === 3 && (vIci[0] - vMain[0] || vIci[1] - vMain[1] || vIci[2] - vMain[2]) > 0;
  dit(!diff || plusHaute, 'l’extension principale et ses zips sont intacts (ou sous une version plus haute que celle de main)', diff + ' · ' + vIci.join('.') + ' / main ' + vMain.join('.'));
  // 7b. Les deux extensions restent SÉPARÉES (19 déc., phase 2 : la principale lit le geste rangé dans la base, jamais un
  //    fichier de l'apprentie ; l'apprentie n'embarque rien de la principale et ne peut rien publier).
  const principale = fs.readdirSync(path.join(RACINE, 'vinted-sync-extension'));
  const mPrinc = JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension/manifest.json'), 'utf8'));
  dit(!principale.some((f) => /apprentie/i.test(f)) && !JSON.stringify(mPrinc).includes('apprentie'), 'l’extension principale n’embarque aucun fichier de l’apprentie', principale.filter((f) => /apprentie/i.test(f)).join(', '));
  dit(!fs.readdirSync(D).some((f) => /^(vrm-depot-aussi|lbc-|vc-|content|inject|bridge)/.test(f)) && !/vrm-depot-aussi|aussiUI|publierAussi/.test(lire('background.js')), 'l’apprentie n’embarque rien de la principale et ne publie rien');
  return { ok, ko };
}

if (process.argv.includes('--mutation')) {
  const base = lire('regle.js');
  const MUT = {
    'champ sensible jamais reconnu': ["R.estSensible = function (d) {", "R.estSensible = function (d) { return false;"],
    'valeur de saisie gardée': ['o.saisie = s;', 'o.saisie = s; if (e.saisie.valeur) s.valeur = e.saisie.valeur;'],
    'texte de l’option gardé': ["if (!R.GENRES_CONTENU.has(o.genre)) { const t = txt(op.texte, 40, RE_TEXTE); if (t) o.option.texte = t; }", "{ const t = txt(op.texte, 40, RE_TEXTE); if (t) o.option.texte = t; }"],
    'corps de requête non filtré': ["const ligne = (l) => (Array.isArray(l) ? l : []).filter((c) => typeof c === 'string' && /^[\\w$.{}()[\\]-]{1,90}:[a-z]{3,10}$/.test(c) && !/\\d{3,}/.test(c)).slice(0, 60);", "const ligne = (l) => (Array.isArray(l) ? l : []).slice(0, 60);"],
    'bruit gardé': ["if (R.BRUIT_HOTE.test(adr.h) || R.BRUIT.test(adr.p)) return false;", ''],
  };
  let n = 0;
  for (const [nom, [a, b]] of Object.entries(MUT)) {
    if (!base.includes(a)) { console.log('✗ mutation introuvable :', nom); continue; }
    const r = juger(base.replace(a, b));
    const ko = r.ko.filter((x) => !/regle-page\.js est regle\.js/.test(x));   // la copie mutée diffère forcément : ce contrôle-là ne compte pas
    console.log(ko.length ? '✓' : '✗', `mutation « ${nom} » :`, ko.length ? 'ROUGE (' + ko[0].slice(0, 120) + ')' : 'restée verte');
    if (ko.length) n++;
  }
  const t = Object.keys(MUT).length;
  console.log(n === t ? `\nLes ${t} mutations sont rouges.` : `\n${t - n} mutation(s) passée(s) inaperçue(s).`);
  process.exit(n === t ? 0 : 1);
}
const r = juger(lire('regle.js'));
for (const x of r.ok) console.log('✅', x);
for (const x of r.ko) console.log('❌', x);
console.log(r.ko.length ? `\n${r.ko.length} contrôle(s) non conforme(s).` : `\nVRM Apprentie : ${r.ok.length} contrôles conformes.`);
process.exit(r.ko.length ? 1 : 0);
