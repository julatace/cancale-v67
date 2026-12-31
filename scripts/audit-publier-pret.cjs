#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — PRÉPARER À L'AVANCE, LE ROBOT DEMANDE, ON PUBLIE (15 déc., ext. 5.666.0 `publierpret`)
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

async function controles(src, bavard, racine = R, enChemin = '') {
  // (31 déc., lancement) Leboncoin / Vestiaire cachés (PLATEFORMES_BIENTOT) : le mécanisme qui reviendra se joue INTERRUPTEUR COUPÉ
  // (scripts/_sans-interrupteur.cjs, comme audit-lbcvc-optionnel) ; ce qui est caché aujourd'hui : audit-plateformes-bientot V.
  src = require('./_sans-interrupteur.cjs').copieSansInterrupteur(src);
  let ok = 0, ko = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) { ok++; if (bavard) console.log('✅ ' + m); } else { ko++; rouges.push(m); if (bavard) console.log('❌ ' + m + (d ? `\n   ${String(d).slice(0, 400)}` : '')); } };
  const PR = await import('file://' + path.join(racine, 'src/publier/pretRobot.js')).catch(() => null);
  const FA = await import('file://' + path.join(racine, 'src/enAttente/fileAussi.js')).catch(() => null);
  const RG = await import('file://' + path.join(racine, 'src/publier/reglagesPublier.js')).catch(() => null);
  const EN = await import('file://' + (enChemin || path.join(R, 'api/_lib/enligne-notif.js'))).catch(() => null);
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

  // ── 1 bis. « Fiche prête à 100 % » (une règle, la même partout) ──
  const pleine = { titre: 'Nike Air Max 90', description: 'Très belle paire, portée deux fois.', categorie: 'Hommes > Chaussures > Baskets', marque: 'Nike', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], colis: 'moyen', prix: 80 };
  const e0 = PR.prEtat && PR.prEtat(pleine, 3);
  dit(e0 && e0.prete && e0.premier === '', 'une fiche complète avec ses photos est « Prête »', JSON.stringify(e0));
  const e1 = PR.prEtat && PR.prEtat({ ...pleine, taille: '', prix: null }, 3);
  dit(e1 && !e1.prete && e1.premier === 'prix' && e1.manque.includes('taille'), '« Il manque : le prix » d’abord (dans l’ordre où il remplit), la taille ensuite', JSON.stringify(e1));
  // (15 déc., « toutes les catégories ») La taille se juge sur la GRILLE servie par Vinted pour SA catégorie — jamais sur un mot.
  const SML = { options: [{ id: 206, t: 'S' }, { id: 207, t: 'M' }, { id: 208, t: 'L' }] }, SANS = { options: [], sansTaille: true };
  const robe = { ...pleine, titre: 'Robe Zara', categorie: 'Femmes > Vêtements > Robes', marque: 'Zara', taille: '' };
  const vase = { ...pleine, titre: 'Vase en grès', categorie: 'Maison > Décoration > Vases', marque: 'Sans marque', taille: '' };
  const e2 = PR.prEtat && PR.prEtat(vase, 3, SANS);
  dit(e2 && e2.prete && e2.grille === 'sans', 'un objet dont la grille servie par Vinted est « sans taille » est « Prête » sans taille', JSON.stringify(e2));
  const e2b = PR.prEtat && PR.prEtat(vase, 3, null);
  dit(e2b && !e2b.prete && e2b.premier === 'taille' && e2b.grille === 'pas-lue', 'grille pas encore lue : la taille est DEMANDÉE (jamais devinée d’après le nom de la catégorie)', JSON.stringify(e2b));
  const e2c = PR.prEtat && [PR.prEtat(robe, 3, SML), PR.prEtat({ ...robe, taille: 'XXL' }, 3, SML), PR.prEtat({ ...robe, taille: 'm' }, 3, SML)];
  dit(e2c && e2c[0].premier === 'taille' && e2c[1].premier === 'taille' && e2c[2].prete && e2c[2].grille === 'lue', 'un vêtement à grille S/M/L : sans taille ou hors grille (XXL) ⇒ « Il manque : la taille » ; « M » de la grille ⇒ « Prête »', JSON.stringify(e2c));
  const e3 = PR.prEtat && PR.prEtat({ ...pleine, taille: '' }, 3);
  dit(e3 && !e3.prete && e3.premier === 'taille', 'des baskets sans taille : « Il manque : la taille »', JSON.stringify(e3));
  dit(PR.prEtat && !PR.prEtat(pleine, 0).prete && PR.prEtat(pleine, 0).premier === 'photos', 'sans photo : « Il manque : les photos »');
  // ── 1 ter. SA description type ──
  const fd = { id: 'e1', numero: '12', marque: 'Nike', modele: 'Air Max 90', taille: '', etat: 'Très bon état' };
  const pd = PR.prPoserDescriptionType && PR.prPoserDescriptionType(fd, '{marque} {modèle}, taille {taille}, {état}. Réf {N°} {N°}');
  dit(pd && pd.description === 'Nike Air Max 90, taille {taille}, Très bon état. Réf 12', 'la description type : remplacée sans IA, une case vide reste écrite (sans accent), un seul N°', JSON.stringify(pd && pd.description));
  { const fx = { marque: 'Nike', modele: 'Air Max', taille: '42', etat: 'Bon', numero: '12' };
    const ls = ['{brand} {model} {size} {condition} {No.}', '{marca} {modelo} {talla} {estado} {N.º}', '{marca} {modello} {taglia} {condizione} {N.}', '{Marke} {Modell} {Größe} {Zustand} {Nr.}'].map((t) => PR.prDescriptionType && PR.prDescriptionType(t, fx));
    const vide = PR.prDescriptionType && PR.prDescriptionType('{Marke} {Größe}', { marque: 'Nike' });
    dit(ls.every((x) => x === 'Nike Air Max 42 Bon 12') && vide === 'Nike {taille}' && PR.prEtat({ ...pleine, description: 'Très belle paire ' + vide }, 3).premier === 'description', 'les cases dans SA langue (en, es, it, de) se remplissent aussi ; vide ⇒ la case canonique, vue par la règle du dépôt', JSON.stringify({ ls, vide })); }
  dit(pd && PR.prEtat({ ...pleine, description: pd.description }, 3).premier === 'description', 'une case vide dans la description bloque (« Il manque : la description »)');
  const suiv = pd && PR.prFicheEffective({ ...pd, taille: '43' }, null);
  dit(suiv && suiv.description === 'Nike Air Max 90, taille 43, Très bon état. Réf 12', 'tant qu’il n’y touche pas, elle suit la fiche (la taille posée)', JSON.stringify(suiv && suiv.description));
  const sienne = pd && PR.prFicheEffective({ ...pd, taille: '43', description: 'Mon texte à moi' }, null);
  dit(sienne && sienne.description === 'Mon texte à moi', 'retouchée par lui : jamais réécrite');
  dit(PR.prPoserDescriptionType && PR.prPoserDescriptionType({ id: 'e2', description: 'Déjà écrite' }, '{marque}').description === 'Déjà écrite', 'une description déjà écrite n’est jamais écrasée à la création');
  // ── 1 quater. La série au hasard, par petits groupes ; SON arrêt ──
  let S = {}, prec = new Set(), dansBornes = true, jamaisEgal = true, longs = 0;
  for (let i = 0; i < 40 && PR.prProchainDelai; i++) { const d = PR.prProchainDelai(S); if (prec.has(d.sec)) jamaisEgal = false; prec.add(d.sec); if (d.long) longs++; if (d.long ? !(d.sec >= 480 && d.sec <= 900) : !(d.sec >= 60 && d.sec <= 180)) dansBornes = false; S = { delais: d.delais, groupe: d.groupe, dansGroupe: d.dansGroupe }; }
  dit(PR.prProchainDelai && dansBornes && jamaisEgal && longs >= 6 && longs <= 14, 'série : 1 à 3 min au hasard, jamais deux fois le même délai, une pause de 8 à 15 min après 3 à 5 articles', JSON.stringify({ dansBornes, jamaisEgal, longs }));
  const ar = PR.prArreter && PR.prArreter({ 'vinted:1': { etat: 'attente', confirme: 5, confirmePar: 'robot', attendre: true }, 'vinted:2': { etat: 'en-cours', confirme: 5 }, 'vinted:3': { etat: 'attente' } }, ['vinted:1', 'vinted:2'], 9);
  dit(ar && ar.n === 1 && !ar.jobs['vinted:1'].confirme && ar.jobs['vinted:1'].attendre === true && ar.jobs['vinted:2'].etat === 'en-cours' && !ar.jobs['vinted:3'].attendre, '« Arrêter » : ce qui n’est pas parti revient à son accord ; l’article en cours finit ; rien d’autre', JSON.stringify(ar));
  // ── 1 quinquies. « Brouillon d'abord » ──
  const ib = FA.faDepotIssue({ etape: 'fait', draftId: '4000123' }, 'brouillon');
  dit(ib && ib.etat === 'brouillon' && ib.id === '4000123' && /\/items\/4000123\/edit$/.test(ib.lien) && FA.faDepotIssue({ etape: 'fait', draftId: '4000123' }, 'publier').etat === 'pas-su', 'brouillon demandé : « en brouillon » (jamais « en ligne ») ; en mode publier, un brouillon seul reste « pas su »', JSON.stringify(ib));
  const ab = FA.faApres({ site: 'vinted', numero: '12', etat: 'en-cours' }, ib, 1);
  dit(ab.etat === 'brouillon' && ab.id === '4000123' && FA.faDemande({ site: 'vinted', brouillon: 'eabc12345', numero: '12' }, { jobs: { 'vinted:12': ab } }, 2, cleNum).code === 'deja', 'la tâche « brouillon » est active (jamais une seconde) et garde le lien du brouillon', JSON.stringify(ab));
  // ── 1 sexies. Sites par défaut ──
  dit(RG && RG.lireReglagesPublier(null).brouillon === false && !Object.keys(RG.lireReglagesPublier(null).sites).length, 'réglages par défaut : brouillon éteint, aucun site coché d’office');
  const sd = RG && RG.sitesParDefaut({ sites: { vinted: ['111', '222'], leboncoin: ['abc'] } }, (site, c) => (c === '111' ? 'restreint' : c === 'abc' ? 'absent' : ''));
  dit(sd && sd.coches.vinted === '222' && !sd.coches.leboncoin && sd.ecartes.length === 2 && sd.ecartes.some((x) => x.compte === '111' && x.raison === 'restreint'), 'un compte restreint ou absent n’est jamais coché d’office — il est DIT', JSON.stringify(sd));
  // ── 1 septies. « N° 12 en ligne » sur l'iPhone ──
  if (!EN) dit(false, 'api/_lib/enligne-notif.js existe');
  else {
    let memo = null; const envois = [];
    const base = { cle: 'vinted:12', prefs: async () => ({}), getRow: async () => memo, ecrire: async (id, d) => { memo = d; return true; }, pousser: async (p) => { envois.push(p); return { sent: 1 }; } };
    const jf = { 'vinted:12': { site: 'vinted', numero: '12', etat: 'fait', id: '4000999', lien: 'https://evil.example/x' } };
    const r1 = await EN.notifierEnLigne({ ...base, lireJobs: async () => jf });
    dit(r1.envoye && envois.length === 1 && envois[0].title === 'N° 12 en ligne sur Vinted' && envois[0].url === 'https://www.vinted.fr/items/4000999', '« N° 12 en ligne sur Vinted », le lien REFAIT depuis l’identifiant (jamais celui de la ligne)', JSON.stringify(envois));
    await EN.notifierEnLigne({ ...base, lireJobs: async () => jf });
    dit(envois.length === 1, 'une fois par article et par site (jamais deux)');
    const r3 = await EN.notifierEnLigne({ ...base, cle: 'vinted:13', lireJobs: async () => ({ 'vinted:13': { site: 'vinted', numero: '13', etat: 'brouillon', id: '4000777' } }) });
    const r4 = await EN.notifierEnLigne({ ...base, cle: 'vinted:14', prefs: async () => ({ enligne: false }), lireJobs: async () => ({ 'vinted:14': { site: 'vinted', numero: '14', etat: 'fait', id: '4000778' } }) });
    const r5 = await EN.notifierEnLigne({ ...base, cle: 'vinted:15', getRow: async () => undefined, lireJobs: async () => ({ 'vinted:15': { site: 'vinted', numero: '15', etat: 'fait', id: '4000779' } }) });
    dit(!r3.envoye && !r4.envoye && !r5.envoye && envois.length === 1, 'rien sur un brouillon (pas vu en ligne), ni éteinte par lui, ni mémo illisible', JSON.stringify([r3, r4, r5]));
  }

  // ── 2. Le vrai fond ──
  const LBC = 'abc-123-def', UID = '111';
  const img = 'data:image/jpeg;base64,' + Buffer.from('photo-inventee').toString('base64');
  const brouillon = (id, numero) => ({ id, numero, origine: 'en-attente', titre: 'Nike Air Force 1 blanche ' + numero, description: 'Très belle paire, portée deux fois, propre.', marque: 'Nike', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], colis: 'moyen', categorie: 'Hommes > Chaussures > Baskets', prix: 80, majChamps: { prix: 1000 }, creeAt: '2026-12-15T09:00:00Z', depot: { photos: ['p1'], couverture: 'p1' }, dossier: { v: 1, photos: [{ id: 'p1' }] } });
  const dA = FA.faDemande({ site: 'leboncoin', brouillon: 'eabc12345', numero: '217', compte: LBC, attendre: true , reponses: { categorie: 'chaussures/baskets/homme' } }, null, Date.now() - 3600e3, cleNum);
  const dB = FA.faDemande({ site: 'leboncoin', brouillon: 'eabc12346', numero: '218', compte: LBC, attendre: true , reponses: { categorie: 'chaussures/baskets/homme' } }, null, Date.now() - 3500e3, cleNum);
  const dC = FA.faDemande({ site: 'leboncoin', brouillon: 'eabc12347', numero: '219', compte: 'autre-compte', attendre: true , reponses: { categorie: 'chaussures/baskets/homme' } }, null, Date.now() - 3400e3, cleNum);
  const dE = FA.faDemande({ site: 'leboncoin', brouillon: 'eabc12348', numero: '220', compte: LBC, attendre: true, reponses: { categorie: 'chaussures/baskets/homme' } }, null, Date.now() - 3300e3, cleNum);
  dit(dA.ok && dA.job.attendre === true, 'faDemande garde « attendre » (une tâche enregistrée pour plus tard)');
  const lignes0 = { main: { vrm_fiches_neuves: { eabc12345: brouillon('eabc12345', '217'), eabc12346: brouillon('eabc12346', '218'), eabc12347: brouillon('eabc12347', '219'), eabc12348: { ...brouillon('eabc12348', '220'), taille: '' } }, vinted_annonce_numeros: {}, vinted_buyprice_by_num: {} },
    vrm_aussi_file: { v: 1, rev: 1, jobs: { [dA.cle]: dA.job, [dB.cle]: dB.job, [dC.cle]: dC.job, [dE.cle]: dE.job } },
    studio_photos_217: { numero: '217', photos: [{ id: 'p1', img }] }, studio_photos_218: { numero: '218', photos: [{ id: 'p1', img }] }, studio_photos_219: { numero: '219', photos: [{ id: 'p1', img }] }, studio_photos_220: { numero: '220', photos: [{ id: 'p1', img }] }, lbc_formulaires: { formulaires: {} } };
  const onglets = [{ id: 9, url: 'https://www.leboncoin.fr/mes-annonces', status: 'complete' }];
  const F = faireFond({ src, connecte: UID, lignes: copie(lignes0), onglets });
  const C = F.ctx;
  C.relaisSessionOwner = async () => 'owner-banc';
  C.compteUniqueOnglets = async (site) => ({ ok: true, compte: site === 'leboncoin' ? LBC : 'vc-1' });
  C.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
  C.nomCompteCapte = async () => 'boutique-banc';
  const appels = [], pousses = [];
  C.prPousserEnLigne = (cle) => { pousses.push(cle); };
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
  dit(li && li.ok && li.site === 'leboncoin' && li.compte === LBC && (li.articles || []).length === 4 && li.articles.every((a) => a.numero && Array.isArray(a.manque) && a.etat && typeof a.etat.prete === 'boolean') && li.articles.find((a) => a.numero === '220').etat.premier === 'taille', 'le panneau liste les articles « En attente » numérotés, sur le compte de l’onglet', JSON.stringify(li && { ok: li.ok, site: li.site, n: (li.articles || []).length }));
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
  dit(et && !cles.includes(dE.cle) && et.nAttendent === 1 && et.attendent[0].numero === '220' && et.attendent[0].premier === 'taille', 'le robot ne propose que les fiches « Prête » ; il dit combien attendent un champ, et lequel', JSON.stringify(et && { n: et.nAttendent, a: et.attendent }));
  const oui = await F.envoyer({ from: 'vrm-capte', action: 'publierOui', cles: [dA.cle, dB.cle, dC.cle] }, onglet);
  dit(oui && oui.ok && oui.n === 2 && Number(etat(dA.cle).confirme) > 0 && !(Number(etat(dC.cle).confirme) > 0), '« Publier » accorde ces 2-là, jamais celle de l’autre compte (même nommée)', JSON.stringify({ oui, c: etat(dC.cle) }));

  // 4 bis (15 déc., « je vais publier que 1 ») : la liste du robot — SEUL le coché est accordé ; les décochés restent en
  //   attente et ne sont pas reproposés avant la prochaine ouverture (`chrome.storage.session`).
  // 4 ter (« que sur ordi ») : le paquet Orion (iPhone) ne propose rien et refuse un « Publier » envoyé quand même.
  {
    const sessionFausse = (ctx) => { const ses = {}; const cl = (k) => (Array.isArray(k) ? k : typeof k === 'string' ? [k] : Object.keys(k || {}));
      ctx.chrome.storage.session = { get: async (k) => { const o = {}; for (const c of cl(k)) if (ses[c] !== undefined) o[c] = copie(ses[c]); return o; }, set: async (o) => { Object.assign(ses, copie(o)); }, remove: async (k) => { for (const c of [].concat(k)) delete ses[c]; } }; };
    const fond = (orion) => { const X = faireFond({ src, connecte: UID, lignes: copie({ ...lignes0, vrm_aussi_file: { v: 1, rev: 1, jobs: { [dA.cle]: dA.job, [dB.cle]: dB.job } } }), onglets: copie(onglets) });
      X.ctx.relaisSessionOwner = async () => 'owner-banc'; X.ctx.compteUniqueOnglets = async () => ({ ok: true, compte: LBC }); X.ctx.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() }); X.ctx.nomCompteCapte = async () => 'boutique-banc';
      X.ctx.prPousserEnLigne = () => {}; X.parties = []; X.ctx.publierUnAussi = async (j, u, art) => { X.parties.push(art.numero); return { etat: 'publiee', id: '3' + X.parties.length }; };
      if (!X.ctx.chrome.storage.session) sessionFausse(X.ctx); if (orion) X.ctx.__vrmOrionCompat = true; return X; };
    const jobsDe = (X) => (X.lignes.vrm_aussi_file.data || X.lignes.vrm_aussi_file).jobs;
    const FS = fond(false);
    const un = await FS.envoyer({ from: 'vrm-capte', action: 'publierOui', cles: [dA.cle], ecartes: [dB.cle] }, onglet);
    dit(un && un.ok && un.n === 1 && Number(jobsDe(FS)[dA.cle].confirme) > 0 && !(Number(jobsDe(FS)[dB.cle].confirme) > 0) && jobsDe(FS)[dB.cle].etat === 'attente', 'liste : 1 coché sur 2 ⇒ SEUL lui est accordé ; le décoché reste en attente, sans accord', JSON.stringify({ un, b: jobsDe(FS)[dB.cle] }));
    await FS.ctx.aussiFileTickUn(); await FS.ctx.aussiFileTickUn();
    dit(FS.parties.join(',') === '217', 'liste : seul le coché part (N° 217), jamais le décoché', JSON.stringify(FS.parties));
    const re = await FS.envoyer({ from: 'vrm-capte', action: 'publierPrets' }, onglet);
    dit(re && re.ok && !(re.prets || []).some((p) => p.cle === dB.cle), 'liste : le décoché n’est pas reproposé avant la prochaine ouverture', JSON.stringify(re && re.prets));
    const zero = await FS.envoyer({ from: 'vrm-capte', action: 'publierOui', cles: [], ecartes: [dB.cle] }, onglet);
    dit(zero && !zero.ok && !(Number(jobsDe(FS)[dB.cle].confirme) > 0), 'liste : 0 coché ⇒ rien d’accordé', JSON.stringify(zero));
    const FO = fond(true);
    const eo = await FO.envoyer({ from: 'vrm-capte', action: 'publierPrets' }, onglet);
    dit(eo && eo.ok && eo.telephone === true && !(eo.prets || []).length && !(eo.brouillons || []).length, 'iPhone (paquet Orion) : le robot ne propose rien à publier', JSON.stringify(eo));
    const oo = await FO.envoyer({ from: 'vrm-capte', action: 'publierOui', cles: [dA.cle, dB.cle] }, onglet);
    const po = await FO.envoyer({ from: 'vrm-badge', action: 'pretPublier', id: 'eabc12346', quand: 'maintenant', confirme: true }, onglet);
    await FO.ctx.aussiFileTickUn();
    dit(oo && !oo.ok && oo.code === 'telephone' && po && !po.ok && po.code === 'telephone' && !Object.values(jobsDe(FO)).some((j) => Number(j.confirme) > 0) && !FO.parties.length, 'iPhone : un « Publier » envoyé quand même (robot ou panneau) est refusé, rien d’accordé, rien ne part', JSON.stringify({ oo, po }));
  }

  // 5. Accordée : elle part avec la fiche VUE, une fois ; la suivante attend son tour (1 à 3 min).
  await C.aussiFileTickUn();
  dit(appels.length === 1 && appels[0].num === '217' && [95.5, 96].includes(Number(appels[0].prix)), 'accordée : la première part avec le prix saisi dans le panneau (Leboncoin : à l’euro)', JSON.stringify(appels));
  dit(etat(dA.cle).etat === 'fait', '… « faite » sur l’identifiant rendu par le site', JSON.stringify(etat(dA.cle)));
  dit(pousses.length === 1 && pousses[0] === dA.cle, '« N° 217 en ligne » part vers l’iPhone (la clé de la tâche seulement ; le serveur relit)', JSON.stringify(pousses));
  await C.aussiFileTickUn();
  dit(appels.length === 1 && etat(dB.cle).etat === 'attente', 'la suivante attend son tour (1 à 3 min au hasard), jamais deux d’affilée', JSON.stringify(appels));
  const s = (await C.chrome.storage.local.get('vrmRobotPub')).vrmRobotPub;
  const ecart = s ? Number(s.prochain) - Date.now() : 0;
  dit(s && ecart >= 55e3 && ecart <= 181e3, 'l’écart posé est entre 1 et 3 min', JSON.stringify(s));
  // SA pause : rien ne part, même son tour venu ; SA reprise : la suite repart (jamais tout de suite).
  const pa = await F.envoyer({ from: 'vrm-capte', action: 'publierPause' }, onglet);
  { const s2 = (await C.chrome.storage.local.get('vrmRobotPub')).vrmRobotPub || { cles: [] }; s2.prochain = Date.now() - 1; await C.chrome.storage.local.set({ vrmRobotPub: s2 }); }
  await C.aussiFileTickUn();
  dit(pa && pa.ok && pa.pause === true && appels.length === 1, 'en pause : rien ne part, même son tour venu', JSON.stringify({ pa, appels }));
  const rp = await F.envoyer({ from: 'vrm-capte', action: 'publierReprendre' }, onglet);
  { const s3 = (await C.chrome.storage.local.get('vrmRobotPub')).vrmRobotPub || { cles: [] }; dit(rp && rp.ok && !s3.pause && Number(s3.prochain) > Date.now() + 10e3, 'reprise : la suite repart, jamais à l’instant'); s3.prochain = Date.now() - 1; await C.chrome.storage.local.set({ vrmRobotPub: s3 }); }
  await C.aussiFileTickUn();
  dit(appels.length === 2 && appels[1].num === '218', 'son tour venu, la suivante part', JSON.stringify(appels));
  await C.aussiFileTickUn(); await C.aussiFileTickUn();
  dit(appels.length === 2 && etat(dC.cle).etat === 'attente', 'celle de l’autre compte attend toujours (rien sans SON accord)');
  const suite = await F.envoyer({ from: 'vrm-capte', action: 'publierSuivre' }, onglet);
  dit(suite && suite.serie && suite.serie.fini && suite.serie.enLigne.length === 2, 'le robot voit la série finie : 2 en ligne', JSON.stringify(suite && suite.serie));

  // 5 bis. SON « Arrêter » : ce qui n'est pas parti revient à son accord ; rien ne part ensuite.
  {
    const FX = faireFond({ src, connecte: UID, lignes: copie({ ...lignes0, vrm_aussi_file: { v: 1, rev: 1, jobs: { [dA.cle]: dA.job, [dB.cle]: dB.job } } }), onglets: copie(onglets) });
    FX.ctx.relaisSessionOwner = async () => 'owner-banc'; FX.ctx.compteUniqueOnglets = async () => ({ ok: true, compte: LBC }); FX.ctx.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() }); FX.ctx.nomCompteCapte = async () => '';
    const apx = []; FX.ctx.publierUnAussi = async (j, u, art) => { apx.push(art.numero); return { etat: 'publiee', id: '3' + apx.length }; }; FX.ctx.prPousserEnLigne = () => {};
    await FX.envoyer({ from: 'vrm-capte', action: 'publierOui', cles: [dA.cle, dB.cle] }, onglet);
    const st = await FX.envoyer({ from: 'vrm-capte', action: 'publierArreter' }, onglet);
    await FX.ctx.aussiFileTickUn(); await FX.ctx.aussiFileTickUn();
    const jx = (FX.lignes.vrm_aussi_file.data || FX.lignes.vrm_aussi_file).jobs;
    dit(st && st.ok && st.n === 2 && !apx.length && !jx[dA.cle].confirme && jx[dA.cle].attendre === true && jx[dA.cle].etat === 'attente', '« Arrêter » : rien ne part ; les 2 articles attendent de nouveau son accord (rien d’annulé)', JSON.stringify({ st, apx, j: jx[dA.cle] }));
  }
  // 5 ter. « Brouillon d'abord » : SON « Mettre en ligne » touché dans VRM (`enLigne`) ; sans ce toucher, rien.
  {
    const jb = { site: 'vinted', brouillon: 'eabc12345', numero: '217', compte: UID, etat: 'brouillon', id: '4000123', lien: 'https://www.vinted.fr/items/4000123/edit', at: 1, maj: 1 };
    const FB = faireFond({ src, connecte: UID, lignes: copie({ ...lignes0, vrm_aussi_file: { v: 1, rev: 1, jobs: { 'vinted:217': jb } } }), onglets: [{ id: 5, url: 'https://www.vinted.fr/', status: 'complete' }] });
    FB.ctx.relaisSessionOwner = async () => 'owner-banc'; FB.ctx.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() }); FB.ctx.compteConnecte = async () => UID; FB.ctx.depotEtat = async () => null;
    const pb = [], pp = []; FB.ctx.publierBrouillon = async (m) => { pb.push(m.draftId); return { accepte: true, etape: 'fait', itemId: '4000123' }; }; FB.ctx.avecActionPlein = async (a, b, fn) => fn(); FB.ctx.prPousserEnLigne = (c) => pp.push(c);
    const jl = () => (FB.lignes.vrm_aussi_file.data || FB.lignes.vrm_aussi_file).jobs['vinted:217'];
    await FB.ctx.aussiFileTickUn();
    dit(!pb.length && jl().etat === 'brouillon', 'un brouillon de la file ne part JAMAIS en ligne sans son toucher', JSON.stringify(jl()));
    jl().enLigne = Date.now();
    await FB.ctx.aussiFileTickUn(); await FB.ctx.aussiFileTickUn();
    dit(pb.length === 1 && pb[0] === '4000123' && jl().etat === 'fait' && jl().id === '4000123' && pp[0] === 'vinted:217', 'son « Mettre en ligne » : une fois, « en ligne » sur l’identifiant rendu, puis « N° en ligne » sur l’iPhone', JSON.stringify({ pb, j: jl(), pp }));
  }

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

  // 2 ter (15 déc., « toutes les catégories, absolument tout ») : le VRAI fond juge la taille sur la grille servie par Vinted
  //   pour la catégorie EXACTE de l'article (catalogue `vinted_catalogue`, grille `vinted_tailles_{id}`) : une robe à grille S/M/L,
  //   un vase sans taille, une jupe dont la grille n'est pas lue ; et une grille « sans taille » lue est publiée pour VRM.
  {
    const ARBRE = { catalogs: [
      { id: 1904, title: 'Femmes', catalogs: [{ id: 4, title: 'Vêtements', catalogs: [{ id: 10, title: 'Robes' }, { id: 11, title: 'Jupes' }] }] },
      { id: 1918, title: 'Maison', catalogs: [{ id: 1920, title: 'Décoration', catalogs: [{ id: 1934, title: 'Vases' }] }] },
      { id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets' }] }] } ] };
    const art = (id, numero, x) => ({ ...brouillon(id, numero), titre: 'Article ' + numero, marque: 'Zara', ...x });
    const fiches = { ecat00001: art('ecat00001', '301', { categorie: 'Femmes > Vêtements > Robes', taille: 'M' }), ecat00002: art('ecat00002', '302', { categorie: 'Femmes › Vêtements › Robes', taille: 'XXL' }),
      ecat00003: art('ecat00003', '303', { categorie: 'Maison > Décoration > Vases', taille: '' }), ecat00004: art('ecat00004', '304', { categorie: 'Femmes > Vêtements > Jupes', taille: '' }) };
    const lg = { ...copie(lignes0), main: { ...copie(lignes0.main), vrm_fiches_neuves: fiches }, vrm_aussi_file: { v: 1, rev: 1, jobs: {} },
      vinted_catalogue: { corps: JSON.stringify(ARBRE), at: '2026-12-15T08:00:00Z' },
      vinted_tailles_10: { v: 1, cat: 10, options: [{ id: 206, t: 'S' }, { id: 207, t: 'M' }, { id: 208, t: 'L' }], at: '2026-12-15T08:00:00Z' },
      vinted_tailles_1934: { v: 1, cat: 1934, sansTaille: true, options: [], at: '2026-12-15T08:00:00Z' } };
    for (const n of ['301', '302', '303', '304']) lg['studio_photos_' + n] = { numero: n, photos: [{ id: 'p1', img }] };
    const FG = faireFond({ src, connecte: UID, lignes: lg, onglets: copie(onglets) });
    FG.ctx.relaisSessionOwner = async () => 'owner-banc'; FG.ctx.compteUniqueOnglets = async () => ({ ok: true, compte: LBC }); FG.ctx.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() }); FG.ctx.nomCompteCapte = async () => '';
    const lc = await FG.envoyer({ from: 'vrm-badge', action: 'pretListe' }, onglet);
    const a = (n) => ((lc && lc.articles) || []).find((x) => x.numero === n) || { etat: {}, grille: {} };
    dit(lc && lc.ok && a('301').etat.prete === true && a('301').grille.etat === 'lue' && a('301').grille.cat === '10' && a('301').grille.tailles.join() === 'S,M,L', 'fond : une robe (grille S/M/L lue, « M ») est « Prête » ; le panneau reçoit la grille de Vinted', JSON.stringify(a('301')));
    dit(a('302').etat.premier === 'taille' && a('302').grille.etat === 'lue', 'fond : « XXL » hors de la grille S/M/L (« › » vaut « > ») ⇒ « Il manque : la taille »', JSON.stringify(a('302').etat));
    dit(a('303').etat.prete === true && a('303').grille.etat === 'sans' && !a('303').manque.includes('taille'), 'fond : un vase (catégorie lue SANS taille) est « Prête » sans taille', JSON.stringify(a('303')));
    dit(a('304').etat.premier === 'taille' && a('304').grille.etat === 'pas-lue' && a('304').grille.cat === '11', 'fond : une jupe dont la grille n’est pas lue ⇒ la taille est demandée, jamais devinée', JSON.stringify(a('304')));
    const gs = await FG.envoyer({ from: 'vrm-badge', action: 'pretGrille', categorie: 'Maison > Décoration > Vases' }, onglet);
    const gk = await FG.envoyer({ from: 'vrm-badge', action: 'pretGrille', categorie: 'Femmes > Vêtements > Jupes', lire: true }, onglet);
    const gh = await FG.envoyer({ from: 'vrm-badge', action: 'pretGrille', categorie: 'Robes' }, onglet);
    dit(gs && gs.ok && gs.etat === 'sans' && gk && !gk.ok && gk.code === 'onglet' && gh && gh.etat === 'categorie' && !gh.cat, 'pretGrille : « sans » lu ; « lire » hors d’un onglet Vinted refusé (rien lu ailleurs) ; une catégorie qui n’est pas un chemin EXACT du catalogue (« Robes ») n’a pas de grille', JSON.stringify({ gs, gk, gh }));
    if (typeof FG.ctx.rangerGrilleTailles === 'function') {
      await FG.ctx.rangerGrilleTailles(1935, { attributes: [{ code: 'brand', required: true }, { code: 'status', required: true }] });
      await FG.ctx.rangerGrilleTailles(12, { attributes: [{ code: 'size', required: true, configuration: { options: [{ id: 206, title: 'S' }, { id: 207, title: 'M' }] } }] });
      await new Promise((r) => setTimeout(r, 30));
      const L = (id) => { const l = FG.lignes[id]; return l && l.data ? l.data : l; };
      dit(L('vinted_tailles_1935') && L('vinted_tailles_1935').sansTaille === true && L('vinted_tailles_12') && L('vinted_tailles_12').options.map((o) => o.t).join() === 'S,M', 'une catégorie lue SANS taille est publiée pour VRM (`sansTaille`), une grille lue aussi', JSON.stringify({ a: L('vinted_tailles_1935'), b: L('vinted_tailles_12') }));
    } else dit(false, 'background.js : rangerGrilleTailles existe');
  }
  return { ok, ko, rouges };
}

const MUTATIONS = [
  ["manque: GARDES_APP.manquesDepot(f, n, 'publier', gr.grille).manque, etat: GARDES_APP.prEtat(f, n, gr.grille),", "manque: GARDES_APP.manquesDepot(f, n, 'publier').manque, etat: GARDES_APP.prEtat(f, n),", 'le panneau juge la taille sans la grille de Vinted'],
  ["if (garde.length || sansTaille) sansRejet(", "if (garde.length) sansRejet(", 'une catégorie sans taille jamais publiée'],
  ["const feuille = feuillesCatalogueVinted(_catVinted).find(([, c]) => nc(c) === ch);", "const feuille = feuillesCatalogueVinted(_catVinted).find(([, c]) => nc(c).includes(ch.split(' > ').pop()));", 'la catégorie trouvée par ressemblance'],
  ["if (!e.prete) { attendent.push(", "if (false) { attendent.push(", 'le robot propose une fiche incomplète'],
  ["if (r && r.etat === 'publiee') prPousserEnLigne(", "if (false) prPousserEnLigne(", 'pas de « N° en ligne » sur l’iPhone'],
  ["if (s && s.pause === true && s.cles.includes(faCle(job.site, job.numero, cleNum))) return false;", "", 'la pause ne retient rien'],
  ["const x = GARDES_APP.prArreter(L.jobs, s.cles, Date.now()); n = x.n;", "const x = { jobs: L.jobs, n: 0 }; n = 0;", '« Arrêter » laisse partir la suite'],
  ["(j.prog ? faProgDue(j, L.jobs, maintenant) : !(j.attendre === true && !(Number(j.confirme) > 0))))", "(j.prog ? faProgDue(j, L.jobs, maintenant) : true))", 'une tâche « plus tard » part sans accord'],
  ["if (await prTourVenu(q.job)) { p = q; break; }", "{ p = q; break; }", 'deux d’affilée sans écart'],
  ["{ const eff = await fichesEffectivesExt(main.vrm_fiches_neuves || {}); if (eff === null) return { lu: false }; main.vrm_fiches_neuves = eff; }", "", 'part avec la fiche d’avant (la saisie du panneau ignorée)'],
  ["const x = GARDES_APP.prConfirmer(L.jobs, choisies, Date.now(), ici.site, ici.compte);", "const x = GARDES_APP.prConfirmer(L.jobs, choisies, Date.now(), ici.site, '');", 'accorde aussi l’autre compte'],
  ["const x = GARDES_APP.prConfirmer(L.jobs, choisies, Date.now(),", "const x = GARDES_APP.prConfirmer(L.jobs, choisies.concat(Object.keys(L.jobs)), Date.now(),", 'les décochés accordés aussi'],
  ["if (ecartes.includes(cle)) continue;", "", 'un décoché reproposé aussitôt'],
  ["const prTelephone = () => { try { return globalThis.__vrmOrionCompat === true; } catch (_) { return false; } };", "const prTelephone = () => false;", 'l’iPhone propose et publie'],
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
  // Les règles PURES, mutées dans une copie de leur fichier (les autres liés tels quels).
  const MUT_PURES = [
    ['src/publier/pretRobot.js', "if (actuelle.trim() && actuelle !== d.rendu) return f;", '', 'la description type écrase la sienne'],
    ['src/publier/pretRobot.js', "brand: 'marque', model: 'modele', size: 'taille', condition: 'etat',", "", 'les cases anglaises ignorées'],
    ['src/publier/pretRobot.js', "for (let i = 0; deja.has(sec) && i < 400; i++)", 'for (let i = 0; false; i++)', 'deux fois le même délai'],
    ['src/publier/pretRobot.js', "if (k === 'numero') { n++; if (n > 1) return ''; return s(f.numero) || '{N°}'; }", "if (k === 'numero') return s(f.numero) || '{N°}';", 'deux N° dans la description'],
    ['src/depot/regles.js', "taille: tailleOk(f, grille),", 'taille: true,', 'des baskets sans taille dites « Prête »'],
    ['src/depot/regles.js', "if (e === 'sans') return true;", '', 'un objet sans taille dont la taille est exigée'],
    ['src/depot/regles.js', "if (e === 'lue') return !!t && grille.options.some((o) => o && plat(o.t) === plat(t));", "if (e === 'lue') return !!t;", 'une taille hors de la grille de Vinted acceptée'],
    ['src/depot/regles.js', "export const grilleEtat = (g) => (g && g.sansTaille === true ? 'sans'", "export const grilleEtat = (g) => (!g || g.sansTaille === true ? 'sans'", 'grille pas lue prise pour « sans taille »'],
    ['src/publier/reglagesPublier.js', "if (r) { ecartes.push({ site, compte, raison: r }); continue; }", '', 'un compte restreint coché d’office'],
    ['api/_lib/enligne-notif.js', "if (cles[id]) return { envoye: false, raison: 'déjà dite' };", '', 'deux notifications pour le même article'],
    ['api/_lib/enligne-notif.js', "if (!j || j.etat !== 'fait' || j.raison === 'deja') return { envoye: false, raison: 'pas vue en ligne' };", '', 'notifié sans être vu en ligne'],
  ];
  for (const [rel, de, vers, nom] of MUT_PURES) {
    const t = fs.readFileSync(path.join(R, rel), 'utf8');
    if (!t.includes(de)) { console.log('❌ mutation introuvable : ' + nom); mko++; continue; }
    const dir = fs.mkdtempSync(path.join(R, '.vrm-pp-pur-'));
    try {
      // De VRAIES copies (un lien serait résolu vers l'original : la mutation ne serait pas lue). Le serveur :
      // une copie mutée posée À CÔTÉ de l'original (ses imports restent les vrais).
      let en = '';
      if (rel.startsWith('api/')) { en = path.join(R, path.dirname(rel), '.vrm-mut-' + process.pid + '-' + path.basename(rel)); fs.writeFileSync(en, t.split(de).join(vers)); }
      else { for (const d of ['src/publier', 'src/depot', 'src/enAttente']) fs.cpSync(path.join(R, d), path.join(dir, d), { recursive: true, dereference: true }); fs.writeFileSync(path.join(dir, rel), t.split(de).join(vers)); }
      let m;
      try { m = await controles(BG, false, rel.startsWith('api/') ? R : dir, en); } finally { if (en) fs.rmSync(en, { force: true }); }
      if (m.ko > 0) console.log(`✅ mutation « ${nom} » ⇒ ${m.ko} rouge(s) (${m.rouges[0].slice(0, 70)}…)`); else { console.log(`❌ mutation « ${nom} » : aucun contrôle ne la voit`); mko++; }
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  }
  const NMUT = MUTATIONS.length + MUT_PURES.length;
  const tot = r.ko + mko;
  console.log(`\n${tot ? '❌' : '✅'} audit-publier-pret : ${r.ok} verts, ${r.ko} rouge(s) ; ${NMUT - mko}/${NMUT} mutations vues`);
  process.exit(tot ? 1 : 0);
})();
