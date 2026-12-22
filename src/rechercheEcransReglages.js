// ═══════════════════════════════════════════════════════════════════════════
// LA RECHERCHE UNIQUE TROUVE AUSSI LES ÉCRANS ET LES RÉGLAGES (22 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (conversation B, 22 déc.) : « une seule recherche pour tout VRM ». La loupe
// (⌘K / Ctrl+K, « / », la loupe du téléphone — src/ecrans/PanneauRecherche.jsx) trouvait
// déjà les articles, ventes, achats, colis, retraits, acheteurs, messages, factures,
// e-mails et quelques actions ; un RÉGLAGE ne s'y trouvait pas (seule l'action
// « Réglages » ouvrait Paramètres à la racine, et la recherche de Paramètres restait
// cachée dans Paramètres). Ici : la liste des écrans et des réglages, et la règle qui
// les cherche — un mot tapé ⇒ l'écran ou le panneau du réglage, ouvert directement.
//
// Module PUR (aucun React, aucune lecture de base) : `scripts/audit-recherche-ecrans.cjs`
// l'exécute. Les libellés sont des clés `tr()` (les mêmes que la barre d'onglets et
// les rangées de Paramètres) ; les mots courants des réglages sont ceux de la recherche
// de Paramètres (`motsDuReglage`, src/rechercheReglages.js) — une seule liste.
// ⚠️ Une entrée n'ouvre qu'un ÉCRAN ou un PANNEAU : rien n'est écrit, rien n'est relié.
import { motsDuReglage } from './rechercheReglages.js';

// Les écrans : l'onglet (`setTab`), la clé du nom affiché, l'icône (ICON_PATHS), des mots courants.
// « Réglages », « Mes achats » et « Ma journée » restent des ACTIONS de la loupe (src/annulerCommandes.js) :
// pas deux lignes pour le même geste.
export const ECRANS_RECHERCHE = [
  { id: 'annonces', cle: 'nav.annonces', icone: 'tag', mots: 'annonces annonce en ligne dressing republier publier articles' },
  { id: 'ventes', cle: 'nav.ventes', icone: 'bag', mots: 'ventes vente vendu vendus commandes' },
  { id: 'cat_bord', cle: 'nav.cat_bord', icone: 'box', mots: 'colis bordereaux bordereau envoyer expedier retirer retrait etiquette' },
  { id: 'messages', cle: 'nav.messages', icone: 'chat', mots: 'messages message conversations discussion offres offre favoris' },
  { id: 'emails', cle: 'nav.emails', icone: 'mail', mots: 'emails email mails mail courriels boite reception' },
  { id: 'compta', cle: 'nav.compta', icone: 'euro', mots: 'argent compta comptabilite urssaf benefice chiffre affaires factures declaration' },
  { id: 'garage', cle: 'nav.garage', icone: 'grid', mots: 'stock rangement garage cases cartons inventaire' },
];

// Les réglages : l'id de la RANGÉE de Paramètres (ouverte par `DEMANDE_REGLAGE_SOUS` + « vrm:reglage-sous »,
// src/parametres/categories.js la range dans sa catégorie), la clé de son nom (`reglages.<id>.lib`).
// Choisis parmi les rangées qui ont un nom traduit dans les cinq langues. La langue n'y est pas : son choix est
// caché depuis le 18 déc. (CLAUDE.md §3 « International »). « Supprimer mon compte » non plus (un mot tapé n'y mène pas).
export const REGLAGES_RECHERCHE = [
  ['abonnement', 'reglages.abonnement-ouvrir.lib', 'wallet'],
  ['push', 'reglages.push.lib', 'bell2'],
  ['imprimante', 'reglages.imprimante.lib', 'printer'],
  ['numeros', 'reglages.numeros.lib', 'tag'],
  ['apparence', 'reglages.apparence.lib', 'gear'],
  ['zoom', 'reglages.zoom.lib', 'gear'],
  ['stream', 'reglages.stream.lib', 'gear'],
  ['vacances', 'reglages.vacances.lib', 'calendar'],
  ['discretion', 'reglages.discretion.lib', 'gear'],
  ['double', 'reglages.double.lib', 'gear'],
  ['motdepasse', 'reglages.motdepasse.lib', 'gear'],
  ['appareils', 'reglages.appareils.lib', 'gear'],
  ['equipe', 'reglages.equipe.lib', 'gear'],
  ['liens', 'reglages.liens.lib', 'gear'],
  ['mes-plateformes', 'reglages.mes-plateformes.lib', 'grid'],
  ['adresse-vrm', 'reglages.adresse-vrm.lib', 'mail'],
  ['sms-colis', 'reglages.sms-colis.lib', 'box'],
  ['historique', 'reglages.historique.lib', 'clock'],
  ['import', 'reglages.import.lib', 'clock'],
  ['modeles', 'reglages.modeles.lib', 'doc'],
  ['prixachat', 'reglages.prixachat.lib', 'euro'],
  ['objectif-mois', 'reglages.objectif-mois.lib', 'euro'],
  ['agenda', 'reglages.agenda.lib', 'calendar'],
  ['widget', 'reglages.widget.lib', 'gear'],
  ['connexions', 'reglages.connexions.lib', 'gear'],
  ['verifier', 'reglages.verifier.lib', 'gear'],
  ['santecomptes', 'reglages.santecomptes.lib', 'gear'],
  ['toutvabien', 'reglages.toutvabien.lib', 'gear'],
  ['depannage', 'reglages.depannage.lib', 'help'],
  ['securite', 'reglages.securite.lib', 'gear'],
  ['tes-donnees', 'reglages.tes-donnees.lib', 'doc'],
  ['journal-vrm', 'reglages.journal-vrm.lib', 'doc'],
  ['corbeille', 'reglages.corbeille.lib', 'doc'],
  ['deconnexion', 'reglages.deconnexion.lib', 'gear'],
].map(([id, cle, icone]) => ({ id, cle, icone }));

// Sans accents, minuscules, lettres et chiffres (la même forme que la recherche de Paramètres).
export const normaliserEcran = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
const VIDES = new Set(['le', 'la', 'les', 'de', 'des', 'du', 'un', 'une', 'mes', 'mon', 'ma', 'et', 'a', 'au', 'aux', 'en', 'pour', 'ou']);

// L'index : une fois par langue (le nom affiché change avec elle), mémorisé.
let _memo = { cle: null, v: null };
export function indexEcrans(trad) {
  const t = typeof trad === 'function' ? trad : (k) => k;
  const cle = t('nav.ventes') + '|' + t('reglages.push.lib');
  if (_memo.cle === cle && _memo.v) return _memo.v;
  const v = [
    ...ECRANS_RECHERCHE.map((e) => { const nom = t(e.cle); return { type: 'ecran', id: e.id, nom, icone: e.icone, n: normaliserEcran(nom), m: normaliserEcran(e.mots) }; }),
    ...REGLAGES_RECHERCHE.map((r) => { const nom = t(r.cle); return { type: 'reglage', id: r.id, nom, icone: r.icone, n: normaliserEcran(nom), m: normaliserEcran(`${r.id} ${motsDuReglage(r.id)}`) }; }),
  ];
  _memo = { cle, v };
  return v;
}

// Chercher : chaque mot (2 lettres et plus, mots vides ôtés) doit COMMENCER un mot du nom ou des mots courants.
// Le nom compte plus que les mots courants, l'écran passe avant le réglage à égalité. Un N°, un montant, un n° de
// suivi ne cherchent rien ici (aucune lettre ⇒ rien).
export function chercherEcrans(q, { trad, max = 5 } = {}) {
  const brut = normaliserEcran(q);
  if (!/[a-z]/.test(brut)) return [];
  const mots = brut.split(' ').filter((w) => w.length >= 2 && !VIDES.has(w));
  if (!mots.length) return [];
  const debut = (texte, w) => (' ' + texte).includes(' ' + w);
  const out = [];
  for (const e of indexEcrans(trad)) {
    let score = 0, ok = true;
    for (const w of mots) {
      if (debut(e.n, w)) score += 3;
      else if (debut(e.m, w)) score += 1;
      else { ok = false; break; }
    }
    if (!ok) continue;
    if (e.n === brut) score += 5;
    if (e.type === 'ecran') score += 0.5;
    out.push({ ...e, score });
  }
  out.sort((a, b) => b.score - a.score || a.nom.localeCompare(b.nom));
  return out.slice(0, max);
}
