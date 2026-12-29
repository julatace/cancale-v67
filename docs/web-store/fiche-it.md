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
Collega i tuoi account Vinted, Leboncoin, eBay e Vestiaire Collective a VRM: annunci, vendite, pacchi ed etichette.
<!-- /resume -->

**Descrizione**:
<!-- description -->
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
<!-- /description -->

**Categoria**: Produttività → **Strumenti** (oppure *Flusso di lavoro e pianificazione*). Mai « Shopping ».
**Immagini** (in `docs/web-store/images/`, dati inventati): `icone-128.png`; schermate `it-capture-1-journee.png` …
`it-capture-5-extension.png` (1280 × 800); `it-tuile-440x280.png`; `it-tuile-1400x560.png`.

---

## 2. Pratiche sulla privacy

(La console ha UNA sola scheda privacy per tutte le lingue: incolla la versione francese o inglese. Questa traduzione
serve a leggerla.)

### Scopo unico
<!-- objectif -->
Collegare gli account di rivendita dell'utente (Vinted ed eBay; Leboncoin e Vestiaire Collective solo con la sua autorizzazione facoltativa) al suo spazio VRM: salvare in VRM la sua attività di vendita letta su questi siti ed eseguire su questi account le azioni di vendita che richiede da VRM.
<!-- /objectif -->

### Giustificazione delle autorizzazioni

| autorizzazione | giustificazione |
|---|---|
| `cookies` | Leggere i cookie di sessione di Vinted (access_token_web, refresh_token_web, anon_id) per sapere quale account Vinted è collegato e agire solo per suo conto; questi token sono salvati nello spazio VRM dell'utente solo se lo accetta (« Autorizza » nell'estensione; altrimenti non lasciano il browser), per eseguire le azioni che richiede. Nessun altro cookie viene letto. |
| `storage` | Conservare lo stato dell'estensione tra due risvegli del service worker: sessione VRM, contatori del limite di azioni orario, comandi in attesa, date delle attività. |
| `unlimitedStorage` | Non perdere mai questo stato perché la memoria locale da 10 MB è piena: una scrittura rifiutata dimenticherebbe una pausa o un limite di sicurezza. Nulla viene inviato altrove per questo. |
| `alarms` | Rilanciare le attività periodiche: lettura degli account (ogni 10–20 minuti), foto in attesa, rinnovo della sessione VRM. |
| `offscreen` | Aprire un documento invisibile dell'estensione per usare il modello linguistico integrato in Chrome (sul dispositivo) quando il service worker non lo espone: scrivere una risposta a un acquirente, se il venditore l'ha attivato e il suo piano lo include. Nessuna pagina web caricata. Il modello gira sul dispositivo e nulla va a un fornitore di IA; solo il testo che ha scritto è annotato nel registro dell'IA del venditore, nel suo spazio VRM (30 giorni). |
| `scripting` | Eseguire, nella scheda Vinted, Leboncoin o Vestiaire Collective già aperta dall'utente, le letture e le azioni che richiede, dalla pagina stessa (stessa origine, stessi cookie). Vengono eseguiti solo file e funzioni del pacchetto. Per Leboncoin e Vestiaire Collective, accessi facoltativi: i loro script di pagina vengono registrati (`chrome.scripting.registerContentScripts`) solo quando l'utente concede l'accesso, e rimossi se lo revoca. |
| `tabs` | Ritrovare la scheda del sito o di VRM già aperta, aprire la pagina utile (VRM, modulo dell'annuncio) quando l'utente lo chiede, e dire a VRM quali siti di rivendita sono aperti in questo browser (sì o no, senza indirizzo); l'indirizzo delle schede non viene né conservato né inviato. |
| `downloads` | Riconoscere il PDF di un'etichetta di spedizione che l'utente scarica da Vinted, per salvarlo con la vendita, e salvare i file che chiede lui stesso (etichette PDF, copia delle impostazioni); ogni altro download è ignorato. |
| `contextMenus` | Aggiungere al clic destro sull'icona dell'estensione « Stato dell'estensione ». Nessun altro menu, nessuna lettura di pagina. |
| `power` | Tenere il computer sveglio (lo schermo può spegnersi) solo mentre è in corso un'automazione che l'utente ha attivato e la sua impostazione « Tieni il computer sveglio » è attiva; rilasciato altrimenti. |
| `notifications` | Avvisare l'utente sul computer di un evento sui SUOI account (per esempio Vestiaire Collective che approva o rifiuta un suo annuncio, un account messo in pausa per sicurezza); un clic apre VRM. Nessuna pubblicità. |

### Autorizzazioni host

| sito | giustificazione |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | Gli account Vinted dell'utente: leggere la sua attività, eseguire le sue azioni. Solo i paesi Vinted in euro (più vinted.com): un'altra valuta non viene mai letta né convertita. |
| `https://*.vinted.net/*` | Le foto dei suoi annunci Vinted (server di immagini di Vinted), per allegarle allo stesso annuncio su un altro sito. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` ; facoltativo, richiesto con Vestiaire : `https://*.amazonaws.com/*` | Vinted e Vestiaire Collective servono i PDF delle etichette da uno storage Amazon S3; l'estensione li scarica per salvarli con la vendita. |
| facoltativo (`optional_host_permissions`): `https://*.leboncoin.fr/*` | Gli account Leboncoin dell'utente. Non richiesto all'installazione: solo quando l'utente tocca «Autorizza» nell'estensione; senza questo accesso, su questo sito non si legge né si fa nulla. |
| facoltativo (`optional_host_permissions`): `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | Gli account eBay dell'utente: preparare un annuncio da VRM, recuperare l'etichetta di una vendita. eBay.de, eBay.it ed eBay.es: solo recuperare l'etichetta di spedizione già pagata dall'acquirente di una vendita su quel sito (mai un acquisto di etichetta). Non richiesto all'installazione: solo quando l'utente tocca «Autorizza» nell'estensione; senza questo accesso, su questo sito non si legge né si fa nulla. |
| facoltativo (`optional_host_permissions`): `https://i.ebayimg.com/*` | Le foto pubbliche dei SUOI annunci eBay: solo l'impronta di una foto (mai l'immagine, senza cookie), per riconoscere la stessa foto di un annuncio Vinted. Non richiesto all'installazione: solo quando l'utente tocca «Autorizza» nell'estensione; senza questo accesso, su questo sito non si legge né si fa nulla. |
| facoltativo (`optional_host_permissions`): `https://*.vestiairecollective.com/*` | Gli account Vestiaire Collective dell'utente: leggere la sua attività, pubblicare o rileggere l'annuncio che deposita da VRM. Non richiesto all'installazione: solo quando l'utente tocca «Autorizza» nell'estensione; senza questo accesso, su questo sito non si legge né si fa nulla. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Leggere lo stato pubblico dei pacchi che l'utente aspetta (numero di tracciamento) quando il server di VRM non può; al massimo 12 letture all'ora per corriere. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (solo script di contenuto) | Su una pagina di tracciamento aperta dall'utente, leggere solo l'indirizzo della pagina (il numero di tracciamento), mai il suo contenuto. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | Il database di VRM, dove è salvato lo spazio dell'utente (Unione europea). |
| `https://vrm.center/*` | L'app VRM, che guida l'estensione; il numero dell'ultima versione; una configurazione firmata fatta solo di DATI (percorsi di lettura, nomi di campi, traduzioni di stati) ; un elenco di indirizzi di lettura di Vinted, non firmato, di cui l'estensione verifica la forma e che può indicare solo Vinted ; letta al massimo ogni 6 ore. |
| facoltativi (`optional_host_permissions`): `https://getkops.com/*`, `https://*.getkops.com/*`, `https://v-tools.com/*`, `https://*.v-tools.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Richiesti SOLO quando l'utente lo attiva (impostazioni dell'estensione, poi « Consenti » di Chrome): leggere, nel suo spazio sullo strumento d'acquisto che usa, i suoi acquisti e i numeri di tracciamento per salvarli in VRM. Spento ⇒ autorizzazione restituita a Chrome. |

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
