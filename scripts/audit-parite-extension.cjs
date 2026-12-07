#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — PARITÉ LEBONCOIN · VESTIAIRE DANS L'EXTENSION (4 déc., ext. 5.537.0)
//    node scripts/audit-parite-extension.cjs [--src background.js] [--prouve]
// CLAUDE.md §2.11 : « chaque site a les mêmes informations et les mêmes gestes ».
// EXÉCUTE le VRAI `background.js` (vm, scripts/_fond-vm.cjs) : fausse base à état
// (projections, comparer-échanger sur `rev`), `chrome.storage.local` à état.
// Aucune donnée réelle : identifiants et textes INVENTÉS (dépôt public).
//   P1  disparue sans vente : deux lectures COMPLÈTES ; jamais à la 1re lecture,
//       jamais si les ventes ne sont pas sues, jamais une vente prouvée, ni un retrait vu
//   P2  la carte « disparue » : rangée une fois, fermée si la lecture la remontre,
//       lecture ratée ⇒ rien écrit
//   P3  note de l'acheteur Leboncoin : la règle de Vinted (0–1 ⇒ étoiles), mémo 7 j
//   P4  veille « ordinateur allumé » : 1re lecture silencieuse ; un message NEUF de
//       l'autre ⇒ RANGÉ dans `veille_sites` PUIS annoncé (identités seules) ;
//       rangement raté ⇒ rien annoncé ; éteinte ⇒ aucune lecture
//   P5  vacances Leboncoin : rien sans SA confirmation ; la reprise ne touche QUE ce
//       que les vacances ont mis en pause ; un clic incertain n'est jamais refait
//   P6  message après la vente : éteint ⇒ rien ; allumé ⇒ point de départ en silence ;
//       la conversation par SON n° de transaction (deux ⇒ rien) ; jamais deux fois
// `--prouve` : chaque mutation de la règle rend l'audit rouge (§6.1).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');

const MUTATIONS = {
  premiere: ["if (!avant || !Array.isArray(avant.ids) || !Number.isFinite(Number(avant.at))) return rien('premiere-lecture');", ''],
  ventespassues: ["if (!(vendues && typeof vendues.has === 'function')) return rien('ventes-pas-sues');", "if (!vendues) vendues = new Set();"],
  vendue: ['ids = ids.filter((id) => !vendues.has(id) && !(retires && retires.has(id)) && !(recents && recents.has(id)));', 'ids = ids.filter((id) => !(recents && recents.has(id)));'],
  toutdisparu: ["if (ids.length >= 3 && !B.size) return rien('tout-disparu');", ''],
  doublon: ['if (l.some((e) => !e.f && e.site === n.site && e.c === n.c && e.a === n.a)) continue;', ''],
  fermer: ['if (presents) for (const e of l) if (!e.f && e.site === site && e.c === compte && presents.has(e.a) && e.t < at) { e.f = at; change = true; }', ''],
  veillepremiere: ['if (!premiere && deLautre && Number(c.at) > vu && Number(c.at) > b.depuis) neuves.push(c);', 'if (deLautre && Number(c.at) > vu) neuves.push(c);'],
  veilleordre: ["if (w !== true) { noterDiag('parite_veille_pas_rangee'); return { lu: true, range: false }; }", ''],
  veilleeteinte: ["if (!reglage || reglage.on !== true) return { saute: 'eteint' };", ''],
  convdeux: ['return l.length === 1 ? l[0][0] : null;', 'return l.length ? l[0][0] : null;'],
  apresdepuis: ["if (!Number.isFinite(d) || d < Number(depuis) || Number(maintenant) - d > 7 * 864e5) continue;", "if (!Number.isFinite(d)) continue;"],
  apresdefaut: ['return { actif: v.actif === true && textes.length > 0, textes };', 'return { actif: v.actif !== false && textes.length > 0, textes };'],
  reprise: ["if (demande.voulu === 'reprise') return { quoi: 'reprise', ids: pausees.filter((id) => !reprises.includes(id) && !horsJeu.has(id)) };", "if (demande.voulu === 'reprise') return { quoi: 'reprise', ids: Object.keys(items || {}) };"],
  confirme: ["if (!dem || dem.confirme !== true || !['pause', 'reprise'].includes(dem.voulu)", "if (!dem || !['pause', 'reprise'].includes(dem.voulu)"],
  incertain: ["const pausees = L('pausees'), reprises = L('reprises'), horsJeu = new Set([...L('incertaines'), ...L('refusees')]);", "const pausees = L('pausees'), reprises = L('reprises'), horsJeu = new Set();"],
  noteregle: ['function noteLbcDe(overall, n) { return naNote({ feedback_reputation: overall, feedback_count: n }); }', 'function noteLbcDe(overall, n) { return { etoiles: 5, n: Number(n) || 0 }; }'],
};

const args = process.argv.slice(2);
if (args.includes('--prouve')) {
  const SRC = cheminSource();
  let rates = 0;
  for (const m of ['(témoin, sans mutation)', ...Object.keys(MUTATIONS)]) {
    const s = fs.readFileSync(SRC, 'utf8');
    const [a, b] = MUTATIONS[m] || ['', ''];
    if (a && !s.includes(a)) { console.log(`❌ mutation ${m} introuvable`); rates++; continue; }
    const dos = fs.mkdtempSync(path.join(os.tmpdir(), 'parite-mut-'));
    const p = path.join(dos, 'background.js');
    fs.writeFileSync(p, a ? s.split(a).join(b) : s);
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, '--src', p], { stdio: 'pipe', timeout: 120000 }); } catch (e) { rouge = e.status === 1; }
    const attendu = !MUTATIONS[m] ? !rouge : rouge;
    console.log(`${attendu ? '✅' : '❌'} ${m} ⇒ ${rouge ? 'rouge' : 'vert'}`);
    if (!attendu) rates++;
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) non vue(s)` : '\n✅ chaque mutation rend l’audit rouge');
  process.exit(rates ? 1 : 0);
}

let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (c || d === undefined ? '' : ' — ' + String(d).slice(0, 300))); };
const T = Date.parse('2026-12-04T10:00:00Z');
const MOI = 'aaaa1111-0000-4000-8000-000000000001', AUTRE = 'bbbb2222-0000-4000-8000-000000000002';
const PERS = 'cccc3333-0000-4000-8000-000000000003';
const VC = '424242';
const fn = (f, n) => typeof f.ctx[n] === 'function';

(async () => {
  try {
    const f = faireFond({});
    const manquent = ['disparuesSite', 'fusionDisparues', 'noteLbcDe', 'veilleNeuves', 'convDeVenteLbc', 'ventesLbcASaluer', 'reglageApresVenteLbc', 'planVacancesLbc', 'rangerDisparues', 'veilleUnSite', 'vacancesLbcTickUn', 'apresVenteLbcTickUn', 'noteAcheteurLbc'].filter((n) => !fn(f, n));
    dit(!manquent.length, 'les règles de la parité sont dans le fond', manquent.join(', '));
    if (manquent.length) throw 0;
    const C = f.ctx;

    console.log('\nP1. Disparue sans vente : deux lectures COMPLÈTES, ventes sues');
    const av = { at: T - 3600e3, ids: ['101', '102', '103'] }, ap = { at: T, ids: ['101'] };
    let r = C.disparuesSite({ avant: av, apres: ap, vendues: new Set() });
    dit(JSON.stringify(r.ids) === '["102","103"]', 'P1a deux absentes de la seconde lecture ⇒ deux disparues', JSON.stringify(r));
    r = C.disparuesSite({ avant: null, apres: ap, vendues: new Set() });
    dit(!r.ids.length && r.raison === 'premiere-lecture', 'P1b première lecture ⇒ rien', JSON.stringify(r));
    r = C.disparuesSite({ avant: av, apres: ap, vendues: null });
    dit(!r.ids.length && r.raison === 'ventes-pas-sues', 'P1c ventes pas sues ⇒ rien (« pas su » ≠ « aucune »)', JSON.stringify(r));
    r = C.disparuesSite({ avant: av, apres: ap, vendues: new Set(['102']), retires: new Set(['103']) });
    dit(!r.ids.length, 'P1d une vente prouvée, un retrait vu de lui ⇒ pas « disparue »', JSON.stringify(r));
    r = C.disparuesSite({ avant: av, apres: { at: T, ids: [] }, vendues: new Set() });
    dit(!r.ids.length && r.raison === 'tout-disparu', 'P1e tout disparu d’un coup (lecture vide) ⇒ rien (§4.1)', JSON.stringify(r));
    r = C.disparuesSite({ avant: av, apres: { at: av.at - 1, ids: ['101'] }, vendues: new Set() });
    dit(!r.ids.length, 'P1f une lecture plus ANCIENNE ne juge rien', JSON.stringify(r));
    r = C.disparuesSite({ avant: av, apres: ap, vendues: new Set(), enVente: new Set(['102']) });
    dit(JSON.stringify(r.ids) === '["102"]', 'P1g seulement ce qui était EN VENTE', JSON.stringify(r));

    console.log('\nP2. La carte « disparue » (`disparues_sites`)');
    let F = C.fusionDisparues([], [{ k: 'x', site: 'leboncoin', c: MOI, a: '102', t: T }], { site: 'leboncoin', compte: MOI, maintenant: T });
    F = C.fusionDisparues(F.liste, [{ k: 'y', site: 'leboncoin', c: MOI, a: '102', t: T + 1 }], { site: 'leboncoin', compte: MOI, maintenant: T });
    dit(F.liste.length === 1 && !F.ajoutes.length, 'P2a jamais deux cartes ouvertes pour la même annonce', JSON.stringify(F.liste));
    F = C.fusionDisparues(F.liste, [], { site: 'leboncoin', compte: MOI, presents: new Set(['102']), at: T + 5, maintenant: T });
    dit(F.liste[0] && F.liste[0].f === T + 5, 'P2b la lecture suivante la REMONTRE ⇒ carte fermée', JSON.stringify(F.liste));
    F = C.fusionDisparues(F.liste, [], { site: 'leboncoin', compte: AUTRE, presents: new Set(['102']), at: T + 9, maintenant: T });
    dit(F.liste[0].f === T + 5, 'P2c la lecture d’un AUTRE compte ne ferme rien');
    {
      const g = faireFond({ lignes: { disparues_sites: { e: [], rev: 1 } } });
      const n = await g.ctx.rangerDisparues('vestiaire', VC, ['55'], new Set(['56']), { t: T, av: T - 1 }, { 55: 'Sac inventé' });
      const e = ((g.lignes.disparues_sites || {}).e || [])[0] || {};
      dit(n === 1 && e.site === 'vestiaire' && e.c === VC && e.a === '55' && e.ti === 'Sac inventé', 'P2d rangée dans la base (site, compte, annonce, titre)', JSON.stringify(g.lignes.disparues_sites));
      const h = faireFond({ lignes: { disparues_sites: { e: [], rev: 1 } }, lectureKO: (u) => /disparues_sites/.test(u) });
      const n2 = await h.ctx.rangerDisparues('vestiaire', VC, ['55'], new Set(), { t: T, av: T - 1 }, {});
      dit(n2 === null && JSON.stringify(h.lignes.disparues_sites) === JSON.stringify({ e: [], rev: 1 }), 'P2e lecture ratée ⇒ rien écrit (§5)', JSON.stringify([n2, h.lignes.disparues_sites]));
    }

    console.log('\nP3. Note de l’acheteur Leboncoin');
    const n1 = C.noteLbcDe(0.98, 37), n0 = C.noteLbcDe(0.3, 12), nx = C.noteLbcDe(null, 4);
    dit(n1 && n1.etoiles === 4.9 && n1.n === 37, 'P3a 0,98 sur 37 avis ⇒ 4,9 ★ · 37 (la règle de Vinted)', JSON.stringify(n1));
    dit(n0 && n0.etoiles === 1.5, 'P3b 0,3 ⇒ 1,5 ★', JSON.stringify(n0));
    dit(nx === null, 'P3c note absente ⇒ « pas su » (null), jamais 0', JSON.stringify(nx));
    {
      const g = faireFond({ store: { vrmNotesLbc: { [PERS]: { e: 4.5, n: 9, at: Date.now() - 3600e3 } } } });
      let lu = 0; g.ctx.lbcLecture = async () => { lu++; return { ok: true, overall: 0.1, n: 3 }; };
      const m = await g.ctx.noteAcheteurLbc(MOI, PERS, { lire: true });
      dit(m && m.etoiles === 4.5 && lu === 0, 'P3d mémo de moins de 7 jours ⇒ aucune lecture', JSON.stringify([m, lu]));
      const h = faireFond({});
      h.ctx.lbcLecture = async () => ({ ok: false, code: 'budget' });
      dit(await h.ctx.noteAcheteurLbc(MOI, PERS, { lire: true }) === null, 'P3e lecture refusée ⇒ null (pas su)');
    }

    console.log('\nP4. Veille « ordinateur allumé » (Leboncoin, Vestiaire)');
    const convs1 = [{ conv: 'c-0001', at: T - 50e3, nonLu: true, apercu: 'Toujours dispo ?', titre: 'Paire inventée' }];
    let base = C.veilleNeuves(null, convs1, 'leboncoin', T);
    dit(base.premiere && !base.neuves.length, 'P4a première lecture ⇒ point de départ, en silence', JSON.stringify(base));
    let suite = C.veilleNeuves(base.base, [{ conv: 'c-0001', at: T + 60e3, nonLu: true }, { conv: 'c-0002', at: T + 70e3, nonLu: false }], 'leboncoin', T + 80e3);
    dit(suite.neuves.length === 1 && suite.neuves[0].conv === 'c-0001', 'P4b seul le message NON LU de l’autre est neuf', JSON.stringify(suite.neuves));
    suite = C.veilleNeuves(suite.base, [{ conv: 'c-0001', at: T + 60e3, nonLu: true }], 'leboncoin', T + 90e3);
    dit(!suite.neuves.length, 'P4c relu sans rien de neuf ⇒ rien (une fois)');
    const sv = C.veilleNeuves({ depuis: T, convs: {} }, [{ conv: '9001', at: T + 1, deMoi: true }, { conv: '9002', at: T + 2, deMoi: false }], 'vestiaire', T + 3);
    dit(sv.neuves.length === 1 && sv.neuves[0].conv === '9002', 'P4d Vestiaire : un message de MOI n’est pas neuf', JSON.stringify(sv.neuves));
    const veille = async ({ reglage = { on: true }, ecritureKO = () => false, lecture } = {}) => {
      const g = faireFond({ lignes: { veille_sites: { c: {}, rev: 1 } }, ecritureKO, store: { vrmServeur: reglage, vrmVeilleSites: { ['leboncoin:' + MOI]: { base: { depuis: T - 864e5, convs: {} }, prochain: 0 } } } });
      const j = { lectures: 0, annonces: [], ordre: [] };
      g.ctx.compteLbcOuvert = async () => MOI; g.ctx.compteVcOuvert = async () => '';
      g.ctx.relaisSessionOwner = async () => 'owner-banc';
      g.ctx.lbcLecture = async () => { j.lectures++; return lecture || { ok: true, convs: [{ conv: 'c-0003', at: Date.now() - 1000, nonLu: true, apercu: 'Bonjour, prix ferme ?', titre: 'Paire inventée' }] }; };
      g.ctx.serveurAnnoncer = async (evs) => { j.ordre.push(JSON.stringify(g.lignes.veille_sites)); j.annonces.push(...evs); return { etat: 'envoye' }; };
      const out = await g.ctx.veilleSitesTick('forcer');
      return { g, j, out };
    };
    {
      const { g, j } = await veille();
      const ligne = ((g.lignes.veille_sites || {}).c || {}).l_c_0003 || {};
      const ev = j.annonces[0] || {};
      dit(j.annonces.length === 1 && ev.site === 'leboncoin' && ev.c === MOI && ev.conv === 'c-0003' && ev.texte === undefined && ev.apercu === undefined, 'P4e UN message neuf ⇒ UNE annonce, identités seules (jamais le texte)', JSON.stringify(j.annonces));
      dit(ligne.apercu === 'Bonjour, prix ferme ?' && ligne.compte === MOI && ligne.at === ev.at && /c_0003/.test(j.ordre[0] || ''), 'P4f le texte est RANGÉ dans `veille_sites` AVANT l’annonce', JSON.stringify([ligne, j.ordre]));
    }
    {
      const { j } = await veille({ ecritureKO: (id) => id === 'veille_sites' });
      dit(j.lectures === 1 && !j.annonces.length, 'P4g rangement raté ⇒ rien annoncé', JSON.stringify(j));
    }
    {
      const { j, out } = await veille({ reglage: { on: false } });
      dit(!j.lectures && !j.annonces.length && out && out.saute === 'eteint', 'P4h « ordinateur allumé » éteint ⇒ aucune lecture', JSON.stringify(out));
    }

    console.log('\nP5. Vacances Leboncoin (SON clic confirmé)');
    const items = { 1000000001: { subject: 'A', status: 'active', account: MOI }, 1000000002: { subject: 'B', status: 'active', account: MOI }, 1000000003: { subject: 'C', status: 'active', account: AUTRE } };
    let pl = C.planVacancesLbc({ voulu: 'pause', at: 5 }, {}, items, MOI);
    dit(pl.quoi === 'pause' && JSON.stringify(pl.ids) === '["1000000001","1000000002"]', 'P5a pause : SES annonces en vente, jamais celles d’un autre compte', JSON.stringify(pl));
    pl = C.planVacancesLbc({ voulu: 'reprise', at: 6 }, { pausees: ['1000000001', '1000000002'], reprises: ['1000000001'], incertaines: [] }, items, MOI);
    dit(pl.quoi === 'reprise' && JSON.stringify(pl.ids) === '["1000000002"]', 'P5b reprise : SEULEMENT ce que les vacances ont mis en pause', JSON.stringify(pl));
    pl = C.planVacancesLbc({ voulu: 'pause', at: 5 }, { demandeAt: 5, cible: ['1000000001', '1000000002'], incertaines: ['1000000001'] }, items, MOI);
    dit(JSON.stringify(pl.ids) === '["1000000002"]', 'P5c un clic incertain n’est jamais refait seul', JSON.stringify(pl));
    {
      const vac = async (dem) => {
        const g = faireFond({ lignes: { vacances_lbc: { demandes: { [MOI]: dem }, etats: {}, rev: 1 }, lbc_listings: { items } } });
        const gestes = []; g.ctx.relaisSessionOwner = async () => 'owner-banc';
        g.ctx.retraitLbcAuto = async (id, quoi) => { gestes.push([id, quoi]); return { accepte: true, etape: 'fait' }; };
        g.ctx.noterJournal = async () => {};
        await g.ctx.vacancesLbcTickUn();
        return { g, gestes };
      };
      let x = await vac({ voulu: 'pause', at: T });
      dit(!x.gestes.length, 'P5d une demande NON confirmée ⇒ aucun geste', JSON.stringify(x.gestes));
      x = await vac({ voulu: 'pause', at: T, confirme: true });
      const et = ((x.g.lignes.vacances_lbc || {}).etats || {})[MOI] || {};
      dit(x.gestes.length === 1 && x.gestes[0][1] === 'pause' && (et.pausees || []).includes(x.gestes[0][0]), 'P5e confirmée ⇒ UNE annonce à la fois, notée « mise en pause par les vacances »', JSON.stringify([x.gestes, et]));
    }

    console.log('\nP6. Message après la vente (Leboncoin)');
    dit(!C.reglageApresVenteLbc({ textes: ['Merci !'] }).actif && !C.reglageApresVenteLbc(undefined).actif, 'P6a éteint par défaut');
    const vente = { txId: '7777777', itemId: '1000000001', isSeller: true, account: MOI, dateVente: new Date(T).toISOString() };
    dit(C.convDeVenteLbc(vente, { 'c-a': { item: '1000000001', tx: ['7777777'] } }) === 'c-a', 'P6b la conversation où SON n° de transaction est écrit');
    dit(C.convDeVenteLbc(vente, { 'c-a': { tx: ['7777777'] }, 'c-b': { tx: ['7777777'] } }) === null, 'P6c deux conversations ⇒ rien (jamais deviné)');
    dit(C.convDeVenteLbc(vente, { 'c-a': { item: '1000000099', tx: ['7777777'] } }) === null, 'P6d une autre annonce ⇒ rien');
    const vs = { a: vente, b: Object.assign({}, vente, { txId: '7777778', dateVente: new Date(T - 3 * 864e5).toISOString() }), c: Object.assign({}, vente, { txId: '7777779', stepStatus: 'cancelled' }), d: Object.assign({}, vente, { txId: '7777780', account: AUTRE }) };
    const sal = C.ventesLbcASaluer(vs, MOI, T - 864e5, T + 60e3).map((v) => v.txId);
    dit(JSON.stringify(sal) === '["7777777"]', 'P6e seulement une vente de CE compte, pas annulée, APRÈS l’allumage', JSON.stringify(sal));
    {
      const tour = async (memo, reglage) => {
        const g = faireFond({ lignes: { parite_reglages: { leboncoin: { [MOI]: { apresVente: reglage } }, rev: 1 }, lbc_ventes: { ventes: { a: Object.assign({}, vente, { dateVente: new Date(Date.now() - 60e3).toISOString() }) } } }, store: { vrmApresVenteLbc: memo, vrmLbcConvTx: { 'c-a': { item: '1000000001', tx: ['7777777'], compte: MOI, at: Date.now() } } } });
        const env = []; g.ctx.relaisSessionOwner = async () => 'owner-banc'; g.ctx.compteLbcOuvert = async () => MOI;
        g.ctx.exclusLbcInteresses = async () => ({}); g.ctx.exclusionLbc = () => false; g.ctx.arretAvantMessageLbc = async () => null; g.ctx.noterJournal = async () => {};
        g.ctx.repondreLeboncoin = async (m) => { env.push(m); return { accepte: true, etape: 'fait' }; };
        const out = await g.ctx.apresVenteLbcTickUn();
        return { g, env, out };
      };
      let x = await tour(undefined, { actif: false, textes: ['Merci !'] });
      dit(!x.env.length, 'P6f éteint ⇒ aucun message', JSON.stringify(x.out));
      x = await tour(undefined, { actif: true, textes: ['Merci pour ton achat !'] });
      dit(!x.env.length && x.out && x.out.saute === 'point-de-depart', 'P6g allumé à l’instant ⇒ point de départ, en silence', JSON.stringify(x.out));
      x = await tour({ [MOI]: { depuis: Date.now() - 864e5, faits: {} } }, { actif: true, textes: ['Merci pour ton achat !'] });
      dit(x.env.length === 1 && x.env[0].conv === 'c-a' && x.env[0].texte === 'Merci pour ton achat !', 'P6h une vente après l’allumage ⇒ SON texte dans SA conversation', JSON.stringify([x.env, x.out]));
      const memo2 = x.g.store.vrmApresVenteLbc;
      const g2 = await tour(memo2, { actif: true, textes: ['Merci pour ton achat !'] });
      dit(!g2.env.length, 'P6i rejoué ⇒ jamais deux fois', JSON.stringify(g2.out));
    }
  } catch (e) { if (e !== 0) dit(false, 'l’audit a levé', String((e && e.stack) || e)); }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  console.log(ko ? '❌ parité extension : rouge' : '✅ parité extension : tout est vert');
  process.exit(ko ? 1 : 0);
})();
