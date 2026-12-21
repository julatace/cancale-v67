// api/_lib/transporteur-relu.js
// ────────────────────────────────────────────────────────────────────────────
// (17 déc., budget-ventes) CE QUI A ÉTÉ RELU POUR UN ANCIEN BORDEREAU — sorti tel quel d'api/_lib/transporteur-anciens.js, qui le
// réexporte (même règle, un seul propriétaire). L'app (la liste des bordereaux) ne lit que ça : l'importer de transporteur-anciens
// emportait les passes de rattrapage (lecture des PDF, des textes) dans le morceau App de chaque ouverture. Pur.
// ────────────────────────────────────────────────────────────────────────────
import { formeSuiviBordereau, REGLE_NOMS_PDF } from './transporteur-bordereau.js';
import { transporteurDeForme } from './suivi-colis.js';

export const ID_BORD_TRANSPORTEURS = 'vrm_bord_transporteurs';

// L'app ET le serveur (widget, rappels, bilan) : ce qui a été relu pour un bordereau
// (son n° de transaction), SEULEMENT là où il n'a rien — un transporteur ou un n°
// déjà rangé n'est jamais remplacé. `ligne` : { parTx } (null = pas lue ⇒ rien).
export function transporteurRelu(bord, ligne) {
  if (!bord) return bord;
  const tx = String(bord.transaction || '');
  let out = bord;
  // (9 nov.) Le PDF relu (passe `passeTransporteursPdf`) : seulement là où la réception n'a rien rangé.
  const p = ligne && ligne.pdf && ligne.pdf[tx];
  if (p && typeof p === 'object') {
    // (19 déc., transporteur-juste) Une relecture faite sous une règle des noms PLUS RÉCENTE que celle de la réception
    // (`g` ≥ REGLE_NOMS_PDF, `pdfRegle` absent ou plus petit) REMPLACE la décision de la réception : un « gls » lu sur une
    // étiquette DHL (« GLS certified label ») devient « dhl » ; relue sans nom (`t: ''`), l'ancien nom faux est effacé.
    const plusRecente = Number(p.g) >= REGLE_NOMS_PDF && !(Number(bord.pdfRegle) >= REGLE_NOMS_PDF);
    if (plusRecente && typeof p.t === 'string') out = { ...out, transporteurPdf: p.t, transporteurPdfSource: 'pdf-relu' };
    else if (!bord.transporteurPdf && typeof p.t === 'string' && p.t) out = { ...out, transporteurPdf: p.t, transporteurPdfSource: 'pdf-relu' };
    if (!String(out.suivi || '').trim() && typeof p.s === 'string' && transporteurDeForme(p.s)) out = { ...out, suivi: p.s, suiviSource: 'pdf-relu' };
  }
  const e = ligne && ligne.parTx && ligne.parTx[tx];
  if (!e || typeof e !== 'object') return out;
  if (!bord.transporteur && typeof e.t === 'string' && e.t) out = { ...out, transporteur: e.t, transporteurSource: 'email-relu' };
  // (9 déc.) Toute forme que la règle du texte range (Colissimo, Chronopost, Vinted Go, Mondial Relay), plus seulement 8 chiffres.
  if (!String(out.suivi || '').trim() && !String(out.suiviPdf || '').trim() && typeof e.s === 'string' && formeSuiviBordereau(e.s)) out = { ...out, suivi: e.s, suiviSource: 'email-relu' };
  return out;
}
// La lecture légère de la ligne (aucun PDF, aucun texte) et la fusion d'une liste.
export const REQ_RELUS = `app_data?id=eq.${ID_BORD_TRANSPORTEURS}&select=parTx:data->parTx,pdf:data->pdf`;
export const ligneRelueDe = (rows) => {
  const r = Array.isArray(rows) && rows[0];
  if (!r) return null;
  const parTx = r.parTx && typeof r.parTx === 'object' ? r.parTx : null;
  const pdf = r.pdf && typeof r.pdf === 'object' ? r.pdf : null;
  return parTx || pdf ? { parTx: parTx || {}, pdf: pdf || {} } : null;
};
export const avecRelus = (bords, rows) => { const l = ligneRelueDe(rows); return Array.isArray(bords) && l ? bords.map((b) => transporteurRelu(b, l)) : bords; };
