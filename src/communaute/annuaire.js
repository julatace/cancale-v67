// ── L'ANNUAIRE DES GROUPES : les règles pures de l'écran (26 déc.). La BASE décide tout (brouillon 081) ; ici, dire et prévenir.
import { libelleMois } from './accompagnement.js';
export const SORTES = ['accompagnement', 'formation'];
// Le lien que le créateur colle : https, un vrai domaine, rien d'autre. Rend { ok, vide, url, domaine, partenaire }.
const REMUNERE = /[?&](ref|aff|affiliate|affiliate_id|via|partner|parrain|referral|fpr|tap_a)=/i;
export function lireLien(brut) {
  const t = String(brut || '').trim();
  if (!t) return { ok: true, vide: true, url: '', domaine: '', partenaire: false };
  try {
    const u = new URL(t);
    const ok = u.protocol === 'https:' && !u.username && !u.password && !u.port && /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(u.hostname) && t.length <= 300 && !/[\s<>"'\\]/.test(t);
    return { ok, vide: false, url: ok ? t : '', domaine: u.hostname.replace(/^www\./, ''), partenaire: ok && REMUNERE.test(t) };
  } catch (_) { return { ok: false, vide: false, url: '', domaine: '', partenaire: false }; }
}
// La somme rendue par la base ⇒ ce que l'écran dessine. `null` : rien à montrer (« pas assez de membres »), jamais 0.
export function lireSomme(s, membres) {
  if (!s || s.assez !== true || !Array.isArray(s.mois)) return null;
  const nb = (v) => (Number.isFinite(Number(v)) && v !== null ? Number(v) : null);
  return { portee: s.portee, ventes: nb(s.ventes), ca: nb(s.ca) === null ? null : nb(s.ca) / 100, comptes: nb(s.comptes), sur: nb(membres), caches: nb(s.caches) || 0,
    cles: s.mois.map((m) => String(m[0])), points: s.mois.map((m) => ({ cle: String(m[0]), v: nb(m[1]) })), titreMois: (k) => libelleMois(k) };
}
// Une image choisie, recadrée au centre et réduite ICI (jamais l'original de 12 Mo) : JPEG, taille fixe.
export async function recadrer(fichier, largeur, hauteur) {
  if (!fichier || !/^image\/(jpeg|png|webp|heic|heif|gif)$/i.test(fichier.type || '')) return null;
  const url = URL.createObjectURL(fichier);
  try {
    const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    const r = Math.max(largeur / img.naturalWidth, hauteur / img.naturalHeight), w = img.naturalWidth * r, h = img.naturalHeight * r;
    if (!Number.isFinite(r)) return null;
    const cv = document.createElement('canvas'); cv.width = largeur; cv.height = hauteur;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, largeur, hauteur); g.drawImage(img, (largeur - w) / 2, (hauteur - h) / 2, w, h);
    return cv.toDataURL('image/jpeg', 0.84);
  } catch (_) { return null; } finally { URL.revokeObjectURL(url); }
}
