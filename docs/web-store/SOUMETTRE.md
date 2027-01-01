# Déposer VRM sur le Chrome Web Store

Extension **5.826.0** · compte 45 minutes · suis les étapes dans l'ordre. Un cadre gris se copie en entier (bouton à droite du cadre).

## Ce soir, et la suite

| quand | quoi |
|---|---|
| **Ce soir, toi** | ouvrir le compte Google (5 $), envoyer le paquet, remplir la fiche **en français seulement**, la confidentialité, puis **Envoyer pour examen** |
| **Google** | vérifier ton identité de commerçant : délai non annoncé. S'il bloque l'envoi, enregistre le brouillon : rien n'est perdu |
| **Google** | examiner l'extension : souvent quelques jours, parfois plusieurs semaines |
| **Un autre jour, toi** | ajouter les 4 autres langues (étape 4, repliées) |

**Un écran ne ressemble pas à ce guide, ou un message rouge s'affiche ? Arrête-toi et envoie une capture à Claude.** Enregistre le brouillon avant.

---

## 1. Prépare (10 min)

- [ ] Télécharge **le paquet** : https://vrm.center/VRM-extension-webstore.zip — ne l'ouvre pas.
- [ ] Télécharge **les images** : https://github.com/julatace/cancale-v67/raw/main/docs/web-store/VRM-depot-images.zip — ouvre celui-là. Ce soir il te faut `0-pour-toutes-les-langues` et `1-francais`.
- [ ] Active la **validation en deux étapes** de ton compte Google : https://myaccount.google.com/security (obligatoire pour publier).
- [ ] Crée **un compte VRM de démonstration** sur https://vrm.center : une adresse à toi réservée à ça, un mot de passe neuf, e-mail confirmé, sans double vérification.
- [ ] Prépare **un compte Vinted de démonstration**, avec deux ou trois annonces. Pas un compte de vente : tu donnes son mot de passe à Google.
- [ ] Carte bancaire, adresse professionnelle, téléphone.

Les deux comptes servent à l'examinateur : sans eux, il ne voit que l'écran de connexion et peut refuser. Si Vinted lui demande un code, il arrive sur ton adresse : surveille-la.
Ces mots de passe se tapent seulement chez Google, jamais dans une conversation ni dans un fichier du projet.

## 2. Le compte développeur

Ouvre **https://chrome.google.com/webstore/devconsole**, accepte le contrat, paie les 5 $. Puis, à gauche, **Compte** (Account) :

| case | quoi mettre |
|---|---|
| Nom de l'éditeur (Publisher name) | `VRM` |
| E-mail de contact | l'adresse de contact de VRM ; **clique le lien** que Google y envoie |
| Adresse postale (Physical address) | ton adresse professionnelle |
| Commerçant (Trader) | **« Je suis un commerçant »** |
| Nom légal, adresse, téléphone | ceux de ton entreprise, comme sur https://vrm.center/legal/extension.html |

⚠️ Ces coordonnées seront **visibles sur la fiche**. Relis-les : en changer relance la vérification.

→ **Enregistrer**.

## 3. Envoyer le paquet

**+ Nouvel élément** (New item) → choisis `VRM-extension-webstore.zip` → **Importer**.

Vérifie : **VRM — outil du revendeur**, version **5.826.0**. Une autre version, ou 5.823.3 ? Arrête-toi : ce n'est pas le bon fichier.

## 4. La fiche (Store listing)

Le nom et le résumé viennent du paquet. Langue : **Français**.

| case | quoi mettre |
|---|---|
| Description | le cadre juste dessous |
| Catégorie | **Outils** (Tools) |
| Icône | dossier `0-pour-toutes-les-langues` : `icone-128.png` |
| Captures d'écran | dossier `1-francais`, les 5, dans l'ordre : `capture-1-accueil.png`, `capture-2-ventes.png`, `capture-3-annonces.png`, `capture-4-republication.png`, `capture-5-acheteurs.png` |
| Petite tuile (Small promo tile) | dossier `0-pour-toutes-les-langues` : `tuile-440x280.png` |
| Grande tuile (Marquee) | dossier `0-pour-toutes-les-langues` : `bandeau-1400x560.png` |
| Vidéo, URL officielle | laisse vide |
| Page d'accueil (Homepage) | `https://vrm.center` |
| Assistance (Support) | `https://vrm.center/aide` |
| Contenu pour adultes | **Non** |

### Description

```text
VRM aide les revendeurs de seconde main à tenir leur activité au même endroit. L'extension ajoute un panneau sur Vinted et range tes annonces, tes ventes et tes colis dans ton compte VRM. Tu n'as plus rien à recopier.

CE QUE TU VOIS
• Tes ventes et ton bénéfice, calculé avec tes prix d'achat.
• Tes annonces, avec leurs vues, leurs favoris et ton numéro de rangement.
• Tes messages, tes offres et les acheteurs qui ont mis un article en favori.
• Tes colis : où ils en sont, et les codes de retrait des colis qui t'attendent.
• Tes achats faits avec Kops ou Souk, si tu autorises leur lecture (offres Pro et Elite).

CE QUE TU FAIS, EN UN CLIC
• Imprimer les bordereaux de tes ventes, avec le numéro de rangement de l'article.
• Republier une ou plusieurs annonces, dans l'ordre que tu choisis : VRM en fait une copie, supprime l'ancienne, puis met la copie en ligne.
• Créer, modifier, masquer ou supprimer une annonce, changer un prix.
• Répondre à un message, accepter, refuser ou faire une offre, laisser une évaluation.
• Écrire à une série d'acheteurs qui ont mis un article en favori, avec une offre si tu veux, après avoir relu le texte et la liste.
• Pour eBay, si tu l'autorises : préparer une annonce et récupérer l'étiquette d'une vente.

CE QUI PEUT TOURNER SEUL, SI TU L'ALLUMES
Ces automatismes sont éteints au départ. Une fois allumés, ils agissent sans te redemander :
• accepter, refuser ou contre-proposer une offre selon tes prix ;
• baisser un prix selon ta règle ;
• republier à l'heure choisie ou quand une annonce vieillit, remettre en ligne un article que tu as en plusieurs exemplaires ;
• préparer des brouillons, créer les bordereaux.
Aucun message ne part sans que tu aies vu le texte et le destinataire.

CE QUI EST TOUJOURS ACTIF
Quand la vente d'un article est prouvée sur un autre site relié à VRM, son annonce est masquée sur Vinted, pour ne pas le vendre deux fois. Elle n'est pas supprimée. Cette protection dépend de ton offre.

COMMENT VRM AGIT SUR LE SITE
VRM agit à ta place par des requêtes envoyées depuis la page du site ouverte dans ton navigateur, ou en remplissant son formulaire. Les automatismes laissent entre les gestes des pauses de durée variable, tirées au hasard, et respectent un plafond par heure. Si le site demande une vérification, ils s'arrêtent jusqu'à ce que tu l'aies faite.

TU GARDES LA MAIN
• VRM agit seulement pour le compte ouvert dans l'onglet.
• 50 actions par heure au plus, sauf si tu changes ce réglage (100 au maximum).
• Pendant un travail sur la page, un écran le dit, avec un bouton « Tout arrêter ».

TES DONNÉES
Rien de ton compte de vente ne part vers VRM avant ton accord. L'extension ne lit ni le mot de passe de tes comptes de vente, ni ton historique de navigation. Ce qu'elle lit va dans ton compte VRM. Rien n'est vendu, rien ne sert à la publicité. Si tu utilises l'IA en ligne, l'annonce ou la conversation concernée est envoyée à Google pour préparer le texte. Le détail : https://vrm.center/legal/extension.html

À SAVOIR AVANT D'INSTALLER
• Il faut un compte VRM. Une offre gratuite existe, avec des limites.
• Selon l'offre : les automatismes et le masquage automatique commencent à Starter ; le bénéfice, les numéros donnés par VRM, et Kops ou Souk commencent à Pro. Ce que comprend chaque offre, et si elle est déjà ouverte : https://vrm.center/tarifs
• Les conditions de Vinted n'autorisent pas les outils externes sans son accord : le site peut limiter ou suspendre un compte.

VRM est un outil indépendant. Il n'est ni affilié à Vinted ou eBay, ni approuvé par eux.
```

→ **Enregistrer le brouillon** (Save draft).

<details><summary>Un autre jour : les 4 autres langues</summary>

Même écran, menu de la langue en haut. Pour chacune : sa description et ses 5 captures. L'icône et les tuiles ne changent pas.

#### Anglais — captures du dossier `2-anglais`

`capture-1-accueil.png`, `capture-2-ventes.png`, `capture-3-annonces.png`, `capture-4-republication.png`, `capture-5-acheteurs.png`

```text
VRM helps second-hand resellers keep their business in one place. The extension adds a panel on Vinted and files your listings, sales and parcels in your VRM account. Nothing left to copy by hand.

WHAT YOU SEE
• Your sales and your profit, worked out with your purchase prices.
• Your listings, with their views, favourites and your storage number.
• Your messages, your offers and the buyers who favourited an item.
• Your parcels: where they are, and the pickup codes of those waiting for you.
• Your purchases made with Kops or Souk, if you allow them to be read (Pro and Elite plans).

WHAT YOU DO, IN ONE CLICK
• Print the shipping labels of your sales, with the item's storage number.
• Relist one or several items, in the order you choose: VRM makes a copy, deletes the old listing, then puts the copy online.
• Create, edit, hide or delete a listing, change a price.
• Reply to a message, accept, decline or make an offer, leave a review.
• Write to a series of buyers who favourited an item, with an offer if you wish, after you have checked the text and the list.
• For eBay, if you allow it: prepare a listing and fetch the label of a sale.

WHAT CAN RUN ON ITS OWN, IF YOU SWITCH IT ON
These automations are off at first. Once switched on, they act without asking you again:
• accept, decline or counter an offer according to your prices;
• lower a price by your own rule;
• relist at a chosen time or when a listing gets old, put back online an item you have several of;
• prepare drafts, create shipping labels.
No message leaves before you have seen its text and its recipient.

WHAT IS ALWAYS ON
When the sale of an item is proven on another site connected to VRM, its listing is hidden on Vinted, so it is not sold twice. It is not deleted. This protection depends on your plan.

HOW VRM ACTS ON THE SITE
VRM acts for you through requests sent from the site's page open in your browser, or by filling in its form. Automations leave pauses of varying, random length between actions and keep to an hourly cap. If the site asks for a verification, they stop until you have completed it.

YOU STAY IN CONTROL
• VRM only acts for the account open in the tab.
• 50 actions per hour at most, unless you change this setting (100 at most).
• While it works on the page, a screen says so, with a "Stop everything" button.

YOUR DATA
Nothing from your seller account goes to VRM before you agree. The extension reads neither the password of your selling accounts nor your browsing history. What it reads goes to your VRM account. Nothing is sold, nothing is used for advertising. If you use the online AI, the listing or conversation concerned is sent to Google to prepare the text. Details: https://vrm.center/legal/extension.html

BEFORE YOU INSTALL
• You need a VRM account. There is a free plan, with limits.
• Depending on the plan: automations and automatic hiding start with Starter; profit, numbers given by VRM, and Kops or Souk start with Pro. What each plan includes, and whether it is open yet: https://vrm.center/tarifs
• The extension is in English; the VRM web app is in French for now.
• Vinted's terms do not allow external tools without its agreement: the site may restrict or suspend an account.

VRM is an independent tool. It is neither affiliated with Vinted or eBay, nor endorsed by them.
```

#### Espagnol — captures du dossier `3-espagnol`

`capture-1-accueil.png`, `capture-2-ventes.png`, `capture-3-annonces.png`, `capture-4-republication.png`, `capture-5-acheteurs.png`

```text
VRM ayuda a los revendedores de segunda mano a llevar su actividad en un solo lugar. La extensión añade un panel en Vinted y guarda tus anuncios, tus ventas y tus paquetes en tu cuenta VRM. Ya no tienes que copiar nada a mano.

LO QUE VES
• Tus ventas y tu beneficio, calculado con tus precios de compra.
• Tus anuncios, con sus visitas, sus favoritos y tu número de almacenaje.
• Tus mensajes, tus ofertas y los compradores que marcaron un artículo como favorito.
• Tus paquetes: por dónde van, y los códigos de recogida de los que te esperan.
• Tus compras hechas con Kops o Souk, si autorizas su lectura (planes Pro y Elite).

LO QUE HACES, EN UN CLIC
• Imprimir las etiquetas de envío de tus ventas, con el número de almacenaje del artículo.
• Republicar uno o varios anuncios, en el orden que elijas: VRM hace una copia, elimina el anuncio antiguo y publica la copia.
• Crear, modificar, ocultar o eliminar un anuncio, cambiar un precio.
• Responder a un mensaje, aceptar, rechazar o hacer una oferta, dejar una valoración.
• Escribir a una serie de compradores que marcaron un artículo como favorito, con una oferta si quieres, después de revisar el texto y la lista.
• Para eBay, si lo autorizas: preparar un anuncio y recuperar la etiqueta de una venta.

LO QUE PUEDE FUNCIONAR SOLO, SI LO ACTIVAS
Estos automatismos están apagados al principio. Una vez activados, actúan sin volver a preguntarte:
• aceptar, rechazar o contraofertar según tus precios;
• bajar un precio según tu regla;
• republicar a la hora elegida o cuando un anuncio envejece, volver a publicar un artículo que tienes en varias unidades;
• preparar borradores, crear las etiquetas de envío.
Ningún mensaje sale sin que hayas visto el texto y el destinatario.

LO QUE ESTÁ SIEMPRE ACTIVO
Cuando la venta de un artículo queda probada en otro sitio conectado a VRM, su anuncio se oculta en Vinted, para no venderlo dos veces. No se elimina. Esta protección depende de tu plan.

CÓMO ACTÚA VRM EN EL SITIO
VRM actúa por ti mediante solicitudes enviadas desde la página del sitio abierta en tu navegador, o rellenando su formulario. Los automatismos dejan entre las acciones pausas de duración variable, al azar, y respetan un límite por hora. Si el sitio pide una verificación, se detienen hasta que la hayas hecho.

TÚ TIENES EL CONTROL
• VRM solo actúa para la cuenta abierta en la pestaña.
• 50 acciones por hora como máximo, salvo que cambies este ajuste (100 como máximo).
• Mientras trabaja en la página, una pantalla lo indica, con un botón para detenerlo todo.

TUS DATOS
Nada de tu cuenta de venta va a VRM antes de que lo aceptes. La extensión no lee ni la contraseña de tus cuentas de venta ni tu historial de navegación. Lo que lee va a tu cuenta VRM. No se vende nada, nada sirve para publicidad. Si usas la IA en línea, el anuncio o la conversación correspondiente se envía a Google para preparar el texto. Detalles: https://vrm.center/legal/extension.html

ANTES DE INSTALAR
• Necesitas una cuenta VRM. Hay un plan gratuito, con límites.
• Según el plan: los automatismos y la ocultación automática empiezan con Starter; el beneficio, los números que da VRM, y Kops o Souk empiezan con Pro. Qué incluye cada plan, y si ya está abierto: https://vrm.center/tarifs
• La extensión está en español; la aplicación web de VRM está en francés por ahora.
• Las condiciones de Vinted no permiten herramientas externas sin su acuerdo: el sitio puede limitar o suspender una cuenta.

VRM es una herramienta independiente. No está afiliada a Vinted ni a eBay, ni aprobada por ellos.
```

#### Italien — captures du dossier `4-italien`

`capture-1-accueil.png`, `capture-2-ventes.png`, `capture-3-annonces.png`, `capture-4-republication.png`, `capture-5-acheteurs.png`

```text
VRM aiuta chi rivende articoli di seconda mano a gestire la propria attività in un solo posto. L'estensione aggiunge un pannello su Vinted e salva annunci, vendite e pacchi nel tuo account VRM. Non devi più ricopiare nulla a mano.

COSA VEDI
• Le tue vendite e il tuo guadagno, calcolato con i tuoi prezzi di acquisto.
• I tuoi annunci, con visualizzazioni, preferiti e il tuo numero di magazzino.
• I tuoi messaggi, le tue offerte e gli acquirenti che hanno messo un articolo tra i preferiti.
• I tuoi pacchi: dove sono, e i codici di ritiro di quelli che ti aspettano.
• I tuoi acquisti fatti con Kops o Souk, se ne autorizzi la lettura (piani Pro ed Elite).

COSA FAI, CON UN CLIC
• Stampare le etichette di spedizione delle tue vendite, con il numero di magazzino dell'articolo.
• Ripubblicare uno o più annunci, nell'ordine che scegli tu: VRM ne fa una copia, elimina il vecchio annuncio e pubblica la copia.
• Creare, modificare, nascondere o eliminare un annuncio, cambiare un prezzo.
• Rispondere a un messaggio, accettare, rifiutare o fare un'offerta, lasciare una recensione.
• Scrivere a una serie di acquirenti che hanno messo un articolo tra i preferiti, con un'offerta se vuoi, dopo aver controllato il testo e l'elenco.
• Per eBay, se lo autorizzi: preparare un annuncio e recuperare l'etichetta di una vendita.

COSA PUÒ FUNZIONARE DA SOLO, SE LO ATTIVI
All'inizio questi automatismi sono spenti. Una volta attivati, agiscono senza richiederti conferma:
• accettare, rifiutare o fare una controfferta secondo i tuoi prezzi;
• abbassare un prezzo secondo la tua regola;
• ripubblicare all'ora scelta o quando un annuncio invecchia, rimettere online un articolo che hai in più esemplari;
• preparare bozze, creare le etichette di spedizione.
Nessun messaggio parte senza che tu abbia visto il testo e il destinatario.

COSA È SEMPRE ATTIVO
Quando la vendita di un articolo è provata su un altro sito collegato a VRM, il suo annuncio viene nascosto su Vinted, per non venderlo due volte. Non viene eliminato. Questa protezione dipende dal tuo piano.

COME AGISCE VRM SUL SITO
VRM agisce al tuo posto con richieste inviate dalla pagina del sito aperta nel tuo browser, o compilando il suo modulo. Gli automatismi lasciano tra le azioni pause di durata variabile, casuali, e rispettano un limite orario. Se il sito chiede una verifica, si fermano finché non l'hai completata.

DECIDI SEMPRE TU
• VRM agisce solo per l'account aperto nella scheda.
• Al massimo 50 azioni all'ora, salvo che tu cambi questa impostazione (100 al massimo).
• Mentre lavora sulla pagina, una schermata lo dice, con un pulsante per fermare tutto.

I TUOI DATI
Nulla del tuo account di vendita va a VRM prima del tuo consenso. L'estensione non legge né la password dei tuoi account di vendita né la tua cronologia di navigazione. Quello che legge va nel tuo account VRM. Nulla viene venduto, nulla serve alla pubblicità. Se usi l'IA online, l'annuncio o la conversazione interessata viene inviata a Google per preparare il testo. Dettagli: https://vrm.center/legal/extension.html

PRIMA DI INSTALLARE
• Serve un account VRM. C'è un piano gratuito, con dei limiti.
• A seconda del piano: gli automatismi e l'occultamento automatico partono da Starter; il guadagno, i numeri dati da VRM, e Kops o Souk partono da Pro. Cosa comprende ogni piano, e se è già aperto: https://vrm.center/tarifs
• L'estensione è in italiano; l'app web VRM per ora è in francese.
• Le condizioni di Vinted non consentono strumenti esterni senza il suo accordo: il sito può limitare o sospendere un account.

VRM è uno strumento indipendente. Non è affiliato a Vinted o eBay, né approvato da loro.
```

#### Allemand — captures du dossier `5-allemand`

`capture-1-accueil.png`, `capture-2-ventes.png`, `capture-3-annonces.png`, `capture-4-republication.png`, `capture-5-acheteurs.png`

```text
VRM hilft Wiederverkäufern von Secondhand-Artikeln, alles an einem Ort zu führen. Die Erweiterung fügt auf Vinted ein Fenster hinzu und legt deine Anzeigen, Verkäufe und Pakete in deinem VRM-Konto ab. Du musst nichts mehr von Hand übertragen.

WAS DU SIEHST
• Deine Verkäufe und deinen Gewinn, berechnet mit deinen Einkaufspreisen.
• Deine Anzeigen mit Aufrufen, Favoriten und deiner Lagernummer.
• Deine Nachrichten, deine Angebote und die Käufer, die einen Artikel als Favorit markiert haben.
• Deine Pakete: wo sie sind, und die Abholcodes der Pakete, die auf dich warten.
• Deine Käufe mit Kops oder Souk, wenn du das Lesen erlaubst (Tarife Pro und Elite).

WAS DU MIT EINEM KLICK MACHST
• Versandetiketten deiner Verkäufe drucken, mit der Lagernummer des Artikels.
• Eine oder mehrere Anzeigen neu einstellen, in der Reihenfolge, die du wählst: VRM macht eine Kopie, löscht die alte Anzeige und veröffentlicht die Kopie.
• Eine Anzeige erstellen, bearbeiten, verbergen oder löschen, einen Preis ändern.
• Auf eine Nachricht antworten, ein Angebot annehmen, ablehnen oder machen, eine Bewertung abgeben.
• Einer Reihe von Käufern schreiben, die einen Artikel favorisiert haben, auf Wunsch mit einem Angebot, nachdem du Text und Liste geprüft hast.
• Für eBay, wenn du es erlaubst: eine Anzeige vorbereiten und das Etikett eines Verkaufs abrufen.

WAS VON ALLEIN LAUFEN KANN, WENN DU ES EINSCHALTEST
Diese Automatiken sind am Anfang aus. Einmal eingeschaltet, handeln sie ohne erneute Rückfrage:
• ein Angebot nach deinen Preisen annehmen, ablehnen oder mit einem Gegenangebot beantworten;
• einen Preis nach deiner Regel senken;
• zur gewählten Zeit oder bei alten Anzeigen neu einstellen, einen mehrfach vorhandenen Artikel wieder online stellen;
• Entwürfe vorbereiten, Versandetiketten erstellen.
Keine Nachricht geht hinaus, bevor du Text und Empfänger gesehen hast.

WAS IMMER AKTIV IST
Ist der Verkauf eines Artikels auf einer anderen mit VRM verbundenen Website belegt, wird seine Anzeige auf Vinted verborgen, damit er nicht zweimal verkauft wird. Sie wird nicht gelöscht. Dieser Schutz hängt von deinem Tarif ab.

WIE VRM AUF DER WEBSITE HANDELT
VRM handelt für dich durch Anfragen, die von der in deinem Browser geöffneten Seite der Website gesendet werden, oder indem es ihr Formular ausfüllt. Die Automatiken lassen zwischen den Aktionen zufällige Pausen unterschiedlicher Länge und halten eine Obergrenze pro Stunde ein. Verlangt die Website eine Überprüfung, stoppen sie, bis du sie erledigt hast.

DU BEHÄLTST DIE KONTROLLE
• VRM handelt nur für das Konto, das im Tab geöffnet ist.
• Höchstens 50 Aktionen pro Stunde, außer du änderst diese Einstellung (höchstens 100).
• Während der Arbeit auf der Seite zeigt ein Bildschirm das an, mit einer Schaltfläche, die alles stoppt.

DEINE DATEN
Nichts aus deinem Verkaufskonto geht an VRM, bevor du zustimmst. Die Erweiterung liest weder das Passwort deiner Verkaufskonten noch deinen Browserverlauf. Was sie liest, geht in dein VRM-Konto. Nichts wird verkauft, nichts dient der Werbung. Wenn du die Online-KI nutzt, wird die betreffende Anzeige oder Unterhaltung an Google gesendet, um den Text vorzubereiten. Einzelheiten: https://vrm.center/legal/extension.html

VOR DER INSTALLATION
• Du brauchst ein VRM-Konto. Es gibt einen kostenlosen Tarif mit Grenzen.
• Je nach Tarif: Automatisierungen und das automatische Verbergen gibt es ab Starter; Gewinn, von VRM vergebene Nummern sowie Kops oder Souk ab Pro. Was jeder Tarif enthält und ob er schon offen ist: https://vrm.center/tarifs
• Die Erweiterung ist auf Deutsch; die VRM-Web-App ist vorerst auf Französisch.
• Die Bedingungen von Vinted erlauben keine externen Werkzeuge ohne Zustimmung: Die Website kann ein Konto einschränken oder sperren.

VRM ist ein unabhängiges Werkzeug. Es ist weder mit Vinted oder eBay verbunden noch von ihnen genehmigt.
```

</details>

## 5. La confidentialité (Privacy)

Les textes sont en anglais : l'examinateur les lit.

### Description de l'objectif unique (Single purpose)

```text
Connect the user's own reseller accounts (Vinted; eBay only with their optional permission) to their VRM space: file in VRM their selling activity read on these sites, and carry out on these accounts the selling actions they order from VRM.
```

### Justification de chaque autorisation (Permission justification) : 11 cases

Colle le cadre qui porte le même nom que la case.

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
Run, in the Vinted tab the user already opened, the reads and actions they order, from the page itself (same origin, same cookies). Only files and functions of the package are executed.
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
Tell the user on their computer about an event on THEIR accounts: one of their automations stopping (a bot check or a slow-down asked by the site, an account blocked), or an action they ordered being refused by the extension's safety check (price, account of the tab). A click opens the extension panel or VRM. No advertising, no other use.
```

### Autorisations d'hôte (Host permission) : une seule case

```text
Vinted domains (*.vinted.*): read the signed-in user's own selling activity and carry out the actions they order. Vinted shipping-label storage (svc-shipping-labels on Amazon S3): download the PDF label of a sale. mondialrelay, chronopost, vintedgo: read the public status of parcels the user is waiting for. vrm.center and the VRM database (supabase.co): the user's own VRM account, where this data is stored. Every other site is optional, and nothing is read there until the user clicks "Allow": eBay (the user's own seller account), and Kops and Souk (getkops.com, kops.gg, souk.to), buying tools the user may use, where the extension reads their own accounts, purchases, tracking, pick-up codes and conversation previews. The extension does not run on any other site.
```

<details><summary>Le détail site par site, seulement si Google le demande</summary>

```text
https://*.vinted.fr/*, https://*.vinted.com/*, https://*.vinted.it/*, https://*.vinted.de/*, https://*.vinted.be/*, https://*.vinted.nl/*, https://*.vinted.es/*, https://*.vinted.pt/*, https://*.vinted.at/*, https://*.vinted.lu/*, https://*.vinted.ie/*, https://*.vinted.fi/*, https://*.vinted.sk/*, https://*.vinted.lt/*, https://*.vinted.gr/*, https://*.vinted.hr/* — The user's Vinted accounts: read their activity, carry out their actions. Only the Vinted countries that use the euro (plus vinted.com): another currency is never read or converted.
https://*.vinted.net/* — The photos of their Vinted listings (Vinted image server), to attach them to the same listing on another site.
https://svc-shipping-labels.s3.amazonaws.com/*, https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*, https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/* — The exact hosts of the Amazon S3 bucket from which Vinted serves shipping-label PDFs; the extension downloads the label of a sale to file it with that sale. No other AWS storage.
optional (optional_host_permissions): https://*.ebay.fr/*, https://*.ebay.com/*, https://*.ebay.de/*, https://*.ebay.it/*, https://*.ebay.es/* — The user's eBay accounts: prepare a listing from VRM, fetch the label of a sale. eBay.de, eBay.it and eBay.es: only fetch the shipping label already paid by the buyer of a sale on that site (never a label purchase). Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site.
optional (optional_host_permissions): https://i.ebayimg.com/* — Public photos of THEIR eBay listings: only a photo fingerprint (never the image, no cookie), to recognise the same photo as a Vinted listing. Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site.
https://www.mondialrelay.fr/*, https://www.mondialrelay.be/*, https://ws.chronopost.fr/*, https://carrier.vintedgo.com/* — Read the public status of parcels the user is waiting for (tracking number) when the VRM server cannot; at most 12 reads per hour per carrier.
https://www.chronopost.fr/tracking-no-cms/*, https://vintedgo.com/* (content scripts only) — On a tracking page the user opened, read only the page address (the tracking number), never its content.
https://lgonxzrzjcqthjtbdpzo.supabase.co/* — VRM's database, where the user's space is stored (European Union).
https://vrm.center/* — The VRM app, which drives the extension; the latest version number; a signed configuration made of DATA only (read paths, field names, status translations); a list of Vinted read addresses, not signed, whose shape the extension checks and which can only point to Vinted; read at most every 6 hours.
optional (optional_host_permissions): https://getkops.com/*, https://*.getkops.com/*, https://kops.gg/*, https://*.kops.gg/*, https://souk.to/*, https://*.souk.to/* — Kops and Souk, buying tools the user may already use. Nothing is requested at install: Chrome asks only when the user chooses to read one of them and clicks "Allow" (paid Pro and Elite plans). The extension then reads, in the user's own space on that tool, their buying accounts, purchases, tracking, pick-up point and pick-up code, and the preview of their conversations, to file them in their VRM account. It clicks nothing and sends no message there. Switched off ⇒ the access is given back to Chrome.
```

</details>

### Code distant (Remote code)

**« Non, je n'utilise pas de code distant »**.

### Données utilisées (Data usage)

| case | coche ? | pourquoi |
|---|---|---|
| Informations permettant d'identifier personnellement l'utilisateur | **oui** ✅ | e-mail du compte VRM, pseudos des comptes de revente ; nom et adresse de livraison des acheteurs sur les commandes |
| Informations sur la santé | non ❌ | — |
| Informations financières et de paiement | **oui** ✅ | montants des ventes et des achats, soldes du porte-monnaie Vinted, cotisations sociales affichées ou retenues par Vinted (jamais un numéro de carte) |
| Informations d'authentification | **oui** ✅ | jetons de session des comptes de revente, session VRM ; e-mail et mot de passe VRM tapés dans l'extension (envoyés une fois au service de connexion de VRM, jamais gardés) |
| Communications personnelles | **oui** ✅ | messages des conversations de vente |
| Position | non ❌ | — (l'adresse d'un point relais est celle d'un commerce, rangée avec la commande) |
| Historique Web | non ❌ | l'adresse des onglets est lue sur l'appareil pour retrouver un onglet, jamais gardée ni envoyée |
| Activité de l'utilisateur | **oui** ✅ | l'extension lit les réponses réseau que Vinted envoie à la page ; ni frappes, ni clics enregistrés |
| Contenu du site Web | **oui** ✅ | annonces, commandes, photos, bordereaux |
| Autres données utilisateur (case annoncée par Google en déc. 2026 ; si elle est affichée) | **oui** ✅ | relevés techniques : version de l'extension, étapes, codes d'erreur, réglages. Texte à coller : `SOUMETTRE.md` §5 |

Si une case dit « Je ne collecte aucune donnée » : **ne la coche pas**.
Si la case « Autres données utilisateur » (Other user data) demande une explication, colle :

```text
Technical records needed to run and repair the service: extension version, browser and system type, steps reached, error codes, extension settings, and the paths of Vinted addresses used by the page (without identifiers). They are stored in the user's own VRM space, and are never used for advertising nor sold.
```

Coche ensuite **les trois engagements**, en bas.

### URL des règles de confidentialité (Privacy policy URL)

```text
https://vrm.center/legal/extension.html
```

→ **Enregistrer le brouillon**.

## 6. Les instructions pour l'examinateur (Test instructions)

- Identifiant et mot de passe : ceux du **compte VRM** de démonstration. Tape-les toi-même.
- Instructions : colle le cadre, puis ajoute dessous la ligne `Vinted demo account:` avec l'e-mail et le mot de passe du **compte Vinted** de démonstration.

```text
Two demo accounts are needed: the VRM account below, and the Vinted seller account given under it (both hold no real customer data).
1. Install the extension, open https://www.vinted.fr and sign in with the demo Vinted account.
2. Click the VRM logo on the page and sign in with the demo VRM account.
3. The extension asks for consent before anything from the Vinted account is sent to VRM: click "Yes, store in VRM".
4. The panel lists that account's listings, sales and messages.
How the extension acts on Vinted: it sends requests from the Vinted page open in the user's tab, with the user's own session, or fills in Vinted's form. Actions the user starts: relist (a copy is made, the old listing is deleted, the copy is published), create, edit, hide or delete a listing, change a price, reply, accept, decline or make an offer, leave a review, create a shipping label, and message a series of buyers who favourited an item after checking the text and the list. Automations the seller can switch on (off by default) act without further confirmation: accept, decline or counter offers, lower prices, relist, put a multiple-stock item back online, prepare drafts, create labels. They use pauses of varying, random length between actions, one request at a time, and an hourly cap (50 actions per hour by default, the seller can set 10 to 100). They stop if Vinted asks for a verification, until the seller completes it. In this version, no message is sent automatically. One protection runs without a switch, depending on the plan: an item proven sold on another connected site is hidden on Vinted (not deleted). Paid plans are shown in VRM but subscriptions cannot be purchased at the moment: no payment is needed for this review. The extension acts only for the account signed in to the tab.
```

<details><summary>La case refuse ce texte, trop long ? Colle celui-ci</summary>

```text
Sign in to vinted.fr with the demo Vinted account, click the VRM logo, sign in with the demo VRM account, then "Yes, store in VRM". VRM acts on Vinted by requests sent from the open page. Automations the seller switches on (accept/counter offers, lower prices, relist: old listing deleted) run unattended with random pauses and an hourly cap, and stop if Vinted asks for a verification. Messages need the user's confirmation. No payment needed.
```

</details>

→ **Enregistrer le brouillon**.

## 7. La distribution (Distribution)

| case | quoi choisir |
|---|---|
| Paiement | gratuit à installer |
| Achats intégrés (In-app purchases) | **Non pour l'instant** : les paiements de VRM sont fermés. À passer sur **Oui** le jour où tu les ouvres |
| Visibilité | **Non répertoriée** (Unlisted) : seuls ceux qui ont le lien l'installent. C'est ce que tu avais choisi en décembre ; « Publique » la met dans la recherche |
| Régions | toutes |

→ **Enregistrer le brouillon**.

## 8. Envoyer

1. Relis l'aperçu : nom, description, images dans l'ordre.
2. **Envoyer pour examen** (Submit for review). Bouton gris ? Une case manque : souvent l'e-mail pas confirmé ou la vérification du commerçant.
3. Google demande confirmation. La case de publication automatique cochée : VRM paraît dès l'accord. Décochée : tu publies toi-même, dans les 30 jours.

- **Accepté** : envoie le lien de la fiche à Claude.
- **Refusé** : copie le message exact à Claude. Ne renvoie rien avant.

## 9. Après l'acceptation : passer de l'ancienne extension à celle de la boutique

Pour Chrome, ce sont deux extensions différentes : celle de la boutique ne remplace pas celle installée avec le zip. Il ne faut jamais garder les deux.
À faire dans chaque Chrome, et à dire à tes clients qui ont déjà le zip :

1. Attends la fin d'une republication ou d'un envoi en cours.
2. Ouvre `chrome://extensions` et, sur l'ancienne VRM, clique **Supprimer**.
3. Installe VRM depuis la boutique.
4. Recharge l'onglet Vinted, clique le logo VRM et **reconnecte-toi** à ton compte VRM.
5. Réponds **« Oui, ranger dans VRM »** quand l'extension demande ton accord, pour chaque compte Vinted.

Les ventes, les numéros et les réglages sont dans le compte VRM : ils reviennent après la connexion.

**Toi, si tu te sers encore de Leboncoin ou de Vestiaire dans l'extension : garde le zip**, sans installer celle de la boutique. Elle n'a pas ces deux sites.

---

## Ce qui a été vérifié chez Google

Le 1er janvier 2027, dans les extraits de la documentation officielle donnés par la recherche : l'atelier de Claude ne peut pas ouvrir ces pages.

- étapes, envoi, publication sous 30 jours : https://developer.chrome.com/docs/webstore/publish/
- images : https://developer.chrome.com/docs/webstore/images
- compte : https://developer.chrome.com/docs/webstore/set-up-account
- commerçant : https://developer.chrome.com/docs/webstore/program-policies/trader-verification-faq
- confidentialité : https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
- case « Autres données utilisateur », annoncée pour janvier 2027 : https://developer.chrome.com/blog/cws-updates-dec-2026
- examinateur : https://developer.chrome.com/docs/webstore/cws-dashboard-test-instructions
- distribution : https://developer.chrome.com/docs/webstore/cws-dashboard-distribution
- durée de l'examen : https://developer.chrome.com/docs/webstore/review-process

Pas confirmé : le libellé exact de chaque case en français, le nombre de caractères permis par case (chaque justification fait moins de 1 000 caractères) et si l'envoi attend la fin de la vérification du commerçant.
