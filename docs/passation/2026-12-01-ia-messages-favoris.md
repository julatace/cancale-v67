# « Écrire avec l’IA » — les messages aux favoris avec la clé du vendeur (1er déc. 2026)

Julien : « un endroit où on peut connecter une clé API (Gemini, Claude, ChatGPT), comme ça les messages aux favoris se créent automatiquement ».

C’est la **seule exception** à « aucune IA serveur » du 28 nov. (`api/ai.js`, `audit-ia-sans-cle`, partie E qui la borne) et elle reste dans §2.9 : la clé est celle **du vendeur**, collée par lui, chiffrée sur le serveur, jamais relue par le navigateur ; aucune variable d’environnement n’est lue comme clé d’IA (jamais celle de Julien).

## Ce qui est livré (branche `claude/ia-messages-favoris`)

| pièce | fichier |
|---|---|
| serveur : coffre, essai, plafond du jour, génération relue | `api/_lib/favoris-ia.js` (mode `favoris-ia` de `api/compte.js`, aucune fonction `api/` en plus) |
| app : l’écran Paramètres → Messages aux favoris → « Écrire avec l’IA » | `src/FavorisIaReglage.jsx`, `src/favorisIa.js`, textes `src/i18n/langues/*/favorisIa.js` |
| lien direct | `https://vrm.center/?tab=settings&section=ia` (celui du panneau de l’extension, PR #1573), aussi `?tab=settings&reglage=favoris-ia` |
| preuve | `scripts/audit-favoris-ia.cjs` (exécuté, `--mutation`), banc `scripts/bancs/favoris-ia.cjs` |

Rangement en base (`app_data`, clé de service) : `favoris_ia_cle` (chiffré AES-GCM, usage `favoris-ia-v1`, fournisseur, 4 derniers caractères, dernier essai), `favoris_ia_reglages` (`actif`, `ton`, `plafond`), `favoris_ia_usage` (`jour`, `n` : des nombres seulement). `favoris_ia_cle` est dans les SECRETS de l’export et de la sauvegarde.

Modèles par défaut (milieu de gamme, réglables par variable d’environnement côté serveur) : Claude `claude-sonnet-5-5` (`FAVORIS_IA_MODELE_CLAUDE`), ChatGPT `gpt-5-mini` (`FAVORIS_IA_MODELE_CHATGPT`), Gemini `gemini-2.5-flash` (`FAVORIS_IA_MODELE_GEMINI`). Plafond de l’installation : `FAVORIS_IA_PLAFOND_JOUR` (200 par défaut) ; celui du vendeur : 50 par défaut, réglable de 1 au plafond de l’installation.

## Le contrat pour l’extension

`POST https://vrm.center/api/compte?mode=favoris-ia`, en-têtes `Authorization: Bearer <jeton de la session VRM>` (celui de `session-extension`), `Content-Type: application/json`. CORS : l’origine de l’extension est déjà admise (`corsExtension`).

Requête :

```json
{
  "action": "generer",
  "article": { "titre": "Nike Air Max 90", "taille": "42", "prix": 60 },
  "offrePct": 10,
  "prixOffre": 54,
  "langue": "fr",
  "devise": "EUR",
  "ton": "poli"
}
```

`article.titre` obligatoire ; le reste facultatif. `langue` = la langue de la conversation (code à 2 lettres ; inconnue ⇒ `fr`). `ton` facultatif (`poli` · `court` · `decontracte`, sinon celui des Paramètres). **N’envoyer aucun pseudo ni la conversation** : rien d’autre n’est lu.

Réponses (toujours `Cache-Control: no-store`) :

| code | corps | l’extension fait |
|---|---|---|
| 200 | `{ "ok": true, "source": "ia", "fournisseur": "claude", "langue": "fr", "ton": "poli", "message": "…", "variantes": ["…", "…"], "utilises": 12, "plafond": 50 }` | propose `message` (et les variantes), SON toucher envoie comme avant |
| 200 | `{ "ok": false, "raison": "pas-de-cle" \| "eteint" \| "plafond" \| "fournisseur" \| "sortie-refusee" \| "illisible", "detail"?: "refusee" \| "credit" \| "limite" \| "modele" \| "indisponible" \| "injoignable" \| "requete" \| "illisible" \| "refus", "repli": "modeles", "message": "phrase en français" }` | prend ses **modèles habituels** (`choisirMessageFavori`) |
| 400 | `{ "erreur": "article" }` | modèles |
| 401 / 503 `connexion-injoignable` | session | modèles |
| 402 | `{ "erreur": "abonnement", "repli": "modeles" }` | modèles |
| 503 | `{ "erreur": "pas-su", "repli": "modeles" }` | modèles |

Chaque message : ≤ 220 caractères, aucun lien, e-mail, téléphone, `{trou}`, aucun nombre absent de l’article (pas de prix, de taille ni de remise inventés). Une variante fautive est écartée seule ; un message principal fautif ⇒ `sortie-refusee`. Chaque appel `generer` compte dans le plafond du jour (compté AVANT l’appel au fournisseur).

Autres actions (l’écran de l’app) : `GET` (statut), `poser {fournisseur, cle}`, `tester`, `reglages {actif?, ton?, plafond?}`, `retirer {confirme: true}` (toujours permis). Aucune ne rend la clé : `{etat, fournisseur, fin, at, verif, verifAt, actif, ton, plafond, plafondMax, utilises}`.

## Mesuré, et ce qui reste
- Depuis le conteneur de la session, `api.openai.com` est **refusé par le proxy de sortie** (403 au CONNECT) ; `api.anthropic.com` et `generativelanguage.googleapis.com` répondent (401/403 sans clé). Sans effet sur Vercel ; si un jour l’hébergeur ne joint pas un fournisseur, la route le dit (`detail: "injoignable"`) et les modèles partent.
- Aucun essai avec une vraie clé (aucune dans le dépôt, aucune utilisée) : les bancs servent des fournisseurs simulés à la forme documentée.
- Le compteur vit dans une ligne du vendeur : un vendeur qui la réécrirait lui-même ne contournerait que SON plafond, sur SA clé.
- L’extension n’est pas modifiée ici : elle appellera `generer` avant ses modèles (autre chantier).
