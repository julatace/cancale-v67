// ── « AJOUTER L'EXTENSION » : UN SEUL LIEN (12 déc. 2026) ─────────────────────────────────────
// Julien, 12 déc. : « Ne fais pas ces tutos pour installer l'extension. Je vais bientôt la mettre dans Google Chrome. »
// Plus aucun pas à pas (dézipper, mode développeur, charger…) : UN bouton « Ajouter l'extension », partout.
// ⚠️ EXTENSION_STORE_URL : la fiche du Chrome Web Store, à coller ICI une fois PUBLIÉE et validée — jamais un lien
//    deviné (une fiche qui n'existe pas mène à une 404). Vide ⇒ le bouton télécharge le paquet (`/VRM-extension.zip`).
//    C'est aussi la fiche « chrome » de LIENS_BOUTIQUES (src/navigateursServis.js) : une seule source.
//    Après l'avoir remplie : `node scripts/aide-generer.cjs` (la page publique /aide/extension la lit aussi).
// (15 déc., chrome-web-store) Une adresse mal recopiée ne s'affiche JAMAIS : seule une fiche de la forme que la boutique
//    donne (`https://chromewebstore.google.com/detail/<nom>/<identifiant de 32 lettres a à p>`) passe ; autre chose ⇒ le
//    zip, comme si la constante était vide (`ficheStoreValide`, audit-web-store.cjs). Le zip reste servi dans tous les cas
//    (Orion, Kops, et qui préfère l'installer à la main).
export const EXTENSION_STORE_URL = '';
export const LIEN_PAQUET_EXTENSION = '/VRM-extension.zip';
// Aucune fonction ne DÉPEND de l'identifiant de l'extension : l'app apprend celui de l'extension installée par le pont
//    (bridge.js) — zip « non empaqueté » ou boutique, même code (docs/web-store/LISEZMOI.md, « L'identifiant »).
export const RE_FICHE_STORE = /^https:\/\/chromewebstore\.google\.com\/detail\/(?:[A-Za-z0-9%._-]{1,120}\/)?([a-p]{32})$/;
export const ficheStoreValide = (url) => RE_FICHE_STORE.test(String(url || ''));
export const ficheStore = (url = EXTENSION_STORE_URL) => (ficheStoreValide(url) ? url : '');
export const lienAjouterExtension = (url = EXTENSION_STORE_URL) => ficheStore(url) || LIEN_PAQUET_EXTENSION;
export const ajoutParBoutique = (url = EXTENSION_STORE_URL) => ficheStoreValide(url);
