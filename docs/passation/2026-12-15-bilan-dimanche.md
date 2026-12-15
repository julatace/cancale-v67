# 15 déc. — « Bilan du dimanche » (bilan-dimanche)

**Choix de Julien (15 déc.)** : chaque dimanche soir, une notification (et l'écran qu'elle ouvre) donne
vendu cette semaine, le bénéfice avec sa couverture, ce qui dort, et 3 gestes pour la semaine.

## Ce qui existait déjà (mesuré avant de coder)

- Le bilan de la semaine partait DÉJÀ le dimanche soir (26 oct.) : `api/ship-reminders.js` `bilanDeLaSemaine(…, soir=true)`,
  appelé par le cron du soir (`/api/rappel-soir` → `?moment=soir`, 18:00 UTC) et ses relances (pg_cron `vrm-relances-soir`,
  `.github/workflows/relances-soir.yml`) ; le lundi matin en rattrapage, une clé de dédoublonnage par semaine.
- **Aucun second cron** : `vercel.json` en a deux (matin 05:00, soir 18:00), le plan Hobby n'en garantit que l'heure ;
  le bilan est greffé sur le cron du soir. La ligne « Décider : second cron le dimanche soir » de CLAUDE.md est retirée.
- 12 fonctions dans `api/` : inchangé (aucune route ajoutée).
- Vendu = `ventesFaites` (miroir refabriqué `api/_lib/ventes-regle.js`, non modifié), ce qui dort = `dormentDe`
  (publication `vrm_paires_dorment`). Le texte de la notification est refait dans la langue du compte par
  `redigerBilanSemaine` (api/_lib/argent-notif.js), 90 caractères au plus.
- L'écran « Ma semaine » (src/MaSemaine.jsx) montrait déjà vendu, bénéfice brut (couverture « 2 sur 3 »), qui dorment.

## Ce qui change

1. **Bénéfice brut de la semaine côté serveur** — `beneficeSemaine` (api/_lib/bilan-semaine.js) : la publication
   `vrm_benefice_jours.jours` (Ventes, son propriétaire), `beneficeDesJours` (copie refabriquée) puis `chiffreBrut`
   (src/beneficeNoms.js) : la règle de la tuile de Ma semaine. **Jamais « au moins » devant un bénéfice** (13 nov.,
   une vente au prix d'achat inconnu peut être à perte) : la couverture « (2 sur 3) ». Si la publication est en retard
   sur les ventes (2 publiées, 3 vendues), la couverture se dit sur 3. Publication absente ou illisible ⇒ rien d'écrit
   (jamais « 0 € »). `main` est lue par projection (`vrm_benefice_jours:data->vrm_benefice_jours`, ajouté à `MAIN_BILAN`).
2. **Les gestes** — une règle, `src/gestesSemaine.js`, importée par le serveur (`gestesDuBilan`) et l'écran
   (`gestesPourEcran`, src/maSemaine.js). Liste FERMÉE, au plus 3, dans l'ordre de l'urgence :
   colis à envoyer (la composition du widget côté serveur, `vrm_colis_aposter` côté app) → prix d'achat à noter (ventes
   de la semaine sans prix d'achat dans la publication) → articles qui dorment. Un fait pas su ne donne aucun geste ;
   « Rien d'urgent cette semaine » ne se dit que si tout est lu. Aucun geste refusé en §3.
3. **La notification** (fr ; en/es/it/de) : « Vendu 94,50 € (3 ventes) · bénéfice brut 39 € (2 sur 3) · 2 colis à envoyer
   · +2 gestes ». À 90 caractères, les morceaux ENTIERS se gardent par priorité : colis à envoyer (la règle du 7 déc.,
   « le geste d'abord », tenue par audit-mails-bilan-masse N5), vendu, bénéfice, les autres gestes, qui dorment, reçu ;
   affichés dans l'ordre vendu · bénéfice · colis · gestes · qui dorment · reçu. Sans colis : « 3 gestes à faire ».
   Le toucher ouvre Ma semaine sur cette semaine, qui nomme chaque geste.
4. **L'écran Ma semaine** : un widget « Pour la semaine » sous « qui dorment », trois rangées entières (44 px+), chacune
   ouvre l'écran du geste (Colis, Ventes, Annonces). Montré pour la semaine en cours et celle qui vient de finir.
   ⚠️ Relecture du coordinateur (même jour, §7 « un nombre, une place ») : à l'écran, le prix d'achat à noter reste à
   la tuile « Bénéfice brut » (« 2 sur 3 · Saisir les prix d'achat ») et la rangée est retirée (la notification la
   garde) ; la tuile « qui dorment » s'efface quand la rangée est là. Icônes de l'app (`box`, `euro`, `sleep` d'ICON_PATHS,
   par `Icon`), jamais « $ ». Banc : contrôle U « chaque fait une seule fois » + « aucun nombre deux fois » (16 KO sur
   l'avant). « au moins 70 € » de la tuile Bénéfice est laissé (la couverture est dite à côté).
5. **Paramètres → Notifications** : une ligne « Bilan du dimanche » (famille `bilan`, allumée par défaut), dans le
   groupe « Ventes, argent et rappels ». `HERITE.bilan = 'rappels'` : qui avait coupé « Rappels » la garde coupée.

## Preuves

- `scripts/audit-bilan-dimanche.cjs` EXÉCUTE `api/ship-reminders.js?moment=soir` sur une fausse base à la forme de
  PostgREST (projections, `meta->>`, `like`, `owner=eq.`) : 30 contrôles, dont lecture KO ⇒ rien envoyé ni mémorisé,
  `main` jamais en `select=data`. Rouge sur origin/main (8 échecs) ; mutations prises (couverture sans les ventes,
  0 vente publiée = 0 €, `main` KO lue comme vide, héritage retiré, « qui dorment » pas su compté).
- Captures 390 et 1512 px, clair et sombre : `scripts/bancs/bilan-dimanche.cjs`.

## Ce qui n'est pas fait

- Les colis à retirer (achats) ne sont pas un geste : le serveur devrait relire la publication `vrm_colis_retirer`
  par la règle du widget, et l'écran Ma semaine ne la lit pas. À ajouter si Julien le veut (une ligne dans
  `GESTES_SEMAINE`, la lecture côté serveur existe dans `colisDuResume`).
