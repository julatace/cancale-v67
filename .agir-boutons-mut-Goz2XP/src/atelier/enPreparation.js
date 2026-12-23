// ══════════════════════════════════════════════════════════════════════════════
//  « EN PRÉPARATION » — les articles du studio pas encore postés (17 déc. 2026, lot studio-suite)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (17 déc., capture de SON iPhone, l'écran « Filigrane · 8 sur 8 ») : « j'ai mis le filigrane sur mes photos, et après
// je suis bloqué ici, on ne me propose plus rien, je ne peux même pas retrouver mes annonces en cours de création ».
// Module PUR (aucune lecture, aucun rendu, aucune langue) : l'atelier (src/atelier/Atelier.jsx) range ici les articles que le
// studio a créés (une fiche `vrm_fiches_neuves`, origine « en-attente », un N° déjà RÉSERVÉ par `creerArticleEnAttente`) et
// qui ne sont ni postés ni portés par une annonce. AUCUN N° n'est donné ni proposé ici (§5) : seulement ceux des fiches.
// Les règles réutilisées, jamais recopiées : `dossierEnAttente` (src/enAttente.js — le groupe « à poster » du dossier En
// attente) et `prEtat` (src/publier/pretRobot.js — « Prête » / « Il manque : la taille », la même règle que le robot).
import { dossierEnAttente } from '../enAttente.js';
import { prEtat, prNPhotos } from '../publier/pretRobot.js';

const str = (v) => String(v == null ? '' : v).trim();

// Les N° déjà portés par une annonce ou une vente (par identité : la carte des annonces, des ventes, des liens Leboncoin et
// Vestiaire, l'annonce eBay reconnue par sa marque) — la même lecture que le dossier En attente. `load(k, défaut)`.
export function portesDe(load, cle) {
  const portes = new Set();
  const lire = (k) => { try { const v = load(k, {}); return v && typeof v === 'object' ? v : {}; } catch (_) { return {}; } };
  for (const e of Object.values(lire('vinted_annonce_numeros'))) if (e && e.numero) portes.add(cle(e.numero));
  for (const e of Object.values(lire('vinted_sale_overrides'))) if (e && e.numero) portes.add(cle(e.numero));
  for (const n of Object.values(lire('vrm_lbc_liens'))) if (n) portes.add(cle(n));
  for (const e of Object.values(lire('vrm_vc_liens'))) if (e && e.numero) portes.add(cle(e.numero));
  for (const f of Object.values(lire('vrm_fiches_neuves'))) if (f && f.ebayMarque && f.ebayMarque.itemId && f.numero) portes.add(cle(f.numero));
  portes.delete('');
  return portes;
}

// Rend [{ fiche, n (photos rangées), prete, manque ('' | 'categorie' | 'taille' …) }], la plus récente d'abord.
// Une publication déjà lancée (`atelierPub.lance`) n'est plus « en préparation » : elle est dans « Mes articles ».
export function articlesEnPreparation(neuves, { portes = new Set(), cle = (v) => str(v).toUpperCase() } = {}) {
  const d = dossierEnAttente(neuves, { portes, cle });
  return d['a-poster']
    .filter((f) => !(f.atelierPub && f.atelierPub.lance))
    .map((f) => { const n = prNPhotos(f); const e = prEtat(f, n, null); return { fiche: f, n, prete: e.prete, manque: e.premier || '' }; });
}
