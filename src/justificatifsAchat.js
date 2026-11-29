// ════════════════════════════════════════════════════════════════════════════
//  LES JUSTIFICATIFS D'ACHAT DU MOIS, EN UN PDF (29 nov., lot achats-plus — retenu le 11 oct. « récap comptable »)
//  Julien : un fichier par mois réunissant les reçus d'achat, depuis Argent. Module PUR (aucune lecture, aucune écriture) :
//  l'écran lit les achats et les reçus, ce module les range et dessine le PDF (pdf-lib passé ou chargé à la demande).
//
//  MESURÉ (lecture seule, 29 nov.) : les reçus d'achat Vinted sont des E-MAILS (`email_achat_*`, texte, montant payé,
//  aucun PDF joint) ; octobre 78 reçus sur 94 achats, novembre 59 sur 60 ; août et septembre : aucun (avant la boîte).
//
//  RÈGLES (CLAUDE.md §5) :
//   · un achat est relié à SON reçu par SON n° de transaction SEULEMENT (`indexRecusParTransaction`, api/_lib/recu-achat.js)
//     — jamais par titre, jamais par montant ;
//   · un achat annulé ou remboursé (`transaction_user_status` = failed) n'est pas un achat du mois ;
//   · la couverture est DITE : « N reçus sur M achats du mois », chaque achat sans reçu NOMMÉ (date · titre · n°) ;
//   · chaque page dit QUI achète et qu'elle n'est PAS la facture de Vinted (Vinted n'en émet pas entre particuliers) ;
//   · « pas su » n'est jamais « rien » : achats pas lus ⇒ `null` (l'écran ne propose rien) ;
//   · lecture seule : rien n'est écrit, nulle part.
// ════════════════════════════════════════════════════════════════════════════
import { indexRecusParTransaction } from '../api/_lib/recu-achat.js';

const str = (v) => (v == null ? '' : String(v)).trim();
const ESTIME_STATUT_ECHEC = /^failed$/i;

// 'AAAA-MM' du jour de l'achat, à l'heure de Paris (le mois d'un achat fait à 23 h 30 le 31 ne glisse pas au mois suivant).
export function moisDe(dateIso) {
  const t = Date.parse(str(dateIso));
  if (!Number.isFinite(t)) return '';
  try {
    const p = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit' }).formatToParts(new Date(t));
    const y = (p.find((x) => x.type === 'year') || {}).value, m = (p.find((x) => x.type === 'month') || {}).value;
    return y && m ? `${y}-${m}` : '';
  } catch (_) { return new Date(t).toISOString().slice(0, 7); }
}
const MOIS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const libelleMois = (ym) => { const m = /^(\d{4})-(\d{2})$/.exec(str(ym)); return m ? `${MOIS_FR[Number(m[2]) - 1]} ${m[1]}` : str(ym); };

// Les mois proposés : ceux qui ont au moins un achat (du plus récent au plus ancien). `achats` pas lus ⇒ null.
export function moisAvecAchats(achats) {
  if (!Array.isArray(achats)) return null;
  const s = new Set();
  for (const o of achats) { if (!o || o.transaction_id == null || ESTIME_STATUT_ECHEC.test(str(o.transaction_user_status))) continue; const m = moisDe(o.date); if (m) s.add(m); }
  return [...s].sort().reverse();
}

// Le mois : ses achats (Vinted, non annulés), chacun avec SON reçu par SON n° ; la couverture.
// `achats` : les commandes d'achat lues (`buysBase`) · `recus` : les reçus lus (`recusAchatDe`, avec `transaction`).
// Rend null (pas su) ou { ym, lignes: [{ o, tx, recu }], n, m, manque: [{ tx, titre, date }] }.
export function justificatifsDuMois({ achats, recus, ym }) {
  if (!Array.isArray(achats) || !Array.isArray(recus)) return null;
  const idx = indexRecusParTransaction(recus);
  const lignes = [], vus = new Set();
  for (const o of achats) {
    if (!o || o.transaction_id == null) continue;
    const tx = str(o.transaction_id);
    if (!/^\d{6,}$/.test(tx) || vus.has(tx)) continue;
    if (ESTIME_STATUT_ECHEC.test(str(o.transaction_user_status))) continue;
    if (moisDe(o.date) !== ym) continue;
    vus.add(tx);
    lignes.push({ o, tx, recu: (idx && idx.get(tx)) || null });
  }
  lignes.sort((a, b) => (Date.parse(a.o.date) || 0) - (Date.parse(b.o.date) || 0) || (a.tx < b.tx ? -1 : 1));
  const manque = lignes.filter((l) => !l.recu).map((l) => ({ tx: l.tx, titre: str(l.o.title), date: str(l.o.date) }));
  return { ym, lignes, n: lignes.length - manque.length, m: lignes.length, manque };
}

const euros = (c) => (c == null ? '—' : `${(c / 100).toFixed(2).replace('.', ',')} €`);
const centimesDe = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
const dateFr = (iso) => { const t = Date.parse(str(iso)); if (!Number.isFinite(t)) return '—'; try { return new Date(t).toLocaleDateString('fr-FR', { timeZone: 'Europe/Paris', day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (_) { return '—'; } };

// LE PDF. `j` = justificatifsDuMois(...) ; `acheteur` = { nom, adresse, siret } (l'entité des Factures, jamais devinée) ;
// `ventiler(texte)` = la ventilation du reçu (src/App.jsx `ventilationRecuAchat` : { trouve, paye, lignes:[{libelle, centimes}] }) ;
// `compteDe(o)` = le nom du compte acheteur ; `etabliLe` = la date du jour (texte). Rend des octets (Uint8Array).
export async function pdfJustificatifsMois(j, { acheteur = null, ventiler = null, compteDe = null, etabliLe = '', PDFLib = null } = {}) {
  const PL = PDFLib || await import('pdf-lib');
  const { PDFDocument, StandardFonts, rgb } = PL;
  const doc = await PDFDocument.create();
  doc.setTitle(`Justificatifs d'achat — ${libelleMois(j.ym)}`);
  if (acheteur && acheteur.nom) doc.setAuthor(acheteur.nom);
  const f = await doc.embedFont(StandardFonts.Helvetica), fb = await doc.embedFont(StandardFonts.HelveticaBold);
  const ENCRE = rgb(0.11, 0.11, 0.12), GRIS = rgb(0.42, 0.42, 0.45), FILET = rgb(0.86, 0.86, 0.88);
  const W = 595.28, H = 841.89, M = 48;
  const dessinable = (ch) => { try { f.encodeText(ch); return true; } catch (_) { return false; } };
  const propre = (s) => { let o = ''; for (const ch of String(s == null ? '' : s).replace(/[‘’]/g, "'").replace(/[   ]/g, ' ').replace(/[−—–]/g, '-').replace(/[\r\n\t]+/g, ' ')) o += dessinable(ch) ? ch : (dessinable(ch.normalize('NFD')[0]) ? ch.normalize('NFD')[0] : ''); return o; };
  let page = null, y = 0;
  const borne = (s, font, t, max) => { let x = propre(s); if (font.widthOfTextAtSize(x, t) <= max) return x; while (x.length > 1 && font.widthOfTextAtSize(x + '...', t) > max) x = x.slice(0, -1); return x + '...'; };
  const txt = (s, x, yy, { font = f, t = 10, c = ENCRE, droite = false, max = W - 2 * M } = {}) => { const v = borne(s, font, t, max); page.drawText(v, { x: droite ? x - font.widthOfTextAtSize(v, t) : x, y: yy, size: t, font, color: c }); };
  const coupe = (s, t, max) => { const mots = propre(s).split(' '); const r = []; let c = ''; for (const m of mots) { const e = c ? c + ' ' + m : m; if (f.widthOfTextAtSize(e, t) > max && c) { r.push(c); c = m; } else c = e; } if (c) r.push(c); return r; };
  const filet = (yy) => page.drawLine({ start: { x: M, y: yy }, end: { x: W - M, y: yy }, thickness: 0.5, color: FILET });
  const enTete = () => {
    page = doc.addPage([W, H]); y = H - M;
    txt(acheteur && acheteur.nom ? acheteur.nom : 'Acheteur : à compléter dans Argent > Factures', M, y, { font: fb, t: 11, c: acheteur && acheteur.nom ? ENCRE : GRIS });
    const adr = [acheteur && acheteur.adresse, acheteur && acheteur.siret ? 'SIRET ' + acheteur.siret : ''].filter(Boolean).join(' · ');
    if (adr) txt(adr, M, y - 13, { t: 8.5, c: GRIS });
    y -= 36;
  };
  const NOTE_PAS_FACTURE = "Récapitulatif établi par VRM d'après la commande Vinted et le reçu de paiement reçu par e-mail. Ce n'est pas une facture émise par Vinted (Vinted n'en émet pas pour un achat entre particuliers).";
  const notes = (yy) => { let ny = yy; for (const n of ['Achat de seconde main à un particulier : pas de TVA déductible.', NOTE_PAS_FACTURE, `Établi le ${etabliLe}.`]) { for (const l of coupe(n, 8, W - 2 * M)) { txt(l, M, ny, { t: 8, c: GRIS }); ny -= 11; } ny -= 3; } };

  // 1. LA COUVERTURE.
  enTete();
  txt(`Justificatifs d'achat — ${libelleMois(j.ym)}`, M, y, { font: fb, t: 18 }); y -= 22;
  txt(`${j.n} reçu${j.n > 1 ? 's' : ''} sur ${j.m} achat${j.m > 1 ? 's' : ''} du mois`, M, y, { font: fb, t: 12 }); y -= 18;
  let total = 0, connus = 0;
  for (const l of j.lignes) { const v = ventiler && l.recu ? ventiler(l.recu.texte) : null; const c = v && v.paye != null ? v.paye : centimesDe(l.o.price && l.o.price.amount); if (c != null) { total += c; connus++; } }
  txt(`Total payé : ${connus === j.m ? '' : 'au moins '}${euros(connus ? total : null)}${connus === j.m ? '' : ` (montant connu pour ${connus} achat${connus > 1 ? 's' : ''} sur ${j.m})`}`, M, y, { t: 10 }); y -= 22;
  if (j.manque.length) {
    txt('Sans reçu relié (par son n° de transaction)', M, y, { font: fb, t: 11 }); y -= 15;
    for (const x of j.manque) { if (y < M + 80) { notes(M + 40); enTete(); } txt(`· ${dateFr(x.date)} · ${x.titre || '—'} · n° ${x.tx}`, M, y, { t: 9 }); y -= 13; }
    y -= 8;
  }
  txt('Une page par achat, dans l’ordre des dates.', M, y, { t: 9, c: GRIS });
  notes(M + 40);

  // 2. UNE PAGE PAR ACHAT.
  for (const l of j.lignes) {
    enTete();
    txt("Reçu d'achat", M, y, { font: fb, t: 18 }); y -= 22;
    for (const t of coupe(str(l.o.title) || '—', 12, W - 2 * M).slice(0, 2)) { txt(t, M, y, { t: 12 }); y -= 16; }
    y -= 6; filet(y); y -= 18;
    const v = ventiler && l.recu ? ventiler(l.recu.texte) : null;
    const paye = v && v.paye != null ? v.paye : centimesDe(l.o.price && l.o.price.amount);
    const ligne = (k, val, fort = false) => { txt(k, M, y, { t: 9, c: GRIS }); txt(val, M + 170, y, { t: fort ? 13 : 10, font: fort ? fb : f, max: W - 2 * M - 170 }); y -= fort ? 22 : 17; };
    ligne("Date d'achat", dateFr(l.o.date));
    ligne('N° de transaction Vinted', l.tx);
    ligne('Vendeur', str(l.o.user_login) || str(l.o.seller) || '—');
    ligne('Compte acheteur', (compteDe && compteDe(l.o)) || '—');
    ligne('Montant payé (TTC)', euros(paye), true);
    if (v && v.trouve && Array.isArray(v.lignes) && v.lignes.length) {
      y -= 4; txt('Détail du reçu Vinted', M, y, { font: fb, t: 10 }); y -= 15;
      for (const x of v.lignes.slice(0, 12)) { txt(x.libelle, M + 8, y, { t: 9, max: 330 }); txt(euros(x.centimes), W - M, y, { t: 9, droite: true }); y -= 13; }
    }
    y -= 8;
    txt(l.recu ? `Source : reçu de paiement Vinted reçu par e-mail le ${dateFr(l.recu.receivedAt)}, relié par son n° de transaction.` : 'Source : la commande Vinted (aucun reçu de paiement relié à ce n° de transaction).', M, y, { t: 8.5, c: GRIS }); y -= 18;
    notes(M + 40);
  }
  return new Uint8Array(await doc.save());
}

export const nomFichierJustificatifs = (ym) => `Justificatifs-achat-${str(ym)}.pdf`;
