# Ce que lui seul peut faire (du plus urgent au moins urgent)

Ne jamais lui demander de coller une clé dans la conversation : seulement dans GitHub, Vercel, Supabase ou Stripe.

1. **Installer l'extension 5.501.0 dans CHAQUE Chrome** (un était encore en 5.474), puis ouvrir « Mes commandes »
   sur Vinted (Vendus, puis Achetés) sur chaque compte.
2. **Sauvegardes** : poser les secrets GitHub `SUPABASE_DB_URL` et `SAUVEGARDE_PHRASE` (les sauvegardes échouent
   depuis le 17 nov.).
3. **Paiement** : remplir `public/legal/editeur.js` et `src/contact.js` ; Stripe : `STRIPE_SECRET_KEY`, prix
   `vrm_mensuel` 16,99 €, `vrm_solo_annuel` 169,90 €, `vrm_pro_annuel` 199,90 €, portail, webhook
   `invoice.payment_failed`, couper les e-mails Stripe en double.
4. Supabase : modèles d'e-mail (dont Confirm signup), notifications de sécurité, Site URL `https://vrm.center`.
5. Vercel : `EMAIL_INBOUND_SECRET`, `RELANCES_SMTP_*`, `RELANCES_EXPEDITEUR` ; activer Analytics ;
   `RELANCES_INSCRITS=1` seulement s'il veut la série « inscrit sans abonnement ».
6. Migrations en attente : 043 (partenaires), 016 (mode équipe), 052 (« B007 » en base, facultative).
7. Supprimer la branche `claude/bug3-sonde-webkit` sur GitHub (suppression refusée à la session).
