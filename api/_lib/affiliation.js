// ═══════════════════════════════════════════════════════════════════════════
// L'AFFILIATION — LE TABLEAU DE BORD, LES CODES CHOISIS, LES SOURCES, LE DÉLÉGUÉ, LES CANDIDATURES (23 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Décision de Julien (23 déc.) et ses ajouts du jour (docs/passation/2026-12-23-affiliation.md). Ce module s'ajoute aux
// deux programmes existants sans les remplacer : le parrainage d'un utilisateur (api/_lib/parrainage*.js, 049) et les
// créateurs (api/_lib/partenaires*.js, 043 + 069). Les règles d'argent (20 %, 30 jours, 50 €, paliers) sont dans
// api/_lib/affiliation-reglages.js ; ici :
//   · LES CODES CHOISIS (« SNEAKERJULES ») et les SOUS-CODES par canal (« COCO-TIKTOK ») — `affiliation_codes` (072) :
//     4 à 20 lettres ou chiffres, uniques sans la casse ET sans les caractères confondables (O/0, I/L/1, S/5, Z/2, B/8,
//     G/6, VV/W, RN/M : l'usurpation est refusée), mots réservés et interdits refusés, un ancien code reste valable
//     (alias, jamais réattribué) ;
//   · LA RÉSOLUTION d'un code (`?p=CODE` sur toute page publique, code tapé à l'inscription) ⇒ un parrain ou un créateur ;
//   · LES SOURCES : les UTM et le premier lien suivi, rangés UNE fois par compte à l'inscription (`affiliation_attributions`) ;
//   · LES CLICS par code et par jour (un nombre, rien d'autre) ;
//   · LE TABLEAU DE BORD de Julien (propriétaire) et de son DÉLÉGUÉ « Gestion du parrainage » (liste blanche d'actions,
//     journal) : totaux, recherche, liste triable, fiche, classement (ADMIN SEULEMENT), relevé mensuel CSV ;
//   · LES CANDIDATURES « Devenir créateur VRM » (page publique /createurs).
// Tout ce qui est lu vient du registre ; « pas su » = null (l'écran dit « — »), jamais 0 inventé.
// ═══════════════════════════════════════════════════════════════════════════
import { champCsv, commenceParFormule } from './cellule-csv.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { commissionNette, etatCommission, moisParis, RE_MOIS, typePartenaire } from './partenaires-regle.js';
import { REGLAGES_AFFILIATION } from './affiliation-reglages.js';

const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const service = () => process.env.SUPABASE_SERVICE_KEY || '';
const enc = encodeURIComponent;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ABSENT = /PGRST205|PGRST204|42P01|42703|does not exist|schema cache/i;
export const ORIGINE = 'https://vrm.center';

// ── LES CODES ─────────────────────────────────────────────────────────────────
export const CODE_CHOISI_RE = /^[A-Z0-9]{4,20}$/;
export const CANAL_RE = /^[A-Z0-9]{2,12}$/;
export const CODE_LIEN_RE = /^[A-Z0-9]{3,20}(-[A-Z0-9]{2,12})?$/;   // tout code qu'un lien peut porter (anciens compris)
export const CODES_PAR_CIBLE_MAX = 12;                               // codes principaux + alias + sous-codes
// La forme propre d'une saisie : majuscules, sans espace ni accent. Rend '' si la forme ne va pas.
export function codePropre(brut, re = CODE_LIEN_RE) {
  const t = String(brut == null ? '' : brut).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').toUpperCase();
  return re.test(t) ? t : '';
}
// L'EMPREINTE : le code ramené à ses caractères confondables. Deux codes de même empreinte se ressemblent à l'œil.
export function empreinteCode(code) {
  return String(code || '').toUpperCase()
    .replace(/VV/g, 'W').replace(/RN/g, 'M')
    .replace(/[OQD]/g, '0').replace(/[IL|]/g, '1').replace(/S/g, '5').replace(/Z/g, '2').replace(/B/g, '8').replace(/G/g, '6');
}
// Réservés : jamais un code choisi par quelqu'un d'autre que Julien (ils parlent AU NOM de VRM).
export const MOTS_RESERVES = Object.freeze(['VRM', 'ADMIN', 'SUPPORT', 'AIDE', 'HELP', 'STAFF', 'EQUIPE', 'TEAM', 'OFFICIEL', 'OFFICIAL', 'MODERATEUR', 'MODO', 'ROOT', 'SERVICE', 'CONTACT', 'JULIEN', 'GRATUIT', 'FREE', 'PROMO', 'TEST']);
// Interdits pour tous : marques déposées (sites, sneakers, réseaux, paiement) et injures. Un SOUS-code de canal peut
// nommer un réseau (« COCO-TIKTOK ») : seules les injures y sont refusées.
export const MARQUES_INTERDITES = Object.freeze([
  'VINTED', 'LEBONCOIN', 'EBAY', 'VESTIAIRE', 'STOCKX', 'WETHENEW', 'DEPOP', 'GRAILED', 'KOPS', 'VTOOLS', 'STRIPE', 'PAYPAL',
  'NIKE', 'JORDAN', 'ADIDAS', 'YEEZY', 'NEWBALANCE', 'ASICS', 'PUMA', 'REEBOK', 'CONVERSE', 'VANS', 'SALOMON', 'GUCCI', 'DIOR', 'LOUISVUITTON',
  'APPLE', 'GOOGLE', 'TIKTOK', 'INSTAGRAM', 'YOUTUBE', 'FACEBOOK', 'SNAPCHAT', 'TWITCH', 'DISCORD',
]);
export const INJURES = Object.freeze(['CONNARD', 'CONNASSE', 'SALOPE', 'PUTE', 'ENCULE', 'MERDE', 'NIQUE', 'BATARD', 'NAZI', 'HITLER', 'FUCK', 'SHIT', 'BITCH', 'NIGGER', 'NEGRE', 'CUNT', 'WHORE', 'PORN']);
export const MOTS_INTERDITS = Object.freeze([...MARQUES_INTERDITES, ...INJURES]);
const contient = (code, mot) => empreinteCode(code).includes(empreinteCode(mot));
// LE VERDICT d'un code choisi. `existants` : [{ code, empreinte, sorte, cible }] (codes choisis déjà rangés) ;
// `autres` : les codes historiques à ne pas imiter (codes créateur `partenaires.code`, codes de parrainage) ;
// `cible` : { sorte, id } de celui qui choisit ; `par` : 'lui' · 'delegue' · 'admin' (Julien peut tout sauf l'interdit).
// Rend { ok: true, code, empreinte } ou { ok: false, raison: 'forme' | 'reserve' | 'interdit' | 'pris' | 'ressemble' | 'trop' }.
export function verdictCode({ brut, canal = null, existants = [], autres = [], cible = null, par = 'lui' } = {}) {
  const base = codePropre(brut, CODE_CHOISI_RE);
  if (!base) return { ok: false, raison: 'forme' };
  let can = null;
  if (canal != null && canal !== '') { can = codePropre(canal, CANAL_RE); if (!can) return { ok: false, raison: 'forme' }; }
  const code = can ? `${base}-${can}` : base;
  if (MOTS_INTERDITS.some((m) => contient(base, m)) || (can && INJURES.some((m) => contient(can, m)))) return { ok: false, raison: 'interdit' };
  if (par !== 'admin' && MOTS_RESERVES.some((m) => contient(base, m))) return { ok: false, raison: 'reserve' };
  const emp = empreinteCode(code);
  const moi = (x) => cible && x && x.sorte === cible.sorte && String(x.cible) === String(cible.id);
  for (const x of existants) {
    if (!x) continue;
    if (String(x.code) === code) return moi(x) ? { ok: false, raison: 'deja-a-toi' } : { ok: false, raison: 'pris' };
    if (String(x.empreinte || empreinteCode(x.code)) === emp && !moi(x)) return { ok: false, raison: 'ressemble' };
  }
  // Un SOUS-code doit partir d'un code qui est déjà à lui (« COCO-TIKTOK » seulement pour le titulaire de « COCO »).
  if (can) {
    const parent = existants.find((x) => x && String(x.code) === base);
    const sienParAutre = autres.some((a) => a && String(a.code) === base && moi(a));
    if (!(parent && moi(parent)) && !sienParAutre) return { ok: false, raison: 'pris' };
  }
  for (const a of autres) {
    if (!a || !a.code) continue;
    if (moi(a)) continue;
    if (String(a.code).toUpperCase() === base || empreinteCode(a.code) === empreinteCode(base)) return { ok: false, raison: String(a.code).toUpperCase() === base ? 'pris' : 'ressemble' };
  }
  if (cible && existants.filter((x) => moi(x)).length >= CODES_PAR_CIBLE_MAX) return { ok: false, raison: 'trop' };
  return { ok: true, code, empreinte: emp, canal: can };
}

// ── LES SOURCES (UTM) ─────────────────────────────────────────────────────────
export const CHAMPS_UTM = Object.freeze(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term']);
export const valeurUtm = (v) => { const t = String(v == null ? '' : v).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, '-').slice(0, 40); return /^[a-z0-9._-]{1,40}$/.test(t) ? t : null; };
export function utmPropre(o) {
  const out = {};
  let n = 0;
  for (const k of CHAMPS_UTM) { const v = valeurUtm(o && o[k]); out[k] = v; if (v) n++; }
  return n ? out : null;
}
// La ligne à ranger pour un compte : UTM et premier lien. `creeLe` = la création du compte : plus de 7 jours ⇒ rien
// (« à l'inscription » seulement). Rend { ligne } ou { rien: raison }.
export function decisionAttribution({ owner, creeLe, utm = null, lien = null, maintenant = Date.now() } = {}) {
  if (!UUID.test(String(owner || ''))) return { rien: 'compte' };
  const t = Date.parse(String(creeLe || ''));
  if (!Number.isFinite(t)) return { rien: 'pas-su' };
  if (maintenant - t > REGLAGES_AFFILIATION.utmJoursApresInscription * 86400000) return { rien: 'trop-tard' };
  const u = utmPropre(utm);
  const code = lien && codePropre(lien.code);
  const sorte = lien && (lien.sorte === 'parrain' || lien.sorte === 'partenaire') ? lien.sorte : null;
  const arr = lien && Date.parse(String(lien.arrive_le || ''));
  if (!u && !(code && sorte)) return { rien: 'vide' };
  return { ligne: { owner, ...(u || Object.fromEntries(CHAMPS_UTM.map((k) => [k, null]))), lien_sorte: code && sorte ? sorte : null, lien_code: code && sorte ? code : null,
    arrive_le: Number.isFinite(arr) && arr <= maintenant + 86400000 ? new Date(arr).toISOString() : null } };
}

// ── LES RÔLES ─────────────────────────────────────────────────────────────────
// Le délégué « Gestion du parrainage » : une LISTE BLANCHE (tout le reste est refusé, côté serveur).
export const ACTIONS_DELEGUE = Object.freeze(['tableau', 'fiche', 'creer-createur', 'pause', 'candidature-accepter', 'candidature-refuser', 'candidatures', 'code-admin']);
// Les virements du mois, l'IBAN (même masqué) et « Payé » : Julien SEUL (le délégué ne touche jamais à l'argent).
export const ACTIONS_PROPRIETAIRE = Object.freeze([...ACTIONS_DELEGUE, 'releve', 'taux-lien', 'delegue-inviter', 'delegue-revoquer', 'journal', 'classement', 'code-perso-utilisateurs', 'virements', 'iban-voir', 'virement-paye']);
export const actionPermise = (role, action) => (role === 'proprietaire' ? ACTIONS_PROPRIETAIRE.includes(action) : role === 'delegue' ? ACTIONS_DELEGUE.includes(action) : false);

// ── LE TABLEAU DE BORD (pur) ──────────────────────────────────────────────────
const plat = (s) => String(s == null ? '' : s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function correspond(ligne, q) {
  const t = plat(q).trim();
  if (!t) return true;
  return [ligne.nom, ligne.pseudo, ligne.email, ligne.code, ...(ligne.alias || [])].some((v) => plat(v).includes(t));
}
// L'entrée : ce que le registre a rendu (chaque liste, ou null si pas lue). Rend des NOMBRES et, pour Julien, le nom
// et l'e-mail du PARRAIN ou du CRÉATEUR (jamais d'un filleul : un filleul est un nombre).
//   partenaires   [{ id, code, nom, contact, type, pause_le, acces_compte, connect_compte, connect_pret, pourcentage }]
//   pFilleuls     [{ filleul, partenaire, inscrit }]           commissions [{ partenaire, filleul, mois, montant_centimes, facture_centimes, rembourse_centimes, due_le, annulee_le, annulee_raison }]
//   pVersements   [{ partenaire, mois, montant_centimes }]
//   codesParrain  [{ owner, code }]   parrainages [{ filleul, parrain, inscrit, refus }]
//   gains         [{ parrain, filleul, mois, montant_centimes, facture_centimes, rembourse_centimes, due_le, annulee_le, credite_le, credit_centimes }]
//   rVersements   [{ parrain, montant_centimes }]
//   actifs        Set des comptes dont l'abonnement est vivant (ou null)
//   comptes       Map owner → { email, nom }   (ou null)
//   alias         [{ code, sorte, cible, canal, principal }]
//   clics         [{ code, jour, n }]  (affiliation_clics) ; pClics [{ partenaire, jour, n }] (partenaire_clics)
export function tableauDepuis(d = {}, { q = '', tri = 'genere', sorte = 'tous', maintenant = Date.now() } = {}) {
  const lignes = new Map();
  const cle = (s, id) => `${s}:${id}`;
  const parMois = new Map();
  const m = (k) => { if (!parMois.has(k)) parMois.set(k, { mois: k, inscrits: 0, payants: new Set(), genereCentimes: 0, commissionsCentimes: 0 }); return parMois.get(k); };
  const aliasDe = (s, id) => (Array.isArray(d.alias) ? d.alias.filter((a) => a && a.sorte === s && String(a.cible) === String(id)).map((a) => String(a.code)) : []);
  const clicsDe = (codes) => (Array.isArray(d.clics) ? d.clics.filter((c) => c && codes.includes(String(c.code))).reduce((s, c) => s + (Number(c.n) || 0), 0) : null);
  const vide = (s, id, o) => ({ sorte: s, id: String(id), nom: null, pseudo: null, email: null, code: null, alias: [], lien: null, inscrits: d.pFilleuls === null && s !== 'parrain' ? null : 0,
    payants: 0, actifs: d.actifs instanceof Set ? 0 : null, genereCentimes: 0, acquisCentimes: 0, attenteCentimes: 0, verseCentimes: 0, aVerifier: 0, clics: null, taux: null, actif: true, connect: null, ...o });
  // Les créateurs (et les codes internes).
  for (const p of Array.isArray(d.partenaires) ? d.partenaires : []) {
    if (!p || !p.id) continue;
    const s = typePartenaire(p) === 'interne' ? 'interne' : 'createur';
    const codes = [String(p.code), ...aliasDe('partenaire', p.id)];
    const pc = Array.isArray(d.pClics) ? d.pClics.filter((c) => c && String(c.partenaire) === String(p.id)).reduce((x, c) => x + (Number(c.n) || 0), 0) : null;
    const ac = clicsDe(codes);
    lignes.set(cle('partenaire', p.id), vide(s, p.id, { nom: p.nom || null, email: p.contact && /@/.test(p.contact) ? p.contact : null, pseudo: p.contact && !/@/.test(p.contact) ? p.contact : null,
      code: p.code, alias: aliasDe('partenaire', p.id), lien: `${ORIGINE}/p/${p.code}`, taux: s === 'interne' ? 0 : (Number.isInteger(p.pourcentage) ? p.pourcentage : null),
      actif: !p.pause_le, connect: p.connect_compte ? (p.connect_pret ? 'pret' : 'a-finir') : 'aucun', clics: pc == null && ac == null ? null : (pc || 0) + (ac || 0) }));
  }
  for (const f of Array.isArray(d.pFilleuls) ? d.pFilleuls : []) {
    const l = lignes.get(cle('partenaire', f && f.partenaire)); if (!l) continue;
    l.inscrits = (l.inscrits || 0) + 1;
    if (d.actifs instanceof Set && d.actifs.has(String(f.filleul))) l.actifs++;
    const mo = moisParis(Date.parse(f.inscrit)); if (mo) m(mo).inscrits++;
  }
  const ajouter = (l, c, montantNet) => {
    const e = etatCommission(c, maintenant);
    if (c.annulee_raison === 'a-verifier') { l.aVerifier++; return; }
    if (e === 'annulee') return;
    const paye = (Number(c.facture_centimes) || 0) - Math.min(Number(c.facture_centimes) || 0, Number(c.rembourse_centimes) || 0);
    l.genereCentimes += paye;
    if (e === 'due') l.acquisCentimes += montantNet; else l.attenteCentimes += montantNet;
    if (RE_MOIS.test(String(c.mois || ''))) { const x = m(c.mois); x.genereCentimes += paye; x.commissionsCentimes += montantNet; x.payants.add(String(c.filleul)); }
  };
  const payeurs = new Map();
  for (const c of Array.isArray(d.commissions) ? d.commissions : []) {
    const l = lignes.get(cle('partenaire', c && c.partenaire)); if (!l) continue;
    ajouter(l, c, commissionNette(c));
    if (!c.annulee_le) { const k = cle('partenaire', c.partenaire); if (!payeurs.has(k)) payeurs.set(k, new Set()); payeurs.get(k).add(String(c.filleul)); }
  }
  for (const v of Array.isArray(d.pVersements) ? d.pVersements : []) { const l = lignes.get(cle('partenaire', v && v.partenaire)); if (l) l.verseCentimes += Number(v.montant_centimes) || 0; }
  // Les parrains (utilisateurs).
  for (const c of Array.isArray(d.codesParrain) ? d.codesParrain : []) {
    if (!c || !c.owner) continue;
    const cpt = d.comptes instanceof Map ? d.comptes.get(String(c.owner)) : null;
    const codes = [String(c.code), ...aliasDe('parrain', c.owner)];
    lignes.set(cle('parrain', c.owner), vide('parrain', c.owner, { code: c.code, alias: aliasDe('parrain', c.owner), lien: `${ORIGINE}/r/${c.code}`, taux: REGLAGES_AFFILIATION.pourcentParrain,
      email: cpt ? cpt.email || null : null, nom: cpt ? cpt.nom || null : null, clics: clicsDe(codes), connect: null }));
  }
  for (const p of Array.isArray(d.parrainages) ? d.parrainages : []) {
    const l = lignes.get(cle('parrain', p && p.parrain)); if (!l || p.refus) continue;
    l.inscrits++;
    if (d.actifs instanceof Set && d.actifs.has(String(p.filleul))) l.actifs++;
    const mo = moisParis(Date.parse(p.inscrit)); if (mo) m(mo).inscrits++;
  }
  for (const g of Array.isArray(d.gains) ? d.gains : []) {
    const l = lignes.get(cle('parrain', g && g.parrain)); if (!l) continue;
    ajouter(l, g, commissionNette(g));
    if (g.credite_le) l.verseCentimes += Number(g.credit_centimes) || commissionNette(g);
    if (!g.annulee_le) { const k = cle('parrain', g.parrain); if (!payeurs.has(k)) payeurs.set(k, new Set()); payeurs.get(k).add(String(g.filleul)); }
  }
  for (const v of Array.isArray(d.rVersements) ? d.rVersements : []) { const l = lignes.get(cle('parrain', v && v.parrain)); if (l) l.verseCentimes += Number(v.montant_centimes) || 0; }
  for (const [k, s] of payeurs) { const l = lignes.get(k); if (l) l.payants = s.size; }
  // Un parrain sans aucun filleul ne remplit pas la liste (des centaines de comptes ont un code) ; la recherche le trouve.
  let liste = [...lignes.values()].filter((l) => (q ? correspond(l, q) : (l.sorte !== 'parrain' || l.inscrits > 0)));
  if (sorte !== 'tous') liste = liste.filter((l) => l.sorte === sorte);
  const TRIS = { genere: (a, b) => b.genereCentimes - a.genereCentimes, inscrits: (a, b) => (b.inscrits || 0) - (a.inscrits || 0), acquis: (a, b) => b.acquisCentimes - a.acquisCentimes, nom: (a, b) => plat(a.nom || a.code).localeCompare(plat(b.nom || b.code)) };
  liste.sort(TRIS[tri] || TRIS.genere);
  const tous = [...lignes.values()];
  const somme = (k) => tous.reduce((s, l) => s + (Number(l[k]) || 0), 0);
  const mois = [...parMois.values()].sort((a, b) => b.mois.localeCompare(a.mois)).slice(0, 12).map((x) => ({ mois: x.mois, inscrits: x.inscrits, payants: x.payants.size, genereCentimes: x.genereCentimes, commissionsCentimes: x.commissionsCentimes }));
  return {
    totaux: { inscrits: d.pFilleuls === null || d.parrainages === null ? null : somme('inscrits'), actifs: d.actifs instanceof Set ? somme('actifs') : null,
      genereCentimes: d.commissions === null || d.gains === null ? null : somme('genereCentimes'), acquisCentimes: somme('acquisCentimes'), attenteCentimes: somme('attenteCentimes'),
      verseCentimes: somme('verseCentimes'), aVerifier: somme('aVerifier'), createurs: tous.filter((l) => l.sorte === 'createur').length, parrainsActifs: tous.filter((l) => l.sorte === 'parrain' && l.inscrits > 0).length },
    mois, lignes: liste,
    // LE CLASSEMENT : Julien et son délégué SEULEMENT (jamais rendu à un créateur ni à un parrain).
    classement: [...tous].filter((l) => l.sorte !== 'interne').sort((a, b) => b.genereCentimes - a.genereCentimes || (b.payants - a.payants)).slice(0, 10).map((l, i) => ({ rang: i + 1, sorte: l.sorte, id: l.id, nom: l.nom || l.code, code: l.code, payants: l.payants, genereCentimes: l.genereCentimes })),
  };
}

// ── LE RELEVÉ MENSUEL (CSV, pour Julien) : une ligne par créateur, pour UN mois ──
const euros = (c) => (Number(c) / 100).toFixed(2).replace('.', ',');
const champ = champCsv;   // (29 déc., revue api-sécurité) neutralisée : jamais une formule (api/_lib/cellule-csv.js)
export function csvReleve({ mois, partenaires = [], commissions = [], versements = [], maintenant = Date.now() }) {
  if (!RE_MOIS.test(String(mois || ''))) return null;
  const tete = ['Mois', 'Créateur', 'Code', 'Clients payants', 'Commissions nées ce mois', 'Annulées ce mois', 'Acquises à ce jour (tous mois)', 'Versé à ce jour', 'Reste à verser', 'Mention'];
  const lignes = [tete.join(';')];
  for (const p of partenaires) {
    if (!p || typePartenaire(p) === 'interne') continue;
    const cs = commissions.filter((c) => c && String(c.partenaire) === String(p.id));
    const duMois = cs.filter((c) => c.mois === mois);
    const nees = duMois.reduce((s, c) => s + commissionNette(c), 0);
    const annulees = duMois.filter((c) => c.annulee_le).length;
    const acquis = cs.filter((c) => etatCommission(c, maintenant) === 'due').reduce((s, c) => s + commissionNette(c), 0);
    const verse = versements.filter((v) => v && String(v.partenaire) === String(p.id)).reduce((s, v) => s + (Number(v.montant_centimes) || 0), 0);
    const clients = new Set(duMois.filter((c) => !c.annulee_le).map((c) => String(c.filleul))).size;
    lignes.push([mois, champ(p.nom), champ(p.code), clients, euros(nees), annulees, euros(acquis), euros(verse), euros(acquis - verse), 'Gains à déclarer par le créateur'].join(';'));
  }
  return '\ufeff' + lignes.join('\r\n') + '\r\n';
}

// ── LES CANDIDATURES (pur) ────────────────────────────────────────────────────
export const AUDIENCES = Object.freeze(['moins-1k', '1k-10k', '10k-50k', '50k-200k', 'plus-200k']);
export const LANGUES = Object.freeze(['fr', 'en', 'es', 'it', 'de']);
export const REGLEMENT_VERSION = '2026-12-23';
export const CANDIDATURES_JOUR_MAX = 200;   // garde-fou global (un robot ne remplit pas la base)
export function candidaturePropre(c, maintenant = Date.now()) {
  if (!c || typeof c !== 'object') return { ok: false, raison: 'forme' };
  // Anti-robot sans service payant : un champ piège invisible (rempli ⇒ refus muet) et un temps de saisie minimal.
  if (String(c.site_web || '') !== '') return { ok: false, raison: 'robot' };
  const ouvert = Number(c.ouvert_ms);
  if (!Number.isFinite(ouvert) || ouvert < 4000) return { ok: false, raison: 'trop-vite' };
  const nom = String(c.nom || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  const email = String(c.email || '').trim().toLowerCase();
  const reseaux = String(c.reseaux || '').replace(/[\u0000-\u001f]/g, ' ').trim();
  if (nom.length < 2 || nom.length > 60 || /[<>{}]/.test(nom) || commenceParFormule(nom)) return { ok: false, raison: 'nom' };   // (29 déc.) jamais un nom-formule
  if (email.length < 6 || email.length > 160 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, raison: 'email' };
  if (reseaux.length < 3 || reseaux.length > 600) return { ok: false, raison: 'reseaux' };
  if (c.audience != null && c.audience !== '' && !AUDIENCES.includes(c.audience)) return { ok: false, raison: 'audience' };
  if (!LANGUES.includes(c.langue)) return { ok: false, raison: 'langue' };
  if (c.reglement !== REGLEMENT_VERSION) return { ok: false, raison: 'reglement' };
  const jour = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(maintenant));
  return { ok: true, ligne: { nom, email, reseaux, audience: c.audience || null, langue: c.langue, reglement_version: REGLEMENT_VERSION, jour } };
}

// ═══════════════════════════════════════════════════════════════════════════
// LECTURES ET ÉCRITURES (clé de service, côté serveur seulement)
// ═══════════════════════════════════════════════════════════════════════════
async function lireT(chemin) {
  if (!service()) return { ok: false, absent: false };
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: sbCle(service()) });
    if (!r.ok) { const t = await r.text().catch(() => ''); return { ok: false, absent: r.status === 404 || (r.status === 400 && ABSENT.test(t)) }; }
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? { ok: true, lignes: j } : { ok: false, absent: false };
  } catch (_) { return { ok: false, absent: false }; }
}
// (23 déc., chasse-bugs) TOUT, par pages de 1 000 avec un ordre stable (Supabase coupe à 1 000 lignes sans le dire, §4.5) :
// le tableau, le relevé et les virements comptent TOUTES les lignes. Une page ratée ⇒ la lecture entière est ratée.
async function lireTout(chemin, ordre) {
  const tout = [];
  for (let page = 0; page < 200; page++) {
    const r = await lireT(`${chemin}&order=${ordre}&limit=1000&offset=${page * 1000}`);
    if (!r.ok) return r;
    tout.push(...r.lignes);
    if (r.lignes.length < 1000) return { ok: true, lignes: tout };
  }
  return { ok: false, absent: false };
}
async function ecrire(methode, chemin, corps, prefer) {
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { method: methode, headers: { ...sbCle(service()), 'Content-Type': 'application/json', Prefer: prefer || 'return=minimal' }, body: JSON.stringify(corps) });
    const t = await r.text().catch(() => '');
    let j = null; try { j = t ? JSON.parse(t) : null; } catch (_) {}
    return { ok: r.ok, status: r.status, texte: t, json: j };
  } catch (_) { return { ok: false, status: 0, texte: '', json: null }; }
}
const liste = (r) => (r && r.ok ? r.lignes : null);

// La résolution d'un code : un code choisi (072) ⇒ sa cible ; sinon un code créateur ; sinon un code de parrainage.
// Rend { ok, sorte: 'parrain' | 'partenaire', code (le code CANONIQUE que les routes existantes comprennent), lien (le code
// tapé, sous-code compris), nom? } · { ok: true, inconnu: true } · { ok: false } (pas su).
export async function resoudreCode(brut) {
  const code = codePropre(brut);
  if (!code) return { ok: true, inconnu: true };
  const a = await lireT(`affiliation_codes?code=eq.${enc(code)}&select=code,sorte,cible,canal&limit=1`);
  if (!a.ok && !a.absent) return { ok: false };
  const al = a.ok ? a.lignes[0] : null;
  if (al) {
    if (al.sorte === 'partenaire') {
      const p = await lireT(`partenaires?id=eq.${enc(al.cible)}&select=code,nom,pause_le&limit=1`);
      if (!p.ok) return { ok: false };
      const x = p.lignes[0];
      return x && !x.pause_le ? { ok: true, sorte: 'partenaire', code: x.code, lien: code, nom: x.nom || null } : { ok: true, inconnu: true };
    }
    const c = await lireT(`parrainage_codes?owner=eq.${enc(al.cible)}&select=code&limit=1`);
    if (!c.ok) return { ok: false };
    return c.lignes[0] ? { ok: true, sorte: 'parrain', code: c.lignes[0].code, lien: code } : { ok: true, inconnu: true };
  }
  if (/-/.test(code)) return { ok: true, inconnu: true };
  const p = await lireT(`partenaires?code=eq.${enc(code)}&select=code,nom,pause_le&limit=1`);
  if (!p.ok && !p.absent) return { ok: false };
  if (p.ok && p.lignes[0]) return p.lignes[0].pause_le ? { ok: true, inconnu: true } : { ok: true, sorte: 'partenaire', code: p.lignes[0].code, lien: code, nom: p.lignes[0].nom || null };
  if (/^[A-HJ-NP-Z2-9]{8}$/.test(code)) {
    const c = await lireT(`parrainage_codes?code=eq.${enc(code)}&select=code&limit=1`);
    if (!c.ok && !c.absent) return { ok: false };
    if (c.ok && c.lignes[0]) return { ok: true, sorte: 'parrain', code, lien: code };
  }
  return { ok: true, inconnu: true };
}

// Choisir un code (ou un sous-code). `cible` = { sorte, id } ; `par` = 'lui' · 'delegue' · 'admin'. Rend { http, corps }.
export async function choisirCode({ cible, brut, canal = null, par = 'lui' } = {}) {
  if (!cible || !['parrain', 'partenaire'].includes(cible.sorte) || !UUID.test(String(cible.id || ''))) return { http: 400, corps: { ok: false, raison: 'cible' } };
  const code0 = codePropre(brut, CODE_CHOISI_RE);
  if (!code0) return { http: 400, corps: { ok: false, raison: 'forme' } };
  const emp = empreinteCode(code0);
  // Les codes déjà rangés qui pourraient gêner : le même, la même empreinte, ceux de la cible (limite et sous-codes).
  const [ex, miens, pc, rc] = await Promise.all([
    lireT(`affiliation_codes?or=(code.eq.${enc(code0)},empreinte.eq.${enc(emp)},code.like.${enc(code0)}-*)&select=code,empreinte,sorte,cible&limit=50`),
    lireT(`affiliation_codes?sorte=eq.${enc(cible.sorte)}&cible=eq.${enc(cible.id)}&select=code,empreinte,sorte,cible&limit=50`),
    lireT('partenaires?id=not.is.null&select=id,code&limit=5000'),
    lireT(`parrainage_codes?code=eq.${enc(code0)}&select=owner,code&limit=1`),
  ]);
  if (!ex.ok || !miens.ok) return ex.absent || miens.absent ? { http: 409, corps: { ok: false, raison: 'sans-072' } } : { http: 503, corps: { ok: false, raison: 'pas-su' } };
  if ((!pc.ok && !pc.absent) || (!rc.ok && !rc.absent)) return { http: 503, corps: { ok: false, raison: 'pas-su' } };
  const autres = [...(pc.ok ? pc.lignes.map((x) => ({ code: x.code, sorte: 'partenaire', cible: x.id })) : []), ...(rc.ok ? rc.lignes.map((x) => ({ code: x.code, sorte: 'parrain', cible: x.owner })) : [])];
  const v = verdictCode({ brut: code0, canal, existants: [...ex.lignes, ...miens.lignes], autres, cible, par });
  if (!v.ok) return { http: v.raison === 'pris' || v.raison === 'ressemble' || v.raison === 'deja-a-toi' ? 409 : 400, corps: { ok: false, raison: v.raison } };
  const w = await ecrire('POST', 'affiliation_codes', [{ code: v.code, empreinte: v.empreinte, sorte: cible.sorte, cible: cible.id, canal: v.canal, principal: !v.canal, par }], 'return=minimal');
  if (w.status === 409 || /23505/.test(w.texte)) return { http: 409, corps: { ok: false, raison: 'pris' } };
  if (!w.ok) return { http: 503, corps: { ok: false, raison: 'ecriture' } };
  // Le nouveau code principal : les anciens restent valables (alias), seulement plus « principal ».
  if (!v.canal) await ecrire('PATCH', `affiliation_codes?sorte=eq.${enc(cible.sorte)}&cible=eq.${enc(cible.id)}&canal=is.null&code=neq.${enc(v.code)}`, { principal: false });
  return { http: 200, corps: { ok: true, code: v.code, lien: `${ORIGINE}/?p=${v.code}` } };
}
// Les codes d'une cible (son écran) : [{ code, canal, principal }] ou null (pas su) ; [] si 072 absente.
export async function codesDe(cible) {
  const r = await lireT(`affiliation_codes?sorte=eq.${enc(cible.sorte)}&cible=eq.${enc(cible.id)}&select=code,canal,principal,cree&order=cree.asc&limit=50`);
  return r.ok ? r.lignes : r.absent ? [] : null;
}

// (24 déc., prop. 96 — « une vidéo = un code ») LES CHIFFRES DE CHAQUE CODE D'UNE CIBLE, pour SA page : clics et inscrits
// venus par chaque code (principal, alias, sous-codes de campagne « LEO-VIDEO3 »). Des NOMBRES, jamais qui. `null` = pas su
// (une des trois lectures a raté) ; [] si la 072 n'est pas appliquée. Règle pure : `chiffresParCode`.
export function chiffresParCode(codes, clics, attributions) {
  if (!Array.isArray(codes)) return null;
  return codes.map((a) => ({
    code: a.code, canal: a.canal || null, principal: !!a.principal,
    clics: Array.isArray(clics) ? clics.filter((c) => c && String(c.code) === String(a.code)).reduce((x, c) => x + (Number(c.n) || 0), 0) : null,
    inscrits: Array.isArray(attributions) ? attributions.filter((x) => x && String(x.lien_code) === String(a.code)).length : null,
  }));
}
export async function codesEtChiffresDe(cible) {
  const codes = await codesDe(cible);
  if (codes == null) return null;
  if (!codes.length) return [];
  const liste = codes.map((c) => enc(c.code)).join(',');
  const [cl, at] = await Promise.all([
    lireTout(`affiliation_clics?code=in.(${liste})&select=code,n`, 'code.asc,jour.asc'),
    lireTout(`affiliation_attributions?lien_code=in.(${liste})&select=lien_code`, 'owner.asc'),
  ]);
  return chiffresParCode(codes, cl.ok ? cl.lignes : null, at.ok ? at.lignes : null);
}

// Les UTM et le premier lien, UNE fois par compte (« ignore-duplicates » : le premier gagne).
export async function rangerAttribution(u, corps, maintenant = Date.now()) {
  if (!u || !UUID.test(String(u.id || ''))) return { http: 401, corps: { ok: false, raison: 'session' } };
  const d = decisionAttribution({ owner: u.id, creeLe: u.created_at, utm: corps && corps.utm, lien: corps && corps.lien, maintenant });
  if (!d.ligne) return { http: 200, corps: { ok: true, rien: d.rien } };
  const w = await ecrire('POST', 'affiliation_attributions?on_conflict=owner', [d.ligne], 'resolution=ignore-duplicates,return=minimal');
  if (!w.ok) return ABSENT.test(w.texte) ? { http: 200, corps: { ok: true, rien: 'sans-072' } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
  return { http: 200, corps: { ok: true } };
}
// Un clic sur un lien `?p=CODE` (un nombre par code et par jour ; aucun identifiant).
export async function compterClic(brut, maintenant = Date.now()) {
  const code = codePropre(brut);
  if (!code) return { http: 400, corps: { ok: false } };
  const jour = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(maintenant));
  const r = await resoudreCode(code);
  if (!r.ok) return { http: 503, corps: { ok: false } };
  if (r.inconnu) return { http: 200, corps: { ok: true, compte: false } };
  const w = await ecrire('POST', 'rpc/affiliation_clic', { p_code: code, p_jour: jour });
  return { http: 200, corps: { ok: true, compte: !!w.ok } };
}

// Le rôle d'un compte connecté : 'proprietaire' · 'delegue' · null. `proprio` = l'identifiant du propriétaire (lu par
// l'appelant) ; undefined ⇒ pas su.
export async function roleDe(u, proprio) {
  if (!u || !UUID.test(String(u.id || ''))) return null;
  if (proprio === undefined) return undefined;
  if (proprio && String(proprio) === String(u.id)) return 'proprietaire';
  const r = await lireT(`affiliation_delegues?owner=eq.${enc(u.id)}&revoque_le=is.null&select=owner&limit=1`);
  if (!r.ok) return r.absent ? null : undefined;
  return r.lignes.length ? 'delegue' : null;
}
export async function journaliser(acteur, role, action, cible = null) {
  return (await ecrire('POST', 'affiliation_journal', [{ acteur, role, action, cible: cible == null ? null : String(cible).slice(0, 80) }])).ok;
}

// Les comptes VRM (e-mail, date) pour nommer les PARRAINS dans le tableau de Julien. Map owner → { email } ou null.
async function comptesVrm() {
  if (!service()) return null;
  const out = new Map();
  try {
    for (let page = 1; page <= 20; page++) {
      const r = await fetchAvecDelai(`${SUPABASE_URL()}/auth/v1/admin/users?page=${page}&per_page=1000`, { headers: sbCle(service()) });
      if (!r.ok) return null;
      const j = await r.json().catch(() => null);
      const us = j && Array.isArray(j.users) ? j.users : null;
      if (!us) return null;
      for (const x of us) if (x && x.id) out.set(String(x.id), { email: x.email || null, nom: (x.user_metadata && (x.user_metadata.prenom || x.user_metadata.name)) || null, creeLe: x.created_at || null });
      if (us.length < 1000) break;
    }
    return out;
  } catch (_) { return null; }
}
export async function donneesTableau() {
  const [partenaires, pFilleuls, commissions, pVersements, codesParrain, parrainages, gains, rVersements, abos, alias, clics, pClics, comptes] = await Promise.all([
    lireTout('partenaires?id=not.is.null&select=id,code,nom,contact,type,pause_le,acces_compte,connect_compte,connect_pret', 'id.asc'),
    lireTout('partenaire_filleuls?filleul=not.is.null&select=filleul,partenaire,inscrit', 'filleul.asc'),
    lireTout('partenaire_commissions?facture=not.is.null&select=partenaire,filleul,mois,montant_centimes,facture_centimes,rembourse_centimes,paye_le,due_le,annulee_le,annulee_raison', 'facture.asc'),
    lireTout('partenaire_versements?partenaire=not.is.null&select=partenaire,mois,montant_centimes,verse_le', 'id.asc'),
    lireTout('parrainage_codes?owner=not.is.null&select=owner,code', 'code.asc'),
    lireTout('parrainages?filleul=not.is.null&select=filleul,parrain,inscrit,refus', 'filleul.asc'),
    lireTout('parrainage_gains?facture=not.is.null&select=parrain,filleul,mois,montant_centimes,facture_centimes,rembourse_centimes,paye_le,due_le,annulee_le,annulee_raison,credite_le,credit_centimes', 'facture.asc'),
    lireTout('parrainage_versements?parrain=not.is.null&select=parrain,montant_centimes,verse_le', 'id.asc'),
    lireTout('abonnements?owner=not.is.null&statut=in.(active,trialing,past_due)&select=owner', 'owner.asc'),
    lireTout('affiliation_codes?code=not.is.null&select=code,sorte,cible,canal,principal', 'code.asc'),
    lireTout('affiliation_clics?code=not.is.null&select=code,jour,n', 'code.asc,jour.asc'),
    lireTout('partenaire_clics?partenaire=not.is.null&select=partenaire,jour,n', 'partenaire.asc,jour.asc'),
    comptesVrm(),
  ]);
  // Le taux propre à chaque lien (072) : lu à part (colonne absente avant la 072 ⇒ taux commun).
  const taux = await lireTout('partenaires?id=not.is.null&select=id,pourcentage', 'id.asc');
  const ps = liste(partenaires);
  if (ps && taux.ok) { const t = new Map(taux.lignes.map((x) => [String(x.id), x.pourcentage])); for (const p of ps) p.pourcentage = t.get(String(p.id)) ?? null; }
  return {
    partenaires: partenaires.absent ? [] : ps, pFilleuls: pFilleuls.absent ? [] : liste(pFilleuls), commissions: commissions.absent ? [] : liste(commissions),
    pVersements: pVersements.absent ? [] : liste(pVersements), codesParrain: codesParrain.absent ? [] : liste(codesParrain), parrainages: parrainages.absent ? [] : liste(parrainages),
    gains: gains.absent ? [] : liste(gains), rVersements: rVersements.absent ? [] : liste(rVersements),
    actifs: abos.ok ? new Set(abos.lignes.map((x) => String(x.owner))) : null,
    alias: alias.absent ? [] : liste(alias), clics: clics.absent ? null : liste(clics), pClics: pClics.absent ? null : liste(pClics), comptes,
    installe: { v072: !alias.absent, v043: !partenaires.absent, v049: !gains.absent },
  };
}
// La fiche d'un parrain ou d'un créateur : la même ligne que le tableau, plus ses mois (inscrits, payants, commissions),
// ses codes et ses sous-codes avec leurs chiffres séparés. Des NOMBRES sur ses filleuls, jamais qui.
export function ficheDepuis(d, { sorte, id, maintenant = Date.now() }) {
  const t = tableauDepuis(d, { q: '', maintenant });
  const toutes = tableauDepuis(d, { q: ' ', maintenant });   // q non vide ⇒ aucune ligne filtrée par « sans filleul »
  const s = sorte === 'parrain' ? 'parrain' : 'partenaire';
  const ligne = [...t.lignes, ...toutes.lignes].find((l) => (s === 'parrain' ? l.sorte === 'parrain' : l.sorte !== 'parrain') && l.id === String(id));
  if (!ligne) return null;
  const mois = new Map();
  const mm = (k) => { if (!mois.has(k)) mois.set(k, { mois: k, inscrits: 0, payants: new Set(), commissionsCentimes: 0, annulees: 0 }); return mois.get(k); };
  const inscrits = s === 'parrain' ? (d.parrainages || []).filter((p) => p && String(p.parrain) === String(id) && !p.refus) : (d.pFilleuls || []).filter((f) => f && String(f.partenaire) === String(id));
  for (const f of inscrits) { const k = moisParis(Date.parse(f.inscrit)); if (k) mm(k).inscrits++; }
  const coms = s === 'parrain' ? (d.gains || []).filter((g) => g && String(g.parrain) === String(id)) : (d.commissions || []).filter((c) => c && String(c.partenaire) === String(id));
  for (const c of coms) { if (!RE_MOIS.test(String(c.mois || ''))) continue; const x = mm(c.mois); if (c.annulee_le) x.annulees++; else { x.payants.add(String(c.filleul)); x.commissionsCentimes += commissionNette(c); } }
  // Les sous-codes : inscrits venus par chacun (attributions), clics.
  const codes = (d.alias || []).filter((a) => a && a.sorte === s && String(a.cible) === String(id));
  const parCode = codes.map((a) => ({ code: a.code, canal: a.canal || null, principal: !!a.principal,
    clics: Array.isArray(d.clics) ? d.clics.filter((c) => c && String(c.code) === String(a.code)).reduce((x, c) => x + (Number(c.n) || 0), 0) : null,
    inscrits: Array.isArray(d.attributions) ? d.attributions.filter((x) => x && x.lien_code === a.code).length : null }));
  return { ligne, mois: [...mois.values()].sort((a, b) => b.mois.localeCompare(a.mois)).map((x) => ({ mois: x.mois, inscrits: x.inscrits, payants: x.payants.size, commissionsCentimes: x.commissionsCentimes, annulees: x.annulees })), codes: parCode };
}

// Les candidatures : la liste (Julien, délégué) et l'écriture (page publique).
export async function deposerCandidature(corps, maintenant = Date.now()) {
  const c = candidaturePropre(corps, maintenant);
  if (!c.ok) return { http: c.raison === 'robot' ? 200 : 400, corps: c.raison === 'robot' ? { ok: true } : { ok: false, raison: c.raison } };   // un robot croit avoir réussi
  const n = await lireT(`affiliation_candidatures?jour=eq.${enc(c.ligne.jour)}&select=id&limit=${CANDIDATURES_JOUR_MAX + 1}`);
  if (!n.ok) return n.absent ? { http: 409, corps: { ok: false, raison: 'sans-072' } } : { http: 503, corps: { ok: false, raison: 'pas-su' } };
  if (n.lignes.length >= CANDIDATURES_JOUR_MAX) return { http: 429, corps: { ok: false, raison: 'plus-tard' } };
  const w = await ecrire('POST', 'affiliation_candidatures', [c.ligne], 'return=minimal');
  if (w.status === 409 || /23505/.test(w.texte)) return { http: 429, corps: { ok: false, raison: 'deja-aujourdhui' } };
  return w.ok ? { http: 200, corps: { ok: true } } : { http: 503, corps: { ok: false, raison: 'ecriture' } };
}
export async function listeCandidatures() {
  const r = await lireT('affiliation_candidatures?id=not.is.null&select=id,nom,email,reseaux,audience,langue,etat,cree,traite_le,partenaire&order=cree.desc&limit=500');
  return r.ok ? r.lignes : r.absent ? [] : null;
}
export async function candidature(id) {
  if (!UUID.test(String(id || ''))) return { ok: true, c: null };
  const r = await lireT(`affiliation_candidatures?id=eq.${enc(id)}&select=id,nom,email,reseaux,audience,langue,etat&limit=1`);
  return r.ok ? { ok: true, c: r.lignes[0] || null } : { ok: false };
}
export async function marquerCandidature(id, etat, par, partenaire = null) {
  const w = await ecrire('PATCH', `affiliation_candidatures?id=eq.${enc(id)}&etat=eq.nouvelle`, { etat, traite_le: new Date().toISOString(), traite_par: par, partenaire }, 'return=representation');
  return w.ok && Array.isArray(w.json) && w.json.length === 1;
}
export async function invitationDelegue(email) {
  const comptes = await comptesVrm();
  if (!comptes) return { ok: false };
  const e = String(email || '').trim().toLowerCase();
  for (const [id, c] of comptes) if (String(c.email || '').toLowerCase() === e) return { ok: true, owner: id };
  return { ok: true, owner: null };
}
export async function poserDelegue(owner, revoquer = false) {
  if (revoquer) { const w = await ecrire('PATCH', `affiliation_delegues?owner=eq.${enc(owner)}&revoque_le=is.null`, { revoque_le: new Date().toISOString() }, 'return=representation'); return w.ok; }
  const w = await ecrire('POST', 'affiliation_delegues?on_conflict=owner', [{ owner, ajoute_le: new Date().toISOString(), revoque_le: null }], 'resolution=merge-duplicates,return=minimal');
  return w.ok;
}
export async function lireDelegues() {
  const r = await lireT('affiliation_delegues?owner=not.is.null&select=owner,ajoute_le,revoque_le&limit=100');
  return r.ok ? r.lignes : r.absent ? [] : null;
}
export async function lireJournal() {
  const r = await lireT('affiliation_journal?id=not.is.null&select=acteur,role,action,cible,le&order=le.desc&limit=200');
  return r.ok ? r.lignes : r.absent ? [] : null;
}
export async function lireAttributions() {
  const r = await lireTout('affiliation_attributions?owner=not.is.null&select=owner,utm_source,utm_campaign,lien_sorte,lien_code', 'owner.asc');
  return r.ok ? r.lignes : r.absent ? [] : null;
}
export { lireT as _lireT, ecrire as _ecrire };

// ── LES VIREMENTS DU MOIS (pur) : qui payer, combien, avec quelle référence ──
// `createurs` : la liste de Julien (`listeAdmin`) — [{ id, code, nom, type, acces_compte, chiffres: { mois: [{ mois, resteCentimes }] } }] ;
// `parrains` : `listeAVerser` — [{ parrain, centimes, pret, reference, nom, email }] ; `ibans` : Map bénéficiaire → { pays, fin4 }.
// Un créateur : le solde de tous ses mois (un remboursement après versement se déduit), payé à partir du seuil.
export function virementsDuMois({ createurs = [], parrains = [], ibans = new Map(), seuilCentimes = REGLAGES_AFFILIATION.seuilVersementCentimes, mois }) {
  const out = [];
  for (const p of createurs) {
    if (!p || typePartenaire(p) === 'interne') continue;
    const ms = (p.chiffres && Array.isArray(p.chiffres.mois) ? p.chiffres.mois : []).filter((m) => m && RE_MOIS.test(String(m.mois)) && Number.isInteger(m.resteCentimes) && m.resteCentimes !== 0);
    const net = ms.reduce((x, m) => x + m.resteCentimes, 0);
    const b = `pt-${String(p.id).toLowerCase()}`;
    const ib = ibans.get(b) || null;
    out.push({ sorte: 'createur', id: String(p.id), beneficiaire: b, nom: p.nom || p.code, code: p.code, centimes: net, pret: net >= seuilCentimes,
      aReprendre: net < 0 ? -net : 0, reference: `VRM C-${String(p.code).slice(0, 10)}-${String(mois || '').replace('-', '')}`,
      iban: ib && ib.fin4 ? { masque: `${ib.pays || '••'}•• •••• ${ib.fin4}` } : null, mois: ms.filter((m) => m.resteCentimes > 0).map((m) => m.mois) });
  }
  for (const x of parrains) {
    if (!x || !x.parrain) continue;
    const b = `pr-${String(x.parrain).toLowerCase()}`;
    const ib = ibans.get(b) || null;
    out.push({ sorte: 'parrain', id: String(x.parrain), beneficiaire: b, nom: x.nom || null, code: null, centimes: Number(x.centimes) || 0, pret: !!x.pret, aReprendre: 0,
      reference: x.reference || null, iban: ib && ib.fin4 ? { masque: `${ib.pays || '••'}•• •••• ${ib.fin4}` } : null, mois: [] });
  }
  const aPayer = out.filter((l) => l.pret);
  return { seuilCentimes, aPayer, sousSeuil: out.filter((l) => !l.pret && l.centimes > 0), aReprendre: out.filter((l) => l.aReprendre > 0),
    totalCentimes: aPayer.reduce((t, l) => t + l.centimes, 0), sansIban: aPayer.filter((l) => !l.iban).length };
}
// La répartition d'un « Payé » créateur sur ses mois (les plus anciens d'abord), jamais plus que le reste de chaque mois.
export function repartirPaye(moisRestes = [], centimes) {
  let reste = Number(centimes);
  const out = [];
  for (const m of [...moisRestes].filter((x) => x && x.resteCentimes > 0).sort((a, b) => String(a.mois).localeCompare(String(b.mois)))) {
    if (reste <= 0) break;
    const c = Math.min(reste, m.resteCentimes);
    out.push({ mois: m.mois, centimes: c }); reste -= c;
  }
  return reste === 0 ? out : null;
}
export function csvVirements(v, mois) {
  const tete = ['Mois', 'Bénéficiaire', 'Sorte', 'Code', 'Montant (€)', 'Référence du virement', 'IBAN (4 derniers)', 'Mention'];
  const l = [tete.join(';')];
  for (const x of v.aPayer) l.push([mois, champ(x.nom), x.sorte === 'createur' ? 'Créateur' : 'Parrain', champ(x.code || ''), euros(x.centimes), champ(x.reference || ''), champ(x.iban ? x.iban.masque : 'à demander'), x.sorte === 'createur' ? 'Gains à déclarer par le créateur' : ''].join(';'));
  return '\ufeff' + l.join('\r\n') + '\r\n';
}
