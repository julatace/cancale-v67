// ════════════════════════════════════════════════════════════════════════════
//  LES FILTRES D'ACHATS EN TUILES — période, montant, liaison (22 déc. 2026, module PUR)
//  Julien : « pouvoir relier les achats de chaque plateforme, dans l'application VRM, avec les filtres et cetera, bien faits ».
//  Exécuté par scripts/audit-achats-plateformes.cjs (avec mutations).
// ════════════════════════════════════════════════════════════════════════════
// Les tuiles sont celles de la vitrine d'Achats (src/natif/ecrans/AchatsVitrine.jsx) : les achats Vinted (Kops compris) et ceux
// que chaque site publie (src/achats/tuilesAchatsSites.js). Plateforme et compte ont déjà leur filtre (src/achats/FiltreAchats.jsx),
// l'état ses onglets (src/achats/ongletsAchats.js), la recherche son champ : ce module ajoute ce qui manquait, sans rien recopier.
//
// ⚠️ « PAS SU » NE VAUT PAS « OUI » : un achat sans date lue n'est dans AUCUNE période choisie ; un achat sans prix lu (ou dans une
//    autre devise) n'est dans AUCUNE tranche de montant, sauf « Sans prix » ; un achat dont l'identité n'est pas connue n'est ni
//    « relié » ni « à relier ». Chaque achat ainsi écarté est COMPTÉ (`ecartes`) pour que l'écran le dise — jamais caché sans un mot.
// ⚠️ L'IDENTITÉ (§5) : « relié » se lit par l'identité que porte l'article (`buyFromId` de la fiche ou de la vente) et celle de
//    l'achat (`identiteRelier`) — n° de transaction Vinted, `lbc:{n° de transaction}`, `vc:{n° de commande}`, la forme de
//    src/achatsAutresRelier.js. Jamais un titre, une marque, une taille, un prix : 50 achats au même titre restent 50 achats.
// ⚠️ « À RELIER » est UNE règle : pour un achat Vinted, celle de l'app (la série « à relier » : arrivé, chez lui, libre — posée par
//    Comptabilite sur la tuile, `cat === 'relier'`) ; pour un autre site, les mêmes critères lus sur SA ligne : arrivé (SA case
//    « finalises ») et aucun article ne porte son identité. Un achat annulé ou en retour n'est jamais « à relier ».
// Les filtres par défaut (tout, tout, tous) ne sont pas comptés : le nombre sur « Filtres » ne dit que ce que LUI a choisi.

export const PERIODES = Object.freeze(['tout', '7j', '30j', 'mois', '3mois', 'annee']);
export const MONTANTS = Object.freeze(['tout', 'moins30', '30a80', '80a150', 'plus150', 'sansPrix']);
export const LIAISONS = Object.freeze(['tous', 'aRelier', 'relie']);
export const FILTRES_DEFAUT = Object.freeze({ periode: 'tout', montant: 'tout', liaison: 'tous' });
const JOUR = 86400000;

// Un choix lu (stockage, bancs) ramené à des valeurs connues : une valeur inconnue revient au défaut (jamais un filtre vide).
export function filtresPropres(f) {
  const o = f && typeof f === 'object' ? f : {};
  return {
    periode: PERIODES.includes(o.periode) ? o.periode : FILTRES_DEFAUT.periode,
    montant: MONTANTS.includes(o.montant) ? o.montant : FILTRES_DEFAUT.montant,
    liaison: LIAISONS.includes(o.liaison) ? o.liaison : FILTRES_DEFAUT.liaison,
  };
}
export function nFiltresActifs(f) {
  const p = filtresPropres(f);
  return (p.periode !== FILTRES_DEFAUT.periode ? 1 : 0) + (p.montant !== FILTRES_DEFAUT.montant ? 1 : 0) + (p.liaison !== FILTRES_DEFAUT.liaison ? 1 : 0);
}

// Le début (ms) d'une période, heure de Paris pour le mois et l'année civils. `null` : aucune borne (« tout »).
function partsParis(ms) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
  const o = {}; for (const x of f.formatToParts(new Date(ms))) o[x.type] = x.value;
  return { a: Number(o.year), m: Number(o.month), j: Number(o.day), h: Number(o.hour), mi: Number(o.minute), s: Number(o.second) };
}
// Minuit à Paris du jour (a, m, j) en ms UTC : on part de minuit UTC et on retire le décalage de Paris à cet instant.
function minuitParis(a, m, j) {
  const utc = Date.UTC(a, m - 1, j);
  const p = partsParis(utc);
  const decal = Date.UTC(p.a, p.m - 1, p.j, p.h, p.mi, p.s) - utc;   // +1 h ou +2 h
  return utc - decal;
}
export function debutPeriode(periode, maintenant = Date.now()) {
  if (periode === '7j') return maintenant - 7 * JOUR;
  if (periode === '30j') return maintenant - 30 * JOUR;
  if (periode === '3mois') return maintenant - 90 * JOUR;
  if (periode === 'mois' || periode === 'annee') {
    const p = partsParis(maintenant);
    return periode === 'mois' ? minuitParis(p.a, p.m, 1) : minuitParis(p.a, 1, 1);
  }
  return null;
}

// Le prix lu d'une tuile, en euros (`prixN` : posé par SA lecture ; une autre devise n'en a pas). null = pas lu.
export const prixLu = (t) => { const v = t && t.prixN; return typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null; };
export function dansMontant(montant, p) {
  if (montant === 'tout') return true;
  if (montant === 'sansPrix') return p == null;
  if (p == null) return false;
  if (montant === 'moins30') return p < 30;
  if (montant === '30a80') return p >= 30 && p < 80;
  if (montant === '80a150') return p >= 80 && p < 150;
  if (montant === 'plus150') return p >= 150;
  return true;
}

// L'identité par laquelle un article porte CET achat (`buyFromId`), ou '' (pas sue). `relierId` posé par SA lecture gagne
// (Leboncoin, Vestiaire : src/achats/AchatsSite.jsx) ; un achat Vinted (ou lu sur Kops, V-Tools : ce sont des achats Vinted) est
// SON n° de transaction. Jamais déduite d'un titre.
export function identiteRelier(t) {
  if (!t) return '';
  const r = String(t.relierId == null ? '' : t.relierId).trim();
  if (/^(lbc|vc|ebay):[A-Za-z0-9_-]{1,40}$/.test(r)) return r;
  if (t.ligne && /^\d{6,}$/.test(String(t.cle))) return String(t.cle);
  return '';
}
// La case lue d'une tuile (annulé, retour : jamais « à relier »).
const ferme = (t) => t && (t.etat3 === 'annules' || t.etat3 === 'retours' || (t.ligne && (t.ligne.statut === 'annule' || t.ligne.statut === 'retourne' || t.ligne.statut === 'renvoyer')));
// 'relie' · 'aRelier' · 'libre' (ni l'un ni l'autre : en route, annulé…) · null (identité pas sue).
// `liens` : Map (identité → nombre d'articles qui la portent) ou Set des identités portées.
export function etatLiaison(t, liens) {
  const id = identiteRelier(t);
  if (!id) return null;
  const n = liens instanceof Map ? (liens.get(id) || 0) : liens instanceof Set ? (liens.has(id) ? 1 : 0) : 0;
  if (n > 0) return 'relie';
  if (ferme(t)) return 'libre';
  if (t.ligne) return t.cat === 'relier' ? 'aRelier' : 'libre';   // Vinted : la règle de l'app, posée sur la tuile
  return t.etat3 === 'finalises' ? 'aRelier' : 'libre';
}

// LE FILTRE. Rend { tuiles, ecartes: { sansDate, sansPrix, sansIdentite } } — `ecartes` ne compte que les achats écartés PARCE QUE
// leur valeur n'est pas lue (pas ceux qui sont simplement hors de la période ou de la tranche).
// `liens` : voir `etatLiaison` ; `liens` null (pas lu) et un filtre de liaison choisi ⇒ aucun achat n'est montré comme relié ou à
// relier (« pas su ») et tous sont comptés `sansIdentite`.
export function filtrerAchats(tuiles, filtres, { liens = null, maintenant = Date.now() } = {}) {
  const f = filtresPropres(filtres);
  const l = Array.isArray(tuiles) ? tuiles : [];
  const ecartes = { sansDate: 0, sansPrix: 0, sansIdentite: 0 };
  if (!nFiltresActifs(f)) return { tuiles: l, ecartes };
  const debut = debutPeriode(f.periode, maintenant);
  const out = [];
  for (const t of l) {
    if (!t) continue;
    if (debut != null) {
      const ms = Number(t.t);
      if (!(ms > 0)) { ecartes.sansDate += 1; continue; }
      if (ms < debut) continue;
    }
    if (f.montant !== 'tout') {
      const p = prixLu(t);
      if (p == null && f.montant !== 'sansPrix') { ecartes.sansPrix += 1; continue; }
      if (!dansMontant(f.montant, p)) continue;
    }
    if (f.liaison !== 'tous') {
      const e = liens ? etatLiaison(t, liens) : null;
      if (e == null) { ecartes.sansIdentite += 1; continue; }
      if (e !== f.liaison) continue;
    }
    out.push(t);
  }
  return { tuiles: out, ecartes };
}
