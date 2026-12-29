# Chrome Web Store listing — texts to paste (English)

> 15 Dec 2026 (28 Dec: reread for 5.818.0 — Vinted and eBay open, Leboncoin and Vestiaire Collective « coming soon ») · extension **5.818.0** (24 Dec: checked against the manifest: 11 permissions, 24 hosts, 16 optional hosts) · package `public/VRM-extension-webstore.zip`.
> French texts and the step-by-step guide: `fiche-fr.md`, `LISEZMOI.md`.
> (23 Dec) The package ships `_locales` (fr, en, es, it, de): the Store offers one listing per language. In the console,
> « Store listing » → language menu → add English, then paste this file.
> Every permission and site of the manifest has its line below, between backticks: `audit-web-store.cjs` turns red
> if one is missing.

---

## 1. Store listing

**Name** (read from the package, `_locales/en`): *VRM — the reseller's toolkit*

**Summary** (`_locales/en/messages.json`, ≤ 132 characters; 101 here):
<!-- resume -->
Connect your Vinted, Leboncoin, eBay and Vestiaire Collective accounts to VRM: listings, sales, parcels and labels.
<!-- /resume -->

**Description**:
<!-- description -->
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
<!-- /description -->

**Category**: Productivity → **Tools** (or *Workflow & Planning*). Never "Shopping".
**Images** (in `docs/web-store/images/`, invented data): `icone-128.png`; screenshots `en-capture-1-journee.png` …
`en-capture-5-extension.png` (1280 × 800); `en-tuile-440x280.png`; `en-tuile-1400x560.png`.

---

## 2. Privacy practices

### Single purpose
<!-- objectif -->
Connect the user's own reseller accounts (Vinted and eBay; Leboncoin and Vestiaire Collective only with their optional permission) to their VRM space: file in VRM their selling activity read on these sites, and carry out on these accounts the selling actions they order from VRM.
<!-- /objectif -->

### Permission justifications

| permission | justification |
|---|---|
| `cookies` | Read Vinted session cookies (access_token_web, refresh_token_web, anon_id) to know which Vinted account is signed in and act only on its behalf; these tokens are stored in the user's VRM space only if the user agrees (“Allow” in the extension; otherwise they never leave the browser); used by the extension to carry out the user's actions and by the VRM server to read that account's own orders and messages from Vinted and renew the session when the browser has not read them yet (never during a Vinted slow-down pause or a bot check); deleted when the user withdraws consent or deletes their account. No other cookie is read. |
| `storage` | Keep the extension state between two service-worker wake-ups: VRM session, hourly action-cap counters, pending commands, task dates. |
| `unlimitedStorage` | Never lose that state because the 10 MB local storage is full: a refused write would forget a safety pause or cap. Nothing is sent anywhere because of it. |
| `alarms` | Restart periodic tasks: account reading (every 10 to 20 minutes), pending photos, VRM session renewal. |
| `offscreen` | Open an invisible extension document to use Chrome's built-in language model (on the device) when the service worker does not expose it: drafting a reply to a buyer, if the seller turned it on and their plan includes it. No web page is loaded. The model runs on the device and nothing goes to an AI provider; only the text it wrote is noted in the seller's AI log, in their VRM space (30 days). Chrome's list of offscreen reasons has none for the built-in language model: the document is created with the reason WORKERS (the closest one; the model runs in its own process) and its justification says “Chrome built-in language model (Prompt API) for buyer replies”. |
| `scripting` | Run, in the Vinted, Leboncoin or Vestiaire Collective tab the user already opened, the reads and actions they order, from the page itself (same origin, same cookies). Only files and functions of the package are executed. For Leboncoin and Vestiaire Collective, optional access: their page scripts are registered (`chrome.scripting.registerContentScripts`) only once the user grants access, and removed if they take it back. |
| `tabs` | Find the site or VRM tab already open, open the useful page (VRM, listing form) when the user asks, and tell VRM which reseller sites are open in this browser (yes or no, without their address); tab addresses are neither kept nor sent. |
| `downloads` | Recognise the PDF of a shipping label the user downloads from Vinted, to file it with the sale, and save the files the user asks for (PDF labels, settings backup); every other download is ignored. |
| `contextMenus` | Add "Extension status" to the right-click menu of the extension icon. No other menu, no page reading. |
| `power` | Keep the computer awake (the screen may turn off) only while an automation the user switched on is running and their "Keep the computer awake" setting is on; released otherwise. |
| `notifications` | Tell the user on their computer, one notification per event, a click opens the extension panel or VRM: Vestiaire Collective approving, rejecting or asking to fix one of THEIR listings; one of their automations stopping (a bot check or a slow-down asked by the site, an account blocked); a write they ordered being refused by the extension's safety check (price, account of the tab). No advertising, no other use. |

### Host permissions (one box: paste this table as text)

| site | justification |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | The user's Vinted accounts: read their activity, carry out their actions. Only the Vinted countries that use the euro (plus vinted.com): another currency is never read or converted. |
| `https://*.vinted.net/*` | The photos of their Vinted listings (Vinted image server), to attach them to the same listing on another site. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` ; optional, requested with Vestiaire : `https://*.amazonaws.com/*` | The exact hosts: the Amazon S3 bucket from which Vinted serves shipping-label PDFs; the extension downloads the label of a sale to file it with that sale, no other AWS storage. The optional wide access: Vestiaire Collective puts the label PDF of a sale on Amazon S3 storage (a signed address it gives); the extension only fetches that address, on an S3 bucket, as a .pdf. |
| optional (`optional_host_permissions`): `https://*.leboncoin.fr/*` | The user's Leboncoin accounts. Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site. |
| optional (`optional_host_permissions`): `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | The user's eBay accounts: prepare a listing from VRM, fetch the label of a sale. eBay.de, eBay.it and eBay.es: only fetch the shipping label already paid by the buyer of a sale on that site (never a label purchase). Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site. |
| optional (`optional_host_permissions`): `https://i.ebayimg.com/*` | Public photos of THEIR eBay listings: only a photo fingerprint (never the image, no cookie), to recognise the same photo as a Vinted listing. Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site. |
| optional (`optional_host_permissions`): `https://*.vestiairecollective.com/*` | The user's Vestiaire Collective accounts: read their activity, publish or re-read the listing they post from VRM. Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Read the public status of parcels the user is waiting for (tracking number) when the VRM server cannot; at most 12 reads per hour per carrier. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (content scripts only) | On a tracking page the user opened, read only the page address (the tracking number), never its content. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | VRM's database, where the user's space is stored (European Union). |
| `https://vrm.center/*` | The VRM app, which drives the extension; the latest version number; a signed configuration made of DATA only (read paths, field names, status translations); a list of Vinted read addresses, not signed, whose shape the extension checks and which can only point to Vinted; read at most every 6 hours. |
| optional (`optional_host_permissions`): `https://getkops.com/*`, `https://*.getkops.com/*`, `https://v-tools.com/*`, `https://*.v-tools.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Requested ONLY when the user switches it on (extension settings, then Chrome's "Allow"): read, in their own space on the buying tool they use, their purchases and tracking numbers to file them in VRM. Switched off ⇒ permission given back to Chrome. |

### Remote code
"**No, I am not using remote code**." All code ships in the package; scripts placed in pages (`inject.js`,
`lbc-inject.js`, `vc-inject.js`, `vrm-badge.js`) are package files; `chrome.scripting` only runs package files and
functions. What comes from vrm.center (commands, signed configuration) is data checked against an allow-list, never
executed.

### Data usage (checkboxes)

| category | tick | what it is in VRM |
|---|---|---|
| Personally identifiable information | ✅ | VRM account e-mail, reseller account usernames; buyers' name and delivery address on orders |
| Health information | ❌ | — |
| Financial and payment information | ✅ | sale and purchase amounts, Vinted wallet balance (never a card number) |
| Authentication information | ✅ | reseller account session tokens, VRM session; VRM e-mail and password typed in the extension (sent once to VRM's sign-in service, never stored) |
| Personal communications | ✅ | messages of sale conversations |
| Location | ❌ | — (a pickup point address is a shop's, stored with the order) |
| Web history | ❌ | tab addresses are read on the device to find a tab, never kept nor sent |
| User activity | ✅ | the extension reads the network responses Vinted, Leboncoin and Vestiaire Collective send to the page; no keystrokes, no clicks recorded |
| Website content | ✅ | listings, orders, photos, labels |

### Certifications (tick all three) · Privacy policy URL
`https://vrm.center/legal/extension.html`

---

## 3. Test instructions (for Google's reviewer)
<!-- test -->
Sign in at https://vrm.center with the demo account below (it holds no real data). Install the extension, then open vinted.fr while signed in to any Vinted seller account: the VRM logo card appears on the page and the VRM app lists that account's listings and sales. Every action on a site is started by the user from VRM; automations are off by default and capped (50 actions per hour, one request at a time, stop at the first captcha). The extension acts only for the account signed in to the tab.
<!-- /test -->

## 4. Distribution
Free · **Unlisted** (installable with the link only; same review as a public listing) · all regions.
