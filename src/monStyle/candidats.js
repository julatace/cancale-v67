// « MON STYLE » — SES EXEMPLES, DÉJÀ LUS (30 déc. 2026, lot creation-parfaite). Rien à coller : ses annonces Vinted que
// l'extension a déjà lues (titre, marque, taille, état ; la description de la page, `vinted_item_details`). Les meilleures
// d'abord (les plus mises en favori, puis les plus longues). Une lecture ratée rend null (pas su), jamais [] ni un exemple inventé.
// `deps` : { load, fetchVintedListings, lireFichesPage } (src/App.jsx les passe ; le banc sert les siens).
const s = (v) => String(v == null ? '' : v).trim();
export async function candidatsDeSesAnnonces(deps, { max = 24 } = {}) {
  if (!deps || typeof deps.fetchVintedListings !== 'function' || typeof deps.lireFichesPage !== 'function') return null;
  const comptes = (Array.isArray(deps.load && deps.load('vinted_accounts', [])) ? deps.load('vinted_accounts', []) : []).filter((a) => a && a.vinted_user_id).slice(0, 8);
  if (!comptes.length) return [];
  const lus = await Promise.all(comptes.map((a) => deps.fetchVintedListings(a).catch(() => null)));
  if (lus.every((l) => !l || l.ok === false)) return null;
  const vus = new Set(), items = [];
  for (const l of lus) for (const it of [...((l && l.items) || []), ...((l && l.vendusDressing) || [])]) {
    const id = s(it && it.id); if (!/^\d{3,20}$/.test(id) || vus.has(id) || !s(it.title)) continue; vus.add(id); items.push(it);
  }
  items.sort((a, b) => (Number(b.favourites) || 0) - (Number(a.favourites) || 0));
  const choisis = items.slice(0, max * 2);
  const pages = await deps.lireFichesPage(choisis.map((it) => it.id));
  if (pages == null) return null;
  return choisis.map((it) => { const p = pages[String(it.id)]; const d = p && typeof p === 'object' ? s(p.description) : '';
    return { id: String(it.id), titre: s(it.title), description: d, source: 'annonce', favoris: Number.isFinite(it.favourites) ? it.favourites : null, photo: it.photo || '',
      faits: { marque: s(it.brand), taille: s(it.size), etat: s(it.condition) } }; })
    .filter((x) => x.description.length >= 15)
    .sort((a, b) => ((Number(b.favoris) || 0) - (Number(a.favoris) || 0)) || (b.description.length - a.description.length))
    .slice(0, max);
}
