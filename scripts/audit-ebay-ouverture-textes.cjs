// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT : « eBay BIENTÔT » SUIT LA LISTE OUVERTE, ET ELLE SEULE (24 déc. 2026, lot ebay-lancement)
//  node scripts/audit-ebay-ouverture-textes.cjs [--mutations]
//  La source : PLATEFORMES_POUR_TOUS (api/_lib/plateformes-ouvertes.js). Aucune 2e constante.
//  L'audit juge l'arbre TEL QU'IL EST, puis une COPIE où eBay est basculé (fermé ⇔ ouvert) :
//    eBay ouvert  ⇒ aucune phrase, dans les 5 langues (app, /tarifs, pages publiques), ne dit eBay « bientôt » ;
//                   Leboncoin et Vestiaire gardent le leur ; l'offre à 24,99 € est souscriptible (porte serveur) ;
//    eBay fermé   ⇒ chaque phrase qui parle d'eBay le dit « bientôt » ; 24,99 € reste fermée ;
//    couverture   ⇒ toute phrase « eBay … bientôt » d'un dictionnaire a sa forme `@ebayOuvert` dans les 5 langues.
//  `--mutations` : la règle réaffaiblie dans une copie ⇒ ROUGE.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const BIENTOT = { fr: /bient[oô]t/i, en: /(?<!as )\bsoon\b(?! as)/i, es: /\bpronto\b|pr[oó]ximamente/i, it: /in arrivo|\bpresto\b|a breve/i, de: /\bbald\b/i };
// « in arrivo » dit aussi de l'ARGENT en route (pas une plateforme à venir) : ces clés-là ne parlent pas d'ouverture.
const HORS_SUJET = new Set(['ebt.journee.enRoute', 'ebe.g.u.avenir', 'ebm.annul.vendueBientot']);   // (24 déc.) « eBay doit la mettre en ligne bientôt » : un délai, pas une ouverture
const SUF = '@ebayOuvert';
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 500) : '')); } return !!c; };

// Une proposition (entre ; . ( ) ·) qui nomme eBay ET dit « bientôt » dans cette langue.
// Dans une proposition, une parenthèse « (Leboncoin et Vestiaire : bientôt) » parle d'EUX : elle est mise à part ; une
// parenthèse « (bientôt) » sans autre plateforme s'applique à ce qui la précède (« Vinted et eBay (bientôt) »).
const AUTRES = /leboncoin|vestiaire/i;
const ebayBientot = (texte, l) => String(texte || '').split(/[;.·]/).some((prop) => {
  const parens = prop.match(/\([^)]*\)/g) || [];
  if (parens.some((x) => /ebay/i.test(x) && BIENTOT[l].test(x))) return true;
  const reste = prop.replace(/\([^)]*\)/g, (x) => (AUTRES.test(x) ? ' ' : x));
  return /ebay/i.test(reste) && BIENTOT[l].test(reste);
});
// Leboncoin / Vestiaire « bientôt » dans une proposition qui ne nomme PAS eBay (sinon c'est la phrase d'eBay).
const PUIS = { fr: /\bpuis\b/i, en: /\bthen\b/i, es: /\bluego\b/i, it: /\bpoi\b/i, de: /\bdann\b/i };   // « puis Leboncoin et Vestiaire » = à venir
const aVenir = (x, l) => BIENTOT[l].test(x) || PUIS[l].test(x);
const autresBientotSeul = (texte, l) => String(texte || '').split(/[;.·]/).some((prop) => {
  const parens = prop.match(/\([^)]*\)/g) || [];
  if (parens.some((x) => AUTRES.test(x) && aVenir(x, l) && !/ebay/i.test(x))) return true;
  const reste = prop.replace(/\([^)]*\)/g, ' ');
  if (AUTRES.test(reste) && aVenir(reste, l) && !/ebay/i.test(reste)) return true;
  // « Vinted et eBay ensemble, puis Leboncoin et Vestiaire » : ce qui suit « puis » ne nomme pas eBay.
  const m = PUIS[l].exec(reste); return !!(m && AUTRES.test(reste.slice(m.index)) && !/ebay/i.test(reste.slice(m.index)));
});
const texteDe = (v) => (v && typeof v === 'object' ? Object.values(v).join(' | ') : String(v == null ? '' : v));

const MUTATIONS = {
  'sans-forme-app': ['src/i18n/index.js', "  let e = formeEbayOuvert(cle);\n  if (e == null) e = variante(cle);", "  let e = variante(cle);"],
  'sans-forme-pages': ['src/seo/pagesPubliques.js', "ebayOuvertATous() && DICO[cle + VARIANTE_EBAY_OUVERT] != null ? DICO[cle + VARIANTE_EBAY_OUVERT] : DICO[cle]", "DICO[cle]"],
  'deuxieme-constante': ['api/_lib/plateformes-ouvertes.js', "export const ebayOuvertATous = () => PLATEFORMES_POUR_TOUS.includes('ebay');", "export const ebayOuvertATous = () => true;"],
  'forme-oubliee-en': ['src/i18n/langues/en-accueil.js', '"offres.nom.illimite@ebayOuvert"', '"offres.nom.illimite@ebayOublie"'],
  'forme-dit-bientot': ['src/i18n/langues/fr/offresDetail.js', '"od.v.pf.une@ebayOuvert": "Vinted ou eBay, au choix"', '"od.v.pf.une@ebayOuvert": "Vinted ou eBay (bientôt), au choix"'],
  'lbc-perd-bientot': ['src/i18n/langues/de-accueil.js', '"accueil.faq.ebay.r2@ebayOuvert": "VRM arbeitet mit Vinted und eBay."', '"accueil.faq.ebay.r2@ebayOuvert": "VRM arbeitet mit Vinted, eBay, Leboncoin und Vestiaire."'],
  'llms-oublie-lbc': ['public/llms.txt', 'Leboncoin et Vestiaire Collective arrivent bientôt.', 'Leboncoin et Vestiaire Collective aussi.'],
};

function copie(racine, ouvrirEbay) {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebo-'));
  fs.cpSync(path.join(racine, 'api'), path.join(d, 'api'), { recursive: true });
  fs.cpSync(path.join(racine, 'src'), path.join(d, 'src'), { recursive: true, filter: (s) => !/\.(png|jpe?g|webp|svg|woff2?)$/i.test(s) });
  for (const f of ['package.json', 'index.html']) fs.copyFileSync(path.join(racine, f), path.join(d, f));
  fs.mkdirSync(path.join(d, 'public'), { recursive: true }); fs.copyFileSync(path.join(racine, 'public', 'llms.txt'), path.join(d, 'public', 'llms.txt'));
  fs.mkdirSync(path.join(d, 'scripts'), { recursive: true });
  fs.copyFileSync(__filename, path.join(d, 'scripts', path.basename(__filename)));
  fs.symlinkSync(path.join(racine, 'node_modules'), path.join(d, 'node_modules'));
  if (ouvrirEbay === null) return d;   // la copie garde l'état ; l'audit lancé dedans bascule lui-même
  const p = path.join(d, 'api/_lib/plateformes-ouvertes.js');
  let t = fs.readFileSync(p, 'utf8');
  t = t.replace(/const PLATEFORMES_POUR_TOUS = Object\.freeze\(\[[^\]]*\]\);/, ouvrirEbay ? "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted', 'ebay']);" : "const PLATEFORMES_POUR_TOUS = Object.freeze(['vinted']);");
  fs.writeFileSync(p, t);
  return d;
}

// Juge UN arbre (dans un processus à part : les modules ES se gardent en mémoire). Rend { ouvert, constats }.
async function jugerArbre(racine) {
  globalThis.__vrmBancLangues = true;
  const imp = (f) => import('file://' + path.join(racine, f));
  const PO = await imp('api/_lib/plateformes-ouvertes.js');
  const PR = await imp('api/_lib/plan-regle.js');
  const I = await imp('src/i18n/index.js');
  const P = await imp('src/seo/pagesPubliques.js');
  const ouvert = PO.PLATEFORMES_POUR_TOUS.includes('ebay');
  // Les plateformes « bientôt » (src/plateformesVisibles.js, l'interrupteur unique) : Leboncoin ET Vestiaire cachés.
  const PV = await imp('src/plateformesVisibles.js'), cachees = ['leboncoin', 'vestiaire'].every((x) => PV.PLATEFORMES_BIENTOT.includes(x));
  // Cachées, elles restent annoncées UNE fois : la FAQ (5 langues) et llms.txt disent qu'elles arrivent.
  if (cachees) {
    const llms = fs.readFileSync(path.join(racine, 'public', 'llms.txt'), 'utf8');
    if (!llms.split(/[.\n]/).some((x) => AUTRES.test(x) && BIENTOT.fr.test(x))) c.lbc.push('llms.txt ne dit plus que Leboncoin / Vestiaire arrivent');
  }
  const c = { ouvert, fonctionDerivee: PO.ebayOuvertATous() === ouvert, illimite: PR.illimiteOuvertAuxClients(), fautes: [], couverture: [], lbc: [], pages: [] };
  // Les dictionnaires bruts (app + accueil), pour la couverture.
  const dicos = {};
  for (const l of LANGUES) {
    const app = (await imp(`src/i18n/langues/${l}.js`)).default || {};
    const acc = (await imp(`src/i18n/langues/${l}-accueil.js`)).default || {};
    dicos[l] = { ...app, ...acc };
  }
  if (cachees) for (const l of LANGUES) if (!Object.entries(dicos[l]).some(([k, v]) => /^accueil\.faq\./.test(k) && !k.endsWith(SUF) && AUTRES.test(texteDe(v)) && BIENTOT[l].test(texteDe(v)))) c.lbc.push(`${l}: la FAQ ne dit plus que Leboncoin / Vestiaire arrivent`);
  const avecForme = Object.keys(dicos.fr).filter((k) => k.endsWith(SUF)).map((k) => k.slice(0, -SUF.length));
  c.nFormes = avecForme.length;
  for (const l of LANGUES) for (const k of avecForme) if (dicos[l][k + SUF] == null) c.couverture.push(`${l}:${k}${SUF} absente`);   // les 5 langues, les mêmes formes
  for (const l of LANGUES) for (const [k, v] of Object.entries(dicos[l])) {
    if (k.endsWith(SUF) || k.startsWith('pf.') || /eplus\.absence/.test(k) || HORS_SUJET.has(k)) continue;
    if (ebayBientot(texteDe(v), l) && dicos[l][k + SUF] == null) c.couverture.push(l + ':' + k);
  }
  if (typeof I.ajouterSourceApp === 'function') I.ajouterSourceApp(dicos.fr);   // le français de l'app (posé par l'app au démarrage)
  for (const l of LANGUES) {
    await I.appliquerLangue(l);
    for (const k of avecForme) {
      const vars = { e: 'E', p: 'P', i: 'I', n: 2 };
      const rendu = I.t(k, vars), base = texteDe(dicos[l][k]);
      if (ouvert && ebayBientot(rendu, l)) c.fautes.push(`${l}:${k} dit encore eBay bientôt : ${rendu}`);
      if (!ouvert && /ebay/i.test(base) && !ebayBientot(rendu, l)) c.fautes.push(`${l}:${k} ne dit plus eBay bientôt alors qu'eBay est fermé : ${rendu}`);
      // Leboncoin / Vestiaire nommés dans la phrase de base « bientôt » ⇒ la forme ouverte les garde « bientôt ».
      // (30 déc., décision de Julien, lancement) Leboncoin et Vestiaire dans PLATEFORMES_BIENTOT : la forme ouverte peut
      // ne plus les nommer (la seule phrase « bientôt » vit dans la FAQ et llms.txt) ; si elle les nomme, c'est « bientôt ».
      const nommes = AUTRES.test(rendu);
      if (ouvert && /leboncoin|vestiaire/i.test(base) && !nommes && !cachees) c.lbc.push(`${l}:${k} oublie Leboncoin / Vestiaire`);
      if (ouvert && String(base).split(/[;.·]/).some((x) => AUTRES.test(x) && BIENTOT[l].test(x)) && (nommes || !cachees) && !autresBientotSeul(rendu, l)) c.lbc.push(`${l}:${k}`);
    }
  }
  for (const k of avecForme) {
    let rendu = null; try { rendu = P.t(k, { e: 'E', p: 'P', i: 'I', n: 2 }); } catch (_) { continue; }
    if (ouvert && ebayBientot(rendu, 'fr')) c.pages.push(k);
    if (!ouvert && /ebay/i.test(String(dicos.fr[k])) && !ebayBientot(rendu, 'fr')) c.pages.push(k);
  }
  const tetes = String((P.teteAccueil ? P.teteAccueil(fs.readFileSync(path.join(racine, 'index.html'), 'utf8')) : '') || '');
  c.teteEbayBientot = ebayBientot(tetes.replace(/<[^>]+>/g, ' '), 'fr');
  return c;
}

function lancer(racine) {
  const sortie = cp.execFileSync(process.execPath, [path.join(racine, 'scripts', path.basename(__filename)), '--un-arbre'], { env: { ...process.env, VRM_RACINE: racine }, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 }).toString();
  const l = sortie.split('\n').find((x) => x.startsWith('@@'));
  if (!l) throw new Error('pas de constat : ' + sortie.slice(-400));
  return JSON.parse(l.slice(2));
}

async function main() {
  if (process.argv.includes('--un-arbre')) { const c = await jugerArbre(R); console.log('@@' + JSON.stringify(c)); return; }
  if (process.argv.includes('--mutations')) {
    let rouges = 0;
    for (const [nom, [f, avant, apres]] of Object.entries(MUTATIONS)) {
      const d = copie(R, null);
      const p = path.join(d, f), t = fs.readFileSync(p, 'utf8');
      if (!t.includes(avant)) { console.log('⚠️  mutation ' + nom + ' : motif absent'); fs.rmSync(d, { recursive: true, force: true }); continue; }
      fs.writeFileSync(p, t.replace(avant, apres));
      let rouge = false;
      try { cp.execFileSync(process.execPath, [path.join(d, 'scripts', path.basename(__filename))], { env: { ...process.env, VRM_RACINE: d }, stdio: 'pipe', maxBuffer: 1 << 26 }); } catch (_) { rouge = true; }
      console.log((rouge ? '✅ mutation ' : '❌ mutation ') + nom + (rouge ? ' ⇒ rouge' : ' ⇒ reste VERTE'));
      if (rouge) rouges++;
      fs.rmSync(d, { recursive: true, force: true });
    }
    const n = Object.keys(MUTATIONS).length;
    console.log(rouges === n ? `\n✅ ${n}/${n} mutations attrapées` : `\n❌ ${rouges}/${n} mutations attrapées`);
    process.exit(rouges === n ? 0 : 1);
  }
  const ici = lancer(R);
  const d = copie(R, !ici.ouvert);
  let la;
  try { la = lancer(d); } finally { fs.rmSync(d, { recursive: true, force: true }); }
  const [ouv, fer] = ici.ouvert ? [ici, la] : [la, ici];
  console.log(`   (arbre tel quel : eBay ${ici.ouvert ? 'OUVERT' : 'fermé'} ; la copie bascule)`);
  dit(ouv.ouvert === true && fer.ouvert === false, 'S0 les deux états jugés (fermé, ouvert)');
  dit(ouv.fonctionDerivee && fer.fonctionDerivee, 'S1 une seule source : `ebayOuvertATous()` suit PLATEFORMES_POUR_TOUS');
  dit(ouv.nFormes >= 25, 'S2 au moins 25 phrases ont leur forme « eBay ouvert »', ouv.nFormes);
  dit(fer.couverture.length === 0, 'S3 couverture : toute phrase « eBay … bientôt » a sa forme ouverte, dans les 5 langues', fer.couverture);
  dit(ouv.fautes.length === 0, 'O1 eBay ouvert : aucune phrase des 5 langues ne dit eBay « bientôt » (app, /tarifs)', ouv.fautes);
  dit(ouv.lbc.length === 0, 'O2 eBay ouvert : Leboncoin et Vestiaire gardent leur « bientôt »', ouv.lbc);
  dit(ouv.pages.length === 0 && ouv.teteEbayBientot === false, 'O3 eBay ouvert : pages publiques (tête de l’accueil) sans « eBay bientôt »', ouv.pages);
  dit(ouv.illimite === true, 'O4 eBay ouvert : l’offre à 24,99 € est souscriptible (porte serveur, même source)');
  dit(fer.fautes.length === 0, 'F1 eBay fermé : chaque phrase qui parle d’eBay le dit « bientôt », dans les 5 langues', fer.fautes);
  dit(fer.pages.length === 0 && fer.teteEbayBientot === true, 'F2 eBay fermé : les pages publiques disent eBay « bientôt »', fer.pages);
  dit(fer.illimite === false, 'F3 eBay fermé : 24,99 € reste fermée');
  console.log(ko ? `\n❌ audit-ebay-ouverture-textes : ${ok} verts, ${ko} rouge(s)` : `\n✅ audit-ebay-ouverture-textes : ${ok} contrôles verts`);
  process.exit(ko ? 1 : 0);
}
main().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
