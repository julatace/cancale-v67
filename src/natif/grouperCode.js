// Le code de retrait en morceaux lisibles au guichet — module PUR et léger (2 déc., main-vert : sorti de
// src/natif/RetraitsPoints.jsx pour que src/LienAide.jsx, dans le morceau App, ne tire plus tout l'écran des retraits).
// « 978216 » ⇒ ['978', '216'] ; « 1234 » ⇒ ['12', '34'] ; un code long (lettres) par 4. Affichage seulement : le texte du
// code reste entier dans le DOM (les morceaux sont des <code> collés : <code> garde sa chasse fixe sous la règle de police globale), rien n'est changé à ce qu'on tape au guichet.
export function grouperCode(code) {
  const c = String(code || '');
  if (!c) return [];
  if (/\s/.test(c)) return c.split(/\s+/).filter(Boolean);
  const pas = c.length > 7 ? 4 : c.length === 4 ? 2 : 3;
  const out = [];
  for (let i = 0; i < c.length; i += pas) out.push(c.slice(i, i + pas));
  if (out.length > 1 && out[out.length - 1].length === 1) { const d = out.pop(); out[out.length - 1] += d; }
  return out;
}

// (21 déc., conseils de design : « découper les longs numéros en groupes de 4 ») Un n° de suivi en groupes de 4, de gauche à
// droite. Affichage seulement (le n° entier reste dans le DOM, `data-*`).
export function grouperSuivi(suivi) {
  const c = String(suivi || '').replace(/\s+/g, '');
  const out = [];
  for (let i = 0; i < c.length; i += 4) out.push(c.slice(i, i + 4));
  return out;
}
