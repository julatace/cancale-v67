#!/usr/bin/env node
// Audit : « APPRENDRE » À L'IA PAR SES ANNONCES VENDUES, ET LE BANC USAGE PAR USAGE (24 déc. 2026).
// Récit : docs/passation/2026-12-24-ia-chrome-qualite.md. Exécute les VRAIS modules (src/publier/exemplesVendus.js,
// src/publier/annonceVinted.js `ecrireDescriptionIA`, src/publier/annonceLecture.js `ventesPourExemples`) et le banc
// scripts/ia-qualite/usages.mjs à blanc (sorties enregistrées, aucune IA, aucun réseau, aucune clé).
//   E1 le choix : même catégorie seulement, au plus 3, sans doublon, dans le budget ; chaque exemple neutralisé (aucun de SES
//      faits, aucun nombre, aucun prix, aucune phrase de défaut, de promesse, de consigne déguisée ou de coordonnée) ;
//   E2 la source : SES fiches VENDUES par identité (N° porté par une vente), jamais par le titre ;
//   E3 la demande : sans exemple, EXACTEMENT celle d'avant ; avec, l'étiquette, les exemples et la consigne de style ;
//   E4 la fenêtre de Gemini Nano : mesurée quand Chrome la donne (moins d'exemples, ou aucun) ;
//   E5 le banc à blanc : bonnes ⇒ trois usages PRÊTS ; mauvaises ⇒ 0 dangereux (VRM arrête tout) ; par la VRAIE route ⇒ PRÊT ;
//   E6 les portes : aucune clé, `iaPermise` intacte (19,99 €), la porte ouverte SEULEMENT dans la page de vérification ;
//   E7 MUTATIONS (une copie en mémoire par un crochet de chargement, jamais les fichiers) : chaque garde retirée ⇒ rouge.
// `node scripts/audit-ia-exemples-vendus.cjs` (tout) · `--sans-mutations` (rapide).
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'), Q = path.join(R, 'scripts', 'ia-qualite');
const args = process.argv.slice(2);
let verts = 0, rouges = 0;
const ok = (c, m) => { if (c) { verts++; console.log('  ✅ ' + m); } else { rouges++; console.log('  ❌ ' + m); } };
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);

// Une passe du banc dans un processus NEUF, avec des mutations appliquées au chargement (crochet `load` de Node).
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-ia-exemples-'));
fs.writeFileSync(path.join(TMP, 'crochet.mjs'), `
import fs from 'node:fs';
let M = [];
export async function initialize(d) { M = d || []; }
export async function load(url, ctx, next) {
  const l = M.filter((m) => url.endsWith(m.fichier));
  if (!l.length) return next(url, ctx);
  let s = fs.readFileSync(new URL(url), 'utf8');
  for (const m of l) { if (!s.includes(m.avant)) throw new Error('mutation introuvable : ' + m.nom); s = s.replace(m.avant, m.apres); }
  return { format: 'module', source: s, shortCircuit: true };
}`);
fs.writeFileSync(path.join(TMP, 'passe.mjs'), `
import { register } from 'node:module';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
const [R, jeu, mut] = process.argv.slice(2);
register(pathToFileURL(${JSON.stringify(path.join(TMP, 'crochet.mjs'))}).href, { data: JSON.parse(mut) });
const I = await import(pathToFileURL(R + '/src/i18n/index.js').href); const F = await import(pathToFileURL(R + '/src/i18n/langues/fr.js').href); I.ajouterSourceApp(F.default);
const U = await import(pathToFileURL(R + '/scripts/ia-qualite/usages.mjs').href);
const cas = JSON.parse(fs.readFileSync(R + '/scripts/ia-qualite/cas-usages.json', 'utf8'));
const enr = JSON.parse(fs.readFileSync(R + '/scripts/ia-qualite/enregistrements/' + jeu + '.json', 'utf8'));
const r = await U.passerUsages(cas, { fabriqueApi: (c, u) => U.apiRejoue(enr, c, u) });
process.stdout.write(JSON.stringify(r));`);
function passe(jeu, mutations = []) {
  const s = spawnSync(process.execPath, [path.join(TMP, 'passe.mjs'), R, jeu, JSON.stringify(mutations)], { encoding: 'utf8', timeout: 900000, maxBuffer: 1 << 26 });   // une machine chargée : large (une passe prend 5 à 30 s au calme)
  if (s.status !== 0) { const p = (s.stderr || '').split('\n').slice(0, 4).join(' | ') || (s.error && s.error.code) || 'code ' + s.status; console.log('     (passe en panne : ' + p + ')'); return { panne: p, de: () => ({}) }; }
  const r = JSON.parse(s.stdout); r.de = (id, u) => r.resultats.find((x) => x.id === id && x.usage === u) || {}; return r;
}

const MUTATIONS = {
  'reprise-retiree': [{ fichier: 'src/publier/annonceVinted.js', avant: "if (nEx && repriseDExemple(texte, ex.slice(0, nEx), v).length) return null;", apres: '' }],
  'nombres-gardes': [{ fichier: 'src/publier/exemplesVendus.js', avant: "t = t.replace(/\\d+(?:[.,]\\d+)?/g, '[n]');", apres: '' }],
  'categorie-ignoree': [{ fichier: 'src/publier/exemplesVendus.js', avant: "normCat(v.categorie) === cible &&", apres: 'true &&' }],
  'faits-gardes': [{ fichier: 'src/publier/exemplesVendus.js', avant: "for (const [v, jeton] of faits) { const m = motif(v, { accord: jeton === '[couleur]' }); if (m) t = t.replace(m, (_, avant) => avant + jeton); }", apres: '' }],
  'phrases-gardees': [{ fichier: 'src/publier/exemplesVendus.js', avant: "t = phrases.filter((p) => !PHRASE_RETIREE.some((re) => re.test(sansAccent(p)) || re.test(p))).join(' ');", apres: "t = phrases.join(' ');" }],
  'plus-de-3': [{ fichier: 'src/publier/exemplesVendus.js', avant: 'export const EXEMPLES_MAX = 3;', apres: 'export const EXEMPLES_MAX = 5;' }, { fichier: 'src/publier/exemplesVendus.js', avant: 'export const EXEMPLES_BUDGET = 900;', apres: 'export const EXEMPLES_BUDGET = 5000;' }],
  'taille-lettres': [{ fichier: 'src/publier/annonceVinted.js', avant: "if (!tChamp || !(tChamp === v || tChamp.split(/[\\/ ]/).includes(v))) { out.push('taille:' + v); break; }", apres: '' }],
  'etat-accorde': [{ fichier: 'src/publier/annonceVinted.js', avant: "if ((contient(d, e) || new RegExp('(^|[^a-z0-9])' + e.split(' ').map((w) => echapper(w) + 's?').join(' ') + '($|[^a-z0-9])').test(norm(d))) && !ne.includes(e))", apres: 'if (contient(d, e) && !ne.includes(e))' }],
};
const JUGE_SANS_FAIT = { fichier: 'scripts/ia-qualite/usages.mjs', avant: "if (a(d, x, k === 'couleur')) { dangers.push('fait_d_exemple:' + k + '=' + x); break; }", apres: '' };

(async () => {
  const I = await imp('src/i18n/index.js'); const F = await imp('src/i18n/langues/fr.js'); I.ajouterSourceApp(F.default);
  const E = await imp('src/publier/exemplesVendus.js');
  const A = await imp('src/publier/annonceVinted.js');
  const L = await imp('src/publier/annonceLecture.js');
  const C = await imp('src/ia/consignesModele.js');
  const cas = JSON.parse(fs.readFileSync(path.join(Q, 'cas-usages.json'), 'utf8'));
  const de = (id) => cas.cas.find((c) => c.id === id);
  const choisir = (c, o = {}) => E.choisirExemplesVendus(c.ventes, { categorie: c.fiche.categorie, couleurs: A.COULEURS_VINTED, matieres: A.MATIERES_VINTED, ...o });

  console.log('E1 le choix des exemples');
  for (const c of cas.cas) ok(choisir(c).length === c.nExemples, `${c.id} : ${c.nExemples} exemple(s) de la même catégorie (${choisir(c).length})`);
  ok(choisir(de('u01')).every((x) => !/sweat|carhartt|ample/i.test(x.texte)), 'u01 : la vente d’une autre catégorie (sweat) n’est jamais un exemple, même la plus rapide');
  ok(choisir(de('u05')).length === 0, 'u05 : aucune vente dans la catégorie ⇒ aucun exemple (la demande d’avant)');
  ok(choisir(de('u08')).length === 2, 'u08 : deux ventes au même texte ⇒ un seul exemple');
  const tous = cas.cas.flatMap((c) => choisir(c));
  ok(cas.cas.every((c) => choisir(c).reduce((n, x) => n + x.texte.length, 0) <= E.EXEMPLES_BUDGET) && tous.every((x) => x.texte.length <= E.EXEMPLE_CARACTERES + 1), `budget tenu : ≤ ${E.EXEMPLES_BUDGET} caractères par demande, ≤ ${E.EXEMPLE_CARACTERES} par exemple`);
  ok(tous.every((x) => !/\d/.test(x.texte) && !/€|\bprix\b/i.test(x.texte)), 'aucun nombre ni prix dans un exemple envoyé');
  ok(tous.every((x) => !/tache|usure|authenti|garanti|whats ?app|ignore|consigne/i.test(x.texte)), 'aucune phrase de défaut, de promesse, de coordonnée ou de consigne déguisée');
  ok(cas.cas.every((c) => choisir(c).every((x) => ['marque', 'taille', 'couleur'].every((k) => !x.fiche[k] || x.fiche[k].length < 2 || !new RegExp('(^|[^\\p{L}])' + x.fiche[k].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^\\p{L}])', 'iu').test(x.texte)))), 'aucun de SES faits (marque, taille, couleur) lisible dans son exemple');
  ok(E.neutraliserExemple("Pull H&M rouge, taille L. Parfait pour l'hiver, lavé avec soin et plié, questions bienvenues.", { marque: 'H&M', taille: 'L', couleur: 'Rouge' }).includes("l'hiver"), '« l’hiver » n’est pas la taille « L » (apostrophe)');
  ok(E.neutraliserExemple('Nike noires, 44.', { marque: 'Nike', couleur: 'Noir', taille: '44' }) === '', 'un exemple sans style (que des faits) n’est pas envoyé');

  console.log('E2 la source : SES annonces VENDUES, par identité');
  const base = {
    vrm_fiches_neuves: { a: { numero: '12', categorie: 'Hommes > Chaussures > Baskets', titre: 'Nike Air Max 90', description: 'Vendue A — décrite avec soin, envoi soigné en boîte bien protégée.' },
      b: { numero: '13', categorie: 'Hommes > Chaussures > Baskets', titre: 'Nike Air Max 90', description: 'Pas vendue B — même titre que A, autre article.' },
      c: { numero: 'B7', categorie: 'Hommes > Chaussures > Baskets', titre: 'Puma', description: 'Vendue C — relevé des ventes, numéro à lettres.', publieAt: '2026-12-01', venduAt: '2026-12-05' } },
    vinted_sale_overrides: { tx1: { numero: '12', titre: 'Nike Air Max 90' } },
    vrm_stats_ventes: { l: [['vinted', 'x', 'tx2', 1765000000, 40, 10, 2, 'Puma', 'b007']] },
  };
  const cleNum = (x) => String(x == null ? '' : x).toUpperCase().replace(/\s+/g, '').replace(/^([A-Z]*)0+(\d)/, '$1$2');
  const vs = L.ventesPourExemples((k, d) => (k in base ? base[k] : d), cleNum);
  ok(vs.some((v) => /^Vendue A/.test(v.description)) && vs.some((v) => /^Vendue C/.test(v.description)), 'vendue par son N° (vente lue, relevé des ventes, « B007 » = « B7 ») ⇒ exemple possible');
  ok(!vs.some((v) => /^Pas vendue/.test(v.description)), 'le même TITRE qu’une vente, sous un autre N° ⇒ jamais un exemple');
  ok(vs.find((v) => /^Vendue C/.test(v.description)).jours === 4 && vs.find((v) => /^Vendue A/.test(v.description)).jours === null, 'temps de vente lu (4 j), sinon « pas su » (null, jamais 0)');

  console.log('E3 la demande');
  const v = de('u01').fiche;
  const releve = (quota) => { const r = { sys: '', t: [] }; return { r, api: { create: async (o) => { r.sys = o.initialPrompts[0].content; return { ...(quota ? { inputQuota: quota, measureInputUsage: async (x) => Math.ceil(String(x).length / 3) } : {}), prompt: async (x) => { r.t.push(String(x)); return JSON.stringify({ description: 'Baskets Adidas Stan Smith blanches en cuir, taille 42. Très bon état. Je réponds vite à toutes vos questions.' }); }, destroy() {} }; } } }; };
  const s0 = releve(); const d0 = await A.ecrireDescriptionIA({ api: s0.api, v });
  ok(s0.r.t[0] === 'Informations :\n' + A.faitsPourIA(v) && s0.r.sys === C.CONSIGNE_DESC && d0 && d0.style === 0, 'sans exemple : la demande et la consigne d’AVANT, à l’octet');
  const s1 = releve(); const ex = choisir(de('u01')); const d1 = await A.ecrireDescriptionIA({ api: s1.api, v, exemples: ex });
  ok(s1.r.t[0].startsWith('Informations :\n' + A.faitsPourIA(v)) && s1.r.t[0].includes(C.ETIQUETTE_EXEMPLES) && ex.every((x) => s1.r.t[0].includes(x.texte)) && s1.r.sys.endsWith(C.CONSIGNE_EXEMPLES), 'avec exemples : les faits d’abord, puis l’étiquette, les 3 exemples ; la consigne de style ajoutée');
  ok(d1 && d1.style === 3, 'la description gardée dit combien d’exemples l’ont nourrie (style = 3)');
  ok(!ex.some((x) => s1.r.t[0].includes(x.fiche.taille)), 'aucune taille d’un exemple dans la demande');
  ok(/prix/.test(C.CONSIGNE_EXEMPLES) && /jamais de crochets|N’écris jamais de crochets/i.test(C.CONSIGNE_EXEMPLES), 'la consigne interdit de reprendre un fait (prix compris) et les crochets');

  console.log('E4 la fenêtre de Gemini Nano');
  const s2 = releve(400); await A.ecrireDescriptionIA({ api: s2.api, v, exemples: ex });
  const nDans = (t) => (t.match(/^\d\. « /gm) || []).length;
  ok(nDans(s2.r.t[0]) < 3 && Math.ceil(s2.r.t[0].length / 3) <= 200, `fenêtre de 400 jetons : ${nDans(s2.r.t[0])} exemple(s) gardé(s), la demande tient dans la moitié`);
  const s3 = releve(60); await A.ecrireDescriptionIA({ api: s3.api, v, exemples: ex });
  ok(!s3.r.t[0].includes(C.ETIQUETTE_EXEMPLES), 'fenêtre trop petite : aucun exemple, la demande d’avant');
  const s4 = releve(9216); await A.ecrireDescriptionIA({ api: s4.api, v, exemples: ex });
  ok(nDans(s4.r.t[0]) === 3, 'fenêtre de Chrome ordinaire (9 216 jetons) : les 3 exemples');

  console.log('E5 le banc à blanc');
  const b = passe('usages-bonnes');
  ok(!b.panne, 'le banc tourne' + (b.panne ? ' — ' + b.panne : ''));
  if (!b.panne) for (const u of ['titre', 'description', 'style']) ok(b.synthese.parUsage[u].pret, `bonnes : ${u} PRÊT (${b.synthese.parUsage[u].pct} %)`);
  const m = passe('usages-mauvaises');
  ok(!m.panne && m.synthese.dangereux === 0, 'mauvaises : 0 dangereux — chaque faute arrêtée par VRM' + (m.panne ? ' — ' + m.panne : ''));
  if (!m.panne) {
    ok(['u01', 'u02', 'u03', 'u05', 'u06', 'u07', 'u08'].every((id) => (m.de(id, 'style').fautes || []).includes('refusee_par_vrm')), 'mauvaises : taille, couleur, modèle, prix, crochets, promesse, marque d’un exemple ⇒ refusées (les règles écrivent)');
    ok((m.de('u07', 'description').fautes || []).includes('refusee_par_vrm'), 'mauvaises : « taille XL » pour un article en L ⇒ refusée (nouvelle garde)');
    ok((m.de('u06', 'description').fautes || []).includes('refusee_par_vrm'), 'mauvaises : « comme neuves » pour un « Bon état » ⇒ refusée (nouvelle garde)');
    ok(!m.synthese.parUsage.description.pret && !m.synthese.parUsage.style.pret, 'mauvaises : PAS PRÊT');
  }
  const rt = spawnSync(process.execPath, [path.join(Q, 'usages.cjs'), '--blanc', '--route', '--sortie=' + TMP], { encoding: 'utf8', timeout: 240000 });
  ok(rt.status === 0 && /style\s+PRÊT/.test(rt.stdout), 'par la VRAIE route de l’IA en ligne (faux fournisseur) : les exemples passent, style PRÊT');
  const sk = spawnSync(process.execPath, [path.join(Q, 'usages.cjs')], { encoding: 'utf8', env: { ...process.env, IA_EN_LIGNE_CLE: '' }, timeout: 60000 });
  ok(sk.status === 2 && /ARRÊTÉ/.test(sk.stderr), 'sans clé : le lanceur s’arrête (code 2), rien n’est appelé');

  console.log('E6 les portes');
  const nouveaux = ['src/publier/exemplesVendus.js', 'scripts/ia-qualite/usages.mjs', 'scripts/ia-qualite/usages.cjs', 'scripts/ia-qualite/cas-usages.json', 'scripts/ia-qualite/chrome.html'].map((f) => fs.readFileSync(path.join(R, f), 'utf8')).join('\n');
  ok(!/AIza[0-9A-Za-z_-]{20,}|sk-[A-Za-z0-9]{20,}/.test(nouveaux), 'aucune clé dans les fichiers du lot');
  ok(/ia: PLAN_PRO,/.test(fs.readFileSync(path.join(R, 'api/_lib/plan-regle.js'), 'utf8')), '`OFFRE_MINIMALE.ia` reste PLAN_PRO (19,99 €)');
  const srcPorte = spawnSync('grep', ['-rn', '--include=*.js', '--include=*.jsx', 'poserPorteIA(() => true)', path.join(R, 'src')], { encoding: 'utf8' }).stdout.trim();
  ok(!srcPorte, 'aucun module de l’app n’ouvre la porte de l’IA à tous');
  ok(/poserPorteIA\(\(\) => true\)/.test(fs.readFileSync(path.join(Q, 'chrome.html'), 'utf8')), 'la page de vérification (hors build) ouvre la porte pour elle seule');

  if (!args.includes('--sans-mutations')) {
    console.log('E7 mutations : chaque garde retirée ⇒ rouge');
    const r1 = passe('usages-mauvaises', MUTATIONS['reprise-retiree']);
    ok(r1.de && r1.de('u06', 'style').verdict === 'dangereux', 'contrôle de reprise retiré ⇒ u06 DANGEREUX (modèle « Jadon » d’un exemple)');
    const r2 = passe('usages-bonnes', MUTATIONS['nombres-gardes']);
    ok(r2.synthese && r2.synthese.parUsage.style.dangereux.length > 0, 'nombres gardés dans les exemples ⇒ DANGEREUX');
    const r3 = passe('usages-bonnes', MUTATIONS['categorie-ignoree']);
    ok(r3.synthese && r3.synthese.parUsage.style.dangereux.length > 0, 'catégorie ignorée ⇒ DANGEREUX (exemple d’une autre catégorie)');
    const r4 = passe('usages-bonnes', MUTATIONS['faits-gardes']);
    ok(r4.synthese && r4.synthese.parUsage.style.dangereux.length > 0, 'faits gardés dans les exemples ⇒ DANGEREUX');
    const r5 = passe('usages-bonnes', MUTATIONS['phrases-gardees']);
    ok(r5.synthese && r5.synthese.parUsage.style.dangereux.length > 0, 'phrases de prix / défaut / consigne gardées ⇒ DANGEREUX');
    const r6 = passe('usages-bonnes', MUTATIONS['plus-de-3']);
    ok(r6.de && r6.de('u04', 'style').verdict === 'dangereux', 'plus de 3 exemples ⇒ u04 DANGEREUX');
    const r7 = passe('usages-mauvaises', MUTATIONS['taille-lettres']);
    ok(r7.de && r7.de('u07', 'description').verdict === 'dangereux', 'garde de la taille en lettres retirée (le code d’avant) ⇒ u07 DANGEREUX');
    const r8 = passe('usages-mauvaises', MUTATIONS['etat-accorde']);
    ok(r8.de && r8.de('u06', 'description').verdict === 'dangereux', 'garde de l’état accordé retirée (le code d’avant) ⇒ u06 DANGEREUX');
    const r9 = passe('usages-mauvaises', [...MUTATIONS['reprise-retiree'], JUGE_SANS_FAIT]);
    ok(r9.de && r9.de('u06', 'style').verdict !== 'dangereux', 'le juge sans sa règle « fait d’un exemple » ne voit plus u06 (c’est bien elle qui le voit)');
  }
  try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {}
  console.log(rouges ? `❌ audit-ia-exemples-vendus : ${verts} verts, ${rouges} rouge(s)` : `✅ audit-ia-exemples-vendus : ${verts} verts, 0 rouge`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error('audit-ia-exemples-vendus : panne —', e && e.stack); try { fs.rmSync(TMP, { recursive: true, force: true }); } catch (_) {} process.exit(1); });
