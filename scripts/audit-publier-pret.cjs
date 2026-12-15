#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — PRÉPARER À L'AVANCE, LE ROBOT DEMANDE, ON PUBLIE (15 déc., ext. 5.656.0 `publierpret`)
//  Julien : « On doit pouvoir sélectionner la catégorie, le prix, absolument tout dans l'extension et dans VRM […] préparer
//  ça à l'avance. Dès qu'on allume l'extension, le robot demande pour publier et on publie. »
//  La règle pure (src/publier/pretRobot.js) PUIS le VRAI background.js (scripts/_fond-vm.cjs) :
//   1. une seule fiche : la saisie la plus récente gagne, champ par champ (panneau ou VRM) ; rien d'inventé ;
//   2. le panneau enregistre dans `vrm_fiches_modifs` (comparer-et-échanger), jamais dans `main` ; la liste relit la
//      fiche VUE ; une lecture ratée ⇒ « pas su », rien d'écrit ;
//   3. une tâche « pour plus tard » (`attendre`) ne part JAMAIS sans SON accord au robot ; une tâche donnée l'extension
//      allumée part comme avant ;
//   4. le robot ne propose que les articles du compte de L'ONGLET ; « Publier » n'accorde que ceux-là ;
//   5. accordée : elle part avec la fiche VUE (le prix saisi dans le panneau), une fois ; la suivante attend 1 à 3 min ;
//   6. « Publier maintenant » du panneau : la tâche part sans question ; « Plus tard » attend le robot.
//  Rejoué sous MUTATION (dans une copie du fond) : au moins un rouge par mutation. Aucune donnée réelle (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const BG = path.join(R, 'vinted-sync-extension/background.js');
const copie = (x) => JSON.parse(JSON.stringify(x));

async function controles(src, bavard) {
  let ok = 0, ko = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) { ok++; if (bavard) console.log('✅ ' + m); } else { ko++; rouges.push(m); if (bavard) console.log('❌ ' + m + (d ? `\n   ${String(d).slice(0, 400)}` : '')); } };
  const PR = await import('file://' + path.join(R, 'src/publier/pretRobot.js')).catch(() => null);
  const FA = await import('file://' + path.join(R, 'src/enAttente/fileAussi.js')).catch(() => null);
  if (!PR || !FA) { dit(false, 'src/publier/pretRobot.js et src/enAttente/fileAussi.js existent'); return { ok, ko, rouges }; }
  const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };

  // ── 1. La règle pure ──
  const fiche = { id: 'eabc12345', numero: '217', titre: 'Nike Air Force 1 blanche', prix: 80, majChamps: { prix: 2000 } };
  const L = PR.prModifier(null, 'eabc12345', { prix: '95,50', categorie: 'Hommes > Chaussures > Baskets' }, 3000);
  dit(L.ok && PR.prFicheEffective(fiche, L.ligne.fiches.eabc12345).prix === 95.5 && PR.prFicheEffective(fiche, L.ligne.fiches.eabc12345).categorie === 'Hommes > Chaussures > Baskets', 'la saisie du panneau (plus récente) est la fiche VUE');
  const L2 = PR.prModifier(null, 'eabc12345', { prix: 70 }, 1000);
  dit(PR.prFicheEffective(fiche, L2.ligne.fiches.eabc12345).prix === 80, 'une saisie plus ANCIENNE que celle de VRM ne l’écrase pas (champ par champ)');
  dit(!PR.prModifier(null, 'eabc12345', { prix: -4 }, 1).ok && !PR.prModifier(null, 'eabc12345', { achat: 12 }, 1).ok && !PR.prModifier(null, 'eabc12345', { colis: 'enorme' }, 1).ok, 'refusé : un prix négatif, un champ hors liste (le prix d’achat ne se saisit pas ici), un colis inconnu');
  const jA = { site: 'leboncoin', numero: '217', etat: 'attente', attendre: true, compte: 'abc-123-def' };
  const jB = { site: 'leboncoin', numero: '218', etat: 'attente', attendre: true, compte: 'autre-compte' };
  const jC = { site: 'leboncoin', numero: '219', etat: 'attente' };
  const jobs = { 'leboncoin:217': jA, 'leboncoin:218': jB, 'leboncoin:219': jC };
  const pr = PR.prPretsPour(jobs, 'leboncoin', 'abc-123-def').map((x) => x.cle);
  dit(pr.length === 1 && pr[0] === 'leboncoin:217', 'le robot ne propose que ce qui attend SON accord, pour le compte de l’onglet', JSON.stringify(pr));
  const cf = PR.prConfirmer(jobs, ['leboncoin:217', 'leboncoin:218'], 5, 'leboncoin', 'abc-123-def');
  dit(cf.ok && cf.n === 1 && cf.jobs['leboncoin:217'].confirme === 5 && !cf.jobs['leboncoin:218'].confirme, '« Publier » n’accorde que les tâches de CE compte (jamais celle d’un autre)', JSON.stringify(cf));
  dit(FA.faProchaine({ jobs: { 'leboncoin:217': jA } }, 'leboncoin') === null && !!FA.faProchaine({ jobs: { 'leboncoin:217': { ...jA, confirme: 5 } } }, 'leboncoin'), 'la file ne prend jamais une tâche « plus tard » sans son accord ; accordée, elle la prend');

  // ── 2. Le vrai fond ──
  const LBC = 'abc-123-def', UID = '111';
  const img = 'data:image/jpeg;base64,' + Buffer.from('photo-inventee').toString('base64');
  const brouillon = (id, numero) => ({ id, numero, origine: 'en-attente', titre: 'Nike Air Force 1 blanche ' + numero, description: 'Très belle paire, portée deux fois, propre.', marque: 'Nike', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], colis: 'moyen', categorie: 'Hommes > Chaussures > Baskets', prix: 80, majChamps: { prix: 1000 }, creeAt: '2026-12-15T09:00:00Z', depot: { photos: ['p1'], couverture: 'p1' }, dossier: { v: 1, photos: [{ id: 'p1' }] } });
  const dA = FA.faDemande({ site: 'leboncoin', brouillon: 'eabc12345', numero: '217', compte: LBC, attendre: true , reponses: { categorie: 'chaussures/baskets/homme' } }, null, Date.now() - 3600e3, cleNum);
  const dB = FA.faDemande({ site: 'leboncoin', brouillon: 'eabc12346', numero: '218', compte: LBC, attendre: true , reponses: { categorie: 'chaussures/baskets/homme' } }, null, Date.now() - 3500e3, cleNum);
  const dC = FA.faDemande({ site: 'leboncoin', brouillon: 'eabc12347', numero: '219', compte: 'autre-compte', attendre: true , reponses: { categorie: 'chaussures/baskets/homme' } }, null, Date.now() - 3400e3, cleNum);
  dit(dA.ok && dA.job.attendre === true, 'faDemande garde « attendre » (une tâche enregistrée pour plus tard)');
  const lignes0 = { main: { vrm_fiches_neuves: { eabc12345: brouillon('eabc12345', '217'), eabc12346: brouillon('eabc12346', '218'), eabc12347: brouillon('eabc12347', '219') }, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} },
    vrm_aussi_file: { v: 1, rev: 1, jobs: { [dA.cle]: dA.job, [dB.cle]: dB.job, [dC.cle]: dC.job } },
    studio_photos_217: { numero: '217', photos: [{ id: 'p1', img }] }, studio_photos_218: { numero: '218', photos: [{ id: 'p1', img }] }, studio_photos_219: { numero: '219', photos: [{ id: 'p1', img }] }, lbc_formulaires: { formulaires: {} } };
  const onglets = [{ id: 9, url: 'https://www.leboncoin.fr/mes-annonces', status: 'complete' }];
  const F = faireFond({ src, connecte: UID, lignes: copie(lignes0), onglets });
  const C = F.ctx;
  C.relaisSessionOwner = async () => 'owner-banc';
  C.compteUniqueOnglets = async (site) => ({ ok: true, compte: site === 'leboncoin' ? LBC : 'vc-1' });
  C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  C.nomCompteCapte = async () => 'boutique-banc';
  const appels = [];
  C.publierUnAussi = async (jobId, uid, art, site) => { appels.push({ site, num: art.numero, prix: art.sites[site].envoi && art.sites[site].envoi.fiche && art.sites[site].envoi.fiche.prix, cat: art.sites[site].envoi && art.sites[site].envoi.fiche && art.sites[site].envoi.fiche.categorie }); return { etat: 'publiee', id: '29000000' + appels.length, lien: 'https://www.leboncoin.fr/ad/x/29000000' + appels.length }; };
  const ligne = (id) => { const l = F.lignes[id]; return l && l.data ? l.data : l; };
  const etat = (cle) => (ligne('vrm_aussi_file').jobs || {})[cle] || {};
  const onglet = { id: 'x', tab: { id: 9, url: onglets[0].url }, url: onglets[0].url };
  if (typeof C.aussiFileTick !== 'function' || typeof C.aussiFileTickUn !== 'function') { dit(false, 'background.js : la file existe'); return { ok, ko, rouges }; }

  // 3. Sans accord : rien ne part.
  await C.aussiFileTickUn();
  dit(!appels.length && etat(dA.cle).etat === 'attente', 'l’extension allumée, sans SON accord : aucune tâche « plus tard » ne part', JSON.stringify({ appels, e: etat(dA.cle) }));

  // 2. Le panneau : la liste, puis une saisie (prix 95,50) enregistrée dans vrm_fiches_modifs, jamais dans main.
  const mainAvant = JSON.stringify(ligne('main'));
  const li = await F.envoyer({ from: 'vrm-badge', action: 'pretListe' }, onglet);
  dit(li && li.ok && li.site === 'leboncoin' && li.compte === LBC && (li.articles || []).length === 3 && li.articles.every((a) => a.numero && Array.isArray(a.manque)), 'le panneau liste les articles « En attente » numérotés, sur le compte de l’onglet', JSON.stringify(li && { ok: li.ok, site: li.site, n: (li.articles || []).length }));
  const md = await F.envoyer({ from: 'vrm-badge', action: 'pretModifier', id: 'eabc12345', champs: { prix: '95,50', categorie: 'Hommes > Chaussures > Baskets montantes' } }, onglet);
  const mods = ligne('vrm_fiches_modifs');
  dit(md && md.ok && mods && mods.fiches && mods.fiches.eabc12345 && mods.fiches.eabc12345.prix && mods.fiches.eabc12345.prix.v === 95.5, 'la saisie du panneau est enregistrée dans `vrm_fiches_modifs` (comparer-et-échanger)', JSON.stringify({ md, mods }));
  dit(JSON.stringify(ligne('main')) === mainAvant, 'l’extension n’écrit JAMAIS la ligne `main`');
  const li2 = await F.envoyer({ from: 'vrm-badge', action: 'pretListe' }, onglet);
  const a217 = li2 && (li2.articles || []).find((a) => a.numero === '217');
  dit(a217 && a217.champs.prix === 95.5 && a217.champs.categorie === 'Hommes > Chaussures > Baskets montantes', 'relue, la liste montre la fiche VUE (la saisie du panneau)', JSON.stringify(a217 && a217.champs));
  const ref = await F.envoyer({ from: 'vrm-badge', action: 'pretModifier', id: 'eabc12345', champs: { achat: 12 } }, onglet);
  dit(ref && !ref.ok && JSON.stringify(ligne('vrm_fiches_modifs')) === JSON.stringify(mods), 'un champ hors liste (prix d’achat) est refusé, rien n’est écrit');

  // 4. Le robot : ce compte seulement.
  const et = await F.envoyer({ from: 'vrm-capte', action: 'publierPrets' }, onglet);
  const cles = et && (et.prets || []).map((p) => p.cle);
  dit(et && et.ok && cles.length === 2 && cles.includes(dA.cle) && cles.includes(dB.cle) && !cles.includes(dC.cle), 'le robot demande pour les 2 articles de CE compte, pas celui d’un autre', JSON.stringify(et));
  const oui = await F.envoyer({ from: 'vrm-capte', action: 'publierOui', cles: [dA.cle, dB.cle, dC.cle] }, onglet);
  dit(oui && oui.ok && oui.n === 2 && Number(etat(dA.cle).confirme) > 0 && !(Number(etat(dC.cle).confirme) > 0), '« Publier » accorde ces 2-là, jamais celle de l’autre compte (même nommée)', JSON.stringify({ oui, c: etat(dC.cle) }));

  // 5. Accordée : elle part avec la fiche VUE, une fois ; la suivante attend son tour (1 à 3 min).
  await C.aussiFileTickUn();
  dit(appels.length === 1 && appels[0].num === '217' && [95.5, 96].includes(Number(appels[0].prix)), 'accordée : la première part avec le prix saisi dans le panneau (Leboncoin : à l’euro)', JSON.stringify(appels));
  dit(etat(dA.cle).etat === 'fait', '… « faite » sur l’identifiant rendu par le site', JSON.stringify(etat(dA.cle)));
  await C.aussiFileTickUn();
  dit(appels.length === 1 && etat(dB.cle).etat === 'attente', 'la suivante attend son tour (1 à 3 min au hasard), jamais deux d’affilée', JSON.stringify(appels));
  const s = (await C.chrome.storage.local.get('vrmRobotPub')).vrmRobotPub;
  const ecart = s ? Number(s.prochain) - Date.now() : 0;
  dit(s && ecart >= 55e3 && ecart <= 181e3, 'l’écart posé est entre 1 et 3 min', JSON.stringify(s));
  if (s) { s.prochain = Date.now() - 1; await C.chrome.storage.local.set({ vrmRobotPub: s }); }
  await C.aussiFileTickUn();
  dit(appels.length === 2 && appels[1].num === '218', 'son tour venu, la suivante part', JSON.stringify(appels));
  await C.aussiFileTickUn(); await C.aussiFileTickUn();
  dit(appels.length === 2 && etat(dC.cle).etat === 'attente', 'celle de l’autre compte attend toujours (rien sans SON accord)');
  const suite = await F.envoyer({ from: 'vrm-capte', action: 'publierSuivre' }, onglet);
  dit(suite && suite.serie && suite.serie.fini && suite.serie.enLigne.length === 2, 'le robot voit la série finie : 2 en ligne', JSON.stringify(suite && suite.serie));

  // 3 bis. Une tâche donnée l'extension allumée (sans « attendre ») part comme avant, sans question.
  const dD = FA.faDemande({ site: 'leboncoin', brouillon: 'eabc12345', numero: '217', compte: LBC , reponses: { categorie: 'chaussures/baskets/homme' } }, null, Date.now() - 100, cleNum);
  const F2 = faireFond({ src, connecte: UID, lignes: copie({ ...lignes0, vrm_aussi_file: { v: 1, rev: 1, jobs: { [dD.cle]: dD.job } } }), onglets: copie(onglets) });
  F2.ctx.relaisSessionOwner = async () => 'owner-banc'; F2.ctx.compteUniqueOnglets = async () => ({ ok: true, compte: LBC }); F2.ctx.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  const ap2 = []; F2.ctx.publierUnAussi = async () => { ap2.push(1); return { etat: 'publiee', id: '1' }; };
  await F2.ctx.aussiFileTickUn();
  dit(ap2.length === 1, 'une tâche donnée l’extension allumée part sans question (comme avant)');

  // 6. Le panneau : « Plus tard » attend le robot ; « Publier maintenant » part.
  const F3 = faireFond({ src, connecte: UID, lignes: copie({ ...lignes0, vrm_aussi_file: { v: 1, rev: 1, jobs: {} } }), onglets: copie(onglets) });
  F3.ctx.relaisSessionOwner = async () => 'owner-banc'; F3.ctx.compteUniqueOnglets = async () => ({ ok: true, compte: LBC }); F3.ctx.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  const ap3 = []; F3.ctx.publierUnAussi = async (j, u, art) => { ap3.push(art.numero); return { etat: 'publiee', id: '2' + ap3.length }; };
  const l3 = () => { const x = F3.lignes.vrm_aussi_file; return (x.data || x).jobs; };
  const sansConf = await F3.envoyer({ from: 'vrm-badge', action: 'pretPublier', id: 'eabc12346', quand: 'robot' }, onglet);
  dit(sansConf && !sansConf.ok && !Object.keys(l3()).length, 'sans confirmation explicite, le panneau ne pose rien');
  const tard = await F3.envoyer({ from: 'vrm-badge', action: 'pretPublier', id: 'eabc12346', quand: 'robot', confirme: true }, onglet);
  await F3.ctx.aussiFileTickUn();
  const j218 = l3()['leboncoin:218'];
  dit(tard && tard.ok && j218 && j218.attendre === true && !ap3.length, '« Plus tard » : la tâche est posée et ATTEND le robot (rien ne part)', JSON.stringify({ tard, j218 }));
  const now = await F3.envoyer({ from: 'vrm-badge', action: 'pretPublier', id: 'eabc12345', quand: 'maintenant', confirme: true }, onglet);
  await F3.ctx.aussiFileTickUn();
  // (Leboncoin demande SA catégorie : sans réponse posée dans VRM, la tâche prise passe « un champ à choisir » — elle a été PRISE.)
  const j217 = l3()['leboncoin:217'];
  dit(now && now.ok && j217 && j217.attendre !== true && j217.compte === LBC && (ap3[0] === '217' || j217.etat === 'a-choisir'), '« Publier maintenant » : la tâche est prise tout de suite, sur le compte de l’onglet', JSON.stringify({ now, ap3, j217: j217 && { etat: j217.etat, attendre: j217.attendre } }));
  // « Un champ à choisir » (la catégorie de Leboncoin) : le panneau la pose, dans la liste servie par le site seulement.
  if (j217 && j217.etat === 'a-choisir') {
    const lq = await F3.envoyer({ from: 'vrm-badge', action: 'pretListe' }, onglet);
    const t217 = lq && (lq.articles || []).find((a) => a.numero === '217');
    const q = t217 && t217.taches.leboncoin && (t217.taches.leboncoin.questions || [])[0];
    dit(q && q.cle && q.choix.length > 0, 'le panneau voit la question du site (sa liste de choix)', JSON.stringify(t217 && t217.taches));
    const faux = await F3.envoyer({ from: 'vrm-badge', action: 'pretPublier', id: 'eabc12345', quand: 'maintenant', confirme: true, reponses: { [q ? q.cle : 'categorie']: 'inventée/par/moi' } }, onglet);
    await F3.ctx.aussiFileTickUn();
    const jf = l3()['leboncoin:217'];
    dit(faux && faux.ok && !ap3.length && jf.etat === 'a-choisir' && !Object.values(jf.reponses || {}).includes('inventée/par/moi'), 'une réponse hors de la liste du site n’est jamais posée (rien ne part)', JSON.stringify(jf));
    const bon = await F3.envoyer({ from: 'vrm-badge', action: 'pretPublier', id: 'eabc12345', quand: 'maintenant', confirme: true, reponses: { [q.cle]: q.choix[0] } }, onglet);
    await F3.ctx.aussiFileTickUn();
    dit(bon && bon.ok && ap3.length === 1 && ap3[0] === '217', 'sa réponse choisie dans le panneau : l’article part', JSON.stringify({ bon, ap3, j: l3()['leboncoin:217'] }));
  }
  const deux = await F3.envoyer({ from: 'vrm-badge', action: 'pretPublier', id: 'eabc12346', quand: 'maintenant', confirme: true }, onglet);
  dit(deux && !deux.ok && deux.code === 'deja', 'jamais deux tâches pour un site et un N°', JSON.stringify(deux));

  // 2 bis. Lecture ratée : pas su, rien d'écrit, rien ne part.
  const F4 = faireFond({ src, connecte: UID, lignes: copie(lignes0), onglets: copie(onglets), lectureKO: (u) => /vrm_fiches_modifs/.test(String(u)) });
  F4.ctx.relaisSessionOwner = async () => 'owner-banc'; F4.ctx.compteUniqueOnglets = async () => ({ ok: true, compte: LBC }); F4.ctx.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  const ap4 = []; F4.ctx.publierUnAussi = async () => { ap4.push(1); return { etat: 'publiee', id: '1' }; };
  const l4 = await F4.envoyer({ from: 'vrm-badge', action: 'pretListe' }, onglet);
  const jobs4 = (F4.lignes.vrm_aussi_file.data || F4.lignes.vrm_aussi_file).jobs; for (const k of Object.keys(jobs4)) jobs4[k].confirme = Date.now();
  await F4.ctx.aussiFileTickUn();
  dit(l4 && !l4.ok && !ap4.length, 'la fiche préparée illisible : le panneau dit « pas su » et rien ne part (jamais la fiche d’avant)', JSON.stringify({ l4, ap4 }));
  return { ok, ko, rouges };
}

const MUTATIONS = [
  ["j.etat === 'attente' && !(j.attendre === true && !(Number(j.confirme) > 0))).sort", "j.etat === 'attente').sort", 'une tâche « plus tard » part sans accord'],
  ["if (!(await prTourVenu(p.job))) continue;", "", 'deux d’affilée sans écart'],
  ["{ const eff = await fichesEffectivesExt(main.vrm_fiches_neuves || {}); if (eff === null) return { lu: false }; main.vrm_fiches_neuves = eff; }", "", 'part avec la fiche d’avant (la saisie du panneau ignorée)'],
  ["const x = GARDES_APP.prConfirmer(L.jobs, cles, Date.now(), ici.site, ici.compte);", "const x = GARDES_APP.prConfirmer(L.jobs, cles, Date.now(), ici.site, '');", 'accorde aussi l’autre compte'],
  ["if (typeof v === 'string' && q.choix.includes(v)) out[q.cle] = v;", "if (typeof v === 'string') out[q.cle] = v;", 'réponse hors de la liste du site acceptée'],
  ["if (msg.confirme !== true) return { ok: false, code: 'confirmation' };", "", 'le panneau pose sans confirmation'],
];

(async () => {
  const r = await controles(BG, true);
  let mko = 0;
  console.log('\n— Mutations (dans une copie du fond : chacune doit faire passer au moins un contrôle au rouge)');
  const t0 = fs.readFileSync(BG, 'utf8');
  for (const [de, vers, nom] of MUTATIONS) {
    if (!t0.includes(de)) { console.log('❌ mutation introuvable : ' + nom); mko++; continue; }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-pp-')); const f = path.join(dir, 'background.js');
    fs.writeFileSync(f, t0.split(de).join(vers));
    try { const m = await controles(f, false); if (m.ko > 0) console.log(`✅ mutation « ${nom} » ⇒ ${m.ko} rouge(s) (${m.rouges[0].slice(0, 70)}…)`); else { console.log(`❌ mutation « ${nom} » : aucun contrôle ne la voit`); mko++; } }
    finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  const tot = r.ko + mko;
  console.log(`\n${tot ? '❌' : '✅'} audit-publier-pret : ${r.ok} verts, ${r.ko} rouge(s) ; ${MUTATIONS.length - mko}/${MUTATIONS.length} mutations vues`);
  process.exit(tot ? 1 : 0);
})();
