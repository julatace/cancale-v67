# Réception collective — la boîte collective de VRM

## État de mise en service

Le script est testé avec une simulation Gmail et les routes VRM. Modifier le dépôt et publier VRM ne modifie pas le projet Google Apps Script installé dans Gmail. L’administrateur doit installer le fichier dans Google ; ne transmettre aucun mot de passe ni code de double authentification dans le chat.

Si le diagnostic répond `cle-non-configuree`, configurer la même clé des deux côtés. Le nouveau protocole `gmail-shared` refuse de confirmer sa réception tant que ce paramètre manque. L'ancien canal reste compatible pendant cette préparation : ne pas annoncer une migration Gmail terminée avant les étapes ci-dessous.

## Activation par l'administrateur dans Google et Vercel

1. Garder une copie du script et des déclencheurs Google actuellement installés. Ne supprimer aucun email ni libellé pour repartir de zéro.
2. Dans `script.google.com`, connecté à la boîte collective, mettre à jour le projet de transfert avec `scripts/gmail-forwarder.gs` (copie téléchargeable : `/VRM-gmail-forwarder.gs`). (12 déc.) Dans **Paramètres du projet → Propriétés du script**, poser `VRM_BOITE_COLLECTIVE` = l'adresse de cette boîte (la même que `VITE_VRM_BOITE_COLLECTIVE` sur Vercel) : sans elle, le script s'arrête et le dit.
3. Dans l'éditeur Apps Script, **Services → Ajouter un service → Gmail API**. Autoriser les accès Google demandés. Le script utilise Gmail message par message et non des déplacements de conversations entières.
4. Si une clé de réception existe déjà, conserver sa valeur. Sinon, exécuter `preparerCleReceptionVRM` : une clé est créée dans les propriétés du script, sans être imprimée dans les logs. Copier sa valeur depuis **Paramètres du projet → Propriétés du script** vers la variable **EMAIL_INBOUND_SECRET** du projet Vercel, environnement Production, puis redéployer. Si un autre collecteur (Cloudflare ou autre) est utilisé, y configurer aussi cette même clé. Ne jamais la committer, l'inclure dans une capture ou la transmettre dans le chat.
5. La propriété Google **EMAIL_INBOUND_SECRET** et la variable Vercel doivent être identiques. La constante `SECRET` du fichier public reste vide.
6. Facultatif : propriété **VRM_START_DATE**, au format AAAA-MM-JJ, pour une date de départ collective. Le script collectif ne reprend pas le réglage d'import personnel d'un utilisateur. Le défaut historique reste 2026/07/15, et les anciens messages déjà labellisés `vrm-traite` ne sont pas rejoués automatiquement.
7. Exécuter **verifierInstallationVRM**. Elle vérifie le compte Google et le diagnostic VRM v2, sans transférer ou envoyer d'email.
8. Exécuter **installerVRM**. Elle conserve un seul déclencheur `forwardVintedEmails` toutes les cinq minutes ; les autres déclencheurs sont conservés.
9. Vérifier avec le prochain email réel provenant d'une règle de transfert déjà validée. Regarder l'exécution Google, puis les libellés et l'écran VRM correspondant. Ne pas créer de fausse vente en production pour tester.

La configuration de la clé doit être coordonnée avec le remplacement du script existant : un ancien script sans clé ne sera plus accepté dès que la clé serveur est activée. La conservation des messages et la reprise du transfert doivent être contrôlées à cette étape.

## Ce que le nouveau collecteur garantit dans ses tests

- Vérifie le compte Google avant de déplacer ou transmettre un message.
- Verrou de passage : deux déclencheurs ne travaillent pas simultanément.
- File limitée à 80 nouveaux messages et 20 reprises par passage, avec budget de temps. Les reprises utilisent un curseur, réinitialisé si Gmail le refuse. Les quotas Google restent applicables ; ce n'est pas une capacité illimitée.
- Préserve To, Cc, Delivered-To, X-Original-To, Message-ID, texte, HTML et pièces jointes. Aucun tronquage silencieux des pièces jointes : un message trop volumineux reste à réessayer dans Gmail.
- Envoie l'original à VRM avec la clé dans un en-tête, sans l'inscrire dans l'URL. VRM renvoie le même Message-ID et une empreinte SHA-256 du contenu JSON reçu, uniquement après confirmation de ses écritures. Le script vérifie l'identité, l'empreinte et `stocke:true` ; un simple HTTP 200 ne suffit plus.
- L'empreinte vérifie le **transport du contenu**, pas une copie brute intégrale en base. VRM conserve les données métier extraites et ses archives prévues ; l'original reste dans Gmail, récupérable après archivage.
- Une réponse illisible, une identité différente, une empreinte différente, un échec de stockage ou de classement laisse le message récupérable. Son identifiant est conservé pour la reprise idempotente.
- (1er nov. 2026) Les confirmations Google de transfert (`forwarding-noreply@google.com`) partent à VRM avec l'en-tête `Authentication-Results` : VRM rend le **code de validation** au vendeur qui a **confirmé** l'adresse source que Gmail nomme, dans son écran (Paramètres → Réception des emails → Configurer → étape « Activer le transfert ») ; adresse pas encore confirmée ⇒ quarantaine réclamable ; message non signé par Google ⇒ quarantaine sans destinataire. Le message reçoit le libellé `vrm-configuration` seulement sur l'accusé de VRM. Aucun lien de validation n'est ouvert ni rangé (il est retiré du texte). Règle : `api/_lib/transfert-gmail.js`, audit `scripts/audit-vendeur-neutre.cjs` (C).
- Les messages confirmés sont classés `vrm-achats`, `vrm-ventes`, `vrm-bordereaux`, `vrm-versements`, `vrm-colis`, `vrm-messages`, `vrm-offres`, `vrm-informations` ou `vrm-a-verifier` ; les échecs reçoivent `vrm-a-reessayer`.
- Le ménage par défaut **archive** seulement les messages portant le nouveau libellé de preuve `vrm-confirme-v2`, au-delà de six jours. Il ne déplace jamais tout le fil et ne considère pas l'ancien libellé seul comme une nouvelle preuve. Les messages à vérifier et à réessayer sont exclus de l’archivage. Le mode corbeille est bloqué tant qu’aucun contrôle d’archivage documentaire complet n’est implémenté.
- La facturation Pro préexistante reste limitée par le serveur au propriétaire de l'installation. Ce chantier ne crée pas d'envoi de facture pour les autres utilisateurs. (1er nov.) Le serveur ne met « en file d'envoi » que les factures du propriétaire ; pour un autre vendeur la facture reste un brouillon, l'interrupteur « Envoi automatique » ne lui est pas proposé et l'app lui dit d'ouvrir la facture et de l'envoyer lui-même.
- La propriété privée **VRM_DERNIER_PASSAGE** expose les compteurs de confirmations, à vérifier, échecs, échecs de classement et l'heure de fin. Elle ne contient ni mots de passe, ni corps des emails.

## Attribution aux utilisateurs

La boîte collective, y compris ses variantes Gmail avec points, `+étiquette` ou `googlemail.com`, ne désigne jamais un utilisateur. Une adresse personnelle reconnue dans les destinataires décide du propriétaire. Une adresse inconnue, un conflit entre propriétaires ou un transfert qui masque le destinataire personnel restent en quarantaine ; aucun repli automatique vers le propriétaire de la boîte collective.

Chaque utilisateur déclare **son adresse personnelle de réception**, puis crée une règle de transfert ciblée pour Vinted et ses transporteurs vers la boîte collective, en gardant une copie. Il n'a pas à installer le script central ni à partager ses identifiants. Google peut demander une validation du transfert dans la boîte collective. Les instructions et l'adresse à copier sont dans Réglages → Adresses de réception.

Les reçus d'achat sont consultables dans Vinted → Achats → Reçus d'achat par email, même sans compte Vinted synchronisé. Les emails ne reconstruisent pas artificiellement les listes de commandes, dont la source reste l'extension.

## Mise à jour du suivi utilisateur (version 3)

Si la version précédente est déjà installée et vérifiée, conserver le projet, la propriété EMAIL_INBOUND_SECRET et son déclencheur existant. Sauvegarder l’ancien code puis remplacer Code.gs avec la nouvelle source complète, enregistrer et lancer verifierInstallationVRM puis forwardVintedEmails. Ne pas générer une nouvelle clé et ne pas créer un deuxième projet ou un deuxième déclencheur. Le script transmet un début et un résultat de passage sans contenu, adresse personnelle ni compteur collectif. Le suivi apparaît dans Réglages → Réception des emails. La version antérieure continue de transférer, mais ne fournit pas ces passages : VRM affiche « suivi à activer » plutôt qu’une panne inventée.

La lecture authentifiée ne rend que les 100 derniers messages suivis de la boutique. La reprise d’un même Message-ID met à jour la même ligne. Une écriture de suivi refusée empêche l’accusé positif. Les données métier historiques ne sont ni supprimées ni recalculées ; les anciens reçus restent dans leurs rubriques. Les adresses déclarées affichent une réception observée sur cet historique, jamais une prétendue validation des paramètres Google personnels.

Un passage absent depuis plus de 20 minutes produit un avertissement dans cet écran, actualisé chaque minute tant qu’il est visible. Il ne s’agit pas d’une notification push hors application. Les emails encore dans Gmail ou refusés avant attribution n’ont pas de compteur par utilisateur fiable : ils ne sont pas affichés à zéro. La date de traitement et, si fournie, celle du mail sont distinguées.

## Travaux distincts à ne pas annoncer comme terminés

- Certifier une archive complète des originaux et documents, avec relecture et intégrité ; aucun effacement activé avant cela.
- Comparer les montants/statuts email et extension par identifiant de transaction et présenter les écarts sans réconciliation automatique.
- Reprendre une période historique sur sélection explicite, au-delà du rattachement de quarantaine déjà disponible ; ne jamais utiliser resetLabels pour ce besoin.
- Envoyer une alerte d’arrêt hors application : l’écran actuel détecte le retard lors de sa consultation, sans nouvel envoi push.

## Plusieurs comptes Vinted et adresses de transfert

Toutes les adresses personnelles peuvent transférer vers la même boîte centrale ; chaque adresse doit être déclarée par son utilisateur. Dans Comptes liés, le champ email de chaque compte Vinted (`vinted_account_emails`) permet d’associer explicitement son adresse au nom du compte. Le suivi utilise ces associations, le login et le dernier état du profil capté par l’extension. Il ne recherche pas un pseudo dans le texte pour nommer les lignes du suivi.

Le filtre « Compte / adresse » isole les emails et compteurs de l’adresse choisie. Les adresses configurées dans Comptes liés mais pas encore déclarées sont indiquées. Une adresse ne doit être liée qu’à un compte Vinted : les saisies manuelles et le remplissage depuis les profils refusent les doublons. Si une ancienne configuration contient déjà un doublon, le suivi demande de corriger l’association, sans supprimer ni déplacer de données. Un email portant plusieurs adresses associées à des comptes différents reste ambigu plutôt que d’être donné arbitrairement à l’un d’eux. Les emails non associés restent visibles sous « Compte à identifier ». Le badge « Bloqué » n’apparaît que pour un état `banni` explicitement capté dans le profil Vinted ; une session expirée ou un compte sans état connu ne suffit pas. Le détail donne la date de l’observation lorsque disponible.

L’ajout d’adresses accepte plusieurs valeurs séparées par virgules, points-virgules ou retours à la ligne. Une valeur invalide ou la boîte centrale annule cet ajout groupé ; les adresses existantes sont conservées. Ces associations d’affichage ne modifient pas les calculs comptables ni les règles métier historiques.

Le parcours « Configurer un transfert » accompagne le vendeur adresse par adresse : association du compte, déclaration dans VRM, instructions adaptées à Gmail/Outlook/iCloud/autre, copie de l’adresse collective, attente de la validation éventuelle puis réception observée. Une étape de réception n’est confirmée qu’après un traitement réellement suivi. Les instructions ne valident pas de lien Google automatiquement et ne marquent jamais la configuration distante comme vérifiée.

L’absence d’accès à Vinted n’interdit pas l’accès aux emails ni aux données VRM. Le badge Bloqué décrit exclusivement le dernier bannissement explicitement observé sur le profil ; aucun badge de bannissement n’est déduit d’une session expirée ou de données absentes.
