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
// Les captures (un dossier par langue) et les tuiles, communes à toutes : Google ne traduit pas les tuiles.
const CAPTURES = ['capture-1-accueil', 'capture-2-ventes', 'capture-3-annonces', 'capture-4-republication', 'capture-5-acheteurs'];
const TUILE = 'tuile-440x280.png', BANDEAU = 'bandeau-1400x560.png';
const ANCIEN_PAQUET = '5.823.3';   // sans la coupure des messages automatiques ni l'accord d'avant collecte : à ne jamais déposer
const VERSION = JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', 'manifest.json'), 'utf8')).version;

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
// Une image se nomme (elle vient du zip d'images) ; absente du disque ⇒ « ABSENTE », et l'audit rougit.
const ZIP_IMAGES = 'https://github.com/julatace/cancale-v67/raw/main/docs/web-store/VRM-depot-images.zip';   // valable une fois sur main
const PAQUET = 'https://vrm.center/VRM-extension-webstore.zip';
const { DOSSIERS, COMMUN } = require('./web-store-zip-images.cjs');
const image = (nom) => { const t = taillePng(path.join(DOSSIER, 'images', nom)); return '`' + nom.split('/').pop() + '`' + (t ? '' : ' (⚠️ ABSENTE)'); };

function fabriquer({ fiches } = {}) {
  const F = Object.fromEntries(LANGUES.map((l) => [l, fiches && typeof fiches[l] === 'string' ? fiches[l] : lireFiche(l)]));
  const fr = F.fr, en = F.en;
  const manque = [];
  const exiger = (v, quoi) => { if (v == null || (Array.isArray(v) && !v.length)) manque.push(quoi); return v || ''; };
  const desc = Object.fromEntries(LANGUES.map((l) => [l, exiger(bloc(F[l], 'description'), `description ${l}`)]));
  const objectif = exiger(bloc(en, 'objectif'), 'objectif en');
  const test = exiger(bloc(en, 'test'), 'test en');
  const testCourt = exiger(bloc(en, 'test-court'), 'test en, version courte');
  const autorisations = exiger(tableau(en, '### Permission justifications'), 'autorisations en');
  const hotes = exiger(tableau(en, '### Host permissions'), 'hôtes en');
  const donnees = exiger(tableau(fr, '### Utilisation des données'), 'données fr');
  const autres = exiger(bloc(en, 'autres'), 'autres données en');
  const hotesCourt = exiger(bloc(en, 'hotes'), 'hôtes en, version courte');
  const url = (/`(https:\/\/vrm\.center\/legal\/[a-z-]+\.html)`/.exec(fr.slice(fr.indexOf('### Règles de confidentialité'))) || [])[1];
  exiger(url, 'URL de confidentialité');
  if (manque.length) throw new Error('fiche incomplète : ' + manque.join(', '));
  const out = [];
  const p = (...l) => out.push(...l);
  const nom = Object.fromEntries(LANGUES.map((l) => [l, JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', '_locales', l, 'messages.json'), 'utf8')).nom.message]));
  const cadre = (t) => p('', '```text', t, '```', '');
  p('# Déposer VRM sur le Chrome Web Store',
    '',
    `Extension **${VERSION}** · compte 45 minutes · suis les étapes dans l'ordre. Un cadre gris se copie en entier (bouton à droite du cadre).`,
    '',
    '## Ce soir, et la suite',
    '',
    '| quand | quoi |',
    '|---|---|',
    '| **Ce soir, toi** | ouvrir le compte Google (5 $), envoyer le paquet, remplir la fiche **en français seulement**, la confidentialité, puis **Envoyer pour examen** |',
    '| **Google** | vérifier ton identité de commerçant : délai non annoncé. S\'il bloque l\'envoi, enregistre le brouillon : rien n\'est perdu |',
    '| **Google** | examiner l\'extension : souvent quelques jours, parfois plusieurs semaines |',
    '| **Un autre jour, toi** | ajouter les 4 autres langues (étape 4, repliées) |',
    '',
    '**Un écran ne ressemble pas à ce guide, ou un message rouge s\'affiche ? Arrête-toi et envoie une capture à Claude.** Enregistre le brouillon avant.',
    '',
    '---',
    '',
    '## 1. Prépare (10 min)',
    '',
    `- [ ] Télécharge **le paquet** : ${PAQUET} — ne l'ouvre pas.`,
    `- [ ] Télécharge **les images** : ${ZIP_IMAGES} — ouvre celui-là. Ce soir il te faut \`${COMMUN}\` et \`${DOSSIERS.fr}\`.`,
    '- [ ] Active la **validation en deux étapes** de ton compte Google : https://myaccount.google.com/security (obligatoire pour publier).',
    '- [ ] Crée **un compte VRM de démonstration** sur https://vrm.center : une adresse à toi réservée à ça, un mot de passe neuf, e-mail confirmé, sans double vérification.',
    '- [ ] Prépare **un compte Vinted de démonstration**, avec deux ou trois annonces. Pas un compte de vente : tu donnes son mot de passe à Google.',
    '- [ ] Carte bancaire, adresse professionnelle, téléphone.',
    '',
    'Les deux comptes servent à l\'examinateur : sans eux, il ne voit que l\'écran de connexion et peut refuser. Si Vinted lui demande un code, il arrive sur ton adresse : surveille-la.',
    'Ces mots de passe se tapent seulement chez Google, jamais dans une conversation ni dans un fichier du projet.',
    '',
    '## 2. Le compte développeur',
    '',
    'Ouvre **https://chrome.google.com/webstore/devconsole**, accepte le contrat, paie les 5 $. Puis, à gauche, **Compte** (Account) :',
    '',
    '| case | quoi mettre |',
    '|---|---|',
    '| Nom de l\'éditeur (Publisher name) | `VRM` |',
    '| E-mail de contact | l\'adresse de contact de VRM ; **clique le lien** que Google y envoie |',
    '| Adresse postale (Physical address) | ton adresse professionnelle |',
    '| Commerçant (Trader) | **« Je suis un commerçant »** |',
    '| Nom légal, adresse, téléphone | ceux de ton entreprise, comme sur https://vrm.center/legal/extension.html |',
    '',
    '⚠️ Ces coordonnées seront **visibles sur la fiche**. Relis-les : en changer relance la vérification.',
    '',
    '→ **Enregistrer**.',
    '',
    '## 3. Envoyer le paquet',
    '',
    '**+ Nouvel élément** (New item) → choisis `VRM-extension-webstore.zip` → **Importer**.',
    '',
    `Vérifie : **${nom.fr}**, version **${VERSION}**. Une autre version, ou ${ANCIEN_PAQUET} ? Arrête-toi : ce n'est pas le bon fichier.`,
    '',
    '## 4. La fiche (Store listing)',
    '',
    'Le nom et le résumé viennent du paquet. Langue : **Français**.',
    '',
    '| case | quoi mettre |',
    '|---|---|',
    '| Description | le cadre juste dessous |',
    '| Catégorie | **Outils** (Tools) |',
    `| Icône | dossier \`${COMMUN}\` : ${image('icone-128.png')} |`,
    `| Captures d'écran | dossier \`${DOSSIERS.fr}\`, les 5, dans l'ordre : ${CAPTURES.map((c) => image(`fr/${c}.png`)).join(', ')} |`,
    `| Petite tuile (Small promo tile) | dossier \`${COMMUN}\` : ${image(TUILE)} |`,
    `| Grande tuile (Marquee) | dossier \`${COMMUN}\` : ${image(BANDEAU)} |`,
    '| Vidéo, URL officielle | laisse vide |',
    '| Page d\'accueil (Homepage) | `https://vrm.center` |',
    '| Assistance (Support) | `https://vrm.center/aide` |',
    '| Contenu pour adultes | **Non** |',
    '',
    '### Description');
  cadre(desc.fr);
  p('→ **Enregistrer le brouillon** (Save draft).',
    '',
    '<details><summary>Un autre jour : les 4 autres langues</summary>',
    '',
    'Même écran, menu de la langue en haut. Pour chacune : sa description et ses 5 captures. L\'icône et les tuiles ne changent pas.',
    '');
  for (const l of LANGUES.slice(1)) {
    p(`#### ${NOMS[l]} — captures du dossier \`${DOSSIERS[l]}\``, '', CAPTURES.map((c) => image(`${l}/${c}.png`)).join(', '));
    cadre(desc[l]);
  }
  p('</details>', '');
  p('## 5. La confidentialité (Privacy)',
    '',
    'Les textes sont en anglais : l\'examinateur les lit.',
    '',
    '### Description de l\'objectif unique (Single purpose)');
  cadre(objectif);
  p(`### Justification de chaque autorisation (Permission justification) : ${autorisations.length} cases`, '', 'Colle le cadre qui porte le même nom que la case.', '');
  for (const [n, texte] of autorisations) { p(`**${sansMarques(n)}**`); cadre(sansMarques(texte)); }
  p('### Autorisations d\'hôte (Host permission) : une seule case');
  cadre(hotesCourt);
  p('<details><summary>Le détail site par site, seulement si Google le demande</summary>', '', '```text',
    ...hotes.map(([site, texte]) => `${sansMarques(site)} — ${sansMarques(texte)}`), '```', '', '</details>', '',
    '### Code distant (Remote code)',
    '',
    '**« Non, je n\'utilise pas de code distant »**.',
    '',
    '### Données utilisées (Data usage)',
    '',
    '| case | coche ? | pourquoi |',
    '|---|---|---|',
    ...donnees.map(([cat, coche, quoi]) => `| ${cat} | ${/✅/.test(coche) ? '**oui** ✅' : 'non ❌'} | ${quoi} |`),
    '',
    'Si une case dit « Je ne collecte aucune donnée » : **ne la coche pas**.',
    'Si la case « Autres données utilisateur » (Other user data) demande une explication, colle :');
  cadre(autres);
  p('Coche ensuite **les trois engagements**, en bas.',
    '',
    '### URL des règles de confidentialité (Privacy policy URL)');
  cadre(url);
  p('→ **Enregistrer le brouillon**.',
    '',
    '## 6. Les instructions pour l\'examinateur (Test instructions)',
    '',
    '- Identifiant et mot de passe : ceux du **compte VRM** de démonstration. Tape-les toi-même.',
    '- Instructions : colle le cadre, puis ajoute dessous la ligne `Vinted demo account:` avec l\'e-mail et le mot de passe du **compte Vinted** de démonstration.');
  cadre(test);
  p('<details><summary>La case refuse ce texte, trop long ? Colle celui-ci</summary>');
  cadre(testCourt);
  p('</details>', '');
  p('→ **Enregistrer le brouillon**.',
    '',
    '## 7. La distribution (Distribution)',
    '',
    '| case | quoi choisir |',
    '|---|---|',
    '| Paiement | gratuit à installer |',
    '| Achats intégrés (In-app purchases) | **Non pour l\'instant** : les paiements de VRM sont fermés. À passer sur **Oui** le jour où tu les ouvres |',
    '| Visibilité | **Non répertoriée** (Unlisted) : seuls ceux qui ont le lien l\'installent. C\'est ce que tu avais choisi en décembre ; « Publique » la met dans la recherche |',
    '| Régions | toutes |',
    '',
    '→ **Enregistrer le brouillon**.',
    '',
    '## 8. Envoyer',
    '',
    '1. Relis l\'aperçu : nom, description, images dans l\'ordre.',
    '2. **Envoyer pour examen** (Submit for review). Bouton gris ? Une case manque : souvent l\'e-mail pas confirmé ou la vérification du commerçant.',
    '3. Google demande confirmation. La case de publication automatique cochée : VRM paraît dès l\'accord. Décochée : tu publies toi-même, dans les 30 jours.',
    '',
    '- **Accepté** : envoie le lien de la fiche à Claude.',
    '- **Refusé** : copie le message exact à Claude. Ne renvoie rien avant.',
    '',
    '## 9. Après l\'acceptation : passer de l\'ancienne extension à celle de la boutique',
    '',
    'Pour Chrome, ce sont deux extensions différentes : celle de la boutique ne remplace pas celle installée avec le zip. Il ne faut jamais garder les deux.',
    'À faire dans chaque Chrome, et à dire à tes clients qui ont déjà le zip :',
    '',
    '1. Attends la fin d\'une republication ou d\'un envoi en cours.',
    '2. Ouvre `chrome://extensions` et, sur l\'ancienne VRM, clique **Supprimer**.',
    '3. Installe VRM depuis la boutique.',
    '4. Recharge l\'onglet Vinted, clique le logo VRM et **reconnecte-toi** à ton compte VRM.',
    '5. Réponds **« Oui, ranger dans VRM »** quand l\'extension demande ton accord, pour chaque compte Vinted.',
    '',
    'Les ventes, les numéros et les réglages sont dans le compte VRM : ils reviennent après la connexion.',
    '',
    '**Toi, si tu te sers encore de Leboncoin ou de Vestiaire dans l\'extension : garde le zip**, sans installer celle de la boutique. Elle n\'a pas ces deux sites.',
    '',
    '---',
    '',
    '## Ce qui a été vérifié chez Google',
    '',
    'Le 1er janvier 2027, dans les extraits de la documentation officielle donnés par la recherche : l\'atelier de Claude ne peut pas ouvrir ces pages.',
    '',
    '- étapes, envoi, publication sous 30 jours : https://developer.chrome.com/docs/webstore/publish/',
    '- images : https://developer.chrome.com/docs/webstore/images',
    '- compte : https://developer.chrome.com/docs/webstore/set-up-account',
    '- commerçant : https://developer.chrome.com/docs/webstore/program-policies/trader-verification-faq',
    '- confidentialité : https://developer.chrome.com/docs/webstore/cws-dashboard-privacy',
    '- case « Autres données utilisateur », annoncée pour janvier 2027 : https://developer.chrome.com/blog/cws-updates-dec-2026',
    '- examinateur : https://developer.chrome.com/docs/webstore/cws-dashboard-test-instructions',
    '- distribution : https://developer.chrome.com/docs/webstore/cws-dashboard-distribution',
    '- durée de l\'examen : https://developer.chrome.com/docs/webstore/review-process',
    '',
    'Pas confirmé : le libellé exact de chaque case en français, le nombre de caractères permis par case (chaque justification fait moins de 1 000 caractères) et si l\'envoi attend la fin de la vérification du commerçant.',
    '');
  return out.join('\n');
}

module.exports = { ANCIEN_PAQUET, PAQUET, fabriquer, SORTIE, taillePng, bloc, tableau, LANGUES, CAPTURES, TUILE, BANDEAU };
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
