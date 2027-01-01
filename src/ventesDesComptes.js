// (29 déc., capture de Julien : « Dernières ventes » montrait des ventes d'il y a trois semaines, « je veux les vraies dernières ventes »)
// LES VENTES VINTED DE TOUS LES COMPTES, une par transaction (la première lue gagne), et les comptes dont la lecture a ÉCHOUÉ.
// ⚠️ UNE LECTURE RATÉE N'EFFACE RIEN (CLAUDE.md §5, « lire-fusionner-réécrire ») : avant, un compte dont la relecture échouait (base
// lente, ligne de 2 000 ventes) SORTAIT de la liste — ses ventes du jour disparaissaient de « Vendu » et de « Dernières ventes », qui
// montraient alors les ventes plus anciennes des AUTRES comptes comme les plus récentes. Désormais la dernière lecture RÉUSSIE de ce
// compte (`memoire`, uid → ventes, tenue par l'appelant) reste ; le compte reste NOMMÉ dans `ko` (le total le dit « pas relu »).
export function ventesDesComptes(liste, memoire = null) {
  const toutes = []; let lues = false; const vus = new Set();
  for (const { a, sold } of (Array.isArray(liste) ? liste : [])) {
    const uid = String((a && a.vinted_user_id) || '');
    let items = null;
    if (sold && sold.ok && Array.isArray(sold.items)) { items = sold.items; if (memoire && uid) memoire[uid] = sold.items; }
    else if (memoire && uid && Array.isArray(memoire[uid])) items = memoire[uid];
    if (!items) continue;
    lues = true;
    for (const o of items) { const id = String(o.transaction_id != null ? o.transaction_id : o.id); if (vus.has(id)) continue; vus.add(id); toutes.push({ ...o, _acc: a }); }
  }
  return { toutes, lues, ko: (Array.isArray(liste) ? liste : []).filter((p) => !(p.sold && p.sold.ok)).map((p) => String(p.a.vinted_user_id)) };
}
