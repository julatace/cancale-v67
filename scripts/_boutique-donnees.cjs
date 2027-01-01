// ════════════════════════════════════════════════════════════════════════════
//  LA BOUTIQUE INVENTÉE DES IMAGES DU CHROME WEB STORE (1er janv. 2027) — rien de réel (§2.3, dépôt public)
//  Un compte « boutique.demo », ses articles dont la photo est LIBRE (public/exemple/CREDITS.md : CC0, domaine public,
//  Unsplash, Pexels) et le titre celui de sa photo. Les lignes ont la forme de la vraie base ; c'est le vrai fond de
//  l'extension (`scripts/bancs/_pont-panneau.cjs`) qui les lit et le vrai panneau qui les montre.
//  Un écran vide ou un « — » n'a rien à faire sur une vitrine : ici tout est su (prix d'achat, N°, bordereaux, favoris).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const RACINE = path.join(__dirname, '..');
const MIN = 60000, H = 3600000, J = 86400000, UID = '111', NOM = 'boutique.demo';
const iso = (t) => new Date(t).toISOString();
// Le titre suit la langue de la fiche : un vendeur écrit ses annonces dans SA langue, et la photo montre la même chose.
const COULEURS = {
  blanche: ['blanche', 'white', 'blanca', 'bianca', 'weiß'], grise: ['grise', 'grey', 'gris', 'grigia', 'grau'], rouge: ['rouge', 'red', 'roja', 'rossa', 'rot'],
  'noire et blanche': ['noire et blanche', 'black and white', 'negra y blanca', 'nera e bianca', 'schwarz-weiß'], noire: ['noire', 'black', 'negra', 'nera', 'schwarz'],
  'blanche et bordeaux': ['blanche et bordeaux', 'white and burgundy', 'blanca y burdeos', 'bianca e bordeaux', 'weiß-bordeaux'], 'grise et bleue': ['grise et bleue', 'grey and blue', 'gris y azul', 'grigia e blu', 'grau-blau'],
  bleue: ['bleue', 'blue', 'azul', 'blu', 'blau'], argent: ['argent', 'silver', 'plata', 'argento', 'silber'], 'marron et verte': ['marron et verte', 'brown and green', 'marrón y verde', 'marrone e verde', 'braun-grün'],
  'blanche et rouge': ['blanche et rouge', 'white and red', 'blanca y roja', 'bianca e rossa', 'weiß-rot'], 'rose et grise': ['rose et grise', 'pink and grey', 'rosa y gris', 'rosa e grigia', 'rosa-grau'],
  'bleu marine': ['bleu marine', 'navy', 'azul marino', 'blu navy', 'marineblau'], marron: ['marron', 'brown', 'marrón', 'marrone', 'braun'],
};
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
function catalogue(langue) {
  const src = fs.readFileSync(path.join(RACINE, 'src', 'exemplePhotos.js'), 'utf8');
  const L = [...src.matchAll(/\{ fichier: '([^']+)', marque: '([^']+)', modele: '([^']+)', couleur: '([^']+)' \}/g)].map((m) => ({ fichier: m[1], marque: m[2], modele: m[3], couleur: m[4] }));
  const k = Math.max(0, LANGUES.indexOf(langue));
  // Les plus belles photos d'abord ; celles qui sont ternes ou sombres ne sont pas montrées.
  const ORDRE = ['samba-og', 'sl-72-og', '550', 'sl-72-rs', 'dunk-low', 'handball', 'vomero', 'cortez', '574', 'suede', '1906r', 'tailwind', 'campus', '480', 'terminator', 'nmd', 'max-90', 'forum'];
  const rang = (x) => ORDRE.findIndex((m) => x.fichier.includes(m));
  return L.filter((x) => COULEURS[x.couleur] && rang(x) >= 0).sort((a, b) => rang(a) - rang(b)).map((x, i) => Object.assign(x, { taille: String(38 + (i * 5) % 8), titre: `${x.marque} ${x.modele} ${COULEURS[x.couleur][k]} ${38 + (i * 5) % 8}`, prix: [80, 90, 120, 70, 110, 60, 130, 70, 80, 50, 100, 80, 90, 70, 80, 90, 100, 60][i % 18] }));
}
// Les photos, servies à la place du serveur d'images du site : a<k> = l'article n° k du catalogue.
const photo = (k) => `https://images1.vinted.net/banc/p${k}.jpg`;
const octets = (C, url) => { const m = /\/banc\/p(\d+)\.jpg/.exec(url); const x = m && C[Number(m[1])]; return x ? fs.readFileSync(path.join(RACINE, 'public', 'exemple', x.fichier + '-400.webp')) : null; };

// Les ventes : [article, heures écoulées, état, transporteur] — a : à expédier, r : en route, f : finalisée.
const VENTES = [[1, 0.4, 'a', 'mondialrelay'], [4, 2.1, 'a', 'vinted'], [6, 4.3, 'a', 'chronopost'], [3, 7.2, 'r', 'mondialrelay'], [0, 21, 'r', 'vinted'], [7, 25, 'r', 'mondialrelay'], [9, 31, 'r', 'dpd'], [2, 46, 'f', 'mondialrelay'], [12, 50, 'f', 'vinted'], [10, 53, 'f', 'colissimo'], [16, 72, 'f', 'mondialrelay'],
  [14, 77, 'f', 'relaiscolis'], [5, 95, 'f', 'mondialrelay'], [11, 100, 'f', 'vinted'], [8, 103, 'f', 'chronopost'], [13, 119, 'f', 'mondialrelay'], [15, 124, 'f', 'colissimo'], [17, 142, 'f', 'vinted'], [6, 190, 'f', 'mondialrelay'], [1, 240, 'f', 'dpd'], [3, 290, 'f', 'mondialrelay'], [9, 340, 'f', 'vinted'], [0, 410, 'f', 'colissimo'], [7, 500, 'f', 'mondialrelay'], [4, 600, 'f', 'chronopost']];
const TXT = { a: 'Le paiement a été validé. Envoie le colis avant le ', r: 'Colis en route', f: 'La commande est finalisée.' };
// Le site écrit à chacun dans sa langue : la phrase sous une vente à expédier suit celle de la fiche.
const PAYE = { fr: TXT.a, en: 'Payment confirmed. Send the parcel before ', es: 'Pago confirmado. Envía el paquete antes del ', it: 'Pagamento confermato. Spedisci il pacco entro il ', de: 'Zahlung bestätigt. Paket versenden bis zum ' };
const ETAT = { a: 'needs_action', r: 'waiting', f: 'completed' };
// « .demo » : au premier coup d'œil, personne (un pseudo plausible serait peut-être celui de quelqu'un).
const PSEUDOS = ['lena.demo', 'hugo.demo', 'camille.demo', 'nora.demo', 'theo.demo', 'ines.demo', 'maxime.demo', 'jade.demo', 'sacha.demo', 'lou.demo'];

function lignes(T0, langue = 'fr') {
  const C = catalogue(langue), k = (x) => `harvest_${UID}_${x}`;
  const items = C.map((a, i) => ({ id: 111000 + i, title: a.titre, price: { amount: a.prix + '.0', currency_code: 'EUR' }, created_at_ts: Math.floor((T0 - (i * 2 + 0.25) * J) / 1000), favourite_count: [34, 41, 27, 38, 46, 22, 31, 19, 24, 16, 29, 14, 21, 18, 12, 25, 17, 11][i % 18], view_count: [412, 538, 365, 471, 604, 298, 433, 251, 320, 214, 388, 190, 276, 243, 168, 347, 229, 152][i % 18],
    is_closed: false, is_hidden: false, is_draft: false, is_reserved: false, brand_title: a.marque, size_title: a.taille, status: 'Très bon état', photo: { url: photo(i) }, photos: [{ url: photo(i) }] }));
  const ventes = VENTES.map(([a, h, e], i) => ({ transaction_id: 11100000 + i, conversation_id: 5011100005 + i, title: C[a].titre, price: { amount: C[a].prix + '.0', currency_code: 'EUR' }, item_id: 111100 + i, date: iso(T0 - h * H), photo: { url: photo(a) },
    status: (e === 'a' ? PAYE[langue] : TXT[e]) + (e === 'a' ? new Date(T0 + 4 * J).toLocaleDateString('fr-FR') : ''), transaction_user_status: ETAT[e] }));
  const nums = {}, achat = {};
  items.forEach((x, i) => { nums[x.id] = { numero: String(226 + i), accountId: UID, min: Math.round(C[i].prix * 0.8), buyPrice: String(Math.round(C[i].prix * 0.42)) }; achat[226 + i] = Math.round(C[i].prix * 0.42); });
  ventes.forEach((x, i) => { const a = VENTES[i][0]; nums[x.item_id] = { numero: String(225 - i), accountId: UID, buyPrice: String(Math.round(C[a].prix * 0.42)) }; achat[225 - i] = Math.round(C[a].prix * 0.42); });
  // Un article vendu reste dans le dressing, fermé et « vendu », avec SON prix d'achat : c'est de là que vient le bénéfice.
  const vendus = ventes.map((x, i) => { const a = C[VENTES[i][0]]; return { id: x.item_id, title: x.title, price: x.price, created_at_ts: Math.floor((Date.parse(x.date) - 6 * J) / 1000), favourite_count: 9 + (i * 7) % 20, view_count: 120 + (i * 53) % 200, is_closed: true, item_closing_action: 'sold', is_hidden: false, is_draft: false, is_reserved: false, brand_title: a.marque, size_title: a.taille, photo: x.photo, photos: [x.photo] }; });
  const notifs = PSEUDOS.slice(0, 4).map((p, i) => ({ id: 'n' + i, user_id: 900 + i, body: `${p} a ajouté ton article à ses favoris.`, link: `/items/${111000 + [1, 0, 3, 4, 2, 6, 7, 5, 9, 12][i]}/conversation/new?from_notification=true`, created_at: iso(T0 - (i * 23 + 4) * MIN) }));
  const M = { fr: ['Bonjour, elle est toujours disponible ?', 'Parfait, je la prends !', 'Merci, bien reçue !', 'Vous l’envoyez aujourd’hui ?', 'Elle est superbe, merci'], en: ['Hi, is it still available?', 'Perfect, I’ll take it!', 'Thanks, it arrived!', 'Can you send it today?', 'They look great, thank you'],
    es: ['Hola, ¿sigue disponible?', '¡Perfecto, me la quedo!', '¡Gracias, ya me llegó!', '¿La envías hoy?', 'Es preciosa, gracias'], it: ['Ciao, è ancora disponibile?', 'Perfetto, la prendo!', 'Grazie, arrivata!', 'La spedisci oggi?', 'È bellissima, grazie'],
    de: ['Hallo, ist er noch da?', 'Perfekt, ich nehme ihn!', 'Danke, ist angekommen!', 'Schickst du ihn heute ab?', 'Der ist super, danke'] }[langue];
  const convs = PSEUDOS.slice(0, 7).map((p, i) => ({ id: 60000 + i, description: M[i % 5], unread: i < 2, updated_at: iso(T0 - (i * 2.3 + 0.2) * H), opposite_user: { id: 900 + i, login: p, photo: null }, item_photos: [{ url: photo([1, 0, 3, 4, 2, 6, 7][i]) }], item_count: 1 }));
  const L = {
    main: { vinted_annonce_numeros: nums, vinted_buyprice_by_num: achat, vrm_langue: langue },
    vinted_listing_dates: {},
    [k('listings')]: { type: 'listings', capturedAt: iso(T0 - 4 * MIN), nItems: items.length + vendus.length, domain: 'www.vinted.fr', payload: { items: items.concat(vendus), pagination: { total_entries: items.length + vendus.length } } },
    [k('orders_sold')]: { type: 'orders_sold', capturedAt: iso(T0 - 2 * MIN), nItems: ventes.length, payload: { my_orders: ventes } },
    [k('inbox')]: { type: 'inbox', capturedAt: iso(T0 - 2 * MIN), nItems: convs.length, payload: { conversations: convs } },
    [k('notifications')]: { type: 'notifications', capturedAt: iso(T0 - 2 * MIN), domain: 'www.vinted.fr', payload: { notifications: notifs } },
    [k('billing')]: { type: 'billing', capturedAt: iso(T0 - 2 * MIN), payload: { balance: { amount: '412.5', currency_code: 'EUR' }, pending_balance: { amount: '356.0', currency_code: 'EUR' } } },
  };
  // Le transporteur : l'e-mail du bordereau de CETTE vente porte son n° de suivi, le suivi du transporteur dit qui c'est.
  for (const [i, v] of ventes.entries()) { const a = VENTES[i][2] === 'a', c = VENTES[i][3];
    // À expédier : rien chez le transporteur encore, il se lit à la FORME du n° (`transpParForme`), comme dans la vraie vie.
    const suivi = !a ? 'DEMO' + (70010000 + i * 137) : c === 'vinted' ? 'VGS' + (1000000000000 + i * 7) : c === 'chronopost' ? `XW${100000000 + i * 7}TS` : String(10000000 + i * 7), tx = String(v.transaction_id), quand = iso(Date.parse(v.date) + H);
    L['email_bord_' + tx] = { transaction: tx, suivi, uid: UID, receivedAt: quand }; if (!a) L['email_track_' + tx] = { suivi, carrier: VENTES[i][3], status: VENTES[i][2] === 'r' ? 'transit' : 'delivered', receivedAt: quand }; }
  for (const [i, v] of ventes.entries()) if (VENTES[i][2] === 'a') L[k('label_' + v.transaction_id)] = { uid: UID, tx: String(v.transaction_id), _pdf: true };
  return { lignes: L, items: items.concat(vendus), enVente: items, ventes, notifs, C };
}
module.exports = { lignes, catalogue, octets, photo, PSEUDOS, UID, NOM, MIN, H, J };
