// La porte du banc « publications » : le compte `window.__OUVERT` est ouvert dans un onglet, les autres non.
export const agirMaintenant = (site, compte) => (String(compte) === String(window.__OUVERT) ? { ok: true } : { ok: false, raison: 'onglet' });
