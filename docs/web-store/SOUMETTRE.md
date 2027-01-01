# Déposer VRM sur le Chrome Web Store — pas à pas

> Compte 30 minutes, plus la vérification de ton identité par Google. Fais les étapes dans l'ordre.
> Un texte dans un cadre gris se copie en entier. Un nom d'image en bleu télécharge l'image.
> Extension **5.823.3**. Page fabriquée par `node scripts/soumettre-web-store.cjs` : ne la modifie pas à la main.

**Si Google t'affiche autre chose que ce qui est écrit ici, arrête-toi et envoie une capture à Claude.** Les noms des
boutons peuvent changer un peu (le nom anglais est entre parenthèses).

> ## ⛔ Ne dépose jamais l'ancien paquet 5.823.3
> Dépose **seulement le fichier que Claude te donne** pour ce dépôt. L'ancien n'a pas les protections demandées par Google.
>
> **Ce guide n'est pas encore prêt : le nouveau paquet n'est pas fait.** Attends le message de Claude.

**Aie sous la main :**

- le **nouveau paquet** donné par Claude ;
- une carte bancaire, pour les **5 $** de Google (une seule fois) ;
- ton compte Google avec la **validation en deux étapes** activée : https://myaccount.google.com/security ;
- **deux comptes de démonstration** pour l'examinateur : un compte VRM et un compte Vinted (étape 1) ;
- ton adresse professionnelle et ton téléphone.

---

## 1. Prépare tes affaires (5 min)

- [ ] Claude t'a confirmé que la version **5.823.3** est en ligne.
- [ ] Enregistre le paquet `VRM-extension-webstore.zip` que Claude t'a donné. Ne l'ouvre pas. (Jamais `VRM-extension.zip` : Google le refuse.)
- [ ] Ouvre **https://vrm.center/legal/extension.html** : ton nom et ton e-mail y sont, et rien n'est « à compléter ».
- [ ] Télécharge les images :
  - [icone-128.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/icone-128.png) (128 × 128) · [tuile-440x280.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/tuile-440x280.png) (440 × 280) · [bandeau-1400x560.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/bandeau-1400x560.png) (1400 × 560)
  - Français : [fr/capture-1-accueil.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/fr/capture-1-accueil.png) (1280 × 800) · [fr/capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/fr/capture-2-ventes.png) (1280 × 800) · [fr/capture-3-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/fr/capture-3-annonces.png) (1280 × 800) · [fr/capture-4-republication.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/fr/capture-4-republication.png) (1280 × 800) · [fr/capture-5-acheteurs.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/fr/capture-5-acheteurs.png) (1280 × 800)
  - Anglais : [en/capture-1-accueil.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en/capture-1-accueil.png) (1280 × 800) · [en/capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en/capture-2-ventes.png) (1280 × 800) · [en/capture-3-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en/capture-3-annonces.png) (1280 × 800) · [en/capture-4-republication.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en/capture-4-republication.png) (1280 × 800) · [en/capture-5-acheteurs.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en/capture-5-acheteurs.png) (1280 × 800)
  - Espagnol : [es/capture-1-accueil.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es/capture-1-accueil.png) (1280 × 800) · [es/capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es/capture-2-ventes.png) (1280 × 800) · [es/capture-3-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es/capture-3-annonces.png) (1280 × 800) · [es/capture-4-republication.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es/capture-4-republication.png) (1280 × 800) · [es/capture-5-acheteurs.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es/capture-5-acheteurs.png) (1280 × 800)
  - Italien : [it/capture-1-accueil.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it/capture-1-accueil.png) (1280 × 800) · [it/capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it/capture-2-ventes.png) (1280 × 800) · [it/capture-3-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it/capture-3-annonces.png) (1280 × 800) · [it/capture-4-republication.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it/capture-4-republication.png) (1280 × 800) · [it/capture-5-acheteurs.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it/capture-5-acheteurs.png) (1280 × 800)
  - Allemand : [de/capture-1-accueil.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de/capture-1-accueil.png) (1280 × 800) · [de/capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de/capture-2-ventes.png) (1280 × 800) · [de/capture-3-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de/capture-3-annonces.png) (1280 × 800) · [de/capture-4-republication.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de/capture-4-republication.png) (1280 × 800) · [de/capture-5-acheteurs.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de/capture-5-acheteurs.png) (1280 × 800)
  - Range chaque langue dans son dossier : les noms sont les mêmes d'une langue à l'autre.

**Les deux comptes de démonstration.** Sans eux, l'examinateur ne voit que l'écran de connexion et peut refuser.

1. **Un compte VRM** : crée-le sur https://vrm.center avec une adresse à toi réservée à ça et un mot de passe neuf. Confirme l'e-mail.
   N'y relie aucun de tes vrais comptes. N'active pas la double vérification dessus.
2. **Un compte Vinted** : pas un de tes comptes de vente, puisque tu donnes son mot de passe. Mets-y deux ou trois annonces, sinon
   tout paraît vide. Vinted peut demander un code par e-mail ou SMS à l'examinateur : surveille cette adresse pendant l'examen.

Garde ces mots de passe pour toi : tu les taperas seulement chez Google, jamais dans une conversation ni dans un fichier du projet.

## 2. Écran « Compte » (Account)

Ouvre **https://chrome.google.com/webstore/devconsole** avec le compte Google que tu garderas. Accepte le contrat et paie les 5 $.
Puis, menu de gauche, **Compte** :

| case | quoi mettre |
|---|---|
| Nom de l'éditeur (Publisher name) | `VRM` |
| E-mail de contact | l'adresse de contact de VRM. Google envoie un lien : **clique-le** |
| Adresse postale (Physical address) | ton adresse professionnelle. Obligatoire, parce que VRM vend des abonnements |
| Commerçant (Trader) | **« Je suis un commerçant »** : tu vends un abonnement à des clients en Europe |
| Nom légal, adresse, téléphone, e-mail | exactement ceux de ton entreprise et de la page de l'étape 1 |

⚠️ Google **affiche ces coordonnées sur la fiche**. Il peut demander un justificatif et mettre quelques jours. Vérifie tout
avant d'enregistrer : changer une ligne plus tard relance la vérification.

→ **Enregistrer**.

## 3. Écran « Nouvel élément » (New item)

1. **+ Nouvel élément** → choisis `VRM-extension-webstore.zip` → **Importer**.
2. Vérifie : **VRM — outil du revendeur**, version **celle que Claude t'a donnée**. Si c'est écrit 5.823.3, ce n'est pas le bon fichier : supprime l'élément. Un message rouge ? Arrête-toi et copie-le à Claude.

## 4. Écran « Fiche » (Store listing)

Le nom et le résumé viennent du paquet. Choisis la langue **Français**.

| case | quoi mettre |
|---|---|
| Description | le cadre juste dessous |
| Catégorie | **Outils** (Tools) |
| Langue | Français |
| Icône | [icone-128.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/icone-128.png) (128 × 128) |
| Captures d'écran, dans cet ordre | [fr/capture-1-accueil.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/fr/capture-1-accueil.png) (1280 × 800) · [fr/capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/fr/capture-2-ventes.png) (1280 × 800) · [fr/capture-3-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/fr/capture-3-annonces.png) (1280 × 800) · [fr/capture-4-republication.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/fr/capture-4-republication.png) (1280 × 800) · [fr/capture-5-acheteurs.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/fr/capture-5-acheteurs.png) (1280 × 800) |
| Petite tuile (Small promo tile) | [tuile-440x280.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/tuile-440x280.png) (440 × 280) |
| Grande tuile (Marquee) | [bandeau-1400x560.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/bandeau-1400x560.png) (1400 × 560) |
| Vidéo | laisse vide |
| URL officielle | laisse **Aucune** |
| Page d'accueil | `https://vrm.center` |
| Assistance | `https://vrm.center/aide` |
| Contenu pour adultes | **Non** |

### Description — Français

```text
VRM aide les revendeurs de seconde main à tenir leur activité au même endroit. L'extension ajoute un panneau sur Vinted et range tes annonces, tes ventes et tes colis dans ton compte VRM. Tu n'as plus rien à recopier.

CE QUE TU VOIS
• Tes ventes et ton bénéfice, calculé avec tes prix d'achat.
• Tes annonces, avec leurs vues, leurs favoris et ton numéro de rangement.
• Tes messages, tes offres et les acheteurs qui ont mis un article en favori.
• Tes colis : où ils en sont, et les codes de retrait des colis qui t'attendent.
• Tes achats faits avec Kops ou Souk, si tu autorises leur lecture (offre Tout VRM).

CE QUE TU FAIS, EN UN CLIC
• Imprimer les bordereaux de tes ventes, avec le numéro de rangement de l'article.
• Republier une ou plusieurs annonces, dans l'ordre que tu choisis.
• Modifier une annonce, changer un prix, masquer un article.
• Répondre à un message, accepter, refuser ou faire une offre.
• Pour eBay, si tu l'autorises : préparer une annonce et récupérer l'étiquette d'une vente.

CE QUI PEUT TOURNER SEUL, SI TU L'ALLUMES
Ces automatismes sont éteints au départ. Tu peux faire accepter les offres au-dessus de ton prix minimum, ou baisser un prix selon ta règle. Aucun message ne part sans que tu aies vu le texte et le destinataire.

CE QUI EST TOUJOURS ACTIF
Quand la vente d'un article est prouvée sur un autre site relié à VRM, son annonce est masquée sur Vinted, pour ne pas le vendre deux fois. Elle n'est pas supprimée.

TU GARDES LA MAIN
• VRM agit seulement pour le compte ouvert dans l'onglet.
• 50 actions par heure au plus, sauf si tu changes ce réglage. Une demande de vérification du site arrête tout.
• Pendant un travail sur la page, un écran le dit, avec un bouton « Tout arrêter ».

TES DONNÉES
Rien de ton compte de vente ne part vers VRM avant ton accord. L'extension ne lit ni le mot de passe de tes comptes de vente, ni ton historique de navigation. Ce qu'elle lit va dans ton compte VRM. Rien n'est vendu, rien ne sert à la publicité. Si tu utilises l'IA en ligne, l'annonce ou la conversation concernée est envoyée à Google pour préparer le texte. Le détail : https://vrm.center/legal/extension.html

À SAVOIR AVANT D'INSTALLER
• Il faut un compte VRM. Une offre gratuite existe, avec des limites ; les offres payantes et leurs prix sont sur https://vrm.center/tarifs
• Les conditions de Vinted n'autorisent pas les outils externes sans son accord : le site peut limiter ou suspendre un compte.

VRM est un outil indépendant. Il n'est ni affilié à Vinted ou eBay, ni approuvé par eux.
```

→ **Enregistrer le brouillon**.

### Les 4 autres langues

Même écran : menu de la langue, en haut. Pour chacune, colle sa description et mets ses 5 captures. L'icône et les tuiles ne changent pas.
Enregistre le brouillon après chaque langue. Tu peux aussi les ajouter un autre jour.

#### Anglais

Captures : [en/capture-1-accueil.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en/capture-1-accueil.png) (1280 × 800) · [en/capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en/capture-2-ventes.png) (1280 × 800) · [en/capture-3-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en/capture-3-annonces.png) (1280 × 800) · [en/capture-4-republication.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en/capture-4-republication.png) (1280 × 800) · [en/capture-5-acheteurs.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/en/capture-5-acheteurs.png) (1280 × 800)

```text
VRM helps second-hand resellers keep their business in one place. The extension adds a panel on Vinted and files your listings, sales and parcels in your VRM account. Nothing left to copy by hand.

WHAT YOU SEE
• Your sales and your profit, worked out with your purchase prices.
• Your listings, with their views, favourites and your storage number.
• Your messages, your offers and the buyers who favourited an item.
• Your parcels: where they are, and the pickup codes of those waiting for you.
• Your purchases made with Kops or Souk, if you allow them to be read (Tout VRM plan).

WHAT YOU DO, IN ONE CLICK
• Print the shipping labels of your sales, with the item's storage number.
• Relist one or several items, in the order you choose.
• Edit a listing, change a price, hide an item.
• Reply to a message, accept, decline or make an offer.
• For eBay, if you allow it: prepare a listing and fetch the label of a sale.

WHAT CAN RUN ON ITS OWN, IF YOU SWITCH IT ON
These automations are off at first. You can have offers above your minimum price accepted, or a price lowered by your own rule. No message leaves before you have seen its text and its recipient.

WHAT IS ALWAYS ON
When the sale of an item is proven on another site connected to VRM, its listing is hidden on Vinted, so it is not sold twice. It is not deleted.

YOU STAY IN CONTROL
• VRM only acts for the account open in the tab.
• 50 actions per hour at most, unless you change this setting. A verification request from the site stops everything.
• While it works on the page, a screen says so, with a "Stop everything" button.

YOUR DATA
Nothing from your seller account goes to VRM before you agree. The extension reads neither the password of your selling accounts nor your browsing history. What it reads goes to your VRM account. Nothing is sold, nothing is used for advertising. If you use the online AI, the listing or conversation concerned is sent to Google to prepare the text. Details: https://vrm.center/legal/extension.html

BEFORE YOU INSTALL
• You need a VRM account. There is a free plan, with limits; paid plans and their prices are at https://vrm.center/tarifs
• The extension is in English; the VRM web app is in French for now.
• Vinted's terms do not allow external tools without its agreement: the site may restrict or suspend an account.

VRM is an independent tool. It is neither affiliated with Vinted or eBay, nor endorsed by them.
```

#### Espagnol

Captures : [es/capture-1-accueil.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es/capture-1-accueil.png) (1280 × 800) · [es/capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es/capture-2-ventes.png) (1280 × 800) · [es/capture-3-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es/capture-3-annonces.png) (1280 × 800) · [es/capture-4-republication.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es/capture-4-republication.png) (1280 × 800) · [es/capture-5-acheteurs.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/es/capture-5-acheteurs.png) (1280 × 800)

```text
VRM ayuda a los revendedores de segunda mano a llevar su actividad en un solo lugar. La extensión añade un panel en Vinted y guarda tus anuncios, tus ventas y tus paquetes en tu cuenta VRM. Ya no tienes que copiar nada a mano.

LO QUE VES
• Tus ventas y tu beneficio, calculado con tus precios de compra.
• Tus anuncios, con sus visitas, sus favoritos y tu número de almacenaje.
• Tus mensajes, tus ofertas y los compradores que marcaron un artículo como favorito.
• Tus paquetes: por dónde van, y los códigos de recogida de los que te esperan.
• Tus compras hechas con Kops o Souk, si autorizas su lectura (plan Tout VRM).

LO QUE HACES, EN UN CLIC
• Imprimir las etiquetas de envío de tus ventas, con el número de almacenaje del artículo.
• Republicar uno o varios anuncios, en el orden que elijas.
• Modificar un anuncio, cambiar un precio, ocultar un artículo.
• Responder a un mensaje, aceptar, rechazar o hacer una oferta.
• Para eBay, si lo autorizas: preparar un anuncio y recuperar la etiqueta de una venta.

LO QUE PUEDE FUNCIONAR SOLO, SI LO ACTIVAS
Estos automatismos están apagados al principio. Puedes hacer que se acepten las ofertas por encima de tu precio mínimo, o bajar un precio según tu regla. Ningún mensaje sale sin que hayas visto el texto y el destinatario.

LO QUE ESTÁ SIEMPRE ACTIVO
Cuando la venta de un artículo queda probada en otro sitio conectado a VRM, su anuncio se oculta en Vinted, para no venderlo dos veces. No se elimina.

TÚ TIENES EL CONTROL
• VRM solo actúa para la cuenta abierta en la pestaña.
• 50 acciones por hora como máximo, salvo que cambies este ajuste. Una petición de verificación del sitio lo detiene todo.
• Mientras trabaja en la página, una pantalla lo indica, con un botón para detenerlo todo.

TUS DATOS
Nada de tu cuenta de venta va a VRM antes de que lo aceptes. La extensión no lee ni la contraseña de tus cuentas de venta ni tu historial de navegación. Lo que lee va a tu cuenta VRM. No se vende nada, nada sirve para publicidad. Si usas la IA en línea, el anuncio o la conversación correspondiente se envía a Google para preparar el texto. Detalles: https://vrm.center/legal/extension.html

ANTES DE INSTALAR
• Necesitas una cuenta VRM. Hay un plan gratuito, con límites; los planes de pago y sus precios están en https://vrm.center/tarifs
• La extensión está en español; la aplicación web de VRM está en francés por ahora.
• Las condiciones de Vinted no permiten herramientas externas sin su acuerdo: el sitio puede limitar o suspender una cuenta.

VRM es una herramienta independiente. No está afiliada a Vinted ni a eBay, ni aprobada por ellos.
```

#### Italien

Captures : [it/capture-1-accueil.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it/capture-1-accueil.png) (1280 × 800) · [it/capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it/capture-2-ventes.png) (1280 × 800) · [it/capture-3-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it/capture-3-annonces.png) (1280 × 800) · [it/capture-4-republication.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it/capture-4-republication.png) (1280 × 800) · [it/capture-5-acheteurs.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/it/capture-5-acheteurs.png) (1280 × 800)

```text
VRM aiuta chi rivende articoli di seconda mano a gestire la propria attività in un solo posto. L'estensione aggiunge un pannello su Vinted e salva annunci, vendite e pacchi nel tuo account VRM. Non devi più ricopiare nulla a mano.

COSA VEDI
• Le tue vendite e il tuo guadagno, calcolato con i tuoi prezzi di acquisto.
• I tuoi annunci, con visualizzazioni, preferiti e il tuo numero di magazzino.
• I tuoi messaggi, le tue offerte e gli acquirenti che hanno messo un articolo tra i preferiti.
• I tuoi pacchi: dove sono, e i codici di ritiro di quelli che ti aspettano.
• I tuoi acquisti fatti con Kops o Souk, se ne autorizzi la lettura (piano Tout VRM).

COSA FAI, CON UN CLIC
• Stampare le etichette di spedizione delle tue vendite, con il numero di magazzino dell'articolo.
• Ripubblicare uno o più annunci, nell'ordine che scegli tu.
• Modificare un annuncio, cambiare un prezzo, nascondere un articolo.
• Rispondere a un messaggio, accettare, rifiutare o fare un'offerta.
• Per eBay, se lo autorizzi: preparare un annuncio e recuperare l'etichetta di una vendita.

COSA PUÒ FUNZIONARE DA SOLO, SE LO ATTIVI
All'inizio questi automatismi sono spenti. Puoi far accettare le offerte sopra il tuo prezzo minimo, o abbassare un prezzo secondo la tua regola. Nessun messaggio parte senza che tu abbia visto il testo e il destinatario.

COSA È SEMPRE ATTIVO
Quando la vendita di un articolo è provata su un altro sito collegato a VRM, il suo annuncio viene nascosto su Vinted, per non venderlo due volte. Non viene eliminato.

DECIDI SEMPRE TU
• VRM agisce solo per l'account aperto nella scheda.
• Al massimo 50 azioni all'ora, salvo che tu cambi questa impostazione. Una richiesta di verifica del sito ferma tutto.
• Mentre lavora sulla pagina, una schermata lo dice, con un pulsante per fermare tutto.

I TUOI DATI
Nulla del tuo account di vendita va a VRM prima del tuo consenso. L'estensione non legge né la password dei tuoi account di vendita né la tua cronologia di navigazione. Quello che legge va nel tuo account VRM. Nulla viene venduto, nulla serve alla pubblicità. Se usi l'IA online, l'annuncio o la conversazione interessata viene inviata a Google per preparare il testo. Dettagli: https://vrm.center/legal/extension.html

PRIMA DI INSTALLARE
• Serve un account VRM. C'è un piano gratuito, con dei limiti; i piani a pagamento e i prezzi sono su https://vrm.center/tarifs
• L'estensione è in italiano; l'app web VRM per ora è in francese.
• Le condizioni di Vinted non consentono strumenti esterni senza il suo accordo: il sito può limitare o sospendere un account.

VRM è uno strumento indipendente. Non è affiliato a Vinted o eBay, né approvato da loro.
```

#### Allemand

Captures : [de/capture-1-accueil.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de/capture-1-accueil.png) (1280 × 800) · [de/capture-2-ventes.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de/capture-2-ventes.png) (1280 × 800) · [de/capture-3-annonces.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de/capture-3-annonces.png) (1280 × 800) · [de/capture-4-republication.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de/capture-4-republication.png) (1280 × 800) · [de/capture-5-acheteurs.png](https://github.com/julatace/cancale-v67/raw/main/docs/web-store/images/de/capture-5-acheteurs.png) (1280 × 800)

```text
VRM hilft Wiederverkäufern von Secondhand-Artikeln, alles an einem Ort zu führen. Die Erweiterung fügt auf Vinted ein Fenster hinzu und legt deine Anzeigen, Verkäufe und Pakete in deinem VRM-Konto ab. Du musst nichts mehr von Hand übertragen.

WAS DU SIEHST
• Deine Verkäufe und deinen Gewinn, berechnet mit deinen Einkaufspreisen.
• Deine Anzeigen mit Aufrufen, Favoriten und deiner Lagernummer.
• Deine Nachrichten, deine Angebote und die Käufer, die einen Artikel als Favorit markiert haben.
• Deine Pakete: wo sie sind, und die Abholcodes der Pakete, die auf dich warten.
• Deine Käufe mit Kops oder Souk, wenn du das Lesen erlaubst (Tarif Tout VRM).

WAS DU MIT EINEM KLICK MACHST
• Versandetiketten deiner Verkäufe drucken, mit der Lagernummer des Artikels.
• Eine oder mehrere Anzeigen neu einstellen, in der Reihenfolge, die du wählst.
• Eine Anzeige bearbeiten, einen Preis ändern, einen Artikel verbergen.
• Auf eine Nachricht antworten, ein Angebot annehmen, ablehnen oder machen.
• Für eBay, wenn du es erlaubst: eine Anzeige vorbereiten und das Etikett eines Verkaufs abrufen.

WAS VON ALLEIN LAUFEN KANN, WENN DU ES EINSCHALTEST
Diese Automatiken sind am Anfang aus. Du kannst Angebote über deinem Mindestpreis annehmen oder einen Preis nach deiner Regel senken lassen. Keine Nachricht geht hinaus, bevor du Text und Empfänger gesehen hast.

WAS IMMER AKTIV IST
Ist der Verkauf eines Artikels auf einer anderen mit VRM verbundenen Website belegt, wird seine Anzeige auf Vinted verborgen, damit er nicht zweimal verkauft wird. Sie wird nicht gelöscht.

DU BEHÄLTST DIE KONTROLLE
• VRM handelt nur für das Konto, das im Tab geöffnet ist.
• Höchstens 50 Aktionen pro Stunde, außer du änderst diese Einstellung. Eine Sicherheitsabfrage der Website stoppt alles.
• Während der Arbeit auf der Seite zeigt ein Bildschirm das an, mit einer Schaltfläche, die alles stoppt.

DEINE DATEN
Nichts aus deinem Verkaufskonto geht an VRM, bevor du zustimmst. Die Erweiterung liest weder das Passwort deiner Verkaufskonten noch deinen Browserverlauf. Was sie liest, geht in dein VRM-Konto. Nichts wird verkauft, nichts dient der Werbung. Wenn du die Online-KI nutzt, wird die betreffende Anzeige oder Unterhaltung an Google gesendet, um den Text vorzubereiten. Einzelheiten: https://vrm.center/legal/extension.html

VOR DER INSTALLATION
• Du brauchst ein VRM-Konto. Es gibt einen kostenlosen Tarif mit Grenzen; die bezahlten Tarife und ihre Preise stehen auf https://vrm.center/tarifs
• Die Erweiterung ist auf Deutsch; die VRM-Web-App ist vorerst auf Französisch.
• Die Bedingungen von Vinted erlauben keine externen Werkzeuge ohne Zustimmung: Die Website kann ein Konto einschränken oder sperren.

VRM ist ein unabhängiges Werkzeug. Es ist weder mit Vinted oder eBay verbunden noch von ihnen genehmigt.
```

## 5. Écran « Confidentialité » (Privacy)

Les textes sont en anglais : ce sont les examinateurs de Google qui les lisent.

### But unique (Single purpose)

```text
Connect the user's own reseller accounts (Vinted; eBay only with their optional permission) to their VRM space: file in VRM their selling activity read on these sites, and carry out on these accounts the selling actions they order from VRM.
```

### Une justification par autorisation (11)

Chaque case porte le nom d'une autorisation. Colle le cadre du même nom.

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

### Les sites (Host permission) — une seule case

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
optional (optional_host_permissions): https://getkops.com/*, https://*.getkops.com/*, https://kops.gg/*, https://*.kops.gg/*, https://souk.to/*, https://*.souk.to/* — Kops and Souk, buying tools the user may already use. Nothing is requested at install: Chrome asks only when the user chooses to read one of them and clicks "Allow" (paid Tout VRM plan). The extension then reads, in the user's own space on that tool, their buying accounts, purchases, tracking, pick-up point and pick-up code, and the preview of their conversations, to file them in their VRM account. It clicks nothing and sends no message there. Switched off ⇒ the access is given back to Chrome.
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

Coche ensuite **les trois engagements** : pas de vente des données, pas d'usage sans rapport avec le but, pas d'usage pour un crédit.

### Adresse des règles de confidentialité

```text
https://vrm.center/legal/extension.html
```

→ **Enregistrer le brouillon**.

## 6. Écran « Instructions de test » (Test instructions)

- Identifiant et mot de passe : ceux du **compte VRM** de démonstration. Tape-les toi-même.
- Instructions : colle le cadre, puis ajoute dessous, à la main, une ligne `Vinted demo account:` avec l'e-mail et le mot de passe du **compte Vinted** de démonstration.

```text
Two demo accounts are needed: the VRM account below, and the Vinted seller account given under it (both hold no real customer data).
1. Install the extension, open https://www.vinted.fr and sign in with the demo Vinted account.
2. Click the VRM logo on the page and sign in with the demo VRM account.
3. The extension asks for consent before anything from the Vinted account is sent to VRM: click "Yes, store in VRM".
4. The panel lists that account's listings, sales and messages.
Actions are started by the user. Optional automations are off by default and capped (50 actions per hour, one request at a time, stop at the first bot check). In this version, no message is sent automatically. One protection is always on: an item proven sold on another connected site is hidden on Vinted (not deleted). The extension acts only for the account signed in to the tab.
```

→ **Enregistrer le brouillon**.

## 7. Écran « Distribution »

| case | quoi choisir |
|---|---|
| Paiement | gratuit à installer |
| Achats intégrés (In-app purchases) | **Oui** : VRM propose des abonnements |
| Visibilité | **à toi de choisir**, voir juste dessous |
| Régions | toutes |

**La visibilité, au choix :**

- **Non répertoriée** (Unlisted) : seuls ceux qui ont le lien peuvent la trouver et l'installer.
- **Publique** (Public) : tout le monde la trouve dans la recherche du Chrome Web Store.

Google l'examine dans les deux cas.

→ **Enregistrer le brouillon**.

## 8. Envoyer

1. Relis l'aperçu : nom, description, images dans l'ordre.
2. **Envoyer pour examen** (Submit for review). Bouton gris ? Une case manque : souvent l'e-mail pas confirmé ou la vérification du commerçant.
3. Google répond par e-mail, en quelques jours, parfois plusieurs semaines pour une première extension.

- **Accepté** : envoie le lien de la fiche à Claude. Le bouton « Ajouter l'extension » de VRM y mènera.
- **Refusé** : copie le message exact à Claude. Les réponses prêtes sont dans `LISEZMOI.md`. Ne renvoie rien avant.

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

Le 1er janvier 2027, dans les extraits de la documentation officielle donnés par la recherche (les pages entières étaient bloquées, deux essais,
depuis l'atelier de Claude) :

- images : https://developer.chrome.com/docs/webstore/images
- compte, adresse postale : https://developer.chrome.com/docs/webstore/set-up-account
- commerçant : https://developer.chrome.com/docs/webstore/program-policies/trader-verification-faq
- confidentialité : https://developer.chrome.com/docs/webstore/cws-dashboard-privacy
- cases de données ajoutées (arrivée annoncée en janvier 2027) : https://developer.chrome.com/blog/cws-updates-dec-2026
- test : https://developer.chrome.com/docs/webstore/cws-dashboard-test-instructions
- distribution : https://developer.chrome.com/docs/webstore/cws-dashboard-distribution

Pas confirmé : le nombre de caractères permis par case (chaque justification fait moins de 1 000 caractères, par prudence) et le libellé exact des boutons.
