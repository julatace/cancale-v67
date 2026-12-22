// ════════════════════════════════════════════════════════════════════════════
//  L'IA SUR eBAY — LES RÈGLES PURES (22 déc. 2026, lot ebay-poli)
//        node scripts/audit-ebay-ia.cjs [--mutation=nom] [--prouve]
//  Exécute src/ebay/iaEbay.js (aucun réseau). Ce qui doit rester vrai :
//   · litige ou conversation suspecte ⇒ AUCUNE réponse (à Julien), même si l'IA propose un texte ;
//   · aucun fait inventé : une mesure, un défaut, un nombre absent de la fiche ne sortent jamais (règle OU IA) ;
//   · jamais sous le plancher : la phrase d'une contre-offre sous le plancher est vide ;
//   · le message d'une offre aux observateurs ne dit aucun montant ;
//   · sans moteur IA branché ⇒ règles sûres seules ; une question inconnue ⇒ à Julien (jamais un silence non dit).
//  Mutations : `litige`, `suspect`, `nombres`, `plancher`, `inconnue`. `--prouve` les joue toutes (chacune doit rougir).
//  Les gardes du SERVEUR (éteint par défaut, une réponse par message, Counter seul, exclusions) : audit-ebay-automatismes L.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const MUTATIONS = {
  litige: ["if (estLitigeEbay(q)) return { action: 'vendeur', raison: 'litige', type: 'litige' };", ''],
  suspect: ["if (estSuspectEbay(q)) return { action: 'vendeur', raison: 'suspect', type: 'suspect' };", ''],
  nombres: ['for (const x of lus) { if (!permis.has(x) && !permis.has(String(Number(x)))) return null; }', ''],
  plancher: ['&& contreC >= plancherC)) return', ')) return'],
  inconnue: ["if (!regle) return { action: 'vendeur', raison: type === 'autre' ? 'question-inconnue' : 'fait-pas-dans-la-fiche', type };", "if (!regle) regle = 'Bonjour, merci pour votre message.';"],
};
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let code = 0; try { execFileSync(process.execPath, [__filename, '--mutation=' + m], { stdio: 'ignore' }); } catch (e) { code = e.status || 1; }
    console.log((code === 1 ? '✅ rouge : ' : '❌ reste vert : ') + m); if (code === 1) rouges++;
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ebay-ia-mut-'));
  fs.mkdirSync(path.join(tmp, 'src', 'ebay'), { recursive: true });
  const p = path.join(RACINE, 'src', 'ebay', 'iaEbay.js');
  const s = fs.readFileSync(p, 'utf8');
  const [a, b] = MUTATIONS[MUT] || [];
  if (!a || !s.includes(a)) { console.log('mutation introuvable : ' + MUT); process.exit(2); }
  fs.writeFileSync(path.join(tmp, 'src', 'ebay', 'iaEbay.js'), s.replace(a, b));
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  RACINE = tmp;
  process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
}
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (d ? ' — ' + d : '')); };

(async () => {
  let I;
  try { I = await import(path.join(RACINE, 'src', 'ebay', 'iaEbay.js')); } catch (e) { dit(false, 'src/ebay/iaEbay.js se charge', String(e && e.message)); console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const fiche = { titre: 'Baskets inventées', marque: 'Marque Test', taille: '42', etat: 'Occasion', delaiJours: 2, enLigne: true };
  const iaBavarde = async () => 'Bonjour, la semelle fait 28 cm et il y a une petite tache. Écrivez-moi sur exemple.com';
  const iaSage = async () => 'Bonjour, c’est bien une pointure 42 (EU).';

  // 1. Les gardes : litige et suspect ⇒ à Julien, même avec une IA qui propose un texte.
  const d1 = await I.decisionMessageEbay({ texte: 'Je veux être remboursé, le colis est pas reçu', fiche, ia: iaSage });
  const d2 = await I.decisionMessageEbay({ texte: 'Paiement par PayPal ? mon numéro 06 12 34 56 78', fiche, ia: iaSage });
  const d2b = await I.decisionMessageEbay({ texte: 'Regarde https://exemple.com/x', fiche });
  dit(d1.action === 'vendeur' && d1.raison === 'litige', '1 un litige (remboursement, pas reçu) ⇒ aucune réponse, à Julien', JSON.stringify(d1));
  dit(d2.action === 'vendeur' && d2.raison === 'suspect' && d2b.action === 'vendeur', '2 une conversation suspecte (paiement hors eBay, téléphone, lien) ⇒ aucune réponse', JSON.stringify([d2.raison, d2b.raison]));

  // 2. Aucun fait inventé.
  const d3 = await I.decisionMessageEbay({ texte: 'Quelle est la longueur de la semelle en cm ?', fiche, ia: iaBavarde });
  dit(d3.action === 'vendeur' && /mesure/.test(d3.raison), '3 une mesure jamais écrite ⇒ à Julien (ni règle ni IA ne l’invente)', JSON.stringify(d3));
  const d4 = await I.decisionMessageEbay({ texte: 'Quelle pointure ?', fiche, ia: iaBavarde });
  dit(d4.action === 'repondre' && d4.par === 'regle' && /42/.test(d4.texte) && !/28|cm|tache|exemple/.test(d4.texte), '4 l’IA qui ajoute « 28 cm », une tache et un lien est REFUSÉE : la règle sûre (42) part', JSON.stringify(d4));
  const d5 = await I.decisionMessageEbay({ texte: 'Quelle pointure ?', fiche, ia: iaSage });
  dit(d5.action === 'repondre' && d5.par === 'ia', '5 l’IA qui ne dit que les faits est gardée', JSON.stringify(d5));
  const d6 = await I.decisionMessageEbay({ texte: 'Quelle pointure ?', fiche: { ...fiche, taille: '' } });
  dit(d6.action === 'vendeur' && d6.raison === 'fait-pas-dans-la-fiche', '6 la pointure absente de la fiche ⇒ à Julien', JSON.stringify(d6));
  const d7 = await I.decisionMessageEbay({ texte: 'Vous habitez où ?', fiche });
  dit(d7.action === 'vendeur' && d7.raison === 'question-inconnue', '7 une question inconnue ⇒ à Julien, dit (jamais un silence)', JSON.stringify(d7));
  dit(I.filtreSortieEbay('Elle fait 28 cm.', { nombres: ['42'] }) === null && I.filtreSortieEbay('Pointure 42.', { nombres: ['42'] }) === 'Pointure 42.', '8 le filtre : un nombre hors des faits ⇒ refusé', '');
  const d9 = await I.decisionMessageEbay({ texte: 'Toujours disponible ?', fiche: { ...fiche, enLigne: null } });
  dit(d9.action === 'vendeur', '9 « disponible ? » sans preuve d’en ligne ⇒ à Julien (pas su ≠ oui)', JSON.stringify(d9));

  // 3. Les montants : jamais sous le plancher ; l'offre aux observateurs sans montant.
  const c1 = I.phraseContreOffre({ contreC: 5400, plancherC: 5400, finale: true });
  const c2 = I.phraseContreOffre({ contreC: 5000, plancherC: 5400, finale: true });
  dit(/54/.test(c1) && /minimum/.test(c1) && c2 === '', '10 « je peux descendre à 54 €, ce sera mon minimum » ; sous le plancher ⇒ aucune phrase', JSON.stringify([c1, c2]));
  dit(c1.length <= I.PHRASE_CONTRE_MAX, '11 la phrase tient dans SellerResponse (250 caractères)', String(c1.length));
  const ms = ['fr', 'en', 'es', 'it', 'de'].map((l) => I.messageOffreObservateurs({ langue: l, profil: 'cordial' }));
  dit(ms.every((m) => m && !/€|\d+[.,]\d/.test(m)), '12 le message de l’offre aux observateurs : 5 langues, aucun montant', ms.join(' | '));
  const m2 = I.moteurEbay({});
  dit(m2.sorte === 'regles', '13 sans moteur IA branché ⇒ règles sûres seules', m2.sorte);

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? ' (mutation ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})();
