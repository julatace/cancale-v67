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
Verbinde deine Vinted- und eBay-Konten mit VRM: Anzeigen, Verkäufe, Pakete und Etiketten, im Browser.
<!-- /resume -->

**Beschreibung**:
<!-- description -->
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
<!-- /description -->

**Kategorie**: Produktivität → **Tools** (oder *Workflow & Planung*). Nie « Shopping ».
**Bilder** (in `docs/web-store/images/`, erfundene Daten): `icone-128.png`; Screenshots in dieser Reihenfolge: `de/capture-1-accueil.png`, `de/capture-2-ventes.png`, `de/capture-3-annonces.png`, `de/capture-4-republication.png`, `de/capture-5-acheteurs.png` (1280 × 800). Die Kacheln gelten für alle Sprachen: `tuile-440x280.png`, `bandeau-1400x560.png`.

---

## 2. Datenschutzpraktiken

(Die Konsole hat EINEN Datenschutz-Tab für alle Sprachen: die französische oder englische Fassung einfügen. Diese
Übersetzung dient zum Lesen.)

### Einziger Zweck
<!-- objectif -->
Die eigenen Verkäuferkonten des Nutzers (Vinted; eBay nur mit seiner optionalen Berechtigung) mit seinem VRM-Bereich verbinden: seine auf diesen Seiten gelesene Verkaufsaktivität in VRM ablegen und auf diesen Konten die Verkaufsaktionen ausführen, die er in VRM anstößt.
<!-- /objectif -->

### Begründung der Berechtigungen

| Berechtigung | Begründung |
|---|---|
| `cookies` | Die Sitzungs-Cookies von Vinted lesen (access_token_web, refresh_token_web, anon_id), um zu wissen, welches Vinted-Konto angemeldet ist, und nur in seinem Namen zu handeln; diese Tokens werden nur dann im VRM-Bereich des Nutzers abgelegt, wenn er zustimmt („Erlauben“ in der Erweiterung; sonst verlassen sie den Browser nicht), um die von ihm angestoßenen Aktionen auszuführen. Kein anderes Cookie wird gelesen. |
| `storage` | Den Zustand der Erweiterung zwischen zwei Weckvorgängen des Service Workers behalten: VRM-Sitzung, Zähler des stündlichen Aktionslimits, wartende Befehle, Termine der Aufgaben. |
| `unlimitedStorage` | Diesen Zustand nie verlieren, weil der lokale 10-MB-Speicher voll ist: ein abgelehnter Schreibvorgang würde eine Sicherheitspause oder ein Limit vergessen. Deshalb wird nichts anderswohin gesendet. |
| `alarms` | Wiederkehrende Aufgaben neu starten: Lesen der Konten (alle 10 bis 20 Minuten), wartende Fotos, Erneuerung der VRM-Sitzung. |
| `offscreen` | Ein unsichtbares Dokument der Erweiterung öffnen, um das in Chrome integrierte Sprachmodell (auf dem Gerät) zu nutzen, wenn der Service Worker es nicht bereitstellt: eine Antwort an einen Käufer entwerfen, wenn der Verkäufer es eingeschaltet hat und sein Tarif es enthält. Keine Webseite geladen. Das Modell läuft auf dem Gerät, und nichts geht an einen KI-Anbieter; nur der Text, den es geschrieben hat, wird im KI-Protokoll des Verkäufers in seinem VRM-Bereich vermerkt (30 Tage). |
| `scripting` | Im bereits vom Nutzer geöffneten Vinted-Tab die Lesevorgänge und Aktionen ausführen, die er anstößt, aus der Seite selbst (gleicher Ursprung, gleiche Cookies). Nur Dateien und Funktionen des Pakets werden ausgeführt. |
| `tabs` | Den bereits geöffneten Tab der Seite oder von VRM finden, die nützliche Seite öffnen (VRM, Anzeigenformular), wenn der Nutzer es verlangt, und VRM sagen, welche Verkaufsseiten in diesem Browser offen sind (ja oder nein, ohne Adresse); Tab-Adressen werden weder gespeichert noch gesendet. |
| `downloads` | Das PDF eines Versandetiketts erkennen, das der Nutzer von Vinted herunterlädt, um es mit dem Verkauf abzulegen, und die Dateien speichern, die er selbst verlangt (PDF-Etiketten, Sicherung seiner Einstellungen); jeder andere Download wird ignoriert. |
| `contextMenus` | Dem Rechtsklick auf das Erweiterungssymbol « Status der Erweiterung » hinzufügen. Kein anderes Menü, kein Lesen von Seiten. |
| `power` | Den Computer wach halten (der Bildschirm darf ausgehen) nur, solange eine vom Nutzer eingeschaltete Automatisierung läuft und seine Einstellung « Computer wach halten » an ist; sonst freigegeben. |
| `notifications` | Den Nutzer auf seinem Computer über ein Ereignis auf SEINEN Konten informieren: eine seiner Automatiken stoppt (Prüfung oder Pause, die die Website verlangt), oder eine von ihm angestoßene Aktion wird von der Sicherheitsprüfung abgelehnt. Ein Klick öffnet VRM oder das Fenster. Keine Werbung. |

### Host-Berechtigungen

| Website | Begründung |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | Die Vinted-Konten des Nutzers: seine Aktivität lesen, seine Aktionen ausführen. Nur die Vinted-Länder mit Euro (dazu vinted.com): eine andere Währung wird nie gelesen oder umgerechnet. |
| `https://*.vinted.net/*` | Die Fotos seiner Vinted-Anzeigen (Bildserver von Vinted), um sie derselben Anzeige auf einer anderen Seite beizufügen. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` | Vinted liefert die Etiketten-PDFs von genau diesen Amazon-S3-Adressen; die Erweiterung lädt das eines Verkaufs herunter, um es mit ihm abzulegen. |
| optional (`optional_host_permissions`): `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | Die eBay-Konten des Nutzers: eine Anzeige aus VRM vorbereiten, das Etikett eines Verkaufs holen. eBay.de, eBay.it und eBay.es: nur das vom Käufer bereits bezahlte Versandetikett eines Verkaufs auf dieser Seite holen (nie ein Etikettenkauf). Nicht bei der Installation angefragt: erst wenn der Nutzer in der Erweiterung auf „Erlauben“ tippt; ohne diesen Zugriff wird auf dieser Website nichts gelesen oder getan. |
| optional (`optional_host_permissions`): `https://i.ebayimg.com/*` | Öffentliche Fotos SEINER eBay-Anzeigen: nur ein Fingerabdruck eines Fotos (nie das Bild, ohne Cookie), um dasselbe Foto wie bei einer Vinted-Anzeige zu erkennen. Nicht bei der Installation angefragt: erst wenn der Nutzer in der Erweiterung auf „Erlauben“ tippt; ohne diesen Zugriff wird auf dieser Website nichts gelesen oder getan. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Den öffentlichen Status der Pakete lesen, auf die der Nutzer wartet (Sendungsnummer), wenn der VRM-Server es nicht kann; höchstens 12 Abfragen pro Stunde und Versanddienst. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (nur Content-Scripts) | Auf einer vom Nutzer geöffneten Sendungsverfolgungsseite nur die Adresse der Seite (die Sendungsnummer) lesen, nie ihren Inhalt. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | Die Datenbank von VRM, in der der Bereich des Nutzers liegt (Europäische Union). |
| `https://vrm.center/*` | Die VRM-App, die die Erweiterung steuert; die Nummer der neuesten Version; eine signierte Konfiguration nur aus DATEN (Lesepfade, Feldnamen, Statusübersetzungen); eine Liste von Vinted-Leseadressen, nicht signiert, deren Form die Erweiterung prüft und die nur auf Vinted zeigen kann; höchstens alle 6 Stunden gelesen. |
| optional (`optional_host_permissions`): `https://getkops.com/*`, `https://*.getkops.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Kops und Souk, Einkaufswerkzeuge, die der Nutzer vielleicht schon verwendet. Bei der Installation wird nichts angefragt: Chrome fragt nur, wenn der Nutzer eines davon lesen lassen will und auf « Zulassen » klickt (kostenpflichtige Tarife Pro und Elite). Die Erweiterung liest dann in seinem eigenen Bereich dieses Werkzeugs seine Einkaufskonten, Käufe, Sendungsverfolgung, Abholstelle und Abholcode sowie die Vorschau seiner Unterhaltungen, um sie in seinem VRM-Konto abzulegen. Sie klickt dort nichts und sendet keine Nachricht. Ausgeschaltet ⇒ der Zugriff wird an Chrome zurückgegeben. |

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

---

## Nicht im Store-Paket — nichts von hier einfügen

Diese Zugriffe gehören zur von Hand installierten Version. Sie müssen vor dem Einreichen aus dem Store-Paket entfernt werden (`audit-web-store` H prüft es).

| accès | |
|---|---|
| `https://*.amazonaws.com/*` | Vestiaire Collective |
| optional (`optional_host_permissions`): `https://*.leboncoin.fr/*` | Die Leboncoin-Konten des Nutzers. Nicht bei der Installation angefragt: erst wenn der Nutzer in der Erweiterung auf „Erlauben“ tippt; ohne diesen Zugriff wird auf dieser Website nichts gelesen oder getan. |
| optional (`optional_host_permissions`): `https://*.vestiairecollective.com/*` | Die Vestiaire-Collective-Konten des Nutzers: seine Aktivität lesen, die Anzeige veröffentlichen oder erneut lesen, die er aus VRM einstellt. Nicht bei der Installation angefragt: erst wenn der Nutzer in der Erweiterung auf „Erlauben“ tippt; ohne diesen Zugriff wird auf dieser Website nichts gelesen oder getan. |
