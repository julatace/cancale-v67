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
  const texte = texteEnvoi({ nom, adresse, horaires, colis }, { code: tr('retraits.b.code'), jusqua: tr('gt.jusqua') });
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
// Sa dernière position, même vieille de plus de 5 minutes ({ at, p } ou null) : le tri « Le plus proche » garde son ordre pendant qu'on la redemande.
export const dernierePosition = () => (POS.p ? POS : null);
// Tous les points à la suite, l'ordre le plus court.
// (28 déc., v18) Plus jamais une page blanche : avant, un onglet vide s'ouvrait D'ABORD et cachait la question de position (posée par VRM) jusqu'à
// 7 s. Position déjà sue (ou demandée en vain il y a moins de 5 min) ⇒ le trajet s'ouvre dans le toucher. Sinon la position est cherchée DANS VRM,
// puis le trajet s'ouvre ; le navigateur le bloque ⇒ { url, bloque: true } : l'écran montre un vrai lien « Ouvrir le trajet ».
let ECHEC_POS = 0;
export const trajetImmediat = () => !!positionConnue() || Date.now() - ECHEC_POS < 300000;
const ouvrirUrlTrajet = (url) => { if (!url) return { url: '', bloque: false }; let w = null; try { w = window.open(url, '_blank'); if (w) w.opener = null; } catch (_) { /* fenêtre d'un autre site : ouverte */ } return { url, bloque: !w }; };
export async function ouvrirTrajet(points) {
  if (trajetImmediat()) return ouvrirUrlTrajet(urlTrajet(ordreTrajet(points, positionConnue())));
  const p = await maPosition(); if (!p) ECHEC_POS = Date.now();
  return ouvrirUrlTrajet(urlTrajet(ordreTrajet(points, p)));
}
