// ════════════════════════════════════════════════════════════════════════════
//  UNE ADRESSE QUE LA PAGE A LE DROIT DE LIRE (24 nov., bugs-terrain)
//  La politique de sécurité du contenu (`connect-src` de vercel.json) ne laisse
//  `fetch` lire que ces origines. Une photo Leboncoin (img.leboncoin.fr) lue par
//  `fetch` est REFUSÉE par le navigateur : rien n'est jamais lu, et chaque essai
//  est noté comme un plantage (« CSP connect-src ← https://img.leboncoin.fr »,
//  journal des plantages du 22 nov., écran Annonces). Les lecteurs de photos
//  « génériques » (visuels réseaux, fiche de préparation, dossier de litige)
//  demandent donc d'abord ici : pas permis ⇒ `null` tout de suite (la fiche part
//  sans photo, comme avant), sans requête refusée.
//  ⚠️ Cette liste RECOPIE vercel.json : scripts/audit-lecture-csp.cjs exige
//  qu'elles soient égales (une origine ajoutée là-bas s'ajoute ici).
// ════════════════════════════════════════════════════════════════════════════
export const CONNECT_SRC = [
  'https://lgonxzrzjcqthjtbdpzo.supabase.co',
  'wss://lgonxzrzjcqthjtbdpzo.supabase.co',
  'https://tiles.openfreemap.org',
  'https://cdn.jsdelivr.net',
  'https://*.vinted.net',
  'https://api-adresse.data.gouv.fr',
  'https://nominatim.openstreetmap.org',
];

const origineDeLaPage = () => { try { return window.location.origin; } catch (_) { return ''; } };

export function lisibleParLaPage(u, page = origineDeLaPage()) {
  const s = String(u || '');
  if (!s) return false;
  if (/^(data:|blob:)/i.test(s)) return true;
  let url;
  try { url = new URL(s, page || undefined); } catch (_) { return false; }
  if (page && url.origin === page) return true;
  for (const regle of CONNECT_SRC) {
    const m = /^([a-z]+):\/\/(\*\.)?([^/]+)$/i.exec(regle);
    if (!m || `${m[1]}:` !== url.protocol) continue;
    const hote = url.hostname.toLowerCase(), base = m[3].toLowerCase();
    if (m[2] ? hote.endsWith('.' + base) : hote === base) return true;
  }
  return false;
}

// ════════════════════════════════════════════════════════════════════════════
//  (12 déc., audit de prod) LA GARDE POSÉE SUR `fetch` LUI-MÊME
//  Le journal des plantages gardait encore des refus après les gardes du 24 nov. et du 17 nov. :
//  « CSP connect-src ← https://img.leboncoin.fr » (10 déc., Ma journée), « … images.vestiairecollective.com »
//  (4 déc., Annonces), « … p.vintedgo.com » (25 nov., Achats), « … avisageng-colis-webexternal.pickup-services.com »
//  (5 déc., Achats). La pile ne nomme que le chunk qui note le plantage : le lecteur fautif n'est pas identifiable
//  depuis le journal, et plusieurs lecteurs génériques reçoivent une adresse venue des données (photo d'annonce
//  Leboncoin/Vestiaire, QR d'un transporteur dans un e-mail : FicheDepuisPhoto, Atelier, enAttente/photos,
//  FactureAchat…). Aucune de ces lectures n'est VOULUE : la page n'a pas le droit de lire ces hôtes (les QR passent
//  par le service worker, `/hl-qr`, les photos par l'extension). Plutôt que d'élargir `connect-src`, la page ne
//  DEMANDE plus rien hors de sa politique : `fetch` rend tout de suite la même erreur que le navigateur
//  (`TypeError`), sans requête ni violation. Rien d'autre ne change : une adresse permise part telle quelle.
//  ⚠️ La liste est CONNECT_SRC ci-dessus (égale à vercel.json, scripts/audit-lecture-csp.cjs) : une origine ajoutée
//  à la politique s'ajoute ici et passe la garde.
// ════════════════════════════════════════════════════════════════════════════
export function poserGardeConnexion(win = (typeof window !== 'undefined' ? window : null)) {
  if (!win || typeof win.fetch !== 'function' || win.fetch.__vrmGardeConnexion) return false;
  const natif = win.fetch;
  const garde = function fetch(entree, init) {
    let u = '';
    try { u = typeof entree === 'string' ? entree : (entree && typeof entree.url === 'string' ? entree.url : String(entree || '')); } catch (_) { u = ''; }
    let page = '';
    try { page = win.location && win.location.origin ? String(win.location.origin) : ''; } catch (_) { page = ''; }
    if (u && page && page !== 'null' && !lisibleParLaPage(u, page)) {
      let origine = u;
      try { origine = new URL(u, page).origin; } catch (_) {}
      return Promise.reject(new TypeError(`connect-src : ${origine} hors de la politique de la page (rien demandé)`));
    }
    return natif.apply(win, arguments);
  };
  garde.__vrmGardeConnexion = true;
  try { win.fetch = garde; } catch (_) { return false; }
  return true;
}
