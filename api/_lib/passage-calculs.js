// ═══════════════════════════════════════════════════════════════════════════
// LE PASSAGE À L'OFFRE DES CALCULS — UNE SEULE FOIS, LU AU SERVEUR (24 déc. 2026, lot passage-1999)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc., 17 h 23) : « quand il passe à 19,99, on va tout recalculer depuis le début… avec une animation du robot ».
// Sous 19,99 € les sommes et analyses sont au faux gabarit (lot achats-sans-kops, `OFFRE_MINIMALE.calculs`). Quand l'offre
// d'un client OUVRE les calculs, l'app relance tous ses calculs et le robot les refait étape par étape (src/robot/PassageCalculs.jsx).
//
// LA RÈGLE (le serveur seul la tient ; le navigateur ne fait qu'AFFICHER `passageCalculs`) :
//   · la marque `vrm_passage_calculs` (app_data, écrite par la clé de service) garde le DERNIER état vu : { plan, calculs } ;
//   · plan pas su (`null`), propriétaire, « Voir comme » ⇒ rien (ni lu, ni écrit, aucun passage) ;
//   · marque pas lue (lecture ratée) ⇒ RIEN n'est écrit, aucun passage (« lecture KO, écriture OK » est le cas qui détruit) ;
//   · aucune marque (premier passage par cette route) ⇒ l'état est noté, AUCUN passage (rien ne prouve un changement) ;
//   · marque « fermés » et calculs maintenant OUVERTS ⇒ LE PASSAGE { id, de, vers, le } : écrit par un PATCH conditionnel
//     (`data->>calculs=eq.false`) — deux lectures simultanées, une seule gagne ; écriture ratée ⇒ aucun passage rendu
//     (sinon il reviendrait à chaque lecture) ;
//   · passage écrit mais pas encore VU (l'app fermée avant la fin) ⇒ rendu tel quel, 7 jours au plus ;
//   · l'app dit « vu » (`mode=passage-calculs-vu`, l'id) ⇒ `vu: true`, plus jamais rendu ;
//   · descente (calculs refermés) ⇒ la marque repasse à « fermés » : une nouvelle montée refera UN passage.
// Pur sauf `passageCalculsDe` / `marquerPassageVu`, qui reçoivent `fetcher` (le banc les exécute sur une base simulée).
// Tenu par scripts/audit-passage-calculs.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { droitsDuPlan, planValide } from './plan-regle.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const ID_PASSAGE = 'vrm_passage_calculs';
export const PASSAGE_GARDE_MS = 7 * 86400000;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ID_RE = /^p\d{10,16}$/;

// La marque lue : objet valide · null (aucune, ou illisible ⇒ refaite) · undefined (pas lue).
export function marqueValide(d) {
  if (d === undefined) return undefined;
  if (!d || typeof d !== 'object' || typeof d.calculs !== 'boolean' || !planValide(d.plan)) return null;
  return d;
}
const passageValide = (p) => !!p && typeof p === 'object' && ID_RE.test(String(p.id || '')) && planValide(p.de) && planValide(p.vers) && Number.isFinite(Date.parse(p.le));

// LA DÉCISION, pure. marque : undefined · null · { plan, calculs, passage?, vu? }. Rend { passage, ecrire, mode } :
//   mode 'rien' · 'noter' (upsert) · 'monter' (PATCH conditionnel : calculs était false) · 'descendre' (PATCH).
export function deciderPassage(marque, plan, maintenant = Date.now()) {
  const rien = { passage: null, ecrire: null, mode: 'rien' };
  if (marque === undefined || !planValide(plan)) return rien;
  const calculs = droitsDuPlan(plan).calculs === true;
  const at = new Date(maintenant).toISOString();
  const m = marqueValide(marque);
  if (m === null) return { passage: null, ecrire: { plan, calculs, at }, mode: 'noter' };
  if (m.calculs === false && calculs) {
    const passage = { id: 'p' + Math.floor(maintenant), de: m.plan, vers: plan, le: at };
    return { passage, ecrire: { plan, calculs: true, at, passage, vu: false }, mode: 'monter' };
  }
  if (m.calculs === true && !calculs) return { passage: null, ecrire: { plan, calculs: false, at }, mode: 'descendre' };
  if (calculs && m.vu === false && passageValide(m.passage) && maintenant - Date.parse(m.passage.le) < PASSAGE_GARDE_MS) return { passage: m.passage, ecrire: null, mode: 'rien' };
  return rien;
}

const URL_BASE = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const entetes = (service, plus = {}) => ({ ...sbCle(service), ...plus });
const urlLigne = (owner) => `${URL_BASE()}/rest/v1/app_data?owner=eq.${encodeURIComponent(owner)}&id=eq.${ID_PASSAGE}`;

export async function lireMarque(owner, { fetcher: f = fetchAvecDelai, service = process.env.SUPABASE_SERVICE_KEY || '' } = {}) {
  if (!service || !UUID.test(String(owner || '')) || typeof f !== 'function') return undefined;
  try {
    const r = await f(`${urlLigne(owner)}&select=data&limit=1`, { headers: entetes(service) });
    if (!r || !r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return j[0] && j[0].data && typeof j[0].data === 'object' ? j[0].data : null;
  } catch (_) { return undefined; }
}

// Le passage À RENDRE à l'app pour CE compte (ou null). Toute panne ⇒ null, rien d'inventé.
export async function passageCalculsDe(owner, plan, { proprietaire = false, voirComme = null, fetcher: f = fetchAvecDelai, service = process.env.SUPABASE_SERVICE_KEY || '', maintenant = Date.now() } = {}) {
  if (proprietaire || voirComme || !planValide(plan)) return null;
  const marque = await lireMarque(owner, { fetcher: f, service });
  const d = deciderPassage(marque, plan, maintenant);
  if (d.mode === 'rien') return d.passage;
  try {
    if (d.mode === 'noter') {
      const r = await f(`${URL_BASE()}/rest/v1/app_data?on_conflict=owner,id`, {
        method: 'POST', headers: entetes(service, { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }),
        body: JSON.stringify([{ owner: String(owner).toLowerCase(), id: ID_PASSAGE, data: d.ecrire }]),
      });
      void r;
      return null;
    }
    const cond = d.mode === 'monter' ? '&data->>calculs=eq.false' : '';
    const r = await f(urlLigne(owner) + cond, {
      method: 'PATCH', headers: entetes(service, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
      body: JSON.stringify({ data: d.ecrire }),
    });
    if (d.mode !== 'monter') return null;
    if (!r || !r.ok) return null;
    const j = await r.json().catch(() => null);
    // Une seule ligne changée : CETTE lecture a gagné le passage (une autre lecture simultanée ne le rend pas).
    return Array.isArray(j) && j.length === 1 ? d.passage : null;
  } catch (_) { return null; }
}

// « Vu » : l'app a montré le robot jusqu'au bout. Seul le passage de CET id est marqué ; rend true · false.
export async function marquerPassageVu(owner, id, { fetcher: f = fetchAvecDelai, service = process.env.SUPABASE_SERVICE_KEY || '', maintenant = Date.now() } = {}) {
  if (!ID_RE.test(String(id || ''))) return false;
  const marque = marqueValide(await lireMarque(owner, { fetcher: f, service }));
  if (!marque || !passageValide(marque.passage) || marque.passage.id !== id) return false;
  if (marque.vu === true) return true;
  try {
    const r = await f(`${urlLigne(owner)}&data->passage->>id=eq.${encodeURIComponent(id)}`, {
      method: 'PATCH', headers: entetes(service, { 'Content-Type': 'application/json', Prefer: 'return=representation' }),
      body: JSON.stringify({ data: { ...marque, vu: true, vuLe: new Date(maintenant).toISOString() } }),
    });
    if (!r || !r.ok) return false;
    const j = await r.json().catch(() => null);
    return Array.isArray(j) && j.length === 1;
  } catch (_) { return false; }
}
