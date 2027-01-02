#!/usr/bin/env node
// audit-tampon-offres (31 déc. 2026, lot v18-tampon) — LE N° DE VRM SUR LE BORDEREAU, OFFRE PAR OFFRE, DEPUIS LE FOND DE L'EXTENSION.
// Julien (Elite, propriétaire), 31 déc. : « il n'y a même plus les numéros d'étiquetage […] j'ai l'abonnement premium : pour les
// abonnements premium il y a les numéros normalement » ; « pour les abonnements à 9,99, c'est juste le titre de la personne. Si elle
// a un numéro, ça rentre dans le titre, ou alors le dernier mot de sa description. Mais ce n'est pas le numéro de VRM. »
// CAUSE (mesurée, extension 5.818.4 de `main`) : la question « Qu'écrire sur le bordereau ? » (26 déc.) range « Le titre » dans
// `vrm_tampons` (a4.num = false) ; le fond (`texteEtiquette`) lisait ce choix tel quel ⇒ { choix: 'titre' } même au propriétaire ;
// et l'app (`poserBordereau`) n'écrivait plus le N° (case éteinte). Corrigé sur la branche de version par 2ab1669c65 (choix 'titre' ou
// 'rien' ⇒ 'vrm' quand l'offre donne les N° ; le moteur pose num:true) — pas encore servi. Ce contrôle tient la RÈGLE :
//   · propriétaire, accès offert (VRM ouvert à tous), Elite (illimite), Pro ⇒ « N° 564 » + le N° passé au moteur + l'offre donnée
//     au moteur sous une forme qui ouvre les N° (proprietaire / obligatoire:false / plan) ; sans N° sûr ⇒ « titre · N° ? » ;
//   · Starter 9,99 € (extension), Gratuit ⇒ jamais « N° 564 » : le titre, ou « le dernier mot de la description » s'il l'a choisi ;
//   · offre pas lue ⇒ jamais un N° de VRM : SON choix (titre, derniers mots), ou le titre et c'est dit (`offre-pas-lue`) au réglage d'origine.
// Chaque cas avec SON réglage (« Le titre » de Julien, le réglage d'origine, « dernier mot de la description »). Tout est inventé
// (dépôt public). Le VRAI background.js (scripts/_fond-vm.cjs). Le dessin lui-même (taille, place) : scripts/bancs/tampon-lot-numeros.cjs.
// `--src <background.js>` : une autre copie (preuve sur le code d'avant, §6.1).  `--mutations` : chaque règle réaffaiblie doit rougir.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), { spawnSync } = require('child_process');
const EXT = path.join(__dirname, '..', 'vinted-sync-extension');
const parPage = require('./_imprimer-page.cjs');   // (2 janv. 2027) le chemin d'« Imprimer » : imprimerOuvrir, puis la page
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource();

if (process.argv.includes('--mutations')) {
  const M = [
    ['const choix0 = choixEtiquette(brut, support).choix, choix = vrmPermis && (choix0 === "titre" || choix0 === "rien") ? "vrm" : choix0;', 'const choix = choixEtiquette(brut, support).choix;', '« Le titre » rangé enlève le N° de VRM (le défaut servi en 5.818.4)'],
    ["const vrmPermis = !!(o && (o.etat === 'libre' || o.proprietaire === true || (o.etat === 'lu' && o.droits && o.droits.numerosVrm === true)));", "const vrmPermis = !!(o && o.etat === 'lu' && o.plan === 'pro');", 'le N° réservé au plan « pro » (Elite, propriétaire, offert exclus)'],
    ["o.etat === 'lu' && o.plan ? { abonnement: { ok: true, plan: o.plan } } : { abonnement: null };", "{ abonnement: null };", 'le plan lu (Pro, Elite) n’est plus donné au moteur'],
    ["o.etat === 'libre' ? { abonnement: { ok: true, obligatoire: false } }", "false ? { abonnement: { ok: true, obligatoire: false } }", 'l’accès offert n’est plus dit au moteur'],
    ['if (!o.vrmPermis || !/^mots_/.test(choix0)) return texteEtiquetteSeul(brut, o);', 'return texteEtiquetteSeul(brut, o);', '« les derniers mots » cachent le N° de VRM (Pro et plus)'],
    ['const n = net(vrmPermis ? numeroVrm : numeroEcrit);', 'const n = net(numeroVrm);', 'le N° de VRM à 9,99 €'],
  ];
  let rate = 0;
  for (const [a, b, nom] of M) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'tamp-off-'));
    let trouve = true;
    for (const x of ['background.js', 'pdf-lib.min.js']) { const s = fs.readFileSync(path.join(EXT, x), 'utf8'); if (x === 'background.js' && !s.includes(a)) trouve = false; fs.writeFileSync(path.join(d, x), x === 'background.js' ? s.split(a).join(b) : s); }
    if (!trouve) { console.log('❌ mutation introuvable : ' + nom); rate++; fs.rmSync(d, { recursive: true, force: true }); continue; }
    const r = spawnSync(process.execPath, [__filename, '--src', path.join(d, 'background.js'), '--court'], { encoding: 'utf8' }); fs.rmSync(d, { recursive: true, force: true });
    console.log(`${r.status ? '✅ rouge' : '❌ VERT'} · ${nom}`); if (!r.status) rate++;
  }
  process.exit(rate ? 1 : 0);
}

let ko = 0, n = 0;
const dit = (ok, nom, det) => { n++; if (!ok) { ko++; console.log(`❌ ${nom}${det !== undefined ? ' — ' + JSON.stringify(det).slice(0, 400) : ''}`); } else if (!process.argv.includes('--court')) console.log('✅ ' + nom); };
const U = '111', T0 = Date.now(), iso = (t) => new Date(t).toISOString();
const ongletV = { tab: { id: 7, url: 'https://www.vinted.fr/' }, url: 'https://www.vinted.fr/', frameId: 0 };
const TITRE = 'Veste inventée bleue', DESC = 'Portée deux fois, très bon état. Rangée en K7';
const cases = (o) => ({ num: false, sku: false, titre: true, taille: false, mention: true, ...o });
const REGLAGES = {
  // Ce que la question de l'extension range quand il touche « Le titre » (la forme de la ligne `main` de Julien).
  titre: { v: 1, a4: cases({}), th: cases({}), place: 'auto', texte: 'M', types: {}, formes: {}, etiquetage: { vu: true, mots: 3, regle: 'titre', prefixe: '' }, placeMention: 'qr', texteMention: 'M' },
  origine: null,
  desc: { v: 1, a4: cases({ sku: true, titre: false }), th: cases({ sku: true, titre: false }), place: 'auto', texte: 'M', types: {}, formes: {}, etiquetage: { vu: true, mots: 1, regle: 'mots_desc', prefixe: '' }, placeMention: 'qr', texteMention: 'M' },
};
// La réponse de l'offre telle que `offreDeReponse` la range (forme du panneau).
const OFFRES = {
  proprio: { etat: 'lu', plan: 'illimite', proprietaire: true, droits: { numerosVrm: true } },
  offert: { etat: 'libre', plan: null, droits: null },
  elite: { etat: 'lu', plan: 'illimite', proprietaire: false, droits: { numerosVrm: true } },
  pro: { etat: 'lu', plan: 'pro', proprietaire: false, droits: { numerosVrm: true } },
  starter: { etat: 'lu', plan: 'extension', proprietaire: false, droits: { numerosVrm: false } },
  gratuit: { etat: 'lu', plan: 'gratuit', proprietaire: false, droits: { numerosVrm: false } },
  paslue: { etat: 'pas-su', plan: null },
};
const AVEC_N = ['proprio', 'offert', 'elite', 'pro'];
// La forme de `abonnement` qui ouvre les N° dans le moteur (src/abonnement/numerosOffre.js : plan null ⇒ permis ; pro / illimite ⇒ permis).
const ouvreN = (a) => !!a && a.ok === true && (a.proprietaire === true || a.obligatoire === false || a.plan === 'pro' || a.plan === 'illimite');

(async () => {
  const c = { console, atob, btoa, Uint8Array, ArrayBuffer, TextEncoder, TextDecoder, setTimeout }; c.globalThis = c; vm.createContext(c);
  vm.runInContext(fs.readFileSync(path.join(path.dirname(SRC), 'pdf-lib.min.js'), 'utf8'), c);
  const L = c.PDFLib; const d = await L.PDFDocument.create(); d.addPage(vm.runInContext('[595,842]', c)); const pdf = Buffer.from(await d.save()).toString('base64');
  for (const [nomR, reglage] of Object.entries(REGLAGES)) for (const [nomO, offre] of Object.entries(OFFRES)) for (const avecNum of [true, false]) {
    // La vente de Julien : la liste des ventes sans item_id, le détail de la transaction le porte (l'identité, jamais le titre).
    const vente = { transaction_id: 901, item_id: null, title: TITRE, status: 'Le paiement a été validé', transaction_user_status: 'needs_action', date: iso(T0 - 86400000) };
    const fiche = avecNum ? { 5001: { numero: '564', accountId: U, title: TITRE, auto: true, numberedAt: iso(T0 - 9e8) } } : {};
    const lignes = { main: { vinted_annonce_numeros: fiche, ...(reglage ? { vrm_tampons: reglage } : {}), vrm_imprimante: 'normale', vrm_numero_ecrit: { actif: false } },
      [`harvest_${U}_orders_sold`]: { capturedAt: iso(T0 - 60000), nItems: 1, payload: { my_orders: [vente] } },
      [`harvest_${U}_txn_901`]: { payload: { transaction: { item_id: 5001, item_title: TITRE } } },
      vinted_item_details: { 5001: { description: DESC } },
      email_bord_901: { uid: U, pdfB64: pdf } };
    const f = faireFond({ src: SRC, lignes, store: { vrmCloisonne: true }, connecte: U, vinted: () => ({ status: 200, body: { code: 0 } }) });
    f.ctx.chrome.scripting.executeScript = async () => [];
    f.ctx.offrePanneau = async () => JSON.parse(JSON.stringify(offre));
    const r = await parPage(f, { txs: ['901'] }, ongletV).catch((e) => ({ erreur: String(e && e.message || e) }));
    const p = r && Array.isArray(r.pdfs) ? r.pdfs[0] : null, e = (p && p.etiquette) || {}, t = (p && p.tampon) || null;
    const ab = r && r.contexteTampon ? r.contexteTampon.abonnement : undefined;
    const nom = `${nomO} · réglage ${nomR} · ${avecNum ? 'N° 564 connu' : 'sans N°'}`;
    if (!p) { dit(false, nom + ' : un bordereau rendu', r); continue; }
    if (AVEC_N.includes(nomO)) {
      if (avecNum) {
        dit(e.choix === 'vrm' && e.grand === 'N° 564', `${nom} — ce qui s'écrit : « N° 564 »`, e);
        dit(!!t && t.numero === '564', `${nom} — le moteur reçoit le N° 564`, t);
      } else {
        dit(e.choix === 'vrm' && /^Veste inventée bleue · N° \?$/.test(String(e.grand || '')), `${nom} — sans N° sûr : « titre · N° ? »`, e);
        dit(!!t && t.numero === '', `${nom} — le moteur ne reçoit aucun N° (rien d'inventé)`, t);
      }
      dit(ouvreN(ab), `${nom} — l'offre donnée au moteur ouvre les N° de VRM`, ab);
    } else {
      dit(!/N° 564/.test(String(e.grand || '') + String(e.petit || '')), `${nom} — jamais le N° de VRM`, e);
      dit(!/N° \?/.test(String(e.grand || '')), `${nom} — jamais « N° ? » (pas de N° de VRM dans cette offre)`, e);
      dit(!ouvreN(ab), `${nom} — l'offre donnée au moteur n'ouvre pas les N° de VRM`, ab);
      // SON choix s'imprime tel quel (le titre, ou le dernier mot de SA description) ; seul le N° de VRM dépend de l'offre.
      if (nomR === 'desc') dit(e.grand === 'K7', `${nom} — « le dernier mot de la description » : K7`, e);
      else dit(e.grand === TITRE, `${nom} — le titre de l'article`, e);
      if (nomO === 'paslue' && nomR === 'origine') dit(e.repli === 'offre-pas-lue', `${nom} — offre pas lue : le titre, et c'est dit`, e);
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-tampon-offres : ${n - ko} verts, ${ko} rouges`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
