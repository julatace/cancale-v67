#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT — « PUBLIER SUR N SITES » DEPUIS L'ATELIER (9 déc., lot atelier-publier, ext. 5.589.0 `vintedfile`)
// Julien : « Ok pour publier sur les 3 sites d'un seul bouton depuis l'atelier, mais ça doit bien être fait. »
// ════════════════════════════════════════════════════════════════════════════
//  1. la RÈGLE (src/atelier/publier.js, exécutée) : un compte par site ; « En ligne » seulement VU (une tâche « faite » =
//     « relecture », jamais « En ligne ») ; « Reconnue partout » seulement si chaque site est vu ; jamais deux demandes pour
//     un site et un N° ; un blocage = SON geste (« Choisir ») ;
//  2. 50 PAIRES IDENTIQUES (même titre, marque, taille, prix) : seule celle dont l'IDENTITÉ est lue est « En ligne » ;
//  3. le VRAI fond (background.js dans une VM, scripts/_fond-vm.cjs) : la tâche Vinted de la file
//     · sans compte Vinted ouvert dans un onglet ⇒ rien ne part, la tâche ATTEND ;
//     · un AUTRE compte ouvert ⇒ rien ne part ;
//     · le bon compte ⇒ « en cours » écrit AVANT, le dépôt existant (lot `vrmDepotLot`, mode « publier ») lancé UNE fois,
//       « faite » seulement avec l'identifiant de l'annonce mise en ligne ; le passage suivant ne relance rien ;
//     · une question de Vinted (catégorie) ⇒ « à choisir » avec SES choix, rien de publié ;
//     · un champ manquant ⇒ « à choisir » AVANT tout dépôt ;
//  4. l'écran : aucune requête vers vinted.fr dans src/atelier/ ; eBay sans « livraison gratuite » ni étiquette ;
//  Rejoué sous MUTATION (copies de publier.js et du fond) : au moins un rouge par mutation.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const BG = path.join(R, 'vinted-sync-extension/background.js');
const PUB = path.join(R, 'src/atelier/publier.js');
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

async function controles({ bg = BG, pub = PUB, bavard = false } = {}) {
  let ok = 0, ko = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) { ok++; if (bavard) console.log('✅ ' + m); } else { ko++; rouges.push(m); if (bavard) console.log('❌ ' + m + (d ? `\n   ${String(d).slice(0, 300)}` : '')); } };
  const P = await import('file://' + pub + '?v=' + Date.now()).catch(() => null);
  if (!P || typeof P.etatSite !== 'function') { dit(false, 'src/atelier/publier.js existe (la règle de « Publier sur N sites »)'); return { ok, ko, rouges }; }   // un banc ne meurt pas, il rapporte

  // ── 1. La règle ──
  const lignes = P.lignesComptes({ vinted: [{ uid: '111', login: 'julien.kicks' }, { uid: '222', login: 'deuxieme' }], leboncoin: [{ uid: 'lbc-1', login: 'Julien S.' }], ebay: [{ uid: 'principal', login: 'julkicks75' }], vestiaire: [{ uid: 'vc-1', login: 'julien_vc' }] });
  const c0 = P.choixParDefaut(lignes, { vestiaire: '' }, (s, u) => !(s === 'leboncoin'));
  dit(c0.vinted === '111' && !c0.leboncoin && c0.ebay === 'principal' && !('vestiaire' in c0), 'un compte par site : le premier, un site éteint par lui reste éteint, un compte que la porte refuse n’est pas allumé', JSON.stringify(c0));
  const c1 = P.basculer(c0, 'vinted', '222');
  dit(c1.vinted === '222' && Object.keys(c1).filter((k) => k === 'vinted').length === 1, 'toucher un autre compte du même site le remplace (jamais deux comptes sur un site)', JSON.stringify(c1));
  dit(!('vinted' in P.basculer(c1, 'vinted', '222')), 'toucher le compte allumé éteint le site');
  dit(P.etatSite('vinted', { tache: { etat: 'fait', id: '7000000001' } }).etat === 'cours', 'une tâche « faite » sans relecture = « En cours · relecture », JAMAIS « En ligne »');
  dit(P.etatSite('vinted', { enLigne: true, tache: { etat: 'fait' } }).etat === 'enligne', '« En ligne » quand l’annonce est VUE');
  const g = P.etatSite('leboncoin', { tache: { etat: 'a-choisir', questions: [{ champ: 'categorie' }] } });
  dit(g.etat === 'geste' && g.geste === 'choisir' && g.champ === 'categorie', 'un blocage dit SON geste : « Catégorie à choisir · Choisir »', JSON.stringify(g));
  dit(P.etatSite('ebay', { ebay: { etat: 'en-ligne', itemId: '' } }).etat !== 'enligne' && P.etatSite('ebay', { ebay: { etat: 'en-ligne', itemId: '123456789012' } }).etat === 'enligne', 'eBay : « En ligne » seulement avec l’ItemID rendu par eBay');
  dit(P.etatSite('vinted', { avant: { code: 'porte', verdict: { raison: 'connexion' } } }).geste === 'ouvrir', 'extension absente : le geste « Ouvrir », rien n’est parti');
  dit(P.etatSite('vinted', { tache: { etat: 'pas-su' } }).geste === 'verifier', '« pas su » ⇒ « Vérifier », jamais relancé seul');
  const E = { vinted: { etat: 'enligne' }, leboncoin: { etat: 'cours' }, ebay: { etat: 'enligne' } };
  dit(!P.reconnuePartout(['vinted', 'leboncoin', 'ebay'], E) && P.reconnuePartout(['vinted', 'ebay'], E) && !P.reconnuePartout([], E), '« Reconnue partout » seulement si CHAQUE site choisi est vu en ligne');
  const k = P.compteEnLigne(['vinted', 'leboncoin', 'ebay'], { ...E, leboncoin: { etat: 'geste' } });
  dit(k.k === 2 && k.n === 3 && k.gestes === 1, '« 2 sur 3 · un geste »', JSON.stringify(k));
  const fiche = { id: 'eabc12345', numero: '214', titre: 'Air Max 90', marque: 'Nike', taille: '42' };
  const taches = { 'vinted:214': { etat: 'en-cours' }, 'leboncoin:214': { etat: 'a-choisir', reponses: { categorie: 'x' } } };
  const d = P.demandesFile({ fiche, choix: { vinted: '111', leboncoin: 'lbc-1', vestiaire: 'vc-1', ebay: 'principal' }, taches, avant: { vestiaire: { code: 'choisir' } }, cle: cleNum, reponses: { leboncoin: { univers: 'y' } } });
  dit(d.length === 1 && d[0].site === 'leboncoin' && d[0].compte === 'lbc-1' && d[0].reponses.categorie === 'x' && d[0].reponses.univers === 'y', 'jamais deux : une tâche active n’est pas redemandée ; un site retenu avant ne part pas ; eBay ne passe pas par la file ; SES réponses gardées', JSON.stringify(d));
  dit(P.demandesFile({ fiche, choix: { vinted: '111' }, taches: { 'vinted:214': { etat: 'fait' } }, cle: cleNum }).length === 0 && P.demandesFile({ fiche, choix: { vinted: '111' }, taches: { 'vinted:0214': undefined, 'vinted:214': { etat: 'pas-su' } }, cle: cleNum }).length === 0, 'une tâche faite ou « pas su » ne repart jamais (« 0214 » = « 214 »)');

  // ── 2. 50 paires identiques ──
  const pairs = Array.from({ length: 50 }, (_, i) => ({ id: 'e' + String(10000 + i), numero: String(300 + i), titre: 'Air Max 90 blanche', marque: 'Nike', taille: '42', prix: 65,
    lienLbc: { adId: String(2900000000 + i) }, lienVc: { productId: String(5000 + i) } }));
  const numerosVinted = Object.fromEntries(pairs.map((p, i) => [String(7000000000 + i), { numero: p.numero, titre: p.titre }]));
  const lu = { vinted: new Set(['7000000017']), numerosVinted, leboncoin: new Set(['2900000017']), vestiaire: new Set(['5017']), ebay: new Set(['317']) };
  const vus = pairs.map((p) => P.vusEnLigne(p, lu, cleNum, ''));
  const tous = vus.map((v, i) => [i, v.vinted, v.leboncoin, v.vestiaire, v.ebay]).filter((x) => x[1] || x[2] || x[3] || x[4]);
  dit(tous.length === 1 && tous[0][0] === 17 && tous[0].slice(1).every(Boolean), '50 paires identiques (titre, marque, taille, prix) : seule celle dont l’IDENTITÉ est lue est « En ligne »', JSON.stringify(tous.slice(0, 4)));
  const brouillonLie = P.vusEnLigne(pairs[3], { vinted: new Set(), numerosVinted: { 7000000099: { numero: '303' } } }, cleNum, '');
  dit(!brouillonLie.vinted, 'un brouillon Vinted lié au N° mais absent de la lecture « en ligne » ne compte pas');
  dit(!P.vusEnLigne({ ...pairs[5], lienLbc: null }, lu, cleNum).leboncoin && !P.vusEnLigne(pairs[5], { leboncoin: null }, cleNum).leboncoin, 'Leboncoin sans identifiant relié, ou lecture ratée (null) ⇒ pas « En ligne » (pas su ≠ oui)');

  // ── 3. Le vrai fond : la tâche Vinted ──
  if (!fs.existsSync(bg)) { dit(false, 'background.js lisible'); return { ok, ko, rouges }; }
  const FA = await import('file://' + path.join(R, 'src/enAttente/fileAussi.js')).catch(() => null);
  const UID = '111';
  const fv = { id: 'eabc12345', numero: '214', titre: 'Air Max 90', description: 'Très belle paire, portée deux fois.', categorie: 'Baskets homme', marque: 'Nike', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], colis: 'moyen', prix: 65,
    dossier: { v: 1, creeAt: '2026-12-09T09:00:00Z', cle: 'deabc12345', photos: [{ id: 'p1' }] }, depot: { photos: ['p1'], couverture: 'p1' } };
  const jv = FA.faDemande({ site: 'vinted', brouillon: 'eabc12345', numero: '214', compte: UID }, null, Date.now() - 600e3, cleNum);
  const jv0 = FA.faDemande({ site: 'vinted', brouillon: 'eabc12345', numero: '214', compte: '' }, null, Date.now() - 600e3, cleNum);   // une tâche sans compte nommé
  const monter = (ficheX, compteOuvert, issue, job = jv.job) => {
    const lignesB = { main: { vrm_fiches_neuves: { eabc12345: ficheX }, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} }, vrm_aussi_file: { v: 1, rev: 1, jobs: { [jv.cle]: job } } };
    const F = faireFond({ src: bg, connecte: UID, lignes: lignesB, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }] });
    const C = F.ctx;
    const depots = [], pendant = [];
    const etat = () => { const l = F.lignes.vrm_aussi_file; return ((l.data || l).jobs || {})[jv.cle]; };
    C.relaisSessionOwner = async () => 'owner-banc';
    C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
    C.compteConnecte = async () => compteOuvert;
    C.fichesDepotLues = async () => [{ id: 'eabc12345', numero: '214', titre: ficheX.titre, depose: '', draftId: '', fiche: ficheX }];
    C.photosStudioToutes = async () => [{ id: 'p1', img: 'data:image/jpeg;base64,' + Buffer.from('photo-inventee').toString('base64') }];
    C.depotTick = async () => {
      const a = (await C.chrome.storage.local.get('vrmDepotLot')).vrmDepotLot;
      depots.push({ mode: a && a.mode, uid: a && a.uid, ids: a && a.ids, aussi: a && a.aussi, reponses: a && a.reponses });
      pendant.push((etat() || {}).etat);
      a.fiches.eabc12345 = issue(depots.length);
      a.etat = 'fini';
      await C.chrome.storage.local.set({ vrmDepotLot: a });
    };
    return { F, C, depots, pendant, etat };
  };
  if (!FA || typeof faireFond !== 'function') { dit(false, 'fileAussi.js et le fond chargés'); return { ok, ko, rouges }; }
  // a. aucun compte ouvert
  const A = monter(fv, null, () => ({ etape: 'fait', enLigne: true, itemId: '7000000001' }));
  if (typeof A.C.aussiFileTick !== 'function' || typeof A.C.faVintedTache !== 'function') { dit(false, 'background.js : `aussiFileTick` et `faVintedTache` existent'); return { ok, ko, rouges }; }
  await A.C.aussiFileTick('banc');
  dit(!A.depots.length && A.etat().etat === 'attente', 'sans compte Vinted ouvert dans un onglet : rien ne part, la tâche ATTEND', JSON.stringify(A.etat()));
  const A0 = monter(fv, null, () => ({ etape: 'fait', enLigne: true, itemId: '7000000001' }), jv0.job);
  await A0.C.aussiFileTick('banc');
  dit(!A0.depots.length && A0.etat().etat === 'attente', '… même une tâche sans compte nommé : aucun compte ouvert ⇒ rien ne part', JSON.stringify(A0.etat()));
  // b. un autre compte ouvert
  const B = monter(fv, '999', () => ({ etape: 'fait', enLigne: true, itemId: '7000000001' }));
  await B.C.aussiFileTick('onglet');
  dit(!B.depots.length && B.etat().etat === 'attente', 'un AUTRE compte Vinted ouvert : rien ne part (le compte choisi seulement)', JSON.stringify(B.etat()));
  // c. le bon compte
  const Cc = monter(fv, UID, () => ({ etape: 'fait', enLigne: true, itemId: '7000000001' }));
  await Cc.C.aussiFileTick('onglet');
  const ec = Cc.etat();
  dit(Cc.depots.length === 1 && Cc.depots[0].mode === 'publier' && Cc.depots[0].uid === UID && Cc.depots[0].ids[0] === 'eabc12345', 'le bon compte : le dépôt EXISTANT (lot, mode « publier », compte de l’onglet) lancé une fois', JSON.stringify(Cc.depots));
  dit(Cc.pendant[0] === 'en-cours', 'la tâche est « en cours » AVANT le dépôt (un autre navigateur ne la relance pas)', JSON.stringify(Cc.pendant));
  dit(ec && ec.etat === 'fait' && ec.id === '7000000001', '« faite » seulement avec l’identifiant de l’annonce mise en ligne', JSON.stringify(ec));
  await Cc.C.aussiFileTick('onglet'); await Cc.C.aussiFileTick('onglet');
  dit(Cc.depots.length === 1, 'jamais deux dépôts : les passages suivants ne relancent rien');
  // d. dépôt sans « en ligne » relu ⇒ pas su (jamais « faite »)
  const D = monter(fv, UID, () => ({ etape: 'fait', enLigne: false, itemId: '' }));
  await D.C.aussiFileTick('onglet');
  dit(D.etat().etat === 'pas-su', 'un dépôt sans mise en ligne relue ⇒ « pas su », jamais « faite »', JSON.stringify(D.etat()));
  // e. une question de Vinted
  const Q = monter(fv, UID, () => ({ etape: 'arret', code: 'question', raison: 'catégorie à choisir', question: { champ: 'catalog_id', texte: 'Baskets', options: [['1231', 'Femmes › Chaussures'], ['1242', 'Hommes › Baskets']] } }));
  await Q.C.aussiFileTick('onglet');
  const eq = Q.etat();
  const q0 = eq && eq.questions && eq.questions[0];
  dit(eq && eq.etat === 'a-choisir' && q0 && q0.champ === 'catalog_id' && Array.isArray(q0.options) && q0.options.length === 2 && q0.options[0][0] === '1242', 'une question de Vinted ⇒ « à choisir » avec SES choix (le plus proche d’abord), rien de publié', JSON.stringify(eq));
  // f. un champ manquant ⇒ rien ne part
  const M2 = monter({ ...fv, colis: '' }, UID, () => ({ etape: 'fait', enLigne: true, itemId: '7000000001' }));
  await M2.C.aussiFileTick('onglet');
  dit(!M2.depots.length && M2.etat().etat === 'a-choisir' && (M2.etat().questions || []).some((x) => x.champ === 'colis'), 'un champ manquant (colis) ⇒ « à choisir » AVANT tout dépôt', JSON.stringify(M2.etat()));

  // ── 4. L'écran ──
  const ecran = fs.readFileSync(path.join(R, 'src/atelier/Publier.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  dit(!/fetch\([^)]*vinted\.(fr|com)/i.test(ecran) && !/vinted\.fr\/api/i.test(ecran), 'l’écran n’envoie aucune requête à Vinted (seulement la file et l’extension)');
  dit(!/free_?shipping|livraisonGratuite|FreeShipping|acheterEtiquette/i.test(ecran), 'eBay : ni « livraison gratuite » ni étiquette achetée');
  dit(/gardePrixRegle\(/.test(ecran) && /aConfirmer/.test(ecran), 'le prix passe par la garde (sous le plancher ⇒ confirmé au chiffre)');
  return { ok, ko, rouges };
}

// ── Mutations : chaque règle réaffaiblie doit faire rougir ──
async function mutations() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'atvp-'));
  const pubT = fs.readFileSync(PUB, 'utf8'), bgT = fs.readFileSync(BG, 'utf8');
  const M = [
    ['« faite » = « En ligne »', 'pub', "if (t.etat === 'fait') return { etat: 'cours', code: 'lecture' };", "if (t.etat === 'fait') return { etat: 'enligne', code: 'lecture' };"],
    ['reconnue partout dès un site', 'pub', 'return c.n > 0 && c.k === c.n;', 'return c.k > 0;'],
    ['deux demandes pour un N°', 'pub', 'if (t && ACTIVES.includes(t.etat)) continue;', ''],
    ['vu par le TITRE', 'pub', "const idsN = Object.entries((lu && lu.numerosVinted) || {}).filter(([, e]) => e && k && cle(e.numero) === k).map(([id]) => id);", "const idsN = Object.entries((lu && lu.numerosVinted) || {}).filter(([, e]) => e && String(e.titre || '') === String(f.titre || '')).map(([id]) => id);"],
    // (27 déc., publications) Le compte visé est gardé DEUX fois (la prochaine tâche du compte ouvert, puis le dépôt) par UNE règle :
    ['un autre compte publie', 'bg', "const faPourCompte = (job, compte) => (faCompte(job && job.compte) ? faMemeCompte(job.compte, compte) :", "const faPourCompte = (job, compte) => (faCompte(job && job.compte) ? true :"],
    ['pas d’« en cours » avant', 'bg', "const pris = await faEcrire(p.cle, (y) => (y.etat === 'attente' ? Object.assign(y, { etat: 'en-cours', maj: Date.now() }) : null));\n  if (pris !== true) return null;", 'const pris = true;'],
    ['sans onglet, part quand même', 'bg', ["if (!/^\\d{1,20}$/.test(String(ici || ''))) return null;\n  if (!faPourCompte(p.job, ici)) return null;", "c = { ok: /^\\d{1,20}$/.test(String(v || '')), compte: String(v || '') };"], ['', "c = { ok: true, compte: String(v || p0.job.compte) };"]],
  ];
  const res = [];
  for (const [nom, cible, de, vers] of M) {
    const src = cible === 'pub' ? pubT : bgT;
    const des = [].concat(de), verss = [].concat(vers);
    if (des.some((d) => !src.includes(d))) { res.push([nom, -1]); continue; }
    const f = path.join(dir, cible === 'pub' ? 'publier-' + res.length + '.mjs' : 'bg-' + res.length + '.js');
    fs.writeFileSync(f, des.reduce((t, d, i) => t.replace(d, () => verss[i]), src));
    const r = await controles(cible === 'pub' ? { pub: f } : { bg: f });
    res.push([nom, r.ko]);
  }
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  return res;
}

(async () => {
  const r = await controles({ bavard: true });
  const m = process.argv.includes('--sans-mutations') ? [] : await mutations();
  let vues = 0;
  for (const [nom, n] of m) { const v = n > 0; if (v) vues++; console.log((v ? '✅' : '❌') + ` mutation « ${nom} » ⇒ ${n < 0 ? 'motif introuvable' : n + ' rouge(s)'}`); }
  console.log(`\n${r.ko || vues < m.length ? '❌' : '✅'} audit-atelier-publier : ${r.ok} verts, ${r.ko} rouge(s) ; ${vues}/${m.length} mutations vues`);
  process.exit(r.ko || vues < m.length ? 1 : 0);
})();
