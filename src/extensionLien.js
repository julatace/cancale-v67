// ── « AJOUTER L'EXTENSION » : UN SEUL LIEN (12 déc. 2026) ─────────────────────────────────────
// Julien, 12 déc. : « Ne fais pas ces tutos pour installer l'extension. Je vais bientôt la mettre dans Google Chrome. »
// Plus aucun pas à pas (dézipper, mode développeur, charger…) : UN bouton « Ajouter l'extension », partout.
// ⚠️ EXTENSION_STORE_URL : la fiche du Chrome Web Store, à coller ICI une fois PUBLIÉE et validée — jamais un lien
//    deviné (une fiche qui n'existe pas mène à une 404). Vide ⇒ le bouton télécharge le paquet (`/VRM-extension.zip`).
//    C'est aussi la fiche « chrome » de LIENS_BOUTIQUES (src/navigateursServis.js) : une seule source.
//    Après l'avoir remplie : `node scripts/aide-generer.cjs` (la page publique /aide/extension la lit aussi).
export const EXTENSION_STORE_URL = '';
export const LIEN_PAQUET_EXTENSION = '/VRM-extension.zip';
export const lienAjouterExtension = (url = EXTENSION_STORE_URL) => url || LIEN_PAQUET_EXTENSION;
export const ajoutParBoutique = (url = EXTENSION_STORE_URL) => !!url;
