#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  docs/web-store/SOUMETTRE.md — LE CLIC PAR CLIC DE JULIEN POUR LE CHROME WEB STORE (28 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
//  Julien n'est pas développeur : il doit pouvoir soumettre VRM en suivant UNE page, sans rien inventer ni chercher
//  dans des tableaux Markdown. Cette page est FABRIQUÉE ici, à partir des fiches (docs/web-store/fiche-*.md : la seule
//  source des textes, vérifiée par scripts/audit-web-store.cjs contre le manifeste) et des images (tailles lues dans
//  les PNG). Aucun texte n'y est recopié à la main : une fiche qui change ⇒ `node scripts/soumettre-web-store.cjs`.
//  `--verifier` : rend 1 si le fichier sur le disque n'est pas exactement ce que le script fabrique (audit-web-store).
//  `fabriquer({ fiches })` : la page, pour une fiche donnée en mémoire (les mutations de l'audit).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');
const path = require('path');
const RACINE = path.join(__dirname, '..');
const DOSSIER = path.join(RACINE, 'docs', 'web-store');
const SORTIE = path.join(DOSSIER, 'SOUMETTRE.md');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const NOMS = { fr: 'Français', en: 'Anglais', es: 'Espagnol', it: 'Italien', de: 'Allemand' };
const PREFIXE = (l) => (l === 'fr' ? '' : l + '-');
const CAPTURES = ['capture-1-journee', 'capture-2-ventes', 'capture-3-garage', 'capture-4-annonces', 'capture-5-extension'];

const lireFiche = (l) => fs.readFileSync(path.join(DOSSIER, `fiche-${l}.md`), 'utf8');
const bloc = (t, b) => { const r = new RegExp('<!-- ' + b + ' -->\\n([\\s\\S]*?)\\n<!-- /' + b + ' -->').exec(t || ''); return r ? r[1].trim() : null; };
// Les lignes d'un tableau Markdown qui suit un titre (`### …`) : [[cellule, …], …], l'en-tête et le filet retirés.
function tableau(t, titre) {
  const i = t.indexOf(titre);
  if (i < 0) return null;
  const lignes = t.slice(i).split('\n').slice(1);
  const out = [];
  let dedans = false;
  for (const l of lignes) {
    if (/^\|/.test(l)) { dedans = true; out.push(l); continue; }
    if (dedans) break;
    if (/^#/.test(l)) break;
  }
  return out.slice(2).map((l) => l.replace(/^\|\s*|\s*\|\s*$/g, '').split(/\s+\|\s+/));
}
const sansMarques = (s) => String(s).replace(/`/g, '').replace(/\*\*/g, '');
// La largeur et la hauteur d'un PNG (en-tête IHDR), ou null.
function taillePng(f) {
  try { const b = fs.readFileSync(f); if (b.readUInt32BE(12) !== 0x49484452) return null; return [b.readUInt32BE(16), b.readUInt32BE(20)]; } catch (_) { return null; }
}
// Un lien qui TÉLÉCHARGE l'image (le dépôt est public ; valable une fois la branche fusionnée sur main).
const BRUT = 'https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/';
const image = (nom) => { const t = taillePng(path.join(DOSSIER, 'images', nom)); return `[${nom}](${BRUT}${nom})` + (t ? ` (${t[0]} × ${t[1]})` : ' (⚠️ ABSENTE)'); };

function fabriquer({ fiches } = {}) {
  const F = Object.fromEntries(LANGUES.map((l) => [l, fiches && typeof fiches[l] === 'string' ? fiches[l] : lireFiche(l)]));
  const fr = F.fr, en = F.en;
  const manque = [];
  const exiger = (v, quoi) => { if (v == null || (Array.isArray(v) && !v.length)) manque.push(quoi); return v || ''; };
  const desc = Object.fromEntries(LANGUES.map((l) => [l, exiger(bloc(F[l], 'description'), `description ${l}`)]));
  const objectif = exiger(bloc(en, 'objectif'), 'objectif en');
  const test = exiger(bloc(en, 'test'), 'test en');
  const autorisations = exiger(tableau(en, '### Permission justifications'), 'autorisations en');
  const hotes = exiger(tableau(en, '### Host permissions'), 'hôtes en');
  const donnees = exiger(tableau(fr, '### Utilisation des données'), 'données fr');
  const url = (/`(https:\/\/vrm\.center\/legal\/[a-z-]+\.html)`/.exec(fr.slice(fr.indexOf('### Règles de confidentialité'))) || [])[1];
  exiger(url, 'URL de confidentialité');
  if (manque.length) throw new Error('fiche incomplète : ' + manque.join(', '));
  const out = [];
  const p = (...l) => out.push(...l);
  p('# Soumettre VRM au Chrome Web Store — clic par clic',
    '',
    '> Page FABRIQUÉE par `node scripts/soumettre-web-store.cjs` à partir des fiches (`fiche-fr.md` … `fiche-de.md`) et des',
    '> images de `images/` : ne la modifie pas à la main (`audit-web-store.cjs` rougit si elle ne correspond plus aux fiches).',
    '> Extension **5.818.0**. Chaque texte à coller est dans un cadre gris : copie tout le cadre, rien de plus.',
    '> Le détail (pourquoi chaque choix, que répondre à un refus) : `LISEZMOI.md`.',
    '',
    '---',
    '',
    '## 0. Avant de commencer (5 minutes)',
    '',
    '1. **Attends que la version 5.818.0 soit en ligne** (la session Claude te le dit quand sa branche est fusionnée).',
    '2. Ouvre **https://vrm.center/legal/extension.html** : ton nom et ton e-mail y sont écrits, aucun « à compléter ». Google lit cette page.',
    '3. Sur ton compte Google : **https://myaccount.google.com/security** → « Validation en deux étapes » **activée** (la console l\'exige).',
    '4. **Le compte pour la personne de Google** : sur https://vrm.center, « Créer un compte » avec une adresse à toi réservée à ça',
    '   (par exemple ton adresse Gmail avec `+vrmgoogle` avant le `@`) et un mot de passe neuf d\'au moins 12 caractères. Confirme l\'e-mail.',
    '   Ne relie **aucun** de tes comptes Vinted dessus : il reste vide (aucune donnée inventée n\'est mise dans la base). Note l\'e-mail et le mot de passe.',
    '5. Télécharge **https://vrm.center/VRM-extension-webstore.zip** et **ne l\'ouvre pas**.',
    '   ⚠️ Jamais `VRM-extension.zip` (celui-là a un dossier dedans : la console le refuse).',
    '6. **Les images** : chaque nom d\'image écrit en bleu plus bas est un lien qui la télécharge. Range-les dans un dossier',
    '   « VRM boutique » sur ton ordinateur : la console te les demandera une par une (données d\'exemple, inventées ; rien de réel).',
    '',
    '## 1. Le compte développeur (une seule fois, 5 $)',
    '',
    '1. Ouvre **https://chrome.google.com/webstore/devconsole** avec le compte Google que tu garderas.',
    '2. Coche « J\'accepte le contrat du développeur » → **Accepter et continuer** → paye les **5 $** (une fois, pas d\'abonnement).',
    '3. Menu de gauche **Compte** :',
    '   - Nom de l\'éditeur : `VRM` ;',
    '   - E-mail de contact : l\'adresse de contact de VRM (celle de la page de l\'étape 0.2) → Google envoie un lien → **clique-le** ;',
    '   - Statut : **« Je suis un commerçant »** (VRM est vendu par abonnement) → nom, adresse, téléphone, e-mail : les MÊMES',
    '     que sur la page de l\'étape 0.2 (Google les affiche sur la fiche) ;',
    '   - **Enregistrer**.',
    '',
    '## 2. Envoyer le paquet',
    '',
    '1. En haut à droite : **+ Nouvel élément** → choisis **`VRM-extension-webstore.zip`** → **Importer**.',
    '2. La page de l\'extension s\'ouvre : elle dit **Version 5.818.0** et « VRM — outil du revendeur ». Autre chose, ou un',
    '   message rouge : arrête-toi et copie le message mot pour mot à une session Claude.',
    '',
    '## 3. Onglet « Fiche Play Store » (Store listing)',
    '',
    'Le nom et le résumé viennent du paquet : tu ne les tapes pas. Commence par la langue **Français** :',
    '',
    '| case | quoi mettre |',
    '|---|---|',
    '| Description | le cadre « Description — Français » ci-dessous |',
    '| Catégorie | **Outils** (*Tools*) ; si elle n\'existe pas : **Flux de travail et planification**. Jamais « Shopping ». |',
    '| Langue | Français |',
    `| Icône de la boutique | ${image('icone-128.png')} |`,
    `| Captures d'écran (dans cet ordre) | ${CAPTURES.map((c) => image(c + '.png')).join(' · ')} |`,
    `| Petite vignette promotionnelle | ${image('tuile-440x280.png')} |`,
    `| Vignette promotionnelle de type « marquee » | ${image('tuile-1400x560.png')} |`,
    '| Vidéo promotionnelle | laisse vide |',
    '| URL officielle | laisse **Aucune** (elle demande de prouver vrm.center dans la Search Console de Google ; inutile pour l\'examen) |',
    '| URL de la page d\'accueil | `https://vrm.center` |',
    '| URL d\'assistance | `https://vrm.center/aide` |',
    '| Contenu réservé aux adultes | **Non** |',
    '',
    '→ **Enregistrer le brouillon**.',
    '',
    '### Description — Français',
    '',
    '```text', desc.fr, '```',
    '',
    '### Les 4 autres langues',
    '',
    'Toujours dans « Fiche Play Store » : en haut, le menu de la langue → **Ajouter une langue** → choisis-la. Pour chacune :',
    'la **Description** (son cadre ci-dessous), ses **captures** et ses **vignettes** ; l\'icône, la catégorie et les adresses',
    'sont les mêmes. Les légendes des images sont traduites ; l\'app y reste en français (c\'est vrai au lancement, et chaque',
    'description le dit). → **Enregistrer le brouillon** après chaque langue.',
    '');
  for (const l of LANGUES.slice(1)) {
    p(`#### ${NOMS[l]}`, '',
      `- Captures (dans cet ordre) : ${CAPTURES.map((c) => image(PREFIXE(l) + c + '.png')).join(' · ')}`,
      `- Petite vignette : ${image(PREFIXE(l) + 'tuile-440x280.png')} · Marquee : ${image(PREFIXE(l) + 'tuile-1400x560.png')}`,
      '- Description :', '', '```text', desc[l], '```', '');
  }
  p('## 4. Onglet « Pratiques de confidentialité » (Privacy practices)',
    '',
    'Un seul onglet pour toutes les langues. Les textes sont en **anglais** : c\'est la langue des personnes de Google qui examinent.',
    '',
    '### Objectif unique (Single purpose)',
    '', '```text', objectif, '```', '',
    `### Justification des autorisations — une case par autorisation (${autorisations.length})`,
    '',
    'La console montre une case par autorisation, avec son nom. Dans chaque case, colle le cadre qui porte le même nom :',
    '');
  for (const [nom, texte] of autorisations) p(`**${sansMarques(nom)}**`, '', '```text', sansMarques(texte), '```', '');
  p('### Autorisation d\'hôte — une seule case',
    '',
    'Colle tout ce cadre dans la case « Justification de l\'autorisation d\'hôte » :',
    '', '```text',
    ...hotes.map(([site, texte]) => `${sansMarques(site)} — ${sansMarques(texte)}`),
    '```', '',
    '### Code distant',
    '',
    'Choisis **« Non, je n\'utilise pas de code distant »**.',
    '',
    '### Utilisation des données — les cases à cocher',
    '',
    '| case du formulaire | coche ? |',
    '|---|---|',
    ...donnees.map(([cat, coche]) => `| ${cat} | ${/✅/.test(coche) ? '**oui** ✅' : 'non ❌'} |`),
    '',
    'Puis coche **les trois certifications** (ne pas vendre ni transférer les données hors des usages approuvés ; ne pas les',
    'utiliser sans rapport avec l\'objectif unique ; ne pas les utiliser pour la solvabilité ou un prêt).',
    '',
    '### Règles de confidentialité (URL)',
    '', '```text', url, '```', '',
    '→ **Enregistrer le brouillon**.',
    '',
    '## 5. Onglet « Instructions de test » (Test instructions)',
    '',
    '1. **Nom d\'utilisateur** : l\'e-mail du compte de l\'étape 0.4. **Mot de passe** : son mot de passe.',
    '2. **Instructions supplémentaires** : colle ce cadre.',
    '', '```text', test, '```', '',
    '→ **Enregistrer le brouillon**.',
    '',
    '## 6. Onglet « Distribution »',
    '',
    '- **Paiements** : gratuit (l\'abonnement se paie sur vrm.center).',
    '- **Visibilité** : **Non répertoriée** (installable avec le lien seulement ; Google l\'examine comme une fiche publique).',
    '- **Régions** : toutes.',
    '',
    '→ **Enregistrer le brouillon**.',
    '',
    '## 7. Envoyer',
    '',
    '1. En haut à droite : **Envoyer pour examen**. Si la console propose « Publier automatiquement après validation » : coche-le.',
    '2. Si le bouton reste gris : une case rouge dans un onglet (souvent l\'e-mail de contact pas confirmé, étape 1.3).',
    '3. Google répond par e-mail (souvent 1 à 3 jours, jusqu\'à 3 semaines la première fois).',
    '   **Refusé** : copie le message EXACT à une session Claude (les réponses toutes prêtes sont dans `LISEZMOI.md`).',
    '   **Accepté** : copie le lien de la fiche (`https://chromewebstore.google.com/detail/…`) à une session Claude : elle le pose',
    '   dans VRM pour que « Ajouter l\'extension » y mène. Puis change le mot de passe du compte de test (garde le compte :',
    '   chaque nouvelle version peut être réexaminée).',
    '');
  return out.join('\n');
}

module.exports = { fabriquer, SORTIE, taillePng };
if (require.main === module) {
  const page = fabriquer();
  if (process.argv.includes('--verifier')) {
    let disque = null; try { disque = fs.readFileSync(SORTIE, 'utf8'); } catch (_) {}
    if (disque !== page) { console.log('❌ docs/web-store/SOUMETTRE.md ne correspond plus aux fiches : node scripts/soumettre-web-store.cjs'); process.exit(1); }
    console.log('✅ SOUMETTRE.md = les fiches'); process.exit(0);
  }
  fs.writeFileSync(SORTIE, page);
  console.log('✓ ' + path.relative(RACINE, SORTIE) + ' (' + page.length + ' caractères)');
}
