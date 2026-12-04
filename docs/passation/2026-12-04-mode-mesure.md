# 4 déc. — « Mesurer les pages, 24 h » et « Déclaré par Vinted » (DAC7) · extension 5.543.0

Branche `claude/mode-mesure`. Demande de Julien, mot pour mot : « n'hésite pas à me faire des extensions de test pour
scrapper tous les sites comme lbc vestiaire et vinted, je pense aux montants dac7 pour vinted par exemple qui sont
transmis dans les paramètres etc ».

## 1. « Mesurer les pages, 24 h » (dans l'extension VRM, pas une 2e extension)

Une deuxième extension n'aurait pas la connexion VRM : c'est un **interrupteur** dans **Paramètres du panneau**
(`vrm-badge.js`, `mesureHtml`), **éteint par défaut**, qui **s'éteint seul 24 h après** (alarme `vrm-mesure-fin`, et
constat `finMesureSiEchue` à chaque passage : le service worker a pu dormir).

Allumé, sur vinted.*, leboncoin.fr, vestiairecollective.com, la **page** note la FORME de chaque réponse JSON qu'elle
reçoit déjà de son propre site (`noteMesure`, dans les crochets fetch/XHR existants d'`inject.js`, `lbc-inject.js`,
`vc-inject.js`) :

- méthode, hôte, chemin (un nombre, un uuid, un segment qui porte 3 chiffres ou plus ⇒ `:id` ; ce qui suit
  `/member/`, `/user/`… ou ne ressemble pas à un mot ⇒ `:x`), **noms** des paramètres, statut ;
- la forme du corps : chemins des clés (`$.user.address.city`), **type** de chaque feuille (string, number, boolean,
  null), longueur des listes, profondeur 6, 120 entrées. **Jamais une valeur** (ni texte, ni montant) ; une clé qui
  ressemble à une donnée (2 chiffres de suite, @, espace…) devient `{k}`, un objet-dictionnaire n'a qu'une entrée `{k}`.

La règle est UNE : bloc `<mesure-regle>`, le même texte dans les trois pages et dans le fond (l'audit l'exige).
L'heure de fin est posée par le FOND seul (`vrmMesure` dans `chrome.storage.local`) et dite à la page par le canal de
l'extension (`content.js` → canal privé ; `lbc-relay.js` → canal privé ; `vc.js` → `postMessage` à la même origine).
Une page qui forgerait « allumé » n'obtient rien : le fond **jette tout** quand son état est éteint.

Le fond (`recevoirMesure`) **rebâtit** chaque entrée (`entreeMesure` : site pris de l'ONGLET, hôte du site exigé, règle
rejouée, champ inconnu jeté), cumule **par site et par chemin** (une forme par chemin = union des clés vues, vues,
statuts, première et dernière vue ; 200 chemins au plus), et publie au plus une fois par minute, et à l'arrêt, la ligne
**`harvest_{compte}_mesure_{site}`** (`site` = `vinted` · `leboncoin` · `vestiaire` ; compte : jeton Vinted du domaine,
compte privé Leboncoin de l'onglet, compte Vestiaire de l'onglet, sinon `inconnu`), **300 Ko au plus** (`coupe: true`
si on a dû couper). **Aucune requête vers le site, aucun clic, aucun budget consommé.**

Lire en base (lecture seule) : `select id, data->>'nChemins', data->'chemins' from app_data where id like 'harvest_%_mesure_%'`.

## 2. DAC7 Vinted — « Déclaré par Vinted »

**Forme jamais mesurée** : aucune source publique ne documente la réponse de Vinted (recherche du 4 déc.). On n'invente
rien :

- **Extension** (`inject.js` `noteDac7`, fond `rangerDac7`) : quand SA page reçoit (GET, 2xx, JSON) la réponse d'un
  chemin qui parle de DAC7 / fiscalité (`/dac7|dac-7|dpi|tax|fiscal|impot/`), le fond en range une **capture BORNÉE**
  (`dac7Borne`) dans **`harvest_{compte}_dac7`** (une capture par chemin, 6 au plus) : la structure, les **nombres et
  montants**, les dates de période, les codes de devise, les booléens — **jamais un texte** (nom, adresse, n° fiscal,
  IBAN, e-mail, téléphone, naissance), jamais une valeur sous une clé d'identité.
- **App** (`src/dac7Vinted.js`, règle pure ; `src/Dac7DeclareVinted.jsx`, lecture) : lecteur **tolérant** écrit sur la
  forme PUBLIQUE de la déclaration DAC7 (schéma DPI de l'OCDE, directive (UE) 2021/514 : `ReportingPeriod`,
  `NumberOfActivities.NumbQ1…Q4`, `Consideration.ConsQ1…Q4`), ses variantes snake_case, les formes plates (`year`,
  `number_of_sales`, `total_amount {amount, currency_code}`), une carte par année. Il ne rend un chiffre que s'il trouve,
  sans ambiguïté, pour une année, UN nombre ET UN montant en euros ; sinon « pas su ».
- **Où** : Comptabilité → **DAC7**, dans la carte de **chaque compte Vinted**, sous « Ventes » et « Montant » calculés par
  VRM : « Déclaré par Vinted : N ventes · X € (lu le …) » et « Écart avec VRM : ±k ventes · ±Y € » s'il y en a un
  (seulement quand le compteur de VRM ne manque de rien). Trois états : lecture… · « — · ouvre Paramètres → DAC7 sur
  Vinted » (jamais 0) · lu. Aussi dans la carte du registre annuel (Comptabilite.jsx `CarteSeuilsVinted`) — ⚠️ mesuré :
  le banc `seuils-vinted.cjs` n'atteint plus ce registre (le menu « Outils » de l'ancien écran Ventes n'est plus rendu ;
  ce menu n'est pas touché par ce lot) ; pas corrigé ici, hors périmètre. La preuve d'écran est le banc `dac7-comptes`.
- Aucune couleur nouvelle (classes de la carte DAC7). `tr()` 5 langues (`src/i18n/langues/*/dac7Vinted.js`).

**Ce qu'il reste** : quand Julien aura ouvert Paramètres → DAC7 sur Vinted avec le mode mesure allumé, lire
`harvest_*_mesure_vinted` (le chemin et la forme exacts) et `harvest_*_dac7` (la capture bornée), et aligner
`RE_DAC7_CHEMIN` et le lecteur sur la vraie forme si elle diffère.

## Preuves

- `scripts/audit-mode-mesure.cjs` — 27 verts : vrais scripts de page et relais des 3 sites dans Chromium, réponses
  PIÉGÉES (pseudo, nom, adresse, e-mail, téléphone, message, montant, identifiants, IBAN) ⇒ rien de lisible relayé ni
  écrit ; aucune requête de plus ; éteint ⇒ rien ; 24 h ⇒ éteint seul (page et fond). 7 mutations rouges
  (valeur-feuille 13, cle-brute 9, chemin-brut 12, sans-fin-page 2, sans-fin-fond 1, fond-brut 3, corps-brut 6).
- `scripts/audit-dac7-vinted.cjs` — 18 verts : page → fond → ligne → lecteur bout à bout sur la forme DPI ; aucun texte
  ni identifiant dans la ligne ; formes plates, carte par année ; forme inconnue, ambiguïté, autre devise, sans année ⇒
  pas su. 7 mutations rouges (texte-garde 2, cle-sensible 2, tout-chemin 3, ambigu 2, devise 2, pas-su-zero 2,
  trimestres 3).
- Les deux audits **rouges sur `origin/main`** (arbre `git archive`, l'audit copié dedans).
- Banc `dac7-comptes.cjs` — 90 verts, 1512 et 390 px, clair et sombre (captures regardées).

## Geste de Julien

1. Installer l'extension **5.543.0** (remplacer le dossier, ⟳ dans chaque Chrome).
2. Panneau VRM → Paramètres → **« Mesurer les pages, 24 h »** : allumer.
3. Ouvrir les écrans voulus sur chaque site : sur Vinted **Paramètres → DAC7 / informations fiscales**, Mes commandes,
   le porte-monnaie, les messages ; sur Leboncoin Mes annonces, Mes transactions, les messages ; sur Vestiaire Mes
   articles, Mes ventes, les messages. La mesure s'éteint seule au bout de 24 h.
