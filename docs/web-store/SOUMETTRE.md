# Soumettre VRM au Chrome Web Store — clic par clic

> Page FABRIQUÉE par `node scripts/soumettre-web-store.cjs` à partir des fiches (`fiche-fr.md` … `fiche-de.md`) et des
> images de `images/` : ne la modifie pas à la main (`audit-web-store.cjs` rougit si elle ne correspond plus aux fiches).
> Extension **5.820.0**. Chaque texte à coller est dans un cadre gris : copie tout le cadre, rien de plus.
> Le détail (pourquoi chaque choix, que répondre à un refus) : `LISEZMOI.md`.

---

## 0. Avant de commencer (5 minutes)

1. **Attends que la version 5.820.0 soit en ligne** (la session Claude te le dit quand sa branche est fusionnée).
2. Ouvre **https://vrm.center/legal/extension.html** : ton nom et ton e-mail y sont écrits, aucun « à compléter ». Google lit cette page.
3. Sur ton compte Google : **https://myaccount.google.com/security** → « Validation en deux étapes » **activée** (la console l'exige).
4. **Le compte pour la personne de Google** : sur https://vrm.center, « Créer un compte » avec une adresse à toi réservée à ça
   (par exemple ton adresse Gmail avec `+vrmgoogle` avant le `@`) et un mot de passe neuf d'au moins 12 caractères. Confirme l'e-mail.
   Ne relie **aucun** de tes comptes Vinted dessus : il reste vide (aucune donnée inventée n'est mise dans la base). Note l'e-mail et le mot de passe.
5. Télécharge **https://vrm.center/VRM-extension-webstore.zip** et **ne l'ouvre pas**.
   ⚠️ Jamais `VRM-extension.zip` (celui-là a un dossier dedans : la console le refuse).
6. **Les images** : chaque nom d'image écrit en bleu plus bas est un lien qui la télécharge. Range-les dans un dossier
   « VRM boutique » sur ton ordinateur : la console te les demandera une par une (données d'exemple, inventées ; rien de réel).

## 1. Le compte développeur (une seule fois, 5 $)

1. Ouvre **https://chrome.google.com/webstore/devconsole** avec le compte Google que tu garderas.
2. Coche « J'accepte le contrat du développeur » → **Accepter et continuer** → paye les **5 $** (une fois, pas d'abonnement).
3. Menu de gauche **Compte** :
   - Nom de l'éditeur : `VRM` ;
   - E-mail de contact : l'adresse de contact de VRM (celle de la page de l'étape 0.2) → Google envoie un lien → **clique-le** ;
   - Statut : **« Je suis un commerçant »** (VRM est vendu par abonnement) → nom, adresse, téléphone, e-mail : les MÊMES
     que sur la page de l'étape 0.2 (Google les affiche sur la fiche) ;
   - **Enregistrer**.

## 2. Envoyer le paquet

1. En haut à droite : **+ Nouvel élément** → choisis **`VRM-extension-webstore.zip`** → **Importer**.
2. La page de l'extension s'ouvre : elle dit **Version 5.820.0** et « VRM — outil du revendeur ». Autre chose, ou un
   message rouge : arrête-toi et copie le message mot pour mot à une session Claude.

## 3. Onglet « Fiche Play Store » (Store listing)

Le nom et le résumé viennent du paquet : tu ne les tapes pas. Commence par la langue **Français** :

| case | quoi mettre |
|---|---|
| Description | le cadre « Description — Français » ci-dessous |
| Catégorie | **Outils** (*Tools*) ; si elle n'existe pas : **Flux de travail et planification**. Jamais « Shopping ». |
| Langue | Français |
| Icône de la boutique | [icone-128.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/icone-128.png) (128 × 128) |
| Captures d'écran (dans cet ordre) | [capture-1-journee.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/capture-1-journee.png) (1280 × 800) · [capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/capture-2-ventes.png) (1280 × 800) · [capture-3-garage.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/capture-3-garage.png) (1280 × 800) · [capture-4-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/capture-4-annonces.png) (1280 × 800) · [capture-5-extension.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/capture-5-extension.png) (1280 × 800) |
| Petite vignette promotionnelle | [tuile-440x280.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/tuile-440x280.png) (440 × 280) |
| Vignette promotionnelle de type « marquee » | [tuile-1400x560.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/tuile-1400x560.png) (1400 × 560) |
| Vidéo promotionnelle | laisse vide |
| URL officielle | laisse **Aucune** (elle demande de prouver vrm.center dans la Search Console de Google ; inutile pour l'examen) |
| URL de la page d'accueil | `https://vrm.center` |
| URL d'assistance | `https://vrm.center/aide` |
| Contenu réservé aux adultes | **Non** |

→ **Enregistrer le brouillon**.

### Description — Français

```text
VRM est l'outil de gestion des revendeurs de seconde main (https://vrm.center). Cette extension relie l'app VRM à tes propres comptes Vinted, depuis ton navigateur : tu n'as plus rien à recopier.

Pour qui : les vendeurs de seconde main qui tiennent un ou plusieurs comptes Vinted et veulent leurs ventes, leurs colis et leurs chiffres au même endroit.

Ce qu'elle fait pour toi
• Elle range dans ton espace VRM ce que Vinted affiche déjà sur ta propre activité quand tu les ouvres : annonces, ventes, achats, messages, offres, soldes, bordereaux.
• Elle récupère les bordereaux d'expédition de tes ventes, prêts à imprimer avec le numéro de rangement de l'article.
• Elle relève les codes de retrait de tes colis et leur statut chez le transporteur.
• Sur ton clic dans VRM : republier ou modifier une annonce Vinted, baisser ou remettre un prix, masquer ou afficher une annonce, poser le mode vacances, répondre à un message, accepter, refuser ou faire une offre, générer un bordereau.
• Seulement si tu les allumes dans VRM (éteintes par défaut) : accepter les offres Vinted au-dessus du prix minimum que tu as fixé, répondre aux offres par paliers sans jamais descendre sous ton plancher, baisser un prix selon TA règle après quelques jours sans vente, masquer sur Vinted une annonce dont la vente est prouvée sur un autre site.
• Aucun message ne part tout seul vers une autre personne dans cette version : un message (favoris, offre, réponse) part sur ton clic, après que tu as relu son texte et ses destinataires.
• Pour certains gestes (republier, remplir le formulaire d'une annonce), elle clique elle-même dans la page du site, à ta demande et sous tes yeux. Pendant qu'elle agit pour toi sur le site, un écran l'indique, avec « Tout arrêter ».
• Avec l'IA, si ton offre la comprend et que tu la demandes ou l'allumes : rédiger une annonce, proposer une réponse ou un message aux favoris, que tu relis avant de l’envoyer. D'abord l'IA intégrée à Chrome, sur ton appareil ; sinon l'IA en ligne de VRM, qui envoie à Google (API Gemini) la photo, l'annonce ou la conversation concernée.

Ses garde-fous
• Elle n'agit qu'au nom du compte connecté dans l'onglet, jamais d'un autre.
• Au plus 50 actions par heure et par compte (réglage par défaut), une requête à la fois ; elle s'arrête quand le site demande une pause, et net à la première vérification anti-robot.
• Elle ne lit jamais le mot de passe de tes comptes de revente ni ton historique de navigation.
• Ce qu'elle lit va dans TON compte VRM ; l'IA en ligne, seulement si tu l'utilises, en envoie l'extrait utile à Google. Rien n'est vendu, rien ne sert à la publicité.

Il faut un compte VRM (vrm.center). Une offre gratuite permet d'utiliser l'extension sur un compte Vinted ; les offres payantes, ce qu'elles ouvrent et leurs prix sont sur https://vrm.center/tarifs. Vinted et eBay sont ouverts à tous ; Leboncoin et Vestiaire Collective arrivent bientôt. Détail de ce que l'extension lit et envoie : https://vrm.center/legal/extension.html

Les conditions de Vinted n'autorisent pas les outils externes sans son accord : Vinted peut limiter ou suspendre un compte. Tu allumes les automatismes toi-même et tu acceptes ce risque.

VRM est un outil indépendant, ni affilié ni approuvé par Vinted, eBay, Leboncoin ou Vestiaire Collective.
```

### Les 4 autres langues

Toujours dans « Fiche Play Store » : en haut, le menu de la langue → **Ajouter une langue** → choisis-la. Pour chacune :
la **Description** (son cadre ci-dessous), ses **captures** et ses **vignettes** ; l'icône, la catégorie et les adresses
sont les mêmes. Les légendes des images sont traduites ; l'app y reste en français (c'est vrai au lancement, et chaque
description le dit). → **Enregistrer le brouillon** après chaque langue.

#### Anglais

- Captures (dans cet ordre) : [en-capture-1-journee.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en-capture-1-journee.png) (1280 × 800) · [en-capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en-capture-2-ventes.png) (1280 × 800) · [en-capture-3-garage.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en-capture-3-garage.png) (1280 × 800) · [en-capture-4-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en-capture-4-annonces.png) (1280 × 800) · [en-capture-5-extension.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en-capture-5-extension.png) (1280 × 800)
- Petite vignette : [en-tuile-440x280.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en-tuile-440x280.png) (440 × 280) · Marquee : [en-tuile-1400x560.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en-tuile-1400x560.png) (1400 × 560)
- Description :

```text
VRM is the management tool for second-hand resellers (https://vrm.center). This extension connects the VRM app to your own Vinted accounts, from your browser: nothing left to copy by hand.

Who it is for: second-hand sellers who run one or more Vinted accounts and want their sales, parcels and figures in one place.

What it does for you
• It files in your VRM space what Vinted already shows about your own activity when you open them: listings, sales, purchases, messages, offers, balances, shipping labels.
• It fetches the shipping labels of your sales, ready to print with the item's storage number.
• It reads the pickup codes of your parcels and their carrier status.
• On your click in VRM: repost or edit a Vinted listing, lower or restore a price, hide or show a listing, set holiday mode, reply to a message, accept, decline or make an offer, generate a shipping label.
• Only if you switch them on in VRM (off by default): accept Vinted offers above the minimum price you set, answer offers step by step without ever going below your floor, lower a price by YOUR rule after a few days without a sale, hide on Vinted a listing whose sale is proven on another site.
• In this version no message goes to another person on its own: a message (favourites, offer, reply) is sent on your click, after you have read its text and its recipients.
• For some actions (reposting, filling in a listing form), it clicks in the site's page itself, on your request and in front of you. While it acts for you on the site, a screen says so, with "Stop everything".
• With AI, if your plan includes it and you ask for it or switch it on: write a listing, suggest a reply or a message to people who favourite, which you read before sending. First Chrome's built-in AI, on your device; otherwise VRM's online AI, which sends Google (Gemini API) the photo, listing or conversation concerned.

Its safeguards
• It only acts for the account signed in to the tab, never another one.
• At most 50 actions per hour per account (default setting), one request at a time; it stops when the site asks for a pause, and at once at the first anti-bot check.
• It never reads the password of your reseller accounts nor your browsing history.
• What it reads goes to YOUR VRM account; the online AI, only if you use it, sends the useful extract to Google. Nothing is sold, nothing is used for advertising.

Vinted and eBay are open to everyone; Leboncoin and Vestiaire Collective are coming soon. A VRM account is required (vrm.center); a free plan lets you use the extension on one Vinted account, and the paid plans, what they include and their prices are at https://vrm.center/tarifs; the VRM app is in French for now. What the extension reads and sends: https://vrm.center/legal/extension.html

Vinted's terms do not allow external tools without its agreement: Vinted may restrict or suspend an account. You switch the automations on yourself and accept this risk.

VRM is an independent tool, not affiliated with nor endorsed by Vinted, eBay, Leboncoin or Vestiaire Collective.
```

#### Espagnol

- Captures (dans cet ordre) : [es-capture-1-journee.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es-capture-1-journee.png) (1280 × 800) · [es-capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es-capture-2-ventes.png) (1280 × 800) · [es-capture-3-garage.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es-capture-3-garage.png) (1280 × 800) · [es-capture-4-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es-capture-4-annonces.png) (1280 × 800) · [es-capture-5-extension.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es-capture-5-extension.png) (1280 × 800)
- Petite vignette : [es-tuile-440x280.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es-tuile-440x280.png) (440 × 280) · Marquee : [es-tuile-1400x560.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es-tuile-1400x560.png) (1400 × 560)
- Description :

```text
VRM es la herramienta de gestión para revendedores de segunda mano (https://vrm.center). Esta extensión conecta la app VRM con tus propias cuentas de Vinted, desde tu navegador: ya no tienes que copiar nada a mano.

Para quién: vendedores de segunda mano que llevan una o varias cuentas en estos sitios y quieren sus ventas, sus paquetes y sus cifras en un mismo lugar.

Lo que hace por ti
• Guarda en tu espacio VRM lo que estos sitios ya muestran sobre tu propia actividad cuando los abres: anuncios, ventas, compras, mensajes, ofertas, saldos, etiquetas de envío.
• Recupera las etiquetas de envío de tus ventas, listas para imprimir con el número de almacenamiento del artículo.
• Lee los códigos de recogida de tus paquetes y su estado en el transportista.
• Con tu clic en VRM: volver a publicar o editar un anuncio de Vinted, bajar o restablecer un precio, ocultar o mostrar un anuncio, activar el modo vacaciones, responder a un mensaje, aceptar, rechazar o hacer una oferta, generar una etiqueta de envío.
• Solo si las activas en VRM (desactivadas por defecto): aceptar ofertas de Vinted por encima del precio mínimo que fijaste, responder a las ofertas por tramos sin bajar nunca de tu suelo, bajar un precio según TU regla tras unos días sin venta, ocultar en Vinted un anuncio cuya venta está probada en otro sitio, enviar tu mensaje a quienes marcan tu anuncio como favorito.
• Para algunas acciones (volver a publicar, rellenar el formulario de un anuncio), hace clic ella misma en la página del sitio, a petición tuya y ante tus ojos. Mientras actúa por ti en el sitio, una pantalla lo indica, con « Detener todo ».
• Con la IA, si tu plan la incluye y la pides o la activas: redactar un anuncio, proponer una respuesta, escribir un mensaje a los favoritos. Primero la IA integrada en Chrome, en tu dispositivo; si no, la IA en línea de VRM, que envía a Google (API Gemini) la foto, el anuncio o la conversación correspondiente.

Sus salvaguardas
• Solo actúa en nombre de la cuenta conectada en la pestaña, nunca de otra.
• Como máximo 50 acciones por hora y por cuenta (ajuste por defecto), una petición a la vez; se detiene cuando el sitio pide una pausa, y en seco ante la primera verificación anti-robot.
• Nunca lee la contraseña de tus cuentas de reventa ni tu historial de navegación.
• Lo que lee va a TU cuenta VRM; la IA en línea, solo si la usas, envía a Google el extracto útil. Nada se vende, nada se usa para publicidad.

Vinted y eBay están abiertos a todos; Leboncoin y Vestiaire Collective llegarán pronto. Se necesita una cuenta VRM (vrm.center); un plan gratuito permite usar la extensión en una cuenta de Vinted, y los planes de pago, lo que incluyen y sus precios están en https://vrm.center/tarifs; por ahora la app VRM está en francés. Lo que la extensión lee y envía: https://vrm.center/legal/extension.html

Las condiciones de Vinted no permiten herramientas externas sin su acuerdo: Vinted puede limitar o suspender una cuenta. Activas los automatismos tú y aceptas este riesgo.

VRM es una herramienta independiente, ni afiliada ni respaldada por Vinted, eBay, Leboncoin o Vestiaire Collective.
```

#### Italien

- Captures (dans cet ordre) : [it-capture-1-journee.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it-capture-1-journee.png) (1280 × 800) · [it-capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it-capture-2-ventes.png) (1280 × 800) · [it-capture-3-garage.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it-capture-3-garage.png) (1280 × 800) · [it-capture-4-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it-capture-4-annonces.png) (1280 × 800) · [it-capture-5-extension.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it-capture-5-extension.png) (1280 × 800)
- Petite vignette : [it-tuile-440x280.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it-tuile-440x280.png) (440 × 280) · Marquee : [it-tuile-1400x560.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it-tuile-1400x560.png) (1400 × 560)
- Description :

```text
VRM è lo strumento di gestione per i rivenditori dell'usato (https://vrm.center). Questa estensione collega l'app VRM ai tuoi account Vinted, dal tuo browser: niente più da ricopiare a mano.

Per chi: i venditori dell'usato che gestiscono uno o più account su questi siti e vogliono vendite, pacchi e numeri in un unico posto.

Cosa fa per te
• Salva nel tuo spazio VRM ciò che questi siti mostrano già sulla tua attività quando li apri: annunci, vendite, acquisti, messaggi, offerte, saldi, etichette di spedizione.
• Recupera le etichette di spedizione delle tue vendite, pronte da stampare con il numero di magazzino dell'articolo.
• Legge i codici di ritiro dei tuoi pacchi e il loro stato presso il corriere.
• Con il tuo clic in VRM: ripubblicare o modificare un annuncio Vinted, abbassare o ripristinare un prezzo, nascondere o mostrare un annuncio, attivare la modalità vacanza, rispondere a un messaggio, accettare, rifiutare o fare un'offerta, generare un'etichetta di spedizione.
• Solo se le attivi in VRM (spente di default): accettare le offerte Vinted sopra il prezzo minimo che hai fissato, rispondere alle offerte a scaglioni senza mai scendere sotto la tua soglia, abbassare un prezzo secondo la TUA regola dopo qualche giorno senza vendite, nascondere su Vinted un annuncio la cui vendita è provata su un altro sito, inviare il tuo messaggio a chi mette il tuo annuncio tra i preferiti.
• Per alcune azioni (ripubblicare, compilare il modulo di un annuncio), clicca lei stessa nella pagina del sito, su tua richiesta e sotto i tuoi occhi. Mentre agisce per te sul sito, una schermata lo indica, con « Ferma tutto ».
• Con l'IA, se il tuo piano la include e la chiedi o l'attivi: scrivere un annuncio, proporre una risposta, scrivere un messaggio ai preferiti. Prima l'IA integrata in Chrome, sul tuo dispositivo; altrimenti l'IA online di VRM, che invia a Google (API Gemini) la foto, l'annuncio o la conversazione interessata.

Le sue protezioni
• Agisce solo per l'account collegato nella scheda, mai per un altro.
• Al massimo 50 azioni all'ora per account (impostazione predefinita), una richiesta alla volta; si ferma quando il sito chiede una pausa, e subito al primo controllo anti-robot.
• Non legge mai la password dei tuoi account di rivendita né la tua cronologia di navigazione.
• Ciò che legge va nel TUO account VRM; l'IA online, solo se la usi, invia a Google l'estratto utile. Niente viene venduto, niente serve alla pubblicità.

Vinted ed eBay sono aperti a tutti; Leboncoin e Vestiaire Collective arriveranno presto. Serve un account VRM (vrm.center); un piano gratuito permette di usare l'estensione su un account Vinted, e i piani a pagamento, cosa includono e i loro prezzi sono su https://vrm.center/tarifs; per ora l'app VRM è in francese. Cosa legge e invia l'estensione: https://vrm.center/legal/extension.html

Le condizioni di Vinted non consentono strumenti esterni senza il suo accordo: Vinted può limitare o sospendere un account. Attivi tu gli automatismi e accetti questo rischio.

VRM è uno strumento indipendente, né affiliato né approvato da Vinted, eBay, Leboncoin o Vestiaire Collective.
```

#### Allemand

- Captures (dans cet ordre) : [de-capture-1-journee.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de-capture-1-journee.png) (1280 × 800) · [de-capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de-capture-2-ventes.png) (1280 × 800) · [de-capture-3-garage.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de-capture-3-garage.png) (1280 × 800) · [de-capture-4-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de-capture-4-annonces.png) (1280 × 800) · [de-capture-5-extension.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de-capture-5-extension.png) (1280 × 800)
- Petite vignette : [de-tuile-440x280.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de-tuile-440x280.png) (440 × 280) · Marquee : [de-tuile-1400x560.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de-tuile-1400x560.png) (1400 × 560)
- Description :

```text
VRM ist das Verwaltungswerkzeug für Second-Hand-Wiederverkäufer (https://vrm.center). Diese Erweiterung verbindet die VRM-App mit deinen eigenen Vinted-Konten, direkt im Browser: nichts mehr von Hand abschreiben.

Für wen: Second-Hand-Verkäufer, die ein oder mehrere Konten auf diesen Seiten führen und ihre Verkäufe, Pakete und Zahlen an einem Ort haben wollen.

Was sie für dich tut
• Sie legt in deinem VRM-Bereich ab, was diese Seiten über deine eigene Aktivität ohnehin anzeigen, wenn du sie öffnest: Anzeigen, Verkäufe, Käufe, Nachrichten, Angebote, Guthaben, Versandetiketten.
• Sie holt die Versandetiketten deiner Verkäufe, druckfertig mit der Lagernummer des Artikels.
• Sie liest die Abholcodes deiner Pakete und ihren Status beim Versanddienst.
• Auf deinen Klick in VRM: eine Vinted-Anzeige neu einstellen oder bearbeiten, einen Preis senken oder zurücksetzen, eine Anzeige ausblenden oder zeigen, den Urlaubsmodus setzen, auf eine Nachricht antworten, ein Angebot annehmen, ablehnen oder machen, ein Versandetikett erstellen.
• Nur wenn du sie in VRM einschaltest (standardmäßig aus): Vinted-Angebote über deinem Mindestpreis annehmen, Angebote in Stufen beantworten, ohne je unter deine Untergrenze zu gehen, einen Preis nach DEINER Regel nach einigen Tagen ohne Verkauf senken, auf Vinted eine Anzeige ausblenden, deren Verkauf auf einer anderen Seite belegt ist, deine Nachricht an Leute senden, die deine Anzeige favorisieren.
• Für manche Aktionen (neu einstellen, das Formular einer Anzeige ausfüllen) klickt sie selbst in der Seite der Website, auf deinen Wunsch und vor deinen Augen. Während sie auf der Seite für dich handelt, zeigt ein Bildschirm das an, mit « Alles stoppen ».
• Mit KI, wenn dein Tarif sie enthält und du sie anforderst oder einschaltest: eine Anzeige schreiben, eine Antwort vorschlagen, eine Nachricht an Favoriten schreiben. Zuerst die in Chrome integrierte KI auf deinem Gerät; sonst die Online-KI von VRM, die Google (Gemini-API) das betreffende Foto, die Anzeige oder die Unterhaltung sendet.

Ihre Schutzmechanismen
• Sie handelt nur für das im Tab angemeldete Konto, nie für ein anderes.
• Höchstens 50 Aktionen pro Stunde und Konto (Standardeinstellung), eine Anfrage nach der anderen; sie hält an, wenn die Seite eine Pause verlangt, und sofort bei der ersten Anti-Bot-Prüfung.
• Sie liest nie das Passwort deiner Verkäuferkonten und nie deinen Browserverlauf.
• Was sie liest, geht in DEIN VRM-Konto; die Online-KI sendet, nur wenn du sie nutzt, den nötigen Auszug an Google. Nichts wird verkauft, nichts dient der Werbung.

Vinted und eBay sind für alle offen; Leboncoin und Vestiaire Collective kommen bald. Ein VRM-Konto ist erforderlich (vrm.center); mit einem kostenlosen Tarif nutzt du die Erweiterung auf einem Vinted-Konto, die kostenpflichtigen Tarife, ihr Umfang und ihre Preise stehen auf https://vrm.center/tarifs; die VRM-App ist vorerst auf Französisch. Was die Erweiterung liest und sendet: https://vrm.center/legal/extension.html

Die Bedingungen von Vinted erlauben externe Werkzeuge nicht ohne Zustimmung: Vinted kann ein Konto einschränken oder sperren. Du schaltest die Automatisierungen selbst ein und nimmst dieses Risiko in Kauf.

VRM ist ein unabhängiges Werkzeug, weder verbunden mit noch unterstützt von Vinted, eBay, Leboncoin oder Vestiaire Collective.
```

## 4. Onglet « Pratiques de confidentialité » (Privacy practices)

Un seul onglet pour toutes les langues. Les textes sont en **anglais** : c'est la langue des personnes de Google qui examinent.

### Objectif unique (Single purpose)

```text
Connect the user's own reseller accounts (Vinted and eBay; Leboncoin and Vestiaire Collective only with their optional permission) to their VRM space: file in VRM their selling activity read on these sites, and carry out on these accounts the selling actions they order from VRM.
```

### Justification des autorisations — une case par autorisation (11)

La console montre une case par autorisation, avec son nom. Dans chaque case, colle le cadre qui porte le même nom :

**cookies**

```text
Read Vinted session cookies (access_token_web, refresh_token_web, anon_id) to know which Vinted account is signed in and act only on its behalf; these tokens are stored in the user's VRM space only if the user agrees (“Allow” in the extension; otherwise they never leave the browser); used by the extension to carry out the user's actions and by the VRM server to read that account's own orders and messages from Vinted and renew the session when the browser has not read them yet (never during a Vinted slow-down pause or a bot check); deleted when the user withdraws consent or deletes their account. No other cookie is read.
```

**storage**

```text
Keep the extension state between two service-worker wake-ups: VRM session, hourly action-cap counters, pending commands, task dates.
```

**unlimitedStorage**

```text
Never lose that state because the 10 MB local storage is full: a refused write would forget a safety pause or cap. Nothing is sent anywhere because of it.
```

**alarms**

```text
Restart periodic tasks: account reading (every 10 to 20 minutes), pending photos, VRM session renewal.
```

**offscreen**

```text
Open an invisible extension document to use Chrome's built-in language model (on the device) when the service worker does not expose it: drafting a reply to a buyer, if the seller turned it on and their plan includes it. No web page is loaded. The model runs on the device and nothing goes to an AI provider; only the text it wrote is noted in the seller's AI log, in their VRM space (30 days). Chrome's list of offscreen reasons has none for the built-in language model: the document is created with the reason WORKERS (the closest one; the model runs in its own process) and its justification says “Chrome built-in language model (Prompt API) for buyer replies”.
```

**scripting**

```text
Run, in the Vinted, Leboncoin or Vestiaire Collective tab the user already opened, the reads and actions they order, from the page itself (same origin, same cookies). Only files and functions of the package are executed. For Leboncoin and Vestiaire Collective, optional access: their page scripts are registered (chrome.scripting.registerContentScripts) only once the user grants access, and removed if they take it back.
```

**tabs**

```text
Find the site or VRM tab already open, open the useful page (VRM, listing form) when the user asks, and tell VRM which reseller sites are open in this browser (yes or no, without their address); tab addresses are neither kept nor sent.
```

**downloads**

```text
Recognise the PDF of a shipping label the user downloads from Vinted, to file it with the sale, and save the files the user asks for (PDF labels, settings backup); every other download is ignored.
```

**contextMenus**

```text
Add "Extension status" to the right-click menu of the extension icon. No other menu, no page reading.
```

**power**

```text
Keep the computer awake (the screen may turn off) only while an automation the user switched on is running and their "Keep the computer awake" setting is on; released otherwise.
```

**notifications**

```text
Tell the user on their computer, one notification per event, a click opens the extension panel or VRM: Vestiaire Collective approving, rejecting or asking to fix one of THEIR listings; one of their automations stopping (a bot check or a slow-down asked by the site, an account blocked); a write they ordered being refused by the extension's safety check (price, account of the tab). No advertising, no other use.
```

### Autorisation d'hôte — une seule case

Colle tout ce cadre dans la case « Justification de l'autorisation d'hôte » :

```text
https://*.vinted.fr/*, https://*.vinted.com/*, https://*.vinted.it/*, https://*.vinted.de/*, https://*.vinted.be/*, https://*.vinted.nl/*, https://*.vinted.es/*, https://*.vinted.pt/*, https://*.vinted.at/*, https://*.vinted.lu/*, https://*.vinted.ie/*, https://*.vinted.fi/*, https://*.vinted.sk/*, https://*.vinted.lt/*, https://*.vinted.gr/*, https://*.vinted.hr/* — The user's Vinted accounts: read their activity, carry out their actions. Only the Vinted countries that use the euro (plus vinted.com): another currency is never read or converted.
https://*.vinted.net/* — The photos of their Vinted listings (Vinted image server), to attach them to the same listing on another site.
https://svc-shipping-labels.s3.amazonaws.com/*, https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*, https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/* ; optional, requested with Vestiaire : https://*.amazonaws.com/* — The exact hosts: the Amazon S3 bucket from which Vinted serves shipping-label PDFs; the extension downloads the label of a sale to file it with that sale, no other AWS storage. The optional wide access: Vestiaire Collective puts the label PDF of a sale on Amazon S3 storage (a signed address it gives); the extension only fetches that address, on an S3 bucket, as a .pdf.
optional (optional_host_permissions): https://*.leboncoin.fr/* — The user's Leboncoin accounts. Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site.
optional (optional_host_permissions): https://*.ebay.fr/*, https://*.ebay.com/*, https://*.ebay.de/*, https://*.ebay.it/*, https://*.ebay.es/* — The user's eBay accounts: prepare a listing from VRM, fetch the label of a sale. eBay.de, eBay.it and eBay.es: only fetch the shipping label already paid by the buyer of a sale on that site (never a label purchase). Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site.
optional (optional_host_permissions): https://i.ebayimg.com/* — Public photos of THEIR eBay listings: only a photo fingerprint (never the image, no cookie), to recognise the same photo as a Vinted listing. Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site.
optional (optional_host_permissions): https://*.vestiairecollective.com/* — The user's Vestiaire Collective accounts: read their activity, publish or re-read the listing they post from VRM. Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site.
https://www.mondialrelay.fr/*, https://www.mondialrelay.be/*, https://ws.chronopost.fr/*, https://carrier.vintedgo.com/* — Read the public status of parcels the user is waiting for (tracking number) when the VRM server cannot; at most 12 reads per hour per carrier.
https://www.chronopost.fr/tracking-no-cms/*, https://vintedgo.com/* (content scripts only) — On a tracking page the user opened, read only the page address (the tracking number), never its content.
https://lgonxzrzjcqthjtbdpzo.supabase.co/* — VRM's database, where the user's space is stored (European Union).
https://vrm.center/* — The VRM app, which drives the extension; the latest version number; a signed configuration made of DATA only (read paths, field names, status translations); a list of Vinted read addresses, not signed, whose shape the extension checks and which can only point to Vinted; read at most every 6 hours.
optional (optional_host_permissions): https://getkops.com/*, https://*.getkops.com/*, https://v-tools.com/*, https://*.v-tools.com/*, https://kops.gg/*, https://*.kops.gg/*, https://souk.to/*, https://*.souk.to/* — Requested ONLY when the user switches it on (extension settings, then Chrome's "Allow"): read, in their own space on the buying tool they use, their purchases and tracking numbers to file them in VRM. Switched off ⇒ permission given back to Chrome.
```

### Code distant

Choisis **« Non, je n'utilise pas de code distant »**.

### Utilisation des données — les cases à cocher

| case du formulaire | coche ? |
|---|---|
| Informations permettant d'identifier personnellement l'utilisateur | **oui** ✅ |
| Informations sur la santé | non ❌ |
| Informations financières et de paiement | **oui** ✅ |
| Informations d'authentification | **oui** ✅ |
| Communications personnelles | **oui** ✅ |
| Position | non ❌ |
| Historique Web | non ❌ |
| Activité de l'utilisateur | **oui** ✅ |
| Contenu du site Web | **oui** ✅ |

Puis coche **les trois certifications** (ne pas vendre ni transférer les données hors des usages approuvés ; ne pas les
utiliser sans rapport avec l'objectif unique ; ne pas les utiliser pour la solvabilité ou un prêt).

### Règles de confidentialité (URL)

```text
https://vrm.center/legal/extension.html
```

→ **Enregistrer le brouillon**.

## 5. Onglet « Instructions de test » (Test instructions)

1. **Nom d'utilisateur** : l'e-mail du compte de l'étape 0.4. **Mot de passe** : son mot de passe.
2. **Instructions supplémentaires** : colle ce cadre.

```text
Sign in at https://vrm.center with the demo account below (it holds no real data). Install the extension, then open vinted.fr while signed in to any Vinted seller account: the VRM logo card appears on the page and the VRM app lists that account's listings and sales. Every action on a site is started by the user from VRM; automations are off by default and capped (50 actions per hour, one request at a time, stop at the first captcha). The extension acts only for the account signed in to the tab.
```

→ **Enregistrer le brouillon**.

## 6. Onglet « Distribution »

- **Paiements** : gratuit (l'abonnement se paie sur vrm.center).
- **Visibilité** : **Non répertoriée** (installable avec le lien seulement ; Google l'examine comme une fiche publique).
- **Régions** : toutes.

→ **Enregistrer le brouillon**.

## 7. Envoyer

1. En haut à droite : **Envoyer pour examen**. Si la console propose « Publier automatiquement après validation » : coche-le.
2. Si le bouton reste gris : une case rouge dans un onglet (souvent l'e-mail de contact pas confirmé, étape 1.3).
3. Google répond par e-mail (souvent 1 à 3 jours, jusqu'à 3 semaines la première fois).
   **Refusé** : copie le message EXACT à une session Claude (les réponses toutes prêtes sont dans `LISEZMOI.md`).
   **Accepté** : copie le lien de la fiche (`https://chromewebstore.google.com/detail/…`) à une session Claude : elle le pose
   dans VRM pour que « Ajouter l'extension » y mène. Puis change le mot de passe du compte de test (garde le compte :
   chaque nouvelle version peut être réexaminée).
