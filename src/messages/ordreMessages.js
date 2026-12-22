// ═════════════════════════════════════════════════════════════════════════════
//  L'ORDRE DES COMPTES DANS MESSAGES (21 déc. 2026, lot messages-favoris-21dec)
// ═════════════════════════════════════════════════════════════════════════════
// CLAUDE.md §3 « Messages, comptes » (Julien, 12 nov.) : comptes SÉPARÉS — le compte de l'ONGLET d'abord, puis chaque autre
// compte ; du plus récent au plus ancien DANS chaque groupe. Ne pas mélanger.
// Avant ce lot, un compte qui avait une question eBay en attente passait DEVANT le compte de l'onglet : il reste en tête des
// AUTRES comptes (règle du 27 nov.), jamais devant celui de l'onglet.
// RÈGLE PURE (aucune lecture, aucun rendu) — exécutée par scripts/audit-messages-comptes-ordre.cjs, rendue par FilsTous.
//   groupes : [{ cle, onglet: bool, fils: [{ at }] }] — `fils` déjà triés dans le groupe (du plus récent au plus ancien) ;
//   at(f)   : l'instant d'un fil (ms) ou null ;
//   attente(g) : l'âge de la plus ancienne question à répondre du groupe (ms), ou null.
// ═════════════════════════════════════════════════════════════════════════════

const nb = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : -Infinity);

// Les fils d'UN groupe : du plus récent au plus ancien (instant inconnu en dernier, l'ordre reçu gardé — tri stable).
export function trierFilsGroupe(fils, at = (f) => f && f.at) {
  return (Array.isArray(fils) ? fils : []).map((f, i) => ({ f, i, t: nb(at(f)) }))
    .sort((a, b) => (b.t - a.t) || (a.i - b.i)).map((x) => x.f);
}

// Les GROUPES : l'onglet d'abord (s'il y en a plusieurs — Vinted et Vestiaire —, le plus récent d'abord), puis les comptes qui
// ont une question à répondre (la plus ancienne attente d'abord), puis les autres du plus récent au plus ancien.
export function ordreGroupesMessages(groupes, { at = (f) => f && f.at, attente = () => null } = {}) {
  const L = (Array.isArray(groupes) ? groupes : []).filter(Boolean);
  const recent = (g) => nb(at(g.fils && g.fils[0]));
  const parRecence = (a, b) => (recent(b) - recent(a)) || String(a.cle).localeCompare(String(b.cle));
  const onglet = L.filter((g) => g.onglet === true).sort(parRecence);
  const autres = L.filter((g) => g.onglet !== true);
  const att = (g) => { const x = attente(g); return x == null || !Number.isFinite(Number(x)) ? null : Number(x); };
  const avec = autres.filter((g) => att(g) != null).sort((a, b) => (att(a) - att(b)) || String(a.cle).localeCompare(String(b.cle)));
  const sans = autres.filter((g) => att(g) == null).sort(parRecence);
  return [...onglet, ...avec, ...sans];
}
