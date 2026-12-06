# 2 déc. 2026 · Chasse aux bugs n°2 — « -0,00 € » ne s'écrit plus

**ÉTAT À LA REPRISE** : correctif prêt sur `claude/bug2-monnaie-zero`, PR ouverte, **pas fusionnée** (consigne de Julien :
attendre que « l'autre session ait fini »). Rien à faire de son côté.

## Le défaut
`monnaie()` / `nombre()` de `src/i18n/index.js` (58 appels : espace eBay — totaux net et frais —, vue du comptable,
Argent, retours, fiche acheteur…) passaient la valeur telle quelle à `Intl.NumberFormat`, qui écrit **« -0,00 € »**
pour −0 et pour un reste de calcul flottant (45,3 − 40,1 − 5,2 = −4,4·10⁻¹⁵ ; une somme qui contient un remboursement).
§4.12 et la règle de `montant()` (src/format.js : « un −0 ne s'écrit jamais ») — gardée là, pas ici.

## Le correctif
Dans `nombre` (donc `monnaie`) : une valeur négative dont le texte n'a aucun chiffre non nul s'écrit comme 0. Un vrai
négatif (−0,01 €, −3 €) garde son signe.

## Preuves
`scripts/audit-monnaie-zero.cjs` (nouveau, la vraie fonction importée) : 8 rouges sur le code d'avant, 11/11 verts
après ; `--prouve` 2/2 mutations. Verts : audit-composants, audit-traduction, audit-carte-chiffres, audit-dac7-comptes,
audit-argent-a-venir.
