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
Connect your Vinted and eBay accounts to VRM: listings, sales, parcels and labels, from your browser.
<!-- /resume -->

**Description**:
<!-- description -->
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
<!-- /description -->

**Category**: Productivity → **Tools** (or *Workflow & Planning*). Never "Shopping".
**Images** (in `docs/web-store/images/`, invented data): `icone-128.png`; screenshots, in this order: `en/capture-1-accueil.png`, `en/capture-2-ventes.png`, `en/capture-3-annonces.png`, `en/capture-4-republication.png`, `en/capture-5-acheteurs.png` (1280 × 800). Small tile and marquee are shared by every language: `tuile-440x280.png`, `bandeau-1400x560.png`.

---

## 2. Privacy practices

### Single purpose
<!-- objectif -->
Connect the user's own reseller accounts (Vinted; eBay only with their optional permission) to their VRM space: file in VRM their selling activity read on these sites, and carry out on these accounts the selling actions they order from VRM.
<!-- /objectif -->

### Permission justifications

| permission | justification |
|---|---|
| `cookies` | Read Vinted session cookies (access_token_web, refresh_token_web, anon_id) to know which Vinted account is signed in and act only on its behalf; these tokens are stored in the user's VRM space only if the user agrees (“Allow” in the extension; otherwise they never leave the browser); used by the extension to carry out the user's actions and by the VRM server to read that account's own orders and messages from Vinted and renew the session when the browser has not read them yet (never during a Vinted slow-down pause or a bot check); deleted when the user withdraws consent or deletes their account. No other cookie is read. |
| `storage` | Keep the extension state between two service-worker wake-ups: VRM session, hourly action-cap counters, pending commands, task dates. |
| `unlimitedStorage` | Never lose that state because the 10 MB local storage is full: a refused write would forget a safety pause or cap. Nothing is sent anywhere because of it. |
| `alarms` | Restart periodic tasks: account reading (every 10 to 20 minutes), pending photos, VRM session renewal. |
| `offscreen` | Open an invisible extension document to use Chrome's built-in language model (on the device) when the service worker does not expose it: drafting a reply to a buyer, if the seller turned it on and their plan includes it. No web page is loaded. The model runs on the device and nothing goes to an AI provider; only the text it wrote is noted in the seller's AI log, in their VRM space (30 days). Chrome's list of offscreen reasons has none for the built-in language model: the document is created with the reason WORKERS (the closest one; the model runs in its own process) and its justification says “Chrome built-in language model (Prompt API) for buyer replies”. |
| `scripting` | Run, in the Vinted tab the user already opened, the reads and actions they order, from the page itself (same origin, same cookies). Only files and functions of the package are executed. |
| `tabs` | Find the site or VRM tab already open, open the useful page (VRM, listing form) when the user asks, and tell VRM which reseller sites are open in this browser (yes or no, without their address); tab addresses are neither kept nor sent. |
| `downloads` | Recognise the PDF of a shipping label the user downloads from Vinted, to file it with the sale, and save the files the user asks for (PDF labels, settings backup); every other download is ignored. |
| `contextMenus` | Add "Extension status" to the right-click menu of the extension icon. No other menu, no page reading. |
| `power` | Keep the computer awake (the screen may turn off) only while an automation the user switched on is running and their "Keep the computer awake" setting is on; released otherwise. |
| `notifications` | Tell the user on their computer about an event on THEIR accounts: one of their automations stopping (a bot check or a slow-down asked by the site, an account blocked), or an action they ordered being refused by the extension's safety check (price, account of the tab). A click opens the extension panel or VRM. No advertising, no other use. |

### Host permissions (one box: paste this table as text)

| site | justification |
|---|---|
| `https://*.vinted.fr/*`, `https://*.vinted.com/*`, `https://*.vinted.it/*`, `https://*.vinted.de/*`, `https://*.vinted.be/*`, `https://*.vinted.nl/*`, `https://*.vinted.es/*`, `https://*.vinted.pt/*`, `https://*.vinted.at/*`, `https://*.vinted.lu/*`, `https://*.vinted.ie/*`, `https://*.vinted.fi/*`, `https://*.vinted.sk/*`, `https://*.vinted.lt/*`, `https://*.vinted.gr/*`, `https://*.vinted.hr/*` | The user's Vinted accounts: read their activity, carry out their actions. Only the Vinted countries that use the euro (plus vinted.com): another currency is never read or converted. |
| `https://*.vinted.net/*` | The photos of their Vinted listings (Vinted image server), to attach them to the same listing on another site. |
| `https://svc-shipping-labels.s3.amazonaws.com/*`, `https://svc-shipping-labels.s3.eu-central-1.amazonaws.com/*`, `https://svc-shipping-labels.s3-eu-central-1.amazonaws.com/*` | The exact hosts of the Amazon S3 bucket from which Vinted serves shipping-label PDFs; the extension downloads the label of a sale to file it with that sale. No other AWS storage. |
| optional (`optional_host_permissions`): `https://*.ebay.fr/*`, `https://*.ebay.com/*`, `https://*.ebay.de/*`, `https://*.ebay.it/*`, `https://*.ebay.es/*` | The user's eBay accounts: prepare a listing from VRM, fetch the label of a sale. eBay.de, eBay.it and eBay.es: only fetch the shipping label already paid by the buyer of a sale on that site (never a label purchase). Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site. |
| optional (`optional_host_permissions`): `https://i.ebayimg.com/*` | Public photos of THEIR eBay listings: only a photo fingerprint (never the image, no cookie), to recognise the same photo as a Vinted listing. Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site. |
| `https://www.mondialrelay.fr/*`, `https://www.mondialrelay.be/*`, `https://ws.chronopost.fr/*`, `https://carrier.vintedgo.com/*` | Read the public status of parcels the user is waiting for (tracking number) when the VRM server cannot; at most 12 reads per hour per carrier. |
| `https://www.chronopost.fr/tracking-no-cms/*`, `https://vintedgo.com/*` (content scripts only) | On a tracking page the user opened, read only the page address (the tracking number), never its content. |
| `https://lgonxzrzjcqthjtbdpzo.supabase.co/*` | VRM's database, where the user's space is stored (European Union). |
| `https://vrm.center/*` | The VRM app, which drives the extension; the latest version number; a signed configuration made of DATA only (read paths, field names, status translations); a list of Vinted read addresses, not signed, whose shape the extension checks and which can only point to Vinted; read at most every 6 hours. |
| optional (`optional_host_permissions`): `https://getkops.com/*`, `https://*.getkops.com/*`, `https://kops.gg/*`, `https://*.kops.gg/*`, `https://souk.to/*`, `https://*.souk.to/*` | Kops and Souk, buying tools the user may already use. Nothing is requested at install: Chrome asks only when the user chooses to read one of them and clicks "Allow" (paid Pro and Elite plans). The extension then reads, in the user's own space on that tool, their buying accounts, purchases, tracking, pick-up point and pick-up code, and the preview of their conversations, to file them in their VRM account. It clicks nothing and sends no message there. Switched off ⇒ the access is given back to Chrome. |

Short version (if the box refuses the long one):
<!-- hotes -->
Vinted domains (*.vinted.*): read the signed-in user's own selling activity and carry out the actions they order. Vinted shipping-label storage (svc-shipping-labels on Amazon S3): download the PDF label of a sale. mondialrelay, chronopost, vintedgo: read the public status of parcels the user is waiting for. vrm.center and the VRM database (supabase.co): the user's own VRM account, where this data is stored. Every other site is optional, and nothing is read there until the user clicks "Allow": eBay (the user's own seller account), and Kops and Souk (getkops.com, kops.gg, souk.to), buying tools the user may use, where the extension reads their own accounts, purchases, tracking, pick-up codes and conversation previews. The extension does not run on any other site.
<!-- /hotes -->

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
| Financial and payment information | ✅ | sale and purchase amounts, Vinted wallet balance, social contributions shown or withheld by Vinted (never a card number) |
| Authentication information | ✅ | reseller account session tokens, VRM session; VRM e-mail and password typed in the extension (sent once to VRM's sign-in service, never stored) |
| Personal communications | ✅ | messages of sale conversations |
| Location | ❌ | — (a pickup point address is a shop's, stored with the order) |
| Web history | ❌ | tab addresses are read on the device to find a tab, never kept nor sent |
| User activity | ✅ | the extension reads the network responses Vinted sends to the page; no keystrokes, no clicks recorded |
| Website content | ✅ | listings, orders, photos, labels |
| Other user data (box announced by Google in Dec 2026; if shown) | ✅ | technical records, see below |

Text for « Other user data »:
<!-- autres -->
Technical records needed to run and repair the service: extension version, browser and system type, steps reached, error codes, extension settings, and the paths of Vinted addresses used by the page (without identifiers). They are stored in the user's own VRM space, and are never used for advertising nor sold.
<!-- /autres -->

### Certifications (tick all three) · Privacy policy URL
`https://vrm.center/legal/extension.html`

---

## 3. Test instructions (for Google's reviewer)
<!-- test -->
Two demo accounts are needed: the VRM account below, and the Vinted seller account given under it (both hold no real customer data).
1. Install the extension, open https://www.vinted.fr and sign in with the demo Vinted account.
2. Click the VRM logo on the page and sign in with the demo VRM account.
3. The extension asks for consent before anything from the Vinted account is sent to VRM: click "Yes, store in VRM".
4. The panel lists that account's listings, sales and messages.
How the extension acts on Vinted: it sends requests from the Vinted page open in the user's tab, with the user's own session, or fills in Vinted's form. Actions the user starts: relist (a copy is made, the old listing is deleted, the copy is published), create, edit, hide or delete a listing, change a price, reply, accept, decline or make an offer, leave a review, create a shipping label, and message a series of buyers who favourited an item after checking the text and the list. Automations the seller can switch on (off by default) act without further confirmation: accept, decline or counter offers, lower prices, relist, put a multiple-stock item back online, prepare drafts, create labels. They use pauses of varying, random length between actions, one request at a time, and an hourly cap (50 actions per hour by default, the seller can set 10 to 100). They stop if Vinted asks for a verification, until the seller completes it. In this version, no message is sent automatically. One protection runs without a switch, depending on the plan: an item proven sold on another connected site is hidden on Vinted (not deleted). Paid plans are shown in VRM but subscriptions cannot be purchased at the moment: no payment is needed for this review. The extension acts only for the account signed in to the tab.
<!-- /test -->

Short version (only if the box refuses the long one, under 500 characters):
<!-- test-court -->
Sign in to vinted.fr with the demo Vinted account, click the VRM logo, sign in with the demo VRM account, then "Yes, store in VRM". VRM acts on Vinted by requests sent from the open page. Automations the seller switches on (accept/counter offers, lower prices, relist: old listing deleted) run unattended with random pauses and an hourly cap, and stop if Vinted asks for a verification. Messages need the user's confirmation. No payment needed.
<!-- /test-court -->

## 4. Distribution
Free · **Unlisted** (installable with the link only; same review as a public listing) · all regions.

---

## Not in the store package — paste nothing from here

These accesses belong to the manually installed version. They must be removed from the store package before submission (`audit-web-store` H checks it).

| accès | |
|---|---|
| `https://*.amazonaws.com/*` | Vestiaire Collective |
| optional (`optional_host_permissions`): `https://*.leboncoin.fr/*` | The user's Leboncoin accounts. Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site. |
| optional (`optional_host_permissions`): `https://*.vestiairecollective.com/*` | The user's Vestiaire Collective accounts: read their activity, publish or re-read the listing they post from VRM. Not requested at install: only when the user taps “Allow” in the extension; without this access, nothing is read or done on this site. |
