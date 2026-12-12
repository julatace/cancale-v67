#!/usr/bin/env node
// ─────────────────────────────────────────────────────────────────────────────
// AUDIT « L'ÉTAGÈRE : À POSTER » (1er déc. 2026, lot etagere-a-poster) — EXÉCUTE les règles (src/etagereStatut.js,
// src/stockAnnonces.js `classerRangees`, src/enAttente.js) sur des données INVENTÉES. Rien de réel, aucun réseau.
//   A1  un dossier préparé rangé AVANT publication ⇒ « à poster » (ni « plus en ligne », ni « pas su ») ;
//   A2  publié sur Vinted, « Réf. VRM-N » lue dans la description ⇒ identité ⇒ relié seul ; son N° devient actuel ⇒
//       « en ligne », la MÊME case (`vrm_slots` sous le N°), le MÊME N° (aucun N° écrit ni réattribué) ;
//   A3  publié sur Leboncoin, SEULE la photo ressemble ⇒ une PROPOSITION, rien relié, toujours « à poster » ;
//       après SON « Oui » (le lien posé) ⇒ en ligne ;
//   A4  eBay : le SKU `VRM-N` lu ⇒ en ligne ;
//   A5  vendue ⇒ « Vendu, à expédier » l'emporte ; retirée ⇒ plus « à poster » ;
//   A6  50 dossiers IDENTIQUES (même titre, même photo) × 50 annonces identiques sans référence ⇒ AUCUN relié, aucune question (N° neuf), 50 « à
//       poster » ; une seule référence lue ⇒ CELUI-LÀ seul ; deux annonces à la même référence ⇒ aucun ;
//   A7  les nombres par statut et le filtre ;
//   A8  le Stock ne réunit JAMAIS deux dossiers par leur photo (dataURL) ; `--mutation` : réaffaiblit une règle ⇒ rouge.
// Lancer : node scripts/audit-etagere-a-poster.cjs [--mutation=photo|ordre|attente (chacune ⇒ au moins un rouge)]
// ─────────────────────────────────────────────────────────────────────────────
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';

// Une mutation travaille sur une COPIE des modules (jamais sur le dépôt).
let SRC = path.join(RACINE, 'src');
if (MUT) {
  // Un arbre jumeau : src/ copié (fichiers) ou relié (dossiers), api/ relié — les imports relatifs restent justes.
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'etg-')); const t = path.join(base, 'src'); fs.mkdirSync(t);
  fs.symlinkSync(path.join(RACINE, 'api'), path.join(base, 'api'));
  for (const f of fs.readdirSync(path.join(RACINE, 'src'), { withFileTypes: true })) {
    const de = path.join(RACINE, 'src', f.name), vers = path.join(t, f.name);
    if (f.isDirectory()) fs.symlinkSync(de, vers); else fs.copyFileSync(de, vers);
  }
  const mod = (f, a, b) => { const p = path.join(t, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) throw new Error('mutation introuvable : ' + a); fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'ordre') mod('etagereStatut.js', "if (!k || out[k] || act.has(k) || ven.has(k)) continue;", "if (!k || out[k] || ven.has(k)) continue;");
  if (MUT === 'ordre') mod('etagereStatut.js', "if (aSet(actuelles).has(k)) return 'enligne';\n  if (ap.has(k)) return 'aposter';", "if (ap.has(k)) return 'aposter';\n  if (aSet(actuelles).has(k)) return 'enligne';");
  if (MUT === 'attente') mod('stockAnnonces.js', "else if (aPoster && aPoster.has(k)) out[k] = 'aposter';", '');
  if (MUT === 'photo') mod('enAttente.js', "if (parRef.length === 1 && !enDouble.has(k))", "if (parRef.length >= 1)");
  SRC = t;
}
const u = (f) => JSON.stringify(require('url').pathToFileURL(path.join(SRC, f)).href);

const code = `
  const S = await import(${u('etagereStatut.js')});
  const A = await import(${u('stockAnnonces.js')});
  const E = await import(${u('enAttente.js')});
  const cle = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\\s\\-_.]/g, ''); if (/^\\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
  const hex = (seed) => { let h = ''; let x = seed >>> 0; for (let i = 0; i < 96; i++) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; h += (x >>> 24 & 15).toString(16); } return h; };
  const r = {};
  // ── Le dossier N°124, préparé, rangé dans mA case 5 avant toute publication.
  const fiche = { id: 'e124', numero: '124', origine: 'en-attente', creeAt: '2026-11-30T09:00:00Z', titre: 'Nike Dunk Low panda 42', marque: 'Nike', empreintes: [hex(7)] };
  const neuves = { e124: fiche };
  const slots = { '1': { m: 'mA', i: 0 }, '124': { m: 'mA', i: 5 } };
  const slotsAvant = JSON.stringify(slots);
  const vendus = new Set();
  let actuelles = new Set(['1']);
  let ap = new Set(Object.keys(S.fichesAPoster(neuves, { actuelles, vendus, cle })));
  r.a1Classe = A.classerRangees({ slots, actuelles, vendus, garder: {}, jugeable: () => true, aPoster: ap, cle })['124'];
  r.a1Statut = S.statutEtagere('124', { actuelles, vendus, aPoster: ap });
  // ── Publié sur Vinted, « Réf. VRM-124 » en dernière ligne de la description, lue par l'extension (numEcrit).
  const desc = E.descriptionAvecReference('Très bon état, boîte d\\'origine.', '124');
  const lu = /R[ée]f\\.\\s*VRM-(\\d+)\\s*$/.exec(desc);
  const idt = E.identiteEnAttente({ itemId: '5100000001', lecture: lu ? { etat: 'lu', cle: lu[1] } : { etat: 'rien' }, ouvertes: E.fichesOuvertes(neuves), cle });
  const dec = E.decisionEnAttente({ identite: idt, candidats: [], ouvertes: E.fichesOuvertes(neuves), cle });
  r.a2Decision = dec.action + ':' + (dec.numero || '') + ':' + (dec.par || '');
  // La numérotation pose ce N° sur l'annonce ⇒ le N° est « actuel » (la lecture du dressing).
  if (dec.action === 'relier') actuelles = new Set([...actuelles, cle(dec.numero)]);
  ap = new Set(Object.keys(S.fichesAPoster(neuves, { actuelles, vendus, cle })));
  r.a2Statut = S.statutEtagere('124', { actuelles, vendus, aPoster: ap });
  r.a2Classe = A.classerRangees({ slots, actuelles, vendus, garder: {}, jugeable: () => true, aPoster: ap, cle })['124'];
  r.a2Slots = JSON.stringify(slots) === slotsAvant;
  r.a2Numero = fiche.numero;
  // ── Leboncoin, la photo seule ressemble (même empreinte) : une PROPOSITION, rien relié.
  const f2 = { id: 'e125', numero: '125', origine: 'en-attente', creeAt: '2026-11-30T09:00:00Z', titre: 'Nike Dunk Low panda 42', empreintes: [hex(9)] };
  const n2 = { e125: f2 };
  const props = E.propositionsAutresSites({ fiche: f2, empreintesSites: { leboncoin: { '2900000001': { a: hex(9) } }, vestiaire: null }, relies: {} });
  r.a3Props = props.map((p) => p.site + ':' + p.id).join(',');
  let act2 = new Set();
  r.a3Avant = S.statutEtagere('125', { actuelles: act2, vendus, aPoster: new Set(Object.keys(S.fichesAPoster(n2, { actuelles: act2, vendus, cle }))) });
  // SON « Oui » pose le lien (vrm_lbc_liens[adId] = N°) ⇒ l'annonce Leboncoin porte le N° ⇒ actuel.
  act2 = new Set(['125']);
  r.a3Apres = S.statutEtagere('125', { actuelles: act2, vendus, aPoster: new Set(Object.keys(S.fichesAPoster(n2, { actuelles: act2, vendus, cle }))) });
  // ── eBay : SKU VRM-126 lu.
  const sku = 'VRM-126'; const k3 = cle((/^VRM-(\\w+)$/.exec(sku) || [])[1]);
  const n3 = { e126: { id: 'e126', numero: '126', origine: 'en-attente', creeAt: '2026-11-30T09:00:00Z' } };
  r.a4 = S.statutEtagere('126', { actuelles: new Set([k3]), vendus, aPoster: new Set(Object.keys(S.fichesAPoster(n3, { actuelles: new Set([k3]), vendus, cle }))) });
  // ── Vendue ⇒ « à expédier » ; retirée ⇒ plus à poster.
  r.a5Vendue = S.statutEtagere('124', { actuelles, vendus: new Set(['124']), aPoster: ap });
  r.a5Retiree = Object.keys(S.fichesAPoster({ e9: { id: 'e9', numero: '9', origine: 'en-attente', retireeAt: '2026-11-30T10:00:00Z' } }, { cle })).length;
  // ── 50 dossiers identiques × 50 annonces identiques.
  const cinquante = {}; for (let i = 0; i < 50; i++) cinquante['x' + i] = { id: 'x' + i, numero: String(300 + i), origine: 'en-attente', creeAt: '2026-11-30T09:00:00Z', posteAt: '2026-11-30T10:00:00Z', titre: 'Adidas Samba OG blanche 41', marque: 'Adidas', empreintes: [hex(42)] };
  const ouv = E.fichesOuvertes(cinquante);
  let relies = 0, proposes = 0, nNeuves = 0;
  for (let i = 0; i < 50; i++) {
    const idn = E.identiteEnAttente({ itemId: String(5200000000 + i), lecture: { etat: 'rien' }, ouvertes: ouv, cle });
    const cand = E.candidatsEnAttente({ cible: { creeMs: Date.parse('2026-11-30T10:05:00Z'), uid: '111', marqueArticle: 'Adidas', empreintes: [hex(42)] }, ouvertes: ouv });
    const d = E.decisionEnAttente({ identite: idn, candidats: cand, ouvertes: ouv, cle });
    if (d.action === 'relier') relies++; if (d.action === 'attendre' || d.candidats) proposes++; else if (d.action === 'aucune') nNeuves++;
  }
  r.a6Relies = relies; r.a6Proposes = proposes; r.a6Neuves = nNeuves;
  r.a6APoster = Object.keys(S.fichesAPoster(cinquante, { actuelles: new Set(), vendus, cle })).length;
  const une = E.identiteEnAttente({ itemId: '5200000099', lecture: { etat: 'lu', cle: '317' }, ouvertes: ouv, cle });
  r.a6Une = une && une.fiche ? une.fiche.numero : null;
  const deux = E.identiteEnAttente({ itemId: '5200000098', lecture: { etat: 'lu', cle: '317' }, ouvertes: ouv, enDouble: new Set(['317']), cle });
  r.a6Deux = deux && deux.fiche ? deux.fiche.numero : null;
  // ── Les nombres et le filtre.
  const lignes = [{ statut: 'enligne' }, { statut: 'enligne' }, { statut: 'aposter' }, { statut: 'vendue' }, { statut: null }];
  r.a7 = JSON.stringify(S.compterStatuts(lignes)) + '|' + S.garderStatut(lignes, 'aposter').length + '|' + S.garderStatut(lignes, 'tout').length;
  console.log(JSON.stringify(r));`;

let r = null;
try { r = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8' }).trim().split('\n').pop()); } catch (e) { r = { erreur: String(e.message || e).slice(0, 400) }; }
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? '✅ ' : '❌ ') + m + (c ? '' : ' — ' + JSON.stringify(d))); };
dit(r.a1Classe === 'aposter' && r.a1Statut === 'aposter', 'A1 rangé avant publication ⇒ « à poster » (ni plus en ligne, ni pas su)', r);
dit(r.a2Decision === 'relier:124:reference' && r.a2Statut === 'enligne' && r.a2Classe === 'actuelle' && r.a2Slots && r.a2Numero === '124', 'A2 Vinted, « Réf. VRM-124 » lue ⇒ relié seul, « en ligne », même case, même N°', r);
dit(r.a3Props === 'leboncoin:2900000001' && r.a3Avant === 'aposter' && r.a3Apres === 'enligne', 'A3 Leboncoin, photo seule ⇒ proposition, toujours « à poster » ; après SON « Oui » ⇒ en ligne', r);
dit(r.a4 === 'enligne', 'A4 eBay, SKU VRM-126 ⇒ en ligne', r);
dit(r.a5Vendue === 'vendue' && r.a5Retiree === 0, 'A5 vendue ⇒ « à expédier » ; retirée ⇒ plus à poster', r);
dit(r.a6Relies === 0 && r.a6Proposes === 0 && r.a6Neuves === 50 && r.a6APoster === 50 && r.a6Une === '317' && r.a6Deux === null, 'A6 50 dossiers identiques × 50 annonces : 0 relié, 0 question (N° neuf à chaque annonce), 50 à poster ; une référence ⇒ celui-là ; en double ⇒ aucun', r);
dit(r.a7 === '{"tout":5,"enligne":2,"aposter":1,"vendue":1}|1|5', 'A7 nombres par statut et filtre', r);
// A8 : lu dans le code (commentaires retirés) — une photo préparée (dataURL) n'est jamais une identité de fichier au Stock.
const sansCom = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
const stock = sansCom(fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Stock.jsx'), 'utf8'));
dit(/photoKeyStock = \(p\) => \(\/\^data:\/i\.test/.test(stock) && /clePhoto: photoKeyStock/.test(stock), 'A8 deux dossiers à la même photo restent DEUX articles (aucune réunion par photo préparée)', null);
console.log(ko ? `\n${ko} rouge(s)${MUT ? ' (mutation ' + MUT + ')' : ''}` : '\naudit-etagere-a-poster : tout est vert');
process.exit(ko ? 1 : 0);
