// ════════════════════════════════════════════════════════════════════════════
//  LES OFFRES AUTOMATIQUES SUR LEBONCOIN ET VESTIAIRE (4 déc. 2026, ext. 5.535.0 `offresautosites`)
//        node scripts/audit-offres-auto-sites.cjs [--prouve] [--recopie]
//
//  On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) : le moteur `offresAutoSitesTick` jusqu'au geste, et le geste
//  lui-même (`repondreOffreLbc`, `repondreOffreVcInterface`, `repondreLeboncoin`) jusqu'à l'ordre donné à la (fausse) page.
//   G0 le bloc <offres-auto-sites-regle> est le MÊME dans src/offresAutoSites.js et background.js
//   G1 ÉTEINT par défaut : sans réglage (ou `main` pas lu, ou un réglage d'un AUTRE compte / site) ⇒ aucun ordre, rien de prévu
//   G2 le délai au hasard : la 1re vue PRÉVOIT (3 à 20 min, tiré), rien ne part avant ; puis UN geste
//   G3 accepter : ≥ son seuil et ≥ le plancher ⇒ l'ordre « accepter » (Leboncoin et Vestiaire) ; sans plancher ⇒ jamais ;
//      plancher au-dessus du seuil ⇒ jamais sous le plancher ; la garde du prix passe en mode AUTO (aucune confirmation)
//   G4 chaque offre UNE fois : passages suivants ⇒ aucun second ordre ; un geste parti sans preuve n'est jamais refait
//   G5 la note de l'acheteur (là où elle existe) ≤ seuil ⇒ ni acceptation ni contre-offre ; le refus reste permis
//   G6 les gardes du geste : onglet sur un AUTRE compte ⇒ rien (l'offre reste prévue) ; pause 403/429 ⇒ rien ; plafond de
//      l'heure (moins la réserve) ⇒ rien ; vérification (captcha) ⇒ arrêt
//   G7 geste jamais APPRIS ⇒ aucun onglet, aucun ordre, dit une fois
//   G8 refuser avec SON message ; contrer par paliers (jamais sous le plancher, un palier puis le suivant)
//   G9 la relance d'une offre ACCEPTÉE sans achat : seulement après le délai ET l'annonce LUE en vente après ; une fois
//   G10 la règle (pure) : table de cas
//   (F1, 4 déc.) ACCEPTER exige SON PRIX MINI (G3e, G3i, G3j, G10e) ; le défaut est « au prix mini »
//
//  `BG_SRC=<fichier>` : la même preuve sur une autre copie (le code d'avant, une mutation). `--prouve` : chaque mutation ⇒
//  au moins un rouge. Tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..');
const F_APP = path.join(RACINE, 'src', 'offresAutoSites.js');
const F_BG = path.join(RACINE, 'vinted-sync-extension', 'background.js');
const BLOC_RE = /\/\/ <offres-auto-sites-regle>[^\n]*\n([\s\S]*?)[ \t]*\/\/ <\/offres-auto-sites-regle>/;

if (process.argv.includes('--recopie')) {
  const m = BLOC_RE.exec(fs.readFileSync(F_APP, 'utf8'));
  if (!m) { console.error('bloc introuvable dans src/offresAutoSites.js'); process.exit(1); }
  const t = fs.readFileSync(F_BG, 'utf8');
  if (!BLOC_RE.test(t)) { console.error('bloc introuvable dans background.js'); process.exit(1); }
  fs.writeFileSync(F_BG, t.replace(BLOC_RE, () => `// <offres-auto-sites-regle> — COPIE de src/offresAutoSites.js (scripts/audit-offres-auto-sites.cjs --recopie). Ne pas modifier ici.\n${m[1]}// </offres-auto-sites-regle>`));
  console.log('bloc recopié');
  process.exit(0);
}
const { faireFond } = require('./_fond-vm.cjs');
const SRC = process.env.BG_SRC || F_BG;
let ok = 0, ko = 0;
const dit = (c, l, d) => { if (c) { ok++; if (!process.env.SILENCE) console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? '\n     ' + String(d).slice(0, 700) : '')); } };
async function essai(nom, fn) { try { await fn(); } catch (e) { dit(false, nom + ' — exception', e && e.stack); } }

// ── LEBONCOIN ─────────────────────────────────────────────────────────────────
const MON = '8442aaaa-0000-4000-8000-000000000001', AUTRE = 'faf3bbbb-0000-4000-8000-000000000002';
const AD = '3290000104', CONV = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d', OID = 'msg-offre-77';
const PAGE_LBC = { modele: '/messages/id/{conv}', recherche: '', porte: true };
const UI_LBC = {
  'offre-accepter': { etapes: [{ sig: { tag: 'button', ce: false, attrs: {}, mot: 'Accepter' }, portee: 'page' }], page: PAGE_LBC },
  'offre-refuser': { etapes: [{ sig: { tag: 'button', ce: false, attrs: {}, mot: 'Refuser' }, portee: 'page' }], page: PAGE_LBC },
  'offre-contrer': { ouvrir: [{ sig: { tag: 'button', ce: false, attrs: {}, mot: 'Contre-offre' }, portee: 'page' }], champ: { tag: 'input', attrs: {} }, sep: ',', etapes: [{ sig: { tag: 'button', ce: false, attrs: {}, mot: 'Envoyer' }, portee: 'page' }], page: PAGE_LBC },
  message: { champ: { tag: 'textarea', attrs: {} }, envoi: { tag: 'button', ce: false, attrs: {}, mot: 'Envoyer' }, etapes: [], page: PAGE_LBC },
};
const OFFRE = (o = {}) => Object.assign({ id: OID, at: '2026-11-30T09:00:00Z', deMoi: false, c: 4600, s: 'PENDING' }, o);
const REG = (r = {}) => ({ v: 1, comptes: { ['lbc:' + MON]: r } });
// Prix de l'annonce : 50 € ; plancher (prix mini du N° 12) : 42 € par défaut.
function mondeLbc({ reglage = REG({ accepter: { actif: true, pct: 10 } }), offres = [OFFRE()], mini = 42, achat = null, compteOnglet = MON, ui = UI_LBC, page = {}, status = 'active', majAt = new Date().toISOString(), sansMain = false, aRetirer = [] } = {}) {
  const fiche = Object.assign({ numero: '12' }, mini != null ? { min: mini } : {}, achat != null ? { buyPrice: achat } : {});
  const lignes = {
    lbc_listings: { items: { [AD]: { id: AD, subject: 'Paire synthétique', account: MON, status, price: [50] } }, updatedAt: majAt },
    lbc_accounts: { accounts: { ['lbc-account:' + MON]: { id: MON, name: 'CompteA' } } },
    ['lbc_fil_' + CONV]: { v: 1, conv: CONV, compte: MON, annonce: AD, messages: [{ id: 'm1', t: 'Bonjour', deMoi: false, at: '2026-11-30T08:59:00Z' }], n: 1, offres },
    lbc_a_retirer: { v: 1, at: new Date().toISOString(), liste: aRetirer.map((id) => ({ numero: '12', lbcId: id, lu: Date.now() })) },
  };
  // (R4, ext. 5.536) la garde « vendue ailleurs » de Leboncoin lit d'abord la liste MULTI-SITES : servie fraîche et complète.
  if (!sansMain) lignes.main = Object.assign({ vrm_lbc_liens: { [AD]: '12' }, vinted_annonce_numeros: { 5001: fiche }, vrm_retirer_partout: { v: 1, at: Date.now(), items: [], complet: true } }, reglage ? { vrm_offres_auto_sites: reglage } : {});
  const st = { vrmLbcUi: ui, vrmLbcTransport: { 1: { source: 'prive', compte: 'lbc-account:' + compteOnglet, at: Date.now() } } };
  const f = faireFond({ src: SRC, lignes, store: st, onglets: [{ id: 1, url: 'https://www.leboncoin.fr/messages', status: 'complete' }] });
  const T = f.ctx.chrome.tabs, journal = { crees: [], fermes: [], ordres: [], clics: [] };
  let prochain = 100;
  const P = Object.assign({ statut: 200, ecran: true, captcha: false }, page);
  T.create = async (o = {}) => { const id = prochain++; journal.crees.push({ id, url: o.url }); f.store.vrmLbcTransport = Object.assign({}, f.store.vrmLbcTransport, { [id]: { source: 'prive', compte: 'lbc-account:' + compteOnglet, at: Date.now() } }); return { id, url: o.url }; };
  T.get = async (id) => { if (id === 1) return { id: 1, url: 'https://www.leboncoin.fr/messages' }; const c = journal.crees.find((x) => x.id === id); if (!c || journal.fermes.includes(id)) throw new Error('No tab'); return { id, url: c.url }; };
  T.remove = async (id) => { journal.fermes.push(id); };
  T.sendMessage = async (id, msg) => {
    journal.ordres.push({ id, msg: JSON.parse(JSON.stringify(msg)) });
    if (msg.action === 'lbcEcrirePret') return { ok: true, canal: true };
    if (msg.action !== 'lbcGesteUI') return undefined;
    if (P.captcha) return { ok: true, statut: 0, erreur: 'verification', defi: true };
    if (msg.compte !== compteOnglet) return { ok: true, statut: 0, erreur: 'autre-compte' };
    journal.clics.push({ quoi: msg.quoi, verbe: msg.verbe, c: msg.c, contreC: msg.contreC, texte: msg.texte });
    return { ok: true, statut: P.statut, confirme: P.statut >= 200 && P.statut < 300, geste: true, vu: P.ecran };
  };
  f.ctx.attendreSessionOnglet = async (tabId) => { const c = (f.store.vrmLbcTransport || {})[tabId]; return c && c.source === 'prive' ? c : null; };
  f.ctx.avecDelai = (p, ms, d) => Promise.race([p, new Promise((r) => setTimeout(() => r(d), Math.min(ms, 3000)))]);
  f.ctx.relaisSessionOwner = async () => 'owner-banc';   // la session VRM du banc (comme audit-file-aussi)
  f.tick = () => f.ctx.offresAutoSitesTick('audit');
  f.echu = () => { const pv = f.store.vrmOasPrevues || {}; for (const k in pv) pv[k].at = Date.now() - 1000; f.store.vrmOasPrevues = pv; };
  f.gestes = () => journal.clics.filter((c) => c.quoi === 'offre');
  // Le temps passe (une heure) pour l'espacement entre deux gestes d'un compte : les gestes notés reculent.
  f.plusTard = () => { const se = f.store.vrmSecu; if (!se || !se.comptes) return; for (const c of Object.values(se.comptes)) { if (Array.isArray(c.gestes)) for (const g of c.gestes) g.t -= 3600000; if (c.dernier) c.dernier -= 3600000; } };
  f.messages = () => journal.clics.filter((c) => c.quoi === 'message');
  f.journal = journal;
  return f;
}
const deuxPassages = async (f) => { await f.tick(); f.echu(); return f.tick(); };

// ── VESTIAIRE ─────────────────────────────────────────────────────────────────
const MOI = '11112222', ACH = '33334444', ART = '66668888', NEGO = '170000001', CONV_VC = ACH + '-' + ART;
const EXPIRE = () => new Date(Date.now() + 7 * 864e5).toISOString().replace(/\.\d{3}Z$/, 'Z');
function mondeVc({ reglage = { v: 1, comptes: { ['vc:' + MOI]: { accepter: { actif: true, pct: 10 } } } }, offre = {}, mini = 210, appris = true, compteOnglet = MOI, listing = {}, capAt = new Date().toISOString() } = {}) {
  const o = Object.assign({ id: NEGO, produit: ART, compte: MOI, ouverte: true, fermee: false, acceptee: false, aToi: true, titre: 'Baskets inventées', offre: 22800, initial: 24900, expire: EXPIRE(), dernier: { action: 'offer', par: 'acheteur', cents: 22800, at: '2026-11-30T08:00:00Z' }, evenements: [] }, offre);
  const main = { vrm_retirer_partout: { v: 1, at: Date.now(), items: [], complet: true }, vrm_articles_sites: { ['Vestiaire:' + ART]: mini != null ? { min: mini } : {} } };
  if (reglage) main.vrm_offres_auto_sites = reglage;
  const el = {};
  if (appris) { el['vestiaire:vc-offre-accepter'] = { sig: { tag: 'button', texte: 'accepter' }, confirme: true, at: Date.now() }; el['vestiaire:vc-offre-refuser'] = { sig: { tag: 'button', texte: 'refuser' }, confirme: true, at: Date.now() }; }
  const store = { vrmVcOnglets: { 7: { compte: compteOnglet } }, vrmAppris: { v: 1, el } };
  const onglets = [{ id: 7, url: 'https://fr.vestiairecollective.com/my-account/', status: 'complete', windowId: 1, index: 0 }];
  const f = faireFond({ src: SRC, store, onglets, lignes: { vc_offres: { v: 1, offres: { ['n' + NEGO]: o } }, vc_listings: { items: { [ART]: Object.assign({ compte: MOI, statut: 'published', prix: { valeur: 249, devise: 'EUR' } }, listing) }, capturedAt: capAt }, main } });
  const clics = [];
  f.ctx.chrome.tabs.sendMessage = async (id, m) => {
    if (m.action === 'vcOffreConv') return { conv: CONV_VC };
    if (m.action === 'vcOffreUI') { if (m.verifier) return { pret: true }; clics.push({ geste: m.geste, offreCents: m.offreCents, prixCents: m.prixCents }); return { parti: true, confirme: true }; }
    if (m.action === 'vcFav') { clics.push({ geste: 'relance', offre: m.offre, acheteur: m.acheteur, texte: m.texte }); return { ok: true, etape: 'fini', message: true, offre: { cents: m.offre.voulueCents, confirme: true }, statut: 200 }; }
    return undefined;
  };
  f.ctx.avecDelai = (p, ms, d) => Promise.race([p, new Promise((r) => setTimeout(() => r(d), Math.min(ms, 3000)))]);
  f.ctx.relaisSessionOwner = async () => 'owner-banc';   // la session VRM du banc (comme audit-file-aussi)
  f.tick = () => f.ctx.offresAutoSitesTick('audit');
  f.echu = () => { const pv = f.store.vrmOasPrevues || {}; for (const k in pv) pv[k].at = Date.now() - 1000; f.store.vrmOasPrevues = pv; };
  f.clics = clics;
  return f;
}
const passeVc = async (v) => { await v.tick(); v.echu(); return v.tick(); };

(async () => {
  await essai('G0', async () => {
    const app = fs.readFileSync(F_APP, 'utf8'), bg = fs.readFileSync(SRC, 'utf8');
    const norm = (t) => { const m = BLOC_RE.exec(t); return m ? m[1].split('\n').map((x) => x.trim()).join('\n') : null; };
    dit(norm(app) && norm(app) === norm(bg), 'G0 le bloc <offres-auto-sites-regle> est le MÊME dans src/offresAutoSites.js et background.js');
    dit(/lance\('offresautosites', \(\) => offresAutoSitesTick\('alarme'\)\)/.test(bg), 'G0b le moteur passe à chaque alarme vrm-relais');
  });
  await essai('G1', async () => {
    const f = mondeLbc({ reglage: null });
    if (typeof f.ctx.offresAutoSitesTick !== 'function') { dit(false, 'G1 le moteur existe (offresAutoSitesTick)'); return; }
    await deuxPassages(f);
    dit(f.gestes().length === 0 && !Object.keys(f.store.vrmOasPrevues || {}).length, 'G1 aucun réglage ⇒ ÉTEINT : aucun ordre, rien de prévu', JSON.stringify(f.journal.clics));
    const g = mondeLbc({ reglage: { v: 1, comptes: { ['lbc:' + AUTRE]: { accepter: { actif: true, pct: 10 } }, ['vc:' + MON]: { accepter: { actif: true } } } } });
    await deuxPassages(g);
    dit(g.gestes().length === 0, 'G1b le réglage d’un AUTRE compte, ou du même compte sur un AUTRE site ⇒ rien sur ce compte Leboncoin', JSON.stringify(g.journal.clics));
    const h = mondeLbc({ reglage: REG({ accepter: { actif: false, pct: 10 }, refuser: { pct: 30 } }) });
    await deuxPassages(h);
    dit(h.gestes().length === 0, 'G1c réglage posé mais moteurs éteints ⇒ rien', JSON.stringify(h.journal.clics));
    const k = mondeLbc({ sansMain: true });
    await deuxPassages(k);
    dit(k.gestes().length === 0, 'G1d `main` pas lu ⇒ rien (« pas su » ne vaut pas « oui »)');
    const v = mondeVc({ reglage: null });
    await passeVc(v);
    dit(v.clics.length === 0, 'G1e Vestiaire sans réglage ⇒ rien', JSON.stringify(v.clics));
  });
  await essai('G2', async () => {
    const f = mondeLbc();
    await f.tick();
    const pv = f.store.vrmOasPrevues || {}, k = Object.keys(pv);
    const delai = k.length ? pv[k[0]].at - Date.now() : -1;
    dit(f.gestes().length === 0 && k.length === 1 && delai >= 2.9 * 60000 && delai <= 20 * 60000, 'G2 la 1re vue PRÉVOIT l’offre (délai tiré entre 3 et 20 min), rien ne part', JSON.stringify({ delai, k, c: f.journal.clics }));
    await f.tick();
    dit(f.gestes().length === 0, 'G2b avant l’heure tirée : toujours rien');
    const vus = new Set();
    for (let i = 0; i < 12; i++) { const g = mondeLbc(); await g.tick(); const p = g.store.vrmOasPrevues || {}; for (const x of Object.values(p)) vus.add(Math.round((x.at - Date.now()) / 1000)); }
    dit(vus.size >= 6, 'G2c le délai est tiré AU HASARD (jamais deux fois le même)', String([...vus]));
  });
  await essai('G3', async () => {
    const f = mondeLbc();
    await deuxPassages(f);
    const g = f.gestes();
    dit(g.length === 1 && g[0].verbe === 'accepter' && g[0].c === 4600, 'G3 Leboncoin : 46 € ≥ seuil (50 − 10 % = 45 €) et ≥ plancher 42 € ⇒ UN ordre « accepter » par la page, sans confirmation', JSON.stringify({ c: f.journal.clics, j: f.j.journal.slice(-4), d: f.j.diags.filter((x) => /oas|garde|secu/.test(x)) }));
    const j = (f.store.vrmOasJournal || [])[0] || {};
    dit(j.site === 'leboncoin' && j.quoi === 'accepter' && j.etat === 'fait' && Object.keys(f.lignes).some((x) => x.startsWith('oas_journal_')), 'G3b le journal (local et ligne `oas_journal_{navigateur}`) le dit', JSON.stringify(j));
    const s = mondeLbc({ mini: null });
    await deuxPassages(s);
    dit(s.gestes().length === 0, 'G3c sans plancher (ni prix mini ni achat) ⇒ jamais accepté', JSON.stringify(s.journal.clics));
    const h = mondeLbc({ mini: 47 });
    await deuxPassages(h);
    dit(h.gestes().length === 0, 'G3d plancher 47 € au-dessus du seuil : une offre de 46 € n’est JAMAIS acceptée (le plancher n’est jamais franchi)', JSON.stringify(h.journal.clics));
    const a = mondeLbc({ mini: null, achat: 40 });
    await deuxPassages(a);
    dit(a.gestes().length === 0, 'G3e (F1) sans PRIX MINI (achat connu seulement) ⇒ jamais accepté : « pas de prix mini ⇒ rien »', JSON.stringify(a.journal.clics));
    const m = mondeLbc({ reglage: REG({ accepter: { actif: true } }), offres: [OFFRE({ c: 4300 })] });
    await deuxPassages(m);
    dit(m.gestes().length === 1 && m.gestes()[0].verbe === 'accepter' && m.gestes()[0].c === 4300, 'G3i (F1) le défaut est « au prix mini » : 43 € ≥ prix mini 42 € ⇒ accepté (50 € affichés)', JSON.stringify({ c: m.journal.clics, d: m.j.diags.filter((x) => /oas/.test(x)) }));
    const m2 = mondeLbc({ reglage: REG({ accepter: { actif: true } }), offres: [OFFRE({ c: 4199 })] });
    await deuxPassages(m2);
    dit(m2.gestes().length === 0, 'G3j (F1) 41,99 € sous le prix mini 42 € ⇒ jamais accepté', JSON.stringify(m2.journal.clics));
    const b = mondeLbc({ mini: null, achat: 42 });
    await deuxPassages(b);
    dit(b.gestes().length === 0, 'G3f achat 42 € ⇒ plancher 46,20 € : 46 € n’est jamais accepté', JSON.stringify(b.journal.clics));
    const v = mondeVc();
    await passeVc(v);
    dit(v.clics.length === 1 && v.clics[0].geste === 'accepter' && v.clics[0].offreCents === 22800, 'G3g Vestiaire : 228 € ≥ 224,10 € et ≥ plancher 210 € ⇒ l’ordre « accepter » à la page', JSON.stringify({ c: v.clics, j: v.j.journal.slice(-4), d: v.j.diags.filter((x) => /oas|garde|secu|vc/.test(x)) }));
    const w = mondeVc({ mini: 230 });
    await passeVc(w);
    dit(w.clics.length === 0, 'G3h Vestiaire : plancher 230 € ⇒ 228 € jamais accepté', JSON.stringify(w.clics));
  });
  await essai('G4', async () => {
    const f = mondeLbc();
    await deuxPassages(f);
    await f.tick(); f.echu(); await f.tick(); await f.tick();
    dit(f.gestes().length === 1, 'G4 chaque offre UNE fois : les passages suivants ne renvoient rien', JSON.stringify(f.journal.clics));
    const g = mondeLbc({ page: { ecran: false } });
    await deuxPassages(g); g.echu(); await g.tick(); await g.tick();
    const e = (g.store.vrmOasFaites || {})[`lbc:${MON}:${CONV}:${OID}`];
    dit(g.gestes().length === 1 && e && e.etat === 'incertain', 'G4b un geste parti SANS preuve (« pas sûr ») n’est jamais refait', JSON.stringify(g.store.vrmOasFaites));
    const v = mondeVc();
    await passeVc(v); await v.tick(); v.echu(); await v.tick();
    dit(v.clics.length === 1, 'G4c Vestiaire : une fois', JSON.stringify(v.clics));
  });
  await essai('G5', async () => {
    const f = mondeLbc({ offres: [OFFRE({ note: { etoiles: 1, n: 12 } })] });
    await deuxPassages(f);
    dit(f.gestes().length === 0 && f.j.journal.some((t) => /note de l'acheteur/.test(t)), 'G5 note de l’acheteur ≤ seuil (1 ★) ⇒ jamais acceptée seule, dit', JSON.stringify(f.journal.clics));
    const g = mondeLbc({ offres: [OFFRE({ note: { etoiles: 4.8, n: 30 } })] });
    await deuxPassages(g);
    dit(g.gestes().length === 1, 'G5b note 4,8 ★ ⇒ acceptée');
    const h = mondeLbc({ reglage: REG({ refuser: { actif: true, pct: 40 } }), offres: [OFFRE({ c: 2000, note: { etoiles: 1, n: 12 } })] });
    await deuxPassages(h);
    dit(h.gestes().length === 1 && h.gestes()[0].verbe === 'refuser', 'G5c le refus reste permis quelle que soit la note', JSON.stringify(h.journal.clics));
    const v = mondeVc({ offre: { note: { etoiles: 1.5, n: 3 } } });
    await passeVc(v);
    dit(v.clics.length === 0, 'G5d Vestiaire : note ≤ 1,5 ★ ⇒ rien', JSON.stringify(v.clics));
  });
  await essai('G6', async () => {
    const f = mondeLbc({ compteOnglet: AUTRE });
    await deuxPassages(f);
    dit(f.gestes().length === 0 && !(f.store.vrmOasFaites || {})[`lbc:${MON}:${CONV}:${OID}`], 'G6 l’onglet Leboncoin est sur un AUTRE compte ⇒ rien ne part, l’offre reste à faire (pas « faite »)', JSON.stringify({ c: f.journal.clics, fa: f.store.vrmOasFaites }));
    const p = mondeLbc();
    p.store.vrmLbcPauseMsg = { jusqua: Date.now() + 600000, statut: 429 };
    p.ctx.pauseLbcMsg = async () => ({ jusqua: Date.now() + 600000, statut: 429 });
    await deuxPassages(p);
    dit(p.gestes().length === 0, 'G6b pause 403/429 de Leboncoin ⇒ rien', JSON.stringify(p.journal.clics));
    const c = mondeLbc();
    const t = Date.now(); c.store.vrmActions = { ['lbc:' + MON]: Array.from({ length: 45 }, (_, i) => t - 1000 - i) };
    await deuxPassages(c);
    dit(c.gestes().length === 0 && !(c.store.vrmOasFaites || {})[`lbc:${MON}:${CONV}:${OID}`], 'G6c plafond de l’heure (50 − la réserve de 5) atteint ⇒ rien, l’offre reste à faire', JSON.stringify({ c: c.journal.clics }));
    const r = mondeLbc({ page: { captcha: true } });
    await deuxPassages(r);
    dit(r.gestes().length === 0 && r.j.journal.concat(r.j.diags).length >= 0 && Object.keys(r.store).some((k) => /pause/i.test(k) && /lbc/i.test(k)), 'G6d vérification (captcha) ⇒ arrêt et pause Leboncoin posée', JSON.stringify(Object.keys(r.store)));
    const v = mondeVc({ compteOnglet: '99990000' });
    await passeVc(v);
    dit(v.clics.length === 0, 'G6e Vestiaire : onglet sur un autre compte ⇒ rien', JSON.stringify(v.clics));
  });
  await essai('G7', async () => {
    const f = mondeLbc({ ui: {} });
    await deuxPassages(f); await f.tick();
    dit(f.gestes().length === 0 && f.journal.crees.length === 0 && f.j.journal.filter((t) => /ne sait pas encore accepter/.test(t)).length === 1, 'G7 geste « accepter » jamais APPRIS ⇒ aucun onglet, aucun ordre, dit UNE fois', JSON.stringify({ c: f.journal.clics, j: f.j.journal }));
    const v = mondeVc({ appris: false });
    await passeVc(v);
    dit(v.clics.length === 0, 'G7b Vestiaire : jamais appris ⇒ rien (aucun bandeau ne demande SON clic)', JSON.stringify(v.clics));
  });
  await essai('G8', async () => {
    const f = mondeLbc({ reglage: REG({ refuser: { actif: true, pct: 40, msg: 'Merci, mais {prix} c’est trop bas.' } }), offres: [OFFRE({ c: 2000 })] });
    await deuxPassages(f);
    f.lignes['lbc_fil_' + CONV].offres = [OFFRE({ c: 2000, s: 'DECLINED' })];   // relu : l'offre n'est plus en attente
    for (let i = 0; i < 3 && !f.messages().length; i++) { f.plusTard(); await f.tick(); }
    f.plusTard(); await f.tick(); await f.tick();
    const m = f.messages();
    dit(f.gestes().length === 1 && f.gestes()[0].verbe === 'refuser' && m.length === 1 && m[0].texte === 'Merci, mais 20 € c’est trop bas.', 'G8 20 € < 30 € (50 − 40 %) ⇒ refusée, puis SON message ({prix} rempli), une fois, même quand l’espacement des gestes le fait attendre', JSON.stringify({ c: f.journal.clics, j: f.j.journal.slice(-3) }));
    const g = mondeLbc({ reglage: REG({ refuser: { actif: true, pct: 40 } }), offres: [OFFRE({ c: 2000 })] });
    await deuxPassages(g);
    dit(g.gestes().length === 1 && g.messages().length === 0, 'G8b message vide ⇒ refusée sans écrire (jamais un texte inventé)');
    const c = mondeLbc({ reglage: REG({ contrer: { actif: true, preset: 'standard' } }), offres: [OFFRE({ c: 3500 })] });
    await deuxPassages(c);
    const k = c.gestes();
    dit(k.length === 1 && k[0].verbe === 'contrer' && k[0].contreC === 4600, 'G8c contre-offre palier 1 : 50 − (50 − 42) × 50 % = 46 € (≥ plancher 42 €)', JSON.stringify({ k, j: c.j.journal.slice(-3) }));
    c.lignes['lbc_fil_' + CONV].offres = [OFFRE({ c: 3500, s: 'DECLINED' }), OFFRE({ id: 'msg-offre-78', c: 3800, at: '2026-11-30T10:00:00Z' })];
    c.plusTard(); await c.tick(); c.echu(); await c.tick();
    const k2 = c.gestes();
    dit(k2.length === 2 && k2[1].contreC === 4400, 'G8d nouvelle offre dans la même négociation ⇒ le palier SUIVANT (50 − 8 × 80 % = 43,60 → 44 €)', JSON.stringify(k2));
    c.lignes['lbc_fil_' + CONV].offres.push(OFFRE({ id: 'msg-offre-79', c: 3900, at: '2026-11-30T11:00:00Z' }));
    c.plusTard(); await c.tick(); c.echu(); await c.tick();
    const k3 = c.gestes();
    dit(k3.length === 3 && k3[2].contreC === 4200, 'G8e dernier palier = le plancher (42 €), jamais en dessous', JSON.stringify(k3));
    c.lignes['lbc_fil_' + CONV].offres.push(OFFRE({ id: 'msg-offre-80', c: 3950, at: '2026-11-30T12:00:00Z' }));
    c.plusTard(); await c.tick(); c.echu(); await c.tick();
    dit(c.gestes().length === 3, 'G8f paliers épuisés ⇒ plus rien (à toi)');
    const s = mondeLbc({ reglage: REG({ contrer: { actif: true } }), offres: [OFFRE({ c: 3500 })], mini: null });
    await deuxPassages(s);
    dit(s.gestes().length === 0, 'G8g contre-offre sans plancher ⇒ jamais');
  });
  await essai('G9', async () => {
    const vieux = new Date(Date.now() - 72 * 3600000).toISOString();
    const reg = REG({ relance: { actif: true, heures: 48, msg: 'Toujours partant à {prix} ?' } });
    const f = mondeLbc({ reglage: reg, offres: [OFFRE({ at: vieux, s: 'ACCEPTED' })] });
    await f.tick(); await f.tick();
    const m = f.messages();
    dit(m.length === 1 && m[0].texte === 'Toujours partant à 46 € ?', 'G9 Leboncoin : acceptée il y a 72 h, l’annonce LUE en vente après ⇒ SON message au prix accepté, une fois', JSON.stringify({ c: f.journal.clics, j: f.j.journal.slice(-3) }));
    const g = mondeLbc({ reglage: reg, offres: [OFFRE({ at: new Date(Date.now() - 3600000).toISOString(), s: 'ACCEPTED' })] });
    await g.tick();
    dit(g.messages().length === 0, 'G9b avant le délai (48 h) ⇒ rien');
    const h = mondeLbc({ reglage: reg, offres: [OFFRE({ at: vieux, s: 'ACCEPTED' })], majAt: new Date(Date.now() - 70 * 3600000).toISOString() });
    await h.tick();
    dit(h.messages().length === 0, 'G9c annonce lue AVANT la fin du délai ⇒ rien (« pas acheté » doit se prouver)');
    const s = mondeLbc({ reglage: reg, offres: [OFFRE({ at: vieux, s: 'ACCEPTED' })], status: 'sold' });
    await s.tick();
    dit(s.messages().length === 0, 'G9d annonce plus en vente ⇒ rien');
    const v = mondeVc({ reglage: { v: 1, comptes: { ['vc:' + MOI]: { relance: { actif: true, heures: 24, msg: 'Toujours là à {prix} ?' } } } }, offre: { aToi: false, acceptee: true, ouverte: false, dernier: { action: 'accept', par: 'vendeur', cents: 22800, at: vieux } } });
    v.store.vrmVcUi = { champ: { tag: 'textarea' }, envoi: { tag: 'button' } };
    await v.tick(); await v.tick();
    dit(v.clics.length === 1 && v.clics[0].geste === 'relance' && v.clics[0].offre.voulueCents === 22800 && v.clics[0].acheteur === ACH, 'G9e Vestiaire : message + offre au prix accepté (228 €) à CETTE personne, une fois', JSON.stringify({ c: v.clics, j: v.j.journal.slice(-3) }));
  });
  await essai('G10', async () => {
    const vm = require('vm'); const ctx = {}; vm.createContext(ctx);
    const m = BLOC_RE.exec(fs.readFileSync(SRC, 'utf8'));
    vm.runInContext(m[1] + '\nthis.R = { oasReglage, oasDecision, oasRelance, oasAvecReglage, oasMessage };', ctx);
    const { oasReglage, oasDecision, oasAvecReglage, oasMessage } = ctx.R;
    const R0 = oasReglage(null, 'lbc:x');
    dit(!R0.accepter.actif && !R0.refuser.actif && !R0.contrer.actif && !R0.relance.actif, 'G10 défaut : les quatre moteurs éteints');
    dit(oasAvecReglage(null, 'lbc:x', 'accepter', { actif: true }).refus === 'confirmer' && oasAvecReglage(null, 'lbc:x', 'accepter', { actif: true }, true).v.comptes['lbc:x'].accepter.actif === true, 'G10b allumer exige SA confirmation');
    const R = oasReglage({ comptes: { k: { accepter: { actif: true, pct: 10 }, refuser: { actif: true, pct: 40 }, contrer: { actif: true } } } }, 'k');
    const t = (o, pl, de = 'mini') => oasDecision({ offreC: o, prixC: 5000, plancherC: pl, plancherDe: de, R }).quoi;
    const Rm = oasReglage({ comptes: { k: { accepter: { actif: true } } } }, 'k');
    const tm = (o, pl, de = 'mini') => oasDecision({ offreC: o, prixC: 5000, plancherC: pl, plancherDe: de, R: Rm }).quoi;
    dit(Rm.accepter.pct === 100 && tm(4200, 4200) === 'accepter' && tm(4199, 4200) === null && tm(4900, 4200, 'achat') === null && tm(4900, null) === null, 'G10e (F1) défaut « au prix mini » : ≥ mini ⇒ accepter ; sous le mini, plancher d’achat seul ou aucun ⇒ rien');
    dit(t(4500, 4200) === 'accepter' && t(4499, 4200) === 'contrer' && t(2999, 4200) === 'refuser' && t(4500, null) !== 'accepter' && t(4600, 4700) !== 'accepter', 'G10c table : seuil, palier, refus, sans plancher, plancher au-dessus');
    dit(oasMessage('à {prix}', 4550) === 'à 45,50 €' && oasMessage('{pseudo}', 100) === '', 'G10d message : {prix} rempli, une variable inconnue ⇒ rien');
  });
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  if (process.argv.includes('--prouve')) await prouver();
  process.exit(ko || process.exitCode ? 1 : 0);
})();

// ── --prouve : chaque mutation de la garde ⇒ au moins un rouge ───────────────────────────────────────────────────────
async function prouver() {
  const base = fs.readFileSync(F_BG, 'utf8');
  const M = [
    ['eteint-par-defaut', 'accepter: { actif: a.actif === true,', 'accepter: { actif: a.actif !== false,'],
    ['plancher', 'const seuil = Math.max(pl, Math.ceil(', 'const seuil = Math.max(0, Math.ceil('],
    ['mini-exige', "if (R.accepter.actif && pl != null && plancherDe === 'mini') {", 'if (R.accepter.actif && pl != null) {'],
    ['une-fois', "    return { saute: 'deja' };\n  }\n  const plC = plancher", "  }\n  const plC = plancher", "  if (f2[cle]) return { saute: 'deja' };\n  f2[cle] = { at: Date.now(), quoi: d.quoi, etat: 'envol' };", "  f2[cle] = { at: Date.now(), quoi: d.quoi, etat: 'envol' };"],
    ['message-une-fois', "  f2[cle].msg = { etat: ok ? 'fait'", "  f2[cle].msg = { texte: m.texte, etat: 'attente', e0: ok ? 'fait'"],
    ['delai', "  if (pv[cle].at > Date.now()) return { saute: 'attend' };", ''],
    ['note', "if (nd !== 'sans-note' && !naPermetAuto(nd)) {", 'if (false) {'],
    ['appris', '  if (!appris[d.quoi]) {', '  if (false) {'],
    ['plafond-auto', 'const plafondO = auto ? ACTIONS_MAX_HEURE - RESERVE_GESTES : ACTIONS_MAX_HEURE;', 'const plafondO = 1000;'],
    ['relance-relire', "  if (!(Number(luA) >= quand)) return { pret: false, raison: 'relire', quand };", ''],
    ['un-compte', "const mesFils = rows.filter((r) => r && idCompteLbc(r.compte || '') === compte && ", 'const mesFils = rows.filter((r) => r && '],
  ];
  let rouges = 0;
  for (const [nom, a, b, a2, b2] of M) {
    // Un motif introuvable compte ROUGE pour --prouve (une mutation qui ne mord plus n'est pas une preuve).
    if (!base.includes(a) || (a2 && !base.includes(a2))) { console.log('❌ mutation ' + nom + ' : motif introuvable'); continue; }
    const f = path.join(os.tmpdir(), 'oas-mut-' + nom + '.js');
    let mute = base.replace(a, b); if (a2) mute = mute.replace(a2, b2);
    fs.writeFileSync(f, mute);
    const r = cp.spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, { BG_SRC: f, SILENCE: '1' }), encoding: 'utf8', timeout: 600000 });
    if (r.status !== 0) rouges++;
    console.log((r.status !== 0 ? '✅' : '❌') + ' mutation ' + nom + (r.status !== 0 ? ' ⇒ rouge' : ' ⇒ RESTE VERT'));
  }
  console.log(`--prouve : ${rouges}/${M.length} mutations rouges`);
  if (rouges !== M.length) process.exitCode = 1;
}
