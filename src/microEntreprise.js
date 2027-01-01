import { valeurSue } from './sommeConnue.js';
// ── LA MICRO-ENTREPRISE : seuils, calendrier, options (29 octobre) ─────────
// Julien : « une jauge qui montre où tu en es par rapport au plafond et au seuil
// de TVA » ; « vois si la personne a choisi le versement libératoire » ; « si
// elle paie tous les mois, elle déclare son mois d'août mais elle paie en
// septembre ». Règle PURE (aucun accès au navigateur) : l'écran et l'audit
// l'appellent (§11).
//
// ⚠️ LES CHIFFRES SONT DES CHIFFRES OFFICIELS VÉRIFIÉS, PAS DES SOUVENIRS
// (lus le 29 octobre 2026 sur entreprendre.service-public.gouv.fr) :
//   · F32353 (« vérifié le 21 février 2026 ») — plafond du régime micro pour
//     la VENTE DE MARCHANDISES : 203 100 € (l'ancien 188 700 € ne vaut plus).
//     Dépassé DEUX années consécutives ⇒ sortie du régime micro au 1er janvier
//     suivant ; un dépassement isolé ne fait pas sortir.
//   · F21746 (« vérifié le 1er janvier 2026 ») — franchise en base de TVA,
//     vente de marchandises : seuil 85 000 €, seuil majoré 93 500 €. Le CA de
//     l'année dépasse 85 000 € (sans 93 500 €) ⇒ TVA au 1er janvier SUIVANT ;
//     il dépasse 93 500 € ⇒ TVA dès le JOUR du dépassement.
//   · F23267 — versement libératoire : +1 % pour la vente de marchandises,
//     payé avec les cotisations, au même rythme (mois ou trimestre) ; possible
//     si le revenu fiscal de référence N-2 est sous 29 579 € pour une personne
//     seule ; l'option se demande avant le 30 septembre pour l'année suivante.
//   · F36232 — déclaration ET paiement des cotisations auprès de l'URSSAF,
//     chaque mois ou chaque trimestre, sur le CA de la période PRÉCÉDENTE.
// Une année sans chiffres vérifiés ⇒ `seuilsDe` rend `null` : la jauge se tait
// plutôt que de comparer à un plafond périmé.

export const SEUILS_MICRO = {
  2026: {
    plafondVente: 203100,
    tvaBase: 85000,
    tvaMajore: 93500,
    rfrLiberatoire: 29579,
    verifie: '29 octobre 2026 (service-public.gouv.fr)',
    // (9 nov.) Les PRESTATIONS DE SERVICES (BIC), lues le 9 nov. 2026 :
    // F32353 (« vérifié le 21 février 2026 ») plafond 83 600 € ; F21746
    // (« vérifié le 1er janvier 2026 ») franchise de TVA 37 500 € / 41 250 €.
    services: { plafondVente: 83600, tvaBase: 37500, tvaMajore: 41250 },
  },
  // (31 déc. 2026) 2027, lu par la recherche limitée aux sites officiels (pages pas joignables depuis la session) :
  //   · plafond micro : fixé pour 2026, 2027 ET 2028 (entreprendre.service-public.gouv.fr/actualites/A18813) ;
  //   · franchise de TVA : aucun barème propre à 2027 n'est publié ; les montants en vigueur (art. 293 B, F21746) n'ont pas de date
  //     de fin et restent la règle tant qu'une loi ne les change pas — À RELIRE dans la loi de finances pour 2027 une fois publiée ;
  //   · versement libératoire en 2027 : revenu de référence 2025 jusqu'à 29 579 € par part (impots.gouv.fr).
  2027: {
    plafondVente: 203100,
    tvaBase: 85000,
    tvaMajore: 93500,
    rfrLiberatoire: 29579,
    verifie: '31 décembre 2026 (service-public.gouv.fr)',
    services: { plafondVente: 83600, tvaBase: 37500, tvaMajore: 41250 },
  },
};
// `activite` : 'vente' (défaut, l'achat-revente) · 'services'. Les seuils des
// services remplacent ceux de la vente ; le reste (RFR du versement libératoire) est commun.
export const seuilsDe = (annee, activite = 'vente') => {
  const s = SEUILS_MICRO[annee];
  if (!s) return null;
  if (activite !== 'services') return s;
  return s.services ? { ...s, ...s.services } : null;
};
export const PROCHE_PCT = 80;

const r2 = (x) => Math.round(x * 100) / 100;

// Le CA d'une année, lu dans la ligne PUBLIÉE par l'écran Ventes
// (`vinted_urssaf_mois`, datée au VERSEMENT : l'argent encaissé, ce que compte
// la micro-entreprise). Trois états : `null` sans ligne (pas su — jamais 0),
// sinon `{ ca, mois, partiel, raisons }`. Partiel : une plateforme pas lue,
// des ventes sans date de versement (elles peuvent être de cette année).
// (6 nov.) Des ventes « à dater » VENDUES cette année et lues finalisées cette
// année sont VERSÉES cette année (src/aDaterAnnee.js : le versement tombe entre
// la vente et la lecture) : elles entrent dans le CA de l'ANNÉE (`aDaterSur`,
// dit à l'écran), jamais dans un mois. Seules les autres restent « au moins ».
// La part PROUVÉE de l'année `annee` dans une ligne publiée : ses ventes à dater
// vendues cette année-là, quand la publication (`at`, une lecture complète) est
// de la MÊME année. Rend `{ n, ca, par }` ou `null` (rien de prouvé, ou une
// publication d'avant cette règle : rien ne change).
export const aDaterSurDansAnnee = (ligne, annee) => {
  const ad = ligne && ligne.aDater;
  if (!ad || !ad.annees || typeof ad.annees !== 'object') return null;
  const at = Number(ligne.at);
  if (!(at > 0)) return null;
  // (27 déc., chiffres) Année finie : la part prouvée par la dernière lecture faite PENDANT cette année (`sures`, src/aDaterAnnee.js).
  const lue = new Date(at).getFullYear();
  const q = lue === Number(annee) ? ad.annees[String(annee)] : lue > Number(annee) && ad.sures ? ad.sures[String(annee)] : null;
  if (!q || !(Number(q.n) > 0) || !Number.isFinite(Number(q.ca))) return null;
  return { n: Number(q.n), ca: Number(q.ca), par: q.par && typeof q.par === 'object' ? q.par : {} };
};

// (1er janv. 2027, eBay de A à Z) Les ventes non comptées de CETTE année seulement (`nonComptees.mois`, '' = sans date, qui peut être de
// n'importe laquelle) : trois ventes eBay de décembre 2026 faisaient de 2027 un « au moins ». Publiée avant (sans `mois`) : toutes.
export const nonCompteesAnnee = (ligne, annee) => {
  const N = ligne && ligne.nonComptees; if (!N) return { n: 0, par: {} };
  const M = N.mois && typeof N.mois === 'object' ? N.mois : null; if (!M) return { n: Number(N.n) || 0, par: N.par || {} };
  const par = {}; let n = 0;
  for (const ym of Object.keys(M)) { if (ym !== '' && ym.slice(0, 4) !== String(annee)) continue; for (const [k, v] of Object.entries((M[ym] && M[ym].par) || {})) { const x = Number(v) || 0; par[k] = (par[k] || 0) + x; n += x; } }
  return { n, par };
};
export const caAnnee = (ligne, annee) => {
  if (!ligne || !Array.isArray(ligne.mois)) return null;
  let ca = 0, mois = 0, illisibles = 0, n = 0;
  for (const m of ligne.mois) {
    if (!m || typeof m.ym !== 'string' || m.ym.slice(0, 4) !== String(annee)) continue;
    const v = valeurSue(m.ca);
    if (v == null) { illisibles += 1; continue; }   // (11 nov.) compté et DIT, plus sauté en silence
    ca += v; mois += 1; n += Number(m.n) || 0;
  }
  const date = { n, ca: r2(ca) };
  const sur = aDaterSurDansAnnee(ligne, annee);
  if (sur) { ca += sur.ca; n += sur.n; }
  const raisons = [];
  const src = ligne.sources || {};
  const pasSu = Object.keys(src).filter((k) => src[k] === 'pasSu');
  if (pasSu.length) raisons.push(`${pasSu.join(' et ')} pas lu${pasSu.length > 1 ? 's' : ''}`);
  if (illisibles) raisons.push(`${illisibles} mois au chiffre illisible`);
  // (27 déc.) Seulement celles qui PEUVENT être de CETTE année (`peut`, src/aDaterAnnee.js) : une vente de 2023 sans date ne rend
  // pas 2026 incomplète. Publication d'avant `peut` : toutes celles qui ne sont pas sûres, comme avant.
  const ad = ligne.aDater || null, doute = ad && ad.peut && typeof ad.peut === 'object' ? ad.peut[String(annee)] || { n: 0, ca: 0 } : null;
  const nAdReste = doute ? (Number(doute.n) || 0) + (Number(ad.sansDateVente) || 0) : (ad ? Number(ad.n) || 0 : 0) - (sur ? sur.n : 0);
  if (nAdReste > 0) raisons.push(`${nAdReste} vente${nAdReste > 1 ? 's' : ''} sans date de réception`);
  // (1er nov., audits A2/A10) Les ventes dont l'argent ne se lit pas (prix
  // Vinted pas lu, montant Vestiaire pas sûr…) : publiées à part par l'écran
  // Ventes (`nonComptees`), elles font du CA de l'année un MINIMUM, dit.
  const ncA = nonCompteesAnnee(ligne, annee), nc = ncA.n;
  if (nc > 0) raisons.push(`${nc} vente${nc > 1 ? 's' : ''} dont l'argent ne se lit pas (${Object.keys(ncA.par).map((k) => k.split('|')[0]).filter((x, i, a) => a.indexOf(x) === i).join(', ') || 'plateforme non dite'})`);
  // (1er déc., cloture-simple) Les MÊMES manques, en nombres (l'écran les dit dans la langue, à côté du chiffre) :
  // aucun calcul neuf, ce sont les valeurs qui font les phrases ci-dessus.
  const manques = { pasLus: pasSu, illisibles, sansDate: Math.max(0, nAdReste), nonComptees: nc > 0 ? nc : 0 };
  // `n` : les ventes de l'année ; `date` : celles au mois connu ; `aDaterSur` : sûres dans l'année, sans mois. date + aDaterSur = l'année, au centime.
  return { ca: r2(ca), n, mois, date, partiel: raisons.length > 0, raisons, manques, aDaterSur: sur ? { n: sur.n, ca: r2(sur.ca) } : null, peut: nAdReste > 0 ? { n: nAdReste, ca: doute ? r2(Number(doute.ca) || 0) : null } : null };
};
// LES COTISATIONS DE L'ANNÉE, sur la MÊME base que `caAnnee` : chaque mois à son taux, les ventes sans mois au taux de fin d'année.
// `taux(ym)` : la règle de l'app (`tauxUrssaf`) ; `payer(ca, taux)` : `aPayerUrssaf`. `base` = `caAnnee().ca`, au centime (audité).
export const cotisationsAnnee = ({ ligne, annee, taux, payer }) => {
  const A = caAnnee(ligne, annee); if (!A) return null;
  let base = 0, total = 0; const parMois = {};
  for (const m of ligne.mois) { if (!m || String(m.ym).slice(0, 4) !== String(annee)) continue; const v = valeurSue(m.ca), c = v == null ? null : payer(v, taux(m.ym)); if (c == null) { if (v != null) return null; continue; } base += v; total += c; parMois[m.ym] = c; }
  const ad = A.aDaterSur ? payer(A.aDaterSur.ca, taux(`${annee}-12`)) : 0; if (ad == null) return null;
  return { base: r2(base + (A.aDaterSur ? A.aDaterSur.ca : 0)), total: r2(total + ad), aDater: r2(ad), parMois };
};

// ── L'ANNÉE DE CRÉATION : LE PRORATA DES SEUILS (24 déc. 2026, compta-juste, proposition 155) ──────────────
// SOURCES (lues le 24 déc. 2026 par la recherche ; les pages n'étaient pas joignables directement depuis la session) :
//   · PLAFOND MICRO — CGI art. 50-0, 1 (https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000042159220/,
//     version issue du décret n° 2026-562 du 29 juin 2026 pour le montant de 203 100 €) : le seuil « est ajusté, s'il y
//     a lieu, au prorata du temps d'exploitation au cours de l'année de référence ». L'année où l'activité commence,
//     le plafond est donc ramené à : plafond × jours d'activité dans l'année / 365.
//   · FRANCHISE DE TVA — CGI art. 293 B (les limites « sont ajustées au prorata du temps d'exploitation ») et BOFiP
//     BOI-TVA-DECLA-40-10-10 (https://bofip.impots.gouv.fr/bofip/849-PGP.html/identifiant%3DBOI-TVA-DECLA-40-10-10-20230524),
//     « situation de l'année de création » : l'année N elle-même se juge SANS ajustement (le seuil majoré, dépassé ⇒ TVA
//     dès le dépassement) ; pour N+1, le CA de N est RAMENÉ À L'ANNÉE (CA × 365 / jours d'activité) et comparé au seuil
//     de base. Exemple officiel rejoué par l'audit : création le 12 juin, 65 000 € sur 203 jours ⇒ 116 872 € ⇒ TVA en N+1.
//   · L'ajustement ne vaut pas pour une activité saisonnière ou intermittente (BOFiP) : VRM ne le sait pas ⇒ dit dans l'aide.
// Le JOUR de début est nécessaire (prorata en jours) : une date 'AAAA-MM' sans jour ⇒ aucun prorata, et c'est dit.
const RE_DEBUT_ACT = /^(\d{4})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/;
// La date de début d'activité telle qu'IL l'a tapée ('AAAA-MM-JJ', ou l'ancienne forme 'AAAA-MM'). Sinon null.
// (Propriétaire : ce module ; src/acre.js la réexporte.)
export function lireDebut(v) {
  const m = RE_DEBUT_ACT.exec(String(v == null ? '' : v).trim());
  if (!m) return null;
  const annee = Number(m[1]), mois = Number(m[2]), jour = m[3] ? Number(m[3]) : null;
  if (annee < 1950 || annee > 2100) return null;
  if (jour != null && jour > new Date(Date.UTC(annee, mois, 0)).getUTCDate()) return null;
  const pad = (n) => String(n).padStart(2, '0');
  return { annee, mois, jour, iso: jour != null ? `${annee}-${pad(mois)}-${pad(jour)}` : `${annee}-${pad(mois)}` };
}
export const JOURS_PRORATA = 365;   // BOFiP : « en fonction du nombre de jours d'activité par rapport à 365 »
// Les jours d'activité de l'année `annee` : null = l'année entière (commencée avant, ou date inconnue) ;
// { jours } l'année de création (du jour de début au 31 décembre, inclus) ; { manque: 'jour' } si seul le mois est connu.
export function joursActiviteAnnee(debut, annee) {
  const d = typeof debut === 'object' && debut ? debut : lireDebut(debut);
  if (!d || d.annee !== Number(annee)) return null;
  if (d.jour == null) return { manque: 'jour' };
  const t0 = Date.UTC(d.annee, d.mois - 1, d.jour), t1 = Date.UTC(d.annee, 11, 31);
  return { jours: Math.round((t1 - t0) / 86400000) + 1 };
}
export const seuilProratise = (seuil, jours) => Math.round(seuil * jours / JOURS_PRORATA);
export const caRameneAnnee = (ca, jours) => Math.round(ca * JOURS_PRORATA / jours * 100) / 100;

// Un seuil : où on en est, et ce que ça veut dire. `ca` est un MINIMUM quand
// `partiel` : on n'affirme jamais « sous le seuil » sur un minimum proche.
const position = (ca, seuil) => ({ seuil, pct: seuil > 0 ? Math.min(999, Math.round((ca / seuil) * 1000) / 10) : 0, reste: r2(Math.max(0, seuil - ca)) });

// La jauge. `now` fixe l'année (heure locale). Rend `null` sans ligne publiée
// ou sans seuils vérifiés pour l'année. `projection` : le CA de fin d'année
// au rythme actuel, seulement après 60 jours (avant, il ne dit rien) et jamais
// sur un total partiel.
export const jaugeSeuils = ({ ligne, now = new Date(), activite = 'vente', debut: debutActivite = null } = {}) => {
  const annee = now.getFullYear();
  const s = seuilsDe(annee, activite);
  if (!s) return null;
  const cur = caAnnee(ligne, annee);
  if (!cur) return null;
  const prec = caAnnee(ligne, annee - 1);
  const debut = new Date(annee, 0, 1), fin = new Date(annee + 1, 0, 1);
  const jours = Math.max(1, Math.round((now - debut) / 86400000));
  const joursAn = Math.round((fin - debut) / 86400000);
  const projection = (!cur.partiel && jours >= 60 && cur.ca > 0) ? Math.round(cur.ca / jours * joursAn) : null;

  // TVA. Le CA N-1 n'est connu que comme un MINIMUM (VRM ne voit que ce qu'il a
  // capté) : un minimum au-dessus de 85 000 € est une certitude, en dessous
  // rien n'est affirmé.
  // (24 déc., 155) L'année de création (cette année ou la précédente) : prorata, sources ci-dessus.
  const crea = joursActiviteAnnee(debutActivite, annee), creaPrec = joursActiviteAnnee(debutActivite, annee - 1);
  const sPrec = seuilsDe(annee - 1, activite) || s;
  const caPrecRamene = prec && creaPrec && creaPrec.jours ? caRameneAnnee(prec.ca, creaPrec.jours) : null;
  const tva = position(cur.ca, s.tvaBase);
  let tvaEtat;
  if (prec && (caPrecRamene != null ? caPrecRamene : prec.ca) > sPrec.tvaBase) tvaEtat = 'due_depuis_janvier';
  else if (cur.ca > s.tvaMajore) tvaEtat = 'majore_depasse';
  else if (cur.ca > s.tvaBase) tvaEtat = 'base_depasse';
  else if (crea && crea.jours && caRameneAnnee(cur.ca, crea.jours) > s.tvaBase) tvaEtat = 'ramene_depasse';   // un MINIMUM ramené à l'année : certain
  else if (tva.pct >= PROCHE_PCT) tvaEtat = 'proche';
  else tvaEtat = 'ok';
  tva.etat = tvaEtat;
  tva.ramene = crea && crea.jours ? caRameneAnnee(cur.ca, crea.jours) : null;
  tva.rameneJours = crea && crea.jours ? crea.jours : null;
  tva.precRamene = caPrecRamene;
  tva.majore = s.tvaMajore;
  tva.resteMajore = r2(Math.max(0, s.tvaMajore - cur.ca));

  // Plafond micro (CGI 50-0) : ramené au prorata l'année de création (et pour juger l'année précédente si c'était elle).
  const plafondAn = crea && crea.jours ? seuilProratise(s.plafondVente, crea.jours) : s.plafondVente;
  const plafondPrec = creaPrec && creaPrec.jours ? seuilProratise(sPrec.plafondVente, creaPrec.jours) : sPrec.plafondVente;
  const plafond = position(cur.ca, plafondAn);
  plafond.etat = cur.ca > plafondAn ? ((prec && prec.ca > plafondPrec) ? 'sortie' : 'depasse')
    : plafond.pct >= PROCHE_PCT ? 'proche' : 'ok';
  plafond.annuel = s.plafondVente;
  plafond.prorata = crea && crea.jours ? { jours: crea.jours, debut: typeof debutActivite === 'string' ? debutActivite : null } : null;
  plafond.prorataManque = !!(crea && crea.manque);

  const projTva = projection != null && projection > s.tvaBase && (tvaEtat === 'ok' || tvaEtat === 'proche');
  const projPlafond = projection != null && projection > plafondAn && (plafond.etat === 'ok' || plafond.etat === 'proche');
  return { annee, seuils: s, ca: cur.ca, mois: cur.mois, partiel: cur.partiel, raisons: cur.raisons, aDaterSur: cur.aDaterSur || null,
    caPrec: prec ? prec.ca : null, projection, projTva, projPlafond, tva, plafond };
};

// Les options du micro-entrepreneur, rangées EXPLICITEMENT (`vrm_micro_options`,
// synchronisé). Le versement libératoire se DEMANDE : VRM ne lit pas son espace
// URSSAF. `null` = pas répondu (on n'en déduit rien d'officiel). L'ACRE :
// booléen. Une forme illisible ⇒ tout à `null`/faux, jamais deviné.
export const optionsMicro = (v) => {
  const o = v && typeof v === 'object' ? v : {};
  const lib = o.liberatoire === 'oui' || o.liberatoire === 'non' ? o.liberatoire : null;
  // (2 nov.) ACRE : false · 'avant' (début avant le 1er juillet 2026, ou l'ancien « oui ») · 'apres'.
  const acre = o.acre === 'apres' ? 'apres' : (o.acre === true || o.acre === 'avant') ? 'avant' : false;
  // (9 nov.) L'activité (src/profilFiscal.js) : gardée telle quelle, jamais déduite.
  const activite = o.activite === 'services' || o.activite === 'vente' ? o.activite : null;
  return { liberatoire: lib, acre, activite, at: Number(o.at) || 0 };
};

// Le calendrier de paiement. Mensuel : le CA du mois M se déclare ET se paie
// le mois M+1, du 1er au dernier jour. Trimestriel : 30 avril, 31 juillet,
// 31 octobre, 31 janvier (même règle que `nextUrssafDeadline` de l'app).
// Rend les `n` prochaines échéances dont la date limite n'est pas passée.
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const jour0 = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
export const calendrierUrssaf = (freq, now = new Date(), n = 3) => {
  const out = [];
  const today = jour0(now);
  const Y = now.getFullYear(), M = now.getMonth();
  if (freq === 'mensuel') {
    for (let k = -2; out.length < n && k < 24; k++) {
      const ps = new Date(Y, M + k, 1);
      const ouvre = new Date(ps.getFullYear(), ps.getMonth() + 1, 1);
      const limite = new Date(ps.getFullYear(), ps.getMonth() + 2, 0);
      if (jour0(limite) < today) continue;
      out.push({ periode: `${MOIS[ps.getMonth()]} ${ps.getFullYear()}`, ym: [`${ps.getFullYear()}-${String(ps.getMonth() + 1).padStart(2, '0')}`],
        ouvre, limite, moisPaiement: `${MOIS[ouvre.getMonth()]} ${ouvre.getFullYear()}`,
        ouverte: today >= jour0(ouvre), joursRestants: Math.round((jour0(limite) - today) / 86400000) });
    }
    return out;
  }
  const q0 = Math.floor(M / 3);
  for (let k = -2; out.length < n && k < 12; k++) {
    const qi = q0 + k, y = Y + Math.floor(qi / 4), q = ((qi % 4) + 4) % 4;
    const ouvre = new Date(y, q * 3 + 3, 1);
    const limite = new Date(y, q * 3 + 4, 0);
    if (jour0(limite) < today) continue;
    const yms = [0, 1, 2].map((i) => `${y}-${String(q * 3 + 1 + i).padStart(2, '0')}`);
    out.push({ periode: `T${q + 1} ${y} (${MOIS[q * 3]} à ${MOIS[q * 3 + 2]})`, ym: yms, ouvre, limite,
      moisPaiement: `${MOIS[ouvre.getMonth()]} ${ouvre.getFullYear()}`,
      ouverte: today >= jour0(ouvre), joursRestants: Math.round((jour0(limite) - today) / 86400000) });
  }
  return out;
};

// La phrase qui explique le rythme, avec un exemple RÉEL tiré du calendrier
// (jamais un mois inventé).
export const phraseRythme = (freq, now = new Date()) => {
  const p = calendrierUrssaf(freq, now, 1)[0];
  if (!p) return '';
  const j = (d) => `${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]}`;
  return freq === 'mensuel'
    ? `Chaque mois, tu déclares et tu paies le chiffre d'affaires du mois d'avant. Exemple : ${p.periode} se déclare et se paie du ${j(p.ouvre)} au ${j(p.limite)}.`
    : `Chaque trimestre, tu déclares et tu paies le chiffre d'affaires des trois mois d'avant. Exemple : ${p.periode} se déclare et se paie du ${j(p.ouvre)} au ${j(p.limite)}.`;
};

// ── TA DÉCLARATION DE REVENUS (29 octobre) ── Vérifié sur la notice officielle
// 2042-C-PRO 2026 (impots.gouv.fr, revenus 2025) le 29 oct. : vente de
// marchandises, DÉCLARANT 1 — avec versement libératoire case 5TA (cadre
// « micro-entrepreneur ayant opté pour le versement libératoire », à titre
// d'information : déjà payé avec les cotisations) ; sans, régime micro BIC case
// 5KO, « chiffre d'affaires brut sans déduire aucun abattement » (l'abattement
// de 71 % est appliqué par les impôts). Le CA = l'argent ENCAISSÉ dans l'année
// civile (la ligne publiée, datée au versement). Avant juillet : l'année
// PASSÉE (la déclaration se fait au printemps) ; ensuite l'année en cours, pour
// prévoir. Versement libératoire pas répondu ⇒ les deux cases, jamais devinée.
export const CASES_IMPOT = { oui: ['5TA'], non: ['5KO'] };
export const declarationRevenus = ({ ligne, now = new Date(), liberatoire = null } = {}) => {
  const annee = now.getMonth() < 6 ? now.getFullYear() - 1 : now.getFullYear();
  const r = caAnnee(ligne, annee);
  if (!r) return null;
  return {
    annee, ca: r.ca, mois: r.mois, partiel: r.partiel, raisons: r.raisons,
    enCours: annee === now.getFullYear(),
    cases: CASES_IMPOT[liberatoire] || ['5KO', '5TA'],
    liberatoire: liberatoire === 'oui' || liberatoire === 'non' ? liberatoire : null,
  };
};
// La CFE (service-public, vérifié le 29 oct.) : à payer au plus tard le
// 15 décembre ; exonérée l'année de création. Rappel seulement du 1er novembre
// au 15 décembre.
export const rappelCfe = (now = new Date()) => {
  const m = now.getMonth(), d = now.getDate();
  if (!(m === 10 || (m === 11 && d <= 15))) return null;
  return { limite: `15 décembre ${now.getFullYear()}` };
};
