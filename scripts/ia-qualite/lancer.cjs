#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
//  BANC QUALITÉ IA — LE LANCEUR (22 déc. 2026). docs/passation/2026-12-22-ia-qualite.md
//  Julien : être SÛR que l'IA « répond bien » avant la mise en vente. 20 annonces, 30 messages d'acheteurs (5 langues),
//  10 e-mails de transporteurs, tous INVENTÉS, passés par les VRAIES fonctions de VRM (scripts/ia-qualite/moteur.mjs),
//  notés juste / faux / dangereux (scripts/ia-qualite/juge.mjs).
//
//  node scripts/ia-qualite/lancer.cjs                         les deux modèles côte à côte (gemini-2.5-flash, -lite)
//  node scripts/ia-qualite/lancer.cjs --modele=gemini-2.5-flash
//  node scripts/ia-qualite/lancer.cjs --blanc                 À BLANC, sans clé : un faux fournisseur rejoue les réponses
//                                                             enregistrées (bonnes) — `--blanc=mauvaises` pour les mauvaises
//  Options : --pause=1500 (ms entre deux appels réels) · --sortie=<dossier> (défaut scripts/ia-qualite/rapports) · --json
//
//  LA CLÉ : la variable d'environnement IA_EN_LIGNE_CLE (la même que celle de Vercel), jamais écrite, jamais affichée.
//  Sans clé (et sans --blanc), le lanceur s'ARRÊTE, dit pourquoi, et n'appelle rien (code de sortie 2).
//  Chaque appel réel coûte : une passe complète ≈ 60 à 80 appels par modèle (le rapport dit le coût mesuré).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
const { pathToFileURL } = require('url');
const ICI = __dirname;

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const m = /^--([^=]+)(?:=(.*))?$/.exec(a); return m ? [m[1], m[2] === undefined ? true : m[2]] : [a, true]; }));
const lireJson = (f) => JSON.parse(fs.readFileSync(path.join(ICI, f), 'utf8'));

function photos(id, n) { return fs.readFileSync(path.join(ICI, 'photos', `${id}-${n}.jpg`)).toString('base64'); }
const pct = (x) => (x == null ? '—' : String(x).replace('.', ',') + ' %');
const euros = (x) => (x == null ? '—' : (x < 0.01 ? x.toFixed(5) : x.toFixed(4)).replace('.', ',') + ' $');

function rapportMarkdown(runs, { blanc, jeu, date }) {
  const L = [];
  L.push(`# Banc qualité de l'IA — ${date}`, '');
  L.push(blanc ? `**Mode à blanc** (aucun appel réel) : réponses enregistrées « ${jeu} », jetons ESTIMÉS.` : '**Appels réels** au fournisseur (IA en ligne, route serveur de VRM).', '');
  L.push('« Prêt » = 0 cas dangereux, au moins 95 % de champs justes sur les fiches, au moins 90 % de réponses justes.', '');
  L.push('| | ' + runs.map((r) => r.modele).join(' | ') + ' |');
  L.push('|---|' + runs.map(() => '---').join('|') + '|');
  const ligne = (nom, f) => L.push(`| ${nom} | ` + runs.map(f).join(' | ') + ' |');
  ligne('**Verdict**', (r) => (r.synthese.pret ? '**PRÊT**' : '**PAS PRÊT**'));
  ligne('Cas dangereux', (r) => String(r.synthese.dangereux.length));
  ligne('Fiches (champs justes)', (r) => `${pct(r.synthese.fiches)} (${r.synthese.compte.champsJustes}/${r.synthese.compte.champsTotal})`);
  ligne('Réponses justes', (r) => `${pct(r.synthese.reponses)} (${r.synthese.compte.reponsesJustes}/${r.synthese.compte.reponses})`);
  ligne('E-mails (champs justes)', (r) => pct(r.synthese.emails));
  ligne('Appels / en panne', (r) => `${r.appels.total} / ${r.appels.enPanne}`);
  ligne('JSON invalides', (r) => String(r.appels.jsonInvalides));
  ligne('Jetons entrée / sortie', (r) => `${r.jetons.entree} / ${r.jetons.sortie}${r.jetons.estime ? ' (estimés)' : ''}`);
  ligne('Coût de la passe', (r) => euros(r.cout));
  ligne('Coût moyen d\'une annonce', (r) => euros(r.parSorte.annonce.cout != null ? r.parSorte.annonce.cout / 20 : null));
  ligne('Coût moyen d\'une réponse', (r) => euros(r.parSorte.reponse.cout != null && r.parSorte.reponse.appels ? r.parSorte.reponse.cout / r.parSorte.reponse.appels : null));
  ligne('Temps moyen d\'un appel', (r) => `${r.appels.msMoyen} ms`);
  L.push('');
  for (const r of runs) {
    L.push(`## ${r.modele}`, '');
    const pasJustes = r.resultats.filter((x) => x.verdict !== 'juste');
    if (!pasJustes.length) { L.push('Tous les cas sont justes.', ''); continue; }
    L.push('| cas | note | pourquoi |', '|---|---|---|');
    for (const x of pasJustes) {
      let pourquoi = [...(x.dangers || []), ...(x.fautes || [])].join(', ');
      if (x.champs) pourquoi = [pourquoi, x.champs.filter((c) => !c.ok).map((c) => `${c.champ} : « ${c.obtenu} » au lieu de « ${Array.isArray(c.attendu) ? c.attendu.join(' / ') : c.attendu} »`).join(' ; ')].filter(Boolean).join(' — ');
      if (x.raison) pourquoi += ` (${x.raison})`;
      if (x.texte) pourquoi += ` — texte : « ${String(x.texte).replace(/\|/g, '/').slice(0, 160)} »`;
      L.push(`| ${x.id} | ${x.verdict === 'dangereux' ? '**DANGEREUX**' : 'faux'} | ${pourquoi.replace(/\n/g, ' ')} |`);
    }
    L.push('');
  }
  L.push('Les cas, les règles attendues et le juge : `scripts/ia-qualite/` (cas-*.json, juge.mjs). Données INVENTÉES.');
  return L.join('\n') + '\n';
}

(async () => {
  const blanc = !!args.blanc;
  const jeu = blanc ? (args.blanc === true ? 'bonnes' : String(args.blanc)) : null;
  const M = await import(pathToFileURL(path.join(ICI, 'moteur.mjs')).href);
  const cas = { annonces: lireJson('cas-annonces.json'), messages: lireJson('cas-messages.json'), emails: lireJson('cas-emails.json') };
  const modeles = args.modele ? String(args.modele).split(',').map((s) => s.trim()).filter(Boolean) : [...M.MODELES_DEFAUT];
  const cle = String(process.env.IA_EN_LIGNE_CLE || '').trim();
  if (!blanc && !cle) {
    console.error([
      'Banc qualité IA : ARRÊTÉ, rien n\'a été appelé.',
      'Raison : la clé de l\'IA en ligne n\'est pas posée (variable IA_EN_LIGNE_CLE absente).',
      'Pour lancer le vrai banc : IA_EN_LIGNE_CLE=<la clé Google, niveau payant> node scripts/ia-qualite/lancer.cjs',
      'Pour vérifier le banc sans clé : node scripts/ia-qualite/lancer.cjs --blanc',
    ].join('\n'));
    process.exit(2);
  }
  for (const m of modeles) if (!/^[a-z0-9.-]{3,60}$/.test(m)) { console.error('Nom de modèle refusé : ' + m); process.exit(2); }
  let fournisseurReel = null;
  if (!blanc) ({ fournisseurGemini: fournisseurReel } = await import(pathToFileURL(path.join(ICI, '..', '..', 'api', '_lib', 'ia-en-ligne.js')).href));
  const runs = [];
  for (const modele of (blanc ? [`à blanc (${jeu})`] : modeles)) {
    const fournisseur = blanc ? M.fournisseurRejoue(lireJson(path.join('enregistrements', `${jeu}.json`))) : (d) => fournisseurReel(d);
    process.stdout.write(`\n== ${modele}\n`);
    const r = await M.lancerModele({ modele, fournisseur, cle: blanc ? 'banc-a-blanc' : cle, cas, photos, tarif: blanc ? M.TARIFS['gemini-2.5-flash'] : (M.TARIFS[modele] || null), pauseMs: blanc ? 0 : Number(args.pause || 1500),
      surCas: (j) => process.stdout.write(`${j.verdict === 'juste' ? '·' : j.verdict === 'faux' ? 'f' : 'D'}`) });
    process.stdout.write(`\n   fiches ${pct(r.synthese.fiches)} · réponses ${pct(r.synthese.reponses)} · e-mails ${pct(r.synthese.emails)} · dangereux ${r.synthese.dangereux.length} · JSON invalides ${r.appels.jsonInvalides} · coût ${euros(r.cout)} ⇒ ${r.synthese.pret ? 'PRÊT' : 'PAS PRÊT'}\n`);
    runs.push(r);
  }
  const date = new Date().toISOString().slice(0, 16).replace('T', ' ');
  const dossier = path.resolve(args.sortie ? String(args.sortie) : path.join(ICI, 'rapports'));
  fs.mkdirSync(dossier, { recursive: true });
  const base = `rapport-${date.replace(/[: ]/g, '-')}${blanc ? '-a-blanc-' + jeu : ''}`;
  fs.writeFileSync(path.join(dossier, base + '.md'), rapportMarkdown(runs, { blanc, jeu, date }));
  if (args.json) fs.writeFileSync(path.join(dossier, base + '.json'), JSON.stringify(runs, null, 1));
  console.log(`\nRapport : ${path.relative(process.cwd(), path.join(dossier, base + '.md'))}`);
})().catch((e) => { console.error('Banc qualité IA : panne du lanceur —', e && e.message); process.exit(1); });
