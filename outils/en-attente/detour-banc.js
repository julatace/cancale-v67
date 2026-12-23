// (23 déc., article-pilote) Le détourage du banc : la VRAIE interface (src/enAttente/detourParcours.js), un rendu INVENTÉ — la photo
// posée sur un fond blanc par un canevas (le modèle local n'est pas servi au banc). ?detourko=1 : chaque photo échoue (dit, original gardé).
export async function reglageDetourage() { return { fond: { type: 'couleur', couleur: '#FFFFFF' } }; }
export async function detourerPhoto(img) {
  if (new URLSearchParams(location.search).get('detourko') === '1') return { ok: false, raison: 'banc' };
  const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = img; });
  const c = document.createElement('canvas'); c.width = 120; c.height = 150; const g = c.getContext('2d');
  g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 20, 25, 80, 100);
  return { ok: true, img: c.toDataURL('image/jpeg', 0.8), modele: 'banc' };
}
