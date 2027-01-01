#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE GLOSSAIRE DES TRADUCTIONS » (22 déc., international-22dec)
//  Les mots de VRM ont UN sens, et la traduction doit garder ce sens dans les 5 langues.
//  Deux confusions mesurées le 22 déc. dans les fichiers de src/i18n/langues/ :
//   · « annonce » traduite en allemand par « Angebot » (= une OFFRE) : « 3 Angebote neu eingestellt »
//     se lisait « 3 offres republiées ». Sur eBay seulement, « Angebot » est le mot d'eBay.de lui-même
//     pour une annonce : les modules eBay (fichier `*ebay*`) et les clés listées dans EXCEPTIONS le gardent.
//   · « Reçu » (l'argent arrivé, date de versement, §5) traduit par « cobrado » / « incassato »
//     (= « encaissé ») : §5 « jamais encaissé » vaut dans toutes les langues.
//  Ce que l'audit MESURE (les textes, clé par clé, fr comparé à la langue) :
//   G1  « annonce » (sans « offre » ni eBay dans le texte fr) ⇒ jamais le mot de l'OFFRE dans la langue
//       (de Angebot, en offer, es oferta, it offerta), hors modules eBay et EXCEPTIONS nommées ;
//   G2  « offre » (sans « annonce ») ⇒ jamais le mot de l'ANNONCE (de Anzeige, en listing, es anuncio, it annuncio) ;
//   G3  aucun équivalent d'« encaissé » dans aucune langue (es cobrado, it incassato, en cashed/encashed,
//       de kassiert/vereinnahmt) ;
//   G4  le glossaire lui-même : chaque notion a ses 5 langues, et le mot retenu existe dans les textes.
//  `--prouve` : chaque contrôle est réaffaibli (mutation des textes dans une copie) et doit passer au rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const RACINE = path.join(__dirname, '..');
const LANGUES = ['en', 'es', 'it', 'de'];

// Le glossaire : la notion, le mot retenu par langue (référence pour qui traduit).
const GLOSSAIRE = {
  annonce:   { fr: 'annonce',  en: 'listing',  es: 'anuncio',  it: 'annuncio', de: 'Anzeige (eBay : Angebot, le mot d’eBay.de)' },
  offre:     { fr: 'offre',    en: 'offer',    es: 'oferta',   it: 'offerta',  de: 'Angebot' },
  article:   { fr: 'article',  en: 'item',     es: 'artículo', it: 'articolo', de: 'Artikel' },
  vendu:     { fr: 'vendu',    en: 'sold',     es: 'vendido',  it: 'venduto',  de: 'verkauft' },
  recu:      { fr: 'reçu',     en: 'received', es: 'recibido', it: 'ricevuto', de: 'erhalten' },
  bordereau: { fr: 'bordereau', en: 'label',   es: 'etiqueta', it: 'etichetta', de: 'Etikett' },
  favori:    { fr: 'favori',   en: 'favourite', es: 'favorito', it: 'preferit', de: 'Favorit' },
};
const MOT_OFFRE = { de: /Angebot/, en: /\boffers?\b/i, es: /\bofertas?\b/i, it: /\bofferte?\b/i };
const MOT_ANNONCE = { de: /Anzeige/, en: /\blistings?\b/i, es: /\banuncios?\b/i, it: /\bannunci[oi]?\b/i };
const ENCAISSE = { es: /cobrad[oa]s?\b/i, it: /incassat[oaie]\b/i, en: /\b(en)?cashed\b/i, de: /kassiert|vereinnahmt/i };
// Contextes eBay hors des fichiers `*ebay*` : « Angebot » y est le mot d'eBay.de (vérifié clé par clé le 22 déc.).
const EXCEPTIONS = new Set([
  'gestesPartout.js gp.retirer.ebay', 'retraitGuide.js rpg.bouton.ebay',
  'offresAutoSites.js eauto.j.seuil.incertain', 'offresAutoSites.js eauto.j.seuilretire.incertain',
  'sitesSoignes.js ss.promo.titre', 'sitesSoignes.js ss.ret.retour.annonce', 'sitesSoignes.js ss.tete.sante.ligne',
  'sitesSoignes.js ss.tete.trafic.ligne', 'sitesSoignes.js ss.tete.promo.ligne',
  'messagesFavoris.js vfi.eb.total', 'messagesFavoris.js vfi.eb.totalMoins', 'messagesFavoris.js vfi.eb.vide',   // (1er janv.) les observateurs d'annonces EBAY (src/messages/favoris…, clés vfi.eb.*)
  'automatismesClairs.js ac.a.retirerEbay.g2', 'retirerPartout.js rp.e.ebayFin',   // fin d'une annonce eBay : « Angebot beendet » est le mot d'eBay.de
  'annonces.js annonces.ouvrirAnnonceVinted3',   // en : « to offer a discount » (le verbe, pas une offre)
]);

const plat = (v) => typeof v === 'string' ? v : v && typeof v === 'object' ? Object.values(v).join(' | ') : '';
let compteur = 0;
async function charger(dirLangues) {
  const out = {};
  for (const l of ['fr', ...LANGUES]) {
    out[l] = {};
    const d = path.join(dirLangues, l);
    for (const f of fs.readdirSync(d)) if (f.endsWith('.js')) {
      // une URL neuve à chaque chargement : la copie mutée n'est jamais servie depuis le cache des modules
      const m = await import('file://' + path.join(d, f) + '?v=' + (++compteur));
      out[l][f] = m.default || {};
    }
  }
  return out;
}
function mesurer(T) {
  const r = { G1: [], G2: [], G3: [], G4: [] };
  for (const f of Object.keys(T.fr)) for (const l of LANGUES) {
    const t = T[l][f]; if (!t) continue;
    for (const k of Object.keys(T.fr[f])) {
      const a = plat(T.fr[f][k]), d = plat(t[k]); if (!d) continue;
      const id = f + ' ' + k;
      if (/annonce/i.test(a) && !/offre|ebay/i.test(a) && MOT_OFFRE[l].test(d) && !/ebay/i.test(f) && !EXCEPTIONS.has(id)) r.G1.push(l + ' ' + id + ' :: ' + d.slice(0, 90));
      if (/\boffres?\b/i.test(a) && !/annonce|fiche|en ligne|publi/i.test(a) && MOT_ANNONCE[l].test(d)) r.G2.push(l + ' ' + id + ' :: ' + d.slice(0, 90));
    }
  }
  for (const l of LANGUES) for (const f of Object.keys(T[l])) for (const [k, v] of Object.entries(T[l][f])) {
    const d = plat(v); if (ENCAISSE[l].test(d)) r.G3.push(l + ' ' + f + ' ' + k + ' :: ' + d.slice(0, 90));
  }
  const tout = {}; for (const l of ['fr', ...LANGUES]) tout[l] = Object.values(T[l]).map((o) => Object.values(o).map(plat).join('\n')).join('\n');
  for (const [notion, mots] of Object.entries(GLOSSAIRE)) for (const l of ['fr', ...LANGUES]) {
    const mot = String(mots[l] || '').split(' (')[0];
    if (!mot) { r.G4.push(notion + ' : pas de mot en ' + l); continue; }
    if (!tout[l].toLowerCase().includes(mot.toLowerCase())) r.G4.push(notion + ' : « ' + mot + ' » absent des textes ' + l);
  }
  return r;
}
const NOMS = {
  G1: '« annonce » n’est jamais traduite par le mot de l’OFFRE (de Angebot hors eBay, en offer, es oferta, it offerta)',
  G2: '« offre » n’est jamais traduite par le mot de l’ANNONCE (de Anzeige, en listing, es anuncio, it annuncio)',
  G3: 'aucun équivalent d’« encaissé » (es cobrado, it incassato, en cashed, de kassiert) : « Reçu » = recibido, ricevuto, received, erhalten',
  G4: 'le glossaire a ses 5 langues et chaque mot retenu existe dans les textes',
};
const DIR = path.join(RACINE, 'src', 'i18n', 'langues');

// Mutations : chacune réaffaiblit UN contrôle dans une copie des textes ; le contrôle doit passer au rouge.
const MUTATIONS = [
  { g: 'G1', f: 'de/republierGuide.js', a: '"Anzeige öffnen"', b: '"Angebot öffnen"' },
  { g: 'G1', f: 'de/accompagnement.js', a: '"deine Anzeigen ansehen"', b: '"deine Angebote ansehen"' },
  { g: 'G3', f: 'es/statsPanorama.js', a: '"Recibido"', b: '"Cobrado"' },
  { g: 'G3', f: 'it/statsPanorama.js', a: '"Ricevuto"', b: '"Incassato"' },
  { g: 'G2', f: 'de/offresAutoSites.js', a: null, ajout: '  "zz.mutation.offre": "Anzeige",\n', fr: '  "zz.mutation.offre": "Une offre",\n' },
  { g: 'G4', glossaire: true },
];

(async () => {
  const prouve = process.argv.includes('--prouve');
  if (!prouve) {
    const r = mesurer(await charger(DIR));
    let ko = 0;
    for (const g of Object.keys(NOMS)) {
      const bon = r[g].length === 0; if (!bon) ko++;
      console.log(`${bon ? 'OK  ' : 'KO  '}${g} ${NOMS[g]}${bon ? '' : ' — ' + r[g].length + ' : ' + r[g].slice(0, 6).join(' ; ')}`);
    }
    console.log(ko ? `\n❌ audit-traduction-glossaire : ${ko} rouge(s)` : '\n✅ audit-traduction-glossaire : tout est vert');
    process.exit(ko ? 1 : 0);
  }
  let tuees = 0;
  for (const m of MUTATIONS) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'glossaire-'));
    fs.cpSync(DIR, tmp, { recursive: true });
    let applique = true;
    if (m.glossaire) { GLOSSAIRE.annonce.de = 'Zzmotabsent'; }
    else if (m.a) { const p = path.join(tmp, m.f), s = fs.readFileSync(p, 'utf8'); if (!s.includes(m.a)) applique = false; else fs.writeFileSync(p, s.replace(m.a, m.b)); }
    else {
      const p = path.join(tmp, m.f), pf = path.join(tmp, 'fr', path.basename(m.f));
      for (const [q, ligne] of [[p, m.ajout], [pf, m.fr]]) { const s = fs.readFileSync(q, 'utf8'); fs.writeFileSync(q, s.replace('export default {\n', 'export default {\n' + ligne)); }
    }
    const r = applique ? mesurer(await charger(tmp)) : null;
    if (m.glossaire) GLOSSAIRE.annonce.de = 'Anzeige (eBay : Angebot, le mot d’eBay.de)';
    fs.rmSync(tmp, { recursive: true, force: true });
    const tuee = !!(r && r[m.g].length);
    if (tuee) tuees++;
    console.log(`${tuee ? 'tuée  ' : 'VIVANTE'} ${m.g} ${m.f || 'glossaire'}${applique ? '' : ' (texte de départ introuvable)'}`);
  }
  console.log(`\n${tuees}/${MUTATIONS.length} mutations tuées`);
  process.exit(tuees === MUTATIONS.length ? 0 : 1);
})();
