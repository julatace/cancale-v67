#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT v18 « FINITIONS » (28 déc.) — les huit petits défauts vus le 28 déc., chacun jugé sur sa RÈGLE (exécutée quand on peut).
//   F1 « Bien démarrer » : le sommaire numérote À LA SUITE (1, 2, 3), jamais 1, 3, 4 quand une étape faite est rangée au-dessus.
//   F2 « Choisis ton univers » : « Passer » passe par tr(), dans les 5 langues.
//   F3 Studio vide : « Prendre les photos » est un VRAI bouton (le viseur, sinon l'appareil), et une seule entrée vers l'appareil.
//   F4 Panneau : « Ce mois dans VRM », l'argent, « au moins », « : » et « % » dans la langue du panneau (exécuté en anglais ET en
//      français : le français reste au caractère près).
//   F5 L'IA : « L'IA » et « Abonnement » disent la MÊME chose, de la même lecture : « 22 sur 25 restantes », réponses ET annonces.
//   F6 « Langue » : plus de lien vers des Paramètres où la langue est cachée (Mon compte, Paramètres du panneau).
//   F7 Aide : le titre n'est pas dit deux fois ; « Mis à jour il y a 11 min » sur une ligne ; « Vendu ailleurs » jamais « — » sur Vinted.
//   F8 Aucun nom d'outil (Kops, V-Tools, Souk) sur la tuile d'Accueil ni sur les cartes d'Achats : « un autre outil ».
//  `RACINE=<arbre>` : juge un autre arbre (le code d'avant ⇒ rouge). `--mutation` : chaque règle réaffaiblie ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const RACINE = process.env.RACINE ? path.resolve(process.env.RACINE) : path.join(__dirname, '..');
const MUTATION = process.argv.includes('--mutation');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
let ok = 0, ko = 0, muet = false;
const dit = (b, q, d) => { if (b) ok++; else ko++; if (!muet) console.log(`${b ? '✅' : '❌'} ${q}${!b && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 400) : ''}`); };
const lire0 = (p) => { try { return fs.readFileSync(path.join(RACINE, p), 'utf8'); } catch (_) { return ''; } };
let SURCHARGE = {};
const lire = (p) => (p in SURCHARGE ? SURCHARGE[p] : lire0(p));
const cle = (src, k) => { const m = new RegExp(`"${k.replace(/\./g, '\\.')}"\\s*:\\s*"([^"]*)"`).exec(src); return m ? m[1] : null; };
// Le bloc `const nom = …;` (ou `function nom(…) {…}`) tel qu'écrit : trouvé par l'analyseur (jamais par un comptage d'accolades).
const { parse } = require(require.resolve('@babel/parser', { paths: [RACINE, path.join(__dirname, '..')] }));
const ASTS = new Map();
function bloc(src, debut) {
  const m = /^(?:const|let|function)\s+([\w$]+)/.exec(debut); if (!m || !src) return ''; const nom = m[1];
  let ast = ASTS.get(src); if (!ast) { try { ast = parse(src, { sourceType: 'unambiguous', plugins: ['jsx'], errorRecovery: true, allowReturnOutsideFunction: true }); } catch (_) { return ''; } ASTS.set(src, ast); }
  let trouve = '';
  const voir = (n, parent) => {
    if (trouve || !n || typeof n.type !== 'string') return;
    if (n.type === 'FunctionDeclaration' && n.id && n.id.name === nom) { trouve = src.slice(n.start, n.end); return; }
    if (n.type === 'VariableDeclarator' && n.id && n.id.name === nom && parent && parent.type === 'VariableDeclaration') { trouve = parent.kind + ' ' + src.slice(n.start, n.end) + ';'; return; }
    for (const k of Object.keys(n)) { if (k === 'loc' || /Comments$/.test(k)) continue; const v = n[k]; if (Array.isArray(v)) v.forEach((x) => voir(x, n)); else if (v && typeof v === 'object' && typeof v.type === 'string') voir(v, n); }
  };
  voir(ast.program, null);
  return trouve;
}
// vrm-ui.js chargé dans un vm, dans la langue voulue : SES mots (T) et SA langue.
function ui(langue) {
  const ctx = { console, navigator: { language: langue }, chrome: { i18n: { getUILanguage: () => langue } } }; ctx.globalThis = ctx; ctx.window = ctx;
  try { vm.runInNewContext(lire('vinted-sync-extension/vrm-ui.js'), ctx, { timeout: 5000 }); } catch (e) { return null; }
  return ctx.VRM_UI || null;
}

function juger() {
  // ── F1 ──
  const dem = lire('src/parcoursNouveau/Demarrage.jsx'), som = bloc(dem, 'function Sommaire(');
  const numSom = (/className="dm-num"[^>]*>\{([^}]*)\}/.exec(som) || [])[1] || '';
  dit(!!som && /vis\.montrees\.map\(\(e,\s*i\)\s*=>/.test(som) && !/aFaire\.indexOf\(e\)/.test(som) && numSom.trim() === 'i + 1',
    'F1 le sommaire numérote à la suite : le rang est celui de l’étape MONTRÉE (1, 2, 3), jamais son rang dans toutes les étapes', numSom || som.slice(0, 200));

  // ── F2 ──
  const bv = lire('src/Bienvenue.jsx'), passer = (/data-bienvenue-passer[^>]*>([^<]*)</.exec(bv) || [])[1] || '';
  const tP = LANGUES.map((l) => cle(lire(`src/i18n/langues/${l}/finitions28.js`), 'bienvenue.passer'));
  dit(passer.trim() === "{tr('bienvenue.passer')}" && tP.every(Boolean) && tP[0] === 'Passer' && new Set(tP).size === 5,
    'F2 « Passer » de la bienvenue passe par tr(), dans les 5 langues', { passer, tP });

  // ── F3 ──
  const at = lire('src/atelier/Atelier.jsx');
  const vide = [...at.matchAll(/<(\w+)\s+([^>]*data-atv-vide=""[^>]*)>/g)].map((m) => ({ balise: m[1], attrs: m[2] }));
  const bouton = vide.find((v) => v.balise === 'button'), label = vide.find((v) => v.balise === 'label');
  const iLabel = label ? at.indexOf(label.attrs) : -1, finLabel = iLabel >= 0 ? at.indexOf('</label>', iLabel) : -1, dansLabel = iLabel >= 0 ? at.slice(iLabel, finLabel) : '';
  dit(!!bouton && /onClick=\{ouvrirViseur\}/.test(bouton.attrs) && !!label && /<input type="file"[^>]*capture="environment"/.test(dansLabel) && vide.every((v) => /data-stu-geste="prendre"/.test(v.attrs)),
    'F3 la grande case « Prendre les photos » est un vrai bouton : le viseur, sinon l’appareil photo (le même geste « prendre »)', vide);
  const gestes = (/<div className="stu-gestes"[^>]*>([\s\S]*?)<BoutonFichier onFichiers=\{ajouter\}/.exec(at) || [])[1] || '';
  dit(/\{!n && !ordinateur \? null :/.test(gestes), 'F3 studio vide au téléphone : la pilule du haut n’est pas répétée (UNE entrée vers l’appareil)', gestes.slice(0, 200));

  // ── F4 ── (exécuté : les VRAIS blocs du panneau, les VRAIS mots, en anglais puis en français)
  const badge = lire('vinted-sync-extension/vrm-badge.js');
  const noms = ['const LANGUE_P = ', 'const LOC_P = ', 'const eurLangue = ', 'const eurCentimes = ', 'const depuis = ', 'const euros = ', 'function ligneMois(', 'const eurosL = ', 'const euroTxt = ', 'const eurosFav = '];
  const code = noms.map((n) => bloc(badge, n)).join('\n');
  const essai = (langue) => {
    const U = ui(langue); if (!U) return null;
    try {
      return new Function('U', 'esc', 'offreBasse6', 'moisOuvert', `const TU = (k, v) => U.T(k, v);\n${code}\nreturn { m: ligneMois({ ca: 1340, caAuMoins: true, ventes: 42, aExpedier: 3, maj: Date.now() - 3 * 3600e3 }), m2: ligneMois({ ca: 1340, ventes: 42, aExpedier: 3, raison: 'jamais' }), l: eurosL(48), l2: eurosL(26.6), t: euroTxt(48), f: eurosFav(26.6) };`)(U, U.esc, () => false, false);
    } catch (e) { return { erreur: String(e.message) }; }
  };
  const texte = (h) => String(h || '').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/ ([·,.])/g, (m, c) => (c === '·' ? m : c)).trim();
  const en = essai('en'), fr = essai('fr');
  dit(!!en && !en.erreur && /This month: at least €1,340 sold · 42 sales · 3 to ship/.test(texte(en.m)) && /This month in VRM/.test(en.m) && /Hide this summary/.test(en.m) && /No figures published yet/.test(en.m2)
    && !/au moins|Ce mois|vendus|à expédier|Masquer| :/.test(texte(en.m) + texte(en.m2)),
    'F4 « Ce mois dans VRM » en anglais : « at least », « €1,340 », « : » sans espace — aucun mot français', en && (en.erreur || texte(en.m)));
  dit(!!en && en.l === '€48' && en.l2 === '€26.60' && en.t === '€48.00' && en.f === '€26.60', 'F4 l’argent du panneau en anglais : « €48.00 », jamais « 48,00 € »', en && { l: en.l, l2: en.l2, t: en.t, f: en.f });
  dit(!!fr && !fr.erreur && texte(fr.m).replace(/[\u202f\u00a0]/g, ' ').includes('Ce mois : au moins 1 340 € vendus · 42 ventes · 3 à expédier') && fr.l === '48\u00a0€' && fr.l2 === '26,60\u00a0€' && fr.t === '48,00 €' && fr.f === '26,60 €',
    'F4 en français, rien ne change (« Ce mois : au moins 1 340 € vendus », « 26,60 € »)', fr && (fr.erreur || { m: texte(fr.m), l: fr.l, t: fr.t }));
  const ge = lire('vinted-sync-extension/vrm-gestion.js').replace(/^\s*\/\/.*$/gm, '');
  dit(!!ge && !/\+ ' : ' \+/.test(ge) && !/\+ ' %'/.test(ge) && !/\$\{x\.pct\} %/.test(ge) && /const DP = \(\) => \(U\.langue\(\) === 'fr' \? ' : ' : ': '\)/.test(ge),
    'F4 Statistiques : « : » et « % » selon la langue (DP, PS), plus aucun « ' + ' : ' + ' » ni « ' + ' %' + ' » collé à la française', (ge.match(/.{30}(\+ ' : ' \+|\+ ' %').{10}/g) || []).slice(0, 4));

  // ── F5 ── (exécuté : la page Abonnement du panneau, la même règle `IC.reste` que la page « L'IA »)
  const U = ui('fr'), UE = ui('en'); const etat = { reponses: { utilise: 3, total: 25 }, annonces: { utilise: 4, total: 25 } };
  let ab = '', abE = '';
  try {
    const pages = (Uu) => { const c = { console, globalThis: null }; c.globalThis = c; c.VRM_UI = Uu; vm.runInNewContext(lire('vinted-sync-extension/vrm-pages.js'), c, { timeout: 5000 }); return c.VRM_PAGES; };
    const P = pages(U), PE = pages(UE), r = U.iaClair.reste(etat);
    ab = P.abonnement({ nom: 'Pro', prix: '', ia: r, comptes: { utilises: 3, plafond: 10 }, gestion: null, passu: false, proprio: false });
    abE = PE.abonnement({ nom: 'Pro', prix: '', ia: UE.iaClair.reste(etat), comptes: null, gestion: null, passu: false, proprio: false });
  } catch (e) { ab = 'ERREUR ' + e.message; }
  const tAb = texte(ab);
  dit(/Réponses IA 22 sur 25 restantes/.test(tAb) && /Annonces IA 21 sur 25 restantes/.test(tAb) && /22 of 25 left/.test(texte(abE)) && !/utilis/i.test(tAb),
    'F5 Abonnement : réponses ET annonces, « 22 sur 25 restantes » (ce qui reste, comme « L’IA »)', tAb.slice(0, 300));
  const appel = (/return P\.abonnement\(\{[\s\S]*?ia:([^\n]*)/.exec(badge) || [])[1] || '';
  dit(/IC\.reste\(iaV18\.etat\)/.test(appel) && !/chiffres9/.test(appel), 'F5 Abonnement lit l’IA comme « L’IA » (`iaVue`, `IC.reste`) — plus la lecture à part de l’accueil', appel.slice(0, 200));
  const tuile = (/const reste = gratuit \?[^\n]*/.exec(badge) || [''])[0], jIa = lire('src/ia/JournalIA.jsx');
  dit(/v\.q\.resteSur/.test(tuile) && /iaC\.v\.q\.resteSur/.test(jIa) && LANGUES.every((l) => cle(lire(`src/i18n/langues/${l}/iaClair.js`), 'iaC.v.q.resteSur')) && cle(lire('src/i18n/langues/fr/iaClair.js'), 'iaC.v.q.resteSur') === '{n} sur {t} restantes'
    && U.T('iac_v_q_resteSur', { n: 22, t: 25 }) === '22 sur 25 restantes',
    'F5 « L’IA » (panneau et app) dit la même phrase : « 22 sur 25 restantes », mots recopiés de l’app', tuile.slice(0, 200));

  // ── F6 ──
  const pg = lire('vinted-sync-extension/vrm-pages.js');
  dit(!!pg && !/pg9_langue/.test(pg) && !/'r_langue'/.test(badge) && !!U && !/Langue/.test(U.T('pg9_infos')), 'F6 « Langue » : aucun lien vers des Paramètres où la langue est cachée (Mon compte, Paramètres du panneau), ni dans un titre');

  // ── F7 ──
  const par = bloc(badge, 'function parametresHtml6(');
  dit(/data-par-titre-double/.test(par) && /<h3\$\{a\} hidden data-par-titre-double>/.test(par), 'F7 une page de réglage ne répète pas son titre (« Aide de l’extension » une fois)');
  dit(/\.maj6 span \{ white-space: nowrap; \}/.test(badge), 'F7 « Mis à jour il y a 11 min » ne se coupe pas en deux lignes');
  const ret = (/\{ id: 'retirer',[^\n]*/.exec(badge) || [''])[0];
  dit(/: true \},$/.test(ret.trim()) && /au\.site === 'leboncoin' \|\| au\.site === 'vestiaire' \?/.test(ret), 'F7 « Vendu ailleurs » sur Vinted : toujours allumé, jamais « — »', ret);

  // ── F8 ──
  const NOM = /kops|v-?tools|souk/i;
  const uiK = ['mz_achats_sous', 'ac9_via_kops', 'ac9_kops_seuls'].flatMap((k) => LANGUES.map((l) => { const Ul = ui(l); return Ul ? Ul.T(k, { k: 2 }) : 'ui?'; }));
  dit(uiK.length === 15 && uiK.every((t) => t && !NOM.test(t) && !/^(mz|ac9)_/.test(t)), 'F8 panneau : tuile d’Accueil et cartes d’Achats sans nom d’outil (« un autre outil »), 5 langues', uiK.filter((t) => NOM.test(t)));
  const appK = LANGUES.flatMap((l) => [cle(lire(`src/i18n/langues/${l}/kops.js`), 'kops.pastille'), cle(lire(`src/i18n/langues/${l}/ongletsV3.js`), 'av3.viaVtools'), cle(lire(`src/i18n/langues/${l}/outils.js`), 'souk.pastille')]);
  dit(appK.every((t) => t && !NOM.test(t)), 'F8 app : la pastille d’un achat dit « via un autre outil », 5 langues', appK);
}

if (!MUTATION) { juger(); }
else {
  // Chaque règle réaffaiblie dans une COPIE en mémoire ⇒ au moins un rouge.
  const M = [
    ['F1', 'src/parcoursNouveau/Demarrage.jsx', 'vis.montrees.map((e, i) => (', 'vis.montrees.map((e) => ({ e, i: aFaire.indexOf(e) })).map(({ e, i }) => ('],
    ['F2', 'src/Bienvenue.jsx', "{tr('bienvenue.passer')}", 'Passer'],
    ['F3', 'src/atelier/Atelier.jsx', '{!n && !ordinateur ? null : cameraPossible()', '{cameraPossible()'],
    ['F4', 'vinted-sync-extension/vrm-badge.js', "${esc(TU('mo_masquer'))}", 'Masquer ce résumé'],
    ['F4b', 'vinted-sync-extension/vrm-gestion.js', "bulle = [mois(m.ym) + DP() +", "bulle = [mois(m.ym) + ' : ' +"],
    ['F5', 'vinted-sync-extension/vrm-pages.js', "T(x.reste <= 1 ? 'iac_v_q_resteSur1' : 'iac_v_q_resteSur', { n: nb(x.reste), t: nb(x.t) })", "T('pg9_n_sur', { n: nb(x.u), m: nb(x.t) })"],
    ['F6', 'vinted-sync-extension/vrm-pages.js', "${lien('legal/cgv.html', 'pg9_cgv')}", "${lien('?tab=settings', 'pg9_langue')}${lien('legal/cgv.html', 'pg9_cgv')}"],
    ['F7', 'vinted-sync-extension/vrm-badge.js', "  .maj6 span { white-space: nowrap; }", ''],
    ['F8', 'src/i18n/langues/en/kops.js', '"kops.pastille": "via another tool"', '"kops.pastille": "via Kops"'],
  ];
  let tous = true;
  for (const [n, f, a, b] of M) {
    const s = lire0(f); if (!s.includes(a)) { console.log(`❌ mutation ${n} : motif introuvable dans ${f}`); tous = false; continue; }
    SURCHARGE = { [f]: s.replace(a, b) }; ok = 0; ko = 0; muet = true; juger(); muet = false;
    console.log(`${ko > 0 ? '✅' : '❌'} mutation ${n} ⇒ ${ko} rouge(s)`); if (!ko) tous = false;
  }
  SURCHARGE = {}; process.exit(tous ? 0 : 1);
}
console.log(`\naudit-v18-finitions : ${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
