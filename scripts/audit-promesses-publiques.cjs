// AUDIT — LES PROMESSES DES PAGES PUBLIQUES, DE L'AIDE ET DES E-MAILS SONT CELLES DU CODE (1er janv. 2027).
// Chaque contrôle LIT la vraie valeur (plateformes ouvertes, prix, bornes de cadence, catégories de Paramètres, délai de
// suppression, langue, boutique) et la compare au texte que le visiteur lit. Aucun nombre recopié ici.
//   node scripts/audit-promesses-publiques.cjs            (vert)
//   node scripts/audit-promesses-publiques.cjs --prouve   (chaque mutation doit le faire rougir)
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const DEPOT = path.join(__dirname, '..');
const R = process.env.AUDIT_RACINE || DEPOT;
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const mod = (f) => import(pathToFileURL(path.join(R, f)).href);
let ok = 0, ko = 0;
const dit = (c, nom, detail = '') => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${nom}${c || !detail ? '' : '\n      ' + detail}`); };
const texteDe = (html) => html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]*>/g, '').replace(/&nbsp;|\u00a0|\u202f/g, ' ').replace(/&#39;|&rsquo;/g, '’').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];

const MUTATIONS = [
  ['eBay referme sans changer les pages', 'api/_lib/plateformes-ouvertes.js', "PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay'])", "PLATEFORMES_POUR_TOUS = Object.freeze(['vinted'])"],
  ['la page Confiance redit « eBay bientôt »', 'public/confiance.html', 'Leboncoin et Vestiaire Collective arrivent bientôt.', 'Leboncoin, eBay et Vestiaire Collective arrivent bientôt.'],
  ['l’e-mail de bienvenue promet Leboncoin et Vestiaire', 'api/_lib/mail-textes-cycle.js', 'eBay se relie depuis l’app, sans extension. Leboncoin et Vestiaire : bientôt.', 'Leboncoin, eBay et Vestiaire se branchent pareil.'],
  ['la cadence par défaut change dans l’extension', 'vinted-sync-extension/background.js', 'const ACTIONS_MAX_HEURE = 50', 'const ACTIONS_MAX_HEURE = 60'],
  ['Elite oublié sur la page allemande', 'public/de/vrm-ou-autre-outil.html', '24,99', '19,99'],
  ['le prix Elite change au serveur sans les pages', 'api/_lib/plan-offres.js', 'PRIX_ILLIMITE_CENTIMES = 2499', 'PRIX_ILLIMITE_CENTIMES = 2999'],
  ['un chemin de Paramètres périmé dans l’aide', 'public/aide/abonnement.html', 'Paramètres → Compte et abonnement → Abonnement', 'Paramètres → Mon abonnement'],
  ['un chemin de Paramètres périmé dans un e-mail', 'api/_lib/mail-textes-cycle.js', 'Paramètres → Compte et abonnement → Abonnement → Résilier', 'Paramètres → Abonnement → Résilier'],
  ['une catégorie de Paramètres renommée sans l’aide', 'src/i18n/langues/fr/parametresV4.js', '"v4.pm.cat.ventes": "Colis et bordereaux"', '"v4.pm.cat.ventes": "Envois"'],
  ['l’aide dit que l’ancienne annonce part d’abord', 'public/aide/republier.html', 'recréée en brouillon, l’ancienne est supprimée', 'l’ancienne est supprimée, puis recréée en brouillon'],
  ['« paire » revient dans l’aide', 'public/aide/bordereau.html', 'le bon article', 'la bonne paire'],
  ['le Gratuit promet les achats', 'public/aide/abonnement.html', 'chaque vente de moins de 30 jours', 'chaque vente de moins de 30 jours, chaque achat'],
  ['la carte repromet l’heure choisie', 'src/i18n/langues/fr/offresV3.js', 'Tu choisis les annonces, VRM fait le reste.', 'À l’heure que tu choisis.'],
  ['la langue rouverte sans llms.txt', 'src/i18n/index.js', 'CHOIX_LANGUE_OUVERT = false', 'CHOIX_LANGUE_OUVERT = true'],
  ['l’accueil retélécharge un zip nu', 'src/Accueil.jsx', ": '/aide/extension';", ": '/VRM-extension.zip';"],
  ['le délai de suppression change', 'api/_lib/suppression-differee.js', 'DELAI_GRACE_JOURS = 30', 'DELAI_GRACE_JOURS = 14'],
  ['l’aide redit « VRM n’achète jamais d’étiquette »', 'public/aide/bordereau.html', 'VRM n’achète une étiquette que si tu l’actives', 'VRM n’achète jamais une étiquette'],
  ['le créateur versé à partir de 100 €', 'api/_lib/affiliation-reglages.js', 'seuilVersementCentimes: 5000', 'seuilVersementCentimes: 10000'],
];

async function auditer() {
  const confiance = texteDe(lire('public/confiance.html'));
  const aide = {}; for (const f of fs.readdirSync(path.join(R, 'public/aide')).filter((x) => x.endsWith('.html'))) aide[f.replace('.html', '')] = texteDe(lire('public/aide/' + f));
  const mails = ['mail-textes-cycle.js', 'mail-textes.js', 'mail-textes-arrivee.js'].map((f) => lire('api/_lib/' + f).split('\n').filter((l) => !/^\s*\/\//.test(l)).join('\n'));
  const bg = lire('vinted-sync-extension/background.js');

  // A — les plateformes ouvertes
  const ouvertes = JSON.parse(((/PLATEFORMES_POUR_TOUS\s*=\s*(?:Object\.freeze\()?(\[[^\]]*\])/.exec(lire('api/_lib/plateformes-ouvertes.js')) || [])[1] || '[]').replace(/'/g, '"'));
  const NOM = { vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
  const fermees = Object.keys(NOM).filter((p) => !ouvertes.includes(p));
  dit(ouvertes.length > 0 && fermees.length > 0, 'A0 les plateformes ouvertes sont lues dans le code', ouvertes.join());
  const bientot = (/([^.:]*?) arrivent? bientôt/.exec(confiance) || [])[1] || '';
  dit(fermees.every((p) => bientot.includes(NOM[p])) && ouvertes.every((p) => !bientot.includes(NOM[p])), 'A1 confiance : « arrivent bientôt » nomme exactement les sites fermés', `« ${bientot.trim()} » / fermés : ${fermees}`);
  for (const l of LANGUES) {
    const n1 = [...mails[0].matchAll(/"n1\.p2":\s*"([^"]*)"/g)].map((m) => m[1])[LANGUES.indexOf(l)] || '';
    const phrases = n1.split(/(?<=\.)\s+/); const soon = phrases.filter((x) => /bientôt|soon|pronto|presto|bald/.test(x)).join(' ');
    dit(!!n1 && fermees.every((p) => soon.includes(NOM[p])) && ouvertes.every((p) => !soon.includes(NOM[p])), `A2 e-mail « Connectez votre première plateforme » (${l}) : les sites fermés sont dits « bientôt », eux seuls`, n1);
  }
  for (const s of ['premiers-pas', 'bordereau']) dit(fermees.every((p) => !aide[s].includes(NOM[p]) || new RegExp(`${NOM[p]}[^.]*bientôt|bientôt[^.]*${NOM[p]}`).test(aide[s])), `A3 aide/${s} : un site fermé y est dit « bientôt »`);

  // B — la cadence
  const nb = (re) => { const m = re.exec(bg); return m ? Number(m[1]) : NaN; };
  const heure = nb(/const ACTIONS_MAX_HEURE\s*=\s*(\d+)/);
  dit(new RegExp(`${heure} actions par heure et par compte, par défaut`).test(confiance), 'B1 confiance : la cadence par défaut est celle de l’extension, dite « par défaut »', String(heure));
  dit(new RegExp(`${heure}[^.]*par défaut`).test(aide.extension) && new RegExp(`${heure} par défaut`).test(aide.republier), 'B2 aide/extension et aide/republier : la même, « par défaut »');
  const phrases = [confiance, ...Object.values(aide)].join(' ').match(/[^.]*\d+ (?:actions|gestes)[^.]*au plus[^.]*\./g) || [];
  dit(!phrases.length, 'B3 nulle part « au plus » pour une limite que le vendeur règle', phrases[0]);

  // C — les prix, dans les 5 langues
  const P = await mod('api/_lib/plan-offres.js');
  const attendus = [P.PRIX_EXTENSION_CENTIMES, P.PRIX_PRO_CENTIMES, P.PRIX_ILLIMITE_CENTIMES].map((c) => (c / 100).toFixed(2).replace('.', ','));
  for (const l of LANGUES) { const t = texteDe(lire(`public/${l === 'fr' ? '' : l + '/'}vrm-ou-autre-outil.html`)); dit(attendus.every((p) => t.includes(p) || t.includes(p.replace(',', '.'))), `C1 vrm-ou-autre-outil (${l}) : les trois prix du serveur`, attendus.join()); }

  // D — les chemins de Paramètres
  const o = await mod('src/i18n/langues/fr/parametresV4.js'); const T = o.default || Object.values(o).find((x) => x && typeof x === 'object');
  const { ORDRE_V4 } = await mod('src/parametres/categoriesV4.js');
  const lancement = fs.readdirSync(path.join(R, 'src/i18n/langues/fr')).map((f) => lire('src/i18n/langues/fr/' + f)).join('\n');
  const nomCat = (c) => T[`v4.pm.cat.${c}`] || (new RegExp(`"v4\\.pm\\.cat\\.${c}":\\s*"([^"]+)"`).exec(lancement) || [])[1];
  const cats = ['compte', ...ORDRE_V4].map(nomCat);
  dit(cats.length > 8 && cats.every(Boolean), 'D0 les catégories sont lues dans le code', JSON.stringify(cats));
  const chemins = (t) => [...t.matchAll(/(?:Paramètres|Réglages) → ([^→<».,;:()"]+)/g)].map((m) => [m[0], m[1].trim()]);
  const fautes = [];
  for (const [ou, t] of [['confiance', confiance], ...Object.entries(aide).map(([k, v]) => ['aide/' + k, v]), ...mails.map((m, i) => ['e-mails ' + i, m])]) {
    for (const [tout, x] of chemins(t)) {
      // « Réglages → Extensions / Règles / ton nom » : les réglages de l'iPhone, d'Orion ou d'iCloud, pas ceux de VRM.
      if (tout.startsWith('Réglages') && /^(Extensions|Règles|ton nom|Apps|Safari|Orion|Notifications → VRM)/.test(x)) continue;
      if (tout.startsWith('Réglages') || !cats.some((c) => x === c || x.startsWith(c + ' '))) fautes.push(`${ou} : « ${tout.slice(0, 70)} »`);
    }
  }
  dit(!fautes.length, 'D1 chaque chemin « Paramètres → X » mène à une catégorie qui existe', fautes.slice(0, 6).join(' | '));
  dit(cats.every((c) => aide.parametres.includes(c)), 'D2 aide/parametres nomme toutes les catégories', cats.filter((c) => !aide.parametres.includes(c)).join());

  // E — la republication, le Gratuit, les étiquettes, les mots
  const rep = aide.republier; const iB = rep.indexOf('en brouillon'), iS = rep.indexOf('l’ancienne est supprimée');
  dit(iB > 0 && iS > iB, 'E1 aide/republier : le brouillon AVANT la suppression');
  dit(/ECRITURES_REPUB/.test(bg) && !/remplit (par défaut )?le formulaire/.test(confiance + rep), 'E2 la republication n’est plus dite « par le formulaire »');
  const paires = Object.entries(aide).filter(([, t]) => /\bpaires?\b/i.test(t)).map(([k]) => k);
  dit(!paires.length, 'E3 aucun « paire » dans l’aide', paires.join());
  const grat = (aide.abonnement.match(/[^.]*Gratuit[^.]*(?:en clair)[^.]*\./g) || []).join(' ');
  dit(!!grat && !/achats?\b/.test(grat), 'E4 aide/abonnement : le Gratuit ne promet pas les achats (le serveur ne les garde pas)', grat.slice(0, 300));
  dit(!/\bjamais[^.]*étiquette/.test(aide.bordereau + aide.ebay) && /n’achète une étiquette que si tu l’actives/.test(aide.bordereau) && /x\.actif === true/.test(lire('api/_lib/ebay-etiquette-achat.js')), 'E5 étiquettes eBay : « seulement si tu l’actives », éteint dans le code');
  const v3 = LANGUES.map((l) => [l, (/"o3\.gain\.repub\.s":\s*"([^"]*)"/.exec(lire(`src/i18n/langues/${l}/offresV3.js`)) || [])[1] || '']);
  dit(v3.every(([, t]) => t && !/heure|time|hora|\bora\b|ora che|Uhr|Zeit/i.test(t)), 'E6 la carte ne promet pas l’heure de republication (refusée au Gratuit par le serveur)', JSON.stringify(v3));

  // F — la langue, la boutique, la suppression, les créateurs
  const langueOuverte = /CHOIX_LANGUE_OUVERT\s*=\s*true/.test(lire('src/i18n/index.js'));
  const llms = lire('public/llms.txt');
  dit(langueOuverte !== /langue de l’app : français\./.test(llms), 'F1 llms.txt dit la langue de l’app telle qu’elle s’ouvre');
  const acc = lire('src/Accueil.jsx'), boutique = /EXTENSION_STORE_URL\s*=\s*'https/.test(lire('src/extensionLien.js'));
  dit(/EXTENSION_SUR_LE_STORE \? lienAjouterExtension\(\) : '\/aide\/extension'/.test(acc) && LANGUES.every((l) => /"accueil\.comment\.ext\.guide":/.test(lire(`src/i18n/langues/${l}-accueil.js`))), 'F2 accueil : sans boutique, le bouton mène à /aide/extension et le texte dit le guide (5 langues)');
  const ext = lire('public/aide/extension.html');
  dit(boutique || (/VRM-extension\.zip/.test(ext) && /<ol\b/.test(ext)), 'F3 sans boutique, /aide/extension porte les pas à suivre et le téléchargement');
  const jours = Number((/DELAI_GRACE_JOURS\s*=\s*(\d+)/.exec(lire('api/_lib/suppression-differee.js')) || [])[1]);
  dit([confiance, aide['compte-vinted'] + aide['questions-frequentes'] + Object.values(aide).join(' ')].every((t) => new RegExp(`${jours} jours pour (?:annuler|changer d’avis)`).test(t)) && !/effacé tout de suite/.test(confiance + Object.values(aide).join(' ')), 'F4 suppression du compte : le délai du code, partout le même', String(jours));
  const { REGLAGES_AFFILIATION: A } = await mod('api/_lib/affiliation-reglages.js'); const cr = texteDe(lire('public/createurs.html'));
  dit(cr.includes(`${A.pourcentCreateurDefaut} %`) && cr.includes(`${A.seuilVersementCentimes / 100} €`) && A.dureeMois === null, 'F5 /createurs : taux, seuil de virement et durée de la règle');
}

(async () => {
  if (process.argv.includes('--prouve')) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'promesses-'));
    for (const d of ['api', 'src', 'public/aide', 'public/en', 'public/es', 'public/it', 'public/de']) fs.cpSync(path.join(DEPOT, d), path.join(t, d), { recursive: true });
    for (const f of ['package.json', 'vinted-sync-extension/background.js', ...fs.readdirSync(path.join(DEPOT, 'public')).filter((x) => /\.(html|txt|js)$/.test(x)).map((x) => 'public/' + x)]) { fs.mkdirSync(path.dirname(path.join(t, f)), { recursive: true }); fs.copyFileSync(path.join(DEPOT, f), path.join(t, f)); }
    fs.symlinkSync(path.join(DEPOT, 'node_modules'), path.join(t, 'node_modules'));
    const rouge = () => { try { execFileSync(process.execPath, [__filename], { env: { ...process.env, AUDIT_RACINE: t }, stdio: 'pipe' }); return false; } catch (e) { return ((String(e.stdout).match(/❌ (\S+)/) || [])[1]) || 'erreur'; } };
    const temoin = rouge(); dit(!temoin, 'TÉMOIN : la copie sans mutation est verte', String(temoin));
    for (const [nom, f, avant, apres] of MUTATIONS) {
      const p = path.join(t, f), src = fs.readFileSync(p, 'utf8');
      if (!src.includes(avant)) { dit(false, `mutation « ${nom} » : texte visé absent de ${f}`); continue; }
      fs.writeFileSync(p, src.split(avant).join(apres)); const r = rouge(); fs.writeFileSync(p, src);
      dit(!!r && r !== 'erreur', `mutation « ${nom} » ⇒ rouge (${r})`);
    }
    fs.rmSync(t, { recursive: true, force: true });
  } else await auditer();
  console.log(`${ko ? '❌' : '✅'} audit-promesses-publiques : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
