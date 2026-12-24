// ═══════════════════════════════════════════════════════════════════════════
// IMPORTER SON STOCK ET SES VENTES PASSÉES (11 nov., lot « import-autre-outil »)
// docs/passation/2026-11-11-import-autre-outil.md
// ═══════════════════════════════════════════════════════════════════════════
// Un vendeur arrive d'un tableur ou d'un autre logiciel : Paramètres → Importer.
// Le fichier est lu DANS LE NAVIGATEUR (la lecture CSV/XLSX de l'import des
// achats, src/importAchats.js) ; colonnes reconnues, réglables d'un geste ;
// APERÇU ligne par ligne ; RIEN n'est écrit avant « Importer N lignes ».
// Règles (CLAUDE.md §2.3, §2.4, §2.5, §5) :
//   · STOCK : le N° est l'identité (il est écrit sur un carton). Un N° qui existe
//     déjà dans VRM (fiche, pool des N° servis, N° réservé, stock déjà importé)
//     ou deux fois dans le fichier ⇒ CONFLIT montré, jamais écrasé, jamais
//     renuméroté. Un N° « 230 » écrit avant la remise à zéro suit la règle de
//     l'app (`numeroDe`, `numeroExterne` par la date de la ligne) ; pas su ⇒ rien ;
//   · le PRIX D'ACHAT est celui du fichier (sa saisie) : jamais deviné ; un
//     montant illisible ⇒ VIDE et dit sur la ligne (la ligne reste) ; une colonne
//     « Prix » seule n'est pas lue comme prix d'achat (ce peut être son prix de
//     vente) : il la choisit lui-même ;
//   · VENTES PASSÉES : marquées « importées » (`source: 'importe'`), datées comme
//     dans le fichier (date illisible ⇒ la ligne est écartée, jamais
//     « aujourd'hui ») ; le CA DÉCLARÉ reste daté au VERSEMENT : sans date de
//     versement, la vente est « à dater », dans AUCUN mois ;
//   · DOUBLONS des ventes : par RÉFÉRENCE seulement (n° de commande) — déjà lue
//     par VRM, déjà importée, ou deux fois dans le fichier. Une vente d'une
//     plateforme que VRM lit lui-même (Vinted, Leboncoin, eBay, Vestiaire) SANS
//     n° de commande est « à vérifier » : un doublon ne s'y verrait pas, elle
//     n'entre que s'il coche la case ;
//   · un import ne relie JAMAIS une ligne à une annonce par le titre : il peut
//     PROPOSER (`propositionAnnonce`, même marque, un mot de modèle commun),
//     c'est SON clic qui relie ;
//   · ANNULER un import retire tout ce qu'il a créé et rien d'autre (un coût
//     posé n'est retiré que s'il n'a pas changé depuis) ; les N° restent
//     réservés (le pool est append-only : un N° ne se redonne jamais).
// Module PUR : exécuté par scripts/audit-import-autre-outil.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { dateDuFichier, prixDuFichier, LIGNES_MAX } from './importAchats.js';

export { LIGNES_MAX };
// La référence d'une vente comparée : majuscules, lettres et chiffres seulement, 3 au moins
// (« LBC-77 » = « lbc 77 »). Jamais un titre, un prix ou une date.
export const refVente = (v) => { const s = String(v == null ? '' : v).toUpperCase().normalize('NFKD').replace(/[^0-9A-Z]/g, ''); return s.length >= 3 && s.length <= 40 ? s : ''; };
export const SOURCE_IMPORT = 'importe';
import { CLE_STOCK_IMPORTE, CLE_VENTES_IMPORTEES, CLE_IMPORTS } from './importStockCles.js';
export { CLE_STOCK_IMPORTE, CLE_VENTES_IMPORTEES, CLE_IMPORTS };
export const TRANCHE = 250;   // lignes par passage (l'écran respire entre deux)

// (1er déc., lot import-autre-outil-2) + marque, taille, identifiant et lien de l'annonce (ses annonces d'un autre outil).
// (22 déc., concurrents-vinted — « importer son catalogue depuis un autre outil ») + prix de VENTE, description, état, catégorie,
// photos : chaque article importé est une FICHE EN BROUILLON (`brouillon: true`, rien n'est publié) ; le prix de vente n'est
// JAMAIS un prix d'achat (il ne va pas dans `couts`), le prix d'achat reste celui de SA colonne « Prix d'achat », jamais deviné.
export const CHAMPS_STOCK = ['numero', 'titre', 'marque', 'taille', 'prix', 'date', 'annonce', 'lien', 'emplacement', 'notes', 'vente', 'description', 'etat', 'categorie', 'photos'];
export const CHAMPS_VENTES = ['date', 'titre', 'prix', 'plateforme', 'versement', 'ref', 'numero'];
// (1er déc.) Le stock exige le N° OU la description : une ligne sans N° reçoit un N° NEUF, pris au-dessus du
// plus haut N° servi (jamais un trou, jamais un N° déjà servi, §5) — dit sur la ligne avant « Importer ».
export const OBLIGATOIRES = { stock: [], ventes: ['date', 'prix'] };
export const UN_DES = { stock: ['numero', 'titre'], ventes: [] };
const NOM_PRIX_VENTE = 'Prix de vente';   // (23 déc.) la même colonne, au stock et aux ventes
export const NOMS = {
  stock: { numero: 'N°', titre: 'Description', marque: 'Marque', taille: 'Taille', prix: "Prix d'achat", date: "Date d'achat", annonce: "Identifiant d'annonce", lien: "Lien de l'annonce", vente: NOM_PRIX_VENTE, description: 'Description longue', etat: 'État', categorie: 'Catégorie', photos: 'Photos', emplacement: 'Emplacement', notes: 'Notes', '': 'Ignorer' },
  ventes: { date: 'Date de vente', titre: 'Description', prix: NOM_PRIX_VENTE, plateforme: 'Plateforme', versement: 'Date de réception', ref: 'N° de commande', numero: 'N°', '': 'Ignorer' },
};
export const champsDe = (mode) => (mode === 'ventes' ? CHAMPS_VENTES : CHAMPS_STOCK);

// ── Les colonnes ──────────────────────────────────────────────────────────────
const net = (s) => String(s == null ? '' : s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/[°º]/g, '').replace(/#/g, ' n ').replace(/[^a-z0-9]+/g, ' ').trim();
// L'ORDRE COMPTE : le premier motif qui dit le nom gagne.
const NUMERO = /^(n|no|nr|num|numero|number|n vrm|numero vrm|n rangement|numero de rangement|n de rangement|n carton|carton|n etiquette|numero d etiquette|etiquette|tag|sku|n sku|item number|stock number|n stock|n article|numero article)$/;
const MOTS = {
  stock: [
    ['numero', NUMERO],
    // (22 déc.) Le prix de VENTE (le catalogue d'un autre outil) : AVANT tout motif de prix ; « Prix » seul n'est ni l'un ni l'autre.
    ['vente', /^(prix de vente|prix vente|prix affiche|prix en ligne|prix annonce|prix de l annonce|prix public|selling price|sale price|listing price|list price|asking price|retail price)$/],
    ['vente', /\b(prix de vente|selling price|listing price|sale price)\b/],
    ['etat', /^(etat|etat de l article|etat article|condition|item condition|etat du produit|statut produit)$/],
    ['categorie', /^(categorie|categories|category|categories path|type|type d article|rubrique|famille)$/],
    ['photos', /^(photos?|images?|image urls?|photo urls?|urls? photos?|urls? images?|pictures?|picture urls?|photo 1|image 1|photo principale|main image)$/],
    ['prix', /^(prix d achat|prix achat|prix paye|cout|cout d achat|cout achat|achat|achete|paye|purchase price|buy price|cost|cost price|unit cost|prix de revient)$/],
    ['date', /^(date|date d achat|date achat|achete le|date de l achat|date d entree|entree|date d ajout|ajoute le|purchase date|bought|bought on|date added|added)$/],
    ['date', /\bdate\b/],
    ['prix', /\b(prix d achat|cout|purchase|cost)\b/],
    // (1er déc.) L'identité de l'annonce : son lien, son identifiant (6 caractères au moins à la lecture ;
    // « id » seul n'est PAS pris : c'est souvent le n° de ligne de l'autre outil).
    ['lien', /^(lien|liens|url|link|lien annonce|lien de l annonce|url annonce|url de l annonce|adresse annonce|listing url|item url)$/],
    ['lien', /\b(url|lien|link)\b/],
    ['annonce', /^(id annonce|identifiant annonce|identifiant d annonce|identifiant de l annonce|id de l annonce|n annonce|numero annonce|numero d annonce|item id|listing id|annonce id|id vinted|vinted id|id leboncoin|id ebay|ebay item id|ref annonce|reference annonce)$/],
    ['marque', /^(marque|marques|brand|brands|fabricant|marque produit|griffe)$/],
    ['taille', /^(taille|tailles|pointure|size|sizes|taille eu|pointure eu|eu size|shoe size|t)$/],
    ['emplacement', /^(emplacement|rangement|place|localisation|location|lieu|etagere|bac|rayon|zone|bin|shelf|box|boite|stockage|ou)$/],
    ['emplacement', /\b(emplacement|localisation|etagere|location|shelf)\b/],
    ['notes', /^(notes?|remarques?|commentaires?|comments?|observations?|infos?|details?|memo)$/],
    ['titre', /^(description|article|titre|title|designation|produit|product|modele|model|nom|name|libelle|objet|paire|item)$/],
    ['titre', /\b(description|article|titre|designation|produit|modele|title|product)\b/],
  ],
  ventes: [
    ['ref', /^(ref|reference|n commande|no commande|num commande|numero commande|numero de commande|n de commande|commande|order|order id|order number|n transaction|transaction|numero de transaction|id transaction|transaction id|n facture|facture|invoice)$/],
    ['ref', /\b(commande|order|transaction|facture|invoice)\b/],
    ['numero', NUMERO],
    ['versement', /^(date de versement|versement|verse le|date versement|date de paiement|paiement|paye le|payout|payout date|paid on|date d encaissement|encaissement|virement|date du virement)$/],
    ['versement', /\b(versement|verse|payout|paiement|encaissement|virement)\b/],
    ['date', /^(date|date de vente|date vente|vendu le|vente le|sold|sold on|sold date|sale date|date sold|date de la vente)$/],
    ['date', /\bdate\b/],
    ['prix', /^(prix|prix de vente|prix vente|vendu|montant|total|price|sale price|sold price|amount|ca|recette|chiffre d affaires|net|montant recu|recu)$/],
    ['prix', /\b(prix|montant|price|amount|total)\b/],
    ['plateforme', /^(plateforme|platform|site|canal|channel|marketplace|market|ou|vendu sur|source|marche)$/],
    ['titre', /^(description|article|titre|title|designation|produit|product|modele|model|nom|name|libelle|objet|paire|item)$/],
    ['titre', /\b(description|article|titre|designation|produit|modele|title|product)\b/],
  ],
};
export function champDeColonne(mode, entete) {
  const n = net(entete);
  if (!n) return '';
  for (const [champ, re] of MOTS[mode === 'ventes' ? 'ventes' : 'stock']) if (re.test(n)) return champ;
  return '';
}
// (22 déc.) Un catalogue a souvent un TITRE et une DESCRIPTION : le titre va au titre, la description à la description longue
// (une « Description » seule reste le titre, comme avant).
const TITRE_STRICT = /^(titre|title|nom|name|intitule|nom du produit|product name|titre de l annonce|listing title)$/;
const DESCRIPTION_LONGUE = /^(description|descriptif|description longue|details|texte|texte de l annonce|body|description de l annonce)$/;
export function reconnaitreColonnes(mode, entetes) {
  const pris = new Set();
  const L = Array.isArray(entetes) ? entetes : [];
  const deux = mode !== 'ventes' && L.some((e) => TITRE_STRICT.test(net(e))) && L.some((e) => DESCRIPTION_LONGUE.test(net(e)));
  return L.map((e) => {
    let c = champDeColonne(mode, e);
    if (deux && DESCRIPTION_LONGUE.test(net(e))) c = 'description';
    else if (deux && TITRE_STRICT.test(net(e))) c = 'titre';
    if (!c || pris.has(c)) return '';
    pris.add(c);
    return c;
  });
}
// (22 déc.) Les photos d'une cellule : des adresses https seulement (séparées par virgule, point-virgule, barre ou espace), 20 au plus.
export const photosDe = (v) => [...new Set(String(v == null ? '' : v).split(/[\s,;|]+/).map((x) => x.trim()).filter((x) => { try { const u = new URL(x); return u.protocol === 'https:' && x.length <= 600; } catch (_) { return false; } }))].slice(0, 20);
export const colonnesManquantes = (mode, colonnes) => {
  const m = mode === 'ventes' ? 'ventes' : 'stock';
  const manque = OBLIGATOIRES[m].filter((c) => !(colonnes || []).includes(c));
  // Au moins une des colonnes d'identité de la ligne (stock : le N° ou la description).
  if (UN_DES[m].length && !UN_DES[m].some((c) => (colonnes || []).includes(c))) manque.push(UN_DES[m][0]);
  return manque;
};

// ── (1er déc.) L'IDENTITÉ D'UNE ANNONCE, d'un lien ou d'un identifiant — jamais d'un titre (§5) ──
// Un lien connu ⇒ « plateforme:identifiant » (vinted.fr/items/123-… ⇒ vinted:123 ; leboncoin
// …/123.htm ⇒ lbc:123 ; ebay …/itm/…/123 ⇒ ebay:123 ; vestiairecollective …-123.shtml ⇒
// vestiaire:123), sinon l'adresse elle-même, nettoyée (sans « ? », « # », « www. », « / » final).
// Un identifiant seul ⇒ « id:… » (6 à 40 lettres ou chiffres), et aussi « plateforme:… » quand le
// lien de la même ligne dit la plateforme. Deux lignes, ou une ligne et une annonce de VRM, qui
// partagent UNE de ces clés désignent la même annonce.
export function identiteDuLien(brut) {
  const t = String(brut == null ? '' : brut).trim();
  if (!t) return null;
  let u;
  try { u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t); } catch (_) { return null; }
  if (!/\./.test(u.hostname)) return null;
  const h = u.hostname.toLowerCase().replace(/^www\./, '').replace(/^m\./, '');
  const p = u.pathname;
  let m;
  if (/(^|\.)vinted\.[a-z.]+$/.test(h) && (m = /\/items\/(\d{5,})/.exec(p))) return { plateforme: 'vinted', id: m[1], cle: 'vinted:' + m[1] };
  if (/(^|\.)leboncoin\.fr$/.test(h) && (m = /\/(\d{6,})(?:\.htm)?\/?$/.exec(p))) return { plateforme: 'lbc', id: m[1], cle: 'lbc:' + m[1] };
  if (/(^|\.)ebay\.[a-z.]+$/.test(h) && (m = /\/itm\/(?:[^/]+\/)?(\d{9,})/.exec(p))) return { plateforme: 'ebay', id: m[1], cle: 'ebay:' + m[1] };
  if (/(^|\.)vestiairecollective\.[a-z.]+$/.test(h) && (m = /-(\d{5,})\.shtml$/.exec(p))) return { plateforme: 'vestiaire', id: m[1], cle: 'vestiaire:' + m[1] };
  const adresse = (h + p).replace(/\/+$/, '').toLowerCase();
  return { plateforme: '', id: '', cle: 'url:' + adresse };
}
export const idAnnonceDe = (brut) => { const s = String(brut == null ? '' : brut).trim().replace(/\s+/g, ''); return /^[A-Za-z0-9_-]{6,40}$/.test(s) ? s : ''; };
export function identitesLigne({ annonce = '', lien = '' } = {}) {
  const out = new Set();
  const l = identiteDuLien(lien);
  if (l) { out.add(l.cle); if (l.id) out.add('id:' + l.id); }
  const id = idAnnonceDe(annonce);
  if (id) { out.add('id:' + id); if (l && l.plateforme) out.add(l.plateforme + ':' + id); }
  return [...out];
}
// Un geste : choisir un champ pour une colonne le retire de celle qui l'avait.
export const changerColonne = (colonnes, i, champ) => (colonnes || []).map((c, k) => (k === i ? champ : (champ && c === champ ? '' : c)));

// ── Les valeurs ───────────────────────────────────────────────────────────────
const texte = (v, max) => String(v == null ? '' : v).replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max).trim();
export function plateformeDe(v) {
  const n = net(v);
  if (!n) return '';
  if (/\bvinted\b/.test(n)) return 'Vinted';
  if (/\b(leboncoin|le bon coin|lbc|bon coin)\b/.test(n)) return 'Leboncoin';
  if (/\bebay\b/.test(n)) return 'eBay';
  if (/\bvestiaire\b/.test(n)) return 'Vestiaire';
  return 'Autre';
}
// Les plateformes que VRM lit lui-même : sans n° de commande, un doublon ne se verrait pas.
export const PLATEFORMES_LUES = ['Vinted', 'Leboncoin', 'eBay', 'Vestiaire'];
// L'identité d'une vente lue par VRM (celle de `ventesDeclarables`/`ventesFaites`).
export const PREFIXES = { Vinted: 'vinted:', Leboncoin: 'lbc:', eBay: 'ebay:', Vestiaire: 'vestiaire:' };
export const idLu = (plateforme, ref) => {
  const p = PREFIXES[plateforme]; const r = String(ref == null ? '' : ref).trim();
  return p && r ? p + r : '';
};
// « 12,50 » ⇒ 12.5 ; '' ou illisible ⇒ null.
export const eurDe = (p) => { const s = String(p == null ? '' : p).trim(); if (!s) return null; const n = Number(s.replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null; };

// ── L'aperçu, par tranches ────────────────────────────────────────────────────
// `creerApercu(mode, opts)` ⇒ { tranche(debut, fin) ⇒ lignes }. Les ensembles
// (N° vus, références vues) vivent dans la fermeture : l'aperçu se calcule
// TRANCHE par tranche (l'écran respire entre deux), dans l'ordre du fichier.
// opts (stock) : numeroDe(brut, dateMs) ⇒ N° traduit | '' (pas un N°) | null (pas su) ;
//                numeroPris(n°) ⇒ '' (libre) ou la raison (« déjà dans VRM ») ;
//                archive : la lettre de l'archive ('' sans archive).
// opts (ventes) : refsLues : Set des identités lues (`idLu`) ;
//                 refsImportees : Set des `refVente` déjà importées ;
//                 avecSansRef : il a coché « importer aussi celles sans n° ».
// Chaque ligne : { n, etat: 'ok'|'conflit'|'double'|'averifier'|'ecartee', raison, notes:[], rec }.
// (24 déc., lot comptes-confiance — Julien, proposition 72) `fichePrise(cle d'identité)` ⇒ { cle, prixAchat } : l'ARTICLE de VRM
// que désigne CETTE identité (lien ou n° d'annonce, jamais un titre), ou null. Une ligne « déjà dans VRM » dont l'article
// n'a AUCUN prix d'achat et dont le fichier en donne un lisible devient « à compléter » (`complete`) : SON clic
// « Importer » pose ce prix-là, si le prix est toujours vide au moment d'écrire (jamais écrasé, jamais deviné).
export function creerApercu(mode, { rows, colonnes, numeroDe = null, numeroPris = null, archive = '', refsLues = null, refsImportees = null, avecSansRef = false, identitesPrises = null, numerosNeufs = false, fichePrise = null } = {}) {
  const corps = (Array.isArray(rows) ? rows : []).slice(1, LIGNES_MAX + 1);
  const col = (champ) => (colonnes || []).indexOf(champ);
  const I = {}; for (const c of champsDe(mode)) I[c] = col(c);
  const numsFichier = new Set(), refsFichier = new Set(), idsFichier = new Set();
  const val = (r, c) => (I[c] >= 0 ? r[I[c]] : '');
  const ligneStock = (r, k) => {
    const L = { n: k + 2, etat: 'ok', raison: '', notes: [], rec: null };
    const brut = texte(val(r, 'numero'), 16);
    const titre = texte(val(r, 'titre'), 80);
    const apercu = titre || (brut ? 'N° ' + brut : '');
    // (1er déc.) L'annonce de la ligne : la même qu'une annonce de VRM, ou qu'une autre ligne ⇒ jamais importée deux fois.
    const annonce = I.annonce >= 0 ? idAnnonceDe(val(r, 'annonce')) : '';
    const lienBrut = I.lien >= 0 ? texte(val(r, 'lien'), 300) : '';
    const lien = lienBrut && identiteDuLien(lienBrut) ? lienBrut : '';
    if (I.annonce >= 0 && String(val(r, 'annonce') == null ? '' : val(r, 'annonce')).trim() && !annonce) L.notes.push('identifiant d’annonce illisible : laissé vide');
    if (lienBrut && !lien) L.notes.push('lien illisible : laissé vide');
    const ids = identitesLigne({ annonce, lien });
    if (!brut && !titre && !ids.length) return { ...L, etat: 'ecartee', raison: 'Ligne vide', apercu };
    for (const k of ids) {
      const deja = identitesPrises ? identitesPrises.get(k) : '';
      if (!deja) continue;
      const f = typeof fichePrise === 'function' ? fichePrise(k) : null;
      if (f && f.cle && I.prix >= 0) {
        const p = prixDuFichier(val(r, 'prix'));
        if (p.ok && p.prix) {
          if (String(f.prixAchat == null ? '' : f.prixAchat).trim() === '') {
            if (idsFichier.has('fiche:' + f.cle)) return { ...L, etat: 'conflit', raison: 'Même annonce deux fois dans le fichier', apercu };
            idsFichier.add('fiche:' + f.cle);
            return { ...L, etat: 'complete', raison: '', apercu, complete: { cle: String(f.cle), numero: String(f.numero || ''), buyPrice: p.prix } };
          }
          return { ...L, etat: 'double', raison: `Déjà dans VRM : même annonce (${deja}), son prix d’achat est déjà saisi`, apercu, prixGarde: true };
        }
      }
      return { ...L, etat: 'double', raison: `Déjà dans VRM : même annonce (${deja})`, apercu };
    }
    for (const k of ids) if (idsFichier.has(k)) return { ...L, etat: 'conflit', raison: 'Même annonce deux fois dans le fichier', apercu };
    ids.forEach((k) => idsFichier.add(k));
    // (22 déc.) Le catalogue : la fiche part EN BROUILLON ; le prix de vente est lu à part (jamais le prix d'achat, jamais `couts`).
    const pv = I.vente >= 0 ? prixDuFichier(val(r, 'vente')) : { ok: true, prix: '' };
    const photos = I.photos >= 0 ? photosDe(val(r, 'photos')) : [];
    const extra = { marque: texte(val(r, 'marque'), 40), taille: texte(val(r, 'taille'), 16), annonce, lien, identites: ids.length ? ids : '',
      vente: pv.ok ? pv.prix : '', description: texte(val(r, 'description'), 1500), etat: texte(val(r, 'etat'), 40), categorie: texte(val(r, 'categorie'), 60), photos: photos.length ? photos : '', brouillon: true };
    if (!brut) {
      if (!numerosNeufs) return { ...L, etat: 'ecartee', raison: 'N° vide', apercu };
      const dBrut0 = val(r, 'date');
      const date0 = I.date >= 0 && String(dBrut0 == null ? '' : dBrut0).trim() !== '' ? dateDuFichier(dBrut0) : '';
      if (I.date >= 0 && String(dBrut0 == null ? '' : dBrut0).trim() !== '' && !date0) L.notes.push('date illisible : laissée vide');
      const p0 = I.prix >= 0 ? prixDuFichier(val(r, 'prix')) : { ok: true, prix: '' };
      if (!p0.ok) L.notes.push('prix illisible : laissé vide');
      const rec0 = { numero: '', titre, prix: p0.ok ? p0.prix : '', date: date0, emplacement: texte(val(r, 'emplacement'), 60), notes: texte(val(r, 'notes'), 200), ...extra };
      return { ...L, rec: rec0, neuf: true };
    }
    const dBrut = val(r, 'date');
    const date = I.date >= 0 && String(dBrut == null ? '' : dBrut).trim() !== '' ? dateDuFichier(dBrut) : '';
    if (I.date >= 0 && String(dBrut == null ? '' : dBrut).trim() !== '' && !date) L.notes.push('date illisible : laissée vide');
    const ms = date ? Date.parse(date + 'T12:00:00') : null;
    const numero = numeroDe ? numeroDe(brut, ms) : brut;
    if (numero == null) return { ...L, etat: 'ecartee', raison: 'N° pas su : sans date, VRM ne sait pas s’il est d’avant ou d’après la remise à zéro', apercu };
    if (!numero) return { ...L, etat: 'ecartee', raison: 'Pas un N° (des chiffres, ou une à trois lettres puis des chiffres)', apercu };
    const num = String(numero);
    const k2 = num.toUpperCase();
    const lettreBrute = /^[A-Z]/.test(brut.trim().toUpperCase());
    if (archive && lettreBrute && new RegExp('^' + archive + '\\d').test(k2)) {
      const p0 = numeroPris ? numeroPris(num) : '';
      return { ...L, etat: p0 ? 'conflit' : 'ecartee', raison: p0 ? `N°${num} ${p0} — rien n’est changé` : `« ${archive} » est l’archive de tes anciens N° : VRM n’en crée pas de nouveaux`, apercu, numero: num };
    }
    if (numsFichier.has(k2)) return { ...L, etat: 'conflit', raison: `N°${num} deux fois dans le fichier`, apercu, numero: num };
    numsFichier.add(k2);
    const pris = numeroPris ? numeroPris(num) : '';
    if (pris) return { ...L, etat: 'conflit', raison: `N°${num} ${pris} — rien n’est changé`, apercu, numero: num };
    if (archive && new RegExp('^' + archive + '\\d').test(k2) && !lettreBrute) L.notes.push(`écrit « ${brut} » avant la remise à zéro`);
    const pBrut = val(r, 'prix');
    const p = I.prix >= 0 ? prixDuFichier(pBrut) : { ok: true, prix: '' };
    if (!p.ok) L.notes.push('prix illisible : laissé vide');
    const rec = { numero: num, titre, prix: p.ok ? p.prix : '', date, emplacement: texte(val(r, 'emplacement'), 60), notes: texte(val(r, 'notes'), 200), ...extra };
    return { ...L, rec, numero: num };
  };
  const ligneVente = (r, k) => {
    const L = { n: k + 2, etat: 'ok', raison: '', notes: [], rec: null };
    const titre = texte(val(r, 'titre'), 80);
    const date = dateDuFichier(val(r, 'date'));
    const pBrut = val(r, 'prix');
    const p = prixDuFichier(pBrut);
    const site = texte(val(r, 'plateforme'), 30);
    const plateforme = plateformeDe(site);
    const refBrute = texte(val(r, 'ref'), 40);
    const ref = refVente(refBrute);
    const apercu = titre || refBrute || '';
    if (!titre && !refBrute && (p.ok && !p.prix)) return { ...L, etat: 'ecartee', raison: 'Ligne vide', apercu };
    if (!date) return { ...L, etat: 'ecartee', raison: 'Date de vente illisible', apercu };
    if (!p.ok) L.notes.push('montant illisible : laissé vide (hors des totaux)');
    else if (!p.prix) L.notes.push('montant vide : hors des totaux');
    const vBrut = val(r, 'versement');
    const versement = I.versement >= 0 && String(vBrut == null ? '' : vBrut).trim() !== '' ? dateDuFichier(vBrut) : '';
    if (I.versement >= 0 && String(vBrut == null ? '' : vBrut).trim() !== '' && !versement) L.notes.push('date de réception illisible : à dater');
    else if (!versement) L.notes.push('sans date de réception : à dater, dans aucun mois');
    const idl = idLu(plateforme, refBrute);
    if (idl && refsLues && refsLues.has(idl)) return { ...L, etat: 'double', raison: `Déjà lue par VRM sur ${plateforme} (même n° de commande)`, apercu };
    if (ref && refsImportees && refsImportees.has(plateforme + '|' + ref)) return { ...L, etat: 'double', raison: 'Déjà importée (même n° de commande)', apercu };
    if (ref && refsFichier.has(plateforme + '|' + ref)) return { ...L, etat: 'double', raison: 'Deux fois dans le fichier (même n° de commande)', apercu };
    if (ref) refsFichier.add(plateforme + '|' + ref);
    const rec = { date, titre, prix: p.ok ? p.prix : '', plateforme, site, versement, ref: refBrute, numero: texte(val(r, 'numero'), 16) };
    if (!ref && PLATEFORMES_LUES.includes(plateforme) && !avecSansRef) return { ...L, etat: 'averifier', raison: `${plateforme} sans n° de commande : VRM lit déjà tes ventes ${plateforme}, un doublon ne s’y verrait pas`, apercu, rec };
    return { ...L, rec, sansRef: !ref };
  };
  const f = mode === 'ventes' ? ligneVente : ligneStock;
  return {
    total: corps.length,
    tranche: (debut, fin) => { const out = []; for (let k = debut; k < Math.min(fin, corps.length); k++) out.push(f(corps[k] || [], k)); return out; },
  };
}
// Tout d'un coup (l'audit, et les petits fichiers).
export function apercu(mode, opts) { const a = creerApercu(mode, opts); return a.tranche(0, a.total); }
// Par tranches, l'écran rendu entre deux (`attendre` : une promesse qui rend la main).
export async function apercuParTranches(mode, opts, { attendre = () => new Promise((r) => setTimeout(r, 0)), surAvance = null, annule = () => false } = {}) {
  const a = creerApercu(mode, opts); const out = [];
  for (let d = 0; d < a.total; d += TRANCHE) {
    if (annule()) return null;
    out.push(...a.tranche(d, d + TRANCHE));
    if (surAvance) surAvance(Math.min(a.total, d + TRANCHE), a.total);
    if (d + TRANCHE < a.total) await attendre();
  }
  return out;
}
export function resume(lignes) {
  const L = Array.isArray(lignes) ? lignes : [];
  const c = (e) => L.filter((l) => l.etat === e).length;
  const ok = L.filter((l) => l.etat === 'ok');
  return {
    total: L.length, ok: ok.length, conflits: c('conflit'), doubles: c('double'), averifier: c('averifier'), ecartees: c('ecartee'),
    completes: c('complete'),   // (24 déc.) reconnues par lien ou n° d'annonce : prix d'achat à poser (vide dans VRM)
    avecNote: ok.filter((l) => l.notes && l.notes.length).length,
    aDater: ok.filter((l) => l.rec && 'versement' in l.rec && !l.rec.versement).length,
    sansPrix: ok.filter((l) => l.rec && !l.rec.prix).length,
    neufs: ok.filter((l) => l.neuf).length,
  };
}

// ── Ce qui part sur « Importer N lignes » ─────────────────────────────────────
// stock : { items, couts, numeros } — `couts` seulement pour un N° sans aucun
// coût (`coutExiste(n°)` relu au moment d'écrire) ; ventes : { items }.
// `journal` : la ligne de `vrm_imports` (ce que « Annuler » retirera).
// (1er déc.) `depart` : le premier N° NEUF (le plus haut N° servi + 1, relu par l'app) ; les lignes sans
// N° le reçoivent dans l'ordre du fichier, à la suite, sans trou. Sans `depart`, elles ne partent pas.
export function ecritures(mode, lignes, { nouvelId, importId, nom = '', maintenant = new Date().toISOString(), coutExiste = () => false, depart = null } = {}) {
  const items = [], couts = {}, numeros = [], neufs = [], completes = [];
  let suivant = Number.isInteger(depart) && depart > 0 ? depart : null;
  // (11 déc., accueil-vendeurs) Un N° NEUF part aussi au-dessus des N° du FICHIER : « 8 » écrit sur une ligne et une ligne
  // sans N° avec un départ à 8 donnaient DEUX articles N°8 dans le même import (le seul risque irréversible, §5).
  if (suivant != null) for (const l of Array.isArray(lignes) ? lignes : []) {
    const n = l && l.etat === 'ok' && !l.neuf && l.rec ? String(l.rec.numero || '') : '';
    if (/^\d+$/.test(n) && Number(n) >= suivant) suivant = Number(n) + 1;
  }
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (mode !== 'ventes' && l && l.etat === 'complete' && l.complete && l.complete.cle && l.complete.buyPrice) { completes.push({ ...l.complete }); continue; }
    if (!l || l.etat !== 'ok' || !l.rec) continue;
    if (l.neuf && suivant == null) continue;
    const rec = { id: nouvelId(), importId, source: SOURCE_IMPORT, createdAt: maintenant };
    for (const [k, v] of Object.entries(l.rec)) if (v !== '' && v != null) rec[k] = v;
    if (l.neuf) { rec.numero = String(suivant); rec.numeroNeuf = true; neufs.push(rec.numero); suivant += 1; }
    items.push(rec);
    if (mode !== 'ventes') {
      numeros.push(rec.numero);
      if (rec.prix && !coutExiste(rec.numero) && !(rec.numero in couts)) couts[rec.numero] = rec.prix;
    }
  }
  const journal = { id: importId, at: maintenant, type: mode === 'ventes' ? 'ventes' : 'stock', nom: texte(nom, 80), n: items.length + completes.length, ids: items.map((x) => x.id), couts, numeros, ...(neufs.length ? { neufs } : {}), ...(completes.length ? { completes } : {}) };
  return { items, couts, numeros, neufs, completes, journal };
}

// (24 déc.) Poser les prix d'achat « à compléter » sur les fiches RELUES au moment d'écrire : seulement là où le prix est
// TOUJOURS vide (sur la fiche ET au N°) — une saisie arrivée entre l'aperçu et le clic gagne. Rend les nouvelles valeurs
// et la liste de ce qui a vraiment été posé (le journal de l'import, pour « Annuler »).
export function poserCompletes(completes, { fiches = {}, couts = {}, importId = '' } = {}) {
  const F = { ...(fiches || {}) }, C = { ...(couts || {}) }, poses = [];
  const vide = (v) => v == null || String(v).trim() === '';
  for (const c of Array.isArray(completes) ? completes : []) {
    const f = c && F[c.cle];
    if (!f || typeof f !== 'object' || !c.buyPrice) continue;
    const n = String(f.numero == null ? '' : f.numero).trim();
    if (!vide(f.buyPrice) || (n && !vide(C[n]))) continue;
    F[c.cle] = { ...f, buyPrice: String(c.buyPrice), buyPriceSource: SOURCE_IMPORT, buyPriceImportId: importId };
    if (n) C[n] = String(c.buyPrice);
    poses.push({ cle: String(c.cle), numero: n, buyPrice: String(c.buyPrice) });
  }
  return { fiches: F, couts: C, poses };
}
// « Annuler » : retire un prix posé par CET import seulement s'il vaut encore ce que l'import a posé.
export function retirerCompletes(poses, { fiches = {}, couts = {}, importId = '' } = {}) {
  const F = { ...(fiches || {}) }, C = { ...(couts || {}) };
  let n = 0;
  for (const p of Array.isArray(poses) ? poses : []) {
    const f = p && F[p.cle];
    if (!f || f.buyPriceSource !== SOURCE_IMPORT || f.buyPriceImportId !== importId || String(f.buyPrice) !== String(p.buyPrice)) continue;
    const { buyPrice, buyPriceSource, buyPriceImportId, ...reste } = f;   // eslint-disable-line no-unused-vars
    F[p.cle] = reste; n++;
    if (p.numero && C[p.numero] === p.buyPrice) delete C[p.numero];
  }
  return { fiches: F, couts: C, retires: n };
}

// ── Annuler un import : tout ce qu'il a créé, rien d'autre ────────────────────
// Rend les nouvelles valeurs des clés touchées. Un coût posé par l'import n'est
// retiré que s'il vaut ENCORE ce que l'import a posé (une correction de sa main
// reste). Les N° restent dans le pool (append-only, jamais redonnés).
export function annulerImport(imp, { stock = [], ventes = [], couts = {}, imports = [] } = {}) {
  if (!imp || !imp.id) return null;
  const ids = new Set(Array.isArray(imp.ids) ? imp.ids : []);
  const garde = (x) => !(x && (x.importId === imp.id || ids.has(x.id)));
  const nCouts = { ...(couts || {}) };
  let coutsRetires = 0;
  for (const [n, p] of Object.entries(imp.couts || {})) if (nCouts[n] === p) { delete nCouts[n]; coutsRetires++; }
  const s = (Array.isArray(stock) ? stock : []).filter(garde), v = (Array.isArray(ventes) ? ventes : []).filter(garde);
  return {
    stock: s, ventes: v, couts: nCouts, coutsRetires,
    imports: (Array.isArray(imports) ? imports : []).filter((x) => x && x.id !== imp.id),
    retires: (Array.isArray(stock) ? stock.length : 0) - s.length + (Array.isArray(ventes) ? ventes.length : 0) - v.length,
  };
}

// ── Proposer une annonce (jamais relier) ──────────────────────────────────────
// La ressemblance PROPOSE ; c'est son clic qui relie (§5). Une annonce n'est
// proposée que si elle n'a pas de N°, que la marque est la même quand les deux
// la disent, et qu'au moins un mot de MODÈLE est commun (pas une taille, une
// couleur, un mot vide). `marqueDe(titre)` ⇒ marque | ''.
const VIDES = new Set(['les', 'des', 'une', 'pour', 'avec', 'sans', 'sur', 'dans', 'neuf', 'neuve', 'neufs', 'tres', 'bon', 'bonne', 'etat', 'taille', 'pointure', 'paire', 'homme', 'femme', 'enfant', 'mixte', 'noir', 'noire', 'blanc', 'blanche', 'gris', 'grise', 'rouge', 'bleu', 'bleue', 'vert', 'verte', 'rose', 'beige', 'marron', 'jaune', 'orange', 'violet', 'black', 'white', 'grey', 'red', 'blue', 'green', 'pink', 'and', 'the', 'new', 'size', 'eur', 'taille', 'vintage', 'lot']);
export const motsModele = (t) => new Set(net(t).split(' ').filter((m) => m.length >= 3 && !VIDES.has(m) && !/^\d{1,2}([.,]5)?$/.test(m)));
export function propositionAnnonce(item, annonces, { marqueDe = () => '', dejaProposees = null } = {}) {
  if (!item || !item.titre) return null;
  const mi = motsModele(item.titre); if (!mi.size) return null;
  const bi = String(marqueDe(item.titre) || '').toLowerCase();
  let best = null, score = 0;
  for (const a of Array.isArray(annonces) ? annonces : []) {
    if (!a || !a.id || a.numero || (dejaProposees && dejaProposees.has(String(a.id)))) continue;
    const ba = String(marqueDe(a.titre) || '').toLowerCase();
    if (bi && ba && bi !== ba) continue;
    const ma = motsModele(a.titre);
    let commun = 0; for (const m of mi) if (ma.has(m) && m !== bi) commun++;
    if (!commun) continue;
    if (commun > score) { score = commun; best = a; }
  }
  return best ? { annonce: best, mots: score } : null;
}
