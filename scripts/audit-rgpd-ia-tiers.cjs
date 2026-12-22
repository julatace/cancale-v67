#!/usr/bin/env node
// Audit : « LES PAGES LÉGALES DISENT LA VÉRITÉ SUR L'IA ET LES TIERS » (21 déc. 2026, revue sécurité et conformité,
// branche claude/securite-21dec ; conseils #49 / #57 : tiers nommés, usage de l'IA déclaré).
//
//   node scripts/audit-rgpd-ia-tiers.cjs [--racine <dossier>] [--prouve]
//
//   P1  aucun tiers que le CODE n'appelle plus n'est nommé comme destinataire dans la politique de confidentialité
//       ni dans la fiche de l'extension. Photoroom : le détourage serveur est RETIRÉ le 18 déc. (api/ai.js rend 410,
//       audit-photoroom-cle G1) ⇒ « Photoroom » ne peut plus figurer dans une page légale tant que le mot n'existe
//       plus dans src/, api/ ni l'extension (hors identifiants de lignes secrètes exclues de l'export).
//   P2  la politique DÉCLARE où tourne l'IA : la ligne « intelligence artificielle » dit qu'elle tourne dans le
//       navigateur, sur l'appareil, et que rien ne part à un fournisseur d'IA (src/iaNavigateur.js : API Prompt de
//       Chrome, Gemini Nano, sur l'appareil ; CLAUDE.md §2.9, 28 nov. : aucune clé IA, aucune IA serveur).
//   P3  aucune page légale ne nomme un fournisseur d'IA serveur (Anthropic, OpenAI, Mistral…) : il n'y en a aucun.
//
// Juge le TEXTE VISIBLE (balises retirées), jamais une balise. --prouve : rejoue les mutations (chacune doit rougir).

const fs = require('fs');
const os = require('os');
const path = require('path');

const args = process.argv.slice(2);
const iR = args.indexOf('--racine');
const RACINE = iR >= 0 ? path.resolve(args[iR + 1]) : path.resolve(__dirname, '..');
const PROUVE = args.includes('--prouve');

const PAGES = ['public/legal/confidentialite.html', 'public/legal/extension.html'];
const texte = (html) => String(html).replace(/<!--[\s\S]*?-->/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ');
const sansCommentaires = (s) => String(s).replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

function fichiersCode(racine) {
  const out = [];
  const parcourir = (d) => {
    let l = [];
    try { l = fs.readdirSync(d, { withFileTypes: true }); } catch (_) { return; }
    for (const e of l) {
      if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
      const p = path.join(d, e.name);
      if (e.isDirectory()) { if (!/[\\/]i18n[\\/]/.test(p)) parcourir(p); }
      else if (/\.(js|jsx|mjs|cjs)$/.test(e.name) && !/\.min\.js$/.test(e.name)) out.push(p);
    }
  };
  for (const d of ['src', 'api', 'vinted-sync-extension']) parcourir(path.join(racine, d));
  return out;
}

// Un tiers que le code appelle encore : son nom (hors identifiants de lignes secrètes exclues de l'export).
function codeNomme(racine, mot) {
  const PERMIS = /'(?:vrm_)?photoroom_cle'/gi;
  const re = new RegExp(mot, 'i');
  return fichiersCode(racine).filter((f) => re.test(sansCommentaires(fs.readFileSync(f, 'utf8')).replace(PERMIS, '')))
    .map((f) => path.relative(racine, f));
}

function juger(racine) {
  const r = [];
  const dit = (ok, quoi, detail = '') => r.push({ ok: !!ok, quoi, detail });
  const pages = {};
  for (const p of PAGES) {
    const f = path.join(racine, p);
    if (!fs.existsSync(f)) { dit(false, `${p} existe`); continue; }
    pages[p] = texte(fs.readFileSync(f, 'utf8'));
  }
  // P1
  const code = codeNomme(racine, 'photoroom');
  for (const [p, t] of Object.entries(pages)) {
    const nomme = /photoroom/i.test(t);
    dit(!nomme || code.length > 0, `P1 ${p} : ne nomme pas Photoroom (le code ne l'appelle plus)`,
      nomme ? `nommé alors que le code ne l'appelle plus` : code.length ? `le code l'appelle encore : ${code.slice(0, 3).join(', ')}` : '');
  }
  // P2
  const confHtml = fs.existsSync(path.join(racine, PAGES[0])) ? fs.readFileSync(path.join(racine, PAGES[0]), 'utf8') : '';
  const lignesIA = confHtml.split(/<tr[\s>]/i).map(texte).filter((l) => /intelligence artificielle/i.test(l));
  const declare = lignesIA.length > 0 && lignesIA.every((l) => /navigateur/i.test(l) && /(sur ton appareil|sur l[’']appareil)/i.test(l) && /(rien n[’']est envoyé|aucun fournisseur)/i.test(l));
  dit(lignesIA.length > 0, 'P2 la politique a une ligne sur l’intelligence artificielle');
  dit(declare, 'P2 chaque ligne IA dit : dans le navigateur, sur l’appareil, rien envoyé à un fournisseur d’IA',
    lignesIA.map((l) => l.trim().slice(0, 160)).join(' | '));
  // P3
  for (const [p, t] of Object.entries(pages)) {
    const m = /\b(anthropic|openai|chatgpt|mistral ai|claude\.ai|gpt-4|cohere)\b/i.exec(t);
    dit(!m, `P3 ${p} : aucun fournisseur d’IA serveur nommé`, m ? m[0] : '');
  }
  return r;
}

function afficher(res, titre) {
  let ko = 0;
  for (const x of res) { if (!x.ok) ko++; console.log(`  ${x.ok ? '✅' : '❌'} ${x.quoi}${x.detail && !x.ok ? ' — ' + x.detail : ''}`); }
  console.log(`\n${ko ? '❌' : '✅'} ${titre} : ${res.length - ko} ok, ${ko} ko`);
  return ko;
}

if (!PROUVE) {
  process.exit(afficher(juger(RACINE), 'audit-rgpd-ia-tiers') ? 1 : 0);
}

// ── --prouve : chaque mutation doit rougir ──
const MUTATIONS = [
  ['photoroom-revient', 'public/legal/confidentialite.html', (s) => s.replace('</table>', '<tr><td>Photoroom SAS</td><td>Détourage</td><td>Photos</td><td>France</td></tr></table>')],
  ['photoroom-extension', 'public/legal/extension.html', (s) => s.replace('</table>', '<tr><td><b>Photoroom</b></td><td>Photos</td></tr></table>')],
  ['ia-sans-lieu', 'public/legal/confidentialite.html', (s) => s.replace(/(intelligence artificielle)[^<]*/i, '$1, uniquement si tu les actives')],
  ['ia-fournisseur', 'public/legal/confidentialite.html', (s) => s.replace('</table>', '<tr><td>Anthropic PBC</td><td>IA</td><td>Messages</td><td>États-Unis</td></tr></table>')],
];
let rouges = 0;
const base = afficher(juger(RACINE), 'état réel');
for (const [nom, fichier, muter] of MUTATIONS) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rgpd-ia-'));
  for (const d of ['public/legal']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
  for (const d of ['src', 'api', 'vinted-sync-extension']) fs.symlinkSync(path.join(RACINE, d), path.join(tmp, d));
  const f = path.join(tmp, fichier);
  const avant = fs.readFileSync(f, 'utf8'), apres = muter(avant);
  if (apres === avant) { console.log(`  ⚠️ mutation ${nom} : rien changé (motif absent)`); fs.rmSync(tmp, { recursive: true, force: true }); continue; }
  fs.writeFileSync(f, apres);
  const ko = juger(tmp).filter((x) => !x.ok).length;
  console.log(`  ${ko ? '✅ rouge' : '❌ VERT'} mutation ${nom} (${ko} ko)`);
  if (ko) rouges++;
  fs.rmSync(tmp, { recursive: true, force: true });
}
console.log(`\n${rouges === MUTATIONS.length && !base ? '✅' : '❌'} preuve : ${rouges}/${MUTATIONS.length} mutations rouges`);
process.exit(rouges === MUTATIONS.length && !base ? 0 : 1);
