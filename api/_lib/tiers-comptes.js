// ═══════════════════════════════════════════════════════════════════════════
// UN COMPTE VINTED = UN COMPTE VRM, AUSSI POUR CE QUE KOPS / SOUK DONNENT À LIRE (24 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc., 17 h 00) : « un compte Vinted par compte VRM : si ce compte Vinted est connecté sur VRM, il ne peut pas
// être utilisé par un autre compte VRM ». La porte des gestes le tient (api/_lib/offres-serveur.js `decisionServeur`,
// 403 `compte-autre`). Restait un trou : ce que l'extension LIT chez un outil tiers (Kops, Souk : des comptes
// d'achat qu'aucun onglet vinted.fr ne prouve) était rangé tel quel, sous RLS, dans les lignes du vendeur :
//   `harvest_{compte VRM}_achats_tiers_{t1|t3|t4}`   { comptes: { 'id:N'|'p:pseudo': { id, pseudo } }, achats: { cle: { compteId, compte } } }
//   `harvest_{compte VRM}_messages_tiers_{t1|t3|t4}` { conversations: { n°: { compte } }, n }
//   `harvest_{compte VRM}_retours_tiers_{t1|t3|t4}`  { retours: { tx: { compte } }, convs: { n°: { compte } } }
//   `harvest_{compte VRM}_convtiers_{t1|t3|t4}_{n°}` { compte }
//   `harvest_{compte VRM}_bordretour_tiers_{tx}`   { account }
// Un compte Vinted déjà relié à UN AUTRE compte VRM entrait donc par là.
//
// `POST /api/compte?mode=lignes-tiers { lignes: [{ id, data }] }` : ces lignes passent par le serveur, qui demande pour
// CHAQUE compte Vinted qu'elles nomment la MÊME porte que les gestes — `decisionServeur(owner, acc, 'kops', 'vinted',
// { compte, verifier: true })` : la même règle (`verdictCompteVinted`), le même registre (`vinted_accounts`), la même offre
// (Kops dans Tout VRM), le même « pas su ». Aucune règle n'est recopiée ici.
//   · Le compte d'un enregistrement : son identifiant Vinted quand l'outil le donne (`id`, `compteId`) ; sinon son pseudo,
//     rattaché à un identifiant par la carte `comptes` de l'outil (même ligne ou même envoi), sinon par le LOGIN exact du
//     registre (`idsVintedDeLogin`). Aucun pseudo connu ⇒ l'enregistrement n'est jugé sur rien (« pas su » ne vaut pas « autre »).
//   · `compte-autre` ⇒ ce compte et tout ce qui lui appartient sont RETIRÉS de la ligne avant l'écriture (ce n'est pas sa
//     donnée) ; une ligne qui n'est QUE ce compte (une conversation, un bordereau de retour) n'est pas écrite. Le reste
//     s'écrit. Le refus est DIT : dans la réponse (`comptesRefuses`, avec la phrase et le geste) et dans SES lignes
//     (`vrm_vinted_litige_{id}`, la même que api/vinted-connect.js, jamais l'autre propriétaire) que la carte « déjà relié à
//     un autre compte VRM » de l'app lit déjà (src/AlerteDejaRelie.jsx : Aujourd'hui, Comptes liés, Premiers pas). Noté sans
//     écraser un litige déjà là (une capture toutes les 20 min ne ferait pas revenir une carte masquée).
//   · Registre muet : ce que dit la porte (abonnement obligatoire ⇒ 503, RIEN d'écrit, l'extension garde ses lignes et
//     réessaie ; avant, rien ne change). Offre sans Kops ⇒ le refus de la porte, rien d'écrit.
//   · Mêmes bornes qu'une écriture directe (migration 068) : taille de ligne et écritures par heure du plan.
// scripts/audit-compte-unique-tiers.cjs EXÉCUTE cette route (rouge sur le code d'avant, `--prouve` par mutations).
// ═══════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { decisionServeur, idsVintedDeLogin } from './offres-serveur.js';
import { ligneTropGrosse, plafondsDuPlan, decisionEcritures } from './gratuits-legers.js';
import { compterEcrituresServeur } from './lignes-geste.js';
import { uidValide } from './plan-regle.js';

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
export const LIGNES_TIERS_MAX = 40;
export const OCTETS_TIERS_MAX = 4 * 1024 * 1024;
const RE_PSEUDO = /^[\p{L}\p{N}._-]{2,40}$/u;
// L'outil de chaque code (la même table que l'extension, `VIA_OUTIL`) : la source notée sur le litige.
// (30 déc.) t2 retiré : une ligne t2 (extension d'avant) ne passe plus la porte (`RE_LIGNE`), rien n'en est écrit.
export const OUTIL_DU_CODE = Object.freeze({ t1: 'kops', t3: 'kops', t4: 'souk' });
// Les lignes tiers et OÙ chacune nomme ses comptes : des cartes d'enregistrements (`[carte, champ id, champ pseudo]`) ou
// l'enregistrement à la racine (`racine`).
export const FORMES_TIERS = Object.freeze({
  achats_tiers: { cartes: [['comptes', 'id', 'pseudo'], ['achats', 'compteId', 'compte']] },
  messages_tiers: { cartes: [['conversations', null, 'compte']] },
  retours_tiers: { cartes: [['retours', null, 'compte'], ['convs', null, 'compte']] },
  convtiers: { racine: [null, 'compte'] },
  bordretour_tiers: { racine: [null, 'account'] },
});
const RE_LIGNE = /^harvest_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})_(?:(achats_tiers|messages_tiers|retours_tiers)_(t[134])|(convtiers)_(t[134])_\d{5,20}|(bordretour_tiers)_\d{5,20})$/;
// La ligne : { owner, famille, code } ou null (pas une ligne tiers).
export function ligneTiers(id) {
  const m = RE_LIGNE.exec(String(id || ''));
  if (!m) return null;
  return { owner: m[1], famille: m[2] || m[4] || m[6], code: m[3] || m[5] || null };
}
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const refDe = (rec, champId, champPseudo) => {
  const r = objet(rec); if (!r) return null;
  const id = champId && uidValide(r[champId]) ? String(r[champId]).trim() : '';
  const ps = champPseudo && typeof r[champPseudo] === 'string' && RE_PSEUDO.test(r[champPseudo]) ? r[champPseudo] : '';
  return id || ps ? { id, pseudo: ps } : null;
};
// Chaque enregistrement d'une ligne qui nomme un compte : { ref, ou: [carte, clé] | null (racine) }.
export function refsDeLigne(famille, data) {
  const f = FORMES_TIERS[famille], d = objet(data);
  if (!f || !d) return [];
  const out = [];
  if (f.racine) { const r = refDe(d, f.racine[0], f.racine[1]); if (r) out.push({ ref: r, ou: null }); return out; }
  for (const [carte, cid, cps] of f.cartes) {
    const c = objet(d[carte]); if (!c) continue;
    for (const [k, rec] of Object.entries(c)) { const r = refDe(rec, cid, cps); if (r) out.push({ ref: r, ou: [carte, k] }); }
  }
  return out;
}
// Le pseudo → l'identifiant, d'après la carte `comptes` que l'outil a donnée (là où il dit les deux).
export function pseudosConnus(lignes) {
  const m = new Map();
  for (const l of lignes) {
    const lt = ligneTiers(l && l.id);
    if (!lt || lt.famille !== 'achats_tiers') continue;
    const c = objet(objet(l.data) && l.data.comptes); if (!c) continue;
    for (const rec of Object.values(c)) { const r = refDe(rec, 'id', 'pseudo'); if (r && r.id && r.pseudo) m.set(r.pseudo, r.id); }
  }
  return m;
}
// La ligne SANS les enregistrements des comptes refusés (copie ; l'original n'est pas touché). `null` = rien ne reste
// (ligne d'un seul compte, refusé).
export function ligneSans(famille, data, estRefuse) {
  const f = FORMES_TIERS[famille];
  if (!f) return data;
  if (f.racine) { const r = refDe(data, f.racine[0], f.racine[1]); return r && estRefuse(r) ? null : data; }
  const out = { ...data };
  for (const [carte, cid, cps] of f.cartes) {
    const c = objet(out[carte]); if (!c) continue;
    const garde = {};
    for (const [k, rec] of Object.entries(c)) { const r = refDe(rec, cid, cps); if (!(r && estRefuse(r))) garde[k] = rec; }
    out[carte] = garde;
  }
  if (famille === 'messages_tiers' && Number.isInteger(out.n) && objet(out.conversations)) out.n = Object.keys(out.conversations).length;
  return out;
}

export async function routeLignesTiers(req, res, corps, deps) {
  const repondre = (code, c) => res.status(code).json(c);
  const u = await deps.utilisateurDe(req);
  if (u === undefined) return repondre(503, { ok: false, raison: 'pas-su' });
  if (!u) return repondre(401, { ok: false, raison: 'session' });
  const lignes = corps && Array.isArray(corps.lignes) ? corps.lignes : null;
  if (!lignes || !lignes.length || lignes.length > LIGNES_TIERS_MAX) return repondre(400, { ok: false, raison: 'demande' });
  let octets = 0; try { octets = Buffer.byteLength(JSON.stringify(lignes)); } catch (_) { octets = Infinity; }
  if (!(octets <= OCTETS_TIERS_MAX)) return repondre(413, { ok: false, raison: 'trop-gros' });
  const acc = await deps.accesDe(req);
  const decider = deps.decision || decisionServeur;
  const porte = (compte) => decider(u.id, acc, 'kops', 'vinted', { compte, verifier: true });
  // 1. L'offre (Kops dans Tout VRM ; plateforme ouverte ; « pas su ») : la porte, sans compte.
  const d0 = await porte(null);
  if (!d0 || !d0.ok) return repondre((d0 && d0.status) || 503, { ok: false, raison: (d0 && d0.raison) || 'pas-su', message: d0 && d0.message, rien: true });
  // 2. Les lignes recevables : une ligne tiers de CE compte VRM, des données en objet.
  const refusees = [], raisons = {}, recevables = [];
  for (const l of lignes) {
    const id = l && typeof l === 'object' ? String(l.id || '') : '';
    const lt = ligneTiers(id);
    if (!lt || lt.owner !== String(u.id) || !objet(l.data)) { refusees.push(id); if (id) raisons[id] = 'demande'; continue; }
    if (ligneTropGrosse(d0.plan, l.data)) { refusees.push(id); raisons[id] = 'trop-gros'; continue; }
    recevables.push({ id, lt, data: l.data, refs: refsDeLigne(lt.famille, l.data) });
  }
  // 3. Chaque compte Vinted nommé, à la porte. Le pseudo seul : la carte de l'outil, sinon le login exact du registre.
  const parPseudo = pseudosConnus(recevables);
  const lireLogin = deps.idsDeLogin || idsVintedDeLogin;
  const idsDuLogin = new Map();
  const idsDe = async (ref) => {
    if (ref.id) return [ref.id];
    const k = ref.pseudo;   // le pseudo EXACT (casse comprise) : mieux vaut un blanc qu'un faux
    if (parPseudo.has(k)) return [parPseudo.get(k)];
    if (!idsDuLogin.has(k)) idsDuLogin.set(k, await lireLogin(ref.pseudo));
    return idsDuLogin.get(k);
  };
  const verdicts = new Map(), pseudoDe = new Map();
  for (const r of recevables) for (const { ref } of r.refs) {
    const ids = await idsDe(ref);
    // Le login pas lu : le « pas su » de la porte (abonnement obligatoire ⇒ rien d'écrit ; avant, rien ne change).
    if (ids === undefined) { if (acc && acc.obligatoire === true && !acc.proprietaire) return repondre(503, { ok: false, raison: 'pas-su', rien: true }); continue; }
    for (const vid of ids) {
      if (ref.pseudo) { if (!pseudoDe.has(vid)) pseudoDe.set(vid, new Set()); pseudoDe.get(vid).add(ref.pseudo); }
      if (verdicts.has(vid)) continue;
      const d = await porte(vid);
      if (d && d.ok) verdicts.set(vid, { ok: true });
      else if (d && d.raison === 'compte-autre') verdicts.set(vid, { ok: false, message: d.message });
      else return repondre((d && d.status) || 503, { ok: false, raison: (d && d.raison) || 'pas-su', message: d && d.message, rien: true });
    }
  }
  const autres = [...verdicts.entries()].filter(([, v]) => !v.ok).map(([vid]) => vid);
  const autresSet = new Set(autres);
  const pseudosAutres = new Set(autres.flatMap((v) => [...(pseudoDe.get(v) || [])]));
  for (const [k, vid] of idsDuLogin) if (Array.isArray(vid) && vid.some((x) => autresSet.has(x))) pseudosAutres.add(k);
  for (const [k, vid] of parPseudo) if (autresSet.has(vid)) pseudosAutres.add(k);
  const estRefuse = (ref) => (ref.id ? autresSet.has(ref.id) : pseudosAutres.has(ref.pseudo));
  // 4. Ce qui reste de chaque ligne.
  const aEcrire = [];
  for (const r of recevables) {
    const data = autres.length ? ligneSans(r.lt.famille, r.data, estRefuse) : r.data;
    if (data === null) { refusees.push(r.id); raisons[r.id] = 'compte-autre'; continue; }
    aEcrire.push({ owner: String(u.id), id: r.id, data });
  }
  // 5. Le refus DIT, dans SES lignes (la carte de l'app) : jamais l'autre propriétaire, jamais écrasé.
  const S = process.env.SUPABASE_SERVICE_KEY || '';
  const ecrireLignes = deps.ecrire || (async (rangs, sansEcraser) => {
    if (!S) return false;
    const rep = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST',
      headers: { ...sbCle(S), 'Content-Type': 'application/json', Prefer: `resolution=${sansEcraser ? 'ignore' : 'merge'}-duplicates,return=minimal` },
      body: JSON.stringify(rangs),
    }, 15000);
    return rep.ok;
  });
  const outil = OUTIL_DU_CODE[(recevables.find((r) => r.lt.code) || {}).lt?.code] || 'kops';
  const comptesRefuses = autres.map((vid) => ({ id: vid, pseudo: [...(pseudoDe.get(vid) || [])][0] || null, raison: 'compte-autre', message: verdicts.get(vid).message }));
  if (comptesRefuses.length) {
    const at = new Date().toISOString();
    try { await ecrireLignes(comptesRefuses.map((c) => ({ owner: String(u.id), id: `vrm_vinted_litige_${c.id}`, data: { vinted_user_id: c.id, at, source: outil, ...(c.pseudo ? { pseudo: c.pseudo } : {}) } })), true); } catch (_) { /* le refus est dit dans la réponse de toute façon */ }
  }
  if (!aEcrire.length) return repondre(200, { ok: true, acceptees: [], refusees, raisons, comptesRefuses });
  // 6. Le plafond d'écritures par heure du plan (migration 068), compté avant d'écrire : au plafond, rien n'est écrit.
  const ce = decisionEcritures(await (deps.compterEcritures || ((o, n, pl) => compterEcrituresServeur(o, n, pl, S)))(u.id, aEcrire.length, plafondsDuPlan(d0.plan).ecrituresHeure));
  if (!ce.ok) { try { res.setHeader('Retry-After', '3600'); } catch (_) {} return repondre(429, { ok: false, raison: ce.raison, comptesRefuses }); }
  let ok = false;
  try { ok = await ecrireLignes(aEcrire, false); } catch (_) { ok = false; }
  if (!ok) return repondre(503, { ok: false, raison: 'ecriture', comptesRefuses });
  return repondre(200, { ok: true, acceptees: aEcrire.map((l) => l.id), refusees, raisons, comptesRefuses });
}
