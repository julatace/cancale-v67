# 1er déc. 2026 — Achats d'un autre outil Vinted (ext. 5.486.0, `formetiers`) : PHASE 1, la forme

## La demande de Julien (1er déc.)

« Imagine qu'on a des comptes d'achat qu'on ne peut pas connecter à VRM. Si ces comptes sont connectés à un autre
outil Vinted (application web multi-comptes), l'extension pourrait aller sur ces outils quand ils sont connectés et
récupérer tous les achats faits avec ces comptes, les numéros de suivi, etc. — tout ce dont VRM a besoin. Fais-le
parfaitement. » Captures envoyées : une application web (mobile) avec « Pro », barre du bas « Flux · Filtres · Comptes
· Achats · Messages · Plus » ; Messages par compte ; une commande « Payé » avec l'encadré Vinted « Vérifie ta commande
avant le … » ; « Suivi du colis » (transporteur, n° de suivi, état, frise datée) ; « Détails du produit » (ITEM ID,
ID vendeur, prix + frais, total, catégorie, marque, taille, état, pays).

## Les domaines (cherchés, pas devinés)

| outil (nom interne, jamais à l'écran) | domaine | d'où |
|---|---|---|
| `t1` | `getkops.com` (+ sous-domaines) | sa fiche Trustpilot « getkops.com », sa page Apify (« docs : getkops.com/docs »), son extension publique « Kops Filter Exporter » |
| `t2` | `v-tools.com` (+ sous-domaines) | la fiche de « Kops Filter Exporter » : filtres V-Tools lus sur `custom.v-tools.com` et `dashboard.v-tools.com` |

⚠️ Non confirmé : le SOUS-domaine exact de l'application web de chaque outil (celle des captures), et lequel des deux
est celui des captures. D'où les motifs `https://<domaine>/*` + `https://*.<domaine>/*` (le même opérateur, rien
d'autre). Le réseau de la session ne joignait aucun de ces sites : rien n'a été ouvert, aucune forme n'a été vue.
Si l'outil vit sur un autre domaine (ex. une API sur un hébergeur), la phase 1 ne le verra pas — le dire à la
session suivante (le relevé ne garde que le domaine de l'onglet et ses sous-domaines).

## Ce qui est livré (phase 1)

- **Éteint par défaut.** Paramètres du panneau → « Achats d'un autre outil » → **Allumer** ouvre `tiers.html` (page de
  l'extension : seule une page de l'extension peut demander un droit) → **Autoriser** → Chrome demande le droit
  FACULTATIF (`optional_host_permissions` : les 4 motifs, rien d'autre) → le fond enregistre `tiers-forme.js` (monde de
  la page) et `tiers-relais.js` (monde isolé) sur ces motifs (`chrome.scripting.registerContentScripts`).
  **Éteindre** : scripts désenregistrés, droit RENDU (`permissions.remove`), état effacé ; droit retiré dans
  chrome://extensions ⇒ éteint aussi (`tiersAccorder`, au démarrage et sur `permissions.onRemoved`).
- **Ce qui est relevé** quand IL navigue sur l'outil : la FORME des réponses JSON que la page charge elle-même
  (`fetch`, `XMLHttpRequest`), à son domaine ou un sous-domaine : chemins des clés, SORTES des feuilles
  (`texte-chiffres`, `texte-date`, `texte-uuid`, `texte-nombre`, `texte-code3`, `entier`, `booleen`…), longueur des
  listes. Une clé avec un chiffre ou un caractère hors nom de champ ⇒ `#` ; une table (plus de 40 clés, ou des valeurs
  objets de même forme sous des clés qui ne sont pas des rôles connus) ⇒ `table[n]` sous `#` ; l'adresse réduite
  (segments en minuscules seulement, `:x` sinon et TOUJOURS après users/profile/login…, noms des paramètres sans
  valeur) ; `operationName` d'un GraphQL s'il est un nom.
- **Jamais** : une valeur, un pseudo, un message, un cookie, un jeton, un en-tête, un corps de requête, une requête de
  notre part, un clic ou une écriture sur l'outil. La page reçoit sa réponse originale.
- **Rangé** : `harvest_{compte VRM}_forme_tiers_{t1|t2}` = `{ type:'forme_tiers', outil, hote, capturedAt, version,
  phase:1, chemins:[{ api, chemin, methode, op, statut, forme[], vuLe, fois }] }` (40 chemins au plus ; une écriture
  quand une forme est nouvelle, sinon au plus toutes les 10 min ; tampon dans `chrome.storage.local`, §4.9).
- **Phase 2 bouchée** : `achatsTiersCertains()` rend `null` (« pas su ») ; le panneau dit « Import des achats : pas
  encore ». Aucun achat n'est rangé.
- Orion (iPhone) : pas de droit facultatif ni d'enregistrement dynamique ⇒ le panneau dit « Ce navigateur ne sait pas
  le faire » (`optional_host_permissions` retiré du paquet Orion).

## Ce que Julien doit faire (pour que la session suivante écrive la phase 2)

1. Installer l'extension **5.486.0**.
2. Panneau VRM (sur vinted.fr) → **Paramètres** → « Achats d'un autre outil » → **Allumer** → **Autoriser**.
3. Dans le MÊME Chrome, se connecter à l'outil, puis ouvrir, pour UN compte d'achat : **Achats** (la liste), puis
   **une commande** (« Payé »), puis **« Suivi du colis »**, puis **« Détails du produit »** — et la même chose pour
   un deuxième compte d'achat et une commande « Livrée / Completed ». Faire défiler la liste des achats jusqu'en bas.
4. Ouvrir VRM → le panneau montre « Allumé · N page(s) apprise(s) ». Dire à la session suivante : « la forme de
   l'outil est relevée ».
5. (Pour la session suivante) lire, en lecture seule, `app_data?id=like.harvest_*_forme_tiers_*&select=id,data` (des
   formes, aucune valeur) et écrire `achatsTiersCertains` sur ces chemins.

## Le contrat de la phase 2 (à écrire sur la forme RELEVÉE, jamais avant)

- Un achat n'est rendu que s'il porte le **n° de transaction Vinted et/ou l'identifiant d'article (ITEM ID)**, le **n°
  de suivi ET le transporteur**, un montant **en EUR** (autre devise ⇒ écarté et dit, jamais converti).
- Il rejoint les achats de VRM comme achat d'un **« compte d'achat » non connecté** (son identifiant de compte Vinted
  si la forme le donne, sinon le compte nommé dans l'outil), **dédoublonné par n° de transaction / d'article** contre
  les achats Vinted déjà lus ; **jamais rapproché par titre** (§5).
- Ni pseudo d'autrui (vendeur), ni message : seulement les champs d'achat.
- Les champs seront extraits DANS la page (tiers-forme.js) sur une liste blanche de chemins, comme `ventesNettes` de
  vc.js — jamais le corps entier envoyé au fond.

## Limites et précautions

- **Conditions d'utilisation** : lire les pages d'un service tiers, même ses propres données, peut être contraire aux
  conditions de cet outil (et ces outils multi-comptes sont eux-mêmes contraires aux règles de Vinted : un compte
  particulier par personne). La phase 1 ne fait aucune requête, ne lit que ce que SA page affiche déjà dans SON
  navigateur, et seulement après SON accord explicite ; c'est à lui de juger s'il l'allume.
- Le droit facultatif, à l'écran de Chrome, nomme les domaines des outils (texte de Chrome, pas de VRM).
- Un outil qui charge ses données par WebSocket, Server-Sent Events ou rendu serveur (HTML) ne donne aucune forme :
  le panneau reste à « ouvre ses pages Achats » — le dire.
- Une table de pseudos d'UNE seule entrée sous une clé faite de lettres seulement resterait nommée : risque résiduel
  (la clé, jamais la valeur).

## Preuves

- `node scripts/audit-achats-outil-tiers.cjs --mutations` : le vrai background.js (`_fond-vm.cjs`), le vrai
  tiers-forme.js dans une fausse page de l'outil, le vrai tiers-relais.js, un achat INVENTÉ ; A–J verts ; **rouge sur
  `main`** (scripts absents) ; **16/16 mutations rouges** (éteint ignoré, hôte ignoré, valeur gardée, autres sites,
  segments gardés, relais/fond sans contrôle, script fixe, allumé sans droit, droit pas rendu, activer hors
  tiers.html, phase 2 inventée, table de pseudos, clé à chiffres, pseudo après users, nom d'outil visible).
- `scripts/bancs/achats-outil-tiers.cjs` : panneau et tiers.html, 390 tactile et 1512, clair et sombre ; 40 verts ;
  captures regardées.
- audit-coherence, audit-extension-zip, audit-extension-feuille, audit-extension-navigateurs, audit-familles-extension,
  audit-robustesse-extension, audit-paquets-boutiques, audit-quoi-de-neuf, audit-traduction : verts.
