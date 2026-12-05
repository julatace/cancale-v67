// ═══════════════════════════════════════════════════════════════════════════
// L'ADMINISTRATION — LES COMPTES ET LA SANTÉ (5 déc. 2026, lot 1)
// `/api/compte?mode=pilotage&quoi=admin`
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « sur mon compte administrateur je veux vraiment énormément d'informations,
// comme un vrai SaaS, pour savoir le trafic, comment ça se comporte, comment tout
// fonctionne ». Le tableau « Ton entreprise » (api/_lib/pilotage.js) donne les totaux ;
// ICI, ce qu'un SaaS montre à son administrateur : la LISTE DES COMPTES et la SANTÉ.
//
// QUI : le PROPRIÉTAIRE de l'installation seul — la MÊME porte que le tableau de bord
// (`proprietaireInstallation` : `VRM_OWNER_UID`, sinon `vrm_reglages.proprietaire`), le
// jeton vérifié AVANT par `vendeurExige`, la clé de service seulement APRÈS. Un autre
// compte ⇒ 403 et RIEN n'est lu ; propriétaire pas su ⇒ 503.
//
// ⚠️ (5 déc., décision de Julien) LA LISTE DES COMPTES PORTE L'E-MAIL : c'est la liste
//    de SES clients, pour les connaître et les joindre. Elle ne sort que vers lui (la
//    porte ci-dessus), n'est jamais rangée (ni en base, ni en cache du navigateur :
//    `Cache-Control: no-store`), et ne contient AUCUN contenu d'un vendeur (ni annonce,
//    ni vente, ni message) : des dates, des nombres, une version.
//
// TROIS ÉTATS, BLOC PAR BLOC (§5) : la valeur lue, ou `null` avec sa raison dans
// `raisons` — jamais 0 à la place de « pas su ». Toutes les lectures projettent des
// scalaires (§4.4) et paginent (`lireTout` : Range + ordre stable).
// Banc : scripts/audit-admin-comptes.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { lireTout } from './pilotage.js';
import { proprietaireInstallation } from './signalement.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { agregerJours } from './mesures-terrain.js';
import { resumerVisites, PREFIXE_VISITES } from './visites-accueil.js';
import { lireCle, percentile, bornesDe, fusionnerBoutons } from '../../src/mesuresTerrain.js';

export const NEUTRE = '00000000-0000-0000-0000-000000000000';
export const JOURS_SANTE = 14;
const PAGE = 1000, PAGES_MAX = 50;
const JOUR_MS = 864e5;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });
const ms = (x) => { const t = typeof x === 'number' ? x : Date.parse(String(x || '')); return Number.isFinite(t) ? t : null; };
const jourParis = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' });

// Les lectures, toutes projetées (un nom ⇒ une requête : le banc les sert par leur forme).
export const REQUETES_ADMIN = Object.freeze({
  vinted: 'vinted_accounts?select=owner,login',
  abonnements: 'abonnements?select=owner,statut,plan,mode_test,annule_fin_periode,fin_periode',
  lbc: 'app_data?id=eq.lbc_accounts&select=owner,comptes:data->accounts',
  ebay: 'app_data?or=(id.eq.ebay_tokens,id.eq.ebay_comptes)&select=owner,id,comptes:data->comptes',
  vc: 'app_data?id=eq.vc_session&select=owner,comptes:data->comptes',
  presences: 'app_data?id=like.presence_*&select=owner,atMs:meta->>atMs,ver:meta->>ver',
  vus: 'app_data?id=eq.vrm_vu&select=owner,jour:data->>jour',
  parrains: 'parrainages?select=parrain,filleul,paye_le',
  curseurs: `app_data?owner=eq.${NEUTRE}&or=(id.like.cron_curseur_*,id.like.cron_bail_*)&select=id,moment:meta->>moment,jour:meta->>jour,complet:meta->>complet,total:meta->>total,at:meta->>at,jusqua:meta->>jusqua`,
});
export const requeteReceptions = (depuisIso) => `app_data?id=like.email_reception_*&meta->>at=gte.${encodeURIComponent(depuisIso)}&select=owner,at:meta->>at,etat:meta->>etat`;
export const requeteQuarantaine = (depuisIso) => `app_data?owner=eq.${NEUTRE}&id=like.email_quarantaine_*&meta->>at=gte.${encodeURIComponent(depuisIso)}&select=at:meta->>at,raison:meta->>raison`;

// Les comptes Supabase AVEC l'e-mail (admin seul). `null` = pas su.
export async function lireUtilisateurs(env, fetcher) {
  const { url, service } = cfg(env);
  const out = [];
  for (let p = 1; p <= PAGES_MAX; p++) {
    let r;
    try { r = await fetcher(`${url}/auth/v1/admin/users?page=${p}&per_page=${PAGE}`, { headers: sbCle(service) }); } catch (_) { return null; }
    if (!r || !r.ok) return null;
    const j = await r.json().catch(() => null);
    const users = j && Array.isArray(j.users) ? j.users : null;
    if (!users) return null;
    for (const u of users) if (u && UUID.test(String(u.id || ''))) out.push({
      id: String(u.id).toLowerCase(), email: typeof u.email === 'string' ? u.email : '', cree: ms(u.created_at), connecte: ms(u.last_sign_in_at),
      confirme: !!(u.email_confirmed_at || u.confirmed_at),
    });
    if (users.length < PAGE) return out;
  }
  return null;
}

// Le nombre de comptes d'un objet ou d'une liste (une ligne de registre).
const nb = (v) => (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0);
// Compte par propriétaire : `null` si la lecture a raté (jamais 0).
function parOwner(lignes, valeur = () => 1) {
  if (!Array.isArray(lignes)) return null;
  const m = new Map();
  for (const l of lignes) { const o = String((l && l.owner) || '').toLowerCase(); if (!o) continue; m.set(o, (m.get(o) || 0) + valeur(l)); }
  return m;
}

// ── LA LISTE DES COMPTES (fonction PURE) ───────────────────────────────────
// `lu` : { utilisateurs, vinted, lbc, ebay, vc, presences, vus, parrains, usage } — chaque entrée
// un tableau, ou `null` (pas su). Le propriétaire NEUTRE n'est jamais un compte.
export function assemblerComptes(lu, { proprio = '' } = {}) {
  const raisons = {};
  if (!Array.isArray(lu.utilisateurs)) return { comptes: null, raisons: { comptes: 'comptes-illisibles' } };
  const vinted = parOwner(lu.vinted);
  // (5 déc.) Les PSEUDOS Vinted (« noms d'utilisateurs ») et l'ABONNEMENT de chaque compte.
  const pseudos = (() => { if (!Array.isArray(lu.vinted)) return null; const m = new Map(); for (const l of lu.vinted) { const o = String((l && l.owner) || '').toLowerCase(), p = String((l && l.login) || '').trim(); if (o && p) m.set(o, [...(m.get(o) || []), p].slice(0, 10)); } return m; })();
  const abos = (() => { if (!Array.isArray(lu.abonnements)) return null; const m = new Map(); for (const l of lu.abonnements) { const o = String((l && l.owner) || '').toLowerCase(); if (o) m.set(o, { statut: String(l.statut || '') || null, plan: l.plan || null, test: l.mode_test === true, finProgrammee: l.annule_fin_periode === true, fin: l.fin_periode || null }); } return m; })();
  const lbc = parOwner(lu.lbc, (l) => nb(l.comptes));
  const ebay = (() => {
    if (!Array.isArray(lu.ebay)) return null;
    const m = new Map();
    for (const l of lu.ebay) {
      const o = String((l && l.owner) || '').toLowerCase(); if (!o) continue;
      const n = l.id === 'ebay_comptes' ? nb(l.comptes) : 1;
      m.set(o, Math.max(m.get(o) || 0, n));
    }
    return m;
  })();
  const vc = parOwner(lu.vc, (l) => Math.max(1, nb(l.comptes)));
  const ext = (() => {
    if (!Array.isArray(lu.presences)) return null;
    const m = new Map();
    for (const l of lu.presences) {
      const o = String((l && l.owner) || '').toLowerCase(), at = Number(l && l.atMs);
      if (!o || !Number.isFinite(at)) continue;
      const a = m.get(o);
      if (!a || at > a.vu) m.set(o, { vu: at, version: String((l && l.ver) || '') || null });
    }
    return m;
  })();
  const vus = (() => { if (!Array.isArray(lu.vus)) return null; const m = new Map(); for (const l of lu.vus) { const o = String((l && l.owner) || '').toLowerCase(); if (o && /^\d{4}-\d{2}-\d{2}$/.test(String(l.jour || ''))) m.set(o, l.jour); } return m; })();
  const filleuls = (() => { if (!Array.isArray(lu.parrains)) return null; const m = new Map(); for (const l of lu.parrains) { const o = String((l && l.parrain) || '').toLowerCase(); if (o) m.set(o, (m.get(o) || 0) + 1); } return m; })();
  const parraine = (() => { if (!Array.isArray(lu.parrains)) return null; const s = new Set(); for (const l of lu.parrains) { const o = String((l && l.filleul) || '').toLowerCase(); if (o) s.add(o); } return s; })();
  const taille = (() => { const L = lu.usage && Array.isArray(lu.usage.lignesOwner) ? lu.usage.lignesOwner : null; if (!L) return null; const m = new Map(); for (const x of L) m.set(String(x.owner).toLowerCase(), { lignes: x.lignes, octets: x.octets }); return m; })();
  if (abos === null) raisons.abonnements = 'base';
  for (const [k, v] of Object.entries({ vinted, lbc, ebay, vc, extension: ext, visites: vus, parrainage: filleuls, taille })) if (v === null) raisons[k] = 'base';
  const lire = (m, o, defaut) => (m === null ? null : m.has(o) ? m.get(o) : defaut);
  const comptes = lu.utilisateurs.filter((u) => u.id !== NEUTRE).map((u) => ({
    id: u.id, email: u.email, proprietaire: u.id === String(proprio).toLowerCase(),
    cree: u.cree ? new Date(u.cree).toISOString() : null, connecte: u.connecte ? new Date(u.connecte).toISOString() : null, confirme: u.confirme,
    pseudos: pseudos === null ? null : pseudos.get(u.id) || [], abonnement: abos === null ? null : abos.get(u.id) || false,
    vinted: lire(vinted, u.id, 0), lbc: lire(lbc, u.id, 0), ebay: lire(ebay, u.id, 0), vc: lire(vc, u.id, 0),
    extension: ext === null ? null : ext.has(u.id) ? { version: ext.get(u.id).version, vu: new Date(ext.get(u.id).vu).toISOString() } : false,
    derniereVisite: lire(vus, u.id, ''), filleuls: lire(filleuls, u.id, 0), parraine: parraine === null ? null : parraine.has(u.id),
    taille: taille === null ? null : taille.get(u.id) || null,
  })).sort((a, b) => String(b.cree || '').localeCompare(String(a.cree || '')));
  return { comptes, raisons };
}

// ── LA SANTÉ (fonction PURE) ───────────────────────────────────────────────
// E-mails par jour (reçus = rangés + à vérifier + en erreur ; mis de côté, sans vendeur),
// les passages planifiés (curseurs et baux du cron), le parrainage en totaux.
export function assemblerSante(lu, { maintenant = Date.now(), jours = JOURS_SANTE } = {}) {
  const raisons = {};
  const liste = [];
  for (let k = jours - 1; k >= 0; k--) liste.push(jourParis(maintenant - k * JOUR_MS));
  let emails = null;
  if (Array.isArray(lu.receptions) && Array.isArray(lu.quarantaine)) {
    const parJour = Object.fromEntries(liste.map((j) => [j, { jour: j, recus: 0, ranges: 0, aVerifier: 0, erreurs: 0, misDeCote: 0 }]));
    for (const r of lu.receptions) { const t = ms(r && r.at); if (t == null) continue; const d = parJour[jourParis(t)]; if (!d) continue; d.recus++; if (r.etat === 'integre') d.ranges++; else if (r.etat === 'a-verifier') d.aVerifier++; else if (r.etat === 'erreur') d.erreurs++; }
    for (const q of lu.quarantaine) { const t = ms(q && q.at); if (t == null) continue; const d = parJour[jourParis(t)]; if (d) d.misDeCote++; }
    emails = liste.map((j) => parJour[j]);
  } else raisons.emails = 'base';
  let crons = null;
  if (Array.isArray(lu.curseurs)) {
    const parMoment = new Map();
    for (const c of lu.curseurs) {
      const id = String((c && c.id) || '');
      if (id.startsWith('cron_bail_')) { const m = id.slice('cron_bail_'.length); const e = parMoment.get(m) || { moment: m }; const j = Number(c.jusqua); e.enCours = Number.isFinite(j) && j > maintenant; parMoment.set(m, e); continue; }
      const m = c.moment || id.replace(/^cron_curseur_/, '').replace(/_\d{4}-\d{2}-\d{2}$/, '');
      const e = parMoment.get(m) || { moment: m };
      if (!e.jour || String(c.jour || '') > e.jour) Object.assign(e, { jour: c.jour || null, complet: String(c.complet) === 'true', total: Number.isFinite(Number(c.total)) ? Number(c.total) : null, at: c.at || null });
      parMoment.set(m, e);
    }
    crons = [...parMoment.values()].sort((a, b) => String(a.moment).localeCompare(String(b.moment)));
  } else raisons.crons = 'base';
  let parrainage = null;
  if (Array.isArray(lu.parrains)) parrainage = { filleuls: lu.parrains.length, payes: lu.parrains.filter((x) => x && x.paye_le).length, parrains: new Set(lu.parrains.map((x) => x && x.parrain).filter(Boolean)).size };
  else raisons.parrainage = lu.parrainsAbsents ? 'table-absente' : 'base';
  let base = null;
  if (lu.usage && !lu.usage.absente) base = { lignes: Array.isArray(lu.usage.lignesOwner) ? lu.usage.lignesOwner.reduce((s, x) => s + (Number(x.lignes) || 0), 0) : null, octets: lu.usage.octetsTotal, vendeurs: lu.usage.vendeurs };
  else raisons.base = lu.usage && lu.usage.absente ? 'migration-041' : 'base';
  return { jours: liste, emails, crons, parrainage, base, raisons };
}

// ── L'USAGE (lot 2, fonction PURE) ─────────────────────────────────────────
// Des agrégats anonymes seulement : les écrans ouverts et leur temps médian (mesures de
// terrain), les gestes touchés (clés fermées), les visites de l'accueil, les inscriptions
// du jour (pour la conversion visite → inscription). `null` = pas su.
export function assemblerUsage({ mesures, visites, utilisateurs }, { maintenant = Date.now(), jours = JOURS_SANTE } = {}) {
  const raisons = {};
  let ecrans = null, boutons = null;
  if (Array.isArray(mesures)) {
    const parJour = agregerJours(mesures);
    const histos = {}; let b = {};
    for (const a of Object.values(parJour)) {
      b = fusionnerBoutons(b, a.b);
      for (const [k, l] of Object.entries(a.h || {})) {
        const c = lireCle(k); if (!c || c.metrique !== 'peu' || !Array.isArray(l)) continue;
        const cur = histos[c.ecran] || new Array(l.length).fill(0);
        histos[c.ecran] = cur.map((x, i) => x + (Number(l[i]) || 0));
      }
    }
    ecrans = Object.entries(histos).map(([ecran, l]) => { const n = l.reduce((s, x) => s + x, 0); const p = percentile(l, bornesDe('peu'), 0.5); return { ecran, ouvertures: n, medianeMs: p == null ? null : Math.round(p) }; })
      .filter((x) => x.ouvertures > 0).sort((a, b2) => b2.ouvertures - a.ouvertures);
    boutons = Object.entries(b).map(([geste, n]) => ({ geste, n })).sort((a, b2) => b2.n - a.n);
  } else raisons.usage = 'base';
  const liste = [];
  for (let k = jours - 1; k >= 0; k--) liste.push(jourParis(maintenant - k * JOUR_MS));
  let accueil = null;
  const v = resumerVisites(visites);
  if (v && Array.isArray(utilisateurs)) {
    const inscrits = {};
    for (const u of utilisateurs) if (u && u.cree && u.id !== NEUTRE) { const j = jourParis(u.cree); inscrits[j] = (inscrits[j] || 0) + 1; }
    const parJour = Object.fromEntries(v.map((x) => [x.jour, x]));
    const provenances = {};
    for (const x of v) for (const [d, n] of Object.entries(x.provenances)) provenances[d] = (provenances[d] || 0) + n;
    accueil = {
      jours: liste.map((j) => ({ jour: j, vues: (parJour[j] || {}).vue || 0, essayer: (parJour[j] || {}).essayer || 0, connexion: (parJour[j] || {}).connexion || 0, inscriptions: inscrits[j] || 0 })),
      provenances: Object.entries(provenances).map(([d, n]) => ({ d, n })).sort((a, b2) => b2.n - a.n),
    };
    const t = accueil.jours.reduce((s, x) => ({ vues: s.vues + x.vues, essayer: s.essayer + x.essayer, inscriptions: s.inscriptions + x.inscriptions }), { vues: 0, essayer: 0, inscriptions: 0 });
    accueil.totaux = t;
  } else raisons.accueil = 'base';
  return { ecrans, boutons, accueil, raisons };
}

// ── LES LECTURES (toutes à la fois) ────────────────────────────────────────
async function lireUsageParOwner(env, fetcher) {
  const { url, service } = cfg(env);
  let r;
  try { r = await fetcher(`${url}/rest/v1/rpc/vrm_usage_vendeurs`, { method: 'POST', headers: { ...sbCle(service), 'Content-Type': 'application/json' }, body: JSON.stringify({ p_max: 100000 }) }); } catch (_) { return null; }
  if (!r) return null;
  if (r.status === 404) return { absente: true };
  if (!r.ok) return null;
  const j = await r.json().catch(() => null);
  if (!Array.isArray(j)) return null;
  const n = (x) => (Number.isFinite(Number(x)) ? Number(x) : null);
  return { lignesOwner: j.filter((x) => x && x.owner).map((x) => ({ owner: String(x.owner), lignes: n(x.lignes), octets: n(x.octets) })), vendeurs: n((j[0] || {}).vendeurs), octetsTotal: n((j[0] || {}).octets_total) };
}
export async function calculerAdmin({ proprio, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  const depuis = new Date(maintenant - JOURS_SANTE * JOUR_MS).toISOString();
  const L = (q) => lireTout(env, fetcher, q);
  const lireParrains = async () => { const { url, service } = cfg(env); try { const r = await fetcher(`${url}/rest/v1/parrainages?select=parrain&limit=1`, { headers: sbCle(service) }); if (r && r.status === 404) return { absente: true }; } catch (_) { return null; } return L(REQUETES_ADMIN.parrains); };
  const depuisJour = jourParis(maintenant - (JOURS_SANTE - 1) * JOUR_MS);
  const [utilisateurs, vinted, abonnements, lbc, ebay, vc, presences, vus, parrainsLu, curseurs, receptions, quarantaine, usage, mesures, visites] = await Promise.all([
    lireUtilisateurs(env, fetcher), L(REQUETES_ADMIN.vinted), L(REQUETES_ADMIN.abonnements), L(REQUETES_ADMIN.lbc), L(REQUETES_ADMIN.ebay), L(REQUETES_ADMIN.vc),
    L(REQUETES_ADMIN.presences), L(REQUETES_ADMIN.vus), lireParrains(), L(REQUETES_ADMIN.curseurs),
    L(requeteReceptions(depuis)), L(requeteQuarantaine(depuis)), lireUsageParOwner(env, fetcher),
    // (lot 2) les agrégats anonymes du propriétaire : mesures de terrain (gestes compris) et visites de l'accueil.
    L(`app_data?owner=eq.${proprio}&id=like.mesures_jour_*&id=gte.mesures_jour_${depuisJour}&select=id,data`),
    L(`app_data?owner=eq.${proprio}&id=like.${PREFIXE_VISITES}*&id=gte.${PREFIXE_VISITES}${depuisJour}&select=id,data`),
  ]);
  const parrains = parrainsLu && parrainsLu.absente ? null : parrainsLu;
  const lu = { utilisateurs, vinted, abonnements, lbc, ebay, vc, presences, vus, parrains, parrainsAbsents: !!(parrainsLu && parrainsLu.absente), curseurs, receptions, quarantaine, usage };
  const c = assemblerComptes(lu, { proprio });
  const s = assemblerSante(lu, { maintenant });
  const u = assemblerUsage({ mesures, visites, utilisateurs }, { maintenant });
  return { ok: true, at: new Date(maintenant).toISOString(), comptes: c.comptes, sante: { jours: s.jours, emails: s.emails, crons: s.crons, parrainage: s.parrainage, base: s.base }, usage: { ecrans: u.ecrans, boutons: u.boutons, accueil: u.accueil }, raisons: { ...c.raisons, ...s.raisons, ...u.raisons } };
}

// ── LA ROUTE (la porte d'abord) ────────────────────────────────────────────
export async function routeAdmin({ utilisateur, env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() }) {
  if (!utilisateur || !UUID.test(String(utilisateur.id || ''))) return { code: 401, corps: { ok: false, raison: 'session' } };
  if (!cfg(env).service) return { code: 503, corps: { ok: false, raison: 'non-configure' } };
  const proprio = await proprietaireInstallation({ env, fetcher });
  if (!proprio) return { code: 503, corps: { ok: false, raison: 'proprietaire-inconnu' } };
  if (String(utilisateur.id).toLowerCase() !== proprio) return { code: 403, corps: { ok: false, raison: 'proprietaire' } };
  return { code: 200, corps: await calculerAdmin({ proprio, env, fetcher, maintenant }) };
}
