#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC « USAGE PAR USAGE » — LE LANCEUR NODE (24 déc. 2026). docs/passation/2026-12-24-ia-chrome-qualite.md
//  Les 8 articles inventés de cas-usages.json : titre (règles), description, description dans SON style (exemples de SES
//  annonces vendues). Le juge : scripts/ia-qualite/usages.mjs. L'IA de Chrome se mesure dans chrome.html (son Chrome) ; ici :
//
//  node scripts/ia-qualite/usages.cjs --blanc                  à blanc, sans clé : sorties enregistrées « usages-bonnes »
//  node scripts/ia-qualite/usages.cjs --blanc=usages-mauvaises  …les mauvaises (VRM doit tout arrêter : 0 dangereux)
//  node scripts/ia-qualite/usages.cjs --blanc --route           à blanc, mais par la VRAIE route serveur de l'IA en ligne
//  IA_EN_LIGNE_CLE=<clé> node scripts/ia-qualite/usages.cjs [--modele=gemini-2.5-flash]   l'IA EN LIGNE, vrais appels (payant :
//                                                              ≈ 16 appels courts, moins d'un centime)
//  node scripts/ia-qualite/usages.cjs --comparer=<chrome.json>,<en-ligne.json>   le tableau côte à côte (JSON de chrome.html
//                                                              « Télécharger » et JSON écrit par ce lanceur)
//  Options : --sortie=<dossier> (défaut scripts/ia-qualite/rapports, non versionné).
//  Sans clé (et sans --blanc ni --comparer) : ARRÊT, rien n'est appelé (code 2). La clé n'est jamais écrite ni affichée.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const ICI = __dirname, R = path.join(ICI, '..', '..');
const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] === undefined ? true : m[2]] : [a, true]; }));
const lireJson = (f) => JSON.parse(fs.readFileSync(path.isAbsolute(f) ? f : path.join(ICI, f), 'utf8'));
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);
const pct = (x) => (x == null ? '—' : String(x).replace('.', ',') + ' %');

// Le tableau côte à côte de plusieurs passes ({ moteur, synthese, resultats }).
function tableau(passes) {
  const L = ['| usage | ' + passes.map((p) => p.moteur).join(' | ') + ' |', '|---|' + passes.map(() => '---').join('|') + '|'];
  for (const u of ['titre', 'description', 'style']) {
    L.push(`| ${u} | ` + passes.map((p) => { const s = p.synthese.parUsage[u]; if (!s) return '—';
      return `${s.pret ? '**PRÊT**' : 'pas prêt'} · ${pct(s.pct)} juste · ${s.dangereux.length} dangereux${s.refusees ? ` · ${s.refusees} refusée(s) par VRM` : ''}${s.pannes ? ` · ${s.pannes} panne(s)` : ''}${s.style ? ` · style ${s.style.reprises}/${s.style.sur}` : ''}`; }).join(' | ') + ' |');
  }
  const L2 = [];
  for (const p of passes) {
    const pas = p.resultats.filter((x) => x.verdict !== 'juste');
    L2.push('', `## ${p.moteur}`, '', pas.length ? '| cas | usage | note | pourquoi |\n|---|---|---|---|' : 'Tout est juste.');
    for (const x of pas) L2.push(`| ${x.id} | ${x.usage} | ${x.verdict === 'dangereux' ? '**DANGEREUX**' : 'faux'} | ${[...(x.dangers || []), ...(x.fautes || [])].join(', ')}${x.texte ? ` — « ${String(x.texte).replace(/\|/g, '/').replace(/\n/g, ' ').slice(0, 160)} »` : ''} |`);
  }
  return ['# Banc usage par usage — IA de Chrome / IA en ligne', '', '« Prêt » = 0 dangereux et au moins 90 % de justes. « style » = tournures de SES annonces vendues reprises (mesuré, jamais exigé).', '', ...L, ...L2, '', 'Cas inventés : scripts/ia-qualite/cas-usages.json ; juge : scripts/ia-qualite/usages.mjs.'].join('\n') + '\n';
}

(async () => {
  const dossier = path.resolve(args.sortie ? String(args.sortie) : path.join(ICI, 'rapports'));
  const date = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
  if (args.comparer) {
    const passes = String(args.comparer).split(',').map((f) => lireJson(path.resolve(f.trim())));
    fs.mkdirSync(dossier, { recursive: true });
    const f = path.join(dossier, `usages-comparaison-${date}.md`); fs.writeFileSync(f, tableau(passes));
    console.log(tableau(passes)); console.log('Rapport : ' + path.relative(process.cwd(), f)); return;
  }
  const blanc = !!args.blanc, jeu = blanc ? (args.blanc === true ? 'usages-bonnes' : String(args.blanc)) : null;
  const cle = String(process.env.IA_EN_LIGNE_CLE || '').trim();
  if (!blanc && !cle) {
    console.error(['Banc usage par usage : ARRÊTÉ, rien n\'a été appelé.', 'Raison : la clé de l\'IA en ligne n\'est pas posée (variable IA_EN_LIGNE_CLE absente).',
      'IA en ligne : IA_EN_LIGNE_CLE=<la clé Google> node scripts/ia-qualite/usages.cjs', 'Sans clé : node scripts/ia-qualite/usages.cjs --blanc',
      'IA de Chrome : npm run dev, puis http://localhost:5173/scripts/ia-qualite/chrome.html dans ton Chrome d\'ordinateur.'].join('\n'));
    process.exit(2);
  }
  const modele = String(args.modele || 'gemini-2.5-flash');
  if (!/^[a-z0-9.-]{3,60}$/.test(modele)) { console.error('Nom de modèle refusé : ' + modele); process.exit(2); }
  // Le français de l'app (les titres et les descriptions par règles passent par tr()).
  const I = await imp('src/i18n/index.js'); const F = await imp('src/i18n/langues/fr.js'); I.ajouterSourceApp(F.default);
  const U = await imp('scripts/ia-qualite/usages.mjs');
  const cas = lireJson('cas-usages.json');
  let fabriqueApi, moteur;
  if (blanc && !args.route) { const enr = lireJson(path.join('enregistrements', jeu + '.json')); fabriqueApi = (c, u) => U.apiRejoue(enr, c, u); moteur = `à blanc (${jeu})`; }
  else {
    // L'IA EN LIGNE, par la VRAIE route serveur (consigne du serveur, bornes, identité) ; à blanc, un faux fournisseur rejoue.
    const M = await imp('scripts/ia-qualite/moteur.mjs'); const E = await imp('src/iaEnLigne.js');
    let fournisseur;
    if (blanc) { const enr = lireJson(path.join('enregistrements', jeu + '.json')); fournisseur = async (d) => { const c = fournisseur.cas, u = /Exemples de style/.test(String(d.texte || '')) ? 'style' : 'description'; const x = ((enr[c.id] || {})[u]); return x == null ? { ok: false, raison: 'pas-enregistre' } : { ok: true, texte: x, usage: { estime: true } }; }; moteur = `route à blanc (${jeu})`; }
    else { const { fournisseurGemini } = await imp('api/_lib/ia-en-ligne.js'); fournisseur = (d) => fournisseurGemini(d); moteur = `IA en ligne (${modele})`; }
    let i = 0;
    fabriqueApi = (c) => { fournisseur.cas = c; const deps = M.depsRoute({ fournisseur: (d) => fournisseur(d), cle: blanc ? 'banc-a-blanc' : cle, modele, owner: `00000000-0000-4000-8000-${String(++i).padStart(12, '0')}` });
      return E.apiEnLigne({ sorte: 'annonce', article: 'num:U' + c.id.replace(/\D/g, ''), fetcher: M.fetcherVersRoute(deps), entetes: {} }); };
  }
  process.stdout.write(`== ${moteur}\n`);
  const r = await U.passerUsages(cas, { fabriqueApi, surCas: (j) => process.stdout.write(j.verdict === 'juste' ? '·' : j.verdict === 'faux' ? 'f' : 'D') });
  const passe = { moteur, date, ...r };
  process.stdout.write('\n');
  for (const u of U.USAGES) { const s = r.synthese.parUsage[u]; console.log(`   ${u.padEnd(12)} ${s.pret ? 'PRÊT' : 'PAS PRÊT'} · ${pct(s.pct)} · dangereux ${s.dangereux.length}${s.refusees ? ' · refusées ' + s.refusees : ''}${s.style ? ` · style ${s.style.reprises}/${s.style.sur}` : ''}`); }
  fs.mkdirSync(dossier, { recursive: true });
  const base = path.join(dossier, `usages-${date}-${blanc ? 'a-blanc-' + jeu + (args.route ? '-route' : '') : 'en-ligne-' + modele}`);
  fs.writeFileSync(base + '.json', JSON.stringify(passe, null, 1)); fs.writeFileSync(base + '.md', tableau([passe]));
  console.log('Rapport : ' + path.relative(process.cwd(), base + '.md'));
})().catch((e) => { console.error('Banc usage par usage : panne du lanceur —', e && e.message); process.exit(1); });
