// ─────────────────────────────────────────────────────────────────
// (24 déc., train app 7) LES MOTS DE « UN ARTICLE DORT », DANS LA LANGUE DU COMPTE (fr, en, es, it, de).
// Sortis de src/articleDort.js (la règle reste là) : la notification part du serveur (api/_lib/dort-notif.js), dans la langue
// du vendeur (`langueDuVendeur`) — jamais du français dans une autre langue. Pur : aucune lecture, aucune écriture.
// Tenu par scripts/audit-article-dort.cjs (les mots en français, l'anglais exécuté).
// ─────────────────────────────────────────────────────────────────
const L = ['fr', 'en', 'es', 'it', 'de'];
const lg = (l) => (L.includes(l) ? l : 'fr');
const euros = (c, l) => {
  const v = (c / 100).toFixed(c % 100 ? 2 : 0);
  return l === 'en' ? `€${v}` : `${v.replace('.', ',')} €`;
};
const M = {
  fr: { baisser: (s, p) => `Baisser à ${s}${p ? ` (plancher ${p})` : ''}`, favoris: 'Une offre aux favoris d’abord', remettre: 'Le remettre en vente d’abord', republier: 'Le republier d’abord',
    un: 'Un article dort', n: (k) => `${k} articles dorment`, agir: 'Touche pour agir.', autres: (k) => `et ${k} autre${k > 1 ? 's' : ''}` },
  en: { baisser: (s, p) => `Lower to ${s}${p ? ` (floor ${p})` : ''}`, favoris: 'An offer to favourites first', remettre: 'Relist it first', republier: 'Repost it first',
    un: 'An item is sleeping', n: (k) => `${k} items are sleeping`, agir: 'Tap to act.', autres: (k) => `and ${k} other${k > 1 ? 's' : ''}` },
  es: { baisser: (s, p) => `Bajar a ${s}${p ? ` (mínimo ${p})` : ''}`, favoris: 'Primero una oferta a los favoritos', remettre: 'Primero volver a ponerlo a la venta', republier: 'Primero volver a publicarlo',
    un: 'Un artículo está dormido', n: (k) => `${k} artículos están dormidos`, agir: 'Toca para actuar.', autres: (k) => `y ${k} más` },
  it: { baisser: (s, p) => `Abbassa a ${s}${p ? ` (minimo ${p})` : ''}`, favoris: 'Prima un’offerta ai preferiti', remettre: 'Prima rimettilo in vendita', republier: 'Prima ripubblicalo',
    un: 'Un articolo dorme', n: (k) => `${k} articoli dormono`, agir: 'Tocca per agire.', autres: (k) => `e ${k} ${k > 1 ? 'altri' : 'altro'}` },
  de: { baisser: (s, p) => `Senken auf ${s}${p ? ` (Untergrenze ${p})` : ''}`, favoris: 'Zuerst ein Angebot an die Favoriten', remettre: 'Zuerst neu einstellen', republier: 'Zuerst neu veröffentlichen',
    un: 'Ein Artikel schläft', n: (k) => `${k} Artikel schlafen`, agir: 'Tippe, um zu handeln.', autres: (k) => `und ${k} weitere${k > 1 ? '' : 'r'}` },
};
export function phraseVerdict(e, langue = 'fr') {
  if (!e) return '';
  const l = lg(langue), T = M[l];
  if (e.verdict === 'baisser') return T.baisser(euros(e.suggC, l), e.plancherC ? euros(e.plancherC, l) : '');
  if (e.verdict === 'favoris') return T.favoris;
  return e.site === 'ebay' ? T.remettre : T.republier;
}
const nomSite = (s) => (s === 'ebay' ? 'eBay' : 'Vinted');
export function texteDort(neuves, langue = 'fr') {
  const l = lg(langue), T = M[l];
  const liste = Array.isArray(neuves) ? neuves.filter(Boolean) : [];
  if (!liste.length) return null;
  const e = liste[0];
  const qui = `${e.num ? `N°${e.num} · ` : ''}${nomSite(e.site)}`;
  if (liste.length === 1) return { title: T.un, body: `${qui} · ${phraseVerdict(e, l)}. ${T.agir}` };
  return { title: T.n(liste.length), body: `${qui} · ${phraseVerdict(e, l)} · ${T.autres(liste.length - 1)}.` };
}
