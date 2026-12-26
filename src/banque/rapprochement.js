// ════════════════════════════════════════════════════════════════════════════
//  LE RAPPROCHEMENT BANCAIRE — PROPOSÉ, JAMAIS DÉCIDÉ (28 nov., lot banque-factures)
// ════════════════════════════════════════════════════════════════════════════
// Chaque virement reçu d'une plateforme (Vinted, Leboncoin, eBay, Vestiaire) est
// PROPOSÉ en face d'un versement que VRM connaît ; chaque dépense, en face d'un
// achat connu. C'EST SON CLIC QUI RELIE (§5 « identité » : une proposition peut
// utiliser la ressemblance — montant, date, libellé — la liaison, jamais).
//
// · Une proposition « unique » n'existe que si le virement n'a QU'UN versement
//   possible ET que ce versement n'a QUE ce virement possible. Sinon : « plusieurs
//   possibles », la liste, et rien n'est pré-choisi. 50 virements du même montant
//   la même semaine ⇒ 50 lignes « plusieurs possibles », aucune liaison.
// · Montant EXACT au centime, plateforme lue dans le libellé (un virement dont le
//   libellé ne nomme aucune plateforme n'est pas proposé — il est « à vérifier »),
//   date du virement dans la fenêtre du versement (−1 j à +7 j : un virement met
//   un à cinq jours ouvrés à arriver).
// · Une fois relié (SON clic), la date du virement est une date d'ENCAISSEMENT
//   PROUVÉE, affichée À CÔTÉ. ⚠️ La règle du CA déclaré (daté au jour du
//   VERSEMENT par la plateforme, §5) NE CHANGE PAS : rien ici ne la lit, rien ne
//   l'écrit. La changer est une décision de Julien.
// · Un lien dont le versement (ou l'achat) n'est plus connu reste écrit, mais se
//   dit « à vérifier » (jamais effacé en silence).
// Module PUR : `scripts/audit-banque-rapprochement.cjs` l'exécute.

export const PLATEFORMES = Object.freeze(['Vinted', 'Leboncoin', 'eBay', 'Vestiaire']);
const RE_PLATEFORME = [
  ['Vinted', /\bVINTED\b/],
  ['Leboncoin', /\bLE ?BON ?COIN\b|\bLBC FRANCE\b/],
  ['eBay', /\bEBAY\b/],
  ['Vestiaire', /\bVESTIAIRE\b/],
];
const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, ' ').trim();
// La plateforme que NOMME le libellé ('' si aucune, ou si deux plateformes à la fois).
export function plateformeDuLibelle(lib) {
  const t = norm(lib);
  const vues = RE_PLATEFORME.filter(([, re]) => re.test(t)).map(([p]) => p);
  return vues.length === 1 ? vues[0] : '';
}

const JOUR = 86400000;
const tsJour = (d) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
export const jourDeTs = (t) => { if (!Number.isFinite(t)) return ''; const d = new Date(t); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`; };
export const FENETRE_VERSEMENT = Object.freeze({ avant: 1, apres: 7 });
export const FENETRE_ACHAT = Object.freeze({ avant: 2, apres: 5 });

// Un « versement connu » : { id, plateforme, centimes > 0, jour 'AAAA-MM-JJ', libelle?, compte? }.
// Un « achat connu »     : { id, centimes > 0, jour, fournisseur?, titre?, plateforme? }.
const valide = (x) => x && x.id && Number.isSafeInteger(x.centimes) && x.centimes > 0 && Number.isFinite(tsJour(x.jour));

function candidatsDe(ligne, cibles, fenetre, memePlateforme) {
  const t = tsJour(ligne.date); const m = Math.abs(ligne.centimes);
  return cibles.filter((c) => {
    if (c.centimes !== m) return false;
    if (memePlateforme && c.plateforme !== memePlateforme) return false;
    const ecart = (t - tsJour(c.jour)) / JOUR;
    return ecart >= -fenetre.avant && ecart <= fenetre.apres;
  }).sort((a, b) => Math.abs(t - tsJour(a.jour)) - Math.abs(t - tsJour(b.jour)) || (a.id < b.id ? -1 : 1));
}

// `releve` = la donnée `vrm_banque_releve` ({ lignes, liens }) ; `versements`,
// `achats` = ce que VRM connaît (null = pas su : rien n'est proposé, et le dire).
// Rend { recettes: {...}, depenses: {...}, encaissements: Map(versementId → jour) }.
export function rapprocher({ releve, versements, achats }) {
  const lignes = (releve && Array.isArray(releve.lignes) ? releve.lignes : []).filter((l) => l && l.id && Number.isSafeInteger(l.centimes) && l.centimes !== 0);
  const liens = releve && releve.liens && typeof releve.liens === 'object' ? releve.liens : {};
  const V = Array.isArray(versements) ? versements.filter(valide) : null;
  // (24 déc., 163) Un achat payé tout au porte-monnaie n'est jamais sur le relevé : compté à part, jamais proposé.
  const horsBanque = Array.isArray(achats) ? achats.filter((a) => a && a.horsBanque === true) : [];
  const A = Array.isArray(achats) ? achats.filter((a) => a && a.horsBanque !== true).filter(valide) : null;
  const vParId = new Map((V || []).map((v) => [v.id, v]));
  const aParId = new Map((A || []).map((a) => [a.id, a]));
  const dejaV = new Set(), dejaA = new Set();
  for (const [, l] of Object.entries(liens)) { if (l && l.versement) dejaV.add(l.versement); if (l && l.achat) dejaA.add(l.achat); }

  const recettes = { relies: [], proposes: [], plusieurs: [], sansVersement: [], nonReconnus: [], liensOrphelins: [], versementsSansVirement: [], versementsPasSus: V == null };
  const depenses = { relies: [], proposes: [], plusieurs: [], sansAchat: [], liensOrphelins: [], achatsPasSus: A == null, horsBanque };
  const encaissements = new Map();

  const credits = lignes.filter((l) => l.centimes > 0), debits = lignes.filter((l) => l.centimes < 0);

  // ── RECETTES ─────────────────────────────────────────────────────────────
  const libres = (V || []).filter((v) => !dejaV.has(v.id));
  const candV = new Map();     // ligne.id → candidats
  const inverseV = new Map();  // versement.id → lignes candidates
  for (const l of credits) {
    const lien = liens[l.id];
    if (lien && lien.versement) {
      const v = vParId.get(lien.versement);
      if (v) { recettes.relies.push({ ligne: l, versement: v, at: lien.at || null }); encaissements.set(v.id, l.date); }
      else recettes.liensOrphelins.push({ ligne: l, versement: lien.versement, raison: V == null ? 'versements pas lus' : 'versement plus connu de VRM' });
      continue;
    }
    if (lien && lien.ignore) continue;                // « Ce n'est pas une vente » : son clic
    const p = plateformeDuLibelle(l.libelle);
    if (!p) { recettes.nonReconnus.push({ ligne: l }); continue; }
    if (V == null) { recettes.sansVersement.push({ ligne: l, plateforme: p, raison: 'pasSu' }); continue; }
    const c = candidatsDe(l, libres, FENETRE_VERSEMENT, p);
    candV.set(l.id, c);
    for (const v of c) { const a = inverseV.get(v.id) || []; a.push(l.id); inverseV.set(v.id, a); }
  }
  for (const l of credits) {
    if (!candV.has(l.id)) continue;
    const c = candV.get(l.id); const p = plateformeDuLibelle(l.libelle);
    if (!c.length) recettes.sansVersement.push({ ligne: l, plateforme: p, raison: 'aucun' });
    else if (c.length === 1 && (inverseV.get(c[0].id) || []).length === 1) recettes.proposes.push({ ligne: l, versement: c[0] });
    else recettes.plusieurs.push({ ligne: l, candidats: c.slice(0, 12), n: c.length });
  }
  // Les versements sans virement : seulement ceux dont la date tombe DANS la
  // période couverte par le relevé (marge comprise) — un versement de juin n'est
  // pas « sans virement » dans un relevé de novembre.
  if (V && lignes.length) {
    const t0 = Math.min(...lignes.map((l) => tsJour(l.date))), t1 = Math.max(...lignes.map((l) => tsJour(l.date)));
    for (const v of libres) {
      const t = tsJour(v.jour);
      if (t < t0 - FENETRE_VERSEMENT.avant * JOUR || t > t1 - FENETRE_VERSEMENT.apres * JOUR) continue;
      if (!inverseV.has(v.id)) recettes.versementsSansVirement.push({ versement: v });
    }
  }

  // ── DÉPENSES ─────────────────────────────────────────────────────────────
  const libresA = (A || []).filter((a) => !dejaA.has(a.id));
  const candA = new Map(), inverseA = new Map();
  for (const l of debits) {
    const lien = liens[l.id];
    if (lien && lien.achat) {
      const a = aParId.get(lien.achat);
      if (a) depenses.relies.push({ ligne: l, achat: a, at: lien.at || null });
      else depenses.liensOrphelins.push({ ligne: l, achat: lien.achat, raison: A == null ? 'achats pas lus' : 'achat plus connu de VRM' });
      continue;
    }
    if (lien && lien.ignore) continue;
    if (A == null) continue;
    const c = candidatsDe(l, libresA, FENETRE_ACHAT, '');
    if (!c.length) continue;                           // une dépense sans achat possible n'est pas un reproche (loyer, courses…)
    candA.set(l.id, c);
    for (const a of c) { const x = inverseA.get(a.id) || []; x.push(l.id); inverseA.set(a.id, x); }
  }
  for (const l of debits) {
    if (!candA.has(l.id)) continue;
    const c = candA.get(l.id);
    if (c.length === 1 && (inverseA.get(c[0].id) || []).length === 1) depenses.proposes.push({ ligne: l, achat: c[0] });
    else depenses.plusieurs.push({ ligne: l, candidats: c.slice(0, 12), n: c.length });
  }
  // Les dépenses qui NOMMENT une plateforme (Vinted acheteur) sans achat possible : à vérifier.
  for (const l of debits) if (!liens[l.id] && !candA.has(l.id) && plateformeDuLibelle(l.libelle)) depenses.sansAchat.push({ ligne: l, plateforme: plateformeDuLibelle(l.libelle) });

  return { recettes, depenses, encaissements };
}

// ── LE CLIC ──────────────────────────────────────────────────────────────────
// Appliqué sur la ligne RELUE (comparer-et-échanger). `geste` :
//   { relier: ligneId, versement: id } · { relier: ligneId, achat: id }
//   { delier: ligneId } · { ignorer: ligneId }
// Refuse (rend `undefined`, rien écrit) : un mouvement inconnu, un versement ou un
// achat déjà relié à un AUTRE mouvement, un virement relié à un achat (sens contraire).
export function appliquerGeste(actuel, geste, { maintenant = Date.now() } = {}) {
  const base = actuel && typeof actuel === 'object' ? actuel : null;
  if (!base || !Array.isArray(base.lignes) || !geste) return undefined;
  const liens = { ...(base.liens && typeof base.liens === 'object' ? base.liens : {}) };
  const id = geste.relier || geste.delier || geste.ignorer;
  const l = base.lignes.find((x) => x && x.id === id);
  if (!l) return undefined;
  if (geste.delier) { if (!liens[id]) return undefined; delete liens[id]; return { ...base, liens }; }
  if (geste.ignorer) { liens[id] = { ignore: true, at: new Date(maintenant).toISOString(), par: 'clic' }; return { ...base, liens }; }
  if (geste.versement) {
    if (!(l.centimes > 0)) return undefined;
    if (Object.entries(liens).some(([k, x]) => k !== id && x && x.versement === geste.versement)) return undefined;
    liens[id] = { versement: String(geste.versement), at: new Date(maintenant).toISOString(), par: 'clic' };
    return { ...base, liens };
  }
  if (geste.achat) {
    if (!(l.centimes < 0)) return undefined;
    if (Object.entries(liens).some(([k, x]) => k !== id && x && x.achat === geste.achat)) return undefined;
    liens[id] = { achat: String(geste.achat), at: new Date(maintenant).toISOString(), par: 'clic' };
    return { ...base, liens };
  }
  return undefined;
}

// ── LES VERSEMENTS CONNUS, depuis ce que VRM lit déjà ─────────────────────────
// · Vinted : le virement vers SA banque est un mouvement du porte-monnaie —
//   `harvest_{uid}_billing` → `payload.invoice_lines[]` d'`entity_type: 'payout'`
//   (mesuré le 28 nov. : `amount {amount, currency_code}`, `date` ISO, `pending`,
//   `entity_id`), et le relevé du porte-monnaie (`harvest_{uid}_releve_*`,
//   `lignes[]`, `quoi: 'payout'`). En attente ou autre devise ⇒ écarté.
//   ⚠️ Une vente Vinted n'arrive PAS seule en banque : l'argent reste dans le
//   porte-monnaie jusqu'au retrait. On ne propose donc jamais une vente Vinted.
// · Leboncoin, eBay, Vestiaire : les lignes de `ventesDeclarables` (datées au
//   versement quand la plateforme le dit) — une vente = un versement proposé.
export function versementsVintedDe({ billing, releves }) {
  if (!Array.isArray(billing) && !Array.isArray(releves)) return null;
  const out = [], vus = new Set();
  const poser = (uid, idv, montant, devise, date, attente) => {
    if (attente === true || attente === 'true') return;
    if (devise && String(devise).toUpperCase() !== 'EUR') return;
    const c = Math.round(Math.abs(Number(montant)) * 100);
    const jour = String(date || '').slice(0, 10);
    if (!Number.isSafeInteger(c) || c <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(jour)) return;
    const id = `vinted-payout:${uid}:${idv || jour + ':' + c}`;
    if (vus.has(id)) return; vus.add(id);
    out.push({ id, plateforme: 'Vinted', centimes: c, jour, libelle: 'Retrait du porte-monnaie Vinted', compte: uid });
  };
  for (const r of (Array.isArray(billing) ? billing : [])) {
    const uid = String((/harvest_(\d+)_billing$/.exec(String((r && r.id) || '')) || [])[1] || '');
    for (const x of (Array.isArray(r && r.il) ? r.il : [])) {
      if (!x || x.entity_type !== 'payout') continue;
      const a = x.amount && typeof x.amount === 'object' ? x.amount : { amount: x.amount };
      poser(uid, x.entity_id || x.id, a.amount, a.currency_code, x.date, x.pending);
    }
  }
  for (const r of (Array.isArray(releves) ? releves : [])) {
    const uid = String((/harvest_(\d+)_releve_/.exec(String((r && r.id) || '')) || [])[1] || '');
    for (const x of (Array.isArray(r && r.l) ? r.l : [])) {
      if (!x || x.quoi !== 'payout') continue;
      // (30 nov., fiabilite-donnees) LA MÊME IDENTITÉ que `billing` : le retrait est `entity_id`, rangé par l'extension sous
      // `ref` (background.js `ligneReleve` ; `id` y est le n° de LA LIGNE du porte-monnaie). La même réponse de Vinted est
      // rangée DEUX fois (`harvest_{uid}_billing` et `harvest_{uid}_releve_{mois}`) : clé de la ligne ⇒ chaque retrait
      // comptait deux fois (« plusieurs possibles » au lieu d'une proposition, puis un faux « versement sans virement »).
      poser(uid, x.ref || x.entity_id || x.id, x.montant, x.devise, x.date, x.attente);
    }
  }
  return out;
}
export function versementsAutresDe(lignesDeclarables) {
  if (!Array.isArray(lignesDeclarables)) return null;
  return lignesDeclarables.filter((l) => l && l.plateforme && l.plateforme !== 'Vinted' && l.ts && Number.isFinite(Number(l.eur)))
    .map((l) => ({ id: String(l.id), plateforme: l.plateforme, centimes: Math.round(Number(l.eur) * 100), jour: jourParisDe(l.ts), libelle: String(l.titre || ''), dateeAu: l.dateeAu || '' }))
    .filter((v) => v.centimes > 0 && v.jour);
}
// (24 déc., compta-juste-2, proposition 163) Un achat dont le reçu dit le moyen de paiement (`l.moyen`, src/moyenPaiementAchat.js) :
// seule la part payée PAR CARTE peut apparaître sur le relevé — c'est elle qui est cherchée ; tout au porte-monnaie ⇒ `horsBanque`,
// jamais proposé en face d'un débit (il ne sera jamais sur le relevé). Moyen pas lu ⇒ le montant entier, comme avant.
export function achatsConnusDe(registre) {
  if (!registre || !Array.isArray(registre.lignes)) return null;
  return registre.lignes.filter((l) => l && l.id && l.montant != null && l.ts)
    .map((l) => {
      const m = l.moyen && Number.isSafeInteger(l.moyen.banque) && Number.isSafeInteger(l.moyen.porteMonnaie) ? l.moyen : null;
      const total = Math.round(Number(l.montant) * 100);
      const base = { id: String(l.id), centimes: total, jour: jourParisDe(l.ts), fournisseur: String(l.fournisseur || ''), titre: String(l.titre || ''), plateforme: String(l.plateforme || '') };
      if (!m) return base;
      if (m.banque === 0 && !(m.autre > 0)) return { ...base, horsBanque: true, porteMonnaie: m.porteMonnaie };
      return m.porteMonnaie > 0 ? { ...base, centimes: m.banque, porteMonnaie: m.porteMonnaie, total } : base;
    })
    .filter((a) => (a.centimes > 0 || a.horsBanque) && a.jour);
}
function jourParisDe(t) {
  try {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
    return /^\d{4}-\d{2}-\d{2}$/.test(p) ? p : jourDeTs(t);
  } catch (_) { return jourDeTs(t); }
}
