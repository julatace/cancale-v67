// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'OUVERTURE (15 nov., chantier « ouverture »)
//  Julien : « L'app bug quand je l'ouvre. » Récit : docs/passation/2026-11-15-ouverture.md.
//  Le banc (scripts/bancs/ouverture.cjs) rend l'app ; ici les RÈGLES, exécutées :
//   1. aucun `React.lazy` / `lazy` de React nu dans src/ : tout morceau à la demande passe
//      par `lazySur` (src/chargementSur.js) ;
//   2. `chargerSur` ne rend JAMAIS un module sans écran (`undefined` ⇒ React lirait
//      `undefined.default`) ; deux échecs + nouvelle version ⇒ promesse en attente
//      (rechargement), sinon erreur MARQUÉE (« Mettre à jour VRM ») ;
//   3. la garde des rechargements : une fois par version cible, trois en dix minutes au plus ;
//   4. `estErreurMorceau` reconnaît les messages relevés dans le journal des plantages ;
//   5. le rechargement OUBLIE la coquille du service worker (sinon A ▸ A ▸ B, mesuré) ;
//   6. l'écran de démarrage : le fond natif `--n-fond` (20 nov., plus de dégradé), la barre d'état
//      assortie (demarrage-theme.js), le manifeste, aucun script en ligne.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + String(d).slice(0, 240) : '')); };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

(async () => {
  // 1. aucun lazy nu
  const fichiers = [];
  const parcourir = (d) => { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) parcourir(p); else if (/\.(jsx?|mjs)$/.test(f.name)) fichiers.push(p); } };
  parcourir(path.join(R, 'src'));
  const nus = [];
  for (const f of fichiers) {
    if (/chargementSur\.js$/.test(f)) continue;
    const t = sansCommentaires(fs.readFileSync(f, 'utf8'));
    if (/React\.lazy\s*\(/.test(t) || /(^|[^\w.$])lazy\s*\(/.test(t) || /import\s*(React\s*,\s*)?\{[^}]*\blazy\b[^}]*\}\s*from\s*['"]react['"]/.test(t)) nus.push(path.relative(R, f));
  }
  dit(nus.length === 0, 'aucun React.lazy nu dans src/ (tout passe par lazySur)', nus.join(', '));
  const usages = fichiers.reduce((n, f) => n + (fs.readFileSync(f, 'utf8').match(/lazySur\(/g) || []).length, 0);
  dit(usages >= 30, 'lazySur sert les morceaux à la demande (' + usages + ' usages)');

  // 2. chargerSur, exécuté
  global.window = { dispatchEvent() {}, location: { reload() {} } };
  const cs = await import(pathToFileURL(path.join(R, 'src', 'chargementSur.js')).href);
  const ecran = { default: () => null };
  const rate = () => Promise.reject(new TypeError('Failed to fetch dynamically imported module: /assets/Reglages-x.js'));
  const jamaisVrai = async () => false, toujoursVrai = async () => true;
  dit(await cs.chargerSur(() => Promise.resolve(ecran), { relance: 1, verifier: jamaisVrai }) === ecran, 'un morceau qui arrive est rendu tel quel');
  { let n = 0; const m = await cs.chargerSur(() => (++n === 1 ? rate() : Promise.resolve(ecran)), { relance: 1, verifier: jamaisVrai }); dit(m === ecran && n === 2, 'raté une fois puis arrivé : relancé UNE fois, rendu'); }
  { let e = null; let n = 0; try { await cs.chargerSur(() => { n++; return rate(); }, { relance: 1, verifier: jamaisVrai }); } catch (x) { e = x; } dit(!!e && e.vrmMorceau === true && n === 2 && cs.estErreurMorceau(e), 'raté deux fois, même version : erreur MARQUÉE « morceau » (Mettre à jour VRM)', e && e.message); }
  { let e = null, rendu = 'rien'; try { rendu = await cs.chargerSur(() => Promise.resolve(undefined), { relance: 1, verifier: jamaisVrai }); } catch (x) { e = x; } dit(rendu === 'rien' && !!e && e.vrmMorceau === true, 'un module VIDE (undefined) n\'est jamais rendu à React.lazy (« reading \'default\' »)', String(rendu)); }
  { let e = null; try { await cs.chargerSur(() => Promise.resolve({ FactureVente: () => null }), { relance: 1, verifier: jamaisVrai }); } catch (x) { e = x; } dit(!!e && e.vrmMorceau === true, 'un module sans `default` (export renommé) n\'est jamais rendu'); }
  // (30 nov., robustesse-ouverture) Le message dit CE QUE LE SERVEUR SERT : la même version (ou pas su) ⇒ jamais
  // « une nouvelle version est en ligne » ; seulement quand le serveur en sert une autre.
  for (const [lu, attendu] of [['meme', 'meme'], ['nouvelle', 'nouvelle'], [null, null], ['horsligne', 'horsligne']]) {
    let e = null; try { await cs.chargerSur(rate, { relance: 1, verifier: jamaisVrai, etat: async () => lu }); } catch (x) { e = x; }
    dit(!!e && e.vrmMorceau === true && e.vrmVersion === attendu, 'raté deux fois, serveur « ' + lu + ' » : l\'erreur porte vrmVersion = ' + attendu, e && e.vrmVersion);
  }
  { let e = null; try { await cs.chargerSur(rate, { relance: 1, verifier: jamaisVrai, etat: async () => { throw new Error('x'); } }); } catch (x) { e = x; } dit(!!e && e.vrmMorceau === true && e.vrmVersion === null, 'la lecture de version qui casse ⇒ « pas su » (null), l\'erreur reste marquée'); }
  { const actuelle = '/assets/index-AAAA.js';
    global.document = { querySelector: (s) => (/assets\/index-/.test(s) ? { getAttribute: () => actuelle } : null) };
    dit(await cs.etatVersions(async () => actuelle) === 'meme', 'etatVersions : le serveur sert la version de la page ⇒ « meme »');
    dit(await cs.etatVersions(async () => '/assets/index-BBBB.js') === 'nouvelle', 'etatVersions : une autre ⇒ « nouvelle »');
    dit(await cs.etatVersions(async () => null) === null, 'etatVersions : serveur muet ⇒ null (pas su)');
    delete global.document; }
  dit(await cs.etatVersions(async () => '/assets/index-BBBB.js') === null, 'etatVersions : page sans empreinte (hors build) ⇒ null, jamais « nouvelle »');
  for (const etat of ['meme', null, 'inconnu', undefined, 'n importe quoi']) {
    const m = cs.messageMaj(etat, false);
    dit(m.texte !== 'maj.texte' && m.titre !== 'maj.titre' && m.bouton === 'maj.ecran.bouton', 'messageMaj(' + etat + ') : « cet écran ne s’est pas chargé » + Recharger, jamais « nouvelle version »', JSON.stringify(m));
  }
  dit(cs.messageMaj('meme', false).texte === 'maj.ecran.texteMeme', 'messageMaj(meme) dit que VRM est à jour');
  dit(cs.messageMaj('nouvelle', false).texte === 'maj.texte', 'messageMaj(nouvelle) garde « une nouvelle version est en ligne »');
  // (17 déc., etats-erreur) Hors ligne : une phrase courte visible, la phrase longue sous « Pourquoi ? » (§7), jamais « Mettre à jour VRM ».
  { const h1 = cs.messageMaj('nouvelle', true), h2 = cs.messageMaj('horsligne', false);
    dit([h1, h2].every((h) => h.texte === 'maj.horsLigne.court' && h.pourquoi === 'maj.texteHorsLigne' && h.titre !== 'maj.titre'), 'hors ligne ⇒ « Pas de connexion », une phrase, le détail sous « Pourquoi ? »', JSON.stringify([h1, h2])); }
  { const maj = sansCommentaires(fs.readFileSync(path.join(R, 'src', 'composants', 'MettreAJourVRM.jsx'), 'utf8'));
    dit(/messageMaj\(/.test(maj) && !/tr\('maj\.texte'\)/.test(maj) && /err\.vrmVersion/.test(maj), 'MettreAJourVRM prend son texte de messageMaj et de l’erreur (aucun « maj.texte » écrit en dur)'); }
  { let fini = false; cs.chargerSur(rate, { relance: 1, verifier: toujoursVrai }).then(() => { fini = true; }, () => { fini = true; }); await new Promise((r) => setTimeout(r, 60)); dit(!fini, 'raté deux fois, nouvelle version en ligne : la promesse RESTE en attente (l\'écran garde son attente, la page se recharge)'); }

  // 3. la garde
  const T = 1e12;
  dit(cs.rechargementPermis(null, 'b.js', T) === true, 'garde : un premier rechargement vers b.js est permis');
  dit(cs.rechargementPermis({ l: [{ cible: 'b.js', at: T - 1000 }] }, 'b.js', T) === false, 'garde : pas deux fois vers la MÊME version en dix minutes (jamais une boucle)');
  dit(cs.rechargementPermis({ l: [{ cible: 'b.js', at: T - 11 * 60e3 }] }, 'b.js', T) === true, 'garde : au-delà de dix minutes, de nouveau permis');
  dit(cs.rechargementPermis({ l: [{ cible: 'b.js', at: T - 1000 }] }, 'c.js', T) === true, 'garde : une AUTRE nouvelle version est permise');
  dit(cs.rechargementPermis({ l: [{ cible: 'a', at: T - 1 }, { cible: 'b', at: T - 2 }, { cible: 'c', at: T - 3 }] }, 'd', T) === false, 'garde : trois en dix minutes au plus');

  // 4. les messages relevés dans le journal des plantages (iOS Safari, Chrome)
  for (const m of ["Cannot read properties of undefined (reading 'default')", "undefined is not an object (evaluating 'f._result.default')", 'Unable to preload CSS for /assets/App-CqlTqPbu.css', 'Failed to fetch dynamically imported module: https://vrm.center/assets/Reglages-x.js', 'Importing a module script failed.'])
    dit(cs.estErreurMorceau(new Error(m)), 'reconnu comme morceau introuvable : « ' + m.slice(0, 60) + ' »');
  dit(!cs.estErreurMorceau(new Error("Cannot read properties of undefined (reading 'title')")), 'une vraie erreur d\'écran reste une erreur d\'écran');

  // 5. le rechargement oublie la coquille ; les rechargements de version passent par lui
  const src = sansCommentaires(fs.readFileSync(path.join(R, 'src', 'chargementSur.js'), 'utf8'));
  const corps = (/export async function rechargerVersNouvelle[\s\S]*?\n}\n/.exec(src) || [''])[0];
  dit(/oublierCoquille\(\)/.test(corps) && corps.indexOf('oublierCoquille()') < corps.indexOf('location.reload()'), 'rechargerVersNouvelle oublie la coquille AVANT de relire la page');
  const sw = fs.readFileSync(path.join(R, 'public', 'sw.js'), 'utf8');
  const nomCache = (/const CACHE = '([^']+)'/.exec(sw) || [])[1] || '';
  dit(/^vrm-shell/.test(nomCache), 'la coquille du service worker vit dans une réserve « vrm-shell* » (celle qu\'on oublie)', nomCache);
  const main = sansCommentaires(fs.readFileSync(path.join(R, 'src', 'main.jsx'), 'utf8'));
  const ecoute = (/addEventListener\('vite:preloadError'[\s\S]*?\}\);/.exec(main) || [''])[0];
  dit(!/location\.reload\(/.test(ecoute) && /verifierMorceauPerime\(/.test(ecoute) && !/preventDefault\(/.test(ecoute), 'vite:preloadError : plus de rechargement aveugle, jamais preventDefault, la version est relue');
  dit(/rechargerVersNouvelle\(\{ cible: fp/.test(main), 'la vérification de version recharge par rechargerVersNouvelle (coquille oubliée, garde)');
  // (30 nov., robustesse-ouverture) La pilule et l'aide d'installation sont SECONDAIRES : chacune son filet, leur
  // morceau raté ne remonte jamais au dernier filet (qui remplacerait l'app entière).
  { const decl = (nom) => (new RegExp('const ' + nom + ' = ([\\w]+)\\(').exec(main) || [])[1];
    const filet = (/class FiletSecondaire extends React\.Component[\s\S]*?\n}\n/.exec(main) || [''])[0];
    dit(decl('PiluleMiseAJour') === 'secondaireSur' && decl('AideInstallation') === 'secondaireSur', 'PiluleMiseAJour et AideInstallation passent par secondaireSur (leur filet à eux)', decl('PiluleMiseAJour') + ' / ' + decl('AideInstallation'));
    dit(/getDerivedStateFromError/.test(filet) && /render\(\) \{ return this\.state\.err \? null : this\.props\.children; \}/.test(filet), 'FiletSecondaire attrape l’erreur et ne rend RIEN (jamais « Mettre à jour VRM » plein écran)');
    const sec = (/function secondaireSur[\s\S]*?\n}\n/.exec(main) || [''])[0];
    dit(/<FiletSecondaire [^\n]*?\}><React\.Suspense fallback=\{null\}><M /.test(sec) && /raison: 'fond'/.test(sec), 'secondaireSur : filet AUTOUR du Suspense, nouvelle version relue au fond (jamais sous ses yeux)'); }
  dit(/estErreurMorceau\(this\.state\.err\)/.test(main) &&/estErreurMorceau\(this\.state\.err\)/.test(fs.readFileSync(path.join(R, 'src', 'composants', 'GardeEcran.jsx'), 'utf8')), 'le dernier filet et chaque garde-fou montrent « Mettre à jour VRM » pour un morceau');

  // 6. l'écran de démarrage
  const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8');
  // (20 nov., intégration 20nov) « VRM natif » (19 nov., docs/design/NATIF.md) : plus de dégradé ni de verre. L'écran
  // de démarrage, la barre d'état pendant le démarrage et le manifeste sont au FOND DE LA PAGE, `--n-fond` de
  // src/natif/jetons.css (clair, puis sombre), valeur pour valeur. Remplace la règle du 16 nov. (studio-verre.css).
  const jetons = fs.readFileSync(path.join(R, 'src', 'natif', 'jetons.css'), 'utf8');
  const nFond = [...jetons.matchAll(/--n-fond:\s*(#[0-9A-Fa-f]{6})\s*;/g)].map((m) => m[1].toUpperCase());
  const clairN = nFond[0] || '?', nuitN = nFond[1] || '?';
  const val = (nom) => ((new RegExp('--' + nom + ':([^;]+);').exec(html) || [])[1] || '').trim();
  // (29 déc., revue coque) La NUIT du démarrage = le noir de la page v4 (src/barreEtat.js FOND_V4, la page posée par l'app ensuite),
  // plus l'ardoise de `--n-fond` : la même valeur que la barre d'état du démarrage (contrôle suivant) et qu'audit-apparence.
  const fondV4 = /FOND_V4 = Object\.freeze\(\{([^}]*)\}/.exec(fs.readFileSync(path.join(R, 'src', 'barreEtat.js'), 'utf8')) || ['', ''];
  const v4 = (k) => ((new RegExp(k + ":\\s*'(#[0-9A-Fa-f]{6})'").exec(fondV4[1]) || [])[1] || '?').toUpperCase();
  dit(val('vrm-verre-fond') === 'none' && val('vrm-verre-fond-nuit') === 'none' && val('vrm-verre-uni').toUpperCase() === clairN && val('vrm-verre-uni-nuit').toUpperCase() === v4('ordiNuit'),
    'l\'écran de démarrage est au fond de la page (clair `--n-fond`, nuit le noir v4), sans dégradé', [val('vrm-verre-fond'), val('vrm-verre-uni'), val('vrm-verre-uni-nuit')].join(' / ') + ' ≠ none / ' + clairN + ' / ' + v4('ordiNuit'));
  dit(/html\[data-theme="dark"\] #vrm-demarrage\{background:var\(--vrm-verre-uni-nuit\)/.test(html), 'le fond sombre en sombre');
  dit(/#vrm-demarrage \.vrm-boot-rail>span\{[^}]*width:calc\(var\(--vrm-boot-p\) \* 100%\)/.test(html) && !/%<\/|\d+ ?%\s*<\/span/.test((/<div id="vrm-demarrage"[\s\S]*?\n<\/div>/.exec(html) || [''])[0]), 'la progression suit les jalons (--vrm-boot-p), aucun pourcentage écrit');
  dit(/animation:vrmBootLent \.4s ease 8s forwards/.test(html), 'la phrase « lente » et « Recharger » au-delà de 8 s');
  const boot = (/<div id="vrm-demarrage"[\s\S]*?\n<\/div>/.exec(html) || [''])[0];
  dit(!/<script(?![^>]*type="application\/ld\+json")[^>]*>[^<]+<\/script>/.test(html) && !/\son[a-z]+=/.test(boot), 'aucun script en ligne, aucun gestionnaire en ligne (CSP)');
  const theme = fs.readFileSync(path.join(R, 'public', 'demarrage-theme.js'), 'utf8');
  const clair = (/BOOT_CLAIR = '(#[0-9A-F]{6})'/.exec(theme) || [])[1], nuit = (/BOOT_NUIT = '(#[0-9A-F]{6})'/.exec(theme) || [])[1];
  // (29 déc., revue coque) À l'ordinateur, la barre d'état du démarrage = la page que l'app posera (src/barreEtat.js FOND_V4,
  // v4 depuis le 10 déc.) : plus l'ardoise de `--n-fond`, qui faisait changer la barre de teinte au montage.
  dit(clair === v4('ordiJour') && nuit === v4('ordiNuit') && /data-vrm-boot/.test(theme), 'la barre d\'état prend le fond de la page v4 (FOND_V4) pendant le démarrage', clair + ' / ' + nuit + ' ≠ ' + v4('ordiJour') + ' / ' + v4('ordiNuit'));
  // (25 nov., Julien : « mets en mode sombre ») l'apparence PAR DÉFAUT est le sombre : avant tout script, la balise
  // theme-color et la racine partent de la NUIT (le script de démarrage remet le clair pour qui l'a choisi).
  dit(new RegExp('<meta name="theme-color" content="' + nuit + '"').test(html) && /<html[^>]*\sdata-theme="dark"/.test(html), 'la balise theme-color d\'index.html part déjà du fond de nuit, et la racine est déjà sombre (avant tout script : défaut sombre)');
  const man = JSON.parse(fs.readFileSync(path.join(R, 'public', 'manifest.webmanifest'), 'utf8'));
  // (9 déc., v4 — Julien : « ouverture comme une vraie app ») l'app installée est celle du téléphone : son lancement est au
  // NOIR de la page v4 (`--n-v3-fond` de src/natif/v3.css), la même couleur que l'écran de démarrage au téléphone et que
  // la première image de l'app — rien de gris entre l'icône et le premier écran.
  const v3css = fs.readFileSync(path.join(R, 'src', 'natif', 'v3.css'), 'utf8');
  const fondsV4 = [...v3css.matchAll(/--n-v3-fond:\s*(#[0-9A-Fa-f]{6})\s*;/g)].map((m) => m[1].toUpperCase()); const nuitV4 = fondsV4[1] || '?', clairV4 = fondsV4[0] || '?';   // clair d'abord, puis sombre
  dit(String(man.background_color).toUpperCase() === nuitV4 && String(man.theme_color).toUpperCase() === nuitV4, 'manifeste : fond de lancement et couleur du thème = noir de la page v4 (`--n-v3-fond`, défaut sombre) : aucun éclair clair ni gris au lancement', man.background_color + ' / ' + man.theme_color + ' ≠ ' + nuitV4);
  // (29 déc., revue coque) « au téléphone » = MQ_TELEPHONE de src/coque.js, mot pour mot (plus le seuil 759 à part).
  const mqTel = (() => { const c = fs.readFileSync(path.join(R, 'src', 'coque.js'), 'utf8'); const au = ['(hover: none)', '(pointer: coarse)', '(pointer: none)']; const m = /MQ_TELEPHONE = \['([^']+)', '([^']+)',/.exec(c); return m ? [m[1], m[2], ...au.map((p) => `(max-width: 1023px) and (max-height: 599px) and ${p}`)].join(', ') : '?'; })();
  const echap = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  dit(new RegExp('@media ' + echap(mqTel) + ' \\{\\s*:root\\{--vrm-verre-uni:#F2F2F4;--vrm-verre-uni-nuit:#0B0B0D\\}').test(html) && !/max-width: 759px/.test(html) && nuitV4 === '#0B0B0D' && clairV4 === '#F2F2F4', 'au téléphone, l\'écran de démarrage est au noir v4 (clair : #F2F2F4)');
  // (11 déc., interface-oublies — reprise de #1864) le logo est le MOT VRM en vecteur, à l'encre du thème (plus une image inversée).
  dit(/<svg class="vrm-boot-logo[^"]*" viewBox="0 0 2072 509"/.test(html) && /#vrm-demarrage \.vrm-boot-logo\{[^}]*fill:currentColor;color:var\(--vrm-boot-encre\)/.test(html)
    && /html\[data-theme="dark"\]\{--vrm-boot-encre:#FFFFFF/.test(html) && /:root\{[^}]*--vrm-boot-encre:#0E0F12/.test(html), 'le logo du démarrage : le mot VRM blanc sur noir, noir en clair (vecteur à l’encre du thème)');

  console.log(ko ? `\n❌ audit-ouverture : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-ouverture : ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
