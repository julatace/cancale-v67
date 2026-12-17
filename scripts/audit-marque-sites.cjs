#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
//  LA MARQUE DE LEBONCOIN ET DE VESTIAIRE, CHAMP À PART (17 déc., extension 5.677.0, `marquesites`)
// ═══════════════════════════════════════════════════════════════════════════
//  Julien : « pour toutes les statistiques … tu prends absolument tous les sites ». Les statistiques lisent la marque
//  du CHAMP du site, jamais du titre (lot stats-tous-sites). L'extension range donc :
//    · Vestiaire : `marque` = `brandName` de la vente (vc-inject.js), gardée par `rangerVcVentesMaintenant` ;
//    · Leboncoin : `marque` = l'attribut `brand` de l'annonce (`marqueAttributLbc`), gardée à la capture suivante
//      qui ne la porte pas (« un champ vide ne remplace jamais un plein »).
//  Les fonctions sont EXÉCUTÉES (extraites du vrai background.js) ; `--src <dossier>` lance l'audit sur une autre copie
//  de l'extension (la preuve sur le code d'avant, §6.1). Aucune donnée réelle.
// ═══════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
const EXT = iSrc >= 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..', 'vinted-sync-extension');
const muet = !!process.env.AUDIT_MUET;
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!muet) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 200) : '')); };
const lire = (f) => { try { return fs.readFileSync(path.join(EXT, f), 'utf8'); } catch (_) { return ''; } };

// Une fonction de premier niveau du fichier, par son nom (corps jusqu'à l'accolade qui la ferme).
function extraire(src, nom) {
  const i = src.indexOf('function ' + nom + '(');
  if (i < 0) return null;
  let p = src.indexOf('{', i), n = 0;
  for (let j = p; j < src.length; j++) { if (src[j] === '{') n++; else if (src[j] === '}') { n--; if (!n) return src.slice(i, j + 1); } }
  return null;
}

function main() {
  console.log(`Audit marque-sites — ${EXT}`);
  const bg = lire('background.js'), vc = lire('vc-inject.js');
  const f1 = extraire(bg, 'marqueLueSite'), f2 = extraire(bg, 'marqueAttributLbc');
  let F = null;
  try { F = (f1 && f2) ? new Function(f1 + '\n' + f2 + '\nreturn { marqueLueSite, marqueAttributLbc };')() : null; } catch (e) { F = null; }
  dit(!!F, 'les deux règles existent dans background.js');
  if (F) {
    dit(F.marqueAttributLbc({ subject: 'Nike Dunk Low', attributes: [{ key: 'shoe_size', value: '42' }, { key: 'brand', value: 'adidas', value_label: 'Adidas' }] }) === 'Adidas', 'Leboncoin : l’attribut `brand` (son libellé)');
    dit(F.marqueAttributLbc({ subject: 'Nike Dunk Low', attributes: [{ key: 'shoe_size', value: '42' }] }) === '', 'Leboncoin : sans attribut `brand` ⇒ rien, jamais « Nike » du titre');
    dit(F.marqueAttributLbc({ attributes: [{ key: 'brand', value: 'asics' }] }) === 'asics', 'Leboncoin : la valeur quand le libellé manque');
    dit(F.marqueLueSite('<b>x</b>') === '' && F.marqueLueSite('x'.repeat(61)) === '' && F.marqueLueSite('  New   Balance ') === 'New Balance', 'un nom court et propre, sinon rien');
  }
  dit(/const marqueVc = typeof e\.brandName === 'string'/.test(vc) && /\.\.\.\(marqueVc \? \{ marque: marqueVc \} : \{\}\)/.test(vc), 'Vestiaire : la vente porte `marque` = `brandName`, à part du titre');
  dit(/\{ marque: marqueLueSite\(x\.marque\) \|\| marqueLueSite\(prev\.marque\) \}/.test(bg), 'Vestiaire : la marque rangée dans `vc_ventes`, gardée à la relecture suivante');
  dit(/\.\.\.\(marqueAttributLbc\(node\) \? \{ marque: marqueAttributLbc\(node\) \} : \{\}\)/.test(bg), 'Leboncoin : l’annonce capturée porte `marque`');
  dit(/'category','marque'\]\)if\(_vide\(l\[k\]\)&&!_vide\(ancien\[k\]\)\)n\[k\]=ancien\[k\]/.test(bg), 'Leboncoin : une capture sans marque ne l’efface pas');
  dit(/if \(mq\) _marquesLbc\[k\] = mq;/.test(bg) && /items: merged, marques: _marquesLbc,/.test(bg), 'Leboncoin : la carte `marques` de `lbc_listings` (lue seule par l’app)');
  console.log(`\n${ok} verts, ${ko} rouges`);
  if (iSrc < 0 && !muet) prouver();
  process.exit(ko ? 1 : 0);
}

function prouver() {
  console.log('\nmutations (chacune doit rougir)');
  const MUTS = [
    ['Leboncoin : la marque du titre', 'background.js', "return a ? marqueLueSite(typeof a.value_label === 'string' && a.value_label ? a.value_label : a.value) : '';", "return a ? marqueLueSite(typeof a.value_label === 'string' && a.value_label ? a.value_label : a.value) : String(ad.subject || '').split(' ')[0];"],
    ['Vestiaire : marque oubliée au rangement', 'background.js', "...(marqueLueSite(x.marque) || marqueLueSite(prev.marque) ? { marque: marqueLueSite(x.marque) || marqueLueSite(prev.marque) } : {}),", ''],
    ['Leboncoin : une capture vide efface la marque', 'background.js', "'category','marque'])", "'category'])"],
    ['Leboncoin : carte des marques pas écrite', 'background.js', 'items: merged, marques: _marquesLbc,', 'items: merged,'],
  ];
  let rouges = 0;
  for (const [nom, f, avant, apres] of MUTS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'marque-sites-'));
    for (const g of ['background.js', 'vc-inject.js']) fs.copyFileSync(path.join(EXT, g), path.join(tmp, g));
    const p = path.join(tmp, f), orig = fs.readFileSync(p, 'utf8'), mute = orig.replace(avant, apres);
    let rouge = false;
    if (mute !== orig) { fs.writeFileSync(p, mute); try { execFileSync(process.execPath, [__filename, '--src', tmp], { env: { ...process.env, AUDIT_MUET: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; } }
    fs.rmSync(tmp, { recursive: true, force: true });
    if (rouge) rouges++;
    dit(rouge, `mutation « ${nom} » ⇒ rouge`);
  }
  console.log(`  ${rouges}/${MUTS.length} mutations rouges`);
}

main();
