// ══════════════════════════════════════════════════════════════════════════
//  L'ÉTIQUETTE eBAY PRISE SUR eBAY, DÉPOSÉE SUR CETTE VENTE (1er déc., ebay-envoi ; docs/passation/2026-12-01-ebay-envoi.md)
//  Chargé au geste seulement (« Ajouter l'étiquette »), jamais au démarrage (budget-vitesse). Aucune API d'eBay ne rend
//  l'étiquette prépayée (§2.8 : VRM n'en achète jamais) : il la télécharge dans eBay puis la dépose ici ; SON toucher sur
//  CETTE commande relie (§5). La règle (`verdictEtiquetteDeposee`) refuse un fichier qui n'est pas un PDF, l'étiquette d'une
//  AUTRE commande (son n° lu dans le PDF) ou un n° de suivi déjà rangé sur une autre ; une étiquette déjà rangée n'est
//  jamais écrasée. Une lecture ratée de la base ⇒ rien n'est écrit. Rangée sous l'identité de l'e-mail
//  (`email_bordebay_{n° de commande}`) : « Imprimer N bordereaux » la prend comme celles reçues par e-mail.
// ══════════════════════════════════════════════════════════════════════════
import { tr } from './i18n/index.js';
import { verdictEtiquetteDeposee } from '../api/_lib/ebay-etiquette-deposee.js';

export async function deposerEtiquette(orderId, fichier, { idEtiquetteEbay, PREFIXE_ETIQUETTE_EBAY, lireBaseRelue, lireTout, SUPABASE_URL, SB_CONFLICT, sbAuth, withOwner, toast }) {
  const id = String(orderId || '').trim();
  if (!id || !fichier) return;
  let octets = null; try { octets = new Uint8Array(await fichier.arrayBuffer()); } catch (_) { octets = null; }
  const deja = await lireBaseRelue(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(idEtiquetteEbay(id))}&select=id,pdf:meta->>_pdf`);
  let autres = null; try { const le = await lireTout(`id=like.${PREFIXE_ETIQUETTE_EBAY}*&select=id,suivi:meta->>suiviPdf`, { strict: true }); autres = Array.isArray(le) ? le.map((x) => ({ orderId: String(x.id || '').slice(PREFIXE_ETIQUETTE_EBAY.length), suivi: x.suivi || '' })) : null; } catch (_) { autres = null; }
  if (!Array.isArray(deja) || !autres) { toast(tr('ebEnv.depot.pasLu')); return; }
  let texte = null, dec = null;
  if (octets && octets.length) {
    try { texte = await import('../api/_lib/texte-pdf.js').then((m) => m.texteDuPdf(octets)); } catch (_) { texte = null; }
    try { if (typeof texte === 'string') dec = await import('../api/_lib/transporteur-pdf.js').then((m) => m.decisionTexteBordereau(texte)); } catch (_) { dec = null; }
  }
  const v = verdictEtiquetteDeposee({ octets, texte, orderId: id, suiviPdf: dec && dec.s, autres, deja: deja.length > 0 });
  if (!v.ok) { toast(tr('ebEnv.depot.refus.' + v.raison)); return; }
  let b64 = ''; try { let bin = ''; for (let i = 0; i < octets.length; i += 8192) bin += String.fromCharCode.apply(null, Array.from(octets.subarray(i, i + 8192))); b64 = btoa(bin); } catch (_) { b64 = ''; }
  if (!b64) { toast(tr('ebEnv.depot.refus.vide')); return; }
  const data = { type: 'etiquette-ebay', orderId: id, source: 'deposee', verifiee: !!v.verifiee, pdfB64: b64, filename: String(fichier.name || '').slice(0, 120) || `Etiquette-eBay-${id}.pdf`,
    ...(dec ? { pdfLu: dec.etat, transporteurPdf: dec.t || '', suiviPdf: dec.s || '' } : {}), receivedAt: new Date().toISOString() };
  let ok = false;
  try { const r = await fetch(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=${SB_CONFLICT}`, { method: 'POST', headers: sbAuth({ 'Content-Type': 'application/json', Prefer: 'resolution=ignore-duplicates,return=minimal' }), body: JSON.stringify(withOwner({ id: idEtiquetteEbay(id), data })) }); ok = r.ok; } catch (_) { ok = false; }
  if (!ok) { toast(tr('ebEnv.depot.echec')); return; }
  toast(tr(v.verifiee ? 'ebEnv.depot.okVerifiee' : 'ebEnv.depot.ok'));
  try { window.dispatchEvent(new Event('vrm:ebay-maj')); } catch (_) {}
}

// Les étiquettes eBay IMPRIMÉES (par n° de commande, sur cet appareil comme les retours) : la case d'« Imprimer N
// bordereaux » ne les recoche plus d'office ; elles restent choisissables pour réimprimer. 400 au plus, les plus récentes.
export function marquerImprimes(ids, { load, save }) {
  const L = (Array.isArray(ids) ? ids : []).map((x) => String(x || '').trim()).filter(Boolean);
  if (!L.length) return;
  try { const u = { ...(load('vrm_ebay_imprimes', {}) || {}) }; const at = new Date().toISOString(); L.forEach((k) => { u[k] = at; });
    const cles = Object.keys(u).sort((a, b) => (Date.parse(u[b]) || 0) - (Date.parse(u[a]) || 0)).slice(0, 400); save('vrm_ebay_imprimes', Object.fromEntries(cles.map((k) => [k, u[k]]))); } catch (_) {}
}
