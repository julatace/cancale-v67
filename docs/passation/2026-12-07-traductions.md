# 7 déc. 2026 — lot « traductions » (textes affichés de travers)

Branche `claude/fix-traductions`. Six défauts, tous mineurs (texte d'écran, aucun chiffre ni geste faussé).
Garde commune : **`scripts/audit-traduction-appels.cjs`** (nouveau), lu sur les vrais appels de `tr()` de `src/`
(parseur Babel) et les cinq dictionnaires.

| # | bug | cause | correctif | contrôle |
|---|---|---|---|---|
| 1 | Ma journée : « Vinted pas relu sur X depuis {depuis} » | la ligne « colis-limite » passait `heures` à `envois.aConfirmer`, qui attend `{depuis}` ; `remplir()` laisse un motif sans variable tel quel | `depuis: depuisAConfirmer(fraisV.heures)` (comme les trois autres appels de la clé) — `src/ecrans/Comptabilite.jsx` | A |
| 2 | Agent de publication : « Leboncoin exige « {champ} » » | `champ` (posé par `appliquerFormulaireLbc`) jamais passé, l. 255 et 364 | `champ: p.refus.champ \|\| ''` aux deux appels — `src/ecrans/PublierAgent.jsx` | A (famille `agent.refus.` entière) |
| 3 | eBay en série : « {faits} sur 5 faites » | la clé dit `{faits}`, l'appel passait `faites` | `{ faits: faites, n }` — `src/ebay/SeriesEbay.jsx` | A |
| 4 | en/es/it/de : « 12 reviews· 3 negative », « 120 €on 5 sales » | 16 pluriels collés à un texte : l'espace de tête du français gardée dans `one`, perdue dans `other` | espace remise dans chaque forme (16 clés × 4 langues, doublons de fichiers compris) | C (forme par forme) |
| 5 | Vente en main propre : « comptée vendue et encaissée le 7 déc. » | mot interdit à l'écran (CLAUDE.md §5, `src/libelles.js` `ecartes`) ; audit-urssaf ne lit pas les dictionnaires | « reçue le {jour} » (fr), recibido / ricevuto / erhalten (en disait déjà « received ») | D |
| 6 | « Sorti car parti · 1 250 » (pluriel faux au-delà de 999, français) | `n: nombre(x)` donne « 1 250 » ⇒ `Number()` = NaN ⇒ 0 ⇒ `one` | nombre brut (`remplir()` le formate déjà) : `stp.sortis.titre`, `sm.voirAutres` ×2, `rgt.resumeArticles`, `eauto.masse.obs`, et le même défaut trouvé par l'audit sur `cal.autreSite.*` (`CalendrierSemaine.jsx`) | B |

Exception tenue par l'audit : `fa.msg.variables` affiche VOLONTAIREMENT « {lien} » (nom de la variable du modèle
de message, facture Pro) — `ACCOLADES_VOULUES`.

## Preuve
- Sur le code d'avant (origin/main, avant tout correctif) : `node scripts/audit-traduction-appels.cjs` ⇒ 7 rouges
  (A : SeriesEbay:62, Comptabilite:23609, PublierAgent:255/364 ; B : 8 appels ; C : 16 clés dans chacune des
  4 langues ; D : `ia.vm.regle`). Après chaque commit, le contrôle correspondant passe ; à la fin : tout vert.
- `npx vite build`, `audit-traduction` (50 verts), `audit-coherence`, `audit-ebay-series`, `audit-publier-agent`,
  `audit-ebay-automatismes`, `audit-calendrier-semaine`, `audit-agent-rangement`, `audit-stock-etiquetage`,
  `audit-aujourdhui`, `audit-fiabilite-1dec`, `audit-idees29`, `audit-urssaf`, `audit-monnaie-zero` : verts.
  `audit-vente-main-propre` : 40 verts, 1 rouge **d'environnement** (`pdfjs-dist` absent de `node_modules` ici).

Geste de Julien : aucun.
