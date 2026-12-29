// ── src/admin/parcoursClient/etapes.js — ADMINISTRATION → « PARCOURS CLIENT » (28 déc. 2026) ──────────────────────────────────────────
// Julien : « le parcours d'un nouveau client, je veux le voir en onglet, dans l'administration, sur mon compte administrateur ».
// Les étapes d'un nouveau vendeur, de l'inscription à sa première annonce, DANS L'ORDRE où il les traverse (profil Vinted, extension
// branchée). Chaque étape se rouvre en vrai dans le cadre du bac à sable (src/modeExemple.js : stockage en mémoire, base et serveur
// répondus sur place, rien n'est écrit ni envoyé) ; la forme d'une ligne est celle du catalogue des animations (./../animations/
// catalogue.js `adresseAnimation`) : `etape` = une page du parcours, `sorte: 'app'` = la vraie app puis le vrai geste (`evt`/`onglet`),
// `sorte: 'scene'` = une scène de ../animations/Scenes.jsx.
// `etat` : ce que le banc scripts/bancs/v18-parcours-client.cjs a VU en jouant le parcours d'une traite (390 et 1512, clair et sombre) —
// 'ok', ou 'defaut' avec la clé de sa phrase (`pcl.d.<id>`). Le banc refuse qu'une étape dite 'ok' soit vue en défaut (P2), et qu'une
// étape vue manque ici (P1). `tel: true` / `ordi: true` : une page vue au téléphone seulement (« VRM sur ton écran d'accueil »,
// le Menu puis le Studio) ou à l'ordinateur seulement (le « + » d'en haut, « Préparer mes photos »).
// L'étiquetage n'est plus compté parmi les étapes (21 déc.) : il s'ouvre depuis « Tout est prêt » (« Quand tu veux »). Aucune
// donnée réelle : un compte inventé, une photo dessinée.
export const VERIFIE_LE = '2026-12-28';
export const ETAPES_CLIENT = Object.freeze([
  { id: 'vitrine', sorte: 'etape', etape: 'vitrine', etat: 'ok' },
  { id: 'inscription', sorte: 'etape', etape: 'inscription', etat: 'ok' },
  { id: 'code-email', sorte: 'scene', anim: 'code-email', etat: 'ok' },
  { id: 'robot-bienvenue', sorte: 'scene', anim: 'robot-bienvenue', etat: 'ok' },
  { id: 'parcours-sommaire', sorte: 'etape', etape: 'bienvenue', etat: 'ok' },
  { id: 'parcours-plateformes', sorte: 'etape', etape: 'plateformes', etat: 'ok' },
  { id: 'parcours-extension', sorte: 'etape', etape: 'extension', etat: 'ok' },
  { id: 'parcours-comptes', sorte: 'etape', etape: 'comptes', etat: 'ok' },
  { id: 'parcours-resultat', sorte: 'etape', etape: 'resultat', etat: 'ok' },
  { id: 'parcours-ecran', sorte: 'etape', etape: 'ecran', tel: true, etat: 'ok' },
  { id: 'parcours-pret', sorte: 'etape', etape: 'pret', etat: 'ok' },
  { id: 'parcours-etiquetage', sorte: 'etape', etape: 'etiquetage', etat: 'ok' },
  { id: 'premiers-pas', sorte: 'app', onglet: 'premierspas', voir: '[data-premiers-pas]', etat: 'ok' },
  { id: 'visite-robot', sorte: 'app', evt: 'vrm:visite-robot', voir: '[data-pps-visite]', etat: 'ok' },
  { id: 'aujourdhui', sorte: 'app', onglet: 'journee', voir: '.vrm-main h1', etat: 'ok' },
  { id: 'menu', sorte: 'app', onglet: 'menu', voir: '[data-menu-studio]', tel: true, etat: 'ok' },
  { id: 'studio', sorte: 'app', evt: 'vrm:atelier-vente', voir: '[data-atv-ecran]', tel: true, etat: 'ok' },
  { id: 'nouveau', sorte: 'app', evt: 'vrm:nouveau', voir: '[data-na-creer]', ordi: true, etat: 'ok' },
  { id: 'premiere-annonce', sorte: 'app', evt: 'vrm:preparer-photos', voir: '[data-na-sources]', ordi: true, etat: 'ok' },
]);
export const etapeClientDe = (id) => ETAPES_CLIENT.find((e) => e.id === id) || null;
// L'adresse du cadre : la même porte que les animations (bac à sable), le thème et l'appareil choisis.
export function adresseEtape(e, { appareil = 'telephone', theme = 'sombre', n = 0 } = {}) {
  const q = new URLSearchParams();
  q.set('bac', e.etape || 'bienvenue');
  if (e.etape === 'inscription') q.set('inscription', '');
  if (e.sorte === 'scene') q.set('anim', e.anim);
  else if (e.sorte === 'app') q.set('anim', 'pc-' + e.id);
  // Une étape d'un seul appareil se montre sur lui (mesuré au banc : la feuille « Nouveau » de l'ordinateur jouée en téléphone).
  const sur = e.ordi ? 'ordinateur' : e.tel ? 'telephone' : appareil;
  q.set('appareil', sur === 'ordinateur' ? 'ordinateur' : 'iphone');
  q.set('theme', theme); q.set('v', String(n));
  return '/apercu-nouveau?' + q.toString();
}
// Pour ../animations/Scenes.jsx : une étape « app » se joue comme une animation de la même sorte (`pc-<id>`).
export const commeAnimation = (id) => {
  const e = /^pc-/.test(String(id)) ? etapeClientDe(String(id).slice(3)) : null;
  return e && e.sorte === 'app' ? { id: 'pc-' + e.id, groupe: 'parcours', sorte: 'app', voir: e.voir, onglet: e.onglet, evt: e.evt, duree: 6 } : null;
};
