// ═══════════════════════════════════════════════════════════════════════════
// LES RÉGLAGES DES AUTOMATISMES, RANGÉS PAR LE SERVEUR (21 déc., Gratuit et Extension)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (21 déc.) : au Gratuit et à l'Extension, VRM est en aperçu flouté, mais l'écran Automatismes reste net et
// MODIFIABLE (acceptation automatique et son prix mini, refus et son message, message d'acceptation, paliers, baisse
// par règle, réglages du robot) : sans lui, l'extension n'aurait rien à suivre. La base n'écrit rien au nom de ces
// comptes (RLS) ; ces réglages-là, et eux seuls, passent ici :
//   `POST /api/compte?mode=automatismes { cle, valeur, par? }`
//   · une clé de la LISTE FERMÉE (`CLES_AUTOMATISMES`) — toute autre ⇒ 400, rien n'est écrit ;
//   · `main` n'est jamais remplacée : la fonction `vrm_main_automatismes` (063 §6) FUSIONNE la clé, comparer-et-échanger
//     sur `data.rev`, et refuse elle-même une clé hors liste ; une lecture ratée n'écrit RIEN ;
//   · `vinted_annonce_numeros` : seuls `min` (prix mini accepté) et `refuse` (seuil de refus) d'une fiche EXISTANTE
//     changent — le N°, le prix d'achat et le reste de la fiche restent ceux de la base (et la base le vérifie aussi) ;
//   · une clé que l'extension lit dans SA ligne `vrm_reglages_auto` (src/reglagesAutoLigne.js : la ligne gagne sur
//     `main`) y est recopiée, comparer-et-échanger sur `rev`, comme le fait l'app (`pousserReglageAuto`) ;
//   · seulement quand l'abonnement est obligatoire et que l'offre est Gratuit ou Extension (les autres écrivent
//     eux-mêmes ⇒ 409) ; propriétaire = la session, jamais le corps ; « pas su » ⇒ 503.
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { modifierLigneCas } from './cas.js';
import { prendreDebit, refuserTropVite } from './debit-vendeur.js';
import { PLANS_LIGNES_GESTE } from './lignes-geste.js';
import { porteeApp, routeAppOuverte } from './plan-regle.js';   // (24 déc.) 9,99 € Vinted : l'écran Automatismes de l'APP est fermé

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
import { CLE_FICHES, LIGNE_AUTO, CLES_MAIN, CLES_LIGNE, CLES_AUTOMATISMES, CHAMPS_FICHE } from './automatismes-cles.js';
export { CLE_FICHES, LIGNE_AUTO, CLES_MAIN, CLES_LIGNE, CLES_AUTOMATISMES, CHAMPS_FICHE };
export const OCTETS_CLE = 256 * 1024;
export const OCTETS_FICHES = 3 * 1024 * 1024;
export const DEBIT_AUTOMATISMES = Object.freeze({ parMinute: 30, parHeure: 300 });

// Un prix mini / seuil de refus lisible : nombre ou texte « 72 », « 72,50 » ; vide ⇒ effacé (`null`) ; illisible ⇒ `undefined`.
export function prixFiche(v) {
  if (v === null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 && v <= 100000 ? v : undefined;
  if (typeof v === 'string' && /^\s*\d{1,6}([.,]\d{1,2})?\s*€?\s*$/.test(v)) return v.trim();
  return undefined;
}

// LA FUSION DES FICHES, pure : `base` (lue en base), `voulue` (la carte de l'écran) ⇒ `{ fiches, changees, ignorees }`.
// Seuls `min` / `refuse` d'une fiche qui existe EN BASE changent ; une fiche inconnue ou un champ illisible est ignoré.
export function fusionFiches(base, voulue) {
  const B = base && typeof base === 'object' && !Array.isArray(base) ? base : {};
  const V = voulue && typeof voulue === 'object' && !Array.isArray(voulue) ? voulue : {};
  const fiches = { ...B }, changees = [], ignorees = [];
  for (const [id, f] of Object.entries(V)) {
    const b = B[id];
    if (!b || typeof b !== 'object' || Array.isArray(b) || !f || typeof f !== 'object' || Array.isArray(f)) { ignorees.push(id); continue; }
    const n = { ...b };
    let bouge = false, mauvais = false;
    for (const c of CHAMPS_FICHE) {
      const present = Object.prototype.hasOwnProperty.call(f, c);
      const v = present ? prixFiche(f[c]) : null;
      if (v === undefined) { mauvais = true; break; }
      if (v === null) { if (Object.prototype.hasOwnProperty.call(n, c)) { delete n[c]; bouge = true; } }
      else if (n[c] !== v) { n[c] = v; bouge = true; }
    }
    if (mauvais) { ignorees.push(id); continue; }
    if (bouge) { fiches[id] = n; changees.push(id); }
  }
  return { fiches, changees, ignorees };
}

// LA DÉCISION, pure (comme `decisionLignesGeste`).
export function decisionAutomatismes({ acc, plan, cle, valeur }) {
  if (!acc || acc.obligatoire !== true) return { ok: false, status: 409, raison: 'ecriture-directe' };
  if (!PLANS_LIGNES_GESTE.includes(plan)) return { ok: false, status: 409, raison: 'ecriture-directe' };
  if (!CLES_AUTOMATISMES.includes(cle)) return { ok: false, status: 400, raison: 'cle' };
  if (valeur === undefined) return { ok: false, status: 400, raison: 'demande' };
  if (cle === CLE_FICHES && (!valeur || typeof valeur !== 'object' || Array.isArray(valeur))) return { ok: false, status: 400, raison: 'demande' };
  return { ok: true, status: 200 };
}

export async function routeAutomatismes(req, res, corps, deps) {
  const repondre = (code, c) => res.status(code).json(c);
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  if (!u) return repondre(401, { ok: false, raison: 'session' });
  const d0 = prendreDebit('automatismes', u.id, { regles: { automatismes: DEBIT_AUTOMATISMES } });
  if (!d0.ok) return refuserTropVite(res, d0);
  if (!corps || typeof corps !== 'object') return repondre(400, { ok: false, raison: 'demande' });
  const cle = String(corps.cle || '');
  let octets = 0; try { octets = Buffer.byteLength(JSON.stringify(corps.valeur === undefined ? null : corps.valeur)); } catch (_) { octets = Infinity; }
  if (!(octets <= (cle === CLE_FICHES ? OCTETS_FICHES : OCTETS_CLE))) return repondre(413, { ok: false, raison: 'trop-gros' });
  const acc = await deps.accesDe(req);
  if (acc === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  const p = await deps.planDe(u.id, acc);
  if (!p || p.plan === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  // (24 déc., Julien : « 9,99 € = l'extension seule ») À 9,99 € Vinted, l'écran Automatismes de l'APP est fermé : la route refuse ce
  // qui vient de l'app. Ce que l'EXTENSION règle dans SON panneau (`par: 'extension'`, background.js `reglagesAutoParServeur`) passe
  // toujours : c'est l'offre elle-même (ses automatisations sans limite). Le propriétaire n'a jamais de plan bridé.
  if (corps.par !== 'extension' && !acc.proprietaire && !routeAppOuverte(porteeApp(p.plan, p.regle && p.regle.plateforme), 'automatismes')) return repondre(403, { ok: false, raison: 'offre-extension' });
  const d = decisionAutomatismes({ acc, plan: p.plan, cle, valeur: corps.valeur });
  if (!d.ok) return repondre(d.status, { ok: false, raison: d.raison });
  const S = deps.cleService !== undefined ? deps.cleService : (process.env.SUPABASE_SERVICE_KEY || '');
  if (!S) return repondre(503, { ok: false, raison: 'pas-su' });
  const f = deps.fetcher || fetchAvecDelai;
  const url = deps.url || SUPABASE_URL;
  const H = sbCle(S);
  const owner = String(u.id);
  let ignorees = [];

  // 1. `main` : lire (projeté), fusionner, écrire sous condition — devancé ⇒ relire (4 essais).
  if (CLES_MAIN.includes(cle)) {
    let ecrit = false;
    for (let n = 0; n < 4 && !ecrit; n++) {
      let rows;
      try {
        const sel = cle === CLE_FICHES ? 'rev:data->rev,f:data->vinted_annonce_numeros' : 'rev:data->rev';
        const r = await f(`${url}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.main&select=${sel}&limit=1`, { headers: H });
        if (!r || !r.ok) return repondre(503, { ok: false, raison: 'pas-su' });
        rows = await r.json();
      } catch (_) { return repondre(503, { ok: false, raison: 'pas-su' }); }
      if (!Array.isArray(rows)) return repondre(503, { ok: false, raison: 'pas-su' });
      if (!rows[0]) return repondre(409, { ok: false, raison: 'main-absente' });
      let valeur = corps.valeur;
      if (cle === CLE_FICHES) {
        const m = fusionFiches(rows[0].f, corps.valeur);
        ignorees = m.ignorees;
        if (!m.changees.length) { ecrit = true; break; }
        valeur = m.fiches;
      }
      let w;
      try {
        const r = await f(`${url}/rest/v1/rpc/vrm_main_automatismes`, {
          method: 'POST', headers: { ...H, 'Content-Type': 'application/json' },
          body: JSON.stringify({ p_owner: owner, p_rev: rows[0].rev === undefined ? null : rows[0].rev, p_cles: { [cle]: valeur } }),
        });
        if (!r || !r.ok) return repondre(503, { ok: false, raison: 'ecriture' });
        w = await r.json();
      } catch (_) { return repondre(503, { ok: false, raison: 'ecriture' }); }
      if (Number(w) === 1) ecrit = true;
    }
    if (!ecrit) return repondre(503, { ok: false, raison: 'devance' });
  }

  // 2. La ligne que l'extension lit (la même forme que `ligneAvecReglage`).
  if (CLES_LIGNE.includes(cle)) {
    const par = corps.par === 'extension' ? 'extension' : 'app';
    const r = await modifierLigneCas({
      url, entetes: H, owner, id: LIGNE_AUTO, fetcher: f,
      modifier: (l) => ({ v: 1, at: Date.now(), par, cles: { ...(l && l.cles && typeof l.cles === 'object' ? l.cles : {}), [cle]: corps.valeur } }),
    });
    if (r === null) return repondre(503, { ok: false, raison: 'ecriture-ligne' });
  }
  return repondre(200, { ok: true, cle, ignorees });
}
