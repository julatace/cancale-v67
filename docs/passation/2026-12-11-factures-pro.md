# 11 déc. 2026 — Factures Pro : envoyées dès l'e-mail de vente, « Automatique » ou « Me demander » par compte

Branche `claude/factures-pro-11dec` (PR en brouillon). Demande de Julien, mot pour mot :

> « quand on fait une vente sur un compte pro, la personne doit demander, si ce n'est pas mis en automatique, l'envoi des
> factures, demander s'il peut envoyer les factures à l'acheteur. Et pareil, je veux qu'on améliore également l'envoi des
> factures en automatique aux acheteurs pour les comptes pro. »
>
> « Ça doit reconnaître […] l'adresse mail du compte pro. Ça doit capter toutes les informations de l'acheteur et pouvoir
> envoyer la facture à l'acheteur sans avoir même vu la vente sur Vinted. Tout doit être en automatique, parfaitement fait. »

## 1. État des lieux (avant ce lot) — mesuré en lecture seule sur la vraie base le 11 déc.

Projections scalaires seulement (`data->>…`), aucun `select=data` sur une ligne lourde, aucune écriture.

| mesure | valeur |
|---|---|
| e-mails de vente Vinted **Pro** rangés (`email_sale_*`, `pro=true`) | **42** (30 oct. → 11 déc.), 1 vendeur, 2 comptes Vinted |
| … avec l'adresse e-mail de l'acheteur, son nom, son adresse, le n° de transaction | **42 / 42** (le n° vient du nom du PDF « Formulaire-retour-commande-{n°}.pdf ») |
| … avec le compte Vinted reconnu (`uid`) | 38 / 42 |
| … arrivés depuis le 23 nov. | 18 |
| factures émises / envoyées / refusées / incertaines / avoirs | **3 / 3 / 0 / 0 / 0** |
| réglage « Envoyer seul » | allumé le 16 nov. (`envoiAuto: true`), envoi par VRM |
| journal de l'envoi seul (`vrm_facture_auto`, dernier passage 11 déc. 02 h 00 UTC) | **18 « pas prouvée — Vinted n'a encore rien transmis de cette vente »**, 2 « envoyée » (20 et 21 nov.) |
| dernière lecture de « Mes ventes » du compte Pro par l'extension | **21 nov.** ; aucune des 18 transactions dans les 81 lignes `txn` lues |

**Le vrai défaut** : l'envoi seul exigeait une preuve venue de l'EXTENSION (la vente dans « Mes ventes », ou sa transaction /
sa conversation lue). Le compte Pro n'avait plus été lu depuis le 21 nov. ⇒ **18 factures jamais parties en silence**, alors
que chaque e-mail de Vinted portait déjà tout (acheteur, adresse, e-mail, n°). L'app disait « en attente », jamais « il te
manque l'extension sur ce compte ».

Le reste, vérifié dans le code et par les audits existants (`audit-factures-pro-2`, `audit-facture-pro`,
`audit-factures-acheteur`) — **aucun autre défaut réel trouvé** :

| risque | état |
|---|---|
| facture envoyée deux fois | non : « en cours » posé AVANT l'envoi (comparer-et-échanger), `envois[]`, journal ; un 2e envoi ⇒ 409 « déjà partie » |
| numéro sauté ou redonné | non : compteur `vrm_invoice_counter` par comparer-et-échanger, repris si l'émission a échoué après la prise ; registre des trous |
| envoyée avant un paiement prouvé | non : « vendue » prouvée (§5) ; une conversation n'est jamais une vente |
| avoir à l'annulation / au retour | **proposé seulement** dans l'app (jamais émis seul) — amélioré ici (§2) |
| devise étrangère | écartée et dite (euros seulement), inchangé |
| adresse de l'acheteur inconnue | rien ne part, dit — inchangé |
| mention de TVA | selon le régime CHOISI (franchise « TVA non applicable, art. 293 B du CGI », marge, normal) ; `null` = pas choisi ⇒ rien ne part |
| « envoyée » sans preuve | non : seulement sur la réponse du serveur d'envoi (`issue: 'envoye'`) |

## 2. Ce qui change

### A. Le réglage par compte Pro — « Envoyer les factures aux acheteurs »
Argent → Factures (« Ma facture » et la liste « À envoyer ») : une rangée par compte Pro, **Automatique** / **Me demander**
(`src/facturePro/ReglageEnvoiComptes.jsx`, `cfg.envoiComptes['vinted:<uid>'] = { mode, depuis }`), avec l'« E-mail de ce
compte pro » : rempli SEUL quand un e-mail de vente authentique arrive à cette adresse (`vrm_facture_adresses`) ; une adresse
vue avec deux comptes est dite « partagée », jamais tranchée.

**Défaut (décision de Julien : « tout doit être en automatique »)** : AUTOMATIQUE — mais seulement pour les ventes arrivées
**depuis le 11 déc.** (`DEFAUT_AUTO_DEPUIS`, `src/facturePro/modeEnvoi.js`) : jamais une rafale sur les ventes d'avant. Un
« Me demander » (général ou par compte) n'envoie jamais rien seul. Règle : `modeEnvoiCompte` (compte explicite → compte
inconnu + un « demander » quelque part ⇒ demander → choix général → défaut).

### B. « Me demander » : le pop-up v4
`src/facturePro/DemandeFactures.jsx` (monté dans la coque par `DemandeFacturesPorte.jsx`, chargé seulement si « Ma facture »
existe) : `V4Dialogue` + le robot partagé (`src/robot/Robot.jsx`).
- UNE vente ⇒ « Envoyer la facture à l'acheteur ? », l'article, le montant, le canal (« par e-mail à … », l'adresse LUE
  dans l'e-mail de Vinted) ; **Envoyer** (plein) · **Pas maintenant** · **Toujours envoyer seul** (bascule CES comptes en
  Automatique) ; « Voir la facture » (la feuille d'envoi d'avant).
- Plusieurs ⇒ UN pop-up groupé, liste cochable (cases 44 px), « Envoyer les N ».
- « Pas maintenant » ⇒ noté UNE fois (registre synchronisé `vrm_facture_demandes`, jamais redemandé, sur aucun appareil) ;
  la vente reste dans « Factures à envoyer · N » (Argent → Factures). Une lecture ratée du registre ⇒ on ne demande pas
  (plutôt que deux fois). App fermée ⇒ demandé à la réouverture (14 jours au plus).
- « Ma facture » incomplète ⇒ rien ne part : ce qui manque + « Compléter ma facture ».
- Échec ⇒ « La facture n'est pas partie. Elle est gardée, numéro FA-… » + **Réessayer** (renvoie LA MÊME pièce).
- `src/conseils/` n'existe pas : aucun conseil du robot ajouté ailleurs.

### C. L'envoi automatique, sans l'app ni l'extension
- `api/email-inbound.js` : à la réception d'un e-mail de vente Vinted Pro, l'**authenticité** est rangée avec la vente
  (`expediteur` : `authentifie` = domaine Vinted exact ET DKIM/DMARC « pass » ; `relais` = relais d'Apple signé ; sinon autre
  chose) et l'adresse de **réception** (`adresseReception`). Si l'e-mail est authentique ⇒ `factureAutoVendeur(owner,
  { seulement: [n°] })` tout de suite : les MÊMES gardes que le passage de 30 min (mode du compte, mentions complètes, plafond,
  preuve relue par le serveur, numéro par comparer-et-échanger, « en cours » avant l'envoi, journal).
- `src/facturePro/rattachement.js` : un **3e chemin de preuve** — l'e-mail SIGNÉ lui-même (`preuveParEmailSigne`), seulement
  quand l'extension n'a rien lu : un seul acheteur pour ce n°, compte reconnu, prix et heure lus, nom + adresse + e-mail
  présents. Un e-mail non signé, imité, transféré à la main ⇒ **jamais**.
- Identité = le n° de transaction (déjà la clé de la facture) : une lecture plus tard par l'extension retrouve LA MÊME
  facture ; un e-mail rejoué ne renvoie rien.
- Mentions ou acheteur incomplets ⇒ rien ne part, la vente notée `repli` au journal avec ce qui manque ⇒ l'app la DEMANDE.
- **Avoir** : une vente annulée/retournée PROUVÉE (la vente Vinted de CE n° le dit) sur un compte Automatique ⇒ avoir émis
  (série AV, une fois) puis envoyé à l'acheteur de la facture (`avoirsAuto`, `api/_lib/factures-auto.js`). « Me demander »
  ⇒ proposé dans l'app, comme avant.
- Journal (`vrm_facture_auto`) : chaque essai avec SON numéro, « avoir », « repli » ; jamais une adresse d'acheteur.
- Écriture ratée de la vente ⇒ 503 (le collecteur rejoue), rien ne part.

## 3. Le canal, plateforme par plateforme

| plateforme | ce que VRM sait de l'acheteur | canal | automatique ? |
|---|---|---|---|
| **Vinted Pro** | e-mail de vente : nom, adresse postale (chaîne gardée telle que lue, pays compris), e-mail (`mailto`), n° (nom du PDF) | **e-mail envoyé par le serveur** (SMTP de VRM `RELANCES_SMTP_*`, ou SA boîte), formulaire de retour de Vinted joint | **oui**, dès l'e-mail authentique |
| Leboncoin, Vestiaire | aucun e-mail d'acheteur dans leurs e-mails | nom/adresse à la main, PDF à partager | non (inchangé) |
| eBay | messagerie eBay (Trading API) | message eBay sur SON clic | non (inchangé) |

**Repli proposé, pas construit** (sa décision) : déposer la facture dans la conversation Vinted par l'extension quand l'adresse
e-mail n'est pas lue dans l'e-mail (`factureconv` existe déjà côté app, éteint).

**Impossible aujourd'hui, et dit** :
- les **18 ventes Pro du 23 nov. au 10 déc.** : leurs lignes ont été rangées AVANT ce lot, sans l'authenticité ⇒ elles ne se
  prouvent pas par l'e-mail ; elles partiront seules dès que l'extension relira « Mes ventes » du compte Pro, sinon d'un clic dans Argent → Factures → À envoyer ;
- un e-mail arrivé par la **boîte collective** sans signature reste en quarantaine NEUTRE (inchangé) ;
- la survie de la signature DKIM de Vinted à travers SA chaîne de transfert (iCloud → Gmail) n'est **pas mesurée** : si Gmail
  ne voit pas « dkim=pass header.d=vinted.fr », la vente est rangée mais la facture ne part pas seule (elle est demandée).

## 4. Pour le comptable (à faire relire, rien n'est deviné)
- Acheteur **hors de France, dans l'UE** : le pays est lu dans l'adresse ; la mention de TVA reste celle de SON régime
  choisi. Une vente B2C UE au-delà du seuil OSS (10 000 €/an) change la TVA due — à faire vérifier.
- Formulaire de retour de Vinted : joint à l'e-mail de la facture. **Proposition** : l'imprimer avec le bordereau (pas fait).

## 5. Preuves
- `scripts/audit-factures-pro-11dec.cjs` — exécute la VRAIE route `api/email-inbound.js` (fausse base à état, faux SMTP TLS,
  données inventées) : 44 verts ; **17 rouges sur `origin/main`** (code d'avant) ; `--prouve` **7/7 mutations** attrapées
  (e-mail forgé accepté, signature pas lue, double envoi, numéro sauté, « envoyée » sans preuve, « Me demander » ignoré,
  redemandée à chaque ouverture). Deux mutations essayées et retirées parce que **deux portes indépendantes** tiennent
  (le déclenchement sur un e-mail non signé ⇒ la preuve le refuse quand même ; « deux acheteurs » ⇒ vérifié trois fois).
- `scripts/audit-factures-pro-2.cjs` : mis à la décision (défaut automatique depuis le 11 déc.) ; deux motifs de mutation
  d'avant recalés (ils ne trouvaient plus leur texte) ; 48 verts, 15/15 mutations.
- `scripts/bancs/factures-pro-11dec.cjs` — le pop-up (une vente, trois ventes, « Ma facture » incomplète, échec) à 390
  tactile et 1512, clair et sombre.

## 6. Gestes de Julien
- Rien d'obligatoire : son réglage actuel (« Envoyer seul » allumé le 16 nov.) vaut Automatique pour ses deux comptes.
- S'il veut être demandé : Argent → Factures → la rangée du compte → « Me demander ».
- Pour les 18 ventes en attente : ouvrir vinted.fr sur le compte Pro (l'extension relit « Mes ventes »), ou les envoyer d'un
  clic depuis « À envoyer ».
