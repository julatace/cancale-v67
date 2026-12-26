// ════════════════════════════════════════════════════════════════════════════
//  eBAY › RÉGLAGES DE VENTE (9 déc. 2026, lot ebay-reglages-vente) — Julien : « fais tout »
// ════════════════════════════════════════════════════════════════════════════
// Quatre réglages, chacun par la route `api/ebay.js` (actions par PARAMÈTRE, aucune 13e fonction) :
//   1. « Vente à l'étranger gérée par eBay » : LU, jamais écrit. Vérifié le 9 déc. 2026 (aide eBay.fr, ids 4182 et
//      4057 ; doc Account API, type FulfillmentPolicy) : le « Service de livraison internationale » d'eBay n'est ouvert
//      qu'aux vendeurs situés au Royaume-Uni et aux États-Unis, et c'est un réglage du COMPTE (Seller Hub), pas un
//      champ de la politique d'expédition (`globalShipping` = l'ancien Global Shipping Program, retiré). Pour eBay.fr
//      (et .de, .it, .es) : il N'EXISTE PAS — la page le dit, rien n'est envoyé. §2.8 : VRM n'achète aucune étiquette.
//   2. « Filtrer les acheteurs à risque » : les exigences acheteurs OFFICIELLES d'eBay (Trading GetUserPreferences /
//      SetUserPreferences, conteneur `BuyerRequirementPreferences`), lues, montrées, changées sur SON toucher, puis
//      RELUES : « fait » seulement si eBay rend la valeur posée. Rien n'est écrit qu'eBay n'a pas d'abord rendu (un
//      conteneur absent ⇒ « pas su », aucun bouton). Aucune liste noire maison, aucun jugement par ressemblance.
//      ⚠️ NON MESURÉ : la forme vient de la doc Trading (developer.ebay.com injoignable de la session du 9 déc.).
//   3. « Règles de retour en un toucher » : aucun / 14 / 30 jours, qui paie le renvoi ⇒ la politique de retour du
//      compte (Account API `return_policy`, trouvée à l'identique ou créée), puis « appliquer à toutes mes annonces »
//      (ReviseItem, `SellerReturnProfile` — ou le bloc `ReturnPolicy` pour un compte sans politiques) : le NOMBRE
//      d'annonces touchées est lu en entier et montré avant ; la route exige SON confirmé ET ce nombre (changé ⇒ rien).
//   4. « Enchères » : une annonce à prix fixe EN LIGNE (identité = son SKU `VRM-{n°}`) passe aux enchères : prix de
//      départ ET prix de réserve JAMAIS sous le plancher (prix mini, sinon ta règle générale, `src/gardePrix.js`
//      gardePlancher ; le plus haut de celui publié par l'app et de celui que l'app recalcule) ; aucun plancher ⇒
//      REFUSÉ et dit. Durée 1/3/5/7/10 j, fin à l'heure QU'IL choisit (début programmé = fin − durée). Les frais d'eBay
//      (dont la réserve) sont lus par VerifyAddItem et montrés AVANT ; au lancement, revérifiés (plus chers ⇒ rien).
//      L'annonce à prix fixe est terminée PUIS l'enchère créée (UUID : un second envoi n'en crée pas deux) — jamais
//      deux annonces de la même paire en même temps. Le SKU est gardé : une vente retire les autres sites.
//      §2.8 : aucun bloc de livraison n'est envoyé (ni port, ni « livraison gratuite ») : livraison gérée par eBay.
// Tout geste qui écrit exige `confirme: true` (vérifié ICI). Données de banc INVENTÉES (scripts/audit-ebay-reglages-vente.cjs).
// ════════════════════════════════════════════════════════════════════════════
import { clientEbay, annoncesDe, numDeAnnonce, lectureVendeur, refDe } from './ebay-automatismes.js';
import { planchersDit, plancherEbay, majorationDe } from '../../src/ebay/automatismes.js';
import { gardePlancher, gardeCentimes } from '../../src/gardePrix.js';
import { centimes as centimesRel } from './ebay-relance.js';
import { lienAnnonce } from './ebay-marches.js';
import { impayesAutoVoulu } from '../../src/ebay/gerer/regles.js';   // (24 déc.) les délais proposés : la même source que l'écran

// Les choix qu'eBay accepte : la MÊME source que l'app (src/ebay/reglagesVente.js).
import { DUREES, RETOURS, PAYEURS, APPLIQUER_PAR_APPEL } from '../../src/ebay/reglagesVente.js';
import { ouvrirPrixRef } from './prix-reference.js';   // (23 déc.) le prix de référence de SA règle générale
export { DUREES, RETOURS, PAYEURS, APPLIQUER_PAR_APPEL };
export const PAGES_MAX = 10;                    // 2 000 annonces en ligne lues au plus
export const AVANCE_MIN_MS = 15 * 60000;        // un début programmé : 15 min à 3 semaines (règle d'eBay)
export const AVANCE_MAX_MS = 21 * 864e5;
export const IMPAYES_COMPTES = Object.freeze([2, 3, 4, 5]);
export const IMPAYES_PERIODES = Object.freeze(['Days_30', 'Days_180', 'Days_360']);

// 1. LE PROGRAMME D'ENVOI INTERNATIONAL D'eBAY, PAR SITE (vérifié le 9 déc. 2026, sources dans l'en-tête).
export const INTERNATIONAL_VERIFIE_LE = '2026-12-09';
export const INTERNATIONAL = Object.freeze({
  EBAY_FR: 'absent', EBAY_DE: 'absent', EBAY_IT: 'absent', EBAY_ES: 'absent',
  EBAY_GB: 'compte', EBAY_US: 'compte',
});
export const internationalDe = (marketplace) => INTERNATIONAL[String(marketplace || '')] || 'pas-su';

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const balise = (src, t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>').exec(String(src || '')); return m ? m[1].trim() : null; };
const montant = (c) => (c / 100).toFixed(2);
const ID = /^\d{9,19}$/;
const UUID = /^[0-9A-F]{32}$/;
const refus = (status, reason, error, plus) => ({ status, body: { ok: false, reason, error, ...(plus || {}) } });
const RIEN = ' Rien n\'a été envoyé à eBay.';

// Les frais d'un Verify : chaque <Fee> nommé (jamais additionnés : `ListingFee` EST le total), en centimes.
export function fraisDe(xml) {
  const bloc = balise(xml, 'Fees');
  if (bloc == null) return null;
  const lignes = []; let m;
  const re = /<Fee>\s*<Name>([^<]*)<\/Name>\s*<Fee\b[^>]*>\s*([\d.]+)\s*<\/Fee>/g;
  while ((m = re.exec(bloc))) { const c = Math.round(Number(m[2]) * 100); if (Number.isFinite(c)) lignes.push({ nom: m[1].trim(), c }); }
  const tot = lignes.find((l) => /^ListingFee$/i.test(l.nom));
  const res = lignes.find((l) => /^ReserveFee$/i.test(l.nom));
  return { totalC: tot ? tot.c : null, reserveC: res ? res.c : 0, lignes: lignes.filter((l) => l.c > 0 && !/^ListingFee$/i.test(l.nom)) };
}

// ── LES ANNONCES EN LIGNE, LUES EN ENTIER (sinon `null` : un nombre partiel ne se montre jamais) ──
async function annoncesEnLigne(client, mk, marche, planchers, maj, pr = null) {
  const out = [];
  for (let p = 1; p <= PAGES_MAX; p++) {
    const r = await client.trading('GetMyeBaySelling', `<ActiveList><Include>true</Include><Pagination><EntriesPerPage>200</EntriesPerPage><PageNumber>${p}</PageNumber></Pagination></ActiveList>`);
    if (!r.ok) return null;
    const l = annoncesDe(r.xml, 'ActiveList');
    if (l === null) { if (p === 1 && !/<ActiveList>/.test(r.xml)) return []; return null; }
    const pages = Number(balise(balise(r.xml, 'ActiveList'), 'TotalNumberOfPages'));
    for (const a of l) {
      const num = mk === undefined ? '' : numDeAnnonce(a, mk);
      const pl = num && planchers ? plancherEbay(planchers, num, maj, pr ? pr.de('ebay:' + String(a.itemId), centimesRel(a.prix)) : centimesRel(a.prix)) : null;
      out.push({ itemId: a.itemId, titre: a.titre, prixC: gardeCentimes(a.prix), devise: a.devise || '', num, plancherC: pl ? pl.c : null, prixMiniC: pl && pl.de === 'mini' ? pl.c : null, photo: a.photo || '', url: lienAnnonce(marche, a.itemId) });
    }
    if (!(pages > p)) { if (!(pages >= 1) && l.length >= 200) return null; return out; }
  }
  return null;
}

// ── 2. LES EXIGENCES ACHETEURS (lecture : le conteneur rendu par eBay, ou null = pas su) ──
export function lireExigences(xml) {
  const c = balise(xml, 'BuyerRequirementPreferences');
  if (c == null) return null;
  const pays = balise(c, 'ShipToRegistrationCountry');
  const imp = balise(c, 'MaximumUnpaidItemStrikesInfo');
  const n = imp != null ? Number(balise(imp, 'Count')) : null;
  const per = imp != null ? balise(imp, 'Period') : null;
  return {
    pays: pays == null ? null : /^true$/i.test(pays),
    impayes: imp == null ? { actif: false, nombre: null, periode: null } : { actif: true, nombre: Number.isInteger(n) ? n : null, periode: per || null },
    brut: c,
  };
}
// Le conteneur à renvoyer : CE qu'eBay a rendu (aucun enfant perdu), seuls les deux réglages remplacés.
export function xmlExigences(brut, voulu) {
  let c = String(brut || '');
  const pose = (tag, inner) => { const re = new RegExp('<' + tag + '(?:\\s[^>]*)?>[\\s\\S]*?</' + tag + '>'); c = re.test(c) ? c.replace(re, inner) : c + inner; };
  if (voulu.pays != null) pose('ShipToRegistrationCountry', `<ShipToRegistrationCountry>${voulu.pays ? 'true' : 'false'}</ShipToRegistrationCountry>`);
  if (voulu.impayes) {
    if (voulu.impayes.actif) pose('MaximumUnpaidItemStrikesInfo', `<MaximumUnpaidItemStrikesInfo><Count>${voulu.impayes.nombre}</Count><Period>${voulu.impayes.periode}</Period></MaximumUnpaidItemStrikesInfo>`);
    else c = c.replace(/<MaximumUnpaidItemStrikesInfo(?:\s[^>]*)?>[\s\S]*?<\/MaximumUnpaidItemStrikesInfo>/, '');
  }
  return `<BuyerRequirementPreferences>${c}</BuyerRequirementPreferences>`;
}
export function exigencesVoulues(e) {
  const v = obj(e);
  if (!v) return null;
  const out = {};
  if (v.pays != null) { if (typeof v.pays !== 'boolean') return null; out.pays = v.pays; }
  if (v.impayes != null) {
    const i = obj(v.impayes); if (!i || typeof i.actif !== 'boolean') return null;
    if (i.actif) { const n = Number(i.nombre); if (!IMPAYES_COMPTES.includes(n) || !IMPAYES_PERIODES.includes(String(i.periode))) return null; out.impayes = { actif: true, nombre: n, periode: String(i.periode) }; }
    else out.impayes = { actif: false };
  }
  return Object.keys(out).length ? out : null;
}
// ── 5. (24 déc., ebay-lancement) LES IMPAYÉS : le réglage NATIF d'eBay (Unpaid Item Preferences) ──
// Doc (lue le 24 déc. 2026) : developer.ebay.com/api-docs/user-guides/static/trading-user-guide/unpaid-item-prefs.html —
// conteneur `UnpaidItemAssistancePreferences` de GetUserPreferences / SetUserPreferences : `OptInStatus` (eBay annule seul une
// commande impayée), `DelayBeforeOpeningDispute` (jours, de 4 à 30), `AutoRelist` (eBay remet l'article en vente après).
// C'est eBay qui annule et remet en vente ; VRM lit, montre, change sur SON toucher confirmé, puis RELIT.
// ⚠️ NON MESURÉ : le nom du drapeau de lecture (`ShowUnpaidItemAssistancePreference`) vient de la référence Trading ; aucun
// appel réel d'ici. Conteneur absent de la réponse ⇒ « pas su », aucun bouton.
export function lireImpayesAuto(xml) {
  const c = balise(xml, 'UnpaidItemAssistancePreferences');
  if (c == null) return null;
  const opt = balise(c, 'OptInStatus'), del = balise(c, 'DelayBeforeOpeningDispute'), rel = balise(c, 'AutoRelist');
  const d = del != null && /^\d{1,2}$/.test(del) ? Number(del) : null;
  return { actif: opt == null ? null : /^true$/i.test(opt), delai: d, remettre: rel == null ? null : /^true$/i.test(rel) };
}
export function xmlImpayesAuto(v) {
  if (!v) return '';
  if (!v.actif) return '<UnpaidItemAssistancePreferences><OptInStatus>false</OptInStatus></UnpaidItemAssistancePreferences>';
  return `<UnpaidItemAssistancePreferences><OptInStatus>true</OptInStatus><DelayBeforeOpeningDispute>${v.delai}</DelayBeforeOpeningDispute><AutoRelist>${v.remettre ? 'true' : 'false'}</AutoRelist></UnpaidItemAssistancePreferences>`;
}
const impayesTenus = (lu, v) => !!lu && lu.actif === v.actif && (!v.actif || (lu.delai === v.delai && lu.remettre === v.remettre));
const exigencesTenues = (lu, voulu) => !!lu && (voulu.pays == null || lu.pays === voulu.pays)
  && (!voulu.impayes || (voulu.impayes.actif ? lu.impayes.actif && lu.impayes.nombre === voulu.impayes.nombre && lu.impayes.periode === voulu.impayes.periode : !lu.impayes.actif));

// ── 3. LA POLITIQUE DE RETOUR VOULUE ──
export function retourVoulu(b, compte) {
  const choix = String(b && b.retour != null ? b.retour : '');
  if (!RETOURS.includes(choix)) return { err: 'Retours : aucun, 14 ou 30 jours.' + RIEN };
  if (choix === 'aucun') {
    if (compte && compte.type === 'pro') return { err: 'Un vendeur professionnel doit accepter les retours (14 jours au moins, droit de rétractation).' + RIEN };
    return { r: { acceptes: false } };
  }
  const qui = String((b && b.payePar) || '');
  if (!PAYEURS.includes(qui)) return { err: 'Dis qui paie le renvoi (l\'acheteur ou toi).' + RIEN };
  return { r: { acceptes: true, jours: Number(choix), payePar: qui } };
}
const memeRetour = (p, r) => !!p && (r.acceptes ? p.returnsAccepted === true && p.returnPeriod && Number(p.returnPeriod.value) === r.jours && String(p.returnPeriod.unit || 'DAY') === 'DAY'
  && String(p.returnShippingCostPayer || '') === (r.payePar === 'Seller' ? 'SELLER' : 'BUYER') : p.returnsAccepted === false);
const nomRetour = (r) => (r.acceptes ? `VRM · retours ${r.jours} j · ${r.payePar === 'Seller' ? 'vendeur' : 'acheteur'}` : 'VRM · sans retour');
const xmlRetour = (r, profilId) => (profilId
  ? `<SellerProfiles><SellerReturnProfile><ReturnProfileID>${profilId}</ReturnProfileID></SellerReturnProfile></SellerProfiles>`
  : r.acceptes
    ? `<ReturnPolicy><ReturnsAcceptedOption>ReturnsAccepted</ReturnsAcceptedOption><ReturnsWithinOption>Days_${r.jours}</ReturnsWithinOption><ShippingCostPaidByOption>${r.payePar}</ShippingCostPaidByOption></ReturnPolicy>`
    : '<ReturnPolicy><ReturnsAcceptedOption>ReturnsNotAccepted</ReturnsAcceptedOption></ReturnPolicy>');

// ── 4. L'ENCHÈRE : l'heure, le plancher, le corps ──
// La fin voulue (ISO) et la durée ⇒ le début programmé (ISO) ; `null` début = maintenant. Rend { debut, fin } ou { err }.
export function heuresEnchere({ fin, duree, maintenant = Date.now() }) {
  const d = Number(duree);
  if (!DUREES.includes(d)) return { err: 'Durée des enchères : 1, 3, 5, 7 ou 10 jours.' + RIEN };
  if (fin == null || fin === '') return { debut: null, fin: new Date(maintenant + d * 864e5).toISOString() };
  const f = Date.parse(String(fin));
  if (!Number.isFinite(f)) return { err: 'Heure de fin illisible.' + RIEN };
  const debut = f - d * 864e5;
  if (debut < maintenant + AVANCE_MIN_MS) return { err: 'Cette fin est trop proche : avec cette durée, l\'enchère devrait déjà avoir commencé. Choisis un jour plus tard.' + RIEN, raison: 'trop-tot' };
  if (debut > maintenant + AVANCE_MAX_MS) return { err: 'eBay programme une mise en ligne au plus 3 semaines à l\'avance : choisis une fin plus proche.' + RIEN, raison: 'trop-tard' };
  return { debut: new Date(debut).toISOString(), fin: new Date(f).toISOString() };
}
// LE PLANCHER : le plus HAUT de ce que le serveur sait (publication de l'app) et de ce que l'app recalcule
// (`plancherC`, sa fiche) ; aucun des deux ⇒ null. Ensuite, le prix de départ ET la réserve ne descendent jamais dessous.
export function plancherEnchere(serveurC, appC) {
  const s = Number.isInteger(serveurC) && serveurC > 0 ? serveurC : null;
  const a = Number.isInteger(appC) && appC > 0 && appC < 1e8 ? appC : null;
  return s == null ? a : a == null ? s : Math.max(s, a);
}
// (23 déc., lot idees-dix, « enchères pour les articles rares ») Un DÉPART BAS (sous le plancher) n'est permis que si la
// RÉSERVE est au moins SON prix mini (`prixMiniC`, posé par lui — jamais l'achat + 10 %) : eBay ne vend pas sous la réserve,
// l'article ne part donc jamais sous son prix mini. Pas de prix mini ⇒ départ bas refusé et dit.
export function jugerEnchere({ departC, reserveC, plancherC, prixMiniC = null }) {
  if (!Number.isInteger(departC) || departC < 100) return { ok: false, raison: 'depart', err: 'Prix de départ illisible (1 € au moins).' + RIEN };
  if (reserveC != null && !Number.isInteger(reserveC)) return { ok: false, raison: 'reserve', err: 'Prix de réserve illisible.' + RIEN };
  if (!Number.isInteger(plancherC)) return { ok: false, raison: 'sans-plancher', err: 'Aucun plancher (ni prix mini, ni ta règle générale) : VRM ne met pas cette annonce aux enchères. Pose son prix mini ou ta règle générale.' + RIEN };
  if (departC < plancherC) {
    const mini = Number.isInteger(prixMiniC) && prixMiniC > 0 ? prixMiniC : null;
    if (mini == null) return { ok: false, raison: 'depart-sous-plancher', plancherC, err: `Prix de départ sous ton plancher (${montant(plancherC)} €). Pour un départ bas, pose le prix mini de l'article : il deviendra la réserve.` + RIEN };
    if (reserveC == null || reserveC < Math.max(plancherC, mini)) return { ok: false, raison: 'reserve-sous-mini', plancherC, err: `Départ bas : la réserve doit être au moins ton prix mini (${montant(Math.max(plancherC, mini))} €).` + RIEN };
  }
  if (reserveC != null && reserveC < plancherC) return { ok: false, raison: 'reserve-sous-plancher', plancherC, err: `Prix de réserve sous ton plancher (${montant(plancherC)} €).` + RIEN };
  if (reserveC != null && reserveC <= departC) return { ok: false, raison: 'reserve-basse', err: 'Le prix de réserve doit dépasser le prix de départ (règle d\'eBay).' + RIEN };
  return { ok: true, plancherC };
}
// Le corps AddItem de l'enchère, recopié de l'annonce RELUE (GetItem) : ce que l'annonce dit d'elle-même, jamais ce que
// le navigateur envoie, sauf les prix, la durée et l'heure — validés plus haut. AUCUN bloc de livraison (§2.8).
export function corpsEnchere(itemXml, { departC, reserveC, duree, debut, devise, uuid }) {
  const it = (/<Item>([\s\S]*)<\/Item>/.exec(String(itemXml || '')) || [])[1];
  if (!it) return null;
  const s = it.replace(/<Variations>[\s\S]*?<\/Variations>/g, '');
  const brut = (t) => { const m = new RegExp('<' + t + '(?:\\s[^>]*)?>[\\s\\S]*?</' + t + '>').exec(s); return m ? m[0] : ''; };
  const val = (t) => balise(s, t);
  const cat = balise(brut('PrimaryCategory'), 'CategoryID');
  const photos = (brut('PictureDetails').match(/<PictureURL>[^<]*<\/PictureURL>/g) || []).slice(0, 24).join('');
  const prof = brut('SellerProfiles');
  const pRet = balise(prof, 'ReturnProfileID'), pPay = balise(prof, 'PaymentProfileID');
  const retour = pRet ? '' : (() => { const r = brut('ReturnPolicy'); const a = balise(r, 'ReturnsAcceptedOption'); if (!a) return ''; const w = balise(r, 'ReturnsWithinOption'), q = balise(r, 'ShippingCostPaidByOption'); return `<ReturnPolicy><ReturnsAcceptedOption>${a}</ReturnsAcceptedOption>${w ? `<ReturnsWithinOption>${w}</ReturnsWithinOption>` : ''}${q ? `<ShippingCostPaidByOption>${q}</ShippingCostPaidByOption>` : ''}</ReturnPolicy>`; })();
  if (!val('Title') || !cat || !/^\d{1,9}$/.test(cat)) return null;
  return '<Item>'
    + `<Title>${val('Title')}</Title>` + (val('SKU') ? `<SKU>${val('SKU')}</SKU>` : '')
    + `<Description>${val('Description') || val('Title')}</Description>`
    + `<PrimaryCategory><CategoryID>${cat}</CategoryID></PrimaryCategory>`
    + `<StartPrice currencyID="${devise}">${montant(departC)}</StartPrice>` + (reserveC != null ? `<ReservePrice currencyID="${devise}">${montant(reserveC)}</ReservePrice>` : '')
    + `<Quantity>1</Quantity><ListingType>Chinese</ListingType><ListingDuration>Days_${duree}</ListingDuration>`
    + (debut ? `<ScheduleTime>${debut}</ScheduleTime>` : '')
    + `<Currency>${devise}</Currency>` + (val('Country') ? `<Country>${val('Country')}</Country>` : '') + (val('Location') ? `<Location>${val('Location')}</Location>` : '') + (val('PostalCode') ? `<PostalCode>${val('PostalCode')}</PostalCode>` : '')
    + (val('ConditionID') ? `<ConditionID>${val('ConditionID')}</ConditionID>` : '') + brut('ConditionDescriptors') + (val('ConditionDescription') ? `<ConditionDescription>${val('ConditionDescription')}</ConditionDescription>` : '')
    + (photos ? `<PictureDetails>${photos}</PictureDetails>` : '') + brut('ItemSpecifics')
    + (val('DispatchTimeMax') ? `<DispatchTimeMax>${val('DispatchTimeMax')}</DispatchTimeMax>` : '') + brut('ShippingPackageDetails')
    + (pRet || pPay ? `<SellerProfiles>${pPay ? `<SellerPaymentProfile><PaymentProfileID>${pPay}</PaymentProfileID></SellerPaymentProfile>` : ''}${pRet ? `<SellerReturnProfile><ReturnProfileID>${pRet}</ReturnProfileID></SellerReturnProfile>` : ''}</SellerProfiles>` : '')
    + retour
    + (uuid ? `<UUID>${uuid}</UUID>` : '')
    + '</Item>';
}

// ════════════════════════════════════════════════════════════════════════════
// LA ROUTE. `d` : { accessToken, lireReglageVendeur, fetcher, marche: () => marché courant, terminer(b, ctx), origine }
// ════════════════════════════════════════════════════════════════════════════
export function creerReglagesVente(d) {
  const origine = d.origine || 'https://api.ebay.com';
  const jeton = async (ctx) => { const at = await d.accessToken(ctx.owner, ctx.compte.suffixe || ''); return at && at.ok ? { token: at.token } : { ko: refus(at && at.status || 502, (at && at.reason) || 'jeton', (at && at.error) || 'Compte eBay indisponible.') }; };
  const client = (token) => clientEbay({ fetcher: d.fetcher, token, marche: d.marche(), origine });
  async function compteJson(token, chemin, { method = 'GET', corps = null } = {}) {
    try {
      const r = await d.fetcher(`${origine}/sell/account/v1/${chemin}`, { method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json', 'Content-Language': d.marche().langue || 'fr-FR', 'X-EBAY-C-MARKETPLACE-ID': d.marche().marketplace },
        ...(corps ? { body: JSON.stringify(corps) } : {}), signal: AbortSignal.timeout(method === 'GET' ? 10000 : 20000) });
      const t = await r.text().catch(() => ''); let data = null; try { data = t ? JSON.parse(t) : null; } catch (_) { data = null; }
      return { status: r.status, ok: r.ok, data };
    } catch (_) { return { status: 0, ok: false, data: null }; }
  }
  const lireExig = async (c) => { const r = await c.trading('GetUserPreferences', '<ShowBuyerRequirementPreferences>true</ShowBuyerRequirementPreferences>'); return r.ok ? lireExigences(r.xml) : null; };
  const politiquesActives = async (token) => { const r = await compteJson(token, 'program/get_opted_in_programs'); if (!r.ok || !r.data) return null; return (Array.isArray(r.data.programs) ? r.data.programs : []).some((p) => p && p.programType === 'SELLING_POLICY_MANAGEMENT'); };
  const lirePolRetour = async (token) => { const r = await compteJson(token, `return_policy?marketplace_id=${d.marche().marketplace}`); return r.ok && r.data && Array.isArray(r.data.returnPolicies) ? r.data.returnPolicies : null; };
  const vendeur = async (ctx) => { const lv = await lectureVendeur({ owner: ctx.owner, lireReglageVendeur: d.lireReglageVendeur }); const pd = lv.planchers === undefined ? 'pas-su' : planchersDit(lv.planchers); return { lv, planchers: pd ? null : lv.planchers, maj: majorationDe(lv.majoration, refDe(ctx.compte)) }; };

  // LIRE : les quatre réglages et ses annonces en ligne (comptées en ENTIER, avec N° et plancher).
  async function lire(b, ctx) {
    const marche = d.marche();
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const c = client(j.token);
    const v = await vendeur(ctx);
    const [exig, actives, pols, annonces] = await Promise.all([lireExig(c), politiquesActives(j.token), lirePolRetour(j.token), annoncesEnLigne(c, v.lv.mk, marche, v.planchers, v.maj, await ouvrirPrixRef({ lireDonnee: d.lireDonnee, owner: ctx.owner }))]);
    return { status: 200, body: { ok: true,
      international: { etat: internationalDe(marche.marketplace), site: marche.marketplace, verifieLe: INTERNATIONAL_VERIFIE_LE },
      exigences: exig ? { pays: exig.pays, impayes: exig.impayes } : null,
      retours: { politiquesActives: actives, politiques: pols ? pols.map((p) => ({ id: String(p.returnPolicyId || ''), nom: String(p.name || ''), acceptes: p.returnsAccepted === true, jours: p.returnPeriod ? Number(p.returnPeriod.value) : null, payePar: p.returnShippingCostPayer === 'SELLER' ? 'Seller' : p.returnShippingCostPayer === 'BUYER' ? 'Buyer' : null })).filter((p) => p.id) : null },
      annonces, nAnnonces: annonces ? annonces.length : null, enEuros: marche.devise === 'EUR', planchers: v.lv.planchers === undefined ? 'pas-su' : v.planchers ? 'ok' : 'absent' } };
  }

  // 2. CHANGER les exigences : SON confirmé, le conteneur relu juste avant, puis RELU après.
  async function exigences(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Confirme le changement des exigences acheteurs.' + RIEN);
    const voulu = exigencesVoulues(b.exigences);
    if (!voulu) return refus(400, 'exigences', 'Exigences illisibles.' + RIEN);
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const c = client(j.token);
    const avant = await lireExig(c);
    if (!avant) return refus(409, 'exigences-pas-lues', 'eBay ne rend pas tes exigences acheteurs par l\'API : VRM ne les change pas sans les avoir lues. Règle-les sur eBay.' + RIEN);
    const w = await c.trading('SetUserPreferences', xmlExigences(avant.brut, voulu), true);
    if (!w.ok) return w.status === 0 ? refus(504, 'incertain', 'eBay n\'a pas répondu — relis la page avant de recommencer.') : refus(422, 'refuse', w.err || 'eBay a refusé ce réglage.');
    const apres = await lireExig(c);
    const tenu = exigencesTenues(apres, voulu);
    return { status: 200, body: { ok: tenu, etat: tenu ? 'fait' : 'incertain', exigences: apres ? { pays: apres.pays, impayes: apres.impayes } : null, ...(tenu ? {} : { reason: 'incertain', error: 'eBay a répondu, mais ne rend pas encore la valeur posée. Relis dans un moment.' }) } };
  }

  // 5. (24 déc.) LES IMPAYÉS : lire, puis changer sur SON confirmé (relu juste avant, RELU après).
  const lireImp = async (c) => { const r = await c.trading('GetUserPreferences', '<ShowUnpaidItemAssistancePreference>true</ShowUnpaidItemAssistancePreference>'); return r.ok ? lireImpayesAuto(r.xml) : null; };
  async function impayesLire(b, ctx) {
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const lu = await lireImp(client(j.token));
    return { status: 200, body: { ok: true, impayes: lu } };
  }
  async function impayesRegler(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Confirme le réglage des impayés.' + RIEN);
    const v = impayesAutoVoulu(b.impayes);
    if (!v) return refus(400, 'impayes', 'Réglage des impayés illisible.' + RIEN);
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const c = client(j.token);
    const avant = await lireImp(c);
    if (!avant) return refus(409, 'impayes-pas-lus', 'eBay ne rend pas ton réglage des impayés par l\'API : VRM ne le change pas sans l\'avoir lu. Règle-le sur eBay.' + RIEN);
    const w = await c.trading('SetUserPreferences', xmlImpayesAuto(v), true);
    if (!w.ok) return w.status === 0 ? refus(504, 'incertain', 'eBay n\'a pas répondu — relis la page avant de recommencer.') : refus(422, 'refuse', w.err || 'eBay a refusé ce réglage.');
    const apres = await lireImp(c);
    const tenu = impayesTenus(apres, v);
    return { status: 200, body: { ok: tenu, etat: tenu ? 'fait' : 'incertain', impayes: apres, ...(tenu ? {} : { reason: 'incertain', error: 'eBay a répondu, mais ne rend pas encore la valeur posée. Relis dans un instant.' }) } };
  }

  // 3a. LA POLITIQUE DE RETOUR : trouvée à l'identique, sinon créée (SON confirmé). Compte sans politiques ⇒ rien à créer.
  async function politiqueRetour(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Confirme la règle de retour.' + RIEN);
    const rv = retourVoulu(b, ctx.compte); if (rv.err) return refus(400, 'retour', rv.err);
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const actives = await politiquesActives(j.token);
    if (actives === null) return refus(503, 'pas-su', 'eBay n\'a pas dit si ton compte a des politiques de vente.' + RIEN);
    if (!actives) return { status: 200, body: { ok: true, politiqueId: null, sansPolitiques: true } };
    const pols = await lirePolRetour(j.token);
    if (!pols) return refus(503, 'pas-su', 'Tes politiques de retour n\'ont pas pu être lues.' + RIEN);
    const meme = pols.find((p) => memeRetour(p, rv.r));
    if (meme) return { status: 200, body: { ok: true, politiqueId: String(meme.returnPolicyId), cree: false, nom: String(meme.name || '') } };
    const corps = { name: nomRetour(rv.r), marketplaceId: d.marche().marketplace, categoryTypes: [{ name: 'ALL_EXCLUDING_MOTORS_VEHICLES' }], returnsAccepted: rv.r.acceptes,
      ...(rv.r.acceptes ? { returnPeriod: { value: rv.r.jours, unit: 'DAY' }, returnShippingCostPayer: rv.r.payePar === 'Seller' ? 'SELLER' : 'BUYER', refundMethod: 'MONEY_BACK' } : {}) };
    const w = await compteJson(j.token, 'return_policy', { method: 'POST', corps });
    if (w.status === 401 || w.status === 403) return refus(200, 'scope', 'eBay n\'a pas autorisé VRM à écrire tes politiques : reconnecte ton compte eBay.' + RIEN);
    if (!w.ok || !w.data || !w.data.returnPolicyId) return refus(w.status === 0 ? 504 : 422, w.status === 0 ? 'incertain' : 'refuse', (w.data && w.data.errors && w.data.errors[0] && String(w.data.errors[0].message || '').slice(0, 200)) || 'eBay a refusé de créer cette politique.');
    return { status: 200, body: { ok: true, politiqueId: String(w.data.returnPolicyId), cree: true, nom: corps.name } };
  }

  // 3b. APPLIQUER à ses annonces : un morceau de ≤ 10, chacune EN LIGNE sur ce compte, le total vu = le total relu.
  async function appliquerRetour(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Confirme : appliquer la règle de retour à tes annonces.' + RIEN);
    const rv = retourVoulu(b, ctx.compte); if (rv.err) return refus(400, 'retour', rv.err);
    const pid = b.politiqueId == null || b.politiqueId === '' ? null : String(b.politiqueId);
    if (pid != null && !/^\d{6,19}$/.test(pid)) return refus(400, 'politique', 'Politique illisible.' + RIEN);
    const ids = Array.isArray(b.itemIds) ? b.itemIds.map(String) : [];
    if (!ids.length || ids.length > APPLIQUER_PAR_APPEL || new Set(ids).size !== ids.length || !ids.every((x) => ID.test(x))) return refus(400, 'lignes', `De 1 à ${APPLIQUER_PAR_APPEL} annonces à la fois.` + RIEN);
    const nVu = Number(b.nVu);
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const c = client(j.token);
    const l = await annoncesEnLigne(c, undefined, d.marche(), null, 0);
    if (!l) return refus(503, 'pas-su', 'Tes annonces eBay n\'ont pas pu être relues en entier.' + RIEN);
    if (!(Number.isInteger(nVu) && nVu === l.length)) return refus(409, 'nombre', `Tu as maintenant ${l.length} annonces en ligne (au lieu de ${Number.isInteger(nVu) ? nVu : '—'}) : revois le nombre avant d'appliquer.` + RIEN, { n: l.length });
    const enLigne = new Set(l.map((a) => a.itemId));
    const res = [];
    for (const id of ids) {
      if (!enLigne.has(id)) { res.push({ itemId: id, etat: 'refuse', raison: 'plus-en-ligne' }); continue; }
      const w = await c.trading('ReviseItem', `<Item><ItemID>${id}</ItemID>${xmlRetour(rv.r, pid)}</Item>`, true);
      res.push({ itemId: id, etat: w.ok ? 'fait' : w.status === 0 ? 'incertain' : 'refuse', raison: w.ok ? '' : (w.err || 'refus').slice(0, 160) });
    }
    return { status: 200, body: { ok: true, lignes: res, faites: res.filter((x) => x.etat === 'fait').length } };
  }

  // 4. L'ENCHÈRE — commun à « voir les frais » et « lancer » : l'annonce relue, l'identité, le plancher, le corps.
  async function preparer(b, ctx, c) {
    const marche = d.marche();
    if (marche.devise !== 'EUR') return { ko: refus(409, 'devise', 'Ce compte eBay n\'est pas en euros : ton plancher est en euros, VRM ne fait pas d\'enchère ici.' + RIEN) };
    const id = String(b.itemId || ''); if (!ID.test(id)) return { ko: refus(400, 'annonce', 'Annonce illisible.' + RIEN) };
    const departC = gardeCentimes(b.depart); const reserveC = b.reserve == null || b.reserve === '' ? null : gardeCentimes(b.reserve);
    if (b.reserve != null && b.reserve !== '' && reserveC == null) return { ko: refus(400, 'reserve', 'Prix de réserve illisible.' + RIEN) };
    const h = heuresEnchere({ fin: b.fin, duree: b.duree });
    if (h.err) return { ko: refus(400, h.raison || 'heure', h.err) };
    const v = await vendeur(ctx);
    if (v.lv.planchers === undefined || v.lv.mk === undefined) return { ko: refus(503, 'pas-su', 'Je n\'ai pas pu relire tes numéros et tes planchers.' + RIEN) };
    const g = await c.trading('GetItem', `<ItemID>${id}</ItemID><DetailLevel>ReturnAll</DetailLevel><IncludeItemSpecifics>true</IncludeItemSpecifics>`);
    if (!g.ok) return { ko: refus(503, 'pas-su', 'eBay n\'a pas rendu cette annonce.' + RIEN) };
    const item = balise(g.xml, 'Item') || '';
    const statut = balise(balise(item, 'SellingStatus'), 'ListingStatus');
    if (statut !== 'Active') return { ko: refus(409, 'plus-en-ligne', 'Cette annonce n\'est plus en ligne.' + RIEN) };
    if (/<Variations>/.test(item)) return { ko: refus(409, 'variantes', 'Une annonce à variantes ne passe pas aux enchères.' + RIEN) };
    if (balise(item, 'ListingType') !== 'FixedPriceItem') return { ko: refus(409, 'deja-enchere', 'Cette annonce n\'est pas à prix fixe.' + RIEN) };
    const qte = Number(balise(item, 'Quantity')) - (Number(balise(balise(item, 'SellingStatus'), 'QuantitySold')) || 0);
    if (qte !== 1) return { ko: refus(409, 'quantite', 'Une enchère vend un seul exemplaire : cette annonce en porte plusieurs.' + RIEN) };
    const num = numDeAnnonce({ itemId: id, sku: balise(item, 'SKU') || '', debut: balise(balise(item, 'ListingDetails'), 'StartTime') || '' }, v.lv.mk);
    if (!num) return { ko: refus(409, 'sans-sku', 'Cette annonce n\'a pas de N° (SKU VRM-…) : VRM ne saurait pas la retirer des autres sites si elle se vend.' + RIEN) };
    const ps = v.planchers ? plancherEbay(v.planchers, num, v.maj) : null;
    const plancherC = plancherEnchere(ps ? ps.c : null, Number.isInteger(b.plancherC) ? b.plancherC : null);
    const je = jugerEnchere({ departC, reserveC, plancherC, prixMiniC: ps && ps.de === 'mini' ? ps.c : null });
    if (!je.ok) return { ko: refus(400, je.raison, je.err, { plancherC: je.plancherC ?? plancherC ?? null }) };
    return { id, num, departC, reserveC, plancherC, h, item: g.xml, devise: marche.devise, titre: (balise(item, 'Title') || '').slice(0, 120) };
  }

  async function enchereFrais(b, ctx) {
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const c = client(j.token);
    const p = await preparer(b, ctx, c); if (p.ko) return p.ko;
    const corps = corpsEnchere(p.item, { departC: p.departC, reserveC: p.reserveC, duree: Number(b.duree), debut: p.h.debut, devise: p.devise });
    if (!corps) return refus(409, 'annonce', 'Cette annonce n\'a pas pu être recopiée (titre ou catégorie absents).' + RIEN);
    const v = await c.trading('VerifyAddItem', corps, true);
    if (v.status === 0) return refus(503, 'injoignable', 'eBay injoignable.' + RIEN);
    if (!v.ok) return { status: 200, body: { ok: false, reason: 'verif', error: v.err || 'eBay refuserait cette enchère.' } };
    const f = fraisDe(v.xml);
    if (!f || f.totalC == null) return refus(502, 'frais-pas-su', 'eBay n\'a pas annoncé ses frais : je ne propose rien sans les connaître.');
    return { status: 200, body: { ok: true, frais: f, num: p.num, plancherC: p.plancherC, debut: p.h.debut, fin: p.h.fin, titre: p.titre } };
  }

  async function enchereLancer(b, ctx) {
    if (b.confirme !== true) return refus(400, 'confirmation', 'Confirme la mise aux enchères.' + RIEN);
    const uuid = String(b.uuid || '').toUpperCase(); if (!UUID.test(uuid)) return refus(400, 'uuid', 'Envoi mal formé.' + RIEN);
    const fraisVusC = Number(b.fraisVusC); if (!(Number.isInteger(fraisVusC) && fraisVusC >= 0)) return refus(400, 'frais-vus', 'Vois d\'abord les frais.' + RIEN);
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const c = client(j.token);
    const p = await preparer(b, ctx, c); if (p.ko) return p.ko;
    const corps = corpsEnchere(p.item, { departC: p.departC, reserveC: p.reserveC, duree: Number(b.duree), debut: p.h.debut, devise: p.devise });
    if (!corps) return refus(409, 'annonce', 'Cette annonce n\'a pas pu être recopiée.' + RIEN);
    const v = await c.trading('VerifyAddItem', corps, true);
    if (!v.ok) return { status: 200, body: { ok: false, reason: 'verif', error: v.err || 'eBay refuserait cette enchère.' } };
    const f = fraisDe(v.xml);
    if (!f || f.totalC == null) return refus(502, 'frais-pas-su', 'eBay n\'a pas annoncé ses frais.' + RIEN);
    if (f.totalC > fraisVusC) return refus(409, 'frais', `Les frais ont changé (${montant(f.totalC)} € au lieu de ${montant(fraisVusC)} €).` + RIEN, { frais: f });
    // L'annonce à prix fixe d'abord terminée (jamais deux annonces de la même paire), puis l'enchère.
    const t = await d.terminer({ itemId: p.id, confirme: true }, ctx);
    if (!(t && t.body && t.body.ok)) return refus(t && t.status === 504 ? 504 : 409, 'fin-refusee', 'eBay n\'a pas terminé l\'annonce à prix fixe : aucune enchère n\'a été créée.');
    const a = await c.trading('AddItem', corpsEnchere(p.item, { departC: p.departC, reserveC: p.reserveC, duree: Number(b.duree), debut: p.h.debut, devise: p.devise, uuid }), true);
    const neuf = balise(a.xml, 'ItemID') || '';
    if (a.status === 0) return refus(504, 'incertain', 'L\'annonce à prix fixe est terminée, mais eBay n\'a pas répondu pour l\'enchère : relis tes annonces eBay avant de recommencer (le même envoi ne crée pas deux enchères).', { termine: p.id });
    if (!a.ok || !ID.test(neuf)) return refus(422, 'enchere-refusee', (a.err || 'eBay a refusé l\'enchère.') + ' L\'annonce à prix fixe est terminée : remets-la en vente depuis tes invendus.', { termine: p.id });
    return { status: 200, body: { ok: true, itemId: neuf, termine: p.id, num: p.num, frais: f, debut: p.h.debut, fin: balise(a.xml, 'EndTime') || p.h.fin, url: lienAnnonce(d.marche(), neuf) } };
  }

  // LA GARDE des autres chemins de publication (publier · vérifier · programmer) : une ENCHÈRE n'y part jamais sous le
  // plancher non plus. Rend null (pas une enchère, ou au-dessus du plancher) ou une réponse de refus.
  async function gardeCreation(b, ctx) {
    const it = obj(b && b.item); const p = it && obj(it.parametres);
    if (!p || p.format !== 'enchere') return null;
    const num = it.numero != null ? String(it.numero).trim() : '';
    const v = await vendeur(ctx);
    if (v.lv.planchers === undefined) return refus(503, 'pas-su', 'Je n\'ai pas pu relire ton plancher : aucune enchère ne part sans lui.' + RIEN);
    const ps = num && v.planchers ? plancherEbay(v.planchers, num, v.maj) : null;
    const pl = plancherEnchere(ps ? ps.c : null, Number.isInteger(b.plancherC) ? b.plancherC : null);
    const je = jugerEnchere({ departC: gardeCentimes(it.price), reserveC: p.prixReserve == null || p.prixReserve === '' ? null : gardeCentimes(p.prixReserve), plancherC: pl, prixMiniC: ps && ps.de === 'mini' ? ps.c : null });
    return je.ok ? null : refus(400, je.raison, je.err, { plancherC: pl });
  }

  return { lire, exigences, politiqueRetour, appliquerRetour, enchereFrais, enchereLancer, gardeCreation, impayesLire, impayesRegler };
}

// Le plancher qu'expose `src/gardePrix.js` (prix mini, sinon ta règle générale) — réexporté pour l'app et le banc.
export { gardePlancher };
