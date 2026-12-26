// ═══════════════════════════════════════════════════════════════════════════
// LES PLANTAGES DE TOUS LES COMPTES, TRIÉS PAR FRÉQUENCE (11 nov., lot agent2-veille)
// ═══════════════════════════════════════════════════════════════════════════
// Le journal des plantages (src/plantages.js) range chaque erreur au nom du vendeur
// (`plantage_{empreinte}`, sans donnée personnelle : message nettoyé, écran,
// version, navigateur en deux mots). Le panneau du propriétaire ne montrait que les
// alertes ANONYMES par jour (`plantages_terrain_*`) : impossible de voir qu'une même
// erreur touche douze comptes cette semaine.
// Ici (`/api/compte?mode=mesures&quoi=plantages-comptes`, PROPRIÉTAIRE seul, la garde
// de `listerMesures`) : les 7 derniers jours, regroupés par TYPE (la clé de la veille,
// `regrouper`), triés par nombre de COMPTES touchés puis de fois. Lecture PROJETÉE
// (jamais `select=data`), paginée par `Range` avec un ordre total ; une page ratée ⇒
// `null` (« pas su », jamais une liste partielle). AUCUN identifiant de vendeur ne
// sort : un nombre de comptes.
// ═══════════════════════════════════════════════════════════════════════════
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai
import { ordreStable, finALaFrontiere } from './ordre-stable.js';
import { sbCle } from './cle.js';
import { regrouper, estBruit, cleType } from './veille-plantages.js';
import { PROPRIETAIRE_NEUTRE } from './proprietaire-email.js';
import { versionApp } from './signalement.js';   // (15 nov.) la version de l'app, sa forme seule
import { prefixeLike } from '../../src/motifLike.js';

export const JOURS_COMPTES = 7;
export const TYPES_MAX = 50;
const PAGE = 1000, PAGES_MAX = 20;
const cfg = (env) => ({ url: env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co', service: env.SUPABASE_SERVICE_KEY || '' });

// (15 nov., lot fiabilite-auto) `proprio` : le propriétaire de l'installation — ses propres
// plantages ne comptent pas (« les plantages des AUTRES vendeurs ») ; + versions et ouvertures
// bloquées (le dernier filet, origine `demarrage`).
export function plantagesParComptes(lignes, depuis, proprio = '') {
  const fois = new Map(), versions = new Map(), bloque = new Map();
  const moi = String(proprio || '').toLowerCase();
  lignes = (lignes || []).filter((l) => l && !(moi && String(l.owner || '').toLowerCase() === moi));
  const groupes = regrouper(lignes.filter((l) => l && String(l.owner || '') !== PROPRIETAIRE_NEUTRE), depuis);
  // « fois » : le nombre de fois vu sur chaque appareil (`nAppareil`), au moins 1 par ligne.
  for (const l of lignes || []) {
    if (!l || estBruit(l) || String(l.owner || '') === PROPRIETAIRE_NEUTRE || !((Date.parse(l.at || '') || 0) >= depuis)) continue;
    const k = cleType(l.message);
    fois.set(k, (fois.get(k) || 0) + Math.max(1, Number(l.n) || 1));
    const v = versionApp(l.version);
    if (v) { const m = versions.get(k) || new Map(); m.set(v, (m.get(v) || 0) + 1); versions.set(k, m); }
    if (l.origine === 'demarrage') bloque.set(k, (bloque.get(k) || 0) + 1);
  }
  return groupes.map((g) => ({
    cle: g.cle, message: g.message, comptes: g.vendeurs.size, fois: fois.get(g.cle) || g.n,
    ecrans: [...g.ecrans].slice(0, 5), appareils: [...g.appareils].slice(0, 5), dernier: new Date(g.dernier).toISOString(),
    versions: [...(versions.get(g.cle) || new Map()).entries()].sort((a, b) => b[1] - a[1]).map(([v]) => v).slice(0, 3), bloque: bloque.get(g.cle) || 0,
  })).sort((a, b) => b.comptes - a.comptes || b.fois - a.fois || b.dernier.localeCompare(a.dernier)).slice(0, TYPES_MAX);
}

// (24 déc., erreurs-du-jour) Les lignes brutes projetées des `jours` derniers jours (la carte « Erreurs du jour » les relit
// sur 24 h ET 7 j) : un tableau · `null` (pas su — une page ratée, jamais une liste partielle).
export async function lirePlantagesLignes({ env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), jours = JOURS_COMPTES } = {}) {
  const { url, service } = cfg(env);
  if (!service) return null;
  const depuis = maintenant - jours * 864e5;
  const chemin = `app_data?id=like.${prefixeLike('plantage_')}&meta->>at=gte.${encodeURIComponent(new Date(depuis).toISOString())}&select=owner,message:data->>message,ecran:data->>ecran,origine:data->>origine,navigateur:data->>navigateur,version:data->>version,n:data->>nAppareil,at:meta->>at&order=owner.asc,id.asc`;
  const lignes = [];
  for (let p = 0; p < PAGES_MAX; p++) {
    let r;
    try { r = await fetcher(ordreStable(`${url}/rest/v1/${chemin}`), { headers: { ...sbCle(service), 'Range-Unit': 'items', Range: `${p * PAGE}-${(p + 1) * PAGE - 1}` } }); } catch (_) { return null; }
    if (finALaFrontiere(r, p * PAGE)) return lignes;   // 416 à une frontière exacte = fin de liste
    if (!r || !r.ok) return null;
    const j = await r.json().catch(() => null);
    if (!Array.isArray(j)) return null;
    lignes.push(...j);
    if (j.length < PAGE) return lignes;
  }
  return null;   // plus de 20 000 lignes : on ne présente pas une partie comme le tout
}

export async function listerPlantagesComptes({ env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now(), proprio = '' } = {}) {
  const lignes = await lirePlantagesLignes({ env, fetcher, maintenant });
  return Array.isArray(lignes) ? plantagesParComptes(lignes, maintenant - JOURS_COMPTES * 864e5, proprio) : null;
}
