// ═══════════════════════════════════════════════════════════════════════════
// LE PORTE-MONNAIE VINTED, COMPTE PAR COMPTE — la règle (4 nov.)
// ═══════════════════════════════════════════════════════════════════════════
// Le solde de chaque compte est LU par l'extension, jamais déduit des ventes :
// `harvest_{uid}_billing` (deux formes mesurées en base le 4 nov. :
// `{ main, escrow }` — la page « porte-monnaie » — et `{ balance,
// pending_balance, invoice_lines }` — `/users/{id}/payouts`, lu à chaque visite) ;
//   disponible = `main` sinon `balance` · en attente = `escrow` sinon `pending_balance`.
// Les VIREMENTS vers la banque : les lignes `entity_type: "payout"` du relevé
// (`harvest_{uid}_releve_{mois}`, `lignes[].quoi === 'payout'`) et du mois
// courant (`invoice_lines` de la forme versement). Un compte jamais lu ⇒ « — »,
// jamais 0. Une lecture de plus de 24 h ⇒ « à confirmer » (l'argent bouge).
// Un compte écarté (comptes sélectionnés) n'entre pas dans le total : il est
// NOMMÉ à part. Fonctions PURES (scripts/audit-porte-monnaie.cjs).
export const PM_FRAIS_MS = 24 * 60 * 60 * 1000;
// (31 déc., v19-vrai — capture de Julien : « 3 102 € En attente · Solde lu il y a 43 j », « — Disponible · Solde lu il y a 43 j ») UN SOLDE LU
// IL Y A SEPT JOURS OU PLUS N'ENTRE PLUS DANS UN TOTAL : l'argent a bougé (une vente se règle en une semaine). Un seul petit compte pas
// rouvert depuis 43 jours vieillissait toute la tuile et effaçait le disponible des comptes lus la veille. Le total = les comptes lus
// récemment, la couverture dite (« 3 comptes sur 9 ») ; les anciens restent dans le détail, nommés, avec leur date.
export const PM_ANCIEN_J = 7;
const estRecent = (x, maintenant) => (Number.isFinite(x.jours) ? x.jours < PM_ANCIEN_J : !!(Number(x.at) > 0 && maintenant - Number(x.at) < PM_ANCIEN_J * 86400000));
// La somme d'un total : incomplète et nulle ⇒ « pas su » (« au moins 0 € » ne se dit pas, un 0 lu sur deux comptes n'est pas LE solde).
const total0 = (v, partiel) => (v === 0 && partiel ? null : v);
const montant = (x) => {
  const v = x && typeof x === 'object' ? x.amount : x;
  if (v == null || v === '') return null;
  const f = parseFloat(String(v).replace(',', '.'));
  return isFinite(f) ? f : null;
};
// (12 nov., revue de robustesse, point 50) Un solde dans une AUTRE devise que l'euro
// (compte vinted.co.uk : GBP) n'est jamais additionné aux euros, ni converti : le
// compte est écarté du total et NOMMÉ (CLAUDE.md §3 International).
export const deviseAutre = (x) => {
  const c = x && typeof x === 'object' ? (x.currency_code || x.currency) : null;
  return c && String(c).toUpperCase() !== 'EUR' ? String(c).toUpperCase() : null;
};
const uidDe = (id, re) => { const m = re.exec(String(id || '')); return m ? m[1] : ''; };

// billing : [{ id, cap, main, escrow, balance, pending, lignes }] (projection) | null (pas su) | undefined (en cours)
// releves : [{ id, lignes }] | null ; comptes : [{ uid, nom }] (comptes vivants) ; ecarte(uid) → vrai si exclu.
export function porteMonnaieParCompte({ billing, releves, comptes = [], ecarte = () => false, maintenant = Date.now() } = {}) {
  if (billing === undefined) return { etat: 'encours' };
  if (billing === null) return { etat: 'passu' };
  const parUid = {};
  for (const r of billing) {
    const uid = uidDe(r && r.id, /^harvest_(\d+)_billing$/);
    if (!uid) continue;
    const dispo = montant(r.main) != null ? montant(r.main) : montant(r.balance);
    const attente = montant(r.escrow) != null ? montant(r.escrow) : montant(r.pending);
    if (dispo == null && attente == null) continue;         // pas un porte-monnaie (« pas lu »)
    const at = Date.parse(r.cap || '') || null;
    const devise = deviseAutre(r.main) || deviseAutre(r.balance) || deviseAutre(r.escrow) || deviseAutre(r.pending);
    parUid[uid] = devise ? { dispo: null, attente: null, at, devise, lignesMois: [] } : { dispo, attente, at, lignesMois: Array.isArray(r.lignes) ? r.lignes : [] };
  }
  const lignes = comptes.map((c) => {
    const uid = String(c.uid);
    const p = parUid[uid];
    const exclu = !!ecarte(uid);
    if (!p) return { uid, nom: c.nom || uid, dispo: null, attente: null, at: null, vieux: false, jamais: true, exclu };
    return { uid, nom: c.nom || uid, dispo: p.dispo, attente: p.attente, at: p.at, vieux: !(p.at && maintenant - p.at <= PM_FRAIS_MS), jamais: false, exclu, ...(p.devise ? { devise: p.devise } : {}) };
  });
  const dedans = lignes.filter((l) => !l.exclu && !l.devise);
  const lusTous = dedans.filter((l) => !l.jamais), lus = lusTous.filter((l) => estRecent(l, maintenant)), incomplet = lus.length < dedans.length;
  for (const l of lusTous) if (!lus.includes(l)) l.ancien = true;   // montré avec sa date, hors du total
  const somme = (k) => (lus.some((l) => l[k] != null) ? Math.round(lus.reduce((s, l) => s + (l[k] || 0), 0) * 100) / 100 : null);
  const total = { dispo: total0(somme('dispo'), incomplet), attente: total0(somme('attente'), incomplet), anciens: lusTous.filter((l) => l.ancien).map((l) => l.nom), lus: lus.length, sur: dedans.length,
    manque: dedans.filter((l) => l.jamais).map((l) => l.nom), vieux: lusTous.filter((l) => l.vieux).map((l) => l.nom),
    exclus: lignes.filter((l) => l.exclu).map((l) => l.nom),
    autreDevise: lignes.filter((l) => !l.exclu && l.devise).map((l) => `${l.nom} (${l.devise})`) };
  // Les virements : par compte, dédoublonnés par identifiant de ligne.
  const nomDe = Object.fromEntries(comptes.map((c) => [String(c.uid), c.nom || String(c.uid)]));
  const vus = new Set(), virements = [];
  const ajouter = (uid, l, quoi) => {
    if (!l || typeof l !== 'object' || !(uid in nomDe)) return;
    const estVirement = quoi === 'releve' ? l.quoi === 'payout' : l.entity_type === 'payout';
    if (!estVirement) return;
    const m = quoi === 'releve' ? (typeof l.montant === 'number' ? l.montant : null) : (deviseAutre(l.amount) ? null : montant(l.amount));
    const d = Date.parse(l.date || '');
    if (m == null || !isFinite(d)) return;
    const k = uid + '|' + (l.id != null ? String(l.id) : d + '|' + m);
    if (vus.has(k)) return; vus.add(k);
    virements.push({ uid, nom: nomDe[uid], date: d, montant: Math.abs(m), enCours: quoi === 'releve' ? l.attente === true : l.pending === true, exclu: !!ecarte(uid) });
  };
  for (const r of (Array.isArray(releves) ? releves : [])) {
    const uid = uidDe(r && r.id, /^harvest_(\d+)_releve_/);
    for (const l of (Array.isArray(r && r.lignes) ? r.lignes : [])) ajouter(uid, l, 'releve');
  }
  for (const uid of Object.keys(parUid)) for (const l of parUid[uid].lignesMois) ajouter(uid, l, 'mois');
  virements.sort((a, b) => b.date - a.date);
  return { etat: 'lu', lignes, total, virements, virementsPasSu: releves === null };
}

// LE PORTE-MONNAIE DE TOUTE L'APP (27 déc., Julien : « à côté, on a le porte-monnaie : en attente et disponible ») : UNE somme, celle des
// comptes que `garde(uid)` accepte (un compte écarté n'entre dans aucun total). `parCompte` : les soldes LUS (`fetchWalletEscrow`) ;
// `sur` : combien de comptes on attend. Rien de lu ⇒ null, jamais 0. Un solde de sept jours ou plus n'y entre pas (`anciens`, `PM_ANCIEN_J`) ;
// `at`, `jours` : la plus ancienne des lectures COMPTÉES ; aucune récente ⇒ montants `null` et `jours` = la dernière lecture connue.
export function resumePorteMonnaie(parCompte, garde = null, sur = null, maintenant = Date.now()) {
  const L = (Array.isArray(parCompte) ? parCompte : []).filter((x) => x && (x.attente != null || x.dispo != null) && (!garde || garde(String(x.uid))));
  if (!L.length) return null;
  const R = L.filter((x) => estRecent(x, maintenant)), m = Number.isInteger(sur) && sur >= L.length ? sur : L.length > R.length ? L.length : null, partiel = m != null && R.length < m;
  const somme = (k) => { const v = R.filter((x) => x[k] != null); return v.length ? total0(v.reduce((t, x) => t + Math.round(Number(x[k]) * 100), 0) / 100, partiel) : null; };
  const D = R.length ? R : L, ats = D.map((x) => Number(x.at)).filter((t) => t > 0), jours = D.map((x) => x.jours).filter((j) => Number.isFinite(j)), pire = R.length ? 1 : -1;   // la plus ancienne des comptées ; sinon la plus fraîche connue
  return { attente: somme('attente'), dispo: somme('dispo'), n: R.length, m, partiel, at: ats.length ? pire * Math.min(...ats.map((t) => pire * t)) : null, jours: jours.length ? pire * Math.max(...jours.map((j) => pire * j)) : null,
    anciens: L.filter((x) => !R.includes(x)).map((x) => String(x.uid)), parCompte: L };
}
// (29 déc.) `PM_FRAIS_MS` (24 h, en tête du fichier) : un solde n'est celui d'AUJOURD'HUI que lu depuis moins de 24 h.
