// ── LA BOÎTE DE RÉCEPTION DES E-MAILS (5 nov., demande de Julien) ──────────
// « Une vraie boîte de réception, des filtres (par compte, ventes, achats,
// codes de retrait…) ». UNE règle (§11) : à quelle rubrique appartient un email
// rangé par la route email-inbound (ligne `email_reception_*`). Le serveur la
// traduit en filtre PostgREST (`filtreBoite`) ; l'écran (src/BoiteEmails.jsx)
// lit la même fonction (`rubriqueEmail`) pour l'étiquette de chaque ligne.
// `scripts/audit-boite-emails.cjs` vérifie que les deux disent la même chose.
//
// Mesuré le 5 nov. (lecture seule, sa base) : 883 lignes `email_reception_*`,
// `type` présent sur toutes ; `resume` sur 413 (classées depuis le 31 oct.) ;
// le code de retrait vit dans `resume.code` (45 lignes). Une ligne d'avant le
// résumé n'a pas de code lu : elle est dans « Colis », jamais dans « Codes »
// (« pas su » ≠ « oui »).
//
// Les rubriques NE SE DEVINENT PAS au texte : seul le `type` posé au
// classement (et le code LU) décide. « Codes de retrait » est une partie de
// « Colis » (un code est un colis à retirer) ; « Autres » est tout le reste.

export const RUBRIQUES_BOITE = [
  { id: '', mot: 'Tout' },
  { id: 'ventes', mot: 'Ventes' },
  { id: 'achats', mot: 'Achats' },
  { id: 'codes', mot: 'Codes de retrait' },
  { id: 'colis', mot: 'Colis' },
  // (6 nov., v36) Les offres reçues ont leur rubrique (le `type` posé au classement) :
  // 98 des 940 e-mails mesurés le 5 nov., noyées jusque-là dans « Autres ».
  { id: 'offres', mot: 'Offres' },
  { id: 'autres', mot: 'Autres' },
];
const TYPES = {
  // (29 déc., revue e-mails #2 #10) + les ventes et achats Leboncoin / eBay / Vestiaire lus sans gabarit : ils tombaient dans « Autres ».
  ventes: ['vente', 'finalisation', 'vente-vestiaire', 'vente-site'],
  achats: ['achat', 'achat-site', 'achat-a-verifier'],
  colis: ['suivi', 'bordereau'],
  offres: ['offre'],
};
const PRINCIPAUX = [...TYPES.ventes, ...TYPES.achats, ...TYPES.colis, ...TYPES.offres];
const aUnCode = (resume) => !!(resume && typeof resume === 'object' && !Array.isArray(resume) && typeof resume.code === 'string' && resume.code.trim());

// La rubrique PRINCIPALE d'un email (une seule, pour l'étiquette de la ligne).
export function rubriqueEmail(e) {
  const t = String((e && e.type) || '');
  if (t === 'suivi' && aUnCode(e && e.resume)) return 'codes';
  if (TYPES.ventes.includes(t)) return 'ventes';
  if (TYPES.achats.includes(t)) return 'achats';
  if (TYPES.colis.includes(t)) return 'colis';
  if (TYPES.offres.includes(t)) return 'offres';
  return 'autres';
}
// Un email est-il montré sous ce filtre ? (« Colis » montre aussi les codes.)
export function dansRubrique(e, rubrique) {
  if (!rubrique) return true;
  const r = rubriqueEmail(e);
  if (rubrique === 'colis') return r === 'colis' || r === 'codes';
  return r === rubrique;
}
// Le même filtre, en PostgREST, sur la ligne `email_reception_*`. Une rubrique
// inconnue ⇒ '' (aucun filtre : le serveur la refuse avant, voir l'appelant).
export function filtreBoite(rubrique) {
  const liste = (l) => l.map((t) => encodeURIComponent(t)).join(',');
  switch (rubrique) {
    case 'ventes': return `data->>type=in.(${liste(TYPES.ventes)})`;
    case 'achats': return `data->>type=in.(${liste(TYPES.achats)})`;
    case 'colis': return `data->>type=in.(${liste(TYPES.colis)})`;
    case 'offres': return `data->>type=in.(${liste(TYPES.offres)})`;
    case 'codes': return 'data->>type=eq.suivi&data->resume->>code=not.is.null';
    case 'autres': return `data->>type=not.in.(${liste(PRINCIPAUX)})`;
    default: return '';
  }
}
export const rubriqueConnue = (r) => RUBRIQUES_BOITE.some((x) => x.id && x.id === r);

// ── LE TRI (26 déc., l'onglet « E-mails » de l'extension) ───────────────────
// « À retirer · Ventes · Bordereaux · Colis en route · Offres et messages ·
// Remboursements et litiges · Autres » : la même matière que ci-dessus (le `type`
// posé au classement et le résumé LU), rangée plus finement. Une règle, deux
// écritures (l'étiquette d'une ligne, le filtre PostgREST), jugées l'une par
// l'autre (scripts/audit-emails-starter.cjs). Chaque e-mail est dans UN rang.
export const RANGS_TRI = Object.freeze(['retirer', 'ventes', 'bordereaux', 'route', 'echanges', 'litiges', 'autres']);
const TYPES_ECHANGES = ['offre', 'message', 'favori'];
const TYPES_RETOUR = ['bordereau-retour', 'retour-demande'];
// Les familles posées au classement (api/email-inbound.js, api/_lib/litige-email.js) : le résumé en garde 60 caractères.
export const FAMILLES_LITIGE = Object.freeze(["litige ouvert par l'acheteur", "demande d'annulation de l'acheteur", "remboursement d'un de tes achats"]);
export function rangEmail(e) {
  const t = String((e && e.type) || '');
  const r = e && e.resume && typeof e.resume === 'object' && !Array.isArray(e.resume) ? e.resume : {};
  if (TYPES_RETOUR.includes(t)) return 'litiges';
  if (t === 'suivi') return r.st === 'retour' ? 'litiges' : r.st === 'available' && !r.sens ? 'retirer' : 'route';
  if (t === 'bordereau') return 'bordereaux';
  if (TYPES.ventes.includes(t)) return 'ventes';
  if (TYPES_ECHANGES.includes(t)) return 'echanges';
  return FAMILLES_LITIGE.includes(r.f) ? 'litiges' : 'autres';
}
export function filtreRang(rang) {
  const q = (s) => encodeURIComponent(s), liste = (l) => l.map((x) => `"${x}"`).join(',');
  const f = liste(FAMILLES_LITIGE), poses = ['suivi', 'bordereau', ...TYPES.ventes, ...TYPES_ECHANGES, ...TYPES_RETOUR];
  switch (rang) {
    case 'retirer': return 'data->>type=eq.suivi&data->resume->>st=eq.available&data->resume->>sens=is.null';
    case 'ventes': return `data->>type=in.(${TYPES.ventes.map(q).join(',')})`;
    case 'bordereaux': return 'data->>type=eq.bordereau';
    case 'route': return 'data->>type=eq.suivi&or=' + q('(data->resume->>st.is.null,data->resume->>st.not.in.(available,retour),and(data->resume->>st.eq.available,data->resume->>sens.not.is.null))');
    case 'echanges': return `data->>type=in.(${TYPES_ECHANGES.map(q).join(',')})`;
    case 'litiges': return 'or=' + q(`(data->>type.in.(${TYPES_RETOUR.join(',')}),and(data->>type.eq.suivi,data->resume->>st.eq.retour),and(data->>type.not.in.(${poses.join(',')}),data->resume->>f.in.(${f})))`);
    case 'autres': return `data->>type=not.in.(${poses.map(q).join(',')})&or=` + q(`(data->resume->>f.is.null,data->resume->>f.not.in.(${f}))`);
    default: return '';
  }
}

// ── LES PIÈCES JOINTES ───────────────────────────────────────────────────────
// Au classement, la ligne de suivi garde la LISTE des pièces jointes (nom,
// type, poids) — jamais leur contenu (le PDF d'un bordereau vit dans SA ligne
// `email_bord_*`). Borné : 10 pièces, 120 caractères de nom.
export const PIECES_MAX = 10;
export function listePieces(attachments) {
  if (!Array.isArray(attachments)) return [];
  return attachments.slice(0, PIECES_MAX).map((a) => {
    const nom = String((a && (a.filename || a.name)) || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 120) || 'sans nom';
    const type = String((a && (a.contentType || a.type)) || '').trim().slice(0, 60);
    const b64 = a && typeof a.contentB64 === 'string' ? a.contentB64 : (a && typeof a.content === 'string' ? a.content : '');
    const o = b64 ? Math.floor(b64.replace(/=+$/, '').length * 3 / 4) : null;
    return o == null ? { n: nom, t: type } : { n: nom, t: type, o };
  });
}
