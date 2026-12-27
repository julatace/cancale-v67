// ════════════════════════════════════════════════════════════════════════════
//  LES GESTES DU RETRAIT (26 déc. 2026) — module PUR (exécuté par scripts/audit-gestes-retrait.cjs, avec mutations).
//  Julien : « plus beau et plus de fonctionnalités pour retrait ». Ici les règles ; les boutons vivent dans « ⋯ », la carte et le comptoir.
//   · LE TRAJET : tous les points à la suite, dans l'ordre le plus court à vol d'oiseau (exact jusqu'à 7 points placés, au plus proche ensuite),
//     depuis SA position s'il l'a donnée à ce toucher. Un point sans position sûre passe à la fin, avec son adresse LUE. Google Maps : la forme
//     documentée (`waypoints`) ; un seul point garde « Itinéraire ». La position ne quitte pas l'appareil : l'adresse ne la porte pas.
//   · ENVOYER À QUELQU'UN : le texte de CE qui est lu (point, adresse, code, dernier jour). Jamais un lien public, jamais envoyé sans son geste.
//   · LE TRI : dernier jour (défaut), plus proche, plus récent. Ce qui n'est pas su passe après, sans changer d'ordre.
// ════════════════════════════════════════════════════════════════════════════
const num = (v) => (v == null || v === '' ? NaN : Number(v));
export const place = (p) => !!p && Number.isFinite(num(p.lat)) && Number.isFinite(num(p.lon));
const RAD = Math.PI / 180;
// À vol d'oiseau, en km ; une position manque ⇒ null (jamais 0).
export function distanceKm(a, b) {
  if (!place(a) || !place(b)) return null;
  const dy = (num(b.lat) - num(a.lat)) * RAD, dx = (num(b.lon) - num(a.lon)) * RAD;
  const h = Math.sin(dy / 2) ** 2 + Math.cos(num(a.lat) * RAD) * Math.cos(num(b.lat) * RAD) * Math.sin(dx / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
export function ordreTrajet(points, depart = null) {
  const P = (points || []).filter(place), sans = (points || []).filter((p) => !place(p)), d0 = place(depart) ? depart : null;
  if (P.length < 2) return [...P, ...sans];
  if (P.length <= 7) {
    let mieux = null, long = Infinity;
    const aller = (fait, reste, km) => {
      if (km >= long) return;
      if (!reste.length) { mieux = fait; long = km; return; }
      const la = fait.length ? fait[fait.length - 1] : d0;
      for (const p of reste) aller([...fait, p], reste.filter((x) => x !== p), km + (la ? distanceKm(la, p) : 0));
    };
    aller([], P, 0);
    return [...mieux, ...sans];
  }
  const reste = [...P], out = []; let la = d0 || reste[0];
  while (reste.length) { let k = 0; for (let i = 1; i < reste.length; i++) if (distanceKm(la, reste[i]) < distanceKm(la, reste[k])) k = i; la = reste.splice(k, 1)[0]; out.push(la); }
  return [...out, ...sans];
}
export const ETAPES_MAX = 9;   // la limite de Google Maps (`waypoints`)
const cible = (p) => String(p.adresse || '').trim() ? [p.nom, p.adresse].map((x) => String(x || '').trim()).filter(Boolean).join(', ') : place(p) ? `${num(p.lat)},${num(p.lon)}` : '';
export function urlTrajet(ordre) {
  const c = (ordre || []).map(cible).filter(Boolean).slice(0, ETAPES_MAX + 1);
  if (!c.length) return '';
  const fin = c[c.length - 1], par = c.slice(0, -1);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fin)}${par.length ? `&waypoints=${encodeURIComponent(par.join('|'))}` : ''}`;
}
// Les lignes à envoyer. `mots` : { code, jusqua } dans la langue affichée. Rien de lu ⇒ la ligne n'y est pas.
export function texteEnvoi({ nom = '', adresse = '', horaires = '', colis = [] } = {}, mots = {}) {
  const t = (v) => String(v == null ? '' : v).trim();
  const L = [nom, adresse, horaires].map(t).filter(Boolean);
  for (const c of colis || []) { const l = [t(c.titre), t(c.code) ? `${mots.code || 'Code'} ${t(c.code)}` : '', t(c.limite) ? `${mots.jusqua || ''} ${t(c.limite)}`.trim() : ''].filter(Boolean); if (l.length) L.push('', l.join(' · ')); }
  return L.join('\n').trim();
}
export const TRIS_RETRAIT = ['limite', 'proche', 'recent'];
// groupes : [{ jours, km, arriveeMs }] (null = pas su) ; tri stable.
export function trierRetraits(groupes, tri = 'limite') {
  const v = (g) => (tri === 'proche' ? g.km : tri === 'recent' ? (g.arriveeMs == null ? null : -g.arriveeMs) : g.jours);
  return (groupes || []).map((g, i) => [g, i]).sort((a, b) => { const x = v(a[0]), y = v(b[0]); return (x == null ? 1 : 0) - (y == null ? 1 : 0) || (x == null ? 0 : x - y) || a[1] - b[1]; }).map((x) => x[0]);
}
// Les colis d'UN point : la date limite la plus proche d'abord, une date pas sue en dernier (tri stable).
export const parLimite = (items, limiteDe) => (items || []).map((x, i) => [x, i, String((limiteDe && limiteDe(x)) || '')]).sort((a, b) => (a[2] ? 0 : 1) - (b[2] ? 0 : 1) || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0) || a[1] - b[1]).map((x) => x[0]);
// Le colis suivant à montrer au comptoir : le premier pas encore retiré APRÈS celui-ci, sinon le premier d'avant ; aucun ⇒ -1.
export function suivantAuComptoir(faits, i) { const n = (faits || []).length; for (let k = 1; k < n; k++) { const j = (i + k) % n; if (!faits[j]) return j; } return -1; }

// L'ANNEAU D'UN COLIS (26 déc., Julien : « le rond qui progresse par rapport à la date limite de retrait ») : la part ÉCOULÉE entre l'arrivée lue et la
// date limite lue. Le dernier jour, il est plein. L'une des deux pas lue ⇒ null : pas d'anneau (la date seule), jamais une durée supposée.
export function partEcoulee({ debutMs, finMs, jours } = {}, maintenant = Date.now()) {
  if (debutMs == null || finMs == null || jours == null || !Number.isFinite(debutMs) || !Number.isFinite(finMs) || !(finMs > debutMs) || jours < 0) return null;
  return jours === 0 ? 1 : Math.min(1, Math.max(0, (maintenant - debutMs) / (finMs - debutMs)));
}
