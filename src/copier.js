// (20 déc., Julien : « remets Copier ») COPIER UN TEXTE : le presse-papiers du navigateur, sinon (refusé, page pas sûre,
// vieux Safari) une zone de texte cachée et `execCommand('copy')`. Rend true si l'un des deux a marché ; rien n'est envoyé ailleurs.
// (21 déc., scanner-colis) Sorti de src/natif/Guichet.jsx : le scanner s'en sert aussi (« Copier » le n° d'un colis inconnu).
export async function copierCode(texte) {
  const t = String(texte || '');
  if (!t) return false;
  try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(t); return true; } } catch (_) { /* repli ci-dessous */ }
  try {
    const z = document.createElement('textarea'); z.value = t; z.setAttribute('readonly', ''); z.style.position = 'fixed'; z.style.opacity = '0'; z.style.top = '0';
    document.body.appendChild(z); z.select(); const ok = document.execCommand('copy'); z.remove(); return !!ok;
  } catch (_) { return false; }
}
