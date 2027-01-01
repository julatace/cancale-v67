#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT « LANCEMENT : PARAMÈTRES RANGÉS, E-MAILS, VINTED PRO, BIEN DÉMARRER » (30 déc.) — node scripts/audit-lancement-structure.cjs [--prouve]
// ═════════════════════════════════════════════════════════════════════════════
//  Julien, la veille du lancement : « tous les paramètres doivent être parfaits, bien rangés… tuto pour email, bien ranger les
//  emails… l'accompagnement pour un Vinted Pro ». Revue : docs/passation/2026-12-30-lancement-structure.md.
//   L1  l'ordre affiché : Mon compte, Comptes et sites, E-mails, Automatisations, Colis, Stock, Argent et factures, Notifications,
//       Apparence, Données et sécurité, Aide — « Prix et offres » n'est plus une catégorie, c'est un groupe TITRÉ des Automatisations ;
//  L2  E-mails porte la boîte, l'adresse VRM, les ventes par e-mail, les SMS, l'import — et Comptes et sites ne les porte plus ;
//  L3  aucune rangée au « filet » (le groupe sans titre que dispositionV4 ajoute en bas pour ce qu'aucune page ne nomme) ;
//  L4  Argent et factures : « Mes factures » ouvre Argent → Factures, « Vinted Pro » ouvre son parcours ;
//  L5  le parcours Vinted Pro : pays et statut vérifiés par VRM, jamais cochés sans preuve ; compte et factures sans coche ;
//  L6  le tuto de la boîte : plus aucune fenêtre DESSINÉE, le libellé exact à toucher, l'emplacement de la vraie capture ; une
//      capture déclarée a son fichier ; le tuto animé ne paraît que quand le vrai film existe ;
//  L7  E-mails au téléphone : les mêmes mots qu'à l'ordinateur (« À traiter »), « Non lus » visible.
//  --prouve : chaque règle réaffaiblie (mutation) doit rougir.
// ═════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const lire = (f, src) => (src && src[f] != null ? src[f] : fs.readFileSync(path.join(R, f), 'utf8'));
const F = ['src/parametres/categories.js', 'src/parametres/categoriesV4.js', 'src/ecrans/Reglages.jsx', 'src/vintedProParcours/regle.js', 'src/RelierMaBoite.jsx', 'src/tutoCaptures.js', 'src/BoiteEmails.jsx', 'src/relierMaBoite.js'];

async function verifier(src, muet = false) {
  let ko = 0; const dit = (c, m, d) => { if (!c) ko++; if (!muet || !c) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d != null ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); };
  const tmp = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'lanc-'));
  const imp = async (f) => { const d = path.join(tmp, path.basename(f).replace(/\.js$/, '') + '.mjs'); let t = lire(f, src); t = t.replace(/from '\.\/categories\.js'/g, "from './categories.mjs'"); fs.writeFileSync(d, t); return import(pathToFileURL(d).href + '?' + Math.random()); };
  let C, V, P;
  try { C = await imp('src/parametres/categories.js'); V = await imp('src/parametres/categoriesV4.js'); try { P = await imp('src/vintedProParcours/regle.js'); } catch (_) { P = { ETAPES_PRO: [], etapesPro: () => [], avancementPro: () => ({}) }; } }
  catch (e) { dit(false, 'les modules se chargent', String(e.message || e)); fs.rmSync(tmp, { recursive: true, force: true }); return ko; }
  const cat = (id) => C.CATEGORIES.find((c) => c.id === id);
  const itemsDe = (id) => (cat(id) ? cat(id).groupes.flatMap((g) => g.items) : []);
  // L1
  dit(JSON.stringify(V.ORDRE_V4) === JSON.stringify(['plateformes', 'emails', 'extension', 'ventes', 'rangement', 'argent', 'notifications', 'apparence', 'securite-donnees', 'aide']), 'L1 l’ordre des catégories (E-mails juste après Comptes et sites)', V.ORDRE_V4);
  const gPrix = (V.PAGES_V4.extension || []).find((g) => g.titre === 'v4.pm.cat.prix');
  dit(!cat('prix') && !V.PAGES_V4.prix && !!gPrix && gPrix.items.includes('offres-auto-sites') && gPrix.items.includes('proteger-prix'), 'L1b « Prix et offres » : un groupe TITRÉ des Automatisations, plus une catégorie');
  // L2
  const E = ['adresses', 'adresse-vrm', 'ventes-email', 'sms-colis', 'import'];
  const pageE = (V.PAGES_V4.emails || []).flatMap((g) => g.items);
  dit(E.every((x) => itemsDe('emails').includes(x) && pageE.includes(x)) && !E.some((x) => itemsDe('plateformes').includes(x) || (V.PAGES_V4.plateformes || []).some((g) => g.items.includes(x))), 'L2 E-mails porte la boîte, l’adresse VRM, les ventes par e-mail, les SMS, l’import (et Comptes et sites plus)', { emails: itemsDe('emails'), page: pageE });
  // L3
  const reste = [];
  const fus = { 'securite-comptes': 'securite-donnees', donnees: 'securite-donnees' };
  for (const c of C.CATEGORIES) {
    const id = fus[c.id] || c.id, ids = c.groupes.flatMap((g) => g.items);
    const items = new Map(ids.map((x) => [x, { id: x }]));
    const g = V.dispositionV4(id, ids, items);
    if (g) for (const x of g) if (/-reste$/.test(x.id)) reste.push(...x.items.map((it) => `${c.id}:${it.id}`));
  }
  // `abonnement-ouvrir` est l'alias de « Abonnement » (une rangée cachée, pas un réglage) : seul admis.
  dit(reste.filter((x) => x !== 'compte:abonnement-ouvrir').length === 0, 'L3 aucune rangée au filet sans titre (chaque rangée a sa page)', reste);
  // L4
  const RG = lire('src/ecrans/Reglages.jsx', src);
  dit(/m\.set\('factures-v4', \{[^\n]*onClick: \(\) => (?:setTab|quitterVers)\('invoices'\)/.test(RG) && (V.PAGES_V4.argent || []).some((g) => g.items.includes('factures-v4')), 'L4 « Mes factures » est dans Argent et factures et ouvre Argent → Factures');
  dit(/m\.set\('vinted-pro-v4', \{[^\n]*onClick: \(\) => setParcoursPro\(true\)/.test(RG) && /<ParcoursVintedPro ouverte=\{parcoursPro\}/.test(RG) && (V.PAGES_V4.argent || []).some((g) => g.items.includes('vinted-pro-v4')), 'L4b « Vinted Pro » ouvre son parcours');
  // L5
  const e0 = P.etapesPro({}), e1 = P.etapesPro({ paysPose: 'FR', regime: 'micro_achat_revente' });
  const et = (L) => Object.fromEntries(L.map((e) => [e.id, e.etat]));
  dit(JSON.stringify(P.ETAPES_PRO) === '["pays","statut","compte","factures"]' && et(e0).pays === 'afaire' && et(e0).statut === 'afaire' && et(e1).pays === 'fait' && et(e1).statut === 'fait'
    && [e0, e1].every((L) => et(L).compte === 'ouvrir' && et(L).factures === 'ouvrir') && JSON.stringify(P.avancementPro(e1)) === '{"faites":2,"sur":2}', 'L5 Vinted Pro : pays et statut vérifiés (jamais cochés sans preuve), compte et factures sans coche', { e0: et(e0), e1: et(e1) });
  // L6
  const RM = lire('src/RelierMaBoite.jsx', src);
  const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/[^\n]*/g, '$1');
  const RMc = sansCom(RM);
  dit(!/<Scene\b/.test(RMc) && !/n-relier-fen/.test(RMc) && /<Repere scene=\{ecran\.scene\} cle=\{ecran\.cle\}/.test(RMc) && /data-capture-emplacement=\{cleCapture\(cle\)\}/.test(RMc), 'L6 plus aucune fenêtre dessinée : le libellé exact à toucher et l’emplacement de la vraie capture');
  dit((RMc.match(/<LanceurTuto /g) || []).length >= 1 && (RMc.match(/\{tutoVisible \? <LanceurTuto /g) || []).length === (RMc.match(/<LanceurTuto /g) || []).length && /const tutoVisible = !!videoTuto\(messagerie\)/.test(RMc), 'L6b le tuto animé (dessiné) ne paraît que quand le vrai film existe');
  let T = null; try { T = await imp('src/tutoCaptures.js'); } catch (e) { T = null; }
  let cles = [];
  try { const M = await import(pathToFileURL(path.join(R, 'src/relierMaBoite.js')).href); cles = Object.values(M.ETAPES_MESSAGERIE || {}).flat().map((e) => String(e.cle || '').replace(/^relier\./, '')); } catch (_) { cles = null; }
  const capt = T ? Object.entries(T.CAPTURES) : null;
  dit(!!T && Array.isArray(cles) && cles.length > 10 && capt.every(([k, f]) => cles.includes(k) && fs.existsSync(path.join(R, 'public', 'tuto', 'captures', f))) && T.captureEtape('relier.gmail.1', { 'gmail.1': 'g.png' }).src === '/tuto/captures/g.png' && T.captureEtape('relier.gmail.1', {}) === null, 'L6c chaque capture déclarée désigne une vraie étape et son fichier existe', capt);
  // L7
  const BE = sansCom(lire('src/BoiteEmails.jsx', src));
  dit(/const NATURES_V4 = \['tout', 'nonlus', 'colis', 'atraiter'\];/.test(BE) && /atraiter: MOT_NATURE\.atraiter/.test(BE) && /nonlus: MOT_NATURE\.nonlus/.test(BE) && !/tr\('v4\.em\.verifier'\)/.test(BE), 'L7 E-mails au téléphone : « Non lus » visible, « À traiter » comme à l’ordinateur');
  fs.rmSync(tmp, { recursive: true, force: true });
  return ko;
}

(async () => {
  const ko = await verifier(null);
  if (!PROUVE) { console.log(ko ? `❌ audit-lancement-structure : ${ko} rouge(s)` : '✅ audit-lancement-structure : vert'); process.exit(ko ? 1 : 0); }
  if (ko) { console.log(`❌ --prouve : le code actuel n'est pas vert (${ko})`); process.exit(1); }
  const MUT = [
    ['E-mails rangés dans Comptes et sites', 'src/parametres/categories.js', "{ id: 'lectures', items: ['adresses', 'adresse-vrm',", "{ id: 'lectures', items: ['adresse-vrm',"],
    ['Prix et offres sans titre', 'src/parametres/categoriesV4.js', "{ titre: 'v4.pm.cat.prix', items:", '{ items:'],
    ['une rangée au filet', 'src/parametres/categoriesV4.js', "'ordre-sites'", "'ordre-sites-x'"],
    ['statut coché sans preuve', 'src/vintedProParcours/regle.js', "id === 'statut' ? (regime ? 'fait' : 'afaire')", "id === 'statut' ? 'fait'"],
    ['factures cochées à la main', 'src/vintedProParcours/regle.js', ": 'ouvrir',", ": 'fait',"],
    ['fenêtre dessinée remise', 'src/RelierMaBoite.jsx', '<Repere scene={ecran.scene} cle={ecran.cle} nom={nomM}/>', '<Scene scene={ecran.scene} nom={nomM}/>'],
    ['tuto dessiné toujours là', 'src/RelierMaBoite.jsx', '{tutoVisible ? <LanceurTuto onOuvrir={() => setTuto(0)}/> : null}', '<LanceurTuto onOuvrir={() => setTuto(0)}/>'],
    ['capture sans fichier', 'src/tutoCaptures.js', "export const CAPTURES = Object.freeze({\n", "export const CAPTURES = Object.freeze({\n  'gmail.1': 'absente-xyz.png',\n"],
    ['« Non lus » caché au téléphone', 'src/BoiteEmails.jsx', "const NATURES_V4 = ['tout', 'nonlus', 'colis', 'atraiter'];", "const NATURES_V4 = ['tout', 'colis', 'atraiter'];"],
    ['Mes factures vers ailleurs', 'src/ecrans/Reglages.jsx', "onClick: () => setTab('invoices'), data: { 'data-reglage-factures': '' }", "onClick: () => setTab('compta'), data: { 'data-reglage-factures': '' }"],
  ];
  let rouges = 0;
  for (const [nom, f, a, b] of MUT) {
    const t = lire(f); if (!t.includes(a)) { console.log(`  ❌ mutation « ${nom} » : texte introuvable dans ${f}`); continue; }
    const k = await verifier({ [f]: t.replace(a, b) }, true);
    console.log(k ? `  ✅ rouge : ${nom}` : `  ❌ reste vert : ${nom}`); if (k) rouges++;
  }
  console.log(rouges === MUT.length ? `✅ --prouve : ${rouges}/${MUT.length} mutations rougissent` : `❌ --prouve : ${rouges}/${MUT.length}`); process.exit(rouges === MUT.length ? 0 : 1);
})();
