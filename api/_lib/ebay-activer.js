// ════════════════════════════════════════════════════════════════════════════
//  eBAY : DEUX RÉGLAGES DU COMPTE ACTIVÉS EN UN TOUCHER, SUR SON CLIC (24 déc. 2026, lot ebay-p0-24dec)
// ════════════════════════════════════════════════════════════════════════════
// 12. LES RÈGLES DE VENTE (business policies) : sans elles, un vendeur est bloqué dès la première étape ; VRM les LISAIT
//     (`get_opted_in_programs`) sans jamais proposer de les activer. `POST /sell/account/v1/program/opt_in`
//     `{ programType: 'SELLING_POLICY_MANAGEMENT' }` — eBay peut mettre jusqu'à 24 h à les ouvrir ; relu après.
// 13. « EN RUPTURE DE STOCK » (Out-of-stock control) : sans elle, une vente ailleurs TERMINE l'annonce eBay (observateurs
//     et historique perdus) ; avec elle, l'annonce est mise en pause (api/_lib/ebay-pause.js). `SetUserPreferences`
//     `<OutOfStockControlPreference>true</OutOfStockControlPreference>`, puis relue par `GetUserPreferences`.
// Les deux : `confirme: true` exigé (le toucher « Oui, activer » de l'app), jamais au montage, jamais seuls. Rien ne se
// désactive d'ici. Un « pas su » de la relecture se dit « demandé », jamais « fait ».
// ════════════════════════════════════════════════════════════════════════════
import { clientEbay } from './ebay-automatismes.js';
import { lireRupture, XML_PREFERENCES_RUPTURE } from './ebay-pause.js';

const refus = (status, reason, error) => ({ status, body: { ok: false, reason, error } });
const RIEN = ' Rien n\'a changé chez eBay.';
export const PROGRAMME_POLITIQUES = 'SELLING_POLICY_MANAGEMENT';

// La réponse de `get_opted_in_programs` ⇒ true · false · null (pas su).
export function politiquesActiveesDe(r) {
  if (!r || !r.ok || !r.data) return null;
  return (Array.isArray(r.data.programs) ? r.data.programs : []).some((p) => p && p.programType === PROGRAMME_POLITIQUES);
}

// `d` : { accessToken(owner, suffixe), fetcher, marche: () => marché courant, origine }
export function creerActivations(d) {
  const origine = d.origine || 'https://api.ebay.com';
  const jeton = async (ctx) => { const at = await d.accessToken(ctx.owner, (ctx.compte && ctx.compte.suffixe) || ''); return at && at.ok ? { token: at.token } : { ko: refus((at && at.status) || 502, (at && at.reason) || 'jeton', (at && at.error) || 'Compte eBay indisponible.') }; };
  async function compte(token, chemin, { method = 'GET', corps = null } = {}) {
    try {
      const m = d.marche() || {};
      const r = await d.fetcher(`${origine}/sell/account/v1/${chemin}`, { method, headers: { Authorization: `Bearer ${token}`, Accept: 'application/json', 'Content-Type': 'application/json', 'Content-Language': m.langue || 'fr-FR', 'X-EBAY-C-MARKETPLACE-ID': m.marketplace || 'EBAY_FR' },
        ...(corps ? { body: JSON.stringify(corps) } : {}), signal: AbortSignal.timeout(method === 'GET' ? 10000 : 20000) });
      const t = await r.text().catch(() => ''); let data = null; try { data = t ? JSON.parse(t) : null; } catch (_) { data = null; }
      return { status: r.status, ok: r.ok, data };
    } catch (_) { return { status: 0, ok: false, data: null }; }
  }

  // 12. Activer les règles de vente.
  async function politiquesActiver(b, ctx) {
    if (!b || b.confirme !== true) return refus(400, 'confirmation', 'Confirme l\'activation des règles de vente.' + RIEN);
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const avant = politiquesActiveesDe(await compte(j.token, 'program/get_opted_in_programs'));
    if (avant === true) return { status: 200, body: { ok: true, etat: 'deja', activees: true } };
    const w = await compte(j.token, 'program/opt_in', { method: 'POST', corps: { programType: PROGRAMME_POLITIQUES } });
    if (w.status === 0) return refus(504, 'incertain', 'eBay n\'a pas répondu — relis l\'étape avant de recommencer.');
    const errs = w.data && Array.isArray(w.data.errors) ? w.data.errors : [];
    if (!w.ok) return { status: w.status === 403 ? 403 : 422, body: { ok: false, reason: w.status === 403 ? 'scope' : 'refuse', error: (errs[0] && (errs[0].longMessage || errs[0].message)) || 'eBay a refusé l\'activation.', erreurs: errs.map((e) => ({ code: String((e && e.errorId) || ''), message: String((e && (e.longMessage || e.message)) || '') })) } };
    const apres = politiquesActiveesDe(await compte(j.token, 'program/get_opted_in_programs'));
    // eBay ouvre le programme dans les 24 h : relu pas encore activé ⇒ « demandé », jamais « fait ».
    return { status: 200, body: { ok: true, etat: apres === true ? 'fait' : 'demande', activees: apres } };
  }

  // 13. Lire puis activer « En rupture de stock ».
  async function ruptureActiver(b, ctx) {
    if (!b || b.confirme !== true) return refus(400, 'confirmation', 'Confirme l\'activation de « En rupture de stock ».' + RIEN);
    const j = await jeton(ctx); if (!j.token) return j.ko;
    const c = clientEbay({ fetcher: d.fetcher, token: j.token, marche: d.marche(), origine });
    const avant = lireRupture(await c.trading('GetUserPreferences', XML_PREFERENCES_RUPTURE));
    if (avant === true) return { status: 200, body: { ok: true, etat: 'deja', rupture: true } };
    const w = await c.trading('SetUserPreferences', '<OutOfStockControlPreference>true</OutOfStockControlPreference>', true);
    if (!w.ok) return w.status === 0 ? refus(504, 'incertain', 'eBay n\'a pas répondu — relis avant de recommencer.') : refus(422, 'refuse', w.err || 'eBay a refusé ce réglage.' + RIEN);
    const apres = lireRupture(await c.trading('GetUserPreferences', XML_PREFERENCES_RUPTURE));
    return { status: 200, body: { ok: apres === true, etat: apres === true ? 'fait' : 'incertain', rupture: apres, ...(apres === true ? {} : { reason: 'incertain', error: 'eBay a répondu, mais ne rend pas encore l\'option activée. Relis dans un instant.' }) } };
  }
  return { politiquesActiver, ruptureActiver };
}
