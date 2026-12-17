# Ce que TOI tu dois faire (au 17 déc. 2026)

Dans l'ordre d'importance. Chaque geste dit où aller et ce que tu dois voir.

## 1. Tout de suite

**Installer l'extension 5.676.0** (les messages Vinted ne sont plus lus depuis le 14 déc.)
1. Télécharge `VRM-extension.zip` (https://vrm.center/VRM-extension.zip), dézippe.
2. Remplace l'ancien dossier VRM-extension par le nouveau.
3. Dans CHAQUE profil Chrome : `chrome://extensions` → ⟳ sur VRM.
4. iPhone (Orion) : `VRM-Orion-dossier.zip`.
5. Sur vinted.fr, ouvre tes **messages une fois dans chacun des 3 comptes**.
Tu dois recevoir « c'est reparti ». Si l'alerte « Lectures de Vinted en panne » revient, dis-le
à l'agent.

Puis, quand elles sortent : **5.677 / 5.678** (filigrane, « compte restreint » dit en clair) et la
version **Vestiaire** (vente expédiée ⇒ « envoyée »). Pour Vestiaire, après l'installation :
ouvre la vente concernée dans « Mes ventes » sur vestiairecollective.com.

**Envoie à l'agent** une capture de l'e-mail « expédié » de Vestiaire (le sujet et la ligne avec
la référence ou le numéro de suivi).

## 2. La base de données (fiches en double d'un second compte)

34 fiches en double sur ton **second** compte VRM (vieille copie d'août). Le script les
sauvegarde puis les retire ; il ne touche ni aux numéros, ni aux ventes, ni à ton compte principal.

**Option A, la plus simple : laisser l'agent le faire.**
1. Sur claude.ai → Réglages → Connecteurs → Supabase.
2. Reconnecte-le en cochant l'**organisation qui contient le projet VRM** (aujourd'hui il ne voit
   que « mes-sejours »).
3. Dis à l'agent « c'est reconnecté, lance la base ».

**Option B, toi-même.**
1. Supabase → projet VRM → Authentication → Users : copie le **User UID** de ton second compte.
2. SQL Editor → colle le fichier `supabase/brouillons/fiches-copie-ancienne-20261212.sql`.
3. Remplace les 6 `<OWNER>` par cet UID, puis « Run ».
4. Tu dois voir **34**, puis **0** à la fin. Sinon, capture et envoie avant toute autre chose
   (une commande d'annulation est en bas du fichier).

## 3. Sécurité (5 minutes, dans les tableaux de bord)

**Supabase → Authentication :**
- Email OTP expiration : **900** secondes.
- Password : longueur minimum **10**, exiger **lettres et chiffres**.
- Rate limits : laisser les valeurs basses proposées.
- Refresh tokens : activer **la détection de réutilisation**.
- Bot protection (captcha) : vérifier qu'il est **activé**.
- (La vérification des mots de passe fuités demande Supabase Pro : facultatif.)

**Vercel → projet VRM → Firewall :** une règle de **120 requêtes par minute par IP** sur `/api/*`.

Supabase → Authentication → Emails : recoller les **12 modèles** (`docs/emails/supabase/LISEZMOI.md`).

## 4. Pour que les gens puissent payer

- Remplir `public/legal/editeur.js` (10 champs) et `src/contact.js` — **tant qu'ils sont vides,
  personne ne peut payer**. Faire relire CGV et formulaire de rétractation.
- Stripe : recréer le prix `vrm_mensuel` à **16,99 €**, poser `STRIPE_SECRET_KEY` sur Vercel,
  régler l'adresse des CGV, passer en mode réel.
- Ta facture Pro : Argent → Factures → « Ma facture » (SIRET, forme, régime de TVA, e-mail).
  Avec la nouveauté « compte pro », VRM lit ton SIRET dans le registre officiel et remplit les
  cases vides ; **le régime (micro/société) et la TVA, c'est toi qui les choisis**.

## 5. Réglages à poser sur Vercel / Supabase

- `EMAIL_INBOUND_SECRET` sur Vercel, et recoller `scripts/gmail-forwarder.gs` (avec sa clé) dans
  la boîte qui fait tourner le script (sinon aucune facture Pro ni lien de preuve d'adresse ne part).
- `RELANCES_SMTP_*` + `RELANCES_EXPEDITEUR` (Brevo, 300 e-mails/jour gratuits).
- Les variables demandées par le nettoyage des données personnelles (PR #2016) : l'agent te
  dira lesquelles.
- Supabase : Site URL `https://vrm.center`, Redirect URLs, SMTP personnalisé, confirmation
  d'e-mail obligatoire. Pour Discord : activer le fournisseur Discord et « Allow manual linking ».

## 6. Une fois, sur chaque site

- vinted.fr : ouvrir « Vendre » une fois (catégories).
- leboncoin.fr : « Mes annonces » sur **chacun** de tes comptes, et « Déposer » une fois.
- vestiairecollective.com : « Vendre » une fois.
- Dans VRM : « Charger les catégories d'eBay ».
- 3 e-mails iCloud en quarantaine : « Vérifié, c'est à moi ».

## 7. Plus tard / facultatif

- Chrome Web Store : compte développeur (5 $), envoyer `VRM-extension-webstore.zip` en « non
  répertoriée » (`docs/web-store/LISEZMOI.md`).
- Migration 016 (mode équipe), pas à pas dans `docs/passation/2026-11-11-equipe-pret.md` §4.
- Migration 052 : facultative.
- À décider : second envoi automatique le dimanche soir ; libellés de la barre du bas à 9 px.
- À confirmer à l'agent : « compte pro » = ton compte **Vinted** professionnel (tu avais dit
  « LinkedIn »).
