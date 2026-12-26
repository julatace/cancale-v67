// (26 déc., Julien : « plus de fonctionnalités pour retrait ») ENVOYER UN RETRAIT À UN PROCHE, et LE TRAJET : les deux gestes qui sortent de VRM, sur SON
// toucher seulement. Le partage est celui du téléphone (il choisit à qui) ; sans lui, le texte est copié. Aucun lien public, aucun serveur.
import { texteEnvoi, ordreTrajet, urlTrajet } from './gestesRetrait.js';
import { copierCode } from '../copier.js';
import { tr } from '../i18n/index.js';

async function imageQr(src) {
  if (!src) return null;
  try { const r = await Promise.race([fetch(src), new Promise((_, n) => setTimeout(() => n(new Error('lent')), 1500))]); if (!r.ok) return null; const b = await r.blob(); return /^image\//.test(b.type) ? new File([b], 'qr-retrait.png', { type: b.type }) : null; } catch (_) { return null; }
}
// Rend 'partage' | 'copie' | 'annule' | 'echec'. L'image du QR part avec le texte quand le téléphone sait partager un fichier.
export async function envoyerRetrait({ nom = '', adresse = '', horaires = '', colis = [] } = {}) {
  const texte = texteEnvoi({ nom, adresse, horaires, colis }, { code: tr('retraits.b.code'), jusqua: tr('gr.jusqua') });
  if (!texte) return 'echec';
  const partage = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  if (partage) {
    const files = typeof navigator.canShare === 'function' ? (await Promise.all((colis || []).slice(0, 6).map((c) => imageQr(c.qr)))).filter(Boolean) : [];
    try { await navigator.share(files.length && navigator.canShare({ files }) ? { text: texte, files } : { text: texte }); return 'partage'; }
    catch (e) { if (e && e.name === 'AbortError') return 'annule'; }
  }
  return (await copierCode(texte)) ? 'copie' : 'echec';
}

// SA position, demandée au toucher ; gardée 5 minutes en mémoire, jamais rangée ni envoyée. Refusée ou muette ⇒ null.
let POS = { at: 0, p: null };
export const positionConnue = () => (Date.now() - POS.at < 300000 ? POS.p : null);
export function maPosition() {
  if (positionConnue()) return Promise.resolve(POS.p);
  if (typeof navigator === 'undefined' || !navigator.geolocation) return Promise.resolve(null);
  return new Promise((ok) => { let fini = false; const f = (p) => { if (fini) return; fini = true; if (p) POS = { at: Date.now(), p }; ok(p); };
    setTimeout(() => f(null), 7000);
    try { navigator.geolocation.getCurrentPosition((g) => f({ lat: g.coords.latitude, lon: g.coords.longitude }), () => f(null), { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 }); } catch (_) { f(null); } });
}
// Tous les points à la suite, l'ordre le plus court. La fenêtre s'ouvre AU TOUCHER (sinon le téléphone la bloque), l'adresse arrive ensuite.
export async function ouvrirTrajet(points) {
  let w = null; try { w = window.open('', '_blank'); } catch (_) { w = null; }
  const url = urlTrajet(ordreTrajet(points, await maPosition()));
  if (!url) { try { if (w) w.close(); } catch (_) {} return ''; }
  if (w) { try { w.opener = null; w.location.href = url; return url; } catch (_) {} }
  window.location.href = url; return url;
}
