// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT « ACHATS : SIX ONGLETS, UNE RANGÉE » (30 déc. 2026, maquette approuvée par Julien : « ok applique tout »).
//  Julien : « enlève Tout », « il y a pas de retiré juste… c'est soit à valider, soit à retirer, soit en livraison, soit vente finalisée »,
//  « des litiges où j'ai reçu l'argent… ils vont dans annulé », « un design pour tout, arrête de le changer », « je sais pas pourquoi les
//  photos sont grisées ». EXÉCUTE les vraies règles (src/achats/troisEtats.js, ongletsAchats.js, retoursUnis.js) sur des achats INVENTÉS,
//  un par état, puis lit les écrans (app + extension) : une seule rangée, ni « Tous » ni « Retirés », aucune photo grisée.
//  `--racine <arbre>` : l'arbre d'avant (rouge). Mutations : `--mutation rembourse` (le remboursé reste un litige) ⇒ rouge ;
//  `--mutation retires` (l'onglet « Retirés » remis) ⇒ rouge ; `--mutation gris` (le filtre gris remis) ⇒ rouge ; `--mutation lot` (la taille d’un article du lot perdue) ⇒ rouge.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : ''; };
const RACINE = arg('--racine') ? path.resolve(arg('--racine')) : path.join(__dirname, '..');
const MUT = arg('--mutation');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };
const lire = (r) => { try { return fs.readFileSync(path.join(RACINE, r), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

(async () => {
  // Les modules PURS, copiés dans un dossier à part (mutations possibles), leurs imports relatifs gardés.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'achats6-'));
  fs.mkdirSync(path.join(tmp, 'achats'), { recursive: true });
  for (const f of ['ongletsAchats.js', 'retoursUnis.js']) {   // sans import : copiés (mutations) ; troisEtats.js se lit en place
    let c = lire('src/achats/' + f); if (!c) continue;
    if (f === 'ongletsAchats.js' && MUT === 'rembourse') c = c.replace("e.etape === 'rembourse' ? rembourses : ouverts", 'ouverts');
    if (f === 'ongletsAchats.js' && MUT === 'retires') c = c.replace("['route', 'retirer', 'confirmer', 'termines', 'retours', 'annules']", "['route', 'retirer', 'confirmer', 'retires', 'termines', 'retours', 'annules']");
    fs.writeFileSync(path.join(tmp, 'achats', f), c);
  }
  const charge = async (f) => { try { return await import(pathToFileURL(path.join(tmp, 'achats', f)).href); } catch (e) { return {}; } };
  let E = {}; try { E = await import(pathToFileURL(path.join(RACINE, 'src/achats/troisEtats.js')).href); } catch (_) { E = {}; }
  const O = await charge('ongletsAchats.js'), R = await charge('retoursUnis.js');
  fs.rmSync(tmp, { recursive: true, force: true });

  // S1 — les six onglets, dans l'ordre de la vie d'un achat ; ni « Tous » ni « Retirés ».
  dit(JSON.stringify(O.ONGLETS_ACHATS || []) === JSON.stringify(['route', 'retirer', 'confirmer', 'termines', 'retours', 'annules']),
    'S1 six onglets : En livraison · À retirer · À valider · Vente finalisée · Retour / litige · Annulé (ni « Tous » ni « Retirés »)', JSON.stringify(O.ONGLETS_ACHATS));

  // S2 — un achat INVENTÉ par état, rangé par les vraies règles (troisCases puis partagerOnglets).
  const JOUR = 864e5, MAINTENANT = Date.UTC(2026, 11, 30, 12);
  const T = (cle, cat, statut, etape, plus = {}) => ({ cle, cat, t: MAINTENANT - 3 * JOUR, ligne: { statut, etape, ...plus } });
  const tuiles = [
    T('paye', 'autre', 'paye', { step: 1 }),                                                           // payé, pas expédié      ⇒ En livraison
    T('route', 'route', 'route', { step: 2 }),                                                         // en route              ⇒ En livraison
    T('aupoint', 'confirmer', 'retirer', { step: 3 }),                                                 // au point, code pas lu ⇒ À retirer
    T('livre', 'autre', 'arrive', { step: 4 }),                                                        // livré, pas finalisé   ⇒ À valider
    T('retire-recent', 'confirmer', 'retirer', { step: 3 }, { retrait: { ms: MAINTENANT - 2 * JOUR } }), // retiré, pas validé    ⇒ À valider
    T('finalise', 'autre', 'arrive', { step: 4, valide: true }),                                       // finalisé              ⇒ Vente finalisée
    T('finalise-retire', 'autre', 'arrive', { step: 4, valide: true }, { retrait: { ms: MAINTENANT - 5 * JOUR } }), // retiré ET finalisé ⇒ Vente finalisée
    T('retire-vieux', 'confirmer', 'retirer', { step: 3 }, { retrait: { ms: MAINTENANT - 40 * JOUR } }), // retiré il y a 40 j     ⇒ Sûrement finalisés (Vente finalisée)
    T('litige-ouvert', 'autre', 'renvoyer', { step: 1, litige: true }),                                // litige ouvert         ⇒ Retour / litige
    T('annulee', 'autre', 'annule', { step: 0 }),                                                      // commande annulée      ⇒ Annulé
  ];
  const attendu = { paye: 'route', route: 'route', aupoint: 'retirer', livre: 'confirmer', 'retire-recent': 'confirmer', finalise: 'termines', 'finalise-retire': 'termines', 'retire-vieux': 'termines', 'litige-ouvert': 'retours', annulee: 'annules' };
  let P = null, Q = null;
  try { P = E.troisCases({ tuiles, colis: [] }); Q = O.partagerOnglets(P, MAINTENANT); } catch (e) { dit(false, 'S2 les règles s’exécutent', e.message); }
  const ongletDe = (cle) => { if (!Q) return []; const m = { route: 'route', auPoint: 'retirer', prets: 'retirer', confirmer: 'confirmer', termines: 'termines', probables: 'termines', retours: 'retours', annules: 'annules', retires: 'retires' };
    return Object.keys(m).filter((k) => (Q[k] || []).some((t) => t && t.cle === cle)).map((k) => m[k]); };
  if (Q) for (const [cle, o] of Object.entries(attendu)) { const vu = ongletDe(cle); dit(vu.length === 1 && vu[0] === o, `S2 « ${cle} » ⇒ ${o}, une fois`, JSON.stringify(vu)); }
  if (Q) dit(Q.retires === undefined && (Q.n || {}).retires === undefined, 'S2b plus de case « retires » (aucun achat ne peut y tomber)', JSON.stringify(Q.n));
  if (Q) dit((Q.probables || []).some((t) => t.cle === 'retire-vieux') && !(Q.termines || []).some((t) => t.cle === 'retire-vieux'), 'S2c un retiré de 40 j sans finalisation lue n’est PAS un finalisé prouvé : « Sûrement finalisés · à relire »');

  // S3 — Retour / litige ⇒ Annulé seulement sur un remboursement PROUVÉ.
  if (typeof R.retoursUnis === 'function' && typeof O.partagerRetours === 'function') {
    const L = R.retoursUnis({ tuiles: [T('litige-ouvert', 'autre', 'renvoyer', { step: 1, litige: true }), T('litige-paye', 'autre', 'renvoyer', { step: 1, litige: true })],
      cartes: [{ cle: 'c-remb', tx: 'litige-paye', etape: 'recu-vendeur', rembourse: { etat: 'oui', montant: 42 } }, { cle: 'c-attente', tx: 'x-attente', etape: 'recu-vendeur', rembourse: { etat: 'attente' } }] });
    const S = O.partagerRetours(L);
    const ou = (tx) => (S.ouverts.some((e) => e.tx === tx) ? 'retours' : S.rembourses.some((e) => e.tx === tx) ? 'annules' : '?');
    dit(ou('litige-ouvert') === 'retours', 'S3 litige ouvert ⇒ Retour / litige', ou('litige-ouvert'));
    dit(ou('litige-paye') === 'annules', 'S3 litige REMBOURSÉ (prouvé par la carte de retour) ⇒ Annulé', ou('litige-paye'));
    dit(ou('x-attente') === 'retours', 'S3 remboursement « en attente » (pas prouvé) ⇒ reste dans Retour / litige', ou('x-attente'));
  } else dit(false, 'S3 partagerRetours existe (les remboursés passent dans Annulé)');

  // S4 — LES ÉCRANS (texte du code, commentaires retirés) : une seule rangée, ni « Tous » ni « Retirés », Retraits par jour pas rendu.
  const v3 = sansCommentaires(lire('src/natif/ecrans/AchatsV3.jsx')), ru = sansCommentaires(lire('src/natif/ecrans/RetoursUnis.jsx'));
  dit(/cle !== 'au-point' \? \(\s*<ListeRangees/.test(v3) && /<RangeeAchat key=\{t\.cle\}/.test(v3), 'S4 toute liste d’Achats sauf « À retirer » rend LA rangée (RangeeAchat), au téléphone et à l’ordinateur');
  dit(!/<RangeeChemin\b/.test(v3) && !/<RangeeTableau\b/.test(v3.replace(/enTableau \? \([\s\S]*?<\/div>\s*\)/, '')) , 'S4b ni la frise d’« En chemin » ni le tableau ailleurs qu’« À retirer »');
  dit(/<RangeeAchat\b/.test(ru) && !/<article className="apt-carte apt-retour"/.test(ru), 'S4c Retour / litige (et les remboursés d’Annulé) : la même rangée');
  dit(!/<RetraitsJours\b/.test(v3), 'S4d « Retraits par jour » n’est plus rendu dans Achats');
  dit(!/tous: tr\(/.test(v3) && !/retires: tr\(/.test(v3) && !/vue === 'tous'|vue === 'retires'/.test(v3), 'S4e ni « Tous » ni « Retirés » dans les libellés et les vues');
  // S5 — aucune photo d'achat grisée (CSS de l'app et de l'extension).
  let css = ['src/natif/ecrans/achats-tel.css', 'src/natif/ecrans/achats-v3.css', 'src/natif/ecrans/rangee-achat.css', 'src/natif/ecrans/achats-design.css'].map(lire).join('\n');
  if (MUT === 'gris') css += '\n.apt-en-route .apt-photo img { filter: grayscale(1) brightness(.82); }';
  const gris = (sansCommentaires(css).match(/[^{}]*(photo|img|ra-ph|vig)[^{}]*\{[^}]*(grayscale|saturate\(\s*0?\.|opacity:\s*0?\.\d)[^}]*\}/gi) || []);
  dit(!gris.length, 'S5 aucune photo d’achat grisée ni estompée (filtre gris, désaturée, opacité)', gris.join(' | ').slice(0, 200));
  // S6 — l'extension : les mêmes six onglets, la même rangée.
  const ext = sansCommentaires(lire('vinted-sync-extension/vrm-badge.js'));
  dit(ext.includes("['route', 'retirer', 'confirmer', 'termines', 'retours', 'annules'].map(tab)"), 'S6 extension : les mêmes six onglets, dans le même ordre');
  dit(['route', 'confirmer', 'annules', 'termines'].every((k) => new RegExp(`on === '${k}' \\? [^\\n]*rangeesAc12\\(L\\.${k}`).test(ext)) && /rangeeAc12\(\{ attrs: `data-achat-retour=/.test(ext), 'S6b extension : En livraison, À valider, Vente finalisée, Annulé et Retour / litige rendent la même rangée (rangeeAc12)');
  dit(/termines: \[\.\.\.de\('termines'\), \.\.\.de\('retires'\)\]/.test(ext), 'S6c extension : un achat que le fond dit « retiré » (fini) est dans Vente finalisée');
  // S7 — (30 déc., Julien : « je veux le détail de mes deux articles dans l'application ») le suivi d'un lot porte le titre ET la taille de chaque article.
  let SL = {}; try { SL = await import(pathToFileURL(path.join(RACINE, 'src/lotsAchetes.js')).href); } catch (_) { SL = {}; }
  const s7 = SL.suiviLot ? SL.suiviLot({ prixC: 6000, nCases: 2, articles: [{ cle: 'f:1', numero: '11', titre: 'Basket du Banc A', taille: MUT === 'lot' ? '' : '42', lotCase: 1, etat: 'enLigne' }, { cle: 'f:2', numero: '12', titre: 'Basket du Banc B', taille: '38', lotCase: 2, etat: 'enLigne' }], ventes: [] }) : null;
  const lignes7 = s7 && Array.isArray(s7.lignes) ? s7.lignes : [];
  dit(lignes7.length === 2 && lignes7[0].titre === 'Basket du Banc A' && lignes7[0].taille === '42' && lignes7[1].taille === '38', 'S7 suivi d’un lot de 2 : chaque article garde SON titre et SA taille', JSON.stringify(lignes7.map((l) => [l.titre, l.taille])));
  const LA = sansCommentaires(lire('src/natif/ecrans/LotAchete.jsx')), CO = lire('src/ecrans/Comptabilite.jsx');
  dit(/data-lot-article-titre/.test(LA) && /\{l\.titre\}\{tailleEnPlus\(l\)/.test(LA) && /titre: e\.title \|\| '', taille: e\.size \|\| ''/.test(CO), 'S7b la case d’un article du lot montre son titre et sa taille (lus sur SA fiche)');
  // S8 — (30 déc., revue de la capture) le titre garde sa ligne (l'état descend sur la 2ᵉ ligne, la date seule à droite) ; un lot dit CHAQUE article
  // (titre · taille), jamais « Lot de 2 · Nike » ; la taille écrite dans le titre est lue (`titreTaille`).
  const RA = sansCommentaires(lire('src/natif/ecrans/RangeeAchat.jsx')), V3 = sansCommentaires(lire('src/natif/ecrans/AchatsV3.jsx'));
  // (31 déc., sa décision du soir : « le transporteur à chaque fois… juste à côté du titre », « la facture d'achat à côté ») la puce du transporteur suit le
  // titre ; la date DITE (acheté / retiré / arrivé le…), le prix et le compte sont sur la 3ᵉ ligne ; l'état reste sur la 2ᵉ.
  dit(!/ra-droite/.test(RA) && /<span className="ra-l2">[\s\S]*className="ra-etat"[\s\S]*className="ra-l3"/.test(RA) && /\{avecDate \? puce : null\}/.test(RA) && /className="ra-l3"[\s\S]*ra-prix[\s\S]*ra-compte[\s\S]*dateDite \|\| date \? <span className="ra-date"/.test(RA) && !/ra-etat/.test(RA.slice(RA.indexOf('const ligneTitre'), RA.indexOf('const contenu'))), 'S8 à côté du titre, la seule puce du transporteur ; l’état sur la 2ᵉ ligne ; prix, compte et date dite sur la 3ᵉ');
  const ch = V3.slice(V3.indexOf('export function champsRangee'), V3.indexOf('const marquesDe'));
  dit(/articles: lot \? arts : null/.test(ch) && /lot\.articles\.map\(\(a\) => tt\(a\.titre, a\.taille\)\)/.test(ch) && !/lot\.nom/.test(ch) && !/'ra\.lot'/.test(ch) && /titreTaille\(ti, ta\)/.test(ch), 'S8b un lot : une ligne par article (titre · taille), plus « Lot de N · marque » ; la taille du titre lue');
  console.log(ko ? `\n❌ ${ko} rouge(s).` : `\n✅ audit-achats-six-onglets : ${ok} verts.`);
  process.exit(ko ? 1 : 0);
})();
