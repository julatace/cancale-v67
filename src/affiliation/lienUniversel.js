// ═══════════════════════════════════════════════════════════════════════════
// LE LIEN UNIVERSEL `?p=CODE` ET LES SOURCES (23 déc. 2026, affiliation)
// ═══════════════════════════════════════════════════════════════════════════
// · `?p=CODE` sur N'IMPORTE QUELLE page publique (et `/c/CODE`, la page d'un créateur) : le serveur dit à qui est le
//   code (un code choisi « SNEAKERJULES », un sous-code « COCO-TIKTOK », un ancien code gardé en alias, un code créateur
//   ou un code de parrainage) ; l'adresse devient alors celle que l'app connaît déjà (`?partenaire=` ou `?parrain=`),
//   avec ses règles (l'accord avant de garder un code créateur, l'inscription ouverte pour un parrain). Code inconnu ⇒
//   l'accueil normal, sans rien dire. Pas su ⇒ l'accueil normal aussi (jamais un code deviné).
// · LE PREMIER LIEN GAGNE : un code de parrainage déjà gardé (moins de 60 jours) n'est jamais remplacé par un autre.
// · LES SOURCES (utm_source, utm_medium, utm_campaign, utm_content, utm_term) : gardées au PREMIER passage (60 jours),
//   envoyées UNE fois au serveur par un compte connecté (qui ne les range qu'à l'inscription, `affiliation_attributions`).
// Ce fichier est lu au démarrage par la page d'accueil : il reste petit et sans dépendance.
// ═══════════════════════════════════════════════════════════════════════════
export const ATTRIBUTION_JOURS = 60;
const JOUR = 86400000;
export const CLE_PARRAIN = 'vrm_parrain_code';            // le même que src/abonnement/etatAbonnement.js
export const CLE_PARRAIN_ARRIVE = 'vrm_parrain_arrive';   // (23 déc.) sa date d'arrivée (60 jours, le premier gagne)
export const CLE_UTM = 'vrm_utm';
export const CLE_LIEN = 'vrm_aff_lien';                   // le code TAPÉ du lien (sous-code compris), pour les chiffres par canal
export const CODE_UNIVERSEL_RE = /^[A-Z0-9]{3,20}(-[A-Z0-9]{2,12})?$/;
const CHAMPS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
const propre = (c) => { const t = String(c == null ? '' : c).trim().toUpperCase(); return CODE_UNIVERSEL_RE.test(t) ? t : ''; };

export function codeUniverselDe(search, chemin = '') {
  try { const c = propre(new URLSearchParams(search || '').get('p')); if (c) return c; } catch (_) {}
  const m = /^\/c\/([A-Za-z0-9-]{3,33})\/?$/.exec(String(chemin || ''));
  return m ? propre(m[1]) : '';
}
// L'adresse d'arrivée une fois le code résolu : `?p=` retiré, `?parrain=` ou `?partenaire=` posé, le reste gardé.
export function adresseResolue(search, r) {
  const q = new URLSearchParams(search || '');
  q.delete('p');
  if (r && r.sorte === 'parrain' && r.code) q.set('parrain', r.code);
  else if (r && r.sorte === 'partenaire' && r.code) q.set('partenaire', r.code);
  const s = q.toString();
  return '/' + (s ? '?' + s : '');
}
// Résout `?p=` (au plus 2,5 s) puis remplace l'adresse. Rend la nouvelle adresse, ou '' (rien à faire).
export async function resoudreLienUniversel({ search, chemin, fetcher = (u, o) => fetch(u, o), remplacer = (a) => window.location.replace(a), stock, maintenant = Date.now() } = {}) {
  const code = codeUniverselDe(search, chemin);
  if (!code) return '';
  let r = null;
  try {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null;
    const t = ctl ? setTimeout(() => ctl.abort(), 2500) : null;
    const rep = await fetcher(`/api/compte?mode=affiliation&quoi=code&c=${encodeURIComponent(code)}`, { credentials: 'omit', ...(ctl ? { signal: ctl.signal } : {}) });
    if (t) clearTimeout(t);
    r = rep && rep.ok ? await rep.json().catch(() => null) : null;
  } catch (_) { r = null; }
  const connu = r && r.ok && !r.inconnu && (r.sorte === 'parrain' || r.sorte === 'partenaire');
  if (connu) {
    // Le clic (un nombre par code et par jour, rien d'autre) ; le code tapé, pour les chiffres par canal.
    try { fetcher('/api/compte?mode=affiliation', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'clic', code }), keepalive: true, credentials: 'omit' }).catch(() => {}); } catch (_) {}
    if (stock) garderLien(stock, { code, sorte: r.sorte }, maintenant);
  }
  const a = adresseResolue(search, connu ? r : null);
  remplacer(a);
  return a;
}

// LE PREMIER LIEN GAGNE (60 jours) — le lien tapé (pour les sous-codes).
export function lienGarde(stock, maintenant = Date.now()) {
  try {
    const v = JSON.parse(stock.getItem(CLE_LIEN) || 'null');
    const t = v && Date.parse(v.arrive_le);
    if (!v || !propre(v.code) || !Number.isFinite(t) || maintenant - t > ATTRIBUTION_JOURS * JOUR) { if (v) stock.removeItem(CLE_LIEN); return null; }
    return { code: propre(v.code), sorte: v.sorte === 'parrain' ? 'parrain' : 'partenaire', arrive_le: new Date(t).toISOString() };
  } catch (_) { return null; }
}
export function garderLien(stock, { code, sorte }, maintenant = Date.now()) {
  if (lienGarde(stock, maintenant)) return false;
  try { stock.setItem(CLE_LIEN, JSON.stringify({ code: propre(code), sorte, arrive_le: new Date(maintenant).toISOString() })); return true; } catch (_) { return false; }
}
// Le code de parrainage : gardé à la PREMIÈRE arrivée, jamais remplacé par un autre lien dans les 60 jours.
// Rend le code gardé (le premier) ou ''.
export function garderParrainPremier(stock, code, maintenant = Date.now()) {
  if (!stock) return code || '';
  try {
    const ancien = stock.getItem(CLE_PARRAIN) || '';
    const t = Date.parse(stock.getItem(CLE_PARRAIN_ARRIVE) || '');
    const vivant = ancien && Number.isFinite(t) && maintenant - t <= ATTRIBUTION_JOURS * JOUR && t <= maintenant + JOUR;
    if (vivant) return ancien;
    if (ancien && !Number.isFinite(t) && !code) { stock.setItem(CLE_PARRAIN_ARRIVE, new Date(maintenant).toISOString()); return ancien; }   // ancien format : daté à aujourd'hui
    if (!code) { if (ancien) { stock.removeItem(CLE_PARRAIN); stock.removeItem(CLE_PARRAIN_ARRIVE); } return ''; }
    stock.setItem(CLE_PARRAIN, code);
    stock.setItem(CLE_PARRAIN_ARRIVE, new Date(maintenant).toISOString());
    return code;
  } catch (_) { return code || ''; }
}
export function arriveeParrain(stock) {
  try { const t = Date.parse(stock.getItem(CLE_PARRAIN_ARRIVE) || ''); return Number.isFinite(t) ? t : null; } catch (_) { return null; }
}

// LES SOURCES : gardées au premier passage.
export function utmDe(search) {
  const out = {}; let n = 0;
  try { const q = new URLSearchParams(search || ''); for (const k of CHAMPS) { const v = String(q.get(k) || '').trim().toLowerCase().slice(0, 40); if (/^[a-z0-9._-]{1,40}$/.test(v)) { out[k] = v; n++; } } } catch (_) {}
  return n ? out : null;
}
export function garderUtm(stock, search, maintenant = Date.now()) {
  const u = utmDe(search);
  if (!u || !stock) return false;
  try {
    const v = JSON.parse(stock.getItem(CLE_UTM) || 'null');
    if (v && Number.isFinite(Date.parse(v.le)) && maintenant - Date.parse(v.le) <= ATTRIBUTION_JOURS * JOUR) return false;
    stock.setItem(CLE_UTM, JSON.stringify({ ...u, le: new Date(maintenant).toISOString() }));
    return true;
  } catch (_) { return false; }
}
// Envoie les sources et le premier lien UNE fois par compte et par appareil (le serveur ne garde que la première).
export async function envoyerAttribution({ stock, uid, enTete = {}, fetcher = (u, o) => fetch(u, o), maintenant = Date.now() } = {}) {
  if (!stock || !uid) return false;
  const marque = 'vrm_aff_attribution_' + uid;
  try { if (stock.getItem(marque) === '1') return false; } catch (_) { return false; }
  let utm = null; try { utm = JSON.parse(stock.getItem(CLE_UTM) || 'null'); } catch (_) {}
  const lien = lienGarde(stock, maintenant);
  if (!utm && !lien) return false;
  try {
    const r = await fetcher('/api/compte?mode=affiliation', { method: 'POST', headers: { 'Content-Type': 'application/json', ...enTete }, body: JSON.stringify({ action: 'attribution', utm, lien }) });
    if (r && r.ok) { stock.setItem(marque, '1'); return true; }
  } catch (_) {}
  return false;
}
