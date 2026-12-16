// L'ATELIER DE MISE EN VENTE (9 déc., lot atelier-vente) — l'ouvrir d'un geste, depuis n'importe quel écran (le « + »).
// JS pur : la coque (src/App.jsx `HoteAtelierVente`) écoute l'évènement et monte l'atelier à la demande.
//   { appareil: true }  : l'atelier s'ouvre sur « Photos » (le bouton Photo = l'appareil photo NATIF du téléphone) ;
//   { fichiers: [File] } : les photos choisies dans la galerie arrivent avec l'ouverture (une ou plusieurs paires : le tri le dit) ;
//   { ficheId }          : la fiche d'un article déjà créé (« Remplir ») ;
//   { ficheId, vue: 'publication' } : le suivi de SA publication sur N sites, repris (l'app avait été fermée) ;
//   { ficheId, vue: 'ou-vendre' }   : « Où vendre » d'un article déjà rempli.
//   { ficheId, vue: 'publier' }     : (14 déc., publier-article) « Publier » d'un article pas encore posté : SA fiche complète, puis « Où vendre ».
//   { ficheId, vue: 'publier', champ: 'taille' } : (15 déc.) la même, ouverte SUR le champ qui manque (« Il manque : la taille »).
//   { publier: true }    : (11 déc.) la liste de SES dossiers enregistrés ; il en choisit un, puis la fiche, puis les sites.
//   { articles: true }   : (14 déc.) « Mes articles » : chaque dossier, et où il est publié (src/atelier/Articles.jsx).
export const EVT_ATELIER_VENTE = 'vrm:atelier-vente';
export function ouvrirAtelierVente(opts = {}) {
  const detail = {
    appareil: !!(opts && opts.appareil),
    publier: !!(opts && opts.publier),
    articles: !!(opts && opts.articles),   // (14 déc., filigrane-dossiers) « Mes articles »   // (11 déc., studio-photo) « Publier » : il choisit un dossier enregistré, la fiche se remplit là
    fichiers: opts && Array.isArray(opts.fichiers) && opts.fichiers.length ? opts.fichiers : null,
    ficheId: opts && opts.ficheId ? String(opts.ficheId) : '',
    vue: opts && (opts.vue === 'publication' || opts.vue === 'ou-vendre' || opts.vue === 'publier') ? opts.vue : '',
    // (15 déc., publier-prepare-robot) « Il manque : la taille » touché : la fiche s'ouvre SUR ce champ.
    champ: opts && /^[a-z]{2,20}$/.test(String(opts.champ || '')) ? String(opts.champ) : '',   // (9 déc., atelier-publier) reprendre le suivi « Publication » d'un article
  };
  try { window.dispatchEvent(new CustomEvent(EVT_ATELIER_VENTE, { detail })); } catch (_) {}
}
