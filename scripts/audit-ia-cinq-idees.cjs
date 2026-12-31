// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT — LES CINQ IDÉES DU 22 DÉC. (src/iaCinq/) + « vendu sur un compte Vinted ⇒ masqué sur ses autres comptes »
//  Exécute les VRAIES règles (import ESM) et les MUTE (chaque garde réaffaiblie ⇒ rouge) :
//   F format de colis · S le réglage synchronisé, monté, sans question · R relancer + diagnostic · V vérifier avant de publier
//   D publié deux fois · L lots · M masqué sur les autres comptes Vinted (identité seulement, compte de l'onglet, annulation).
//  Sur l'arbre d'avant (git archive origin/main) il ROUGIT : les modules n'existent pas, la liste exclut les comptes Vinted.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), url = require('url');
const R = path.join(__dirname, '..');
let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) { verts++; console.log('  ✅ ' + quoi); } else { rouges++; console.log('  ❌ ' + quoi + (d !== undefined ? '\n       ' + JSON.stringify(d).slice(0, 600) : '')); } return ok; };
const imp = (rel) => import(url.pathToFileURL(path.join(R, rel)).href + '?t=' + Date.now() + Math.random());
const lire = (rel) => fs.readFileSync(path.join(R, rel), 'utf8');
const J = 864e5, T = Date.UTC(2026, 11, 22, 12);

// Une MUTATION : le module réécrit (une garde affaiblie) à côté de l'original, importé, jugé, effacé. Elle doit ROUGIR.
async function mutation(nom, rel, avant, apres, juge) {
  const src = lire(rel);
  if (!src.includes(avant)) { dit(false, `mutation « ${nom} » : motif introuvable (le banc ne mesure plus rien)`, avant); return; }
  const dir = path.dirname(path.join(R, rel)), f = path.join(dir, '__mut_' + process.pid + '_' + path.basename(rel));
  fs.writeFileSync(f, src.replace(avant, apres));
  let rouge = false;
  try { const m = await import(url.pathToFileURL(f).href + '?t=' + Date.now()); rouge = !(await juge(m)); } catch (_) { rouge = true; }
  finally { try { fs.unlinkSync(f); } catch (_) {} }
  dit(rouge, `mutation « ${nom} » ⇒ rouge`);
}

(async () => {
  // ── F · FORMAT DE COLIS ──
  console.log('F · format de colis');
  const F = await imp('src/iaCinq/formatColis.js');
  const juF = (m) => {
    const t = m.formatColis({ categorie: 'Femmes > Hauts > T-shirts' }), b = m.formatColis({ categorie: 'Bijoux > Colliers' });
    const s = m.formatColis({ categorie: 'Hommes > Chaussures > Baskets' }), sb = m.formatColis({ categorie: 'Hommes > Chaussures > Baskets', avecBoite: false });
    const inc = m.formatColis({ categorie: '' }), titreSeul = m.formatColis({ titre: 'T-shirt Nike' });
    const ok2 = [{ categorie: 'Baskets', format: 'petit', incident: false }, { categorie: 'Chaussures > Baskets', format: 'petit', incident: false }];
    const h = m.formatColis({ categorie: 'Baskets' }, ok2), h1 = m.formatColis({ categorie: 'Baskets' }, ok2.slice(0, 1));
    const hInc = m.formatColis({ categorie: 'Baskets' }, [...ok2, { categorie: 'Baskets', format: 'petit', incident: null }].slice(1));
    const ref = m.formatColis({ categorie: 'Baskets' }, [{ categorie: 'Baskets', format: 'moyen', incident: true, cause: 'format' }]);
    const trp = m.formatColis({ categorie: 'Baskets', transporteur: 'Mondial Relay' }, [...ok2.map((e) => ({ ...e, transporteur: 'Vinted Go' })), { categorie: 'Baskets', format: 'moyen', incident: true, cause: 'format', transporteur: 'Mondial Relay' }]);
    return t.format === 'petit' && t.certitude === 'table' && b.format === 'petit' && s.format === 'moyen' && s.certitude === 'doute' && sb.format === 'petit' && sb.certitude === 'doute'
      && inc.format === null && titreSeul.format === null && h.format === 'petit' && h.certitude === 'preuve' && h1.format === 'moyen' && hInc.format === 'moyen'
      && ref.format === 'grand' && trp.format === 'grand';
  };
  dit(juF(F), 'F1 le plus petit qui convient : t-shirt, bijou ⇒ petit ; sneakers en boîte ⇒ moyen (doute) ; sans boîte ⇒ petit ; catégorie absente ⇒ rien (jamais le titre) ; 2 envois sans incident en petit ⇒ petit (preuve) ; 1 seul ou un incident « pas su » ⇒ non ; moyen refusé ⇒ grand ; le même transporteur passe d’abord');
  const juP = (m) => m.lireReglageFormat(undefined) === 'plus_petit' && m.lireReglageFormat({ mode: 'n’importe' }) === 'plus_petit' && m.lireReglageFormat({ mode: 'moi' }) === 'moi'
    && m.proposerFormat({ article: { categorie: 'T-shirts' }, reglage: { mode: 'moi' } }) === null
    && m.proposerFormat({ article: { categorie: 'T-shirts' }, choixActuel: 'grand' }) === null
    && (m.proposerFormat({ article: { categorie: 'T-shirts' } }) || {}).format === 'petit';
  dit(juP(F), 'F2 réglage : défaut « le plus petit » ; « je choisis » ⇒ rien n’est posé ; un choix posé sur l’annonce n’est jamais écrasé');
  dit(F.SOURCES_FORMAT.length >= 2 && F.SOURCES_FORMAT.every((s) => /^https:\/\/www\.vinted\.fr\/help\/\d+$/.test(s.url) && s.lu === '2026-12-22') && !/\b\d+(?:[.,]\d+)?\s?(?:kg|g)\b/.test(lire('src/iaCinq/formatColis.js').replace(/\/\/.*$/gm, '')), 'F3 sources Vinted citées avec leur date ; aucun poids inventé dans la table');
  await mutation('le plus grand au lieu du plus petit', 'src/iaCinq/formatColis.js', 'const format = candidats[0];', 'const format = candidats[candidats.length - 1];', juF);
  await mutation('un incident « pas su » compte comme sans incident', 'src/iaCinq/formatColis.js', "e.format === f && e.incident === false", "e.format === f && e.incident !== true", juF);
  await mutation('le réglage « je choisis » ignoré', 'src/iaCinq/formatColis.js', 'if (lireReglageFormat(reglage) === MODES_FORMAT.moi) return null;', '', juP);
  await mutation('un choix posé écrasé', 'src/iaCinq/formatColis.js', 'if (FORMATS.includes(choixActuel)) return null;', '', juP);

  // ── S · LE RÉGLAGE : synchronisé, monté dans Paramètres, aucune question à la publication ──
  console.log('S · le réglage');
  const app = lire('src/App.jsx'), regl = lire('src/ecrans/Reglages.jsx'), ui = lire('src/iaCinq/IaCinq.jsx');
  const sync = (app.match(/const SYNC_KEYS = \[[\s\S]*?\n\];/) || [''])[0];
  dit(sync.includes(`'${F.CLE_FORMAT_COLIS}'`), 'S1 `vrm_format_colis` est dans SYNC_KEYS (le même réglage sur chaque appareil)');
  dit(/id:'format-colis'[^\n]*<ReglageFormatColis lire=\{\(\)=>load\(CLE_FORMAT_COLIS/.test(regl) && /items: \['imprimante', 'format-colis', 'carte-merci'[\],]/.test(lire('src/parametres/categoriesV4.js')), 'S2 la rangée « Format de colis » est montée dans Paramètres → Ventes → Colis, lue et écrite par la clé synchronisée');
  const fp = (ui.match(/export function FormatPropose[\s\S]*?\n}\n/) || [''])[0];
  dit(fp && !/onClick|<button|Segmente|role="radio"|confirm\(/.test(fp), 'S3 à la publication, le format est PROPOSÉ : aucune question, aucun bouton dans `FormatPropose`');

  // ── R · RELANCER ──
  console.log('R · relancer');
  const RL = await imp('src/iaCinq/annoncesALancer.js');
  const ann = (id, jours, ex = {}) => ({ site: 'vinted', compte: '11', id: String(id), enLigne: true, depuis: T - jours * J, favoris: 0, vues: 40, ...ex });
  const juR = (m) => {
    const l = m.annoncesALancer([ann(1, 30), ann(2, 21), ann(3, 40, { favoris: null }), ann(4, 40, { favoris: 1 }), ann(5, 40, { depuis: null }), ann(6, 40, { site: 'leboncoin' }), ann(7, 40, { enLigne: null }), ann(8, 50, { vues: null }), ann(9, 60)],
      { maintenant: T, memoire: { refus: { '11:9': T - 2 * J } } });
    return l.map((x) => x.id).join() === '8,1' && l[1].raison === 'vues_sans_favori' && l[0].raison === 'sans_favori';
  };
  dit(juR(RL), 'R1 en ligne > 21 j, zéro favori LU ⇒ à relancer ; favoris pas lus, date pas lue, 1 favori, autre site, « à confirmer », refusée il y a 2 j ⇒ dehors');
  const g1 = RL.regroupementDuJour([{ cle: 'a' }], {}, T), mem = RL.marquerPropose({}, T);
  dit(g1 && g1.n === 1 && RL.regroupementDuJour([{ cle: 'a' }], mem, T + 3600e3) === null && !!RL.regroupementDuJour([{ cle: 'a' }], mem, T + J), 'R2 le robot : AU PLUS un regroupement par jour');
  const art = { id: '55', compte: '11', titre: 'nike air max 90 42', description: 'Très bon état, portées 3 fois.', marque: 'Nike', modele: 'Air Max 90', couleur: 'Blanc', taille: '42', categorie: 'Baskets', photos: ['a', 'b', 'c'], prix: 60 };
  const juV = (m) => {
    const bon = m.validerProposition(art, { titre: 'Nike Air Max 90 Blanc taille 42', motsCles: ['nike', 'air max 90', 'adidas', 'neuf'] });
    return !!bon && bon.motsCles.join() === 'nike,air max 90' && m.validerProposition(art, { titre: 'Nike Air Max 90 neuve sans défaut', motsCles: [] }) === null
      && m.validerProposition(art, { titre: 'Nike Air Max 90 style Adidas', motsCles: [] }) === null && m.validerProposition(art, { titre: 'nike air max 90 42', motsCles: [] }) === null;
  };
  dit(juV(RL), 'R3 la proposition (IA ou règles) : seuls SES mots ; un mot inventé (« neuve », « défaut ») ou une autre marque ⇒ refusée ; mots-clés filtrés');
  const pr = RL.propositionParRegles(art), cmd = RL.commandeRelance(art, pr);
  dit(!!pr && pr.titre === 'Nike Air Max 90 Blanc taille 42' && cmd && cmd.geste === 'modifier' && !('prix' in cmd.args) && /#nike/.test(cmd.args.description) && RL.descriptionAvecMots(cmd.args.description, ['x']).split('#').length === 2,
    'R4 sans IA, par règles ; la commande est une MODIFICATION (titre, description), jamais le prix ; la ligne de mots-clés est remplacée, jamais doublée', cmd);
  dit((RL.couvertureProposee(art) || {}).index === 1 && (RL.couvertureProposee(art, () => 2) || {}).index === 2 && RL.couvertureProposee(art, () => 0) === null && RL.couvertureProposee({ photos: ['a'] }) === null, 'R5 une autre couverture : la meilleure photo si la règle est fournie, sinon la suivante ; déjà la meilleure ou une seule photo ⇒ rien');
  const ventes5 = [50, 48, 52, 47, 49].map((p) => ({ prix: p, marque: 'Nike', categorie: 'Hommes > Chaussures > Baskets' }));
  const juD = (m) => {
    const a0 = { prix: 62, marque: 'Nike', categorie: 'Baskets' };
    const sansComp = m.diagnosticAnnonce(a0, ventes5.slice(0, 2)), autreMarque = m.diagnosticAnnonce(a0, ventes5.map((v) => ({ ...v, marque: 'Adidas' })));
    const prixHaut = m.diagnosticAnnonce(a0, ventes5), normal = m.diagnosticAnnonce({ ...a0, prix: 51, scorePhoto: 0.8 }, ventes5);
    const photo = m.diagnosticAnnonce({ ...a0, prix: 51, scorePhoto: { nettete: 0.2, lumiere: 0.3, cadrage: 0.5, fond: 0.4 } }, ventes5);
    const sansScore = m.diagnosticAnnonce({ ...a0, prix: 51 }, ventes5);
    return !sansComp.causes.includes('prix') && !autreMarque.causes.includes('prix') && prixHaut.causes.join() === 'prix' && prixHaut.prix.ecart === 27 && prixHaut.prix.n === 5 && prixHaut.geste === 'ajuster_prix'
      && normal.causes.length === 0 && normal.geste === 'relancer_titre' && photo.causes.join() === 'photos' && photo.geste === 'relancer_photo' && sansScore.causes.length === 0;
  };
  dit(juD(RL), 'R6 diagnostic : sans assez de comparables (ni d’une autre marque) ⇒ pas de cause « prix » ; 27 % au-dessus de 5 ventes ⇒ « prix » ; photos bonnes et prix normal ⇒ pas de cause claire ; score bas ⇒ « photos » ; score absent ⇒ rien d’inventé');
  await mutation('favoris pas lus comptés comme zéro', 'src/iaCinq/annoncesALancer.js', 'if (favoris !== 0) continue;', 'if (favoris > 0) continue;', juR);
  await mutation('plusieurs regroupements par jour', 'src/iaCinq/annoncesALancer.js', 'if (memoire && memoire.jour === j) return null;', '', (m) => RL.regroupementDuJour.length && m.regroupementDuJour([{ cle: 'a' }], m.marquerPropose({}, T), T + 3600e3) === null);
  await mutation('mots inventés acceptés', 'src/iaCinq/annoncesALancer.js', "if (motsDe(titre).some((m) => !faits.has(m) && !LIENS.has(m))) return null;", '', juV);
  await mutation('le prix part avec la relance', 'src/iaCinq/annoncesALancer.js', "const args = { id: str(a.id) };", "const args = { id: str(a.id), prix: a.prix };", (m) => { const c = m.commandeRelance(art, m.propositionParRegles(art)); return c && !('prix' in c.args); });
  await mutation('prix jugé sans comparables', 'src/iaCinq/annoncesALancer.js', 'if (comp.length >= COMPARABLES_MIN)', 'if (comp.length >= 1)', juD);

  // ── V · VÉRIFIER AVANT DE PUBLIER ──
  console.log('V · vérifier avant de publier');
  const V = await imp('src/iaCinq/verifierAnnonce.js');
  const propre = { titre: 'Nike Air Max 90 blanc taille 42', description: 'Très bon état, portées trois fois. Nike d’origine.', marque: 'Nike', categorie: 'Hommes > Chaussures > Baskets', etat: 'Très bon état', prix: 60, photos: ['a'], motsCles: ['nike', 'airmax'] };
  const juVa = (m) => {
    const ok = m.verifierAnnonce(propre);
    const sansPhoto = m.verifierAnnonce({ ...propre, photos: [] }), sansPrix = m.verifierAnnonce({ ...propre, prix: 0 });
    const style = m.verifierAnnonce({ ...propre, marque: 'Adidas', titre: 'Basket blanche style Nike', description: 'Façon Nike, très bon état.', motsCles: ['adidas', 'nike'] });
    const maj = m.verifierAnnonce({ ...propre, titre: 'NIKE AIR MAX 90 BLANC' }), coord = m.verifierAnnonce({ ...propre, description: 'Écris-moi au 06 12 34 56 78 ou sur WhatsApp' });
    const cat = m.verifierAnnonce({ ...propre, titre: 'Pull Nike gris', categorie: 'Hommes > Chaussures > Baskets' }), contre = m.verifierAnnonce({ ...propre, description: 'Réplique parfaite' });
    const cStyle = style.find((p) => p.code === 'marque_autre' && p.champ === 'titre');
    return ok.length === 0 && m.peutPublier(ok) && sansPhoto[0].code === 'photo_manquante' && sansPhoto[0].niveau === 'bloquant' && !m.peutPublier(sansPhoto)
      && sansPrix.some((p) => p.code === 'prix_manquant' && p.niveau === 'bloquant')
      && !!cStyle && m.appliquerCorrection({ ...propre, titre: 'Basket blanche style Nike' }, cStyle).titre === 'Basket blanche' && style.some((p) => p.code === 'marque_autre_mots_cles') && m.peutPublier(style)
      && maj.some((p) => p.code === 'majuscules' && p.correction.valeur === 'Nike air max 90 blanc') && m.peutPublier(maj) && coord.some((p) => p.code === 'coordonnees' && !/06/.test(p.correction.valeur))
      && cat.some((p) => p.code === 'categorie_incoherente') && contre.some((p) => p.code === 'mot_interdit') && m.peutPublier(contre);
  };
  dit(juVa(V), 'V1 annonce propre ⇒ rien ; photo ou prix manquant ⇒ BLOQUANT ; « style Nike » sur un Adidas ⇒ avertissement + correction d’un toucher ; majuscules, coordonnées, catégorie incohérente, contrefaçon ⇒ avertis, jamais bloquants');
  dit(V.SOURCES_VERIFIER.every((s) => /^https:\/\/www\.vinted\.fr\//.test(s.url) && s.lu === '2026-12-22'), 'V2 sources Vinted citées avec leur date');
  await mutation('un avertissement bloque', 'src/iaCinq/verifierAnnonce.js', "pousse('majuscules', 'avertissement'", "pousse('majuscules', 'bloquant'", juVa);
  await mutation('la photo manquante ne bloque plus', 'src/iaCinq/verifierAnnonce.js', "pousse('photo_manquante', 'bloquant', 'photos');", '', juVa);
  await mutation('la propre marque comptée comme « autre »', 'src/iaCinq/verifierAnnonce.js', 'const marque = marqueDe(a);', "const marque = '';", juVa);

  // ── D · PUBLIÉ DEUX FOIS ──
  console.log('D · publié deux fois');
  const D = await imp('src/iaCinq/doublonsAnnonces.js');
  const vingt = (i, ex = {}) => ({ site: 'vinted', compte: String(i % 3), compteNom: 'c' + (i % 3), id: String(9000 + i), enLigne: true, titre: 'Nike Air Max 90 blanc 42', marque: 'Nike', taille: '42', photos: ['05_p' + i + '/1.jpg'], ...ex });
  const hx = (c) => c.repeat(96);
  const juDb = (m) => {
    const cinquante = Array.from({ length: 50 }, (_, i) => vingt(i));
    const photo = m.doublonsAnnonces([vingt(1, { photos: ['x/1.jpg'] }), vingt(2, { photos: ['x/1.jpg'] }), vingt(3)]);
    const marque = m.doublonsAnnonces([vingt(1, { marqueVrm: 'k604622' }), vingt(2, { marqueVrm: 'K604622', site: 'leboncoin' })]);
    const emp = m.doublonsAnnonces([vingt(1, { empreinte: hx('a') }), vingt(2, { empreinte: hx('a') })]);
    const horsLigne = m.doublonsAnnonces([vingt(1, { photos: ['x/1.jpg'] }), vingt(2, { photos: ['x/1.jpg'], enLigne: false })]);
    return m.doublonsAnnonces(cinquante).length === 0 && photo.length === 1 && photo[0].sur && photo[0].annonces.length === 2 && !photo[0].memeCompte
      && marque.length === 1 && marque[0].sur && emp.length === 1 && !emp[0].sur && emp[0].preuves.join() === 'empreinte' && horsLigne.length === 0;
  };
  dit(juDb(D), 'D1 50 articles au même titre, marque et taille sans photo commune ⇒ AUCUN groupe ; même photo exacte (deux comptes) ⇒ sûr ; même marque VRM (deux sites) ⇒ sûr ; empreinte proche ⇒ « semble » ; hors ligne ⇒ ignorée');
  const srcD = lire('src/iaCinq/doublonsAnnonces.js').replace(/\/\/.*$/gm, '');
  dit(!/a\.titre|a\.title|a\.taille|a\.size|a\.marque\b|a\.brand/.test(srcD) && !/supprim|masquer|fetch\(|sbGet|supabase/i.test(srcD), 'D2 le titre, la marque et la taille ne sont jamais lus ; aucune suppression ni masquage d’ici');
  await mutation('l’empreinte vaut une identité', 'src/iaCinq/doublonsAnnonces.js', "Object.freeze(['photo', 'marque'])", "Object.freeze(['photo', 'marque', 'empreinte'])", juDb);
  await mutation('la photo n’est plus une preuve', 'src/iaCinq/doublonsAnnonces.js', "if (parPhoto.has(ph)) lie(i, parPhoto.get(ph), 'photo');", "if (false) lie(i, 0, 'photo');", juDb);

  // ── L · LOTS ──
  console.log('L · lots');
  const L = await imp('src/iaCinq/lotsPossibles.js');
  const fav = (compte, r, it, ex = {}) => ({ compte, receiver: r, pseudo: 'marie', itemId: it, prix: 40, mini: 30, enVente: true, ...ex });
  const juL = (m) => {
    const a = m.lotsPossibles([fav('11', '7', '1'), fav('11', '7', '2'), fav('11', '7', '3')], { taux: 10 });
    const deuxComptes = m.lotsPossibles([fav('11', '7', '1'), fav('22', '7', '2')]);
    const sansPl = m.lotsPossibles([fav('11', '7', '1'), fav('11', '7', '2', { mini: null, achat: null })]);
    const plancherHaut = m.lotsPossibles([fav('11', '7', '1', { mini: 39 }), fav('11', '7', '2', { mini: 39 })], { taux: 50 });
    const pasEnVente = m.lotsPossibles([fav('11', '7', '1'), fav('11', '7', '2', { enVente: null })]);
    return a.lots.length === 1 && a.lots[0].n === 3 && a.lots[0].prix === 10800 && a.lots[0].prix >= a.lots[0].plancher && deuxComptes.lots.length === 0
      && sansPl.lots.length === 0 && sansPl.ecartes[0].raison === 'plancher_inconnu' && plancherHaut.lots[0].prix === 7800 && pasEnVente.lots.length === 0;
  };
  dit(juL(L), 'L1 3 articles du même compte ⇒ lot (somme − remise) ; jamais sous la somme des planchers ; deux comptes ⇒ pas de lot ; un article sans plancher ⇒ pas de lot ; un article pas prouvé en vente ⇒ ne compte pas');
  const lot = L.lotsPossibles([fav('11', '7', '1'), fav('11', '7', '2')], { taux: 10 }).lots[0];
  const juM = (m) => {
    const faux = m.messageLot(lot, { texteIA: 'Bonjour, le lot à 60 € ?' }), bon = m.messageLot(lot, { texteIA: 'Bonjour Marie, les deux pour 72 € ?' });
    return faux.de !== 'ia' && m.montantsDuTexte(faux.texte).every((x) => x === lot.prix) && bon.de === 'ia' && m.offreDuLot(lot).prix * 100 === lot.prix
      && !m.messageLotValide('Le lot à 72 € au lieu de 80 €', lot.prix) && m.montantsDuTexte('7200 € ou €72,5 ou 72 euros').join() === '720000,7250,7200';
  };
  dit(juM(L), 'L2 le montant du texte = celui de l’offre : un texte de l’IA à un autre montant est refusé (le modèle le remplace) ; deux montants ⇒ refusé');
  dit(/import \{ lrOffreLot, lrReglageLot \} from '\.\.\/lotRelance\.js'/.test(lire('src/iaCinq/lotsPossibles.js')), 'L3 le prix du lot vient de la règle existante (`lrOffreLot`), jamais recopiée');
  await mutation('un lot qui mêle deux comptes', 'src/iaCinq/lotsPossibles.js', "const k = compte + '|' + r;", "const k = r;", juL);
  await mutation('un montant faux accepté', 'src/iaCinq/lotsPossibles.js', 'm.every((x) => x === Number(prixC))', 'm.length > 0', juM);

  // L4 · la remise de lot qui s'ajuste (option éteinte par défaut)
  const hist = (taux, n, vendus) => Array.from({ length: n }, (_, i) => ({ taux, resultat: i < vendus ? 'vendu' : (i % 2 ? 'refuse' : 'sans_reponse') }));
  const juRa = (m) => {
    const h = [...hist(10, 10, 6), ...hist(15, 10, 7), ...hist(20, 10, 7)];
    const eteint = m.remiseLotApprise(h, { taux: 15 }), appris = m.remiseLotApprise(h, { taux: 15, ajuster: true, min: 5, max: 30 });
    const peu = m.remiseLotApprise([...hist(10, 9, 9), ...hist(15, 9, 2)], { taux: 15, ajuster: true, min: 5, max: 30 });
    const bornes = m.remiseLotApprise([...hist(5, 10, 9), ...hist(12, 10, 9)], { taux: 15, ajuster: true, min: 10, max: 30 });
    const pasSu = m.remiseLotApprise(hist(10, 10, 10).map((x, i) => (i < 5 ? { ...x, resultat: 'en_cours' } : x)), { taux: 15, ajuster: true, min: 5, max: 30 });
    const planchers = m.lotsPossibles([fav('11', '7', '1', { mini: 38 }), fav('11', '7', '2', { mini: 38 })], { taux: 15, ajuster: true, min: 5, max: 50 }, { historique: hist(50, 10, 10) });
    return eteint.taux === 15 && eteint.de === 'reglage' && appris.taux === 10 && appris.de === 'appris' && appris.preuves.map((p) => p.taux + ':' + p.vendus + '/' + p.n).join() === '10:6/10,15:7/10,20:7/10'
      && peu.taux === 15 && peu.de === 'reglage' && bornes.taux === 12 && pasSu.de === 'reglage' && planchers.lots[0].prix === 7600 && planchers.lots[0].taux === 50;
  };
  dit(juRa(L), 'L4 remise apprise : éteinte par défaut ⇒ la réglée ; 10 % : 6/10, 15 % : 7/10 ⇒ 10 % suffit (preuve) ; moins de 10 lots mesurés ⇒ la réglée ; toujours dans SES bornes ; un résultat pas lu ne compte pas ; jamais sous la somme des planchers');
  await mutation('moins de N lots suffisent', 'src/iaCinq/lotsPossibles.js', 'x.n >= LOTS_MESURES_MIN', 'x.n >= 1', juRa);
  await mutation('bornes ignorées', 'src/iaCinq/lotsPossibles.js', 't < bmin || t > bmax || ', '', juRa);
  await mutation('allumée par défaut', 'src/iaCinq/lotsPossibles.js', 'if (r.ajuster !== true) return base;', '', juRa);

  // ── M · VENDU SUR UN COMPTE VINTED ⇒ MASQUÉ SUR SES AUTRES COMPTES VINTED ──
  console.log('M · vendu sur un compte Vinted ⇒ masqué sur ses autres comptes');
  const RA = await imp('src/reglesAuto.js'), BS = await imp('src/bilanSynchronisation.js'), RP = await imp('src/retirerPartout.js'), DC = await imp('src/deuxComptes.js');
  // 50 articles identiques (même titre) sur deux comptes : la moitié vendue sur le compte A, l'autre moitié en ligne sur B, N° différents, aucune photo commune.
  const base50 = () => { const numeros = {}, annonces = [], ventes = []; for (let i = 0; i < 50; i++) { const a = String(70000 + i), b = String(80000 + i); numeros[a] = { numero: String(i + 1), photoK: `05_a${i}/1` }; numeros[b] = { numero: String(i + 101), photoK: `05_b${i}/1` };
    annonces.push({ id: a, numero: String(i + 1), plateforme: 'Vinted', compte: '111', titre: 'Nike Air Max 90 blanc 42', active: false }, { id: b, numero: String(i + 101), plateforme: 'Vinted', compte: '222', titre: 'Nike Air Max 90 blanc 42', active: true });
    ventes.push({ id: a, numero: String(i + 1), plateforme: 'Vinted', engagee: true }); } return { numeros, annonces, ventes, manques: [], completes: [], memes: DC.memesPairesFiches(numeros, []) }; };
  const juMa = (ra) => {
    const d0 = base50(), l0 = ra.listeMasquerAilleurs(d0, BS.articlesVendusAilleurs(d0), T);
    const d1 = base50(); d1.numeros['80003'].photoK = '05_a3/1'; d1.numeros['80003'].numero = '4'; d1.annonces.find((a) => a.id === '80003').numero = '4'; d1.memes = DC.memesPairesFiches(d1.numeros, []);
    const l1 = ra.listeMasquerAilleurs(d1, BS.articlesVendusAilleurs(d1), T), l1off = ra.listeMasquerAilleurs(d1, BS.articlesVendusAilleurs(d1), T, { vintedComptes: false });
    const d2 = base50(); d2.numeros['80003'].photoK = '05_a3/1'; d2.numeros['80003'].numero = '4'; d2.annonces.find((a) => a.id === '80003').numero = '4'; d2.memes = DC.memesPairesFiches(d2.numeros, []); d2.ventes = d2.ventes.filter((v) => v.id !== '70003');
    const l2 = ra.listeMasquerAilleurs(d2, BS.articlesVendusAilleurs(d2), T);
    return l0.items.length === 0 && l1.items.length === 1 && l1.items[0].id === '80003' && l1.items[0].uid === '222' && Object.keys(l1.items[0]).every((k) => ['id', 'uid', 'num', 'site', 'compteVinted'].includes(k))
      && l1off.items.length === 0 && l2.items.length === 0 && l2.complet === true && { l1, l2 };
  };
  const res = juMa(RA);
  dit(!!res, 'M1 50 articles identiques sans photo commune ⇒ RIEN à masquer ; même photo (fiche) sur un autre compte ⇒ masquée sur CE compte seulement ; réglage éteint ⇒ rien ; vente annulée ⇒ hors de la liste complète');
  if (res) {
    const dressing = (hidden) => ({ capturedAt: new Date(T - 60e3).toISOString(), items: [{ id: '80003', is_hidden: hidden, is_closed: false, is_draft: false }] });
    const aB = RA.masquerAFaire({ liste: res.l1, dressing: dressing(false), registre: {}, uid: '222', maintenant: T }), aA = RA.masquerAFaire({ liste: res.l1, dressing: dressing(false), registre: {}, uid: '111', maintenant: T });
    const de = RA.masquerAFaire({ liste: res.l2, dressing: dressing(true), registre: { 80003: { uid: '222', etat: 'masquee' } }, uid: '222', maintenant: T });
    dit(aB.masquer.join() === '80003' && aA.masquer.length === 0 && de.demasquer.join() === '80003' && !('supprimer' in aB), 'M2 l’extension (sa règle, inchangée) masque seulement sur le compte de l’ONGLET ; vente annulée ⇒ démasquée ; aucune suppression');
  }
  const d3 = base50(); d3.annonces.find((a) => a.id === '80003').numero = '4'; d3.numeros['80003'].numero = '4';
  const rp3 = RP.listeRetirerPartout(d3, T), l3 = RA.listeMasquerAilleurs(d3, BS.articlesVendusAilleurs(d3), T);
  dit(rp3.pasSurs.some((p) => p.id === '80003' && p.raison === 'vinted-compte') && !l3.items.length && !rp3.items.some((p) => p.id === '80003'), 'M3 même N° sur un autre compte, sans photo commune ⇒ rien d’automatique, une ligne « pas sûr » dans « Retirée partout »', rp3.pasSurs);
  dit(RA.autresComptesVinted(null) && RA.autresComptesVinted({}) && !RA.autresComptesVinted({ vintedComptes: false }), 'M4 même réglage que « retirer partout », allumé par défaut : seul SON `false` l’éteint');
  await mutation('les comptes Vinted exclus (l’ancienne règle)', 'src/reglesAuto.js', "(v.plateforme !== 'Vinted' || (vintedComptes === true && String(v.id) !== String(l.id)))", "v.plateforme !== 'Vinted'", (m) => !!juMa(m));
  await mutation('le réglage ignoré', 'src/reglesAuto.js', 'vintedComptes === true && String(v.id)', 'String(v.id)', (m) => !!juMa(m));

  console.log(`\n${rouges ? '❌' : '✅'} audit-ia-cinq-idees : ${verts} verts, ${rouges} rouge(s)`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.log('❌ audit-ia-cinq-idees : ' + (e && e.stack || e)); process.exit(1); });
