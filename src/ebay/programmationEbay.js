// ── src/ebay/programmationEbay.js — PROGRAMMER UNE ANNONCE eBAY (23 déc. 2026, demande de Julien) ──────────────────────────
// « On apporte nos photos, on dit : j'ai envie de publier ça aujourd'hui, ou de le programmer un autre jour. » Puis : « si eBay
// facture la programmation, autant que ce soit VRM qui le fasse ». Règle :
//   · eBay sait programmer lui-même une annonce de 15 minutes à 3 semaines à l'avance (`ScheduleTime`). C'est le chemin
//     « eBay » — SEULEMENT s'il est GRATUIT : frais de programmation LUS à 0 par la vérification à blanc d'eBay (`pubverify`,
//     frais « Schedule… »), ou, si eBay n'en dit rien, un site dont la gratuité est VÉRIFIÉE sur sa page officielle (table
//     ci-dessous, avec la source). Rien d'autre n'est supposé gratuit.
//   · frais lus > 0, ou pas su ⇒ « vrm » : VRM garde l'annonce « Prévue vers 19 h » et la publie lui-même à l'heure (sans
//     programmation eBay, donc sans ces frais).
//   · au-delà de 3 semaines ⇒ « plus-tard » : rangée dans VRM « Prévue le… », envoyée programmée chez eBay quand elle entre
//     dans la fenêtre (gratuit) ou publiée par VRM à l'heure (payant / pas su).
//   · avant 15 minutes ⇒ « maintenant » n'est pas une programmation : refus « trop tôt », il choisit « Publier maintenant ».
// L'heure est celle DU SITE eBay du compte (24 déc., ebay-p0 : eBay.co.uk ⇒ Londres ; `fuseau`, Paris par défaut) ; VRM ne
// promet pas la minute quand c'est lui qui publie (« vers »).
export const MIN_MS = 15 * 60e3;
export const MAX_MS = 21 * 86400e3 - 10 * 60e3;   // la limite d'eBay moins la marge de la route `programmer`
// Gratuité VÉRIFIÉE le 23 déc. 2026 sur les pages officielles (curl) ; ebay.co.uk, ebay.it, ebay.es injoignables d'ici ⇒ pas
// dans la table (pas su ⇒ ce qu'eBay répond à la vérification, sinon VRM publie lui-même).
export const GRATUITE_VERIFIEE = Object.freeze({
  EBAY_FR: ['https://www.ebay.fr/help/selling/fees-credits-invoices/frais-vente-particuliers?id=4822', 'https://www.ebay.fr/help/selling/fees-credits-invoices/frais-vente-professionnels?id=4809'],
  EBAY_DE: ['https://www.ebay.de/help/selling/fees-credits-invoices/verkaufsgebhren-fr-private-verkufer?id=4822'],
  EBAY_US: ['https://www.ebay.com/help/selling/fees-credits-invoices/selling-fees?id=4822', 'https://www.ebay.com/help/selling/fees-credits-invoices/store-selling-fees?id=4809'],
});

// fraisProgrammation : le montant LU chez eBay (nombre), null si eBay n'en a rien dit ; site : 'EBAY_FR'…
// ⇒ { chemin: 'maintenant'|'ebay'|'vrm'|'plus-tard', refus?: 'trop-tot'|'passe'|'heure', gratuit: true|false|null, source? }
export function cheminProgrammation({ ms, maintenant = Date.now(), fraisProgrammation = null, site = 'EBAY_FR' } = {}) {
  if (ms == null || ms === '') return { chemin: 'maintenant', gratuit: null };
  const t = Number(ms);
  if (!Number.isFinite(t)) return { chemin: 'maintenant', refus: 'heure', gratuit: null };
  if (t <= maintenant) return { chemin: 'maintenant', refus: 'passe', gratuit: null };
  if (t - maintenant < MIN_MS) return { chemin: 'maintenant', refus: 'trop-tot', gratuit: null };
  const lu = typeof fraisProgrammation === 'number' && Number.isFinite(fraisProgrammation) ? fraisProgrammation : null;
  const verifie = Object.prototype.hasOwnProperty.call(GRATUITE_VERIFIEE, site) ? GRATUITE_VERIFIEE[site] : null;
  const gratuit = lu != null ? lu <= 0.004 : verifie ? true : null;
  const source = lu != null ? 'ebay' : verifie ? verifie[0] : '';
  if (t - maintenant > MAX_MS) return { chemin: 'plus-tard', gratuit, source };
  return { chemin: gratuit === true ? 'ebay' : 'vrm', gratuit, source };
}

// Une annonce « Prévue » rangée dans VRM, relue plus tard : que faire MAINTENANT ?
//   ⇒ 'attendre' · 'programmer' (dans la fenêtre d'eBay, gratuit : l'envoyer programmée à SON heure) · 'publier' (l'heure est là)
export function gestePrevue({ ms, maintenant = Date.now(), gratuit = null }) {
  const t = Number(ms);
  if (!Number.isFinite(t)) return 'attendre';
  if (t <= maintenant + 60e3) return 'publier';
  if (gratuit === true && t - maintenant <= MAX_MS && t - maintenant >= MIN_MS) return 'programmer';
  return 'attendre';
}

// « 28 déc. · 19 h » (Paris) ; `vers` quand c'est VRM qui publie (à quelques minutes près).
export function texteHeure(ms, { locale = 'fr-FR', vers = false, fuseau = 'Europe/Paris' } = {}) {
  const t = Number(ms); if (!Number.isFinite(t)) return '';
  let jour = '', heure = '';
  try {
    jour = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: fuseau || 'Europe/Paris' }).format(t);
    heure = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', timeZone: fuseau || 'Europe/Paris' }).format(t);
  } catch (_) { return ''; }
  return { jour, heure, vers };
}

// La valeur d'un <input type="datetime-local"> (heure de Paris) ⇒ ms ; illisible ⇒ null.
export function msDepuisSaisieParis(v, fuseau = 'Europe/Paris') {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(String(v || ''));
  if (!m) return null;
  const [, a, mo, j, h, mi] = m.map(Number);
  const utc = Date.UTC(a, mo - 1, j, h, mi);
  // décalage de Paris à cet instant (heure d'été comprise) ; deux passes pour la bascule
  const dec = (x) => { try { const p = new Intl.DateTimeFormat('en-GB', { timeZone: fuseau || 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(x);
    const g = (k) => Number(p.find((y) => y.type === k).value); return Date.UTC(g('year'), g('month') - 1, g('day'), g('hour'), g('minute')) - x; } catch (_) { return 0; } };
  let t = utc - dec(utc); t = utc - dec(t);
  return Number.isFinite(t) ? t : null;
}
export function saisieParisDepuisMs(ms, fuseau = 'Europe/Paris') {
  const t = Number(ms); if (!Number.isFinite(t)) return '';
  try { const p = new Intl.DateTimeFormat('en-GB', { timeZone: fuseau || 'Europe/Paris', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(t);
    const g = (k) => p.find((y) => y.type === k).value; return `${g('year')}-${g('month')}-${g('day')}T${g('hour')}:${g('minute')}`; } catch (_) { return ''; }
}
