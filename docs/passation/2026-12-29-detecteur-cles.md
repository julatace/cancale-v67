# 29 déc. 2026 — Détecteur de clés qui bloque la mise en ligne (`audit-aucune-cle`)

**Pourquoi.** Le dépôt est public et l'app part dans chaque navigateur. `audit-secrets.cjs` (données personnelles,
quelques clés) et `audit-secrets-client.cjs` (frontière serveur → navigateur) ne lisent que `src/`, `api/`, `public/`
et l'extension, et sautent les commentaires. Une clé collée dans `docs/`, `scripts/`, `supabase/` ou `.github/`
passait (mesuré : une clé Stripe plantée dans `docs/` et une dans `scripts/` ⇒ les deux anciens audits sortent 0).

**Ce qui est fait.** `scripts/audit-aucune-cle.cjs`, sans réseau, à la manière de gitleaks :
- K1 tous les fichiers suivis par git (`git ls-files`), commentaires compris ;
- K2 aucun `.env` suivi (seuls les modèles `.env.example` / `.env.sample`, lus comme le reste) ;
- K3 le paquet construit (`dist/` ou le dossier donné) ; plus la VALEUR de chaque variable d'environnement au nom de
  secret présente pendant l'audit ne doit pas s'y trouver (fuite `import.meta.env`). Dans la CI (`CI`/`GITHUB_ACTIONS`),
  un paquet absent est rouge.
- Règles : Stripe `sk_`/`rk_`/`whsec_`, jeton Supabase décodé hors `anon`, `sb_secret_`, clé privée PEM (même en
  commentaire) ou JWK, IBAN (mod 97 vérifié), jeton utilisateur et Cert ID eBay, Google (AIza, GOCSPX-, ya29., 1//),
  GitHub, AWS, Slack, Anthropic, OpenAI, Brevo, Photoroom, webhook Discord, mot de passe dans une URL de base hors
  localhost, valeur secrète générique (nom de secret + valeur longue d'entropie ≥ 3,6).
- Seule liste blanche : l'URL publique et la clé `anon` Supabase. Aucun chemin exempté. Une valeur de banc se
  reconnaît à sa FORME (suite 0123456/abcdef, mots « factice », « banc », « exemple »…, base64 qui se lit « banc-cle… »).
- La preuve tourne à chaque lancement (`--sans-preuve` pour la sauter) : copie temporaire `git init`, 14 fausses clés
  plantées une à une ⇒ rouge, 3 mutations du paquet ⇒ K3 rouge, 4 témoins (clé anon, IBAN à contrôle faux, valeur
  d'exemple, base locale) ⇒ vert.
- Le seul faux positif trouvé dans le dépôt : l'IBAN d'exemple allemand de la norme dans
  `scripts/bancs/affiliation-serveur.cjs`, remplacé par un IBAN factice de même contrôle (`DE82370400440123456789`).

**Branché.** `scripts/lancer-audits.cjs` lance tout `scripts/audit-*.cjs` : le job « Audits » de `verifier.yml`
(bloquant, `dist` téléchargé du job « construire ») le passe. `python3 -I scripts/ci-controles.py --diff origin/main`
: rien retiré, une ligne ajoutée (`audit-aucune-cle · bloquant`). Aucun workflow touché.

**Si l'audit est rouge.** Retirer la clé ne suffit pas : elle reste dans l'historique public. La RÉVOQUER chez le
fournisseur, puis la retirer.
