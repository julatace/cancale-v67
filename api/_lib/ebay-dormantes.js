// ════════════════════════════════════════════════════════════════════════════
//  eBAY › QUI DORMENT ET MODIFIER PLUSIEURS, CÔTÉ SERVEUR (9 déc. 2026, lot ebay-dormantes-groupe)
// ════════════════════════════════════════════════════════════════════════════
// Les règles : src/ebay/dormantesGroupe.js (PURES, la même source pour l'écran et ici). La route `api/ebay.js`
// (aucune 13e fonction) : actions `dormantes` (lecture), `recreer` (UNE annonce, SON toucher, confirmé),
// `groupelire` (lecture d'UNE annonce pour l'aperçu), `groupe` (UNE annonce, SON toucher, confirmé).
// L'écran les appelle UNE ANNONCE À LA FOIS : une erreur n'arrête pas les autres, chacune a son résultat.
//
// CE QUI NE CHANGE JAMAIS (tenu par scripts/audit-ebay-dormantes-groupe.cjs, faux eBay, mutations) :
//   · rien sans `confirme: true` (vérifié ICI, avant eBay) ; aucun automatisme ;
//   · L'IDENTITÉ = le SKU `VRM-{n°}` lu chez eBay (numérotation 013) — jamais un titre ; recréer exige que ce N° soit
//     celui qu'il a vu, et la nouvelle annonce RELUE doit porter le même SKU ;
//   · RECRÉER = EndFixedPriceItem puis RelistFixedPriceItem avec l'IDENTIFIANT SEUL (`xmlRelance`) : eBay recopie
//     l'annonce, prix, photos, livraison gérée par eBay, SKU. §2.8 : aucun champ de livraison n'est jamais envoyé,
//     une annonce en livraison gratuite est refusée (`jugerRelance`) ;
//   · MARQUÉ AVANT : une recréation est notée « en cours » au journal AVANT la fin d'annonce (note ratée ⇒ rien) ;
//     « en cours » ou « incertain » de moins de 24 h ⇒ refusé (jamais deux recréations pour un double toucher) ;
//     terminée mais pas remise en vente ⇒ « terminée » DIT (elle est dans Inactives, « Remettre en vente ») ;
//   · LE PRIX : relu chez eBay (le prix VU au centime), puis `ligneGroupe` (garde src/gardePrix.js, plancher jamais
//     franchi) et le chemin `revise` de son clic (`handleRevise` : prix vu relu, garde, règle d'offre) ;
//   · une description PAS LUE n'est jamais réécrite ; le texte ajouté va À LA FIN, une fois.
// ⚠️ NON MESURÉ : aucun appel réel à eBay d'ici (formes de la documentation Trading 1149, servies au banc).
// ════════════════════════════════════════════════════════════════════════════
import { lireItemRelance, jugerRelance, xmlRelance, centimes, ID_ANNONCE_EBAY } from './ebay-relance.js';
import { clientEbay, annoncesDe, numDeAnnonce, lectureVendeur, surCompte, etatNormal, ID_AUTO } from './ebay-automatismes.js';
import { lienAnnonce } from './ebay-marches.js';
import { planchersDit, plancherEbay, majorationDe } from '../../src/ebay/automatismes.js';
import { dormantesDe, joursDormant, ligneGroupe, blocTexte, dejaAjoute } from '../../src/ebay/dormantesGroupe.js';
import { ouvrirPrixRef } from './prix-reference.js';   // (23 déc.) le prix de référence de SA règle générale
import { entreeEbay } from '../../src/articleDort.js';   // (22 déc.) « Un article dort »

const PAGES_MAX = 5;
const BLOQUE_MS = 24 * 3600000;
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const refDe = (compte) => (compte && !compte.principal && compte.cle ? String(compte.cle) : 'principal');
const balise = (src, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(src || '')); return m ? m[1].trim() : null; };
const dex = (s) => String(s || '').replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const xmlEsc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const refus = (status, reason, error, plus) => ({ status, body: { ok: false, reason, error, ...(plus || {}) } });

// (23 déc., lot ebay-parite — « remettre une vieille annonce en avant, frais éventuels lus et affichés avant »)
// LES FRAIS D'UNE REMISE EN VENTE, lus dans la réponse de `VerifyRelistFixedPriceItem` (à blanc, rien de créé) :
// `{ c, devise }` (le `ListingFee` d'eBay, en centimes, remises promotionnelles déjà déduites par eBay) · null = pas dit.
export function fraisRelance(xml) {
  const bloc = (/<Fees>([\s\S]*?)<\/Fees>/.exec(String(xml || '')) || [])[1];
  if (bloc == null) return null;
  const re = /<Fee>\s*<Name>([^<]*)<\/Name>\s*<Fee\b[^>]*currencyID="([A-Z]{3})"[^>]*>([\d.]+)<\/Fee>/g; let m;
  while ((m = re.exec(bloc))) if (/^ListingFee$/i.test(m[1].trim())) { const v = Number(m[3]); return Number.isFinite(v) && v >= 0 ? { c: Math.round(v * 100), devise: m[2] } : null; }
  return null;
}
// Le plafond de frais qu'IL a accepté (centimes, entier ≥ 0). Absent ⇒ 0 : SANS FRAIS PAR DÉFAUT (règle du 15 déc.).
export const fraisMaxDe = (b) => (Number.isInteger(b && b.fraisMaxC) && b.fraisMaxC >= 0 && b.fraisMaxC <= 100000 ? b.fraisMaxC : 0);

// Ce que GetItem dit d'une annonce, pour « Modifier plusieurs ». Trois états : valeur lue · null (pas dit).
export function lireItemGroupe(xml) {
  const lu = lireItemRelance(xml);
  if (!lu) return null;
  const item = (/<Item>([\s\S]*)<\/Item>/.exec(String(xml || '')) || [])[1] || '';
  const desc = balise(item, 'Description');
  const sansDesc = item.replace(/<Description>[\s\S]*?<\/Description>/g, '').replace(/<Variations>[\s\S]*?<\/Variations>/g, '');
  const q = balise(sansDesc.replace(/<SellingStatus>[\s\S]*?<\/SellingStatus>/g, ''), 'Quantity');
  const d = balise(sansDesc, 'DispatchTimeMax');
  const total = q != null && /^\d+$/.test(q) ? Number(q) : null;
  return { ...lu, prixC: centimes(lu.prix), quantite: total != null && lu.vendus != null && total >= lu.vendus ? total - lu.vendus : null,
    delai: d != null && /^\d+$/.test(d) ? Number(d) : null, description: desc == null ? null : dex(desc) };
}

// `d` : { lireDonnee, modifierDonnee, lireReglageVendeur, accessToken, fetcher, marche: () => marché courant,
//         reviser(b, ctx) (= handleRevise), maintenant?: () => ms }
export function creerDormantesEbay(d) {
  const now = () => (d.maintenant ? d.maintenant() : Date.now());
  const clientDe = async (ctx) => { const at = await d.accessToken(ctx.owner, ctx.compte.suffixe || ''); return at && at.ok ? { client: clientEbay({ fetcher: d.fetcher, token: at.token, marche: d.marche() }) } : { ko: at || {} }; };
  const sansClient = (c) => refus(c.ko.status || 502, c.ko.reason || 'jeton', c.ko.error || 'Compte eBay indisponible — rien n\'a été envoyé.');
  const lireItem = async (client, id) => {
    const g = await client.trading('GetItem', `<ItemID>${id}</ItemID><DetailLevel>ReturnAll</DetailLevel><IncludeWatchCount>true</IncludeWatchCount>`);
    return g.ok ? g.xml : null;
  };
  const noter = (ctx, x) => d.modifierDonnee(ID_AUTO, ctx.owner, surCompte(refDe(ctx.compte), (c, j) => { j({ at: now(), ...x }); })).catch(() => null);

  // LIRE ses annonces en ligne (jusqu'à 5 pages de 200), avec leur N° (SKU) et leurs observateurs.
  // `jours` 0 ⇒ toutes (Modifier plusieurs) ; sinon celles qui dorment depuis `jours`.
  async function dormantes(b, ctx) {
    const jours = Number(b.jours) === 0 ? 0 : joursDormant(b.jours);
    const c = await clientDe(ctx);
    if (!c.client) return sansClient(c);
    const lv = await lectureVendeur({ owner: ctx.owner, lireReglageVendeur: d.lireReglageVendeur });
    const toutes = [];
    let complet = false;
    for (let p = 1; p <= PAGES_MAX; p++) {
      const ls = await c.client.trading('GetMyeBaySelling', `<ActiveList><Include>true</Include><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination></ActiveList>`);
      const l = ls.ok ? annoncesDe(ls.xml, 'ActiveList') : null;
      if (!l) { if (p === 1) return refus(503, 'pas-su', 'eBay n\'a pas rendu tes annonces en ligne.'); break; }
      toutes.push(...l);
      const pages = Number(balise(balise(ls.xml, 'ActiveList'), 'TotalNumberOfPages'));
      if (!Number.isFinite(pages) || p >= pages) { complet = true; break; }
    }
    const pd = lv.planchers === undefined ? 'pas-su' : planchersDit(lv.planchers);
    const maj = majorationDe(lv.majoration, refDe(ctx.compte));
    // (23 déc.) la base de SA règle générale : le prix de référence de CETTE annonce (ligne synchronisée `vrm_prix_ref`).
    const pr = await ouvrirPrixRef({ lireDonnee: d.lireDonnee, owner: ctx.owner });
    const liste = dormantesDe(toutes, { jours, maintenant: now() }).map((a) => {
      const num = lv.mk === undefined ? '' : numDeAnnonce(a, lv.mk);
      const pl = num && !pd ? plancherEbay(lv.planchers, num, maj, pr.de('ebay:' + String(a.itemId), centimes(a.prix))) : null;
      return { itemId: a.itemId, titre: a.titre, prixC: centimes(a.prix), devise: a.devise || '', num, observateurs: a.observateurs, photo: /^https:\/\/i\.ebayimg\.com\//.test(a.photo || '') ? a.photo : '',
        debut: a.debut, jours: a.jours, vendus: a.vendus, dort: a.dort, raisonDort: a.raisonDort, plancherC: pl ? pl.c : null, url: lienAnnonce(d.marche(), a.itemId) };
    });
    // (22 déc., finitions-22dec) « Un article dort » : SES dormantes (0 vente LUE, en euros) à la notification — éteinte par
    // défaut, une par article, une par jour au plus (api/_lib/dort-notif.js) ; une panne de la notification ne change rien ici.
    if (typeof d.notifierDort === 'function') {
      const entrees = liste.filter((a) => a.dort === true && (!a.devise || a.devise === 'EUR') && a.prixC).map((a) => entreeEbay({ itemId: a.itemId, prix: a.prixC / 100, dort: true, num: a.num })).filter(Boolean);
      if (entrees.length) { try { await d.notifierDort(entrees); } catch (_) { /* la liste reste rendue */ } }
    }
    return { status: 200, body: { ok: true, jours, annonces: liste, enLigne: toutes.length, complet, planchers: pd || 'ok', numerotation: lv.mk === undefined ? 'pas-su' : 'ok' } };
  }

  // RECRÉER UNE annonce : { itemId, numero, prixVu, confirme: true }.
  async function recreer(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Recréation non confirmée — rien n\'a été envoyé à eBay.');
    const id = String(b.itemId || '');
    if (!ID_ANNONCE_EBAY.test(id)) return refus(400, 'invalide', 'Annonce inconnue — rien n\'a été envoyé à eBay.');
    const lv = await lectureVendeur({ owner: ctx.owner, lireReglageVendeur: d.lireReglageVendeur });
    if (lv.mk === undefined) return refus(503, 'numerotation-pas-su', 'Je n\'ai pas pu relire ta numérotation — rien n\'a été envoyé à eBay.');
    const c = await clientDe(ctx);
    if (!c.client) return sansClient(c);
    const x = await lireItem(c.client, id);
    const lu = x ? lireItemRelance(x) : null;
    if (!lu || lu.itemId !== id) return refus(503, 'pas-su', 'eBay n\'a pas rendu cette annonce — rien n\'a été recréé.');
    if (!/^Active$/i.test(lu.statut || '')) return refus(409, 'plus-en-ligne', 'Elle n\'est plus en ligne sur eBay — rien n\'a été recréé.');
    // La règle de SON clic « Remettre en vente » (identité, prix vu, devise, variantes, livraison gratuite, vendue),
    // jugée comme si elle était terminée : c'est ce qu'elle sera à l'instant de la remise en vente.
    const j = jugerRelance({ ...lu, statut: 'Completed', relanceeEn: '' }, { itemId: id, numero: b.numero, prixVu: b.prixVu }, { mk: lv.mk, devise: d.marche().devise });
    if (!j.ok) return { status: j.status, body: j.body };
    // MARQUÉ AVANT (et pas deux fois en 24 h).
    const ref = refDe(ctx.compte);
    let bloquee = false;
    const w = await d.modifierDonnee(ID_AUTO, ctx.owner, (row) => {
      const e = etatNormal(row);
      const der = e.journal.find((y) => y.moteur === 'recreer' && y.itemId === id && y.compte === ref);
      if (der && ['en-cours', 'incertain'].includes(der.etat) && now() - Number(der.at || 0) < BLOQUE_MS) { bloquee = true; return undefined; }
      return surCompte(ref, (c0, noterJ) => { noterJ({ at: now(), moteur: 'recreer', etat: 'en-cours', itemId: id, num: j.num }); })(row);
    }).catch(() => null);
    if (bloquee) return refus(409, 'en-cours', 'Une recréation de cette annonce est déjà en cours ou incertaine — regarde-la sur eBay avant de recommencer.');
    if (w !== true) return refus(503, 'note', 'Je n\'ai pas pu le noter dans VRM — rien n\'a été envoyé à eBay. Réessaie dans un moment.');
    // (23 déc., ebay-parite) LES FRAIS, AVANT LA FIN : la vérification à blanc d'eBay. Lus et au-dessus de ce qu'IL a accepté
    // (`fraisMaxC`, 0 par défaut) ⇒ rien n'est terminé. eBay peut refuser de vérifier une annonce encore en ligne : alors on
    // revérifie APRÈS la fin (ci-dessous), et l'annonce attend dans « Inactives » si les frais dépassent ou restent pas dits.
    const fraisMax = fraisMaxDe(b);
    const v0 = await c.client.trading('VerifyRelistFixedPriceItem', xmlRelance(id));
    const f0 = v0.ok ? fraisRelance(v0.xml) : null;
    if (f0 && f0.c > fraisMax) {
      await d.modifierDonnee(ID_AUTO, ctx.owner, surCompte(ref, (c0, noterJ) => { noterJ({ at: now(), moteur: 'recreer', etat: 'refuse', itemId: id, num: j.num, raison: 'frais' }); })).catch(() => null);
      return refus(409, 'frais', `eBay demanderait ${(f0.c / 100).toFixed(2).replace('.', ',')} ${f0.devise} de frais — rien n'a été terminé.`, { fraisC: f0.c, devise: f0.devise });
    }
    const fin = await c.client.trading('EndFixedPriceItem', `<ItemID>${id}</ItemID><EndingReason>NotAvailable</EndingReason>`, true);
    if (!fin.ok) {
      const etat = fin.ack ? 'refuse' : 'incertain';
      await noter(ctx, { moteur: 'recreer', etat, itemId: id, num: j.num, raison: etat === 'refuse' ? 'fin-refusee' : 'fin-incertaine' });
      return etat === 'refuse' ? refus(422, 'fin-refusee', (fin.err || 'eBay a refusé de terminer l\'annonce') + ' — elle reste en ligne.') : refus(504, 'incertain', 'eBay n\'a pas répondu clairement — je ne sais pas si l\'annonce est terminée. Regarde-la sur eBay.');
    }
    // Les frais pas lus avant : revérifiés maintenant qu'elle est terminée. Au-dessus de son plafond, ou toujours pas dits
    // sans qu'il ait accepté des frais inconnus (`fraisInconnusOk`) ⇒ elle attend dans « Inactives », les frais DITS.
    let fraisLus = f0;
    if (!f0) {
      const v1 = await c.client.trading('VerifyRelistFixedPriceItem', xmlRelance(id));
      fraisLus = v1.ok ? fraisRelance(v1.xml) : null;
      if ((fraisLus && fraisLus.c > fraisMax) || (!fraisLus && b.fraisInconnusOk !== true)) {
        await noter(ctx, { moteur: 'recreer', etat: 'terminee', itemId: id, num: j.num, raison: fraisLus ? 'frais' : 'frais-pas-lus' });
        return refus(409, fraisLus ? 'frais-apres-fin' : 'frais-pas-lus', fraisLus
          ? `L'annonce est terminée ; la remettre coûterait ${(fraisLus.c / 100).toFixed(2).replace('.', ',')} ${fraisLus.devise}. Elle t'attend dans « Inactives » (Remettre en vente).`
          : 'L\'annonce est terminée ; eBay n\'a pas dit les frais de la remise. Elle t\'attend dans « Inactives » (Remettre en vente, frais affichés).', { termine: true, ...(fraisLus ? { fraisC: fraisLus.c, devise: fraisLus.devise } : {}) });
      }
    }
    const r = await c.client.trading('RelistFixedPriceItem', xmlRelance(id), true);
    const neuf = r.ok ? balise(r.xml, 'ItemID') || '' : '';
    if (!r.ok || !ID_ANNONCE_EBAY.test(neuf)) {
      const etat = r.ack ? 'terminee' : 'incertain';
      await noter(ctx, { moteur: 'recreer', etat, itemId: id, num: j.num, raison: etat === 'terminee' ? 'remise-refusee' : 'remise-incertaine' });
      return etat === 'terminee'
        ? refus(422, 'terminee', `L'annonce est terminée, mais eBay a refusé de la remettre en vente${r.err ? ' (' + r.err + ')' : ''}. Remets-la en vente depuis « Inactives ».`, { termine: true })
        : refus(504, 'incertain', 'L\'annonce est terminée ; eBay n\'a pas répondu clairement pour la nouvelle. Rafraîchis avant de recommencer.', { termine: true });
    }
    // La RELECTURE : ce qu'eBay tient vraiment sur la nouvelle annonce (même SKU, même prix, pas de livraison gratuite).
    const x2 = await lireItem(c.client, neuf);
    const l2 = x2 ? lireItemRelance(x2) : null;
    const verifie = l2 && l2.itemId === neuf ? (l2.sku === j.sku && centimes(l2.prix) === Math.round(j.prix * 100) && l2.gratuite !== true) : null;
    await noter(ctx, { moteur: 'recreer', etat: verifie === false ? 'incertain' : 'fait', itemId: id, neuf, num: j.num, raison: verifie === false ? 'relu-different' : '' });
    return { status: 200, body: { ok: true, ancien: id, itemId: neuf, url: lienAnnonce(d.marche(), neuf), num: j.num, sku: j.sku, verifie, fraisC: fraisLus ? fraisLus.c : null, observateursPerdus: (/^\d+$/.test(balise(x, 'WatchCount') || '') ? Number(balise(x, 'WatchCount')) : null) } };
  }

  // (23 déc., ebay-parite) LES FRAIS D'UNE RECRÉATION, À BLANC (lecture seule, rien de terminé ni de créé) : { itemId } ⇒
  // { fraisC, devise } lus, ou { fraisC: null } si eBay ne les dit pas tant que l'annonce est en ligne (dit à l'écran).
  async function recreerFrais(b, ctx) {
    const id = String(b.itemId || '');
    if (!ID_ANNONCE_EBAY.test(id)) return refus(400, 'invalide', 'Annonce inconnue.');
    const c = await clientDe(ctx);
    if (!c.client) return sansClient(c);
    const v = await c.client.trading('VerifyRelistFixedPriceItem', xmlRelance(id));
    const f = v.ok ? fraisRelance(v.xml) : null;
    return { status: 200, body: { ok: true, itemId: id, fraisC: f ? f.c : null, devise: f ? f.devise : null } };
  }

  // Le plancher de CE N° (et l'état de la publication des planchers).
  // (23 déc.) `refC` : le prix de référence de CETTE annonce (base de SA règle générale quand il n'y a pas de prix mini).
  const plancherDe = (lv, ref, num, refC = null) => {
    const pd = lv.planchers === undefined ? 'pas-su' : planchersDit(lv.planchers);
    return { etat: pd || 'ok', plancher: num && !pd ? plancherEbay(lv.planchers, num, majorationDe(lv.majoration, ref), refC) : null };
  };
  const vueLigne = (g, num, pl) => ({ itemId: g.itemId, titre: g.titre, num, prixC: g.prixC, devise: g.devise, quantite: g.quantite, delai: g.delai,
    finDescription: typeof g.description === 'string' ? g.description.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(-140) : null, descriptionLue: typeof g.description === 'string',
    plancherC: pl.plancher ? pl.plancher.c : null, plancherEtat: pl.etat, variantes: g.variantes, statut: g.statut });
  async function lireUne(b, ctx) {
    const id = String(b.itemId || '');
    if (!ID_ANNONCE_EBAY.test(id)) return { ko: refus(400, 'invalide', 'Annonce inconnue.') };
    const lv = await lectureVendeur({ owner: ctx.owner, lireReglageVendeur: d.lireReglageVendeur });
    const c = await clientDe(ctx);
    if (!c.client) return { ko: sansClient(c) };
    const x = await lireItem(c.client, id);
    const g = x ? lireItemGroupe(x) : null;
    if (!g || g.itemId !== id) return { ko: refus(503, 'pas-su', 'eBay n\'a pas rendu cette annonce — rien n\'a changé.') };
    if (!/^Active$/i.test(g.statut || '')) return { ko: refus(409, 'plus-en-ligne', 'Elle n\'est plus en ligne sur eBay — rien n\'a changé.') };
    if (g.variantes) return { ko: refus(409, 'variantes', 'Une annonce à variantes se modifie sur eBay.') };
    if (g.devise && g.devise !== d.marche().devise) return { ko: refus(409, 'devise', 'Cette annonce n\'est pas dans la devise de ton compte — modifie-la sur eBay.') };
    const num = lv.mk === undefined ? '' : numDeAnnonce(g, lv.mk);
    const pr = await ouvrirPrixRef({ lireDonnee: d.lireDonnee, owner: ctx.owner });
    const refC = pr.de('ebay:' + String(g.itemId), Number.isInteger(g.prixC) && g.prixC > 0 ? g.prixC : null);
    return { lv, client: c.client, g, num, pl: plancherDe(lv, refDe(ctx.compte), num, refC) };
  }

  // L'APERÇU d'UNE annonce (lecture seule) : ce qu'eBay tient, et la règle appliquée à SES changements.
  async function groupelire(b, ctx) {
    const u = await lireUne(b, ctx);
    if (u.ko) return u.ko;
    const lu = { prixC: u.g.prixC, quantite: u.g.quantite, delai: u.g.delai, description: u.g.description, num: u.num };
    const l = ligneGroupe({ lu, changes: b.changes, plancher: u.pl.plancher, plancherEtat: u.pl.etat });
    return { status: 200, body: { ok: true, annonce: vueLigne(u.g, u.num, u.pl), ligne: { ok: l.ok, aConfirmer: l.aConfirmer, refus: l.refus, apres: l.apres, champs: l.champs, inchangee: l.inchangee } } };
  }

  // MODIFIER UNE annonce : { itemId, confirme: true, changes, vu: { prixC, quantite, delai }, confirmeC? }.
  async function groupe(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Modification non confirmée — rien n\'a été envoyé à eBay.');
    const u = await lireUne(b, ctx);
    if (u.ko) return u.ko;
    const vu = obj(b.vu) || {};
    // CE QU'IL A VU doit être ce qu'eBay tient encore (sinon il a confirmé autre chose).
    if (!Number.isInteger(vu.prixC) || vu.prixC !== u.g.prixC) return refus(409, 'prix-change', 'Le prix a changé sur eBay depuis l\'aperçu — rien n\'a été envoyé. Refais l\'aperçu.');
    if ((vu.quantite ?? null) !== (u.g.quantite ?? null) || (vu.delai ?? null) !== (u.g.delai ?? null)) return refus(409, 'change', 'L\'annonce a changé sur eBay depuis l\'aperçu — rien n\'a été envoyé. Refais l\'aperçu.');
    const lu = { prixC: u.g.prixC, quantite: u.g.quantite, delai: u.g.delai, description: u.g.description, num: u.num };
    const confirmeC = Number.isInteger(b.confirmeC) ? b.confirmeC : null;
    const l = ligneGroupe({ lu, changes: b.changes, plancher: u.pl.plancher, plancherEtat: u.pl.etat, confirmeC });
    if (l.refus.length) return refus(409, l.refus[0].raison, 'Cette annonce ne peut pas être modifiée ainsi — rien n\'a été envoyé.', { refus: l.refus });
    if (!l.ok) return refus(409, 'inchangee', 'Rien ne change sur cette annonce.');
    if (l.aConfirmer && confirmeC !== l.apres.prixC) return refus(409, 'garde-prix', 'Ce prix doit être confirmé au centime — rien n\'a été envoyé.', { apresC: l.apres.prixC });
    const fait = {};
    // 1. LE PRIX : le chemin de son clic (prix vu relu, garde, règle d'offre).
    if (l.champs.includes('prix')) {
      const r = await d.reviser({ itemId: u.g.itemId, price: (l.apres.prixC / 100).toFixed(2), prixVu: (u.g.prixC / 100).toFixed(2), confirme: true, gardeConfirmeC: l.apres.prixC }, ctx);
      fait.prix = r && r.body && r.body.ok ? 'fait' : r && r.status === 504 ? 'incertain' : 'refuse';
      if (fait.prix !== 'fait') {
        await noter(ctx, { moteur: 'groupe', etat: fait.prix, itemId: u.g.itemId, num: u.num, avantC: u.g.prixC, apresC: l.apres.prixC, raison: 'prix' });
        return refus(r && r.status === 504 ? 504 : 422, fait.prix === 'incertain' ? 'incertain' : 'prix-refuse', (r && r.body && r.body.error) || 'eBay a refusé le prix — rien d\'autre n\'a été envoyé.', { fait });
      }
    }
    // 2. LE RESTE, en UNE révision : quantité (disponible + vendues), délai, description ALLONGÉE (jamais remplacée).
    const autres = l.champs.filter((k) => k !== 'prix');
    if (autres.length) {
      let inner = `<Item><ItemID>${u.g.itemId}</ItemID>`;
      if (autres.includes('quantite')) inner += `<Quantity>${l.apres.quantite + (u.g.vendus || 0)}</Quantity>`;
      if (autres.includes('delai')) inner += `<DispatchTimeMax>${l.apres.delai}</DispatchTimeMax>`;
      if (autres.includes('texte')) {
        if (dejaAjoute(u.g.description, l.apres.texte)) return refus(409, 'deja', 'Ce texte est déjà en fin de description.');
        inner += `<Description>${xmlEsc(u.g.description.trimEnd() + blocTexte(l.apres.texte))}</Description>`;
      }
      inner += '</Item>';
      const r = await u.client.trading('ReviseFixedPriceItem', inner, true);
      fait.reste = r.ok ? 'fait' : r.ack ? 'refuse' : 'incertain';
      if (!r.ok) {
        await noter(ctx, { moteur: 'groupe', etat: fait.reste, itemId: u.g.itemId, num: u.num, raison: 'reste' });
        return refus(r.ack ? 422 : 504, r.ack ? 'refus' : 'incertain', (r.err || 'eBay n\'a pas répondu clairement') + (fait.prix === 'fait' ? ' — le prix, lui, a changé.' : ' — rien n\'a changé.'), { fait });
      }
    }
    // 3. RELU : ce qu'eBay tient maintenant.
    const x2 = await lireItem(u.client, u.g.itemId);
    const g2 = x2 ? lireItemGroupe(x2) : null;
    const relu = g2 ? { prixC: g2.prixC, quantite: g2.quantite, delai: g2.delai } : null;
    const verifie = relu ? (!l.champs.includes('prix') || relu.prixC === l.apres.prixC) && (!l.champs.includes('quantite') || relu.quantite === l.apres.quantite) && (!l.champs.includes('delai') || relu.delai === l.apres.delai) && (!l.champs.includes('texte') || dejaAjoute(g2.description, l.apres.texte)) : null;
    await noter(ctx, { moteur: 'groupe', etat: verifie === false ? 'incertain' : 'fait', itemId: u.g.itemId, num: u.num, avantC: u.g.prixC, apresC: l.apres.prixC ?? null, champs: l.champs });
    return { status: 200, body: { ok: true, itemId: u.g.itemId, champs: l.champs, apres: l.apres, relu, verifie, fait } };
  }

  return { dormantes, recreer, recreerFrais, groupelire, groupe };
}
