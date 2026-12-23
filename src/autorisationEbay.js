// (23 déc., train 17) L'AUTORISATION eBay DE L'EXTENSION — l'extension s'installe sans droit sur eBay
// (`optional_host_permissions`, background.js <autorisation-ebay-regle>). Les gestes eBay que l'app lance par l'extension
// (« Préparer sur eBay », l'étiquette déjà payée) demandent d'abord SON autorisation, une fois, dans une carte de
// l'extension (Chrome n'accepte la demande que là, dans SON toucher). Trois états, jamais deux :
//   'ok' (autorisée, ou extension d'avant 5.783 qui l'avait au manifeste) · 'absente' (l'extension le DIT) · 'pas-su'.
export const CODE_AUTORISATION_EBAY = 'autorisation-ebay';
export function etatAutorisationEbay({ sait, etat }) {
  if (sait === 'retard') return 'ok';          // une extension d'avant 5.783 a les droits eBay au manifeste
  if (sait !== 'ok') return 'pas-su';
  const v = etat && etat.autorisations ? etat.autorisations.ebay : undefined;
  return v === true ? 'ok' : v === false ? 'absente' : 'pas-su';
}
// Le geste « Autoriser eBay » : l'extension ouvre SA carte ; rien d'autre ne part.
export async function demanderAutorisationEbay(vmrCmd) {
  let r = null;
  try { r = await vmrCmd({ cmd: 'autoriserEbay' }, 8000); } catch (_) { r = null; }
  return r && r.accepte === true ? (r.etape === 'deja' ? 'deja' : 'ouvert') : 'muette';
}
