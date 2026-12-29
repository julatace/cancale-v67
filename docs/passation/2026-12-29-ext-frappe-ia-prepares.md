# 29 déc. 2026 — extension : la frappe du N°, les messages préparés qui s'envoient (branche `claude/v18-extnum-29dec`)

## 1. La frappe du N° (comme l'app, `src/natif/frappeNumero.js`)
- `vrm-ui.js` → `globalThis.VRM_FRAPPE` (`CSS_FRAPPE`, `aFrapper`, `frapper`) : un N° donné SEUL est frappé une fois par N° et par
  endroit ; `chrome.storage.local.vrmNumFrappes` = `{ "<N°>": ts }` (île du panneau) et `{ "page:<N°>": ts }` (pastille sur Vinted),
  400 au plus, oubliées après 48 h ; deux pastilles du même N° au même instant : une frappe. `prefers-reduced-motion` ⇒ fondu.
- Île du panneau (`vrm-badge.js`, `frapperNumerotes`) : les N° du lot `numerotes` (`ids.numerotes` = « <annonce>:<N°> ») écrits
  « N° 128 » sous la ligne. ⚠️ Sur Vinted, cette île se tait quand le robot (`vrm-capte.js`, `__vrmRobot`) est là, et le robot ne dit
  pas les `numerotes` (décision du 26 déc., <robot-parle-vrai>) : l'endroit visible au quotidien est la pastille.
- Pastille sur Vinted (`vinted-capture.js`, `frappeSurPage`) : seuls les N° notés par le fond dans `vrmNumNeufs` (`annoncerNumerotes`
  → `noterNumNeufs`, 48 h, 400) sont frappés ; un N° ancien jamais.
- Banc `scripts/bancs/ext-num-frappe.cjs` (N1-N6, 390 et 1512) : rouge sur `main` (20 rouges), rouge par mutation (frappe sans mémoire).

## 2. Page « L'IA » du panneau : un message préparé se lit et s'envoie
- `vrm-badge.js` `lignePrepIa30` : UNE carte par message (jamais collés) — @pseudo lu (ligne, conversation, décision, prochain favori),
  titre lu (ligne, annonce par SON identifiant, conversation ; « — » sinon, jamais « cet article »), le texte (variables remplies),
  puis « Part tout seul vers HH:MM » (décision prévue lue, prochain favori lu) ou « Envoyer ».
- « Envoyer » → action `iaEnvoyerPrepare` du fond = `repondreCarte` (la commande des Messages : onglet vinted.fr, compte de l'onglet,
  conversation de SA boîte, gardes ; « envoyé » seulement relu) puis `iaDeposer({ issue: 'envoye', qui, titre })` : la ligne du journal
  ne reste plus « Préparé ». Texte > 280 caractères ⇒ « Oui, envoyer » d'abord ; une variable pas remplie ⇒ rien ne part, dit.
  « Envoyé ✓ HH:MM » : réponse du fond OK ou décision relue « fait ». Un refus dit sa raison.
- Un favori n'a pas encore de conversation : « Envoyer depuis Favoris » (sa page) ; moteur des favoris allumé ⇒ « Part tout seul ».
- Serveur inchangé (`ISSUES_JOURNAL` suffit). Le pseudo n'est toujours pas écrit à la PRÉPARATION (`ia-en-ligne.js` ne reçoit pas `qui`) :
  l'écran le lit par l'identité de la conversation.
- Banc `scripts/bancs/ext-ia-prepares.cjs` (P1-P10, 390 et 1512) : rouge sur `main` (30 rouges), rouge par mutation (« Envoyé » supposé).
