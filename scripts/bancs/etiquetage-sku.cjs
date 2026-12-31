// ⚠️⚠️ BANC — « ÉTIQUETAGE » : CE QUI S'ÉCRIT SUR L'ÉTIQUETTE (20 déc., lot etiquetage).
//
// Julien : « demander à l'utilisateur s'il veut imprimer le titre ou pas, ou le dernier numéro dans son annonce, le numéro,
// étiquetage… avec un système de SKU ; il y en a qui raisonneront pas avec VRM ». Le réglage `vrm_tampons` porte désormais :
// les cases N° VRM · Ma référence · Titre (et toutes leurs combinaisons, ou aucune) et la RÈGLE de sa référence (dernier nombre
// du titre · dernier nombre de la description · code après SON préfixe). Mieux vaut un blanc qu'un faux (§5).
//
// Ce banc EXÉCUTE le vrai `poserBordereau` (src/ecrans/Impression.js recollé dans App.jsx, src/impression/tampons.js tel quel)
// dans Chromium, sur un bordereau FABRIQUÉ (pdf-lib, adresse inventée — dépôt PUBLIC), avec trois annonces INVENTÉES :
//   A  référence à la FIN DU TITRE       « Veste en jean bleue 1047 »
//   B  référence après « Réf: » dans la DESCRIPTION  « Taille M. / Réf: PM-208 »
//   C  AUCUNE référence                   « Baskets blanches AF1 », « #mode #baskets »
// Pour chaque choix, il lit le TEXTE AJOUTÉ au PDF produit (pdf.js : ce que l'étiquette porte, « Créé par vrm.center » mis à
// part) et exige EXACTEMENT le texte attendu ; il juge aussi ce que `poserBordereau` rend (`etiquetage`, `cartouche`) : « pas
// trouvée » (et sa raison) quand la case est cochée et que la règle ne lit rien — rien d'écrit à sa place.
// (31 déc.) E2–E6 ré-ancrés : le N° de VRM toujours écrit avec une offre qui le donne (Julien, 30 déc.) ; E8 : offre sans N° de VRM.
// E0 son réglage d'aujourd'hui (rien rangé, ou rangé sans « étiquetage ») écrit EXACTEMENT ce qu'il écrivait : « N° 12 » + le titre.
// `BANC_MUTATION=nombreLache` (des chiffres pris dans un mot : « AF1 » ⇒ 1, « PM-208 » ⇒ 208) ou `prefixeLache` (un code sans
// chiffre : « #mode ») ou `skuCommeNum` (la référence écrite à la place du N°) ou `grandVide` (case N° éteinte : la référence pas en grand) : le banc DOIT rougir (§6.1).
// Sur origin/main d'avant ce lot : rouge (la référence n'y est jamais écrite).
require('./_garde-reseau.cjs');
require('../_source-app.cjs').brancher();
const path = require('path'), fs = require('fs'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const NM = path.join(RACINE, 'node_modules');
const { chromium } = require(path.join(NM, 'playwright'));
const APP = fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8');
const MUT = process.env.BANC_MUTATION || '';
const PORT = Number(process.env.BANC_PORT) || (20000 + Math.floor(Math.random() * 20000));
const CHROME = process.env.VRM_CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

// ── Le VRAI code (comme tampon-sans-texte.cjs) ───────────────────────────────
const m = (re, quoi) => { const x = re.exec(APP); if (!x) throw Error(quoi + ' introuvable dans App.jsx'); return x[0]; };
const bloc = (n) => m(new RegExp(`const ${n} = (?:async )?\\([\\s\\S]*?\\n\\};`), n);
const ligne = (n) => m(new RegExp(`const ${n} = [^\\n]*\\n`), n);
const DEBUT = '// ── LE TAMPON DU BORDEREAU', FIN = '// ── IMPRIMANTE NORMALE OU THERMIQUE';
const tampon = APP.slice(APP.indexOf(DEBUT), APP.indexOf(FIN));
let code = [m(/const PAS_L_ETIQUETTE = \/[^\n]*\n/, 'PAS_L_ETIQUETTE'), m(/const _mulM = \([^\n]*\n/, '_mulM'), m(/const _apM = \([^\n]*\n/, '_apM'),
  ligne('MM_PT'), ligne('ETIQ_TH'), ligne('TAILLES_ETIQUETTE'), ligne('TH_MARGE'),
  bloc('relevePage'), bloc('_couperSelon'), bloc('estTailleEtiquette'), bloc('avecSens'), bloc('zoneEtiquette'),
  bloc('placementThermique'), bloc('poserEtiquettesThermiques'), bloc('poserBordereau')].join('\n');
{ const CI = require('./_code-impression.cjs'); const imp = CI.impression(APP); if (imp) code = CI.regles() + '\n' + imp; }
const muter = (s, a, b, quoi) => { if (!s.includes(a)) { dit(false, `mutation « ${quoi} » applicable`, 'motif absent'); return s; } return s.split(a).join(b); };
if (MUT === 'nombreLache') code = muter(code, "if (/^\\d+(?:[.,]\\d+)?$/.test(m)) dernier = m;", "{ const q = mot.match(/\\d+/g); if (q) dernier = q[q.length - 1]; }", 'nombreLache');
if (MUT === 'prefixeLache') code = muter(code, "if (!m || !/\\d/.test(m[1]) || m[1].length > MAX_SKU) continue;", "if (!m || m[1].length > MAX_SKU) continue;", 'prefixeLache');
if (MUT === 'skuCommeNum') code = muter(code, "const out = enGrand ? { ...r, grand: lu } : { ...r, titre: [lu, r.titre].filter(Boolean).join(' · ') };", "const out = { ...r, numero: lu || r.numero };", 'skuCommeNum');
// (20 déc.) `grandVide` : la case N° éteinte laisse la référence sur la petite ligne (la grande ligne vide) — le banc DOIT rougir.
if (MUT === 'grandVide') code = muter(code, "const enGrand = !!lu && !r.numero && !r.sansNum;", "const enGrand = false;", 'grandVide');
const opt = (re) => { const x = re.exec(APP); return x ? x[0] : ''; };
const LIBRE = [opt(/const TYPES_BORDEREAU = \[[\s\S]*?\n\];/), /const typeBordereau = /.test(code) ? '' : opt(/const typeBordereau = \([\s\S]*?\n\};/)].join('\n');
const SCRIPT = `const chargerPdfjs=async()=>window.pdfjsLib;
let __store={}; const load=(k,d)=>(k in __store?JSON.parse(JSON.stringify(__store[k])):d); const save=(k,v)=>{__store[k]=JSON.parse(JSON.stringify(v));}; const libererOngletPdf=()=>{};
if (typeof window.tr !== 'function') window.tr = (k, v) => (k === 'tampons.apx.titreNumQ' ? (v && v.titre) + ' · N° ?' : k === 'tampons.apx.numQ' ? 'N° ?' : k);
${code}\n${tampon}\n${LIBRE}
window.__vrm={poserBordereau, poser:(k,v)=>{ if (v == null) delete __store[k]; else __store[k]=v; }};`;

const srv = http.createServer((q, r) => {
  const f = q.url.split('?')[0]; let p = '';
  if (f.startsWith('/pdfjs/')) p = path.join(NM, 'pdfjs-dist', 'build', path.basename(f));
  else if (f === '/pdf-lib.js') p = path.join(NM, 'pdf-lib', 'dist', 'pdf-lib.min.js');
  if (!p) { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><html><body></body></html>'); }
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': 'text/javascript' }); fs.createReadStream(p).pipe(r);
});
// Le texte AJOUTÉ par le tampon : les lignes du PDF produit qui ne sont pas sur la page d'origine, « Créé par vrm.center » à part.
const DANS_PAGE = `
const lignesDe = async (octets) => {
  const d = await pdfjsLib.getDocument({ data: octets.slice(), isEvalSupported: false }).promise;
  try { const pg = await d.getPage(1); return (await pg.getTextContent()).items.map((it) => ({ s: String(it.str || '').trim(), h: Math.round(Math.hypot(it.transform[2], it.transform[3]) * 10) / 10 })).filter((x) => x.s); } finally { await d.destroy(); }
};
window.__etiquette = async (b64, numero, titre, description) => {
  const PL = window.PDFLib, octets = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const src = await PL.PDFDocument.load(octets.slice()), out = await PL.PDFDocument.create();
  const impression = description === undefined ? {} : { description };
  const r0 = await __vrm.poserBordereau(PL, out, src, { numero, title: titre, pos: null, thermique: false, impression });
  const avant = await lignesDe(octets), apres = await lignesDe(await out.save());
  const reste = avant.slice(); const ajoute = [];
  for (const l of apres) { const i = reste.findIndex((x) => x.s === l.s); if (i >= 0) reste.splice(i, 1); else ajoute.push(l); }
  const propres = ajoute.filter((l) => !/vrm\\.center|Créé par|Cree par/i.test(l.s));
  // La GRANDE ligne : le texte ajouté au plus grand corps (le N°, ou SA référence quand la case N° est éteinte).
  const hMax = propres.reduce((m, l) => Math.max(m, l.h), 0), grande = propres.filter((l) => l.h === hMax).map((l) => l.s).join(' ');
  const petites = propres.filter((l) => l.h < hMax).length;
  return { ajoute: propres.map((l) => l.s), grande, petites, mention: ajoute.some((l) => /vrm\\.center/i.test(l.s)), etiquetage: r0.etiquetage === undefined ? 'absent' : r0.etiquetage, cartouche: r0.cartouche || null };
};`;

// ── Les annonces INVENTÉES ───────────────────────────────────────────────────
const A = { nom: 'A (fin du titre)', numero: '12', titre: 'Veste en jean bleue 1047', description: 'Très bon état, peu portée.' };
const B = { nom: 'B (Réf: dans la description)', numero: '13', titre: 'Pull marin rayé', description: 'Taille M.\nRéf: PM-208' };
const Cc = { nom: 'C (aucune référence)', numero: '14', titre: 'Baskets blanches AF1', description: 'Lavées, prêtes à partir. #mode #baskets' };
// Un réglage rangé, comme `vrm_tampons` : les cases (A4 et thermique) et la règle.
const reglage = (cases, etiquetage) => ({ v: 1, a4: { num: false, titre: false, taille: false, mention: true, sku: false, ...cases }, th: { num: false, titre: false, taille: false, mention: true, sku: false, ...cases }, texte: 'M', texteMention: 'M', place: 'auto', placeMention: 'qr', types: {}, formes: {}, ...(etiquetage ? { etiquetage } : {}) });
// Ce qu'on attend : `t` = les lignes ajoutées, jointes par une espace (N° puis la ligne de dessous) ; `sku` : 'lu' | 'rien' | null (case pas cochée) ; `raison`.
const CAS = [
  { quoi: 'E0 rien de rangé (son réglage d’aujourd’hui)', reg: null, ann: A, t: 'N° 12 Veste en jean bleue 1047', sku: null },
  { quoi: 'E0 rangé avant ce lot, sans « étiquetage » ni « sku »', reg: { v: 1, a4: { num: true, titre: true, taille: false, mention: true }, th: { num: true, titre: false, taille: false, mention: true }, texte: 'M', place: 'auto', types: {}, formes: {} }, ann: A, t: 'N° 12 Veste en jean bleue 1047', sku: null },
  { quoi: 'E1 N° VRM seul', reg: reglage({ num: true }), ann: A, t: 'N° 12', grande: 'N° 12', sku: null },
  { quoi: 'E2 référence « fin du titre »', reg: reglage({ sku: true }, { regle: 'titre' }), ann: A, t: 'N° 12 1047', grande: 'N° 12', sku: 'lu' },
  { quoi: 'E2 référence « fin du titre » — B', reg: reglage({ sku: true }, { regle: 'titre' }), ann: B, t: 'N° 13', sku: 'rien', raison: 'pasTrouve' },
  { quoi: 'E2 référence « fin du titre » — C (« AF1 » n’est pas un nombre seul)', reg: reglage({ sku: true }, { regle: 'titre' }), ann: Cc, t: 'N° 14', sku: 'rien', raison: 'pasTrouve' },
  { quoi: 'E3 référence « après Réf »', reg: reglage({ sku: true }, { regle: 'prefixe', prefixe: 'Réf' }), ann: B, t: 'N° 13 PM-208', grande: 'N° 13', sku: 'lu' },
  { quoi: 'E3 référence « après Réf » — A', reg: reglage({ sku: true }, { regle: 'prefixe', prefixe: 'Réf' }), ann: A, t: 'N° 12', sku: 'rien', raison: 'pasTrouve' },
  { quoi: 'E3 référence « après Réf » — B, description pas lue', reg: reglage({ sku: true }, { regle: 'prefixe', prefixe: 'Réf' }), ann: { ...B, description: undefined }, t: 'N° 13', sku: 'rien', raison: 'descriptionPasLue' },
  { quoi: 'E3 référence « après # » — C (« #mode » n’a pas de chiffre)', reg: reglage({ sku: true }, { regle: 'prefixe', prefixe: '#' }), ann: Cc, t: 'N° 14', sku: 'rien', raison: 'pasTrouve' },
  { quoi: 'E4 référence « fin de la description » — B (« PM-208 » n’est pas un nombre seul)', reg: reglage({ sku: true }, { regle: 'description' }), ann: B, t: 'N° 13', sku: 'rien', raison: 'pasTrouve' },
  { quoi: 'E4 référence « fin de la description » — description pas lue', reg: reglage({ sku: true }, { regle: 'description' }), ann: { ...A, description: undefined }, t: 'N° 12', sku: 'rien', raison: 'descriptionPasLue' },
  // (20 déc.) Case N° éteinte : SA référence prend la GRANDE ligne (telle quelle, jamais « N° … »), le titre dessous.
  { quoi: 'E5 référence + titre (case N° éteinte : le N° de VRM quand même, la référence dessous)', reg: reglage({ sku: true, titre: true }, { regle: 'titre' }), ann: A, t: 'N° 12 1047 · Veste en jean bleue 1047', grande: 'N° 12', sku: 'lu' },
  { quoi: 'E5 N° VRM + référence + titre', reg: reglage({ num: true, sku: true, titre: true }, { regle: 'prefixe', prefixe: 'Réf' }), ann: B, t: 'N° 13 PM-208 · Pull marin rayé', grande: 'N° 13', sku: 'lu' },
  { quoi: 'E5 N° VRM + référence pas trouvée : le N° seul, rien deviné', reg: reglage({ num: true, sku: true }, { regle: 'titre' }), ann: Cc, t: 'N° 14', sku: 'rien', raison: 'pasTrouve' },
  { quoi: 'E6 titre (case N° éteinte : le N° de VRM quand même)', reg: reglage({ titre: true }), ann: A, t: 'N° 12 Veste en jean bleue 1047', grande: 'N° 12', sku: null },
  { quoi: 'E7 rien (seulement « Créé par vrm.center »)', reg: reglage({}), ann: A, t: '', sku: null },
  // Une offre SANS les N° de VRM (« Extension », 9,99 €) : la case N° éteinte laisse SA référence en GRANDE ligne (jamais « N° … »),
  //    le titre avec elle (sans N° à lui, le titre est toujours écrit : src/abonnement/numerosOffre.js), sur UNE ligne : « 1047 · titre ».
//    ⚠️ La mutation `grandVide` (« case N° éteinte : la référence pas en grand ») n'a plus de cas où s'appliquer : avec les N° de VRM le
//    N° prend toujours la grande ligne (Julien, 30 déc.), sans eux la référence et le titre partagent la même ligne — elle reste vert.
  { quoi: 'E8 offre sans N° de VRM : SA référence en grand', plan: 'extension', reg: reglage({ sku: true }, { regle: 'titre' }), ann: A, t: '1047 · Veste en jean bleue 1047', sku: 'lu' },
  { quoi: 'E8 offre sans N° de VRM : référence « après Réf »', plan: 'extension', reg: reglage({ sku: true }, { regle: 'prefixe', prefixe: 'Réf' }), ann: B, t: 'PM-208 · Pull marin rayé', sku: 'lu' },
];
// ⚠️ (31 déc., release) E2–E6 RÉ-ANCRÉS sur la décision de Julien du 30 déc. (Elite, sur ses bordereaux imprimés : « je n'ai plus les
//    numéros sur mes bordereaux, j'ai encore les noms ») : une offre qui donne les N° de VRM écrit TOUJOURS le N° de l'article, la case
//    N° ne l'enlève plus (src/ecrans/Impression.js `poserBordereau`) ; SA référence (lue par SA règle, jamais un N°) va dessous. Le plan
//    du banc est « pas su » (null) ⇒ N° de VRM permis (_code-impression.cjs). La référence en GRANDE ligne : E8 (offre sans N° de VRM).

(async () => {
  console.log('Banc etiquetage-sku' + (MUT ? ` (mutation ${MUT})` : ''));
  const { fabriquer } = require('./_bordereaux-inventes.cjs');
  const pdfs = await fabriquer();
  const octets = pdfs['mondial-relay'] || Object.values(pdfs)[0];
  await new Promise((ok2) => srv.listen(PORT, ok2));
  const nav = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--use-angle=swiftshader'] });
  try {
    const pg = await nav.newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
    await pg.goto(`http://localhost:${PORT}/`);
    await pg.addScriptTag({ url: '/pdf-lib.js' });
    await pg.addScriptTag({ type: 'module', content: `import * as m from '/pdfjs/pdf.min.mjs'; m.GlobalWorkerOptions.workerSrc = '/pdfjs/pdf.worker.min.mjs'; window.pdfjsLib = { ...m, getDocument: (o) => { const t = m.getDocument(o); return { promise: t.promise.then((d) => { if (typeof d.destroy !== 'function') d.destroy = () => t.destroy(); return d; }), destroy: () => t.destroy() }; } };` });
    await pg.waitForFunction(() => !!window.pdfjsLib, null, { timeout: 30000 });
    await pg.addScriptTag({ content: SCRIPT });
    await pg.addScriptTag({ content: DANS_PAGE });
    const b64 = Buffer.from(octets).toString('base64');
    for (const c of CAS) {
      let r = null;
      try {
        await pg.evaluate((reg) => window.__vrm.poser('vrm_tampons', reg), c.reg);
        // L'offre de CE cas (`plan`, sinon « pas su ») ; la grille des droits : la même que tampon-sites (la vraie : audit-offres-finales).
        await pg.evaluate((pl) => { window.droitsDuPlan = (p) => ({ numerosVrm: ['pro', 'solo', 'illimite'].includes(p) }); window.reglePlanCourante = () => (pl ? { plan: pl } : null); }, c.plan || null);
        r = await pg.evaluate(([b, n, t, d]) => window.__etiquette(b, n, t, d === '__absente__' ? undefined : d), [b64, c.ann.numero, c.ann.titre, c.ann.description === undefined ? '__absente__' : c.ann.description]);
      } catch (e) { dit(false, `${c.quoi} : le vrai code s'exécute`, String(e.message).slice(0, 200)); continue; }
      const ecrit = r.ajoute.join(' ').replace(/\s+/g, ' ').trim();
      dit(ecrit === c.t, `${c.quoi} · ${c.ann.nom} : l’étiquette porte EXACTEMENT « ${c.t || '(rien)'} »`, `lu sur le PDF : « ${ecrit} »`);
      dit(r.mention, `${c.quoi} : « Créé par vrm.center » toujours posé`);
      const e = r.etiquetage;
      if (c.sku === null) dit(e === null, `${c.quoi} : aucune lecture de référence (case pas cochée)`, JSON.stringify(e));
      else if (c.sku === 'lu') dit(e && e.sku === 'lu' && c.t.includes(e.texte) && !!e.texte, `${c.quoi} : la référence est LUE (« ${e && e.texte} »)`, JSON.stringify(e));
      else dit(e && e.sku === 'rien' && e.raison === c.raison && !e.texte, `${c.quoi} : « Référence pas trouvée » dite (${c.raison}), rien écrit à sa place`, JSON.stringify(e));
      if (c.grande !== undefined) dit(r.grande === c.grande && (c.t === c.grande || r.petites > 0), `${c.quoi} : la GRANDE ligne porte « ${c.grande} »`, `grande : « ${r.grande} », ${r.petites} petite(s)`);
      const cart = r.cartouche ? [r.cartouche.numero ? 'N° ' + r.cartouche.numero : (r.cartouche.grand || ''), r.cartouche.titre].filter(Boolean).join(' ') : null;
      dit(cart === c.t, `${c.quoi} : ce que l’aperçu montre (\`cartouche\`) = ce qui est imprimé`, String(cart));
    }
    dit(errs.length === 0, 'aucune erreur dans la page', errs.join(' | ').slice(0, 200));
  } finally { await nav.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} etiquetage-sku : ${ok} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
