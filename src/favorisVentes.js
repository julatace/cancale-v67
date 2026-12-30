// ════════════════════════════════════════════════════════════════════════════
//  MESSAGES AUX FAVORIS → VENTES OBTENUES (21 nov., ext. 5.420 — `favorisreponses`)
//  Julien : « intègre aussi les statistiques sur les ventes qui ont abouti avec un message, une offre, etc. ; tout doit
//  être parfait ». UNE règle, pure (aucune lecture), utilisée par l'app (Statistiques › Pilotage) et, recopiée telle
//  quelle, par l'extension (panneau → Favoris → Statistiques) : `node scripts/audit-favoris-ventes.cjs --recopie`.
//
//  Entrées (rien d'autre n'est lu) :
//    envois : les messages PARTIS à des favoris (ligne `favoris_reponses_{uid}_{nav}`, une entrée par envoi) :
//             { t (heure), k (version), o (offre faite), i (annonce), a (acheteur, si lu), r (1re réponse), oa (NOTRE offre
//             acceptée), ob (l'acheteur a fait SON offre après), au (envoi automatique), l (fil relu), compte } ;
//    ventes : les ventes PROUVÉES (Vinted) : { tx, item, ts (date de vente, ms), dateSure, acheteur, montant (€),
//             benefice (€, la règle Compta du propriétaire, null si l'achat n'est pas connu), prixAnnonce (€), compte }.
//  Attribution PAR IDENTITÉ SEULEMENT (§5) : une vente est attribuée à l'envoi le plus récent qui porte LA MÊME annonce,
//  parti avant la vente et au plus 14 jours avant, ET à LA MÊME PERSONNE : l'acheteur de la vente (lu sur SA transaction)
//  = le destinataire du message (lu à l'envoi). ⚠️ 28 déc. (Julien : « bien faire les distinctions entre chaque chiffre ») :
//  avant, un acheteur pas lu d'un côté suffisait (« vérifié quand il est lu des deux côtés ») — une vente à quelqu'un
//  d'autre pouvait compter. Désormais : acheteur pas lu d'un côté ⇒ la vente n'est PAS attribuée, elle est comptée à part
//  (`aVerifier`, le « au moins » de l'écran) ; un autre acheteur ⇒ « sans contact ». Jamais un titre, jamais une ressemblance.
//  « Envoyé » = un message que l'extension a VU parti chez Vinted (relu : `noterEnvoiFavori` n'est appelé qu'après), jamais
//  un message en file ou tenté. Le délai message → vente : la MÉDIANE (jamais une moyenne), sur au moins 3 cas.
//  Une vente sans date sûre n'entre dans AUCUNE fenêtre : si une annonce contactée la porte, elle est comptée à part
//  (`incertaines`, le « au moins » de l'écran). Une moyenne ou un taux sur moins de 3 cas vaut `null` (l'écran dit « — »).
//  Répartition des ventes de la fenêtre : « message seul » · « message + offre acceptée » (notre offre acceptée) ·
//  « offre de l'acheteur après message » · « vente sans contact » (pour comparer).
// ════════════════════════════════════════════════════════════════════════════
// <favoris-ventes-regle>
const FV_JOURS = 14;
const FV_MIN_CAS = 3;
const FV_CATEGORIES = ['message_seul', 'message_offre', 'offre_acheteur', 'sans_contact'];
function fvEntonnoir() { return { contactes: 0, offres: 0, offresRelues: 0, relues: 0, reponses: 0, offresAcceptees: 0, ventes: 0, auto: 0 }; }
// (30 nov., ext. 5.472 — « messages aux favoris classés par ventes ») La réduction d'un envoi : 'sans' (aucune offre
// partie), le % qu'il avait réglé ('10' — noté `p` par l'extension 5.472 quand l'offre est PARTIE), ou 'inconnu' (offre
// partie avant la 5.472 : le % n'était pas noté — jamais deviné, jamais classé).
function fvOffreCle(e) { if (!(e && (e.o === 1 || e.o === true))) return 'sans'; const p = Number(e.p); return Number.isInteger(p) && p >= 1 && p <= 90 ? String(p) : 'inconnu'; }
function fvTaux(n, d) { return d >= FV_MIN_CAS ? Math.round((n * 100) / d) : null; }
function fvNum(v) { const n = Number(v); return v != null && v !== '' && Number.isFinite(n) ? n : null; }
function fvId(v) { const x = v == null ? '' : String(v).trim(); return x; }
function fvMediane(l) { if (l.length < FV_MIN_CAS) return null; const s = l.slice().sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; }
// Les envois qui PEUVENT expliquer une vente : la même annonce, le même compte (quand les deux le portent), partis avant
// la vente et au plus FV_JOURS jours avant. Sans annonce, sans date sûre ⇒ aucun.
function fvCandidats(v, envois) {
  const item = v && v.item != null ? String(v.item) : '';
  const ts = fvNum(v && v.ts);
  if (!item || ts == null || !(v.dateSure !== false)) return [];
  const out = [];
  for (const e of Array.isArray(envois) ? envois : []) {
    if (!e || String(e.i || '') !== item) continue;
    const t = fvNum(e.t);
    if (t == null || t > ts || ts - t > FV_JOURS * 864e5) continue;
    if (v.compte && e.compte && String(v.compte) !== String(e.compte)) continue;
    out.push(e);
  }
  return out;
}
// L'envoi auquel une vente revient (identité : même annonce ET même personne), ou null.
function fvEnvoiDeVente(v, envois) {
  const ach = fvId(v && v.acheteur);
  if (!ach) return null;
  let best = null;
  for (const e of fvCandidats(v, envois)) {
    if (fvId(e.a) !== ach) continue;
    if (!best || fvNum(e.t) > fvNum(best.t)) best = e;
  }
  return best;
}
// La vente qu'on ne peut PAS trancher : un message est parti pour CETTE annonce dans la fenêtre, mais l'acheteur n'est
// pas lu d'un côté (la vente ou l'envoi) — ni attribuée, ni « sans contact » : comptée à part (« au moins »).
function fvAVerifier(v, envois) {
  if (fvEnvoiDeVente(v, envois)) return false;
  const ach = fvId(v && v.acheteur);
  return fvCandidats(v, envois).some((e) => !ach || !fvId(e.a));
}
function fvCategorie(e) { return !e ? 'sans_contact' : e.oa ? 'message_offre' : e.ob ? 'offre_acheteur' : 'message_seul'; }
function attribuerVentesFavoris({ envois, ventes, de, a }) {
  const E = (Array.isArray(envois) ? envois : []).filter((e) => e && fvNum(e.t) != null);
  // 29 déc. (revue favoris) une vente dont l'annonce n'est pas lue (transaction pas relue) n'est plus jetée sans trace :
  // datée dans la fenêtre, elle est comptée à part (`nonJugees`) et fait passer « Ventes obtenues » en « au moins ».
  const VT = Array.isArray(ventes) ? ventes.filter(Boolean) : null;
  const V = VT ? VT.filter((v) => v.item != null && String(v.item) !== '') : null;
  const dans = (t) => t != null && t >= de && t < a;
  const total = fvEntonnoir(), parCompte = {}, parVersion = {}, parOffre = {};
  const ajouter = (o, champ) => { o[champ] += 1; };
  const groupes = (e) => [total, parCompte[String(e.compte || '')] = parCompte[String(e.compte || '')] || fvEntonnoir(), parVersion[String(e.k || '')] = parVersion[String(e.k || '')] || fvEntonnoir(), parOffre[fvOffreCle(e)] = parOffre[fvOffreCle(e)] || fvEntonnoir()];
  for (const e of E) {
    if (!dans(fvNum(e.t))) continue;
    for (const g of groupes(e)) {
      ajouter(g, 'contactes');
      if (e.o === 1 || e.o === true) ajouter(g, 'offres');
      if (fvNum(e.r) > 0 || fvNum(e.l) > 0) ajouter(g, 'relues');
      // 29 déc. (revue favoris) « notre offre acceptée » n'est sue que sur un fil RELU : la couverture des offres acceptées.
      if ((e.o === 1 || e.o === true) && (fvNum(e.r) > 0 || fvNum(e.l) > 0)) ajouter(g, 'offresRelues');
      if (fvNum(e.r) > 0) ajouter(g, 'reponses');
      if (e.oa) ajouter(g, 'offresAcceptees');
      if (e.au) ajouter(g, 'auto');
    }
  }
  if (!V) return { total, parCompte, parVersion, parOffre, repartition: null, incertaines: null, aVerifier: null, nonJugees: null, anterieures: null, attribuees: null, tauxReponse: fvTaux(total.reponses, total.relues) };
  let nonJugees = 0;
  for (const v of VT) { if (v.item != null && String(v.item) !== '') continue; const ts = fvNum(v.ts); if (ts != null && v.dateSure !== false && dans(ts)) nonJugees += 1; }
  const repartition = { message_seul: 0, message_offre: 0, offre_acheteur: 0, sans_contact: 0 };
  let incertaines = 0, aVerifier = 0, anterieures = 0;
  const att = { n: 0, ca: 0, caN: 0, benefice: 0, beneficeN: 0, delais: [], remises: [], auto: 0 };
  const contactees = new Set(E.map((e) => String(e.i || '')).filter(Boolean));
  for (const v of V) {
    const ts = fvNum(v.ts);
    if (ts == null || v.dateSure === false) { if (contactees.has(String(v.item))) incertaines += 1; continue; }
    if (!dans(ts)) continue;
    const e = fvEnvoiDeVente(v, E);
    if (!e && fvAVerifier(v, E)) { aVerifier += 1; continue; }
    repartition[fvCategorie(e)] += 1;
    if (!e) continue;
    // 29 déc. (revue favoris) le taux et les entonnoirs ne mêlent jamais deux populations : une vente de la fenêtre venue
    // d'un message parti AVANT la fenêtre compte dans « Ventes obtenues », PAS dans les ventes des envois de la fenêtre
    // (`contactes` ne compte que ceux-là) — comptée à part (`anterieures`). Le taux reste ≤ 100 %.
    if (dans(fvNum(e.t))) { for (const g of groupes(e)) ajouter(g, 'ventes'); } else anterieures += 1;
    att.n += 1; if (e.au) att.auto += 1;
    const m = fvNum(v.montant); if (m != null) { att.ca += Math.round(m * 100); att.caN += 1; }
    const b = fvNum(v.benefice); if (b != null) { att.benefice += Math.round(b * 100); att.beneficeN += 1; }
    att.delais.push(ts - fvNum(e.t));
    const p = fvNum(v.prixAnnonce); if (m != null && p != null && p > 0 && m <= p) att.remises.push(((p - m) * 100) / p);
  }
  const moyenne = (l) => (l.length >= FV_MIN_CAS ? l.reduce((s, x) => s + x, 0) / l.length : null);
  const dm = fvMediane(att.delais);
  const rm = moyenne(att.remises);
  return {
    total, parCompte, parVersion, parOffre, repartition, incertaines, aVerifier, nonJugees, anterieures,
    tauxReponse: fvTaux(total.reponses, total.relues),
    tauxVente: fvTaux(total.ventes, total.contactes),
    attribuees: {
      n: att.n, auto: att.auto, auMoins: aVerifier > 0 || incertaines > 0 || nonJugees > 0, fenetreJours: FV_JOURS,
      ca: att.caN ? att.ca / 100 : null, caPartiel: att.caN < att.n,
      benefice: att.beneficeN ? att.benefice / 100 : null, beneficePartiel: att.beneficeN < att.n, beneficeN: att.beneficeN,
      delaiMedianJours: dm == null ? null : Math.round((dm / 864e5) * 10) / 10, delaiN: att.delais.length,
      remiseMoyennePct: rm == null ? null : Math.round(rm * 10) / 10,
    },
  };
}
// ── LE CLASSEMENT (30 nov., ext. 5.472 — « messages aux favoris classés par ventes ») ─────────────────────────────
// `par` : { clé → entonnoir } (le `parVersion` ou le `parOffre` d'`attribuerVentesFavoris`, d'UN compte, d'UN groupe de
// versions comparables) ; `exclure` : les clés jamais classées (version inconnue, « % pas noté »).
// Une ligne par clé : envoyés, réponses, ventes, ventes pour 100 envoyés (`taux`, ventes / envoyés). Une clé n'est CLASSÉE
// (`assez`) qu'à partir de FV_MIN_ENVOIS_CLASSEMENT envois ; les autres restent visibles, sans rang (« pas assez »).
// LA MEILLEURE n'est dite que si : au moins 2 clés classées ; la 1re a au moins FV_MIN_VENTES_CONCLURE ventes ; elle fait
// STRICTEMENT mieux que la 2e ET l'écart tient (test de deux proportions, z ≥ FV_Z_CONCLURE, ~95 % unilatéral). Sinon
// `meilleure` = null et `raison` dit pourquoi : 'aucun' · 'une_seule' · 'peu_envois' · 'peu_ventes' · 'egalite' · 'ecart'.
// Jamais un faux gagnant : une égalité, un petit écart ou un petit échantillon ne désignent personne.
const FV_MIN_ENVOIS_CLASSEMENT = 30;   // 23 déc. (ext. 5.779, idée 2 validée : « au moins 30 par variante ») ; 20 avant
const FV_MIN_VENTES_CONCLURE = 3;
const FV_Z_CONCLURE = 1.645;
function fvEcartTient(a, b) {
  const n1 = a.contactes, n2 = b.contactes, p = (a.ventes + b.ventes) / (n1 + n2);
  const se = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n2));
  return se > 0 && (a.ventes / n1 - b.ventes / n2) / se >= FV_Z_CONCLURE;
}
function classerFavoris(par, exclure) {
  const ex = new Set(Array.isArray(exclure) ? exclure.map(String) : []);
  const lignes = Object.entries(par && typeof par === 'object' ? par : {}).filter(([, o]) => o && o.contactes > 0).map(([cle, o]) => {
    const classable = !ex.has(String(cle));
    return { cle: String(cle), contactes: o.contactes, reponses: o.reponses || 0, relues: o.relues || 0, ventes: o.ventes || 0,
      taux: Math.round(((o.ventes || 0) * 1000) / o.contactes) / 10, classable, assez: classable && o.contactes >= FV_MIN_ENVOIS_CLASSEMENT, rang: null, meilleure: false };
  });
  const cl = lignes.filter((l) => l.assez).sort((x, y) => (y.ventes / y.contactes) - (x.ventes / x.contactes) || y.contactes - x.contactes || (x.cle < y.cle ? -1 : 1));
  const reste = lignes.filter((l) => !l.assez).sort((x, y) => y.contactes - x.contactes || (x.cle < y.cle ? -1 : 1));
  cl.forEach((l, i) => { l.rang = i + 1; });
  const envoyes = lignes.reduce((s, l) => s + l.contactes, 0);
  let raison = null, meilleure = null;
  const classables = lignes.filter((l) => l.classable);
  if (!classables.length) raison = 'aucun';
  else if (classables.length < 2) raison = 'une_seule';
  else if (cl.length < 2) raison = 'peu_envois';
  else if (cl[0].ventes < FV_MIN_VENTES_CONCLURE) raison = 'peu_ventes';
  else if (cl[0].ventes * cl[1].contactes === cl[1].ventes * cl[0].contactes) raison = 'egalite';
  else if (!fvEcartTient(cl[0], cl[1])) raison = 'ecart';
  else { meilleure = cl[0].cle; cl[0].meilleure = true; }
  return { lignes: cl.concat(reste), meilleure, raison, envoyes, classees: cl.length };
}
// </favoris-ventes-regle>
export { FV_JOURS, FV_MIN_CAS, FV_CATEGORIES, FV_MIN_ENVOIS_CLASSEMENT, FV_MIN_VENTES_CONCLURE, FV_Z_CONCLURE, attribuerVentesFavoris, fvEnvoiDeVente, fvAVerifier, fvCandidats, fvMediane, fvCategorie, fvOffreCle, classerFavoris };
