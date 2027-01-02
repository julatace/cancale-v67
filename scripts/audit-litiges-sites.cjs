// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT : « RETOURS ET LITIGES » DANS L'ESPACE D'UN SITE, VENTES ET ACHATS (24 déc. 2026, lot litiges-sites)
//         node scripts/audit-litiges-sites.cjs [--prouve]
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien : « Pour les ventes ET les achats, il faut un côté litiges, à chaque fois, dans chaque plateforme » ; « pour les achats,
// par exemple sur Kops, qu'on puisse avoir les bordereaux des retours » ; « pour un achat, pas forcément de dossier de preuves :
// tout adapté au cas ».
// L'audit EXÉCUTE la vraie chaîne, sur des données INVENTÉES à la forme rangée par l'extension et par les règles :
//   lignes Kops (`harvest_*_retours_tiers_t3`, `harvest_*_bordretour_tiers_{tx}`) → src/kopsRetours.js `bordsDeKops`
//   → src/retoursAchat.js `retoursAchat` → src/litigesTousSites.js `litigesEtRetours` (+ les cartes de vente de `litigesDesVentes`)
//   → src/litiges/litigesSite.js `litigesDuSiteSens` (le module jugé, chargé depuis une COPIE pour les mutations).
//   A1 chaque fiche est dans SON site et SON sens (Vinted vente, eBay vente, Vinted achat ; eBay achat = « jamais vu », vide) ;
//   A2 les champs suivent le CAS : vente ⇒ réclamation, date limite, preuves, dossier ; achat (retour) ⇒ bordereau, date limite,
//      point, suivi, montant, JAMAIS dossier ni preuves ; achat (litige qu'il ouvre) ⇒ ses photos, jamais le dossier ;
//   A3 Kops : le PDF rangé ⇒ « Bordereau de retour » prêt (lu sur Kops) ; pas de PDF ⇒ « pas encore récupéré » + le lien de Kops ;
//   A4 IDENTITÉ : deux retours au MÊME titre restent deux fiches, chacune SON bordereau ; un litige d'achat au même titre mais autre
//      n° n'est pas fondu ; au MÊME n° il ne fait qu'une fiche ;
//   A5 la date limite : LUE seulement (texte et date lisible), sinon null (« — ») ;
//   A6 trois états : rien encore ⇒ encours ; site jamais lu ⇒ « jamais-vu » ; lecture ratée ⇒ passu (jamais « aucun ») ;
//   A7 ce que le groupe des colis retour montre déjà (par identité) est écarté et compté (une place par retour) ;
//   A8 « Nouveau » : un genre par site et sens, sur l'onglet Ventes / Achats / eBay · Retours de CE site (src/vu/nouveaute.js) ;
//   B  le branchement : Ventes (case Retours et litiges) et Achats (case Retours) rendent le côté du site ; eBay · Retours pose le
//      genre ; textes par tr() dans les 5 langues ; « article », jamais « paire ».
// `--prouve` : chaque mutation doit rendre l'audit ROUGE. Exécuté sur l'arbre d'avant (VRM_RACINE=…) : ROUGE (le module n'existe pas).
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = process.argv.includes('--prouve');
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
// Une copie (mutée ou non) chargée À CÔTÉ de l'original (ses imports relatifs restent justes).
const charger = async (rel, texte) => {
  const dir = path.dirname(path.join(R, rel));
  const tmp = path.join(dir, `.audit-lsi-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(tmp, texte);
  try { return await import('file://' + tmp); } finally { try { fs.unlinkSync(tmp); } catch (_) {} }
};
const importer = (rel) => import('file://' + path.join(R, rel));

const H = 3600e3, J = 24 * H;
const T0 = Date.now();
const iso = (d) => new Date(T0 + d).toISOString();
const jour = (d) => new Date(T0 + d).toISOString().slice(0, 10);
const UID = '00000000-0000-4000-8000-00000000aaaa';
// Deux retours Kops au MÊME titre (A4), le PDF du premier seulement (A3).
const TX1 = '7600000001', TX2 = '7600000002', TX3 = '7600000003', TX4 = '7600000004';
const lignesKops = () => [{ id: `harvest_${UID}_retours_tiers_t3`, retours: {
  [TX1]: { tx: TX1, conv: '86000001', limite: jour(6 * J), lien: 'https://api.kops.gg/api/buying/files/r1.pdf', transporteur: 'Mondial Relay', compte: 'achat_lea', statut: 'Problème après la livraison', litige: true, page: 'https://kops.gg/buying/inbox', maj: iso(-H) },
  [TX2]: { tx: TX2, conv: '86000002', limite: jour(4 * J), transporteur: 'Mondial Relay', compte: 'achat_lea', statut: 'Livrée', page: 'https://kops.gg/buying/inbox', maj: iso(-2 * H) } },
  convs: { 86000001: { tx: TX1, statut: 'Problème après la livraison', litige: true } } },
  // Souk (t4, ext. 5.753) : la même forme ; avant le 24 déc. l'app l'écartait (`viaDe` ne connaissait que t1/t2/t3).
  { id: `harvest_${UID}_retours_tiers_t4`, retours: { [TX4]: { tx: TX4, conv: '86000004', limite: jour(5 * J), page: 'https://souk.to/inbox', compte: 'achat_lea', maj: iso(-H) } }, convs: {} }];
const lignesPdf = () => [{ id: `harvest_${UID}_bordretour_tiers_${TX1}`, transaction: TX1, pdf: 'true', receivedAt: iso(-H) }];
const commandes = () => [
  { transaction_id: TX1, title: 'Même modèle 42', status: 'Livrée', conversation_id: '86000001', date: iso(-10 * J) },
  { transaction_id: TX2, title: 'Même modèle 42', status: 'Livrée', conversation_id: '86000002', date: iso(-9 * J) },
];
// Les cartes de VENTE telles que `litigesDesVentes` les rend (src/litigesEcran.js).
const ventes = () => ({ etat: 'lu', anciennes: [], manques: ['Leboncoin', 'Vestiaire'], cartes: [
  { cle: 'v:9501', plateforme: 'vinted', genre: 'retour', tx: '9501', num: '21', titre: 'Article A', limite: null, limiteTexte: '', presse: false, depassee: false, etape: 'En transit',
    geste: { url: 'https://www.vinted.fr/inbox/c1', libelle: 'Suivre le retour sur Vinted' }, depuis: iso(-3 * J), preuves: { photo: { etat: 'ok', src: 'https://images1.vinted.net/t/x/f800/p.jpeg' }, suivi: { etat: 'ok' }, bordereau: { etat: 'manque' }, carton: { etat: 'passu' } } },
  { cle: 'v:9502', plateforme: 'vinted', genre: 'probleme', tx: '9502', num: '22', titre: 'Article B', limite: iso(J), limiteTexte: '25 déc.', presse: true, depassee: false,
    geste: { url: 'https://www.vinted.fr/inbox/c2', libelle: 'Répondre sur Vinted' }, depuis: iso(-J), preuves: { photo: { etat: 'manque' }, suivi: { etat: 'ok' }, bordereau: { etat: 'ok' }, carton: { etat: 'manque' } } },
  { cle: 'v:9503', plateforme: 'vinted', genre: 'annulation', tx: '9503', num: '', titre: 'Article C', limite: 'pas une date', limiteTexte: '26 déc.', presse: false, depassee: false,
    geste: { url: 'https://www.vinted.fr/inbox/c3', libelle: 'Accepter ou refuser sur Vinted' }, depuis: iso(-J) },
  { cle: 'ebay:5551', plateforme: 'ebay', genre: 'retour', tx: '', num: '40', titre: 'Article eBay', limite: iso(2 * J), limiteTexte: '26 déc.', presse: false, depassee: false,
    geste: { url: 'https://www.ebay.fr/rt/ReturnDetails?returnId=5551', libelle: 'Répondre sur eBay' }, depuis: iso(-J) },
], plateformes: [{ site: 'vinted', etat: 'lu', raison: '' }, { site: 'ebay', etat: 'lu', raison: '' }, { site: 'leboncoin', etat: 'jamais-vu', raison: 'jamais vu' }, { site: 'vestiaire', etat: 'jamais-vu', raison: '' }] });
// Les lignes d'ACHAT de `litigesEnCours` (src/litiges.js, sens « achat ») : un litige au même titre qu'un retour Kops mais un AUTRE n°,
// et un litige au MÊME n° que le retour Kops 1 (fondu : une fiche).
const litigesAchat = () => ({ etat: 'lu', manques: [], lignes: [
  { cle: 'v:' + TX3, plateforme: 'vinted', sens: 'achat', genre: 'probleme', tx: TX3, conv: '86000003', titre: 'Même modèle 42', limite: iso(3 * J), presse: false, depassee: false, ancien: false, geste: { url: 'https://www.vinted.fr/inbox/86000003', libelle: 'Répondre sur Vinted' }, recuLe: iso(-J) },
  { cle: 'v:' + TX1, plateforme: 'vinted', sens: 'achat', genre: 'retour', tx: TX1, conv: '86000001', titre: 'Même modèle 42', limite: null, presse: false, depassee: false, ancien: false, geste: { url: 'https://www.vinted.fr/inbox/86000001', libelle: 'Renvoyer sur Vinted' }, recuLe: iso(-J) },
  { cle: 'v:9999', plateforme: 'vinted', sens: 'vente', genre: 'retour', tx: '9999', titre: 'pas un achat', limite: null, ancien: false, geste: { url: 'https://www.vinted.fr/inbox' } },
] });

async function chaine() {
  const K = await importer('src/kopsRetours.js');
  const RA = await importer('src/retoursAchat.js');
  const LT = await importer('src/litigesTousSites.js');
  const bords = K.bordsDeKops(lignesKops(), lignesPdf());
  const res = RA.retoursAchat({ bords, demandes: [], achats: commandes(), remb: [], transp: new Map(), track: [] });
  const cl = RA.classerRetoursAchat(res, {});
  const achats = { ...res, cartes: cl.actifs };
  return { bords, res, tous: LT.litigesEtRetours({ ventes: ventes(), achats }) };
}

async function verifier(SRC, NOUV, BR) {
  let ko = 0;
  const dit = (c, m) => { if (!c) { ko++; if (!PROUVE) console.log('  ❌ ' + m); } else if (process.env.BAVARD) console.log('  ✅ ' + m); };
  if (!SRC) { dit(false, 'A0 src/litiges/litigesSite.js existe'); return ko; }
  let M; try { M = await charger('src/litiges/litigesSite.js', SRC); } catch (e) { dit(false, 'A0 le module se charge : ' + e.message); return ko; }
  if (typeof M.litigesDuSiteSens !== 'function') { dit(false, 'A0 litigesDuSiteSens existe'); return ko; }
  let C; try { C = await chaine(); } catch (e) { dit(false, 'A0 la chaîne des règles tourne : ' + e.message); return ko; }
  const de = (site, sens, extra = {}) => M.litigesDuSiteSens({ tous: C.tous, achats: litigesAchat(), litigesOutil: null, montantDe: (o) => (o && o.transaction_id === TX2 ? 52.4 : null), site, sens, ...extra });
  const vv = de('vinted', 'vente'), ve = de('ebay', 'vente'), va = de('vinted', 'achat'), ea = de('ebay', 'achat'), la = de('leboncoin', 'vente');
  // A1
  dit(vv.fiches.length === 3 && vv.fiches.every((f) => f.site === 'vinted' && f.sens === 'vente'), 'A1 Vinted · ventes : 3 fiches de vente Vinted — ' + vv.fiches.map((f) => f.cle).join(','));
  dit(ve.fiches.length === 1 && ve.fiches[0].identite.sorte === 'retour-ebay' && ve.fiches[0].identite.valeur === '5551', 'A1 eBay · ventes : le retour eBay, par SON n° de retour');
  dit(va.fiches.every((f) => f.sens === 'achat' && f.site === 'vinted') && va.fiches.length === 4, 'A1 Vinted · achats : 2 retours Kops + 1 retour Souk + 1 litige d’achat — ' + va.fiches.map((f) => f.cle).join(','));
  dit(!va.fiches.some((f) => f.cle.includes('9999')), 'A1 une ligne de VENTE de litigesEnCours n’entre jamais côté achats');
  dit(ea.etat === 'jamais-vu' && ea.fiches.length === 0, 'A1 eBay · achats : « jamais vu », aucune fiche — ' + ea.etat);
  // A2
  const fv = (cas) => vv.fiches.find((f) => f.cas === cas), fa = (k) => va.fiches.find((f) => f.identite.valeur === k);
  dit(fv('retour') && ['reclamation', 'limite', 'retourARecevoir', 'preuves', 'dossier'].every((k) => fv('retour').champs.includes(k)) && fv('retour').dossier === true, 'A2 vente · retour : réclamation, date limite, retour à recevoir, preuves, dossier');
  dit(fv('litige') && fv('litige').champs.includes('dossier') && Array.isArray(fv('litige').preuves) && fv('litige').preuves.filter((p) => p.etat === 'ok').length === 2, 'A2 vente · réclamation : dossier, preuves comptées (2 rangées)');
  dit(fv('annulation') && !fv('annulation').champs.includes('dossier') && !fv('annulation').champs.includes('preuves'), 'A2 vente · annulation : ni dossier ni preuves');
  const r1 = fa(TX1), r2 = fa(TX2), l3 = fa(TX3);
  dit(r1 && r1.cas === 'retour' && ['bordereau', 'limite', 'point', 'suivi', 'montant'].every((k) => r1.champs.includes(k)), 'A2 achat · retour : bordereau, date limite, point, suivi, montant');
  dit(va.fiches.every((f) => !f.champs.includes('dossier') && !f.champs.includes('preuves') && !f.dossier), 'A2 achat : JAMAIS de dossier ni de preuves de vendeur');
  dit(l3 && l3.cas === 'litige' && l3.champs.includes('photosAchat') && l3.photosAchat === true, 'A2 achat · litige qu’il ouvre : « tes photos de l’article reçu »');
  dit(r2 && r2.montant && r2.montant.etat === 'attendu' && r2.montant.valeur === 52.4 && r1.montant.etat === 'passu', 'A2 montant à récupérer : lu sur SA commande, sinon « pas su »');
  // A3
  dit(r1 && r1.bordereau.etat === 'pret' && r1.bordereau.via === 'kops' && r1.carte && r1.carte.ligne === `harvest_${UID}_bordretour_tiers_${TX1}`, 'A3 Kops : PDF rangé ⇒ bordereau prêt, SA ligne — ' + JSON.stringify(r1 && r1.bordereau));
  dit(r2 && r2.bordereau.etat === 'pas-recupere' && /^https:\/\/kops\.gg\//.test(r2.bordereau.lien || ''), 'A3 Kops : pas de PDF ⇒ « pas encore récupéré » + le lien de Kops — ' + JSON.stringify(r2 && r2.bordereau));
 const r4 = fa(TX4);
  dit(r4 && r4.bordereau.etat === 'pas-recupere' && r4.bordereau.via === 'souk' && /^https:\/\/souk\.to\//.test(r4.bordereau.lien || ''), 'A3 Souk (t4) : son retour montré, « Ouvrir dans Souk » — ' + JSON.stringify(r4 && r4.bordereau));
  dit(r1 && r1.point === '' && r1.transporteur === 'Mondial Relay', 'A3 où déposer : le transporteur lu, aucun point inventé');
  dit(r1 && r1.litigeOutil && r1.litigeOutil.litige === true, 'A3 le litige lu sur Kops est dit sur SON retour');
  // A4
  dit(r1 && r2 && r1.cle !== r2.cle && r1.titre === r2.titre, 'A4 deux retours au même titre ⇒ deux fiches');
  dit(l3 && l3.identite.sorte === 'transaction' && l3.identite.valeur === TX3, 'A4 le litige d’achat au même titre, autre n° : SA fiche');
  dit(va.fiches.filter((f) => f.identite.valeur === TX1).length === 1, 'A4 le litige au MÊME n° que le retour Kops : une seule fiche');
  dit(vv.fiches.concat(va.fiches, ve.fiches).every((f) => f.identite.sorte !== 'cle' && f.identite.sorte !== 'titre'), 'A4 chaque fiche a une identité (n°), jamais un titre');
  // A5
  dit(fv('litige').limite && fv('litige').limite.texte === '25 déc.' && fv('litige').limite.sorte === 'repondre', 'A5 date LUE ⇒ « Répondre avant le 25 déc. »');
  dit(fv('annulation').limite === null, 'A5 date illisible ⇒ null (« — »), jamais le texte seul');
  dit(fv('retour').limite === null, 'A5 aucune date ⇒ null');
  dit(r1.limite && r1.limite.sorte === 'renvoyer' && r1.limite.iso.slice(0, 10) === jour(6 * J), 'A5 retour d’achat : « Renvoyer avant » la date LUE sur Kops');
  // A6
  dit(M.litigesDuSiteSens({ tous: undefined, site: 'vinted', sens: 'vente' }).etat === 'encours', 'A6 rien encore ⇒ encours');
  dit(la.etat === 'jamais-vu' && la.fiches.length === 0, 'A6 Leboncoin · ventes : « jamais vu », jamais « aucun »');
  const passu = M.litigesDuSiteSens({ tous: { ...C.tous, parSite: C.tous.parSite.map((p) => (p.site === 'vinted' && p.sens === 'vente' ? { ...p, etat: 'passu', raison: 'x' } : p)) }, site: 'vinted', sens: 'vente' });
  dit(passu.etat === 'passu' && passu.fiches.length === 3, 'A6 lecture ratée ⇒ passu, les fiches connues restent (« au moins »)');
  dit(de('vinted', 'achat', { achats: null }).etat === 'passu', 'A6 litiges d’achat pas lus ⇒ passu côté achats');
  // A7
  const dm = de('vinted', 'vente', { dejaMontres: new Set(['transaction:9501']) });
  dit(dm.fiches.length === 2 && dm.nDejaMontres === 1 && !dm.fiches.some((f) => f.identite.valeur === '9501'), 'A7 le retour déjà montré par les colis retour : écarté, compté');
  const dmTitre = de('vinted', 'vente', { dejaMontres: new Set(['titre:Article A']) });
  dit(dmTitre.fiches.length === 3, 'A7 jamais écarté par un titre');
  // A8
  let N; try { N = await charger('src/vu/nouveaute.js', NOUV); } catch (e) { N = null; }
  dit(N && typeof N.genreLitige === 'function', 'A8 genreLitige existe');
  if (N && typeof N.genreLitige === 'function') {
    dit(N.genreLitige('vinted', 'vente') && (N.GENRES_ESPACE.vinted.ventes || []).includes(N.genreLitige('vinted', 'vente')), 'A8 litige de vente Vinted ⇒ onglet Ventes de Vinted');
    dit(N.genreLitige('vinted', 'achat') && (N.GENRES_ESPACE.vinted.achats || []).includes(N.genreLitige('vinted', 'achat')), 'A8 retour d’achat Vinted (Kops) ⇒ onglet Achats de Vinted');
    dit((N.GENRES_ESPACE.ebay.retours || []).includes(N.genreLitige('ebay', 'vente')), 'A8 litige eBay ⇒ onglet Retours de eBay');
    dit(!(N.GENRES_ESPACE.vinted.ventes || []).includes(N.genreLitige('vinted', 'achat')) && !(N.GENRES_ESPACE.vinted.achats || []).includes(N.genreLitige('vinted', 'vente')), 'A8 jamais le sens de l’autre onglet');
    dit(N.genreLitige('ebay', 'achat') === '', 'A8 eBay achat : aucun genre (aucune liste)');
    dit(N.compteEspace({ [N.genreLitige('vinted', 'achat')]: 2, achats: 1 }, 'vinted', 'achats') === 3, 'A8 la pastille Achats de Vinted compte les nouveaux retours');
    // Chaque fiche porte son temps : un litige jamais daté ne s'allume pas (« pas su » ne vaut pas « nouveau »).
    const it = M.itemsNouveaute(va.fiches);
    dit(it.length === 4 && it.every((x) => x.id), 'A8 les fiches donnent leur identité au registre');
  }
  // B
  const sc = sansCommentaires(BR.compta);
  dit(/retoursBloc=\{!baseKO \? retoursAssemblesVentes\(siteDeLEspace\(\) \|\| siteColis, retoursRangsN\) : null\}/.test(sc) && /litigesSiteSens\(s, 'vente'\)/.test(sc), 'B Ventes · Retours et litiges : le côté vente du site montré');
  dit(BR.ventes.includes("{retoursBloc}</div> : null}</div><DonneesDu"), 'B le côté litiges (et les colis retour) DANS `vv-tete` : jamais caché par la section des colis sous une case de liste');
  dit(/const site = siteDeLEspace\(\) \|\| 'vinted', lu = (?:retoursPrets \? )?litigesSiteSens\(site, 'achat'\)/.test(sc) && !/litigesSiteSens\('(achat|vente)'/.test(sc), 'B litigesSiteSens(site, sens) : jamais le sens à la place du site (le nombre de l’onglet Retours était 0)');
  dit(/retoursLitiges=\{baseKO \? null : retoursLitigesAchats\}/.test(sc) && /return \{ fiches: r \? r\.fiches : \[\], cartes: v \? cartesDuCompte\(retoursAchatVus\.cartes\)/.test(sc), 'B Achats · Retours : le côté achat (Vinted et Kops)');
  dit(/gestes: \{[^\n]*imprimer: imprimerRetourAchat,/.test(sc), 'B « Bordereau de retour » = le chemin des bordereaux de retour (tamponné RETOUR)');
  dit(/useNouveautes\('litiges_ebay_vente'/.test(sansCommentaires(BR.ebay)) && /MarqueNouveau genre="litiges_ebay_vente"/.test(BR.ebay), 'B eBay · Retours pose le genre « Nouveau »');
  const cles = [...new Set((BR.composant.match(/tr\(\s*['`]lsi\.[^'`$]+/g) || []).map((x) => x.replace(/^tr\(\s*['`]/, '')))];
  const clesFixes = cles.filter((k) => !k.endsWith('.'));
  const dyn = ['lsi.p.achat.suspendue', 'lsi.p.vente.litige', 'lsi.cas.vente.retour', 'lsi.cas.achat.rembourse', 'lsi.lim.renvoyer', 'lsi.bord.pas-recupere', 'lsi.g.achat.litige', 'lsi.f.limite.repondre', 'lsi.vide.achat'];
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${lg}/litigesSites.js`);
    const manque = [...clesFixes, ...dyn].filter((k) => !t.includes(`"${k}"`));
    dit(t && !manque.length && lire(`src/i18n/langues/${lg}.js`).includes(`./${lg}/litigesSites.js`), `B textes ${lg} (${clesFixes.length + dyn.length} clés) — manque : ${manque.join(', ')}`);
  }
  dit(!/\bpaires?\b/i.test(lire('src/i18n/langues/fr/litigesSites.js')), 'B « article », jamais « paire »');
  return ko;
}

(async () => {
  const SRC = lire('src/litiges/litigesSite.js');
  const NOUV = lire('src/vu/nouveaute.js');
  const BR = { ventes: lire('src/natif/ecrans/Ventes.jsx'), compta: lire('src/ecrans/Comptabilite.jsx'), ebay: lire('src/ebayGestion.jsx'), composant: lire('src/litiges/LitigesSite.jsx') + lire('src/ventes/RetoursAssembles.jsx') };
  const ko = await verifier(SRC, NOUV, BR);
  if (!PROUVE) { console.log(ko ? `\n❌ audit-litiges-sites : ${ko} contrôle(s) rouge(s)` : '\n✅ audit-litiges-sites : tout est vert'); process.exit(ko ? 1 : 0); }
  if (ko) { console.log(`❌ --prouve : l'audit est déjà rouge (${ko}) sur le code tel quel`); process.exit(1); }
  const MUT = [
    ['M1 un dossier de preuves sur un retour d’achat', 's', "retour: Object.freeze(['etatRetour', 'bordereau', 'limite', 'point', 'suivi', 'montant'])", "retour: Object.freeze(['etatRetour', 'bordereau', 'limite', 'point', 'suivi', 'montant', 'dossier'])"],
    ['M2 un litige d’achat fondu par le TITRE', 's', "        const tx = str(x.tx).trim();\n        if (tx && txVus.has(tx)) continue;", "        const tx = str(x.tx).trim();\n        if (fiches.some((f) => f.titre === str(x.titre))) continue;\n        if (tx && txVus.has(tx)) continue;"],
    ['M3 le bordereau toujours « prêt »', 's', "  if (c.pdf) return { etat: 'pret', via: str(c.via) || 'email' };", "  return { etat: 'pret', via: str(c.via) || 'email' };"],
    ['M4 une date limite non lue montrée', 's', "return iso && ms(iso) != null && str(texte).trim() ?", "return str(texte).trim() ?"],
    ['M5 le site ignoré', 's', "if (!l || (l.site || 'vinted') !== site || l.sens !== sens) continue;", "if (!l || l.sens !== sens) continue;"],
    ['M6 le retour d’achat hors de l’onglet Achats', 'n', "achats: ['achats', 'retraits', 'litiges_vinted_achat']", "achats: ['achats', 'retraits']"],
    ['M7 ce qui est déjà montré redit', 's', "dejaMontres.has(f.identite.sorte + ':' + f.identite.valeur)) { nDeja++; continue; }", "false) { nDeja++; continue; }"],
    ['M8 un site jamais lu dit « aucun »', 's', ": ps ? ps.etat : 'jamais-vu';", ": ps ? ps.etat : 'lu';"],
    ['M9 eBay compté par une clé, pas par SON n° de retour', 's', "  { const m = /^(?:v:)?ebay:(\\d{1,24})$/.exec(cle); if (m) return { sorte: 'retour-ebay', valeur: m[1] }; }\n", ''],
  ];
  let rate = 0;
  for (const [nom, cible, a, b] of MUT) {
    const base = cible === 's' ? SRC : NOUV;
    if (!base.includes(a)) { console.log(`  ⚠️  ${nom} : motif introuvable`); rate++; continue; }
    const mute = base.replace(a, b);
    const k = await verifier(cible === 's' ? mute : SRC, cible === 'n' ? mute : NOUV, BR);
    console.log(k ? `  ✅ ${nom} ⇒ rouge (${k})` : `  ❌ ${nom} ⇒ RESTE VERT`); if (!k) rate++;
  }
  console.log(rate ? `\n❌ --prouve : ${rate} mutation(s) non vue(s)` : `\n✅ --prouve : ${MUT.length}/${MUT.length} mutations rougissent l'audit`);
  process.exit(rate ? 1 : 0);
})();
