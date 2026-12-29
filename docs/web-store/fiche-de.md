# Chrome-Web-Store-Eintrag — Texte zum Einfügen (Deutsch)

> 23. Dez. 2026 · Paket `public/VRM-extension-webstore.zip` (`node scripts/paquet-web-store.cjs`, geprüft von
> `node scripts/audit-web-store.cjs`). Schritt-für-Schritt-Anleitung (auf Französisch): `LISEZMOI.md`.
> In der Konsole: « Store-Eintrag » → Sprachmenü → **Deutsch** hinzufügen, dann diese Datei einfügen.
> Jede Berechtigung und jede Website des Manifests hat IHRE Zeile unten, zwischen Backticks: `audit-web-store.cjs` wird
> rot, wenn eine fehlt.

---

## 1. Store-Eintrag

**Name** (aus dem Paket, `_locales/de`): VRM — Werkzeug für Wiederverkäufer

**Kurzbeschreibung** (aus dem Paket, `_locales/de/messages.json`, 101 von 132 Zeichen):
<!-- resume -->
Verbinde deine Konten bei Vinted, Leboncoin, eBay und Vestiaire Collective mit VRM: Anzeigen, Verkäufe, Pakete, Etiketten.
<!-- /resume -->

**Beschreibung**:
<!-- description -->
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
<!-- /description -->

**Kategorie**: Produktivität → **Tools** (oder *Workflow & Planung*). Nie « Shopping ».
**Bilder** (in `docs/web-store/images/`, erfundene Daten): `icone-128.png`; Screenshots `de-capture-1-journee.png` …
`de-capture-5-extension.png` (1280 × 800); `de-tuile-440x280.png`; `de-tuile-1400x560.png`.

---

## 2. Datenschutzpraktiken

(Die Konsole hat EINEN Datenschutz-Tab für alle Sprachen: die französische oder englische Fassung einfügen. Diese
Übersetzung dient zum Lesen.)

### Einziger Zweck
<!-- objectif -->
Die eigenen Verkäuferkonten des Nutzers (Vinted und eBay; Leboncoin und Vestiaire Collective nur mit seiner optionalen Berechtigung) mit seinem VRM-Bereich verbinden: seine auf diesen Seiten gelesene Verkaufsaktivität in VRM ablegen und auf diesen Konten die Verkaufsaktionen ausführen, die er in VRM anstößt.
<!-- /objectif -->

### Begründung der Berechtigungen

| Berechtigung | Begründung |
|---|---|
| `cookies` | Die Sitzungs-Cookies von Vinted lesen (access_token_web, refresh_token_web, anon_id), um zu wissen, welches Vinted-Konto angemeldet ist, und nur in seinem Namen zu handeln; diese Tokens werden nur dann im VRM-Bereich des Nutzers abgelegt, wenn er zustimmt („Erlauben“ in der Erweiterung; sonst verlassen sie den Browser nicht), um die von ihm angestoßenen Aktionen auszuführen. Kein anderes Cookie wird gelesen. |
| `storage` | Den Zustand der Erweiterung zwischen zwei Weckvorgängen des Service Workers behalten: VRM-Sitzung, Zähler des stündlichen Aktionslimits, wartende Befehle, Termine der Aufgaben. |
| `unlimitedStorage` | Diesen Zustand nie verlieren, weil der lokale 10-MB-Speicher voll ist: ein abgelehnter Schreibvorgang würde eine Sicherheitspause oder ein Limit vergessen. Deshalb wird nichts anderswohin gesendet. |
| `alarms` | Wiederkehrende Aufgaben neu starten: Lesen der Konten (alle 10 bis 20 Minuten), wartende Fotos, Erneuerung der VRM-Sitzung. |
| `offscreen` | Ein unsichtbares Dokument der Erweiterung öffnen, um das in Chrome integrierte Sprachmodell (auf dem Gerät) zu nutzen, wenn der Service Worker es nicht bereitstellt: eine Antwort an einen Käufer entwerfen, wenn der Verkäufer es eingeschaltet hat und sein Tarif es enthält. Keine Webseite geladen. Das Modell läuft auf dem Gerät, und nichts geht an einen KI-Anbieter; nur der Text, den es geschrieben hat, wird im KI-Protokoll des Verkäufers in seinem VRM-Bereich vermerkt (30 Tage). |
| `scripting` | Im bereits vom Nutzer geöffneten Vinted-, Leboncoin- oder Vestiaire-Collective-Tab die Lesevorgänge und Aktionen ausführen, die er anstößt, aus der Seite selbst (gleicher Ursprung, gleiche Cookies). Nur Dateien und Funktionen des Pakets werden ausgeführt. Für Leboncoin und Vestiaire Collective optionale Zugriffe: ihre Seitenskripte werden (`chrome.scripting.registerContentScripts`) erst registriert, wenn der Nutzer den Zugriff erteilt, und entfernt, wenn er ihn zurücknimmt. |
| `tabs` | Den bereits geöffneten Tab der Seite oder von VRM finden, die nützliche Seite öffnen (VRM, Anzeigenformular), wenn der Nutzer es verlangt, und VRM sagen, welche Verkaufsseiten in diesem Browser offen sind (ja oder nein, ohne Adresse); Tab-Adressen werden weder gespeichert noch gesendet. |
| `downloads` | Das PDF eines Versandetiketts erkennen, das der Nutzer von Vinted herunterlädt, um es mit dem Verkauf abzulegen, und die Dateien speichern, die er selbst verlangt (PDF-Etiketten, Sicherung seiner Einstellungen); jeder andere Download wird ignoriert. |
| `contextMenus` | Dem Rechtsklick auf das Erweiterungssymbol « Status der Erweiterung » hinzufügen. Kein anderes Menü, kein Lesen von Seiten. |
| `power` | Den Computer wach halten (der Bildschirm darf ausgehen) nur, solange eine vom Nutzer eingeschaltete Automatisierung läuft und seine Einstellung « Computer wach halten » an ist; sonst freigegeben. |
| `notifications` | Den Nutzer auf seinem Computer über ein Ereignis auf SEINEN Konten informieren (zum Beispiel Vestiaire Collective, das eine seiner Anzeigen freigibt oder ablehnt, ein aus Sicherheitsgründen pausiertes Konto); ein Klick öffnet VRM. Keine Werbung. |

### Host-Berechtigungen

| Website | Begründung |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | Die Vinted-Konten des Nutzers: seine Aktivität lesen, seine Aktionen ausführen. Nur die Vinted-Länder mit Euro (dazu vinted.com): eine andere Währung wird nie gelesen oder umgerechnet. |
| `https://*.vinted.net/*` | Die Fotos seiner Vinted-Anzeigen (Bildserver von Vinted), um sie derselben Anzeige auf einer anderen Seite beizufügen. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` ; optional, mit Vestiaire angefragt : `https://*.amazonaws.com/*` | Vinted und Vestiaire Collective liefern die Etiketten-PDFs aus einem Amazon-S3-Speicher; die Erweiterung lädt sie herunter, um sie mit dem Verkauf abzulegen. |
| optional (`optional_host_permissions`): `https://*.leboncoin.fr/*` | Die Leboncoin-Konten des Nutzers. Nicht bei der Installation angefragt: erst wenn der Nutzer in der Erweiterung auf „Erlauben“ tippt; ohne diesen Zugriff wird auf dieser Website nichts gelesen oder getan. |
| optional (`optional_host_permissions`): `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | Die eBay-Konten des Nutzers: eine Anzeige aus VRM vorbereiten, das Etikett eines Verkaufs holen. eBay.de, eBay.it und eBay.es: nur das vom Käufer bereits bezahlte Versandetikett eines Verkaufs auf dieser Seite holen (nie ein Etikettenkauf). Nicht bei der Installation angefragt: erst wenn der Nutzer in der Erweiterung auf „Erlauben“ tippt; ohne diesen Zugriff wird auf dieser Website nichts gelesen oder getan. |
| optional (`optional_host_permissions`): `https://i.ebayimg.com/*` | Öffentliche Fotos SEINER eBay-Anzeigen: nur ein Fingerabdruck eines Fotos (nie das Bild, ohne Cookie), um dasselbe Foto wie bei einer Vinted-Anzeige zu erkennen. Nicht bei der Installation angefragt: erst wenn der Nutzer in der Erweiterung auf „Erlauben“ tippt; ohne diesen Zugriff wird auf dieser Website nichts gelesen oder getan. |
| optional (`optional_host_permissions`): `https://*.vestiairecollective.com/*` | Die Vestiaire-Collective-Konten des Nutzers: seine Aktivität lesen, die Anzeige veröffentlichen oder erneut lesen, die er aus VRM einstellt. Nicht bei der Installation angefragt: erst wenn der Nutzer in der Erweiterung auf „Erlauben“ tippt; ohne diesen Zugriff wird auf dieser Website nichts gelesen oder getan. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Den öffentlichen Status der Pakete lesen, auf die der Nutzer wartet (Sendungsnummer), wenn der VRM-Server es nicht kann; höchstens 12 Abfragen pro Stunde und Versanddienst. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (nur Content-Scripts) | Auf einer vom Nutzer geöffneten Sendungsverfolgungsseite nur die Adresse der Seite (die Sendungsnummer) lesen, nie ihren Inhalt. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | Die Datenbank von VRM, in der der Bereich des Nutzers liegt (Europäische Union). |
| `https://vrm.center/*` | Die VRM-App, die die Erweiterung steuert; die Nummer der neuesten Version; eine signierte Konfiguration nur aus DATEN (Lesepfade, Feldnamen, Statusübersetzungen); eine Liste von Vinted-Leseadressen, nicht signiert, deren Form die Erweiterung prüft und die nur auf Vinted zeigen kann; höchstens alle 6 Stunden gelesen. |
| optional (`optional_host_permissions`): `https://getkops.com/*`, `https://*.getkops.com/*`, `https://v-tools.com/*`, `https://*.v-tools.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | NUR angefragt, wenn der Nutzer es einschaltet (Einstellungen der Erweiterung, dann « Zulassen » von Chrome): in seinem eigenen Bereich des Einkaufswerkzeugs, das er nutzt, seine Käufe und Sendungsnummern lesen, um sie in VRM abzulegen. Ausgeschaltet ⇒ Berechtigung an Chrome zurückgegeben. |

### Remote-Code
« **Nein, ich verwende keinen Remote-Code** ». Der gesamte Code ist im Paket; was von vrm.center kommt (Befehle,
signierte Konfiguration), sind Daten, die gegen eine Positivliste geprüft und nie ausgeführt werden.

### Datennutzung
Dieselben Kästchen wie in `fiche-fr.md` (Identifikation, Finanzen, Authentifizierung, Kommunikation, Aktivität,
Website-Inhalte; weder Gesundheit noch Standort noch Webverlauf). Datenschutzerklärung:
`https://vrm.center/legal/extension.html`

---

## 3. Testanleitung
Der Text für die Prüfer von Google steht auf Englisch in `fiche-en.md` (Abschnitt 3).

## 4. Vertrieb
Kostenlos · **Nicht gelistet** (nur mit dem Link installierbar; gleiche Prüfung wie ein öffentlicher Eintrag) · alle Regionen.
