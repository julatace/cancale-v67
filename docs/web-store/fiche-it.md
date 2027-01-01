# Scheda del Chrome Web Store — testi da incollare (italiano)

> 23 dic. 2026 · pacchetto `public/VRM-extension-webstore.zip` (`node scripts/paquet-web-store.cjs`, verificato da
> `node scripts/audit-web-store.cjs`). Guida passo passo (in francese): `LISEZMOI.md`.
> Nella console: « Scheda del Play Store » → menu delle lingue → aggiungi **italiano**, poi incolla questo file.
> Ogni autorizzazione e ogni sito del manifesto ha la SUA riga qui sotto, tra accenti gravi: `audit-web-store.cjs`
> diventa rosso se ne manca una.

---

## 1. Scheda dello store

**Nome** (letto dal pacchetto, `_locales/it`): VRM — lo strumento del rivenditore

**Riepilogo** (letto dal pacchetto, `_locales/it/messages.json`, 100 caratteri su 132):
<!-- resume -->
Collega i tuoi account Vinted ed eBay a VRM: annunci, vendite, pacchi ed etichette, dal tuo browser.
<!-- /resume -->

**Descrizione**:
<!-- description -->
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
<!-- /description -->

**Categoria**: Produttività → **Strumenti** (oppure *Flusso di lavoro e pianificazione*). Mai « Shopping ».
**Immagini** (in `docs/web-store/images/`, dati inventati): `icone-128.png`; schermate, in questo ordine: `it/capture-1-accueil.png`, `it/capture-2-ventes.png`, `it/capture-3-annonces.png`, `it/capture-4-republication.png`, `it/capture-5-acheteurs.png` (1280 × 800). I riquadri sono comuni a tutte le lingue: `tuile-440x280.png`, `bandeau-1400x560.png`.

---

## 2. Pratiche sulla privacy

(La console ha UNA sola scheda privacy per tutte le lingue: incolla la versione francese o inglese. Questa traduzione
serve a leggerla.)

### Scopo unico
<!-- objectif -->
Collegare gli account di rivendita dell'utente (Vinted; eBay solo con la sua autorizzazione facoltativa) al suo spazio VRM: salvare in VRM la sua attività di vendita letta su questi siti ed eseguire su questi account le azioni di vendita che richiede da VRM.
<!-- /objectif -->

### Giustificazione delle autorizzazioni

| autorizzazione | giustificazione |
|---|---|
| `cookies` | Leggere i cookie di sessione di Vinted (access_token_web, refresh_token_web, anon_id) per sapere quale account Vinted è collegato e agire solo per suo conto; questi token sono salvati nello spazio VRM dell'utente solo se lo accetta (« Autorizza » nell'estensione; altrimenti non lasciano il browser), per eseguire le azioni che richiede. Nessun altro cookie viene letto. |
| `storage` | Conservare lo stato dell'estensione tra due risvegli del service worker: sessione VRM, contatori del limite di azioni orario, comandi in attesa, date delle attività. |
| `unlimitedStorage` | Non perdere mai questo stato perché la memoria locale da 10 MB è piena: una scrittura rifiutata dimenticherebbe una pausa o un limite di sicurezza. Nulla viene inviato altrove per questo. |
| `alarms` | Rilanciare le attività periodiche: lettura degli account (ogni 10–20 minuti), foto in attesa, rinnovo della sessione VRM. |
| `offscreen` | Aprire un documento invisibile dell'estensione per usare il modello linguistico integrato in Chrome (sul dispositivo) quando il service worker non lo espone: scrivere una risposta a un acquirente, se il venditore l'ha attivato e il suo piano lo include. Nessuna pagina web caricata. Il modello gira sul dispositivo e nulla va a un fornitore di IA; solo il testo che ha scritto è annotato nel registro dell'IA del venditore, nel suo spazio VRM (30 giorni). |
| `scripting` | Eseguire, nella scheda Vinted già aperta dall'utente, le letture e le azioni che richiede, dalla pagina stessa (stessa origine, stessi cookie). Vengono eseguiti solo file e funzioni del pacchetto. |
| `tabs` | Ritrovare la scheda del sito o di VRM già aperta, aprire la pagina utile (VRM, modulo dell'annuncio) quando l'utente lo chiede, e dire a VRM quali siti di rivendita sono aperti in questo browser (sì o no, senza indirizzo); l'indirizzo delle schede non viene né conservato né inviato. |
| `downloads` | Riconoscere il PDF di un'etichetta di spedizione che l'utente scarica da Vinted, per salvarlo con la vendita, e salvare i file che chiede lui stesso (etichette PDF, copia delle impostazioni); ogni altro download è ignorato. |
| `contextMenus` | Aggiungere al clic destro sull'icona dell'estensione « Stato dell'estensione ». Nessun altro menu, nessuna lettura di pagina. |
| `power` | Tenere il computer sveglio (lo schermo può spegnersi) solo mentre è in corso un'automazione che l'utente ha attivato e la sua impostazione « Tieni il computer sveglio » è attiva; rilasciato altrimenti. |
| `notifications` | Avvisare l'utente sul computer di un evento sui SUOI account: un suo automatismo che si ferma (verifica o pausa chiesta dal sito), o un'azione che ha richiesto rifiutata dal controllo di sicurezza. Un clic apre VRM o il pannello. Nessuna pubblicità. |

### Autorizzazioni host

| sito | giustificazione |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | Gli account Vinted dell'utente: leggere la sua attività, eseguire le sue azioni. Solo i paesi Vinted in euro (più vinted.com): un'altra valuta non viene mai letta né convertita. |
| `https://*.vinted.net/*` | Le foto dei suoi annunci Vinted (server di immagini di Vinted), per allegarle allo stesso annuncio su un altro sito. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` | Vinted serve i PDF delle etichette da questi indirizzi esatti di Amazon S3; l'estensione scarica quello di una vendita per salvarlo con essa. |
| facoltativo (`optional_host_permissions`): `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | Gli account eBay dell'utente: preparare un annuncio da VRM, recuperare l'etichetta di una vendita. eBay.de, eBay.it ed eBay.es: solo recuperare l'etichetta di spedizione già pagata dall'acquirente di una vendita su quel sito (mai un acquisto di etichetta). Non richiesto all'installazione: solo quando l'utente tocca «Autorizza» nell'estensione; senza questo accesso, su questo sito non si legge né si fa nulla. |
| facoltativo (`optional_host_permissions`): `https://i.ebayimg.com/*` | Le foto pubbliche dei SUOI annunci eBay: solo l'impronta di una foto (mai l'immagine, senza cookie), per riconoscere la stessa foto di un annuncio Vinted. Non richiesto all'installazione: solo quando l'utente tocca «Autorizza» nell'estensione; senza questo accesso, su questo sito non si legge né si fa nulla. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Leggere lo stato pubblico dei pacchi che l'utente aspetta (numero di tracciamento) quando il server di VRM non può; al massimo 12 letture all'ora per corriere. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (solo script di contenuto) | Su una pagina di tracciamento aperta dall'utente, leggere solo l'indirizzo della pagina (il numero di tracciamento), mai il suo contenuto. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | Il database di VRM, dove è salvato lo spazio dell'utente (Unione europea). |
| `https://vrm.center/*` | L'app VRM, che guida l'estensione; il numero dell'ultima versione; una configurazione firmata fatta solo di DATI (percorsi di lettura, nomi di campi, traduzioni di stati) ; un elenco di indirizzi di lettura di Vinted, non firmato, di cui l'estensione verifica la forma e che può indicare solo Vinted ; letta al massimo ogni 6 ore. |
| facoltativi (`optional_host_permissions`): `https://getkops.com/*`, `https://*.getkops.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Kops e Souk, strumenti d'acquisto che l'utente forse usa già. Nulla viene chiesto all'installazione: Chrome lo domanda solo quando l'utente sceglie di leggerne uno e tocca « Consenti » (piani a pagamento Pro ed Elite). L'estensione legge allora, nel suo spazio su quello strumento, i suoi account d'acquisto, gli acquisti, il tracciamento, il punto e il codice di ritiro, e l'anteprima delle conversazioni, per salvarli nel suo account VRM. Non clicca nulla e non invia alcun messaggio. Spento ⇒ l'accesso è restituito a Chrome. |

### Codice remoto
« **No, non utilizzo codice remoto** ». Tutto il codice è nel pacchetto; ciò che arriva da vrm.center (comandi,
configurazione firmata) sono dati verificati con una lista bianca, mai eseguiti.

### Uso dei dati
Le stesse caselle di `fiche-fr.md` (identificazione, finanze, autenticazione, comunicazioni, attività, contenuto del
sito; né salute, né posizione, né cronologia web). Informativa: `https://vrm.center/legal/extension.html`

---

## 3. Istruzioni per il test
Il testo per il revisore di Google è in inglese in `fiche-en.md` (sezione 3).

## 4. Distribuzione
Gratuita · **Non in elenco** (installabile solo con il link; stessa revisione di una scheda pubblica) · tutte le regioni.

---

## Fuori dal pacchetto dello store — non incollare nulla da qui

Questi accessi servono alla versione installata a mano. Vanno tolti dal pacchetto dello store prima dell'invio (`audit-web-store` H lo verifica).

| accès | |
|---|---|
| `https://*.amazonaws.com/*` | Vestiaire Collective |
| facoltativo (`optional_host_permissions`): `https://*.leboncoin.fr/*` | Gli account Leboncoin dell'utente. Non richiesto all'installazione: solo quando l'utente tocca «Autorizza» nell'estensione; senza questo accesso, su questo sito non si legge né si fa nulla. |
| facoltativo (`optional_host_permissions`): `https://*.vestiairecollective.com/*` | Gli account Vestiaire Collective dell'utente: leggere la sua attività, pubblicare o rileggere l'annuncio che deposita da VRM. Non richiesto all'installazione: solo quando l'utente tocca «Autorizza» nell'estensione; senza questo accesso, su questo sito non si legge né si fa nulla. |
