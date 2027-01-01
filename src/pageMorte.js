// ══════════════════════════════════════════════════════════════════════════════
//  LA PAGE TUÉE SE COMPTE (31 déc. 2026, écran blanc de Julien)
// ══════════════════════════════════════════════════════════════════════════════
// Quand iOS vide la page d'une app posée sur l'écran d'accueil, aucun JavaScript ne s'exécute : ni erreur, ni requête, rien au journal.
// La page laisse donc un témoin sur l'appareil : elle écrit « visible » tant qu'elle est à l'écran, « cachée » quand l'app passe derrière,
// « propre » quand elle se ferme ou se recharge. Au démarrage suivant, un témoin resté « visible » veut dire : coupée SOUS SES YEUX. Une
// page coupée en arrière-plan est la vie normale d'iOS : elle n'est comptée que si un sélecteur de photos était ouvert au même moment.
// Seulement l'app INSTALLÉE (une seule fenêtre : deux onglets se marcheraient dessus). Contenu : l'écran, la durée, le nombre d'éléments
// et de photos affichées, l'appareil photo ouvert ou non. Jamais un titre, un pseudo, une adresse.
export const CLE_VIVANTE = 'vrm_page_vivante';
const UN_JOUR = 86400000, FICHIER_MS = 10 * 60000;
export const MESSAGE_MORTE = 'Page fermée par le système';

// La règle, pure : le témoin d'avant ⇒ { quand, detail } si la page est morte sous ses yeux, sinon null.
export function pageMorte(x, maintenant = Date.now()) {
  if (!x || typeof x !== 'object' || !(Number(x.at) > 0) || maintenant - x.at > UN_JOUR || x.at > maintenant + 60000) return null;
  const alEcran = x.etat === 'visible', enPhoto = x.etat === 'cachee' && Number(x.fichier) > 0 && x.at - x.fichier < FICHIER_MS;
  if (!alEcran && !enPhoto) return null;
  const n = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.round(Number(v))) : 0);
  const ecran = String(x.ecran || '').replace(/[^a-z0-9_:.-]/gi, '').slice(0, 40);
  return { ecran, detail: `ouverte ${n((x.at - x.debut) / 1000)} s · ${n(x.elements)} éléments · ${n(x.photos)} photos · ${x.camera ? 'caméra VRM ouverte' : enPhoto || x.fichier ? 'sélecteur de photos ouvert' : 'sans appareil photo'}` };
}

export function suivrePage({ installee, ecran, noter, win = window, doc = document, stock = window.localStorage, battement = 15000 }) {
  if (!installee) return () => {};
  let avant = null; try { avant = JSON.parse(stock.getItem(CLE_VIVANTE) || 'null'); } catch (_) { avant = null; }
  const m = pageMorte(avant);
  if (m) { try { const e = new Error(MESSAGE_MORTE); e.stack = MESSAGE_MORTE + '\n' + m.detail; noter(e, { origine: 'page-morte', ecran: m.ecran, silencieux: true }); } catch (_) {} }
  const debut = Date.now(); let fichier = 0, fini = false;
  const ecrire = (etat) => {
    try { stock.setItem(CLE_VIVANTE, JSON.stringify({ etat, at: Date.now(), debut, ecran: ecran() || '', fichier, camera: !!doc.querySelector('video[autoplay]'),
      elements: doc.getElementsByTagName('*').length, photos: doc.images.length })); } catch (_) {}
  };
  const voir = () => { if (!fini) ecrire(doc.visibilityState === 'hidden' ? 'cachee' : 'visible'); };
  const partir = () => ecrire('propre');
  const revenir = () => voir();
  const choix = (e) => { const t = e.target; if (t && t.matches && t.matches('input[type="file"]')) { fichier = Date.now(); voir(); } };
  const choisi = (e) => { const t = e.target; if (t && t.matches && t.matches('input[type="file"]')) { fichier = 0; voir(); } };
  voir();
  const t = win.setInterval(voir, battement);
  doc.addEventListener('visibilitychange', voir); win.addEventListener('pagehide', partir); win.addEventListener('pageshow', revenir);
  doc.addEventListener('click', choix, true); doc.addEventListener('change', choisi, true); doc.addEventListener('cancel', choisi, true);
  return () => { fini = true; win.clearInterval(t); doc.removeEventListener('visibilitychange', voir); win.removeEventListener('pagehide', partir); win.removeEventListener('pageshow', revenir);
    doc.removeEventListener('click', choix, true); doc.removeEventListener('change', choisi, true); doc.removeEventListener('cancel', choisi, true); };
}
