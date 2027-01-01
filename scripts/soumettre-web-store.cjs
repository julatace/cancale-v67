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
  const autres = exiger(bloc(en, 'autres'), 'autres données en');
  const hotesCourt = exiger(bloc(en, 'hotes'), 'hôtes en, version courte');
  const url = (/`(https:\/\/vrm\.center\/legal\/[a-z-]+\.html)`/.exec(fr.slice(fr.indexOf('### Règles de confidentialité'))) || [])[1];
  exiger(url, 'URL de confidentialité');
  if (manque.length) throw new Error('fiche incomplète : ' + manque.join(', '));
  const out = [];
  const p = (...l) => out.push(...l);
  const nom = Object.fromEntries(LANGUES.map((l) => [l, JSON.parse(fs.readFileSync(path.join(RACINE, 'vinted-sync-extension', '_locales', l, 'messages.json'), 'utf8')).nom.message]));
  const cadre = (t) => p('', '```text', t, '```', '');
  p('# Déposer VRM sur le Chrome Web Store — pas à pas',
    '',
    '> Compte 30 minutes, plus la vérification de ton identité par Google. Fais les étapes dans l\'ordre.',
    '> Un texte dans un cadre gris se copie en entier. Un nom d\'image en bleu télécharge l\'image.',
    `> Extension **${VERSION}**. Page fabriquée par \`node scripts/soumettre-web-store.cjs\` : ne la modifie pas à la main.`,
    '',
    '**Si Google t\'affiche autre chose que ce qui est écrit ici, arrête-toi et envoie une capture à Claude.** Les noms des',
    'boutons peuvent changer un peu (le nom anglais est entre parenthèses).',
    '',
    `> ## ⛔ Ne dépose jamais l'ancien paquet ${ANCIEN_PAQUET}`,
    '> Dépose **seulement le fichier que Claude te donne** pour ce dépôt. L\'ancien n\'a pas les protections demandées par Google.',
    ...(VERSION === ANCIEN_PAQUET ? ['>', '> **Ce guide n\'est pas encore prêt : le nouveau paquet n\'est pas fait.** Attends le message de Claude.'] : []),
    '',
    '**Aie sous la main :**',
    '',
    '- le **nouveau paquet** donné par Claude ;',
    '- une carte bancaire, pour les **5 $** de Google (une seule fois) ;',
    '- ton compte Google avec la **validation en deux étapes** activée : https://myaccount.google.com/security ;',
    '- **deux comptes de démonstration** pour l\'examinateur : un compte VRM et un compte Vinted (étape 1) ;',
    '- ton adresse professionnelle et ton téléphone.',
    '',
    '---',
    '',
    '## 1. Prépare tes affaires (5 min)',
    '',
    `- [ ] Claude t'a confirmé que la version **${VERSION}** est en ligne.`,
    '- [ ] Enregistre le paquet `VRM-extension-webstore.zip` que Claude t\'a donné. Ne l\'ouvre pas. (Jamais `VRM-extension.zip` : Google le refuse.)',
    '- [ ] Ouvre **https://vrm.center/legal/extension.html** : ton nom et ton e-mail y sont, et rien n\'est « à compléter ».',
    '- [ ] Télécharge les images :',
    `  - ${image('icone-128.png')} · ${image(TUILE)} · ${image(BANDEAU)}`,
    ...LANGUES.map((l) => `  - ${NOMS[l]} : ${CAPTURES.map((c) => image(`${l}/${c}.png`)).join(' · ')}`),
    '  - Range chaque langue dans son dossier : les noms sont les mêmes d\'une langue à l\'autre.',
    '',
    '**Les deux comptes de démonstration.** Sans eux, l\'examinateur ne voit que l\'écran de connexion et peut refuser.',
    '',
    '1. **Un compte VRM** : crée-le sur https://vrm.center avec une adresse à toi réservée à ça et un mot de passe neuf. Confirme l\'e-mail.',
    '   N\'y relie aucun de tes vrais comptes. N\'active pas la double vérification dessus.',
    '2. **Un compte Vinted** : pas un de tes comptes de vente, puisque tu donnes son mot de passe. Mets-y deux ou trois annonces, sinon',
    '   tout paraît vide. Vinted peut demander un code par e-mail ou SMS à l\'examinateur : surveille cette adresse pendant l\'examen.',
    '',
    'Garde ces mots de passe pour toi : tu les taperas seulement chez Google, jamais dans une conversation ni dans un fichier du projet.',
    '',
    '## 2. Écran « Compte » (Account)',
    '',
    'Ouvre **https://chrome.google.com/webstore/devconsole** avec le compte Google que tu garderas. Accepte le contrat et paie les 5 $.',
    'Puis, menu de gauche, **Compte** :',
    '',
    '| case | quoi mettre |',
    '|---|---|',
    '| Nom de l\'éditeur (Publisher name) | `VRM` |',
    '| E-mail de contact | l\'adresse de contact de VRM. Google envoie un lien : **clique-le** |',
    '| Adresse postale (Physical address) | ton adresse professionnelle. Obligatoire, parce que VRM vend des abonnements |',
    '| Commerçant (Trader) | **« Je suis un commerçant »** : tu vends un abonnement à des clients en Europe |',
    '| Nom légal, adresse, téléphone, e-mail | exactement ceux de ton entreprise et de la page de l\'étape 1 |',
    '',
    '⚠️ Google **affiche ces coordonnées sur la fiche**. Il peut demander un justificatif et mettre quelques jours. Vérifie tout',
    'avant d\'enregistrer : changer une ligne plus tard relance la vérification.',
    '',
    '→ **Enregistrer**.',
    '',
    '## 3. Écran « Nouvel élément » (New item)',
    '',
    '1. **+ Nouvel élément** → choisis `VRM-extension-webstore.zip` → **Importer**.',
    `2. Vérifie : **${nom.fr}**, version **${VERSION === ANCIEN_PAQUET ? 'celle que Claude t\'a donnée' : VERSION}**. Si c\'est écrit ${ANCIEN_PAQUET}, ce n\'est pas le bon fichier : supprime l\'élément. Un message rouge ? Arrête-toi et copie-le à Claude.`,
    '',
    '## 4. Écran « Fiche » (Store listing)',
    '',
    'Le nom et le résumé viennent du paquet. Choisis la langue **Français**.',
    '',
    '| case | quoi mettre |',
    '|---|---|',
    '| Description | le cadre juste dessous |',
    '| Catégorie | **Outils** (Tools) |',
    '| Langue | Français |',
    `| Icône | ${image('icone-128.png')} |`,
    `| Captures d'écran, dans cet ordre | ${CAPTURES.map((c) => image(`fr/${c}.png`)).join(' · ')} |`,
    `| Petite tuile (Small promo tile) | ${image(TUILE)} |`,
    `| Grande tuile (Marquee) | ${image(BANDEAU)} |`,
    '| Vidéo | laisse vide |',
    '| URL officielle | laisse **Aucune** |',
    '| Page d\'accueil | `https://vrm.center` |',
    '| Assistance | `https://vrm.center/aide` |',
    '| Contenu pour adultes | **Non** |',
    '',
    '### Description — Français');
  cadre(desc.fr);
  p('→ **Enregistrer le brouillon**.',
    '',
    '### Les 4 autres langues',
    '',
    'Même écran : menu de la langue, en haut. Pour chacune, colle sa description et mets ses 5 captures. L\'icône et les tuiles ne changent pas.',
    'Enregistre le brouillon après chaque langue. Tu peux aussi les ajouter un autre jour.',
    '');
  for (const l of LANGUES.slice(1)) {
    p(`#### ${NOMS[l]}`, '', `Captures : ${CAPTURES.map((c) => image(`${l}/${c}.png`)).join(' · ')}`);
    cadre(desc[l]);
  }
  p('## 5. Écran « Confidentialité » (Privacy)',
    '',
    'Les textes sont en anglais : ce sont les examinateurs de Google qui les lisent.',
    '',
    '### But unique (Single purpose)');
  cadre(objectif);
  p(`### Une justification par autorisation (${autorisations.length})`, '', 'Chaque case porte le nom d\'une autorisation. Colle le cadre du même nom.', '');
  for (const [n, texte] of autorisations) { p(`**${sansMarques(n)}**`); cadre(sansMarques(texte)); }
  p('### Les sites (Host permission) — une seule case');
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
  p('Coche ensuite **les trois engagements** : pas de vente des données, pas d\'usage sans rapport avec le but, pas d\'usage pour un crédit.',
    '',
    '### Adresse des règles de confidentialité');
  cadre(url);
  p('→ **Enregistrer le brouillon**.',
    '',
    '## 6. Écran « Instructions de test » (Test instructions)',
    '',
    '- Identifiant et mot de passe : ceux du **compte VRM** de démonstration. Tape-les toi-même.',
    '- Instructions : colle le cadre, puis ajoute dessous, à la main, une ligne `Vinted demo account:` avec l\'e-mail et le mot de passe du **compte Vinted** de démonstration.');
  cadre(test);
  p('→ **Enregistrer le brouillon**.',
    '',
    '## 7. Écran « Distribution »',
    '',
    '| case | quoi choisir |',
    '|---|---|',
    '| Paiement | gratuit à installer |',
    '| Achats intégrés (In-app purchases) | **Oui** : VRM propose des abonnements |',
    '| Visibilité | **à toi de choisir**, voir juste dessous |',
    '| Régions | toutes |',
    '',
    '**La visibilité, au choix :**',
    '',
    '- **Non répertoriée** (Unlisted) : seuls ceux qui ont le lien peuvent la trouver et l\'installer.',
    '- **Publique** (Public) : tout le monde la trouve dans la recherche du Chrome Web Store.',
    '',
    'Google l\'examine dans les deux cas.',
    '',
    '→ **Enregistrer le brouillon**.',
    '',
    '## 8. Envoyer',
    '',
    '1. Relis l\'aperçu : nom, description, images dans l\'ordre.',
    '2. **Envoyer pour examen** (Submit for review). Bouton gris ? Une case manque : souvent l\'e-mail pas confirmé ou la vérification du commerçant.',
    '3. Google répond par e-mail, en quelques jours, parfois plusieurs semaines pour une première extension.',
    '',
    '- **Accepté** : envoie le lien de la fiche à Claude. Le bouton « Ajouter l\'extension » de VRM y mènera.',
    '- **Refusé** : copie le message exact à Claude. Les réponses prêtes sont dans `LISEZMOI.md`. Ne renvoie rien avant.',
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
    'Le 1er janvier 2027, dans les extraits de la documentation officielle donnés par la recherche (les pages entières étaient bloquées, deux essais,',
    'depuis l\'atelier de Claude) :',
    '',
    '- images : https://developer.chrome.com/docs/webstore/images',
    '- compte, adresse postale : https://developer.chrome.com/docs/webstore/set-up-account',
    '- commerçant : https://developer.chrome.com/docs/webstore/program-policies/trader-verification-faq',
    '- confidentialité : https://developer.chrome.com/docs/webstore/cws-dashboard-privacy',
    '- cases de données ajoutées (arrivée annoncée en janvier 2027) : https://developer.chrome.com/blog/cws-updates-dec-2026',
    '- test : https://developer.chrome.com/docs/webstore/cws-dashboard-test-instructions',
    '- distribution : https://developer.chrome.com/docs/webstore/cws-dashboard-distribution',
    '',
    'Pas confirmé : le nombre de caractères permis par case (chaque justification fait moins de 1 000 caractères, par prudence) et le libellé exact des boutons.',
    '');
  return out.join('\n');
}

module.exports = { ANCIEN_PAQUET, fabriquer, SORTIE, taillePng, bloc, tableau, LANGUES, CAPTURES, TUILE, BANDEAU };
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
