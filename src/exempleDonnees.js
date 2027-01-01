// ── LES DONNÉES DU MODE EXEMPLE (6 nov.) ─────────────────────────────────────
// ⚠️ TOUT EST INVENTÉ (§2.3, dépôt public). C'est le jeu du banc « nouveau
//    vendeur » (scripts/bancs/nouveau-vendeur.cjs, 2 nov.) : deux comptes Vinted
//    fictifs, douze annonces, des ventes (dont une à expédier avec son
//    bordereau), un achat au relais avec son code, deux achats en route, un
//    compte Leboncoin. Aucun pseudo, nom, adresse ni identifiant réel : les
//    logins sont des libellés (« vendeuse_a »), le relais est une adresse
//    générique, les numéros de transaction sont hors de la plage de Vinted.
// ⚠️ Ces lignes ne vivent qu'EN MÉMOIRE dans la page (src/modeExemple.js) :
//    elles ne sont jamais écrites dans la base, ni dans le stockage de
//    l'appareil. Quitter le mode exemple = recharger la page = tout disparaît.
// JS pur, sans React : le banc l'importe aussi.
// (14 nov.) Les PHOTOS : une vraie photo sous licence libre par paire
//    (src/exemplePhotos.js, crédits dans public/exemple/CREDITS.md). Chaque paire
//    d'exemple a un numéro `k` fixe (annonces 0-11, ventes 12-15, achats 16-18) :
//    la même paire garde la même photo partout (annonce, vente, colis, bordereau),
//    et son titre (marque, modèle, couleur) est tiré de CE QUE MONTRE la photo.
//    Sans photo propre (liste vide, ou plus de paires que de photos), le titre et
//    la vignette neutre d'avant restent — jamais une photo prêtée à deux paires.
// (14 nov.) Les lieux sont MANIFESTEMENT inventés (« Relais Exemple, rue
//    Imaginaire ») : un vendeur a cru que « Le Fournil, Rennes » était SON colis.
import { photoDeLaPaire, descriptionDeLaPaire } from './exemplePhotos.js';

import { UID_EXEMPLE, EMAIL_EXEMPLE } from './exempleIdentite.js';
// (23 déc., design-partout — coordinateur : « le mode exemple montre encore Leboncoin et Vestiaire ») L'exemple est ce que voit
// un PROSPECT : il ne montre que les sites OUVERTS au public (api/_lib/plateformes-ouvertes.js, la seule règle) — un site
// « Bientôt » n'y a ni compte, ni annonce, ni vente (sinon Mes comptes, Brancher VRM, « Où je vends ? » et Premiers pas le
// présentaient comme disponible). Le jour où un site ouvre, ses lignes d'exemple reviennent seules.
import { plateformesBientot } from '../api/_lib/plateformes-ouvertes.js';
const PREFIXE_SITE = { leboncoin: 'lbc_', vestiaire: 'vc_', ebay: 'ebay_' };
// Les statuts tels que Vinted les écrit : les règles de l'app les lisent mot pour mot (jamais traduits, jamais recopiés ailleurs).
export const ST_BORDEREAU = 'Bordereau envoyé au vendeur', ST_ROUTE = "Colis en cours d'acheminement";
export const RELAIS_ST = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
export const ligneDUnSiteFerme = (id, fermes = plateformesBientot({ proprietaire: false })) => fermes.some((s) => PREFIXE_SITE[s] && String(id).startsWith(PREFIXE_SITE[s]));
export { UID_EXEMPLE, EMAIL_EXEMPLE };
// Les marques qu'un banc cherche pour dire « ceci vient de l'exemple » : elles
// ne doivent JAMAIS apparaître dans la vraie base ni dans le stockage réel.
export const TRACES_EXEMPLE = ['vendeuse_a', 'vendeuse_b', 'mme.martin', EMAIL_EXEMPLE];
// (14 nov.) Le point relais d'exemple : un nom et une rue INVENTÉS (aucun commerce
// réel) ; (5 déc.) la ville aussi est inventée (« Villexemple », code postal hors de toute commune) : rien de vrai sur une
// image publique.
export const LIEU_EXEMPLE = ['Relais Exemple', '12 rue de l’Exemple', '99999 Villexemple'];

// (11 nov., page d'accueil publique) `catalogue` : une liste [titre, marque,
// taille] MÉLANGÉE (vêtements, sacs, chaussures…) que scripts/accueil-captures.cjs
// pose dans la page (`window.__vrmExempleCatalogue`, jamais dans l'app livrée :
// le fichier d'entrée a un budget) pour des captures qui parlent à tout
// revendeur. Sans elle, le jeu est EXACTEMENT celui d'avant (les bancs qui s'y
// appuient ne voient rien changer). Tout reste inventé.
export function jeuExemple(now = Date.now(), { catalogue = null, origine = '' } = {}) {
  const varie = Array.isArray(catalogue) && catalogue.length > 0 && catalogue.every((x) => Array.isArray(x) && x.every((v) => typeof v === 'string'));
  const article = (i) => { const [m, b, t] = catalogue[i % catalogue.length]; return { titre: `${m}${t ? ` taille ${t}` : ''}`, marque: b, taille: t || 'Taille unique' }; };
  const iso = (j) => new Date(now - j * 86400000).toISOString();
  const ts = (j) => Math.floor((now - j * 86400000) / 1000);
  const MARQUES = ['Nike', 'Adidas', 'New Balance', 'Asics', 'Salomon'];
  const MODELES = ['Air Max 90 blanche', 'Samba OG noire', '550 crème', 'Gel-1130 argent', 'XT-6 grise', 'Dunk Low panda'];
  // La paire n° k : sa photo (ou null) et son titre tiré de la photo (ou celui d'avant).
  const photo = (k) => (varie ? null : photoDeLaPaire(k, origine));
  const vu = (k) => (photo(k) ? descriptionDeLaPaire(k) : null);   // le titre suit la photo, seulement quand elle est là
  const titreVu = (k, taille, avant) => { const d = vu(k); return d ? `${d.marque} ${d.modele} ${d.couleur} taille ${taille}` : avant; };
  const kAnnonce = (i) => (i < 10 ? i : i - 2);   // A1 : 0-7, A2 (10-13) : 8-11
  const annonce = (i) => ({ id: 51000 + i, title: varie ? article(i).titre : titreVu(kAnnonce(i), 38 + (i % 7), `${MARQUES[i % 5]} ${MODELES[i % 6]} taille ${38 + (i % 7)}`), price: { amount: String(45 + i * 5) + '.0', currency_code: 'EUR' }, is_closed: false, is_draft: false, is_hidden: false, photo: photo(kAnnonce(i)), brand_title: varie ? article(i).marque : (vu(kAnnonce(i)) ? vu(kAnnonce(i)).marque : MARQUES[i % 5]), size_title: varie ? article(i).taille : String(38 + (i % 7)), status: i % 3 ? 'Très bon état' : 'Bon état', view_count: 12 + i * 7, favourite_count: i % 4, created_at_ts: ts(1 + i * 3) });
  const A1 = Array.from({ length: 8 }, (_, i) => annonce(i));
  const A2 = Array.from({ length: 4 }, (_, i) => annonce(10 + i));
  const kVente = (i) => 12 + (i === 5 ? 3 : i);   // ventes 0, 1, 2, 5 : 12-15
  const vente = (i, statut, tus, jours) => ({ transaction_id: 62000 + i, title: varie ? article(i + 4).titre : titreVu(kVente(i), 40 + (i % 4), `${MARQUES[(i + 1) % 5]} ${MODELES[(i + 2) % 6]} taille ${40 + (i % 4)}`), price: { amount: String(60 + i * 4), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: iso(jours), photo: photo(kVente(i)) });
  const V1 = [vente(0, ST_BORDEREAU, 'needs_action', 0.3), vente(1, ST_ROUTE, 'waiting', 2), vente(2, 'Commande finalisée', 'completed', 6)];
  const V2 = [vente(5, 'Commande finalisée', 'completed', 9)];
  const achat = (i, statut, tus, jours) => ({ transaction_id: 73000 + i, conversation_id: 84000 + i, title: varie ? article(i + 8).titre : titreVu(16 + i, 41 + (i % 3), `${MARQUES[(i + 3) % 5]} ${MODELES[(i + 4) % 6]} taille ${41 + (i % 3)}`), price: { amount: String(35 + i * 6), currency_code: 'EUR' }, status: statut, transaction_user_status: tus, date: iso(jours), photo: photo(16 + i) });
  const B1 = [achat(0, RELAIS_ST, 'needs_action', 4), achat(1, 'Le vendeur a expédié la commande', 'waiting', 2), achat(2, 'Le vendeur a expédié la commande', 'waiting', 1)];
  const conv = (id, login, desc, unread, h) => ({ id, unread, updated_at: iso(h / 24), description: desc, opposite_user: { id: 5000 + id, login } });
  const vue = { at: iso(0) };
  // (20 nov., écrans natifs) Les colonnes « Prix mini » et « Acheté » des tableaux et les « Faits » de la fiche : chaque
  // annonce numérotée a un prix d'achat INVENTÉ (≈ 45 % du prix) ; six sur neuf ont un prix mini (le prix − 5 €), les
  // autres montrent « — », la porte de « Compléter ». Rien n'est écrit ailleurs qu'en mémoire (src/modeExemple.js).
  const ficheExemple = (a, i) => {
    const prix = Math.round(Number((a.price && a.price.amount) || 0));
    const f = { numero: String(i + 1) };
    if (prix > 0) f.buyPrice = String(Math.round(prix * 0.45));
    if (prix > 10 && i % 3 !== 2) f.min = String(prix - 5);
    return f;
  };
  // (1er déc.) Les fiches des deux paires vendues et finalisées (leur annonce n'est plus en ligne) : N° et prix d'achat
  // INVENTÉS (≈ 45 % du prix, comme les autres), pour que le bénéfice et la déclaration ne manquent de rien.
  const VENDUES = { 51092: { numero: '12', buyPrice: String(Math.round(Number(V1[2].price.amount) * 0.45)) }, 51095: { numero: '13', buyPrice: String(Math.round(Number(V2[0].price.amount) * 0.45)) } };
  const lignes = [
    // (1er déc., accueil-public : « refais l'image de la compta ») Le statut de l'exemple : micro-entrepreneur, pour que
    // « Déclarer » montre l'URSSAF calculée (inventé, comme le reste).
    { id: 'main', data: { vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vrm_bienvenue_vue: vue, vrm_visite_vue: vue, vinted_annonce_numeros: { ...Object.fromEntries([...A1, ...A2].slice(0, varie ? 12 : 9).map((a, i) => [a.id, ficheExemple(a, i)])), ...VENDUES } } },
    { id: 'harvest_111_listings', data: { capturedAt: iso(0.01), payload: { items: A1 } } },
    { id: 'harvest_222_listings', data: { capturedAt: iso(0.02), payload: { items: A2 } } },
    { id: 'harvest_111_orders_sold', data: { capturedAt: iso(0.01), payload: { my_orders: V1 } } },
    { id: 'harvest_222_orders_sold', data: { capturedAt: iso(0.02), payload: { my_orders: V2 } } },
    { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(0.01), payload: { my_orders: B1 } } },
    { id: 'harvest_111_inbox', data: { capturedAt: iso(0.01), payload: { conversations: [conv(301, 'mme.martin', 'Vous feriez 50\u00a0€ ?', true, 3), conv(302, 'm.dupont', 'Merci, bien reçu !', false, 30)] } } },
    { id: 'harvest_222_inbox', data: { capturedAt: iso(0.02), payload: { conversations: [varie ? conv(401, 'acheteur_3', 'Toujours disponible en M ?', true, 6) : conv(401, 'acheteur_2', 'Toujours disponible en 42 ?', true, 6)] } } },
    { id: 'email_bord_62000', data: { transaction: '62000', filename: 'bordereau-62000.pdf', pdfB64: 'JVBERi0x', modele: V1[0].title, account: 'vendeuse_a', receivedAt: iso(0.2), dateLimite: new Date(now + 3 * 86400000).toLocaleDateString('fr-FR') + ' 10 h 00', type: 'vinted' } },
    { id: 'panel_colis_relais', data: { 73000: { code: 'K48291', lieu: LIEU_EXEMPLE.join(', ') + ', France', at: iso(0.5) } } },
    { id: 'email_track_mondialrelay_40817263', data: { carrier: 'mondialrelay', status: 'disponible', suivi: '40817263', code: '582913', lieu: LIEU_EXEMPLE.join('\n'), subject: 'Votre colis est disponible', receivedAt: iso(1), arriveLe: iso(1), dateLimite: new Date(now + 5 * 86400000).toISOString() } },
    // (1er déc., accueil-public : « refais l'image de la compta ») Le DÉTAIL des deux ventes finalisées, comme l'extension le
    // range (`harvest_{uid}_txn_{tx}`) : statut 450 « Commande finalisée » et sa date = le VERSEMENT (la source 1 de
    // `datesDeVersement`, src/App.jsx), trois jours après la vente ; et l'annonce vendue (`item_id`), qui relie la vente à
    // SA fiche (N°, prix d'achat inventé, plus bas) par identité. Sans eux, l'exemple disait « dates en lecture ».
    { id: 'harvest_111_txn_62002', data: { capturedAt: iso(0.01), payload: { transaction: { id: 62002, item_id: 51092, status: 450, status_title: 'Commande finalisée', status_updated_at: iso(3) } } } },
    { id: 'harvest_222_txn_62005', data: { capturedAt: iso(0.02), payload: { transaction: { id: 62005, item_id: 51095, status: 450, status_title: 'Commande finalisée', status_updated_at: iso(5) } } } },
    // (12 déc., premier-contact) La FORME que l'extension range (`main` = disponible, `escrow` = en attente, background.js
    // `estPorteMonnaie`) : `user_balance` n'est lu par personne — l'exemple montrait « — » en attente et disponible.
    { id: 'harvest_111_billing', data: { capturedAt: iso(0.01), payload: { main: { amount: '64.0', currency_code: 'EUR' }, escrow: { amount: '120.0', currency_code: 'EUR' } } } },
    // (28 déc., fiche du Chrome Web Store : « l'extension montrée connectée ») La PRÉSENCE d'une extension INVENTÉE, comme
    // l'extension la publie (`presence_{appareil}`, src/aDistance.js `adistPresence`) : un ordinateur d'exemple qui porte les deux
    // comptes d'exemple, vu il y a 20 s À CHAQUE LECTURE (un accesseur : l'exemple ouvert une heure ne la dit jamais « éteinte »).
    // Rien ne sort pour autant : une commande déposée reste dans la mémoire de la page (src/modeExemple.js). Sans elle, le voyant
    // disait « Extension pas reliée · jamais vue ici » sur un exemple où tout le reste est branché.
    { id: 'presence_e0e0e0e0e0e0e0e0', data: { get atMs() { return Date.now() - 20000; }, ver: '', appareil: { nav: 'chrome', systeme: 'mac' },
      comptes: [{ site: 'vinted', id: '111', nom: 'vendeuse_a' }, { site: 'vinted', id: '222', nom: 'vendeuse_b' }] } },
    { id: 'lbc_accounts', data: { accounts: { lbcA: { id: 'lbcA', name: 'Ma boutique', sessionAt: iso(1) } } } },
    { id: 'lbc_listings', data: { items: { 3100000001: { id: '3100000001', ref: '2', customRef: 'VRM-2', subject: varie ? article(2).titre : titreVu(kAnnonce(1), 39, 'Adidas Samba OG noire taille 39').replace(/ taille (\d+)$/, ' T$1'), photo: photo(kAnnonce(1)),   /* le N° 2 = l'annonce 1 : la même paire, la même photo */ status: 'active', account: 'lbcA', seenAt: iso(0.5), price: 55 },
      // (5 déc.) L'annonce de la vente Leboncoin à envoyer (LBCEX1, plus bas) : son N° 16 (src/etatAnnonceLeboncoin.js la dit vendue).
      3100000002: { id: '3100000002', ref: '16', customRef: 'VRM-16', subject: varie ? article(3).titre : titreVu(19, 41, 'New Balance 550 blanche taille 41').replace(/ taille (\d+)$/, ' T$1'), photo: photo(19), status: 'active', account: 'lbcA', seenAt: iso(0.5), price: 65 } } } },
    // (5 déc., accueil-gris : « Ventes avec la rangée des plateformes ») Une vente Leboncoin et une vente Vestiaire À ENVOYER,
    // inventées (formes prouvées par scripts/bancs/selection-bordereaux.cjs) : Ventes montre « Toutes · Vinted · Leboncoin ·
    // Vestiaire ». Paires n° 19 et 20 (leur photo de public/exemple), aucune adresse inventée d'un site (sans bordereau :
    // la ligne propose de le générer).
    { id: 'lbc_ventes', data: { ventes: { LBCEX1: { txId: 'LBCEX1', itemId: '3100000002', isSeller: true, account: 'lbcA', title: varie ? article(3).titre : titreVu(19, 41, 'New Balance 550 blanche taille 41'), price: 6500, images: photo(19) ? [photo(19).url] : [], deliveryMethod: 'mondial_relay', stepLabel: 'Colis à envoyer', stepStatus: 'validation', parcelColor: 'pending', parcelStatus: 'waiting', dateVente: iso(0.4), at: iso(0.4) } } } },
    { id: 'vc_ventes', data: { lectures: { 'a-expedier': { at: iso(0.02), complet: true }, ventes: { at: iso(0.02) } }, ventes: { VCEX1: { productId: '71000020', ref: '15', aExpedier: true, limite: new Date(now + 4 * 86400000).toISOString(), date: iso(0.6), titre: varie ? article(5).titre : titreVu(20, 42, 'Nike Air Max 90 blanche taille 42'), photo: photo(20) ? photo(20).url : null, etat: 'ACTION_NEEDED', montant: { valeur: 85, devise: 'EUR', cle: 'sellerEarning' }, transporteur: 'Chronopost', etiquette: false } } } },
    { id: 'vc_listings', data: { liens: {} } },
  ].filter((l) => !ligneDUnSiteFerme(l.id)).map((l) => ({ ...l, owner: UID_EXEMPLE, updated_at: iso(0), created_at: iso(30) }));
  const comptes = [
    { id: 1, vinted_user_id: '111', login: 'vendeuse_a', domain: 'www.vinted.fr', owner: UID_EXEMPLE, updated_at: iso(0), created_at: iso(30) },
    { id: 2, vinted_user_id: '222', login: 'vendeuse_b', domain: 'www.vinted.fr', owner: UID_EXEMPLE, updated_at: iso(0), created_at: iso(20) },
  ];
  return { lignes, comptes };
}
