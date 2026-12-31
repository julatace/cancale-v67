import { egalBorne } from './poseEgale.js';
// (31 déc., v19-vitesse) UNE RELECTURE QUI RAMÈNE LA MÊME CHOSE N'EST PAS UNE NOUVELLE LISTE. Mesuré (sonde _causes-rendus) : à l'ouverture
// d'Achats, les ventes gardées sont relues ; chaque ligne est refaite (`{ ...o, _acc }`), la liste prend une identité neuve et 83 calculs
// repartent dans CHAQUE moteur monté pour le même résultat. Ici chaque ligne au contenu identique garde son objet d'avant ; toutes les
// mêmes, dans le même ordre ⇒ la liste d'avant ; tout l'état pareil ⇒ aucun rendu. Une ligne comparée par `egalBorne` : au moindre doute
// (valeur cachée, trop grosse), elle est « différente » et la neuve passe. Jamais une ligne rapprochée d'une AUTRE : le même rang seulement,
// sinon la même `transaction_id`.
const cleDe = (o) => (o && typeof o === 'object' && o.transaction_id != null ? String(o.transaction_id) : null);
export function garderIdentites(avant, apres) {
  if (Object.is(avant, apres) || !avant || !apres || typeof avant !== 'object' || typeof apres !== 'object') return apres;
  try { if (globalThis.__vrmSansPoseEgale) return apres; } catch (_) {}
  if (Array.isArray(avant) && Array.isArray(apres)) {
    if (Object.getPrototypeOf(apres) !== Array.prototype || Object.keys(apres).length !== apres.length) return apres;   // une liste qui porte autre chose que ses lignes : telle quelle
    let parCle = null, gardees = 0;
    const l = apres.map((x, i) => {
      let y = avant[i]; const k = cleDe(x);
      if (k != null && cleDe(y) !== k) { if (!parCle) { parCle = new Map(); for (const a of avant) { const c = cleDe(a); if (c != null && !parCle.has(c)) parCle.set(c, a); } } y = parCle.get(k); }
      if (y !== undefined && egalBorne(y, x)) { gardees++; return y; }
      return x; });
    if (!gardees && apres.length) return apres;
    return gardees === apres.length && avant.length === apres.length && l.every((x, i) => Object.is(x, avant[i])) ? avant : l;
  }
  if (Array.isArray(avant) || Array.isArray(apres)) return apres;
  if (Array.isArray(avant.items) && Array.isArray(apres.items)) {
    const items = garderIdentites(avant.items, apres.items); const v = items === apres.items ? apres : { ...apres, items };
    const k = Object.keys(v);
    return items === avant.items && k.length === Object.keys(avant).length && k.every((c) => Object.prototype.hasOwnProperty.call(avant, c) && egalBorne(avant[c], v[c])) ? avant : v;
  }
  return apres;
}

