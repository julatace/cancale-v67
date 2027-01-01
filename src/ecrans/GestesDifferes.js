// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { prPoserDescriptionType } from '../publier/pretRobot.js';
import { ouvrirPanneau } from '../ouvrirPanneau.js';
import { issueLbc, issueEbay } from '../retirerAilleurs.js';
import { prefixeLike } from '../motifLike.js';
import { accompagner } from '../accompagnement.js';
import { CIBLES as CIBLES_TAMPON } from '../impression/tampons.js';
import { dupliquerFiche } from '../dupliquerFiche.js';
import { offresDeConversation, colisDesVentes } from '../histoireArticle.js';
import { tr, trOu } from '../i18n/index.js';
import { AUTH, CARTOUCHES, CARTOUCHES_LISIBLES, RA, STUDIO_BASE, SUPABASE_URL, TAMPON, TAMPON_STRICT, __retraitEbayAutoTentes, assurerVersionNumerotation, cartoucheTampon, champsADupliquer, chargerPublie, cleMarqueVendeur, cleNum, clotJournalRA, comptesRecherche, confirmerRA, corpsCompteEbay, elargir, emettreClesRelues, enTeteSession, entreePool, finJournalRA, isCloudReady, journalRA, lbcListingsSession, lireBaseRelue, lireDressings, lireLignesEnLigne, lirePreuvesVenteVinted, lireProfilsVestiaire, lireTout, listeRA, load, majRA, numeroEcritActif, numerosServisLus, numerotationPermise, prefixeNumeros, prochainLibre, relireApresRA, rendrePremierePage, save, sbAuth, sitesRA, triPool, trouverZoneBlanche } from '../App.jsx';

// ⟦← App.jsx #1⟧
import { CLE_PUBLIER_REGLAGES, descriptionTypePour } from '../publier/reglagesPublier.js';
// ⟦← App.jsx #2⟧
import { ecrireRepublication, historiqueAnnonce, resumeHistorique, entreesDe as entreesRepubJournal, LIGNE_JOURNAL as LIGNE_REPUB_JOURNAL } from '../historiqueRepub.js';
// ⟦← App.jsx #3⟧
import { profilsVcDe } from '../vestiaire/compteVc.js';
// ⟦← App.jsx #4⟧
// ⟦→ ecrans/Comptabilite.jsx #31⟧
import { articlesParAchat, delaisMiseEnLigne, dateReception, estLot as estLotAchat, nombreLot, totalARepartir, ecrituresRepartition, annulationRepartition, ecritureLienAchat, prixAchatCentimes, achatSansCout } from "../achatsSourcing.js";
// ⟦← App.jsx #5⟧
import { evenementsDesLignes } from '../moderationVinted.js';

// ⟦← App.jsx #6⟧
// ⟦→ ecrans/Impression.js #3⟧
// ① Où poser le cartouche sur la page affichée (recherche automatique) ?
// `rendu` : la page déjà rendue (l'aperçu la réutilise). Rend { x, y, c, v }
// (points, page affichée ; `v` = l'indice de la variante) ou null.
// (16 nov., lot tampons-parametres) `o.k` : la taille du texte choisie (S 0,8 · M 1 · L 1,25, `vrm_tampons`) ;
// `o.place` : une place rapide (`hg`, `hd`, `bg`, `bd`, `haut`, `bas`) — la zone blanche la plus proche de ce
// coin ; 'auto' (ou rien) : la première zone blanche, comme toujours. Les zones `bloques` restent interdites.
const varianteTampon = (v, k) => (k && k !== 1 ? { tn: v.tn * k, tt: v.tt * k, l: v.l * k } : v);
// ⟦← App.jsx #7⟧
const varianteLisible = (v, k) => (k && k > 1 ? varianteTampon(v, k) : v);
// ⟦← App.jsx #8⟧
// ⟦→ ecrans/Impression.js #4⟧
const chercherPlaceTampon = async (pdf, bold, reg, numero, titre, rendu = null, bloques = [], o = {}) => {
  rendu = rendu || await rendrePremierePage(pdf); const s = rendu.s;
  const marge = o.marge ? { mx: Math.round(o.marge * s), my: Math.round(o.marge * s) } : { mx: Math.round(TAMPON.mx * s), my: Math.round(TAMPON.my * s) };
  // (11 nov., lot thermique) Les codes et les adresses de l'étiquette posée, comptés comme de l'encre.
  const textes = (rendu.boitesTexte || []).map((z) => elargir(z, 1.5));
  const bl = [...(bloques || []), ...textes].map((z) => ({ x: z.x * s, y: z.y * s, w: z.w * s, h: z.h * s }));
  const cible = CIBLES_TAMPON[o.place];
  // Tout ce qui est HORS de l'étiquette, compté comme de l'encre (passe ①).
  const W = rendu.w / s, H = rendu.h / s, e = o.cadre;
  const horsCadre = e ? [{ x: 0, y: 0, w: W, h: e.y }, { x: 0, y: e.y + e.h, w: W, h: H }, { x: 0, y: 0, w: e.x, h: H }, { x: e.x + e.w, y: 0, w: W, h: H }]
    .filter((z) => z.w > 0 && z.h > 0).map((z) => ({ x: z.x * s, y: z.y * s, w: z.w * s, h: z.h * s })) : [];
  // Une page SANS texte lisible (un scan, une image) : l'encre stricte y verrait le grain du papier partout — la règle de
  // toujours seule (< 200).
  const strict = (rendu.boitesTexte || []).length ? TAMPON_STRICT : TAMPON.encre;
  // (2 déc., lot bordereau-format) `o.lisible` : le N° à 12 mm au moins (imprimante classique) ; `o.versCadre` : hors de
  // l'étiquette, le blanc le plus proche d'ELLE (la marge de la feuille A4 à côté de l'étiquette), pas le premier venu.
  const VARS = o.lisible ? CARTOUCHES_LISIBLES : CARTOUCHES;
  const passes = [];
  if (e && !cible && !o.seulementCadre) passes.push({ zone: 'etiquette', encre: strict, hors: horsCadre });
  if (o.seulementCadre) passes.push({ zone: 'etiquette', encre: TAMPON.encre, hors: horsCadre });
  else passes.push({ zone: 'page', encre: strict, hors: [] }, { zone: 'page', encre: TAMPON.encre, hors: [] });
  for (const ps of passes) {
    for (let v = 0; v < VARS.length; v++) {
      const c = cartoucheTampon(bold, reg, numero, titre, o.lisible ? varianteLisible(VARS[v], o.k) : varianteTampon(VARS[v], o.k), !!o.retour); if (!c) continue;
      const bw = Math.ceil(c.w * s), bh = Math.ceil(c.h * s);
      // Sur l'étiquette : le blanc le plus proche de SON centre (dans son cadre, pas dans la marge de découpe).
      const vers = cible ? { x: cible[0] * rendu.w, y: cible[1] * rendu.h } : (ps.zone === 'etiquette' || o.versCadre) && e ? { x: (e.x + e.w / 2) * s, y: (e.y + e.h / 2) * s } : null;
      const p = trouverZoneBlanche(rendu.pixels, rendu.w, rendu.h, bw, bh, marge, { bloques: [...bl, ...ps.hors], vers, encre: ps.encre });
      if (p) return { x: p.x / s, y: p.y / s, c, v, zone: ps.zone, lisible: !!o.lisible };
    }
  }
  return null;
};
// ⟦← App.jsx #9⟧
async function lireExtraFiche(rn) {
  const sb = async (q) => { try { const r = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, { headers: sbAuth() }); if (!r.ok) return null; const j = await r.json(); return Array.isArray(j) ? j : null; } catch (_) { return null; } };
  const ids = ((rn && rn.annonces) || []).map((a) => String(a.id)).filter((x) => /^\d{4,15}$/.test(x)).slice(0, 20);
  const fiches = load('vinted_annonce_numeros', {}) || {};
  // (5 nov., revue) L'achat relié DEPUIS LA VENTE (`vinted_sale_overrides`, la
  // même fusion que `parcoursPaire`) compte aussi : sinon « Voir l'état » disait
  // « achat pas relié » d'une paire reliée par sa vente.
  const saleOvX = load('vinted_sale_overrides', {}) || {};
  const idsVentes = (((rn && rn.ventes) || {}).vinted || []).map((v) => saleOvX[String(v && v._tx)]).map((o) => o && o.buyFromId);
  const achats = [...new Set(ids.map((id) => fiches[id] && fiches[id].buyFromId).concat(idsVentes).filter((x) => x != null && /^\d{4,20}$/.test(String(x))).map(String))];
  const ou = ids.map((id) => `id.like.coffre_*_${id}`).join(',');
  // (5 nov.) « Voir l'état » : la RÉCEPTION de l'achat relié — la règle
  // `dateReception` (livrée dans SA transaction, sinon « Récupéré » touché).
  // Un seul achat relié, sinon on ne choisit pas. Projeté (§4.4), jamais `data`.
  const txAchat = achats.length === 1 ? achats[0] : null;
  // (15 nov., historique complet) Les masquages constatés par l'extension (`moderation_vinted_{uid}`, petites lignes :
  // 200 événements au plus) — projetés, la ligne de temps garde ceux des annonces de CE N° (par identifiant).
  const modP = ids.length ? sb(`app_data?id=like.moderation_vinted_*&select=id,e:data->e`) : Promise.resolve([]);
  // (29 nov., lot parcours-recherche) Le journal des gestes de l'extension (`journal_vrm_{uid}_{nav}`, petites lignes) et celui
  // des republications de VRM (`vrm_repub_journal`) : projetés ; la ligne de temps ne garde que les annonces de CE N° (par identifiant).
  const jouP = ids.length ? sb(`app_data?id=like.journal_vrm_*&select=id,e:data->e`) : Promise.resolve([]);
  const repP = ids.length ? sb(`app_data?id=eq.${LIGNE_REPUB_JOURNAL}&select=e:data->e`) : Promise.resolve([]);
  // (12 déc., lot vestiaire) + le pseudo LU des comptes Vestiaire (`profils_sites.vestiaire`, projeté) : la rangée Vestiaire de la
  // fiche dit le compte comme Messages (« Vestiaire · pseudo ») ; une lecture ratée ⇒ rien (le n° du compte reste caché, comme avant).
  const vcProfP = lireProfilsVestiaire().catch(() => null);
  const [cof, conv, rec, lbc, vc, livA] = await Promise.all([
    ids.length ? sb(`app_data?or=(${ou})&select=id,first:data->>firstSavedAt,saved:data->>savedAt,brand:data->>brand,etat:data->>etat,desc:data->>desc,title:data->>title,size:data->>size,price:data->>price`) : Promise.resolve([]),
    ids.length ? sb(`app_data?id=like.harvest_*_conv_*&data->payload->conversation->transaction->>item_id=in.(${ids.join(',')})&select=id,messages:data->payload->conversation->messages,item:data->payload->conversation->transaction->>item_id`) : Promise.resolve([]),
    achats.length ? sb(`app_data?id=in.(${achats.map((a) => 'email_invoice_tx' + a).join(',')})&select=id`) : Promise.resolve([]),
    lbcListingsSession().catch(() => null),
    lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.vc_listings&select=items:data->items,liens:data->liens`).catch(() => null),
    txAchat ? sb(`app_data?id=like.harvest_%25_txn_%25&meta->>id=eq.${txAchat}&select=id,side:data->payload->transaction->>user_side,livSt:data->payload->transaction->shipment->>status,livAt:data->payload->transaction->shipment->>status_updated_at`) : Promise.resolve([]),
  ]);
  let reception = null, receptionRaison = '';
  if (achats.length > 1) receptionRaison = trOu('gd.plusieursAchats', 'plusieurs achats reliés à ce N° : on ne choisit pas');
  else if (txAchat) {
    if (livA === null) { reception = null; receptionRaison = 'transaction de l’achat pas lue'; }
    else {
      const ligne = (livA || []).find((r) => r && r.side === 'buyer' && new RegExp('_txn_' + txAchat + '$').test(String(r.id || '')));
      const infos = ligne ? { [txAchat]: { livSt: ligne.livSt != null ? String(ligne.livSt) : '', livAt: ligne.livAt || '' } } : {};
      reception = dateReception({ transaction_id: txAchat }, { infosTx: infos, recuClic: load('vinted_pickup_done', {}) || {} });
    }
  }
  let coffres = null;
  if (cof) { coffres = {}; for (const r of cof) { const m = /^coffre_(\d+)_(\d+)$/.exec(String(r.id || '')); if (m && ids.includes(m[2])) coffres[m[2]] = { firstSavedAt: r.first || null, brand: r.brand, etat: r.etat, desc: r.desc, title: r.title, size: r.size, price: r.price, uid: m[1] }; } }
  let offres = null;
  if (conv) { offres = []; for (const r of conv) { const uid = (/^harvest_(\d+)_conv_/.exec(String(r.id || '')) || [])[1] || null; offres.push(...offresDeConversation({ messages: r.messages, transaction: { item_id: r.item } }, uid)); } }
  const recus = rec ? new Set(rec.map((r) => String(r.id || '').replace(/^email_invoice_tx/, ''))) : null;
  const vcL = Array.isArray(vc) ? (vc[0] || {}) : null;
  const vcProf = await vcProfP;
  const vcProfils = Array.isArray(vcProf) && vcProf[0] ? profilsVcDe(vcProf[0].v) : {};
  const colisVente = await lireColisDesVentes(rn);
  const modRows = await modP;
  const moderation = modRows == null ? null : evenementsDesLignes(modRows);
  const [jouRows, repRows] = await Promise.all([jouP, repP]);
  const gestes = jouRows == null ? null : jouRows.filter((r) => /^journal_vrm_\d{1,20}_[A-Za-z0-9-]{1,64}$/.test(String((r && r.id) || ''))).flatMap((r) => (Array.isArray(r.e) ? r.e : []));
  const repubs = repRows == null ? null : entreesRepubJournal(((repRows || [])[0]) || {});
  return { moderation, gestes, repubs, reception, receptionRaison, coffres, offres, recus, lbcItems: lbc ? lbc.items || {} : null, lbcPubliees: lbc ? lbc.publiees || {} : null, vcItems: vcL ? (vcL.items || {}) : null, vcLiens: vcL ? (vcL.liens || {}) : {}, vcProfils, colisVente };
}
// (9 nov., fiche paire) LA FRISE DU COLIS D'UNE VENTE, par identité : le bordereau de
// CETTE transaction (`email_bord_*`, sa date de réception et son n° de suivi), SON clic
// « Colis fait » (`vinted_ship_done[tx]`), les e-mails du transporteur de CE n° de suivi
// (`email_track_*`). Projeté (§4.4), toutes les pages (§4.5) ; une lecture ratée ⇒
// `null` (« pas lu »), jamais « rien ». Rend { [tx]: { bord, depose, suivis } } | null.
async function lireColisDesVentes(rn) {
  const txs = [...new Set((((rn && rn.ventes) || {}).vinted || []).map((v) => String((v && v._tx) || '')).filter((x) => /^\d{4,20}$/.test(x)))].slice(0, 10);
  if (!txs.length) return {};
  const bords = await lireTout(`id=like.${prefixeLike('email_bord_')}&meta->>transaction=in.(${txs.join(',')})&select=tx:meta->>transaction,suivi:meta->>suivi,at:meta->>receivedAt`, { strict: true }).catch(() => null);
  if (bords === null) return null;
  const k = (v) => String(v == null ? '' : v).toUpperCase().replace(/[^A-Z0-9]/g, '');
  const parTx = {};
  for (const b of bords || []) { const tx = String((b && b.tx) || ''); if (!txs.includes(tx)) continue; const prev = parTx[tx]; if (!prev || (b.at && (!prev.at || String(b.at) < String(prev.at)))) parTx[tx] = { at: b.at || null, suivi: String(b.suivi || '').trim() }; }
  const suivis = [...new Set(Object.values(parTx).map((b) => b.suivi).filter((x) => /^[A-Za-z0-9 -]{6,40}$/.test(x)).flatMap((x) => [x, k(x)]))];
  let track = [];
  if (suivis.length) track = await lireTout(`id=like.email_track_*&meta->>suivi=in.(${suivis.map((x) => encodeURIComponent(x)).join(',')})&select=suivi:meta->>suivi,status:meta->>status,at:meta->>receivedAt,emailAt:meta->>emailAt,retire:meta->>retireLe,sujet:meta->>subject,sens:meta->>sens`, { strict: true }).catch(() => null);
  return colisDesVentes({ txs, bords: bords || [], track, shipDone: load('vinted_ship_done', {}) || {} });
}
// ⟦← App.jsx #10⟧
// `remplace` (14 nov., idée 157 « Dans une autre taille ») : { taille, titre, description } qu'IL a relus dans la
// feuille ; seulement ces trois champs de la liste blanche — le N° reste celui de `prochainLibre`.
async function dupliquerNumero(rn, extra, remplace = null) {
  if (!numerotationPermise() || !isCloudReady()) return { ok: false, raison: trOu('gd.numerosPasCharges', 'numéros pas encore chargés') };
  if (!(await assurerVersionNumerotation())) return { ok: false, raison: trOu('gd.rechargeApp', 'recharge l’app') };
  const champs0 = champsADupliquer(rn, extra);
  if (!champs0) return { ok: false, raison: trOu('gd.aucuneFiche', 'aucune fiche à copier') };
  const champs = remplace ? { ...champs0, ...Object.fromEntries(['taille', 'titre', 'description'].filter((k) => typeof remplace[k] === 'string').map((k) => [k, remplace[k]])) } : champs0;
  // (14 nov., idée 157) TOUS les N° servis : LA liste de `numerosServisLus` (pool, fiches, ventes corrigées,
  // Leboncoin, fiches neuves, achats hors plateforme, cases du Stock, hors écran, réservés RELUS en base) —
  // avant, cette copie oubliait les achats hors plateforme et les cases du Stock (un N° écrit sur un carton).
  const ns = await numerosServisLus();
  if (!ns) return { ok: false, raison: 'numéros réservés pas lus' };
  const pris = ns.int, prisK = ns.cles;
  const id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  let r; try { r = dupliquerFiche(champs, { pris: { int: pris, cles: prisK }, pref: prefixeNumeros(), prochainLibre, cleNum, id }); } catch (e) { return { ok: false, raison: 'numéro pas sûr' }; }
  // Le pool d'abord (append-only), puis la fiche.
  const pool = (load('vinted_used_numeros', []) || []).slice();
  const ep = entreePool(r.fiche.numero);
  if (ep != null && !pool.some((x) => cleNum(x) === cleNum(ep))) pool.push(ep);
  save('vinted_used_numeros', pool.sort(triPool));
  save('vrm_fiches_neuves', { ...(load('vrm_fiches_neuves', {}) || {}), [r.id]: r.fiche });
  emettreClesRelues(['vinted_used_numeros', 'vrm_fiches_neuves']);
  return { ok: true, numero: r.fiche.numero, id: r.id, fiche: r.fiche };
}
// (29 nov., lot en-attente, src/enAttente.js) « EN ATTENTE DE PUBLICATION » : UN article créé depuis le téléphone, AVANT
// de le poster. Son N° est RÉSERVÉ ici (`prochainLibre` sur TOUS les N° servis — la liste de `numerosServisLus`, réservés
// RELUS en base —, le pool d'abord, append-only : jamais réattribué, jamais un trou) ; la fiche entre dans
// `vrm_fiches_neuves` (`origine: 'en-attente'`, synchronisée) ; ses photos vont dans SA ligne studio (`studio_photos_{N°}`,
// comparer-et-échanger, jamais dans la ligne principale). « Je numérote moi-même » : aucun N° donné par VRM (refus dit).
// `champs` : { titre, marque, description, prixAchat (texte tapé), prix (prix de vente tapé), compte (uid Vinted), site, photos: [dataURL], empreintes: [hex] }.
// (11 déc., lot studio-photo-11dec — Julien : « les DEUX modes restent, au choix ») `numeroSaisi` : « Je numérote moi-même » — le N°
// qu'IL tape dans le studio, à l'enregistrement du dossier ; refusé (dit) s'il est déjà servi (pool, fiches, ventes, réservés relus :
// un N° n'est JAMAIS réattribué) ou s'il est de l'archive « B ». Sans lui, « VRM numérote » : `prochainLibre`, du plus haut.
// ⚠️ (14 déc., filigrane-dossiers) Chaque relecture d'une clé passe par `chargerPublie` (la valeur EN ATTENTE de `save`, sinon
// le stockage) : `save` n'écrit qu'au bout de 500 ms. Avant, la relecture « la fiche est-elle là ? » après la marque lisait le
// stockage d'AVANT : 4 photos marquées en moins de 500 ms (un iPhone récent) ⇒ fiche introuvable ⇒ jamais « marquées » ⇒
// « Filigrane 0/4 » et « Sans marque » alors que les 4 photos portaient la marque (banc scripts/bancs/atelier-filigrane-reel.cjs).
async function creerArticleEnAttente(champs) {
  const saisi0 = String((champs && champs.numeroSaisi) == null ? '' : champs.numeroSaisi).trim();
  if (numeroEcritActif() && !saisi0) return { ok: false, raison: 'moi' };
  if (!numerotationPermise() || !isCloudReady()) return { ok: false, raison: 'numeros' };
  if (!(await assurerVersionNumerotation())) return { ok: false, raison: 'version' };
  const c = champs || {};
  const ns = await numerosServisLus();
  if (!ns) return { ok: false, raison: 'reserves' };
  const id = 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const avant = new Set([...ns.cles].map(cleNum)); for (const n of ns.int) avant.add(cleNum(n));
  if (saisi0 && (!cleNum(saisi0) || !/^[A-Za-z]{0,3}\d{1,7}$/.test(saisi0.replace(/[\s\-_.]/g, '')))) return { ok: false, raison: 'saisi' };
  if (saisi0 && /^B/i.test(cleNum(saisi0))) return { ok: false, raison: 'archive' };
  if (saisi0 && avant.has(cleNum(saisi0))) return { ok: false, raison: 'pris' };
  const numero = saisi0 || String(prochainLibre(new Set(ns.int), new Set(ns.cles), prefixeNumeros()));
  if (!numero || avant.has(cleNum(numero))) return { ok: false, raison: 'numeros' };
  const pool = (chargerPublie('vinted_used_numeros', []) || []).slice();
  const ep = entreePool(numero);
  if (ep != null && !pool.some((x) => cleNum(x) === cleNum(ep))) pool.push(ep);
  save('vinted_used_numeros', pool.sort(triPool));
  const str = (v) => String(v == null ? '' : v).trim();
  // (1er déc., etagere-a-poster) AUCUN plafond : toutes ses photos sont gardées (pages de la ligne studio, src/studioPhoto.js).
  const photos = (Array.isArray(c.photos) ? c.photos : []).filter((x) => typeof x === 'string' && /^data:image\//.test(x));
  const ids = photos.map((_, i) => id + '-' + i);
  const fiche = { id, numero, origine: 'en-attente', creeAt: new Date().toISOString(), titre: str(c.titre).slice(0, 200), marque: str(c.marque).slice(0, 60),
    ...(c.atelier === 'article' || c.atelier === 'vrac' ? { atelier: c.atelier } : {}),   // (9 déc.) 'article' | 'vrac' : créée par l'atelier de mise en vente
    description: String(c.description == null ? '' : c.description).slice(0, 5000), ...(str(c.compte) ? { compte: str(c.compte) } : {}),
    // (29 nov., en-attente-2) Le site qu'il a choisi à la création (Vinted, Leboncoin, Vestiaire, eBay — rien = pas encore choisi)
    // et SON prix de vente tapé (le prix envoyé à eBay, montré avant l'envoi ; jamais deviné).
    ...(['vinted', 'leboncoin', 'vestiaire', 'ebay'].includes(str(c.site)) ? { site: str(c.site) } : {}),
    ...((() => { const pv = Number(str(c.prix).replace(',', '.')); return Number.isFinite(pv) && pv > 0 && pv < 100000 ? { prix: Math.round(pv * 100) / 100 } : {}; })()),
    empreintes: (Array.isArray(c.empreintes) ? c.empreintes : []).filter((h) => /^[0-9a-f]{96}$/.test(String(h))).slice(0, 6),
    photos: [], depot: { photos: ids, couverture: ids[0] || '' } };
  // (15 déc., publier-prepare-robot) SA description type (Réglages → Mise en ligne), seulement si la description est VIDE :
  // simple remplacement de {marque} {modèle} {taille} {état} {N°} (aucune IA) ; la fiche la garde à jour tant qu'il n'y touche pas.
  { const dt = descriptionTypePour(chargerPublie(CLE_PUBLIER_REGLAGES, null), fiche.site || '', fiche.compte || ''); if (dt) Object.assign(fiche, prPoserDescriptionType(fiche, dt)); }
  // (1er déc., etagere-a-poster) L'IDENTIFIANT DE MARQUE du dossier : 20 bits tirés au hasard (src/enAttente/filigraneCle.js),
  // jamais le N°, jamais un compteur, jamais celui d'un autre de SES dossiers. La correspondance identifiant → N° est CETTE fiche.
  // ⚠️ (7 déc., lot reglages-donnees) « Marquer mes photos » ÉTEINT (`c.marquer === false`, SON réglage `vrm_marquer_photos`) :
  //    aucun identifiant tiré, aucune clé créée, aucune photo modifiée. Avant, la marque était posée quand même.
  const marquer = c.marquer !== false;
  if (marquer && photos.length && typeof c.photosDe === 'function') {
    try { const { nouvelId } = await import('../enAttente/filigraneCle.js');
      // (1er déc., republier-main) Un espace d'identifiants COMMUN aux dossiers et aux republications à la main (`vrm_repub_main`) : jamais deux fois le même.
      const pris = new Set([...Object.values(chargerPublie('vrm_fiches_neuves', {}) || {}), ...Object.values(chargerPublie('vrm_repub_main', {}) || {})].map((x) => Number(x && x.marqueId)).filter(Number.isFinite));
      const mid = nouvelId(pris); if (mid) fiche.marqueId = mid; } catch (_) {}
  }
  save('vrm_fiches_neuves', { ...(chargerPublie('vrm_fiches_neuves', {}) || {}), [id]: fiche });
  // Le prix d'achat qu'IL a tapé (§2.5 : une saisie, jamais devinée), sur SON N° — seulement s'il n'y en a aucun.
  const pa = Number(str(c.prixAchat).replace(',', '.'));
  if (Number.isFinite(pa) && pa > 0) { const couts = chargerPublie('vinted_buyprice_by_num', {}) || {}; if (couts[numero] == null || str(couts[numero]) === '') save('vinted_buyprice_by_num', { ...couts, [numero]: String(Math.round(pa * 100) / 100).replace('.', ',') }); }
  emettreClesRelues(['vinted_used_numeros', 'vrm_fiches_neuves', 'vinted_buyprice_by_num']);
  let photosOk = !photos.length;
  // « Marquer mes photos » : la marque porte l'id de CETTE fiche — posée après la réservation (`photosDe`).
  let finales = photos;
  // (1er déc., etagere-a-poster) « Marquer mes photos » : la marque À CLÉ du vendeur (src/enAttente/filigraneCle.js) — sa clé
  // (`vrm_cle_marque`, tirée une fois, rangée dans SA ligne) et l'identifiant opaque du dossier. L'ancienne marque (le N°, une
  // graine commune) n'est plus posée ; elle reste LUE pour les photos déjà marquées.
  if (marquer && photos.length && typeof c.photosDe === 'function' && fiche.marqueId) {
    try { const cle = cleMarqueVendeur(); const { marquerPhotosCle } = await import('../enAttente/photos.js');
      // (9 déc., atelier-vente) `surMarque(fait, total)` : l'atelier montre « Marquage · n sur N » — photo par photo, chaque
      // pas est une marque RÉELLEMENT posée (une photo ratée ⇒ aucune n'est dite marquée, comme avant).
      let m = null;
      if (cle && typeof c.surMarque === 'function') {
        // (16 déc.) toutes ensemble (les Workers en parallèle), « n sur N » à chaque photo marquée
        m = await marquerPhotosCle(photos, { cle, id: fiche.marqueId, surUne: (fait, total, u) => { try { c.surMarque(fait, total, u, numero); } catch (_) {} } });
      } else m = cle ? await marquerPhotosCle(photos, { cle, id: fiche.marqueId }) : null;
      if (Array.isArray(m) && m.length === photos.length) finales = m; } catch (_) { finales = photos; }
  }
  // Marquée pour de vrai (toutes les photos) : la fiche le dit — seule une fiche marquée peut être reconnue par sa marque.
  if (finales !== photos) { const t2 = chargerPublie('vrm_fiches_neuves', {}) || {}; if (t2[id]) { fiche.marquees = true; save('vrm_fiches_neuves', { ...t2, [id]: { ...t2[id], marquees: true } }); } }
  // (17 déc., studio-suite — Julien : « après le filigrane je suis bloqué ici, on ne me propose plus rien ») La fiche EXISTE (N°
  // réservé, marque posée) : l'atelier montre la suite TOUT DE SUITE (`surFiche`), pendant que le registre et le rangement des
  // photos (`ajouterPhotosDossier`, des secondes sur un téléphone) continuent ; leur issue arrive ensuite avec le retour.
  if (typeof c.surFiche === 'function') { try { c.surFiche({ ok: true, numero, id, fiche: { ...fiche, ...(c.atelier === 'article' || c.atelier === 'vrac' ? { numeroPar: saisi0 ? 'moi' : 'vrm' } : {}) }, finales, enCours: true }); } catch (_) {} }
  // (11 déc., lot studio-photo-11dec) LE REGISTRE : chaque photo produite, inscrite sur SA fiche (id de la photo, SHA-256 des octets
  // exacts, empreinte perceptuelle) — src/atelier/reconnaissance.js. Le N° et l'identifiant du filigrane sont ceux de la fiche ;
  // d'où vient le N° (`numeroPar` : 'vrm' | 'moi') et quand (`creeAt`) se lisent sur elle.
  if (c.atelier === 'article' || c.atelier === 'vrac') {
    try { const { registrePhotos } = await import('../enAttente/photos.js'); const reg = await registrePhotos(finales, ids);
      const t3 = chargerPublie('vrm_fiches_neuves', {}) || {}; if (t3[id]) { fiche.registre = reg; fiche.numeroPar = saisi0 ? 'moi' : 'vrm'; save('vrm_fiches_neuves', { ...t3, [id]: { ...t3[id], registre: reg, numeroPar: fiche.numeroPar } }); emettreClesRelues(['vrm_fiches_neuves']); } } catch (_) {}
  }
  if (photos.length) {
    try { const { ajouterPhotosDossier } = await import('../studioPhoto.js');
      const r = await ajouterPhotosDossier(STUDIO_BASE, cleNum(numero), numero, finales.map((img, i) => ({ id: ids[i], img, at: fiche.creeAt })));
      photosOk = !!(r && r.ok); } catch (_) { photosOk = false; }
  }
  try { window.dispatchEvent(new CustomEvent('vrm:en-attente')); } catch (_) {}
  // (7 déc., lot reglages-donnees) `finales` : les images RÉELLEMENT écrites (marquées ou non) — « Réessayer » réécrit
  // exactement celles-ci (jamais des photos sans marque dans un dossier dit « marqué »).
  return { ok: true, numero, id, fiche, photosOk, finales };
}
// ⟦← App.jsx #11⟧
// Les candidats de la recherche par photo (src/RecherchePhoto.jsx) : la 1re
// photo de chaque annonce EN LIGNE (la règle `lireLignesEnLigne`, §11) et de
// chaque fiche N° (`vinted_annonce_numeros`), une entrée par ANNONCE (son id,
// jamais son titre, §5). Le N° vient de la fiche de CETTE annonce ; « vendue »
// seulement PROUVÉE (`lirePreuvesVenteVinted`). Ses comptes cherchés seulement
// (`comptesRecherche`). `null` = rien n'a pu être lu (pas su ≠ aucune annonce).
async function lireCandidatsPhoto(comptes) {
  const okUid = comptesRecherche(comptes);
  const duCompte = (u) => !okUid || u == null || u === '' || okUid.has(String(u));
  const uidDe = (r) => (/^harvest_([^_]+)_listings$/.exec(String((r && r.id) || '')) || [])[1] || null;
  const fiches = load('vinted_annonce_numeros', {}) || {};
  let rows = null;
  // (6 nov.) La lecture projetée des dressings (`lireDressings`, vitesse 2) : jamais la ligne entière.
  try { const j = await lireDressings((q) => lireBaseRelue(`${SUPABASE_URL}/rest/v1/${q}`), { uids: okUid ? [...okUid] : null }); rows = Array.isArray(j) ? j : null; } catch (_) { rows = null; }
  const preuves = await lirePreuvesVenteVinted().catch(() => null);
  if (rows === null && !Object.keys(fiches).length) return null;
  const labels = load('vinted_account_labels', {}) || {};
  const nom = (u) => { if (u == null || u === '') return ''; const a = (comptes || []).find((x) => String(x.vinted_user_id) === String(u)); return labels[String(u)] || (a && a.login) || ''; };
  const photoDe = (x) => (typeof x === 'string' ? x : (x && typeof x.url === 'string' ? x.url : ''));
  const par = new Map(), raisons = [];
  let enLigne = null;
  if (rows) {
    try {
      const lu = await lireLignesEnLigne(rows.filter((r) => duCompte(uidDe(r))));
      enLigne = new Set();
      const ajouter = (it, uid, etat) => { const id = String(it.id); if (par.has(id)) return; const f = fiches[id]; par.set(id, { cle: id, url: photoDe(it.photo), titre: it.title || '', compte: nom(uid), numero: f && f.numero ? String(f.numero) : '', etat }); };
      for (const r of lu.lignes) { const p = (r.data && r.data.payload) || {}; for (const it of (p.items || [])) { if (!it || it.id == null || it.is_closed || it.is_hidden || it.is_draft) continue; enLigne.add(String(it.id)); ajouter(it, uidDe(r), 'en-ligne'); } }
      for (const [uid, l] of lu.aConfirmer.entries()) for (const it of (l || [])) if (it && it.id != null) ajouter(it, uid, 'a-confirmer');
    } catch (_) { enLigne = null; }
  }
  if (enLigne === null) raisons.push(trOu('gd.enLignePasLues', 'Tes annonces en ligne n’ont pas pu être lues : seules tes fiches N° sont comparées.'));
  const vendus = preuves && preuves.vendus instanceof Set ? preuves.vendus : null;
  for (const [id, f] of Object.entries(fiches)) {
    if (!f || par.has(String(id)) || !duCompte(f.accountId)) continue;
    const etat = vendus && vendus.has(String(id)) ? 'vendue' : (enLigne ? 'hors-ligne' : 'pas-su');
    par.set(String(id), { cle: String(id), url: photoDe(f.photo), titre: f.title || '', compte: nom(f.accountId), numero: f.numero ? String(f.numero) : '', etat });
  }
  return { candidats: [...par.values()], raisons };
}
// ⟦← App.jsx #12⟧
// UN site, sans confirmation (déjà donnée). Rend l'issue ({ statut }) ou { statut: 'onglet' }.
let __raLbcOuvert = 0;
async function retirerUnSiteRA(site, art) {
  const owner = RA.owner;
  if (!owner || (AUTH.user?.id || '') !== owner) return { statut: 'arrete', texte: 'pas tenté — arrêté' };
  majRA((r) => ({ enCours: site.cle, gardes: { ...r.gardes, [site.cle]: { art: { numero: art.numero, venduSur: art.venduSur, titre: art.titre, photo: art.photo, douteuse: art.douteuse }, site: { ...site } } }, touches: new Set([...r.touches, String(art.numero)]) }));
  let issue;
  try {
    if (site.moyen === 'lbc') {
      // (20 nov., décision de Julien) Supprimer de Leboncoin se fait dans le panneau de l'extension : UN onglet
      // leboncoin.fr s'ouvre sur toutes les annonces Leboncoin à retirer (par identité) ; la ligne reste « à faire
      // sur Leboncoin » jusqu'à la relecture de « Mes annonces ». Rien n'est supprimé d'ici.
      if (!__raLbcOuvert || Date.now() - __raLbcOuvert > 10000) {
        __raLbcOuvert = Date.now();
        const ids = [...new Set(Object.values(sitesRA()).filter((x) => x.s && x.s.moyen === 'lbc' && x.s.id).map((x) => String(x.s.id)))];
        ouvrirPanneau({ site: 'leboncoin', compte: String(site.compte || '').replace(/^lbc-account:/i, '') || '*', page: 'annonces', ids: ids.length ? ids : [String(site.id)], action: 'supprimer' });
      }
      const rep = { accepte: false, code: 'panneau', raison: tr('actionsExt.phrase', { site: 'Leboncoin' }) };
      if (rep) {
        const avant = RA.attente[site.cle];
        majRA((r) => ({ enCours: null, attente: { ...r.attente, [site.cle]: { raison: String(rep.raison || ''), at: Date.now(), n: ((avant && avant.n) || 0) + 1 } } }));
        return { statut: 'onglet', texte: String(rep.raison || '') };
      }
      issue = issueLbc(rep);
    } else if (site.moyen === 'ebay') {
      if (__retraitEbayAutoTentes.has(String(site.id))) issue = { statut: 'incertain', texte: trOu('gd.retraitEbayAuto', 'le retrait automatique d’eBay s’en occupe déjà — regarde sur eBay') };
      else {
        __retraitEbayAutoTentes.add(String(site.id));   // le passage automatique ne la doublera pas
        let code = 0, j = null;
        try {
          const r = await fetch('/api/ebay', { method: 'POST', headers: { 'content-type': 'application/json', ...enTeteSession() }, body: JSON.stringify({ action: 'retirer', itemId: String(site.id), confirme: true, ...corpsCompteEbay(site.compte) }) });
          code = r && Number.isFinite(r.status) ? r.status : 0; j = await r.json().catch(() => null);
        } catch (_) { code = 0; j = null; }
        issue = issueEbay(code, j);
        if (issue.statut === 'refuse') __retraitEbayAutoTentes.delete(String(site.id));   // rien n'est parti : la place est rendue
      }
    } else issue = { statut: 'refuse', texte: trOu('gd.pasDeVoie', 'pas de voie pour ce site') };
  } catch (_) { issue = { statut: 'incertain', texte: trOu('gd.demandeCoupee', 'la demande a été coupée — regarde sur le site avant de recommencer') }; }
  majRA((r) => { const att = { ...r.attente }; delete att[site.cle]; return { enCours: null, attente: att, resultats: { ...r.resultats, [site.cle]: { ...issue, plateforme: site.plateforme, compte: site.compte, at: Date.now() } } }; });
  return issue;
}
// ⟦← App.jsx #13⟧
// « Tout retirer (N) » : une confirmation, puis un par un ; « Tout arrêter » finit celui en cours.
// Un site qui ne passe pas arrête CE site (la suivante échouerait pareil) ; les autres continuent.
const NOMS_SITES_RA = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective' };
async function toutRetirerRA() {
  if (RA.enCours || RA.serie) return;
  const tous = sitesRA();
  const items = listeRA().serie.map((x) => tous[x.cle]).filter(Boolean);
  if (!items.length || !(await confirmerRA(items))) return;
  const acc = accompagner('annonce.retirer', { total: items.length, arretable: true });
  majRA({ serie: { fait: 0, total: items.length, arret: false } });
  const t = journalRA(items);
  const stop = new Set(), issues = [];
  let ok = 0;
  try {
    for (let i = 0; i < items.length; i++) {
      const { a, s } = items[i];
      acc.pendant(i, { etape: [NOMS_SITES_RA[s.plateforme] || s.plateforme || '', a && a.num ? 'N° ' + a.num : ''].filter(Boolean).join(' · ') });   // (29 déc.) l'étape dite : le site en cours
      if (acc.arretDemande()) majRA((r) => ({ serie: { ...r.serie, arret: true } }));
      let r;
      if (RA.serie && RA.serie.arret) r = { statut: 'arrete', texte: 'pas tenté — arrêté' };
      else if (stop.has(s.plateforme)) r = { statut: 'arrete', texte: trOu('gd.pasTente', 'pas tenté — la précédente sur ce site n’est pas passée') };
      else r = await retirerUnSiteRA(s, a);
      finJournalRA(t, s, r); issues.push({ s, r });
      if (r.statut === 'retire') ok++; else if (r.statut !== 'arrete') stop.add(s.plateforme);
      majRA((x) => ({ serie: { ...x.serie, fait: i + 1 } }));
    }
  } finally {
    clotJournalRA(t);
    majRA({ serie: null });
  }
  const pasFaits = issues.filter((x) => x.r.statut !== 'retire' && x.r.statut !== 'onglet' && x.r.statut !== 'arrete');
  if (pasFaits.length) acc.echec({ raison: pasFaits[0].r.texte, acc: pasFaits[0].r.statut === 'incertain' ? 'pasSu' : 'refus' });
  else if (ok) acc.fini({ n: ok }); else acc.oublier();
  if (ok) { await relireApresRA(issues); try { window.dispatchEvent(new CustomEvent('vrm:ebay-maj')); } catch (_) {} }
}
export { lireExtraFiche, creerArticleEnAttente, retirerUnSiteRA, toutRetirerRA, chercherPlaceTampon, dupliquerNumero, lireCandidatsPhoto };
