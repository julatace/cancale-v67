# Chrome Web Store — ce que tu fais toi-même (Julien)

Personne ne peut le faire à ta place : c'est ton compte Google, ton argent et ton nom sur la fiche.
Compte environ 1 h la première fois. Coche au fur et à mesure.

## Avant (10 minutes)
- [ ] **Attendre que la version 5.820.0 soit en ligne** (une session Claude te dit quand la branche est fusionnée).
      Tant que ce n'est pas fait, le zip du site est encore la 5.818.0 : ne pas l'envoyer.
- [ ] Ouvrir **https://vrm.center/legal/extension.html** dans ton navigateur. Tu dois y lire ton nom d'éditeur et ton
      adresse e-mail de contact, et aucun « à compléter ». C'est l'adresse de ta politique de confidentialité :
      Google la lit. (Une session Claude doit d'abord y ajouter ce qui manque : voir `fiche.md` §7.)
- [ ] Sur ton compte Google : **https://myaccount.google.com/security** → « Validation en deux étapes » **activée**
      (la console l'exige).
- [ ] Créer sur vrm.center un **compte VRM vide pour la personne de Google qui va tester** : une adresse à toi réservée
      à ça (par exemple ton Gmail avec `+vrmgoogle` avant le `@`) et un mot de passe neuf. Confirmer l'e-mail.
      N'y relier aucun de tes comptes Vinted. Noter l'e-mail et le mot de passe (pas dans le dépôt, pas dans une
      session Claude).

## Le compte développeur (une seule fois, 5 $)
- [ ] Ouvrir **https://chrome.google.com/webstore/devconsole** avec le compte Google que tu garderas pour toujours.
- [ ] Accepter le contrat du développeur, puis **payer 5 $** (une seule fois, pas d'abonnement).
- [ ] Menu **Compte** :
  - [ ] Nom de l'éditeur : `VRM`.
  - [ ] E-mail de contact : l'adresse de contact de VRM (la même que sur la page de confidentialité).
  - [ ] **Vérifier l'éditeur** : Google envoie un lien à cette adresse → **clique-le**. Sans ça, le bouton
        « Envoyer pour examen » reste gris.
  - [ ] Statut **« commerçant »** (VRM est vendu par abonnement). ⚠️ Ton nom, ton adresse et ton téléphone seront
        **affichés publiquement** sur la fiche : mets les mêmes que sur la page des mentions légales.
  - [ ] Enregistrer.

## Envoyer le paquet
- [ ] Télécharger **https://vrm.center/VRM-extension-webstore.zip** (ou le zip `VRM-extension-webstore-5.820.0.zip`
      que la session t'a préparé). **Ne pas l'ouvrir.** ⚠️ Jamais `VRM-extension.zip` (il a un dossier dedans : refusé).
- [ ] Console → **+ Nouvel élément** → choisir ce zip → **Importer**.
- [ ] La page doit dire **Version 5.820.0**. Autre chose, ou un message rouge : s'arrêter et copier le message mot pour
      mot à une session Claude.
- [ ] Noter l'identifiant de 32 lettres de l'extension.

## Remplir les formulaires (tout est à copier-coller depuis `fiche.md`)
- [ ] **Fiche** (Store listing), en français : description (§1.3), catégorie **Outils**, langue Français, icône 128,
      captures 1280×800 dans l'ordre, petite tuile 440×280, site `https://vrm.center`, assistance
      `https://vrm.center/aide`, contenu adulte **Non**. Puis « Ajouter une langue » → Anglais → description (§1.4) +
      captures anglaises.
- [ ] **Pratiques de confidentialité** (Privacy practices) :
  - [ ] Objectif unique (§2).
  - [ ] Une justification par autorisation : 11 cases (§3).
  - [ ] Les sites (autorisations d'hôte) : coller le tableau du §4.
  - [ ] Code distant : **« Non, je n'utilise pas de code distant »** (§5).
  - [ ] Cocher les données collectées exactement comme au §6.1, puis les **trois certifications** (§6.2).
  - [ ] **URL de la politique de confidentialité** : `https://vrm.center/legal/extension.html`.
- [ ] **Instructions de test** : l'e-mail et le mot de passe du compte de test, puis le texte du §8.
- [ ] **Distribution** : gratuit ; visibilité **« Non répertoriée »** ; toutes les régions.
- [ ] **Envoyer pour examen**.

## Après
- [ ] Attendre : quelques jours à 3 semaines pour une première extension de ce genre.
- [ ] **Refusée** ⇒ copier le message exact de Google à une session Claude (ne rien changer toi-même).
- [ ] **Acceptée** ⇒ donner l'adresse de la fiche à une session Claude (elle la pose dans l'app). Ensuite, dans chaque
      Chrome : supprimer la copie installée à la main, installer celle de la boutique, te reconnecter une fois.
- Le zip installé à la main depuis vrm.center continue de marcher quoi qu'il arrive.

## À savoir
- La version de la boutique n'envoie **aucun message tout seul** à une autre personne (favoris, offres, relances) :
  chaque message part sur ton clic. La version installée à la main garde ses automatismes, éteints par défaut.
- Les conditions de Vinted interdisent les outils externes sans son accord : Vinted peut signaler la fiche et Google la
  retirer, même après acceptation.
