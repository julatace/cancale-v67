// ════════════════════════════════════════════════════════════════════════════
//  LA COTISATION RETENUE PAR LA PLATEFORME, LUE — JAMAIS DEVINÉE (31 déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Dès le 1er janvier 2027, Vinted retient les cotisations sociales d'un vendeur Pro au moment où il libère le paiement. Son
// aide dit OÙ le montant se voit : la conversation de la commande, l'e-mail de fin de commande, et le total du mois dans le
// solde (vinted.fr/help/4/1682, lue par extrait). Le NOM du champ, lui, n'est pas connu : aucun n'est inventé ici. On cherche ce
// qui PARLE de cotisations sociales, et on ne garde qu'un montant SÛR : un seul montant, en euros, au plus 35 % du prix, et
// d'accord avec le taux quand il est écrit. Le moindre doute ⇒ null (« pas lu », la vente reste estimée).
// Le bloc <retenue-regle> est recopié tel quel dans vinted-sync-extension/background.js (scripts/recopier-retenue-extension.cjs) ;
// api/email-inbound.js importe ce module. Module PUR.
// Rend { c: centimes retenus, taux: % ou null } ou null.
// <retenue-regle>
const RET_DEBUT = '2027-01-01';
const RET_CLE = /social|cotis|urssaf|contribution/i;
const RET_CLE_BIS = /withh|retenu|precompt/i;
const RET_CLE_NON = /income|vat|tva|url|locale|currency|title|text|label|description/i;
const RET_TAUX = /rate|taux|percent/i;
const retNombre = (v) => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const s = String(v == null ? '' : v).trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
  return /^-?\d+(?:\.\d+)?$/.test(s) ? Number(s) : null;
};
// Le verdict : des montants (centimes) et des taux (%) trouvés, le prix de l'article (centimes) quand il est su.
function retJuger(montants, taux, prixC) {
  const M = [...new Set(montants.map((c) => Math.abs(c)))], T = [...new Set(taux)];
  if (M.length !== 1 || T.length > 1) return null;
  const c = M[0], t = T.length ? T[0] : null;
  if (c === 0 && t !== 0) return null;   // « rien retenu » sans taux écrit = aucun taux ce mois-là, pas « 0 % » : il doit peut-être déclarer lui-même
  if (!Number.isSafeInteger(c) || (t != null && !(t >= 0 && t <= 35))) return null;
  if (prixC != null) {
    if (!(prixC > 0) || c > prixC * 0.35) return null;
    if (t != null && Math.abs(c - (prixC * t) / 100) > 1.5) return null;
  } else if (t === 0 && c !== 0) return null;
  return { c, taux: t };
}
// Dans une réponse de Vinted (transaction, conversation) : les champs dont le NOM parle de cotisations.
function retenueDansJson(racine, prixC = null) {
  const montants = [], taux = []; let autreDevise = false, vus = 0;
  const marche = (v, chemin, prof) => {
    if (prof > 8 || v == null || vus > 6000) return;
    vus += 1;
    const dedans = RET_CLE.test(chemin) || (RET_CLE_BIS.test(chemin) && !/tax/i.test(chemin));
    if (Array.isArray(v)) { for (const x of v.slice(0, 60)) marche(x, chemin, prof + 1); return; }
    if (typeof v === 'object') {
      const d = dedans && v.amount != null && typeof v.amount !== 'object' ? v.currency_code || v.currency : null;
      if (d && String(d).toUpperCase() !== 'EUR') { autreDevise = true; return; }
      for (const k of Object.keys(v).slice(0, 120)) marche(v[k], chemin ? `${chemin}.${k}` : k, prof + 1);
      return;
    }
    if (!dedans || typeof v === 'boolean') return;
    const cle = chemin.split('.').pop();
    if (RET_CLE_NON.test(cle) || /(^|_)id$|_at$|status|state/i.test(cle)) return;
    const n = retNombre(v); if (n == null) return;
    if (RET_TAUX.test(cle)) taux.push(n); else if (/amount|montant|total|withh|retenu/i.test(cle)) montants.push(Math.round(n * 100));
  };
  marche(racine, '', 0);
  return autreDevise ? null : retJuger(montants, taux, prixC);
}
// Dans un texte (message système de la commande, e-mail de fin de commande) : la phrase qui parle de cotisations sociales.
function retenueDansTexte(texte, prixC = null) {
  const t = String(texte == null ? '' : texte).replace(/<[^>]*>/g, ' ').replace(/&nbsp;|[\u00a0\u202f]/g, ' ').replace(/&euro;/g, '€').replace(/[ \t]+/g, ' ');
  const montants = [], taux = [], re = /cotisations? sociales?|social (?:security )?contributions?|urssaf/gi;
  let m, fin = -1;
  while ((m = re.exec(t))) {
    if (m.index < fin) continue;
    // De ce mot à la fin de la phrase (120 signes au plus), jamais ce qui est écrit AVANT : le prix de l'article est au-dessus.
    const bout = t.slice(m.index, m.index + 120).split(/\n\s*\n|[.!?](?=\s|$)/)[0];
    fin = m.index + bout.length;
    for (const x of bout.matchAll(/(\d{1,3}(?: \d{3})+|\d+)(?:[.,](\d{1,2}))?\s*(?:€|EUR\b)|€\s*(\d+)(?:[.,](\d{1,2}))?/gi)) {
      const e = (x[1] || x[3]).replace(/ /g, ''), d = (x[2] || x[4] || '').padEnd(2, '0');
      montants.push(Number(e) * 100 + Number(d));
    }
    for (const x of bout.matchAll(/(\d{1,2}(?:[.,]\d{1,3})?)\s*%/g)) taux.push(Number(x[1].replace(',', '.')));
  }
  return retJuger(montants, taux, prixC);
}
// </retenue-regle>
export { RET_DEBUT, retenueDansJson, retenueDansTexte };

// ── LES RETENUES LUES, PAR N° DE TRANSACTION ─────────────────────────────────────────────────────────────────────
// `lignes` : [{ tx, r: { c, taux }, src }] (conversation, transaction, e-mail, relevé). La même vente lue deux fois au même
// montant = une retenue ; deux montants différents ⇒ pas su (la vente reste estimée). Rend une Map tx → { c, taux, src }.
export function retenuesParTx(lignes) {
  const out = new Map(), doutes = new Set();
  for (const l of (Array.isArray(lignes) ? lignes : [])) {
    const tx = l && l.tx != null ? String(l.tx).trim() : '', r = l && l.r;
    if (!/^\d{1,20}$/.test(tx) || !r || typeof r !== 'object' || !Number.isSafeInteger(r.c) || r.c < 0) continue;
    const t = r.taux == null || r.taux === '' || !Number.isFinite(Number(r.taux)) ? null : Number(r.taux), q = out.get(tx);
    if (q && q.c !== r.c) { doutes.add(tx); continue; }
    if (!q) out.set(tx, { c: r.c, taux: t, src: l.src || '' }); else if (q.taux == null) q.taux = t;
  }
  for (const tx of doutes) out.delete(tx);
  return out;
}
// Le relevé du porte-monnaie : une ligne dont la NATURE parle de cotisations et qui porte le n° de la vente.
export function retenuesDuReleve(releves) {
  const out = [];
  for (const R of (Array.isArray(releves) ? releves : [])) for (const l of (R && Array.isArray(R.l) ? R.l : [])) {
    const r = l && l.tx != null ? retenueDeLigne(l) : null;
    if (r) out.push({ tx: l.tx, src: 'releve', r });
  }
  return out;
}
// Ce qu'une ligne du porte-monnaie dit avoir retenu : la ligne EST la cotisation (sa nature en parle, un débit), ou elle la porte (`ret`,
// lu par l'extension sur une ligne de vente ou de virement). { c, taux } ou null.
function retenueDeLigne(l) {
  if (!l || l.attente || (l.devise && l.devise !== 'EUR')) return null;
  if (RET_CLE.test(`${l.quoi || ''} ${l.type || ''}`)) return Number(l.montant) < 0 ? { c: Math.round(-Number(l.montant) * 100), taux: null } : null;
  const c = l.ret && l.ret.c;
  return Number.isSafeInteger(c) && c >= 0 ? { c, taux: l.ret.taux == null ? null : l.ret.taux } : null;
}
// ── LA RETENUE GLOBALE (31 déc., Julien : « je pense que Vinted prend par virement reçu ») ───────────────────────────────────────
// Une cotisation prise sans nommer de vente (sur un virement, ou le total du mois) : gardée TELLE QUELLE, au mois de Paris où elle est
// PRISE, par compte ; jamais répartie entre des ventes. Le total du mois (`rt`) et la somme de ses lignes sont la même chose : le plus
// grand des deux, jamais les deux. La même ligne relue dans deux relevés ne compte qu'une fois. Rend { uid: { 'AAAA-MM': centimes } }.
const moisParis = (d) => { const s = String(d || ''); if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.slice(0, 7); const t = Date.parse(s); return Number.isFinite(t) ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t)).slice(0, 7) : ''; };
export function retenuesGlobales(releves) {
  const out = {}, vus = new Set(), debut = RET_DEBUT.slice(0, 7);
  const poser = (uid, ym, f) => { if (ym < debut) return; const u = out[uid] || (out[uid] = {}); u[ym] = f(u[ym] || 0); };
  const L = (Array.isArray(releves) ? releves : []).map((R) => ({ R, m: /^harvest_(\d+)_releve_(\d{4}-\d{2})$/.exec(String((R && R.id) || '')) })).filter((x) => x.m);
  for (const { R, m } of L) for (const l of (Array.isArray(R.l) ? R.l : [])) {
    const r = l && l.tx == null ? retenueDeLigne(l) : null, ym = r && r.c > 0 ? moisParis(l.date) : '';
    if (!ym) continue;
    const k = `${m[1]}|${l.id != null ? l.id : `${l.date}|${l.montant}|${l.quoi || ''}|${l.ref || ''}`}`;
    if (vus.has(k)) continue; vus.add(k);
    poser(m[1], ym, (c) => c + r.c);
  }
  for (const { R, m } of L) if (Number.isSafeInteger(R.rt && R.rt.c) && R.rt.c > 0) poser(m[1], m[2], (c) => Math.max(c, R.rt.c));
  return out;
}
