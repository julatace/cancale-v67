# 2 déc. — Adresses réelles retirées du dépôt (lot `claude/retrait-adresse-reelle`)

Julien : « oui, fais tout bien ». Le dépôt est **public**.

## Ce qui est fait
- **Une adresse de relais iCloud de Vinted** (sans doute réelle, forme `…_at_…@icloud.com`) était écrite dans
  `api/_lib/lire-email.js` (commentaire), `scripts/audit-transporteurs.cjs` (test) et `docs/journal-2026.md`.
  Remplacée par un jeton inventé de la même forme (`…_exem0001`, `…_exem0002`). La règle (`demasquerRelais`)
  reconnaissait déjà un **motif** (domaines de relais), jamais l'adresse : rien n'a changé dans le code.
- Autres données réelles remplacées par du fictif (`exemple.test`, `boite-a@` … `boite-e@`) : l'e-mail du compte
  vendeur, ses boîtes de réception (journal, historiques, tests, commentaires, `supabase/README.md`, commentaire de
  la 002), le nom de l'équipe Vercel et son identifiant ; dans `apps-script.gs` (ancien script Firebase, plus
  utilisé) l'adresse postale, le SIRET et l'e-mail en copie deviennent « À REMPLIR » / fictif.
- Gardien `scripts/audit-donnees-reelles.cjs` : il ne contient que des **empreintes** (sha-256 tronquées), jamais
  le texte ; il rougit si l'une de ces données revient (rouge sur `origin/main` d'avant : 8 endroits), et vérifie
  qu'un relais FICTIF de la même forme est toujours reconnu.

## Ce qui reste (à décider)
- **L'historique git les garde** (dépôt public). Le réécrire serait destructeur (toutes les branches, toutes les PR) :
  pas fait. Seul Julien peut décider de rendre le dépôt privé.
- Les **pseudos Vinted** de ses comptes restent écrits dans des dizaines de fichiers, dont le code de l'app et de
  l'extension (commentaires, bancs, migration 023). Ils sont publics sur Vinted ; les retirer demande un lot à part
  (avec une version d'extension). Pas fait ici.
- `vrm.exemple00@…` est l'adresse de contact PUBLIQUE de VRM (mentions légales) : gardée.

## ÉTAT À LA REPRISE
Branche poussée, PR ouverte, **non fusionnée** (consigne : attendre que « l'autre session a fini »).
