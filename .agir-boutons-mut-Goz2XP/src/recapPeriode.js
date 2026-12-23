import { moisParis } from './dateParis.js';
import { trOu } from './i18n/index.js';   // (17 déc., train #2226) le texte du document passe par la langue choisie
import { libellePeriode, moisDePeriode, jourFr } from './registres.js';
import { periodesExport } from './exportComptable.js';
// ═══════════════════════════════════════════════════════════════════════════
// LE RÉCAP COMPTABLE D'UNE PÉRIODE — PDF (17 déc., recap-pdf-17dec)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : Argent → « Récap comptable » ⇒ un mois, un trimestre ou une année ⇒ « Télécharger le PDF ». Sobre, imprimable :
// en-tête (son nom s'il est connu, la période, la date), VENDU et REÇU avec le détail par site, le coût d'achat des articles
// vendus avec sa couverture, la base URSSAF de chaque mois, la liste des ventes, la méthode (daté au jour où la vente est finalisée, ce qui manque).
//
// AUCUNE RÈGLE ICI (§5 « une seule règle par notion, un seul propriétaire ») : ce module RANGE ce que les propriétaires rendent,
// passés par l'écran (src/ecrans/Compta.jsx, `ArgentMoisV2`) —
//   · VENDU          = `valeurChiffre('vendu' | 'ventes', { de, a }, S, { site })` (src/design/carteChiffres.js) : `ventesFaites`,
//                      date de VENTE, les quatre sites, les comptes choisis — le chiffre de Ma journée et d'Argent ;
//   · la liste       = les MÊMES lignes (`S.vendu.lignes`) dans la période : sa somme EST le vendu (vérifié, sinon dit) ;
//   · REÇU / URSSAF  = la ligne publiée par Ventes (`vinted_urssaf_mois`, `mois[].ca`, `.n`, `.par`) : datée au jour du
//                      VERSEMENT — la base que l'écran Déclarer et le récap mensuel lisent ; les cotisations par `cotis(ca)`
//                      (la règle de l'app, `aPayerUrssaf` au taux choisi), micro seulement ;
//   · coût d'achat   = `beneficeDesJours(vrm_benefice_jours, de, a)` (les ventes finalisées au jour de la vente, prix d'achat
//                      relié par identité) : `cout` et sa couverture `nCout / n` — jamais un prix deviné.
// « Pas su » s'écrit « — » (jamais 0) ; un total partiel le DIT à côté (§5) ; jamais « encaissé » (`audit-urssaf`).
// Le document dit qu'il n'est pas un document comptable officiel. Exécuté par scripts/audit-recap-periode.cjs.
// ─────────────────────────────────────────────────────────────────────────────

export const TYPES_PERIODE = ['mois', 'trimestre', 'annee'];
const SITES = [['vinted', 'Vinted'], ['ebay', 'eBay'], ['leboncoin', 'Leboncoin'], ['vestiaire', 'Vestiaire']];
const NOM_SITE = Object.fromEntries(SITES.map(([, n]) => [n, n]));

// Les périodes proposées, de la plus récente à la plus ancienne : LES MÊMES que « Pour ton comptable » (`periodesExport`,
// src/exportComptable.js — 13 mois, 5 trimestres, 2 années, au calendrier de Paris), leurs mois (`moisDePeriode`) et leur nom
// (`libellePeriode`, src/registres.js). `de` compris, `a` exclu (minuit, heure de l'appareil, comme `debutPeriode`).
export function periodesRecap(maintenant = Date.now()) {
  const une = (cle, type) => {
    const yms = moisDePeriode(cle); const [y0, m0] = yms[0].split('-').map(Number), [y1, m1] = yms[yms.length - 1].split('-').map(Number);
    return { type, cle, de: new Date(y0, m0 - 1, 1).getTime(), a: new Date(y1, m1, 1).getTime(), libelle: libellePeriode(cle) };
  };
  const out = {}; for (const t of TYPES_PERIODE) out[t] = periodesExport(t, maintenant).map((k) => une(k, t));
  return out;
}
// Les mois (« AAAA-MM ») d'une période, jusqu'au mois en cours.
export function moisDe(periode, maintenant = Date.now()) {
  const fin = moisParis(maintenant);
  return moisDePeriode(periode.cle).filter((k) => k <= fin);
}
const libelleYm = (k) => libellePeriode(k);
const c = (x) => (x == null || !isFinite(Number(x)) ? null : Math.round(Number(x) * 100));
const jour = (t) => jourFr(t);
// L'identité d'une vente (sans préfixe de site) : pour retrouver son TITRE dans le relevé — un affichage, jamais un lien.
const idNu = (x) => String(x == null ? '' : x).replace(/^(vinted|lbc|ebay|vc|vestiaire|main):/i, '');

// Les données du récap. Entrées (rendues par les propriétaires, rien recalculé) :
//   periode         : { type, cle, de, a, libelle } (`periodesRecap`)
//   valeur(id, sel) : le chiffre `id` ('vendu' | 'ventes') de la période pour la sélection { site } (`valeurChiffre`)
//   lignes          : `S.vendu.lignes` (ventesFaites) | null
//   ligneUrssaf     : `vinted_urssaf_mois` | null
//   achats          : `beneficeDesJours(...)` de la période | null (publication absente)
//   releve          : lignes `vrm_stats_ventes` | null (les titres) ; cotis(ca) → nombre | null ; taux : nombre | null (micro)
//   vendeur         : { nom, siret } | null ; maintenant
export function donneesRecapPeriode({ periode, valeur, lignes = null, ligneUrssaf = null, achats = null, releve = null, cotis = null, taux = null, vendeur = null, maintenant = Date.now() } = {}) {
  const val = (id, site = 'toutes') => { try { return (valeur && valeur(id, { site, compte: null, periode: null })) || null; } catch (_) { return null; } };
  // ── VENDU ──
  const V = val('vendu'), N = val('ventes');
  const vendu = {
    c: V && V.valeur != null ? c(V.valeur) : null, n: N && N.valeur != null ? N.valeur : null,
    partiel: !!(V && V.partiel), manque: V && Array.isArray(V.manque) ? [...new Set(V.manque.map(String))] : [],
    parSite: SITES.map(([cle, nom]) => { const x = val('vendu', cle), y = val('ventes', cle); return { site: nom, c: x && x.valeur != null ? c(x.valeur) : null, n: y && y.valeur != null ? y.valeur : null, partiel: !!(x && x.partiel) }; }),
  };
  // ── LA LISTE DES VENTES : les MÊMES lignes que le vendu ──
  const titres = new Map();
  for (const r of (Array.isArray(releve) ? releve : [])) if (Array.isArray(r) && r[7]) titres.set(String(r[0]) + '|' + idNu(r[2]), String(r[7]));
  const ventes = Array.isArray(lignes) ? lignes.filter((l) => l && l.ts >= periode.de && l.ts < periode.a)
    .map((l) => ({ ts: l.ts, date: jour(l.ts), site: NOM_SITE[l.plateforme] || String(l.plateforme || ''), titre: (l.titre && String(l.titre)) || titres.get(String(l.plateforme) + '|' + idNu(l.tx)) || '', c: c(l.eur) }))
    .sort((a, b) => a.ts - b.ts) : null;
  const sommeListe = ventes ? ventes.reduce((t, v) => t + (v.c || 0), 0) : null;
  const listeAccord = ventes != null && vendu.c != null && sommeListe === vendu.c && ventes.length === vendu.n;
  // ── REÇU ET BASE URSSAF, mois par mois (date du VERSEMENT) ──
  const moisP = moisDe(periode, maintenant);
  const pub = ligneUrssaf && Array.isArray(ligneUrssaf.mois) ? ligneUrssaf : null;
  const AD = pub && pub.aDater && typeof pub.aDater === 'object' ? pub.aDater : null;
  const urssaf = moisP.map((k) => {
    const m = pub ? pub.mois.find((x) => x && x.ym === k) : null;
    const ca = !pub ? null : m ? c(m.ca) : 0;
    return { ym: k, mois: libelleYm(k), c: ca, n: !pub ? null : m ? m.n : 0, cotis: ca == null || typeof cotis !== 'function' ? null : c(cotis(ca / 100)),
      aDater: AD && AD.parMois && typeof AD.parMois === 'object' ? (Number(AD.parMois[k]) || 0) : 0, par: m && m.par ? m.par : {} };
  });
  // (17 déc., revue) Un site au reçu NUL qu'on ne connaît pas encore n'écrit jamais « 0,00 € » (« 0 » voudrait dire « rien reçu ») :
  // site pas lu (`sources` = pasSu), ou des ventes de la période sans date de réception chez lui (`aDater.par`, et des « à dater »
  // dans les mois de la période) ⇒ « — ». Un montant reçu et lu reste écrit ; le Total porte la couverture (« 2 à dater »).
  const adPeriode = urssaf.reduce((t, u) => t + u.aDater, 0);
  const recuParSite = SITES.map(([cle, nom]) => {
    if (!pub) return { site: nom, c: null, n: null };
    let t = 0, n = 0; for (const u of urssaf) { const p = u.par[nom]; if (p) { t += c(p.ca) || 0; n += Number(p.n) || 0; } }
    const pasLu = !!(pub.sources && pub.sources[nom] === 'pasSu');
    const vSite = vendu.parSite.find((x) => x.site === nom);
    const aDaterIci = adPeriode > 0 && !!(AD && AD.par && AD.par[nom] && Number(AD.par[nom].n) > 0) && !!(vSite && vSite.n > 0);
    return (pasLu || aDaterIci) && t === 0 ? { site: nom, c: null, n: null, aDater: aDaterIci, pasLu } : { site: nom, c: t, n, aDater: aDaterIci, pasLu };
  });
  const manqueRecu = pub && pub.sources && typeof pub.sources === 'object' ? Object.entries(pub.sources).filter(([, x]) => x === 'pasSu').map(([k]) => k) : [];
  const recu = { c: pub ? urssaf.reduce((t, u) => t + (u.c || 0), 0) : null, n: pub ? urssaf.reduce((t, u) => t + (u.n || 0), 0) : null, parSite: recuParSite,
    aDater: adPeriode, manque: manqueRecu, lueLe: pub && Number(pub.at) > 0 ? jour(Number(pub.at)) : '' };
  const cotisTotal = urssaf.some((u) => u.cotis == null) ? null : urssaf.reduce((t, u) => t + u.cotis, 0);
  // ── COÛT D'ACHAT DES ARTICLES VENDUS (finalisés, au jour de la vente) ──
  const A = achats && Number.isFinite(Number(achats.n)) ? { n: Number(achats.n), nCout: Number(achats.nCout) || 0, c: achats.nCout > 0 ? c(achats.cout) : null, ca: c(achats.ca) } : null;
  // ── LA MÉTHODE : ce qui est compté, ce qui ne l'est pas, et pourquoi (chaque phrase vient de la donnée qu'elle explique) ──
  const notes = [];
  notes.push(trOu('rpt.n.vendu', 'Vendu : les ventes faites dans la période (date de la vente), sur Vinted, eBay, Leboncoin et Vestiaire, pour les comptes choisis dans VRM. Ventes annulées exclues.'));
  notes.push(trOu('rpt.n.recu', 'Reçu : l’argent entré dans le porte-monnaie dans la période (ventes finalisées), daté au jour où la vente est finalisée. C’est la base de la déclaration URSSAF (micro-entreprise).'));
  if (vendu.partiel) notes.push(vendu.manque.length ? trOu('rpt.n.venduPartielPour', 'Vendu partiel : pas encore lu ou pas compté pour {l}. Le total est un minimum.', { l: vendu.manque.join(', ') }) : trOu('rpt.n.venduPartiel', 'Vendu partiel : des ventes ne sont pas encore lues. Le total est un minimum.'));
  if (recu.aDater > 0) notes.push(recu.aDater > 1 ? trOu('rpt.n.aDaterP', '{n} ventes de la période sans date de réception connue : comptées dans aucun mois tant que la date n’est pas lue.', { n: recu.aDater }) : trOu('rpt.n.aDater1', '{n} vente de la période sans date de réception connue : comptée dans aucun mois tant que la date n’est pas lue.', { n: recu.aDater }));
  if (manqueRecu.length) notes.push(trOu('rpt.n.recuPartiel', 'Reçu partiel : {l} pas encore lu.', { l: manqueRecu.join(', ') }));
  if (!pub) notes.push(trOu('rpt.n.recuPasLu', 'Reçu et base URSSAF pas encore lus sur cet appareil : ouvre Ventes une fois.'));
  if (A && A.nCout < A.n) notes.push(A.n - A.nCout > 1 ? trOu('rpt.n.coutP', 'Coût d’achat : {n} articles vendus sans prix d’achat connu, non comptés (jamais deviné).', { n: A.n - A.nCout }) : trOu('rpt.n.cout1', 'Coût d’achat : {n} article vendu sans prix d’achat connu, non compté (jamais deviné).', { n: A.n - A.nCout }));
  if (!A) notes.push(trOu('rpt.n.coutPasLu', 'Coût d’achat pas encore lu sur cet appareil : ouvre Ventes une fois.'));
  if (ventes && !listeAccord && vendu.c != null) notes.push(trOu('rpt.n.accord', 'La liste des ventes ne correspond pas exactement au total vendu : relis Ventes avant de transmettre ce document.'));
  if (taux == null) notes.push(trOu('rpt.n.regime', 'Cotisations : régime fiscal pas choisi dans VRM, rien n’est estimé.'));
  return {
    periode: { type: periode.type, cle: periode.cle, libelle: periode.libelle },
    vendeur: vendeur && String(vendeur.nom || '').trim() ? { nom: String(vendeur.nom).trim(), siret: String(vendeur.siret || '').trim() } : null,
    etabliLe: jour(maintenant), vendu, recu, urssaf, cotisTotal, taux, achats: A, ventes, listeAccord, notes,
  };
}

// ── Les mots du document ──
export const eurosC = (cc) => {
  if (cc == null || !isFinite(cc)) return '—';
  const n = Math.abs(Math.round(cc));
  return (cc < 0 ? '−' : '') + String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ',' + String(n % 100).padStart(2, '0') + ' €';
};
export const nomFichierRecapPeriode = (d) => `VRM-recap-${d.periode.cle}.pdf`;
export const mention = () => trOu('rpt.mention', 'Document établi par VRM à partir des données lues sur tes comptes. Ce n’est pas un document comptable officiel.');

const A4 = [595.28, 841.89];
export async function pdfRecapPeriode(d, { PDFLib } = {}) {
  const PL = PDFLib || await import('pdf-lib');
  const { PDFDocument, StandardFonts, rgb } = PL;
  const doc = await PDFDocument.create();
  doc.setTitle(`Récap comptable — ${d.periode.libelle}`); doc.setCreator('VRM'); doc.setProducer('VRM');
  if (d.vendeur) doc.setAuthor(d.vendeur.nom);
  const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const ENCRE = rgb(0.09, 0.09, 0.11), GRIS = rgb(0.42, 0.42, 0.45), FILET = rgb(0.86, 0.86, 0.88), FOND = rgb(0.96, 0.96, 0.97);
  const M = 48, [W, H] = A4, BAS = 64;
  const dessinable = (ch) => { try { f.encodeText(ch); return true; } catch (_) { return false; } };
  const propre = (s) => { let o = ''; for (const ch of String(s == null ? '' : s).replace(/[‘’]/g, "'").replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/−/g, '-').replace(/—/g, '-').replace(/[\r\n\t]+/g, ' ')) o += dessinable(ch) ? ch : (dessinable(ch.normalize('NFD')[0]) ? ch.normalize('NFD')[0] : ''); return o; };
  const texte = (s) => { const v = String(s == null ? '' : s); return v === '—' ? '—' : propre(v); };
  const borne = (s, font, t, max) => { let x = texte(s); if (font.widthOfTextAtSize(x, t) <= max) return x; while (x.length > 1 && font.widthOfTextAtSize(x + '...', t) > max) x = x.slice(0, -1); return x.trimEnd() + '...'; };
  const pages = [];
  let page, y;
  const nouvelle = () => { page = doc.addPage(A4); pages.push(page); y = H - M; };
  const txt = (s, x, yy, { font = f, t = 9.5, c: col = ENCRE, droite = false, max = null } = {}) => {
    const v = max ? borne(s, font, t, max) : texte(s);
    page.drawText(v, { x: droite ? x - font.widthOfTextAtSize(v, t) : x, y: yy, size: t, font, color: col });
  };
  const filet = (yy, x0 = M, x1 = W - M) => page.drawLine({ start: { x: x0, y: yy }, end: { x: x1, y: yy }, thickness: 0.5, color: FILET });
  const place = (h) => { if (y - h < BAS) nouvelle(); };
  const titreSection = (s) => { place(46); y -= 8; txt(s, M, y, { font: fb, t: 12 }); y -= 10; filet(y); y -= 16; };
  nouvelle();
  // ── En-tête ──
  txt('Récap comptable', M, y - 6, { font: fb, t: 22 }); y -= 30;
  txt(d.periode.libelle.charAt(0).toUpperCase() + d.periode.libelle.slice(1), M, y, { t: 13 }); y -= 18;
  const qui = [d.vendeur ? d.vendeur.nom : '', d.vendeur && d.vendeur.siret ? `SIRET ${d.vendeur.siret}` : '', `Établi le ${d.etabliLe}`].filter(Boolean).join('  ·  ');
  txt(qui, M, y, { t: 9.5, c: GRIS, max: W - 2 * M }); y -= 26;
  // ── Les deux totaux, côte à côte ──
  const larg = (W - 2 * M - 12) / 2;
  const boite = (x, titre, cc, sous) => {
    page.drawRectangle({ x, y: y - 62, width: larg, height: 62, color: FOND });
    txt(titre, x + 14, y - 18, { t: 9.5, c: GRIS });
    txt(eurosC(cc), x + 14, y - 42, { font: fb, t: 20 });
    txt(sous, x + 14, y - 55, { t: 8, c: GRIS, max: larg - 28 });
  };
  const nV = d.vendu.n == null ? '—' : `${d.vendu.n} vente${d.vendu.n > 1 ? 's' : ''}`;
  boite(M, trOu('rpt.b.vendu', 'Vendu (date de la vente)'), d.vendu.c, d.vendu.partiel ? `${nV} · total partiel` : nV);
  const nR = d.recu.n == null ? '—' : `${d.recu.n} vente${d.recu.n > 1 ? 's' : ''}`;
  boite(M + larg + 12, trOu('rpt.b.recu', 'Reçu (date de réception)'), d.recu.c, d.recu.aDater > 0 ? `${nR} · ${d.recu.aDater} à dater` : nR);
  y -= 84;
  // ── Par site ──
  titreSection('Par site');
  const cS = [M, M + 190, M + 260, W - M - 90, W - M];
  txt('Site', cS[0], y, { font: fb, t: 8.5, c: GRIS }); txt('Ventes', cS[2], y, { font: fb, t: 8.5, c: GRIS, droite: true }); txt('Vendu', cS[3], y, { font: fb, t: 8.5, c: GRIS, droite: true }); txt(trOu('rpt.c.recu', 'Reçu'), cS[4], y, { font: fb, t: 8.5, c: GRIS, droite: true });
  y -= 6; filet(y); y -= 13;
  d.vendu.parSite.forEach((s, i) => {
    const r = d.recu.parSite[i];
    txt(s.site, cS[0], y, { t: 9.5 }); txt(s.n == null ? '—' : String(s.n), cS[2], y, { t: 9.5, droite: true });
    txt(eurosC(s.c), cS[3], y, { t: 9.5, droite: true }); txt(eurosC(r ? r.c : null), cS[4], y, { t: 9.5, droite: true });
    y -= 7; filet(y); y -= 12;
  });
  txt('Total', cS[0], y, { font: fb, t: 9.5 }); txt(d.vendu.n == null ? '—' : String(d.vendu.n), cS[2], y, { font: fb, t: 9.5, droite: true });
  txt(eurosC(d.vendu.c), cS[3], y, { font: fb, t: 9.5, droite: true }); txt(eurosC(d.recu.c), cS[4], y, { font: fb, t: 9.5, droite: true });
  // La couverture du reçu, sous son total : « 2 à dater » (le « — » d'un site plus haut dit pourquoi), jamais un 0 qui ferait croire « rien ».
  if (d.recu.c != null && d.recu.aDater > 0) { y -= 12; txt(`${d.recu.aDater} à dater`, cS[4], y, { t: 8, c: GRIS, droite: true }); }
  y -= 22;
  // ── Coût d'achat ──
  titreSection(trOu('rpt.s.achats', 'Achats des articles vendus'));
  const ligne2 = (k, v, fort = false) => { place(20); txt(k, M, y, { t: 9.5, font: fort ? fb : f }); txt(v, W - M, y, { t: 9.5, font: fort ? fb : f, droite: true }); y -= 7; filet(y); y -= 12; };
  if (d.achats) {
    ligne2(trOu('rpt.l.coutConnu', 'Coût d’achat connu (ventes finalisées)'), eurosC(d.achats.c));
    ligne2(trOu('rpt.l.prixConnus', 'Prix d’achat connus'), `${d.achats.nCout} / ${d.achats.n}`);
  } else ligne2(trOu('rpt.l.cout', 'Coût d’achat'), '—');
  y -= 8;
  // ── Base URSSAF par mois ──
  titreSection(trOu('rpt.s.urssaf', 'Base URSSAF, mois par mois'));
  const cU = [M, W - M - 190, W - M - 95, W - M];
  txt(trOu('rpt.c.moisVersement', 'Mois de réception'), cU[0], y, { font: fb, t: 8.5, c: GRIS }); txt('Ventes', cU[1], y, { font: fb, t: 8.5, c: GRIS, droite: true });
  txt(trOu('rpt.c.recuDeclarable', 'Reçu déclarable'), cU[2], y, { font: fb, t: 8.5, c: GRIS, droite: true }); txt(d.taux != null ? `Cotisations ${String(d.taux).replace('.', ',')} %` : 'Cotisations', cU[3], y, { font: fb, t: 8.5, c: GRIS, droite: true });
  y -= 6; filet(y); y -= 13;
  for (const u of d.urssaf) {
    place(20);
    txt(u.mois.charAt(0).toUpperCase() + u.mois.slice(1), cU[0], y, { t: 9.5 }); txt(u.n == null ? '—' : String(u.n), cU[1], y, { t: 9.5, droite: true });
    txt(eurosC(u.c), cU[2], y, { t: 9.5, droite: true }); txt(eurosC(u.cotis), cU[3], y, { t: 9.5, droite: true });
    y -= 7; filet(y); y -= 12;
  }
  place(20); txt('Total', cU[0], y, { font: fb, t: 9.5 }); txt(eurosC(d.recu.c), cU[2], y, { font: fb, t: 9.5, droite: true }); txt(eurosC(d.cotisTotal), cU[3], y, { font: fb, t: 9.5, droite: true }); y -= 22;
  // ── Les ventes ──
  titreSection(trOu('rpt.s.ventes', 'Ventes de la période ({n})', { n: d.ventes ? d.ventes.length : '—' }));
  const cV = [M, M + 62, M + 132, W - M];
  const enteteV = () => { txt('Date', cV[0], y, { font: fb, t: 8.5, c: GRIS }); txt('Site', cV[1], y, { font: fb, t: 8.5, c: GRIS }); txt('Article', cV[2], y, { font: fb, t: 8.5, c: GRIS }); txt('Montant', cV[3], y, { font: fb, t: 8.5, c: GRIS, droite: true }); y -= 6; filet(y); y -= 12; };
  enteteV();
  if (!d.ventes) { txt(trOu('rpt.v.pasLues', 'Ventes pas encore lues sur cet appareil.'), M, y, { c: GRIS }); y -= 14; }
  else if (!d.ventes.length) { txt(trOu('rpt.v.aucune', 'Aucune vente dans la période.'), M, y, { c: GRIS }); y -= 14; }
  for (const v of (d.ventes || [])) {
    if (y - 14 < BAS) { nouvelle(); enteteV(); }
    txt(v.date, cV[0], y, { t: 8.5 }); txt(v.site, cV[1], y, { t: 8.5, max: 66 });
    txt(v.titre || '—', cV[2], y, { t: 8.5, max: cV[3] - 70 - cV[2], c: v.titre ? ENCRE : GRIS }); txt(eurosC(v.c), cV[3], y, { t: 8.5, droite: true }); y -= 13;
  }
  if (d.ventes && d.ventes.length) { y -= 1; filet(y + 8); txt('Total', cV[2], y - 4, { font: fb, t: 8.5 }); txt(eurosC(d.ventes.reduce((t, v) => t + (v.c || 0), 0)), cV[3], y - 4, { font: fb, t: 8.5, droite: true }); y -= 22; }
  // ── La méthode ── (d'un seul tenant : coupée, elle laissait deux lignes seules sur une page, vu le 17 déc.)
  const mots = (s, max, t) => { const out = []; let l = ''; for (const w of texte(s).split(' ')) { const e = l ? l + ' ' + w : w; if (f.widthOfTextAtSize(e, t) > max && l) { out.push(l); l = w; } else l = e; } if (l) out.push(l); return out; };
  const notes = d.notes.map((n) => mots(n, W - 2 * M - 12, 9));
  const hMethode = 34 + notes.reduce((t, L) => t + L.length * 12 + 4, 0);
  if (hMethode <= H - M - BAS) place(hMethode);
  titreSection('Méthode');
  for (const L of notes) { place(L.length * 12 + 6); txt('·', M, y, { t: 9, c: GRIS }); for (const l of L) { txt(l, M + 12, y, { t: 9 }); y -= 12; } y -= 4; }
  // ── Pied de chaque page : la mention, la page ──
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: M, y: 44 }, end: { x: W - M, y: 44 }, thickness: 0.5, color: FILET });
    const m = propre(mention()); p.drawText(m, { x: M, y: 30, size: 7.5, font: f, color: GRIS });
    const pg = `${i + 1} / ${pages.length}`; p.drawText(pg, { x: W - M - f.widthOfTextAtSize(pg, 7.5), y: 30, size: 7.5, font: f, color: GRIS });
  });
  return doc.save();
}
