// (13 déc., constats 28 et 29) CET APPAREIL PEUT-IL RECEVOIR UNE EXTENSION DE NAVIGATEUR ?
// iPhone, iPad, Android, ou un écran tactile sans souris ⇒ non : y proposer « Installer VRM Kops » (un zip d'extension
// Chrome) ou une rangée qui n'ouvre que le panneau de l'extension, c'est promettre un geste impossible.
// « Pas su » (pas de fenêtre, pas de navigator) ⇒ false : on ne cache rien sur une supposition.
// Une extension qui RÉPOND ici (Orion sur iPhone) se teste à part (`vmrExtPresent`) : elle gagne toujours.
export function appareilSansExtension(win = (typeof window !== 'undefined' ? window : null)) {
  try {
    if (!win || !win.navigator) return false;
    const ua = String(win.navigator.userAgent || '');
    if (/iP(hone|ad|od)|Android/.test(ua)) return true;
    if (win.navigator.platform === 'MacIntel' && Number(win.navigator.maxTouchPoints) > 1) return true;   // iPad « ordinateur »
    return !!(win.matchMedia && win.matchMedia('(hover: none) and (pointer: coarse)').matches);
  } catch (_) { return false; }
}
