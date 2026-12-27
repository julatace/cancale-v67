#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  « TÂCHES » : UNE SEULE LISTE, TIRÉE DES VRAIS ÉTATS (26 déc.)
//  Le VRAI background.js dans un `vm` (_fond-vm.cjs), le stockage dans la forme que posent les moteurs, données INVENTÉES.
//   T1  statuts, comptes, ronds et étapes de l'atelier (photo 14/15, après N articles, après N publications, fait, échec)
//   T2  l'envoi aux favoris et la file : une tâche chacun, jamais deux lignes pour le même geste
//   T3  une étape pas sue se dit (« en cours », heure pas connue), jamais inventée
//   T4  annuler : seulement ce qui attend ET qu'il a vu ; l'article en cours et la mise en ligne préparée ne bougent pas
//   T5  effacer : l'affichage seul (la file, l'atelier inchangés) ; rien d'en cours ni d'en attente ne s'efface
//   T6  un créneau d'un autre compte que l'onglet n'est pas annulé ; la raison est dite
//   T7  les deux blocs (extension, VRM) ont les mêmes phrases ; aucun rouge ; le bloc de l'extension rend les bons nombres
//  `--prouve` : chaque règle réaffaiblie doit rendre rouge.   `--src` : un autre background.js.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), vm = require('vm'), os = require('os'), cp = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const SRC = cheminSource(), R = path.join(__dirname, '..'), EXT = path.join(R, 'vinted-sync-extension');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!process.env.SILENCE) console.log((c ? '✅ ' : '❌ ') + m + (c || d === undefined ? '' : '  → ' + JSON.stringify(d).slice(0, 900))); };
const U = '111', T0 = Date.now(), MIN = 60000, copie = (x) => JSON.parse(JSON.stringify(x));
const ID = (i) => String(700000 + i);
// Une série de 8 : 2 faites, 3 préparées (mise en ligne prévue), 1 en cours (photo 14 sur 15), 2 pas commencées.
const atelier = () => ({ v: 1, uid: U, ids: [1, 2, 3, 4, 5, 6, 7, 8].map(ID), i: 5, etat: 'cours', prochain: T0, lanceLe: T0 - 40 * MIN, espacement: { mode: 'fixe', min: 3, max: 3 }, photo: null, options: {}, reponses: {},
  paires: { [ID(1)]: { etape: 'fait', at: T0 - 9 * MIN }, [ID(2)]: { etape: 'fait', at: T0 - 8 * MIN }, [ID(3)]: { etape: 'planifiee', at: T0 }, [ID(4)]: { etape: 'planifiee', at: T0 }, [ID(5)]: { etape: 'planifiee', at: T0 }, [ID(6)]: { etape: 'cours', at: T0 } } });
const attente = () => Object.fromEntries([[3, 4], [4, 7], [5, 11]].map(([i, m]) => [ID(i), { id: ID(i), uid: U, draftId: '9' + ID(i), titre: 'Article inventé ' + i, du: T0 + m * MIN }]));
const action = (repub) => ({ v: 1, actif: true, enCours: true, sorte: 'republier', uid: U, maj: Date.now(), item: { id: ID(6), titre: 'Veste inventée' }, modif: { id: ID(6), sorte: 'republier', preuves: {} }, repub });
const fichier = (o = {}) => ({ v: 1, pause: '', pauseAt: 0, entrees: [], faites: [], ...o });
function fond(store, plus = {}) {
  const f = faireFond({ src: SRC, store: { ...store }, comptes: [{ vinted_user_id: U, domain: 'www.vinted.fr', username: 'compte_essai' }], onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete', active: true, windowId: 1 }], ...plus });
  f.ctx.compteConnecte = async () => U;
  f.ctx.atelierRepubTick = async () => ({}); f.ctx.miseEnLigneTick = async () => ({});
  f.ctx.apercuModif = async (u, id) => (id === ID(8) ? null : { titre: 'Titre ' + id, photo: 'https://images1.vinted.net/essai/' + id + '.jpg' });
  return f;
}
const inst = (f) => f.ctx.__inst || (f.ctx.__inst = require('vm').runInContext('FILE_INSTANCE', f.ctx));
const ONGLET = { id: 'ext', tab: { id: 7, url: 'https://www.vinted.fr/catalog' } };
const par = (v, id) => v.taches.find((x) => x.itemId === ID(id));

(async () => {
  // ── T1
  { const f = fond({ vrmAtelierRepub: atelier(), vrmRepubAttente: attente(), vrmFile: fichier() }); f.store.vrmActionEnCours = action({ id: ID(6), fait: 0, photos: { fait: 13, total: 15 } });
    f.store.vrmFile.entrees.push({ id: 'fa', inst: inst(f), etat: 'cours', sorte: 'republier', site: 'vinted', uid: U, itemId: ID(6), titre: '', depot: T0, debut: T0, prevu: T0 });
    const v = await f.ctx.vueTaches();
    dit(v.n === 8 && v.par.cours === 1 && v.par.attente === 5 && v.par.fait === 2 && v.par.echec === 0 && v.finies === 2 && v.annulables === 2 && v.gardees === 3, 'T1 — 8 tâches : 1 en cours, 5 en attente, 2 faites ; 2 annulables, 3 gardées (l’entrée de la file n’ajoute pas de ligne)', { n: v.n, par: v.par, a: v.annulables, g: v.gardees });
    const e = (i) => par(v, i).etape, r = (i) => par(v, i).ronds.join('+');
    dit(e(6).c === 'photo' && e(6).k === 14 && e(6).n === 15 && r(6) === 'cours+attente', 'T1 — en cours : « Envoi de la photo 14/15 », premier rond seul en cours', par(v, 6));
    dit(e(7).c === 'apres_art' && e(7).n === 1 && e(8).c === 'apres_art' && e(8).n === 2 && r(7) === 'attente+attente', 'T1 — pas commencées : « Après 1 article », « Après 2 articles »', [e(7), e(8)]);
    dit(e(3).c === 'mel_a' && e(3).h === T0 + 4 * MIN && e(4).c === 'apres_pub' && e(4).n === 1 && e(5).n === 2 && r(3) === 'fait+attente', 'T1 — préparées : l’heure pour la première, puis « Après 1 publication », « Après 2 publications »', [e(3), e(4), e(5)]);
    dit(r(1) === 'fait+fait' && e(1).c === 'fait' && v.taches[0].itemId === ID(6) && par(v, 1).titre === 'Titre ' + ID(1) && /^https:/.test(par(v, 1).photo) && par(v, 1).compte === 'compte_essai', 'T1 — faite : deux ronds pleins, titre, photo et compte lus ; celle en cours en tête', par(v, 1));
    dit(par(v, 8).titre === '' && par(v, 8).photo === '', 'T3 — un titre pas lu reste vide (le bloc le dit), jamais inventé', par(v, 8));
  }
  // T1b : l'échec, et la série arrêtée derrière lui
  { const a = atelier(); a.etat = 'arretee'; a.finLe = T0; a.paires[ID(6)] = { etape: 'arret', at: T0, code: 'x', raison: 'Vinted a refusé la marque', derniere: 'brouillon' };
    const b = copie(a); b.paires[ID(6)] = { ...b.paires[ID(6)], derniere: 'supprimee', cachee: true };
    const v = await fond({ vrmAtelierRepub: a, vrmRepubAttente: attente(), vrmFile: fichier() }).ctx.vueTaches(), w = await fond({ vrmAtelierRepub: b, vrmFile: fichier() }).ctx.vueTaches();
    dit(par(v, 6).statut === 'echec' && par(v, 6).ronds.join('+') === 'fait+echec' && /marque/.test(par(v, 6).raison) && par(v, 6).geste === 'reprendre' && par(w, 6).geste === 'reprendre_retiree', 'T1 — échec : la raison et le geste ; ancienne annonce déjà supprimée ⇒ dit', [par(v, 6), par(w, 6)]);
    dit(par(v, 7).statut === 'annule' && par(v, 7).etape.c === 'serie_arretee' && !par(v, 7).annulable && v.annulables === 0, 'T1 — série arrêtée : les suivantes « pas parties », plus rien à annuler', par(v, 7)); }
  // ── T3
  { const f = fond({ vrmAtelierRepub: atelier(), vrmFile: fichier() }); const v = await f.ctx.vueTaches();
    dit(par(v, 6).etape.c === 'cours' && par(v, 3).etape.c === 'mel_sans_heure' && par(v, 3).gardee, 'T3 — aucune étape annoncée ⇒ « En cours », mise en ligne sans heure connue ⇒ dit', [par(v, 6).etape, par(v, 3).etape]);
    f.ctx.chrome.storage.local.get = async () => { throw new Error('illisible'); };
    dit((await f.ctx.vueTaches()) === null, 'T3 — stockage illisible ⇒ « pas su » (null), jamais une liste vide'); }
  // ── T2
  { const f = fond({ vrmFavorisCarte: { v: 1, uid: U, actif: true, debut: T0 - 5 * MIN, total: 4, enCours: true, cours: 'n2', item: { id: ID(22) }, items: [21, 22, 23, 24].map((i, k) => ({ id: ID(i), n: 'n' + (k + 1), titre: 'Favori ' + i, photo: '' })), jobs: [['n1', 'envoye', '', 0, T0 - MIN], ['n2', 'attente', '', 0, 0], ['n3', 'attente', '', 0, 0], ['n4', 'refuse', 'conversation_deja_contactee', 0, 0]] }, vrmFile: fichier() });
    f.store.vrmFile.entrees.push({ id: 'fb', inst: inst(f), etat: 'cours', sorte: 'favori', site: 'vinted', uid: U, itemId: ID(22), depot: T0, debut: T0, prevu: T0 }, { id: 'fc', inst: inst(f), etat: 'attente', sorte: 'message', conv: '5000121', site: 'vinted', uid: U, itemId: '', titre: '', depot: T0, prevu: T0 });
    f.store.vrmFile.faites.push({ id: 'fd', sorte: 'republier', site: 'vinted', uid: U, itemId: ID(31), titre: 'Seule', depot: T0 - 9000, fin: T0 - 8000, issue: 'faite' }, { id: 'fe', sorte: 'publier', site: 'vinted', uid: U, itemId: ID(31), titre: '', depot: T0 - 5000, fin: T0 - 4000, issue: 'faite' }, { id: 'ff', sorte: 'republier', modif: true, site: 'vinted', uid: U, itemId: ID(32), titre: 'Modifiée', depot: T0 - 3000, fin: T0 - 2000, issue: 'incertaine', raison: 'pas relu' });
    const v = await f.ctx.vueTaches(), fav = v.taches.filter((x) => x.type === 'favori');
    dit(fav.length === 4 && fav.map((x) => x.statut).sort().join() === 'annule,attente,cours,fait' && fav.find((x) => x.statut === 'attente').etape.n === 1 && fav.every((x) => x.ronds.length === 1), 'T2 — 4 favoris = 4 tâches (celui de la file n’est pas compté deux fois), « Après 1 message »', fav.map((x) => [x.statut, x.etape]));
    dit(v.taches.filter((x) => x.itemId === ID(31)).length === 1 && par(v, 31).ronds.join('+') === 'fait+fait', 'T2 — création puis mise en ligne = UNE republication, deux ronds', par(v, 31));
    dit(par(v, 32).type === 'modif' && par(v, 32).ronds.length === 1 && par(v, 32).geste === 'regarder', 'T2 — « Modifier » n’est pas une republication ; pas sûr ⇒ « Regarde sur Vinted »', par(v, 32));
    const m = v.taches.find((x) => x.type === 'message'); dit(m && m.annulable && m.etape.c === 'apres_act' && m.conv === '5000121', 'T2 — la réponse qui attend est là, derrière l’action en cours', m);
    const a = await f.ctx.tachesGeste({ quoi: 'annuler', ids: [m.id] }, ONGLET), l = f.store.vrmFile;
    dit(a.ok && a.faits === 1 && !l.entrees.some((x) => x.id === 'fc') && l.entrees.some((x) => x.id === 'fb') && l.faites.some((x) => x.id === 'fc' && x.issue === 'retiree') && a.taches.taches.find((x) => x.id === m.id).statut === 'annule', 'T4 — annuler une réponse : retirée de la file par le geste existant, l’action en cours reste', a.raison); }
  // ── T8 : chaque geste de messagerie a SA sorte, par les vrais points de passage de la file ; une lecture n'est pas une tâche
  { const f = fond({ vrmFile: fichier() }); f.ctx.sbGet = async () => null;
    f.ctx.requeteVinted = async () => ({ ok: true, status: 200, json: {} }); f.ctx.ticketGardeValide = () => true;
    const A = { vinted_user_id: U, domain: 'www.vinted.fr' };
    for (const [g, d, o] of [['ouvrir', { conv: '51' }], ['message', { conv: '52', texte: 'Bonjour' }], ['repondreOffre', { conv: '53', tx: '1', oid: '2', accepter: true }], ['repondreOffre', { conv: '54', tx: '1', oid: '2', accepter: false }], ['offre', { conv: '55', tx: '1', prix: 137.2 }, { contre: true }], ['offre', { conv: '56', tx: '1', prix: 40 }]]) await f.ctx.interfaceVinted(A, g, d, o || {});
    let pendant = null; await f.ctx.tacheNotee({ sorte: 'message', g: 'photo', site: 'vinted', uid: U, conv: '57' }, async () => { pendant = await f.ctx.vueTaches(); return { accepte: true }; });
    await f.ctx.tacheNotee({ sorte: 'message', g: 'photo', site: 'vinted', uid: U, conv: '58' }, async () => ({ accepte: true, pasVu: true }));
    // ── T9 (27 déc.) : tout est fini ⇒ le bloc s'en va ; un échec reste, SEUL, avec son action ; quelque chose attend encore ⇒ tout est montré.
    const fin = await f.ctx.vueTaches(); dit(fin.echecs === true && fin.taches.length > 0 && fin.taches.every((x) => x.statut === 'echec') && fin.par.fait === 0, 'T9 — tout est fini, un échec : lui seul reste', fin.taches.map((x) => x.statut));
    { const f2 = fond({ vrmFile: fichier() }); f2.ctx.sbGet = async () => null; await f2.ctx.tacheNotee({ sorte: 'message', g: 'photo', site: 'vinted', uid: U, conv: '57' }, async () => ({ accepte: true })); const v2 = await f2.ctx.vueTaches(); dit(v2.taches.length === 0 && v2.n === 0, 'T9 — tout est fait : le bloc disparaît', v2.taches); }
    f.store.vrmFile.entrees.push({ id: 'fz', inst: inst(f), etat: 'attente', sorte: 'republier', site: 'vinted', uid: U, itemId: ID(61), depot: T0, prevu: T0 });
    const v = await f.ctx.vueTaches(), t = (c) => v.taches.find((x) => x.conv === c) || {};
    dit(!t('51').id && t('52').type === 'message' && t('53').type === 'accepter' && t('54').type === 'refuser' && t('55').type === 'contre' && t('55').prix === 137.2 && t('56').type === 'offre' && t('56').prix === 40, 'T8 — message, accepter, refuser, contre-offre (son montant), offre ; ouvrir une conversation n’est pas une tâche', v.taches.map((x) => [x.conv, x.type, x.prix, x.statut]));
    dit(pendant.taches.some((x) => x.conv === '57' && x.type === 'photo' && x.statut === 'cours') && t('57').statut === 'fait' && t('58').statut === 'echec' && t('58').etape.c === 'incertain', 'T8 — une photo : en cours pendant l’envoi, faite ensuite, « Pas sûr » si elle n’est pas relue', [t('57'), t('58')]); }
  // ── T4 · T5
  { const f = fond({ vrmAtelierRepub: atelier(), vrmRepubAttente: attente(), vrmFile: fichier() }), v = await f.ctx.vueTaches();
    const r = await f.ctx.tachesGeste({ quoi: 'annuler', ids: v.taches.map((x) => x.id) }, ONGLET), a = f.store.vrmAtelierRepub;
    dit(r.ok && r.faits === 2 && a.ids.join() === [1, 2, 3, 4, 5, 6].map(ID).join() && a.etat === 'cours' && Object.keys(f.store.vrmRepubAttente).length === 3 && r.taches.gardees === 3 && r.taches.par.annule === 2 && r.taches.n === 8, 'T4 — tout demander : seules les 2 pas commencées partent ; les 3 mises en ligne préparées et celle en cours restent', { faits: r.faits, ids: a.ids, par: r.taches && r.taches.par, raison: r.raison });
    dit((await f.ctx.tachesGeste({ quoi: 'annuler', ids: [] }, ONGLET)).ok === false, 'T4 — sans tâche désignée, rien ne change');
    const avant = JSON.stringify([f.store.vrmAtelierRepub, f.store.vrmFile]), e = await f.ctx.tachesGeste({ quoi: 'effacer', ids: r.taches.taches.map((x) => x.id) }, ONGLET);
    dit(e.ok && e.faits === 4 && e.taches.n === 4 && e.taches.finies === 0 && JSON.stringify([f.store.vrmAtelierRepub, f.store.vrmFile]) === avant, 'T5 — effacer : les 4 terminées sortent de la liste, l’atelier et la file ne changent pas', { faits: e.faits, n: e.taches && e.taches.n }); }
  { const f = fond({ vrmFile: fichier() }), i = inst(f); f.store.vrmFile.entrees.push({ id: 'fg', inst: i, etat: 'attente', sorte: 'republier', site: 'vinted', uid: U, itemId: ID(41), depot: T0, prevu: T0 }); const v = await f.ctx.vueTaches(); f.store.vrmFile.entrees[0].etat = 'cours';
    const r = await f.ctx.tachesGeste({ quoi: 'annuler', ids: [v.taches[0].id] }, ONGLET); dit(v.annulables === 1 && r.faits === 0 && f.store.vrmFile.entrees.length === 1, 'T4 — partie entre l’affichage et le toucher : elle n’est pas annulée', r); }
  // ── T6
  { const slot = (id, uid) => ({ id, uid, etat: 'attente', at: T0 + 90 * MIN, ids: [ID(51), ID(52)], poseLe: T0 }); const f = fond({ vrmFile: fichier(), vrmAtelierProg: { v: 2, slots: { ici: slot('ici', U), ailleurs: slot('ailleurs', '222') }, journal: [] } }), v = await f.ctx.vueTaches();
    const p = v.taches.filter((x) => x.type === 'programme'); const r = await f.ctx.tachesGeste({ quoi: 'annuler', ids: p.map((x) => x.id) }, null), s = f.store.vrmAtelierProg.slots;
    dit(p.length === 2 && p[0].n === 2 && p[0].etape.c === 'depart_a' && r.faits === 1 && !r.ok && r.raison && (!s.ici || s.ici.etat === 'annulee') && s.ailleurs && s.ailleurs.etat === 'attente', 'T6 — programmées : celle du compte de l’onglet annulée (même demandée depuis VRM), l’autre gardée et la raison dite', { p, r: { faits: r.faits, raison: r.raison }, s }); }
  // ── T7
  { const ctx = vm.createContext({ window: {}, document: {}, navigator: { language: 'fr' }, Intl, Date, matchMedia: () => ({ matches: false }), console, setTimeout, setInterval }); ctx.window.top = {};
    vm.runInContext(fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8'), ctx);
    const src = fs.readFileSync(process.env.TACHES_UI || path.join(EXT, 'vrm-taches.js'), 'utf8'); vm.runInContext(src, ctx);
    const M = ctx.VRM_UI.MOTS, manque = [];
    for (const l of ['fr', 'en', 'es', 'it', 'de']) { const t = fs.readFileSync(path.join(R, 'src/i18n/langues', l, 'taches.js'), 'utf8'), d = JSON.parse('{' + t.slice(t.indexOf('{') + 1, t.lastIndexOf('}')) + '}'); for (const k of Object.keys(M).filter((x) => x.startsWith('tch_'))) if (d['taches.' + k.slice(4)] !== M[k][l]) manque.push(l + ':' + k); }
    dit(!manque.length && Object.keys(M).filter((x) => x.startsWith('tch_')).length > 80, 'T7 — les mêmes phrases dans l’extension et dans VRM, en 5 langues', manque.slice(0, 5));
    const f = fond({ vrmAtelierRepub: atelier(), vrmRepubAttente: attente(), vrmFile: fichier() }); f.store.vrmActionEnCours = action({ id: ID(6), fait: 0, photos: { fait: 13, total: 15 } }); const v = await f.ctx.vueTaches();
    const h = ctx.VRM_TACHES.html(copie(v), { filtre: 'tous', menu: 'filtre' }), txt = h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    dit(/Annuler les 2 en attente/.test(txt) && /2 \/ 8 terminées/.test(txt) && /Envoi de la photo 14\/15/.test(txt) && /3 mises en ligne gardées/.test(txt) && /Tous les statuts 8 En cours 1 En attente 5 Échecs 0 Faits 2 Annulés 0/.test(txt), 'T7 — le bloc : « Annuler les 2 en attente », « 2 / 8 terminées », le filtre et ses nombres, les mises en ligne gardées dites', txt.slice(0, 500));
    const h2 = ctx.VRM_TACHES.html({ ...copie(v), taches: v.taches.filter((x) => x.statut === 'fait'), n: 2, finies: 2, annulables: 0, par: { cours: 0, attente: 0, echec: 0, fait: 2, annule: 0 } }, {});
    dit(/data-geste="effacer"/.test(h2) && !/data-geste="annuler"|progressbar|data-menu="plus"/.test(h2) && ctx.VRM_TACHES.html({ taches: [] }, {}) === '', 'T7 — que des terminées ⇒ « Effacer » seul ; aucune tâche ⇒ aucun bloc');
    const xss = copie(v); xss.taches[0].titre = '<img src=x onerror=1>'; xss.taches[0].photo = 'javascript:1'; dit(!/<img src=x|javascript:/.test(ctx.VRM_TACHES.html(xss, {})), 'T7 — un titre ou une photo piégés sont neutralisés');
    const css = src + fs.readFileSync(path.join(R, 'src/taches/taches.css'), 'utf8'), rouges = (css.match(/#[0-9a-f]{6}\b/gi) || []).filter((c) => { const [r, v2, b] = [1, 3, 5].map((k) => parseInt(c.substr(k, 2), 16)); return Math.max(r, v2, b) - Math.min(r, v2, b) > 24; });
    dit(!rouges.length, 'T7 — aucune couleur vive (le rouge reste au doublon de N°)', rouges);
    const app = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8'); dit(/\{ordi \? <Suspense fallback=\{null\}><TachesDiff\/>/.test(app) && (app.match(/<TachesDiff/g) || []).length === 1, 'T7 — dans VRM : la coque d’ordinateur seulement (l’iPhone ne change pas)'); }

  if (process.argv.includes('--prouve')) {
    const s = fs.readFileSync(SRC, 'utf8'), d = fs.mkdtempSync(path.join(os.tmpdir(), 'taches-'));
    const MUT = [['le fini reste affiché', "if (!taches.some((x) => x.statut === 'cours' || x.statut === 'attente')) {", 'if (false) {'], ['les échecs disparaissent aussi', "const l = taches.filter((x) => x.statut === 'echec');", 'const l = [];'],
      ["l'entrée de la file compte deux fois", 'miennes.forEach((e) => pris.add(e.id));', ''],
      ['une mise en ligne préparée devient annulable', "etape: enPause ? { c: 'file_pause' } : etapeJob(uid, id), gardee: true }));\n    }", "etape: enPause ? { c: 'file_pause' } : etapeJob(uid, id), annulable: true }));\n    }"],
      ['effacer efface tout', "l.filter((x) => ['fait', 'echec', 'annule'].includes(x.statut))", 'l'], ['la photo suivante devinée', "(Number(r.photos.fait) || 0) + 1)", '(Number(r.photos.fait) || 0))'],
      ['annuler ce qu’il n’a pas vu', 'v.taches.filter((x) => ids.has(x.id))', 'v.taches'], ['stockage illisible = vide', 'if (!loc || !file) return null;', 'if (!loc || !file) return construireTaches({});'], ['une lecture comptée comme tâche', "tache = (e) => e && e.g !== 'lecture'", 'tache = (e) => e'], ['contre-offre confondue', "opts && opts.contre === true ? 'contre' : ''", "false ? 'contre' : ''"], ['photo pas relue dite faite', "r && r.pasVu ? 'incertaine' : ", ''], ['modifier = republier', "if (e.modif || !e.itemId", 'if (!e.itemId']];
    for (const [nom, a, b] of MUT) { if (!s.includes(a)) { dit(false, 'mutation introuvable : ' + nom); continue; } const p = path.join(d, 'background.js'); fs.writeFileSync(p, s.replace(a, b)); const r = cp.spawnSync(process.execPath, [__filename, '--src', p], { env: { ...process.env, SILENCE: '1' }, timeout: 120000 }); dit(r.status === 1, 'mutation rouge : ' + nom, r.status); }
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`audit-taches : ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e.stack || e)); process.exit(1); });
