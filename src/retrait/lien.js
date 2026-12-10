// (9 déc.) Petit exprès : importé par App.jsx (bundle de départ) pour lire le lien AVANT que l'adresse soit nettoyée.
// Le N° d'une notification « Vendue sur X » : lu UNE fois au chargement de l'app (avant que l'adresse soit nettoyée).
export const NUM_RETRAIT_LIEN = (() => {
  try {
    const p = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
    const n = p.get('cible') === 'retirerpartout' ? String(p.get('num') || '') : '';
    return /^[A-Za-z0-9+-]{1,24}$/.test(n) ? n : null;
  } catch (_) { return null; }
})();
