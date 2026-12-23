// ═══════════════════════════════════════════════════════════════════════════
// LES BOTS D'ACHAT VINTED QUE VRM LIT — la liste UNIQUE (23 déc. 2026, ext. 5.785 `botstout`)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « Kops, V-Tools, et le dernier, et Souk, tous les bots en fait. Il faudrait que VRM, l'extension,
// puisse reconnaître absolument tout […] Et tous les comptes. »
// Un bot = un outil web d'achat Vinted multi-comptes. L'extension lit ce que SA page reçoit déjà (lecture seule,
// aucune écriture chez lui) et range `harvest_{compte VRM}_achats_tiers_{code}` (récit :
// docs/passation/2026-12-23-ext-bots.md).
//
// Cette liste est la seule à faire foi côté app (porte d'offre, filtres, écrans) ; l'extension en porte une copie
// (`TIERS_OUTILS`, `VIA_OUTIL`, `TIERS_NOMS` de background.js, `NOMS` de vrm-bilan.js), et
// `scripts/audit-bots-tout-lire.cjs` §L refuse toute divergence (un bot ajouté ici sans l'extension, ou l'inverse).
//   · `id`       : le nom court que l'app écrit partout (`via`, `RJ_SITES`, `CONNEXIONS`) ;
//   · `codes`    : les codes de ligne de l'extension (t1…t4) — Kops a deux domaines, donc deux codes ;
//   · `domaines` : les domaines lus (et leurs sous-domaines, l'API du bot) ;
//   · `origine`  : où ouvrir le bot.
// Ajouter un bot : une entrée ici, une dans TIERS_OUTILS (+ VIA_OUTIL, TIERS_NOMS, vrm-bilan.js NOMS, le manifeste
// `optional_host_permissions`), et l'audit le vérifie.
// ═══════════════════════════════════════════════════════════════════════════

export const BOTS = Object.freeze([
  Object.freeze({ id: 'kops', nom: 'Kops', codes: Object.freeze(['t1', 't3']), domaines: Object.freeze(['kops.gg', 'getkops.com']), origine: 'https://kops.gg' }),
  Object.freeze({ id: 'vtools', nom: 'V-Tools', codes: Object.freeze(['t2']), domaines: Object.freeze(['v-tools.com']), origine: 'https://v-tools.com' }),
  Object.freeze({ id: 'souk', nom: 'Souk', codes: Object.freeze(['t4']), domaines: Object.freeze(['souk.to']), origine: 'https://souk.to/app' }),
]);

// Les noms courts, dans l'ordre (porte d'offre : « un de ces bots » ⇒ la même règle pour tous).
export const BOTS_IDS = Object.freeze(BOTS.map((b) => b.id));

// Le bot d'un nom court (`via`), d'un code de ligne (t1…t4), d'un hôte (sous-domaines compris) — `null` si aucun.
export const botDeId = (id) => BOTS.find((b) => b.id === id) || null;
export const botDeCode = (code) => BOTS.find((b) => b.codes.includes(String(code || ''))) || null;
export function botDeHote(hote) {
  const h = String(hote || '').toLowerCase().replace(/\.$/, '');
  if (!h) return null;
  return BOTS.find((b) => b.domaines.some((d) => h === d || h.endsWith('.' + d))) || null;
}
// Un `via` est-il un bot ? (« kops », « vtools », « souk » — « outil » = un bot jamais nommé, t1 d'avant : oui aussi)
export const estBot = (via) => via === 'outil' || BOTS_IDS.includes(String(via || ''));
