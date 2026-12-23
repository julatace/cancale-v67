// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — SIX DÉFAUTS DE REGISTRES DE L'EXTENSION (4 déc., ext. 5.530.0)
//  On EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs : fausse base à état, faux Vinted,
//  chrome.storage.local à état) et le vrai vrm-formulaire.js (dans un `vm`, page minimale).
//    R  Retirer partout : une réactivation Leboncoin REFUSÉE ou INCERTAINE garde la ligne du
//       registre « retirée » avec sa raison, aucun nouvel essai avant RP_REFUS_ATTENTE_MS, puis
//       un nouvel essai (avant : la ligne sortait du registre, l'annonce restait en pause pour toujours).
//    B  Baisse par règle (Vinted, Leboncoin, Vestiaire) : la dernière baisse d'une annonce compte même
//       quand plus de 400 commandes `cmd_prix_*` (autres sites, autres comptes) sont plus récentes
//       (avant : oubliée ⇒ rebaissée avant son délai).
//    J  REPUB_PAR_JOUR : une republication complète par le formulaire laisse UNE entrée dans le
//       compteur du jour (avant : deux ⇒ le plafond de 50 tombait à 25).
//    F  vrm-formulaire.js : la réponse rangée d'un essai PRÉCÉDENT n'est jamais relue pour le geste en
//       cours (avant : un vieux 400 disait « refusé » un brouillon peut-être créé).
//    A  Une baisse de la règle déjà déposée ne part plus si la règle a été éteinte ou changée.
//  La fausse base SERT LA VRAIE FORME des lectures `cmd_prix_*` : filtres `meta->>`, `order`, `limit`,
//  pages `Range` (le fond commun les ignore : sans elles, la fenêtre de 400 ne se verrait pas).
//  `--src chemin` : un autre background.js (le code d'AVANT, §6.1) ; `--form chemin` : un autre
//  vrm-formulaire.js ; `--prouve` : chaque correctif réaffaibli (mutation) doit rougir.
//  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
// (14 déc., ext-fix-baisse) les règles Leboncoin / Vestiaire ne déposent plus sans onglet du site ouvert : le banc les ouvre.
const ONGLETS_SITES = [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 8, url: 'https://www.leboncoin.fr/', status: 'complete' }, { id: 9, url: 'https://www.vestiairecollective.com/', status: 'complete' }];
const { faireFond, projette } = require('./_fond-vm.cjs');
const RACINE = path.join(__dirname, '..');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? path.resolve(process.argv[i + 1]) : null; };
const BG = arg('--src') || path.join(RACINE, 'vinted-sync-extension', 'background.js');
const FORM = arg('--form') || path.join(RACINE, 'vinted-sync-extension', 'vrm-formulaire.js');
const H = 3600000, J = 864e5, MN = 60000;
const MOI = '0d0d0d0d-0000-4000-8000-00000000000d';
const iso = (t) => new Date(t).toISOString();
const SECU = { plateformes: { vinted: { repos: { actif: false } }, vestiaire: { repos: { actif: false } }, leboncoin: { repos: { actif: false } } } };
const alea = (n) => Array.from({ length: n }, (_, i) => 'abcdefghijklmnopqrstuvwxyz0123456789'[(i * 7 + n) % 36]).join('');
const idCmd = (t, k) => 'cmd_prix_' + Math.floor(t).toString(36) + String(k).padStart(8, '0').slice(-8);

// ── La vraie forme des lectures `cmd_prix_*` (PostgREST) : filtres sur `meta->>` (texte), ordre, limite, pages.
function servirCmds(f) {
  const orig = f.ctx.fetch;
  const repJ = (status, body) => ({ ok: status >= 200 && status < 400, status, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body), clone() { return this; } });
  f.lectures = [];
  f.ctx.fetch = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url));
    if ((opts.method || 'GET').toUpperCase() !== 'GET' || !/\/rest\/v1\/app_data\?/.test(u) || !/[?&]id=like\.cmd_prix_/.test(u)) return orig(url, opts);
    f.lectures.push(u.replace(/^.*\/rest\/v1\//, ''));
    const txt = (v) => (v == null ? null : typeof v === 'object' ? JSON.stringify(v) : String(v));
    let rows = Object.entries(f.lignes).filter(([k]) => /^cmd_prix_/.test(k)).map(([id, data]) => ({ id, owner: MOI, data }));
    const re = /[?&]meta->>(\w+)=([^&]+)/g; let m;
    while ((m = re.exec(u))) {
      const k = m[1], c = m[2];
      rows = rows.filter((r) => {
        const v = txt(r.data[k]);
        if (/^eq\./.test(c)) return v === c.slice(3);
        if (/^gte\./.test(c)) return v != null && v >= c.slice(4);   // texte contre texte, comme Postgres sur `->>`
        if (/^like\./.test(c)) { const rx = require('./_like.cjs').likeRegex(c.slice(5)); return v != null && rx.test(v); }
        if (/^in\.\(/.test(c)) return v != null && c.slice(4, -1).split(',').includes(v);
        throw new Error('filtre non servi par le banc : ' + c);
      });
    }
    const ord = (/[?&]order=id\.(asc|desc)/.exec(u) || [])[1] || 'asc';
    rows.sort((a, b) => (ord === 'desc' ? b.id.localeCompare(a.id) : a.id.localeCompare(b.id)));
    const lim = Number((/[?&]limit=(\d+)/.exec(u) || [])[1]) || Infinity;
    const rg = /^(\d+)-(\d+)$/.exec(String((opts.headers && opts.headers.Range) || ''));
    rows = rg ? rows.slice(Number(rg[1]), Number(rg[2]) + 1) : rows.slice(0, Math.min(lim, 1000));   // une réponse : 1 000 lignes au plus (§4.5)
    const sel = (/[?&]select=([^&]+)/.exec(u) || [])[1] || '';
    return repJ(200, rows.map((r) => {
      if (sel === 'id,owner,data') return { id: r.id, owner: r.owner, data: JSON.parse(JSON.stringify(r.data)) };
      return projette({ id: r.id, data: r.data }, sel.replace(/meta->>/g, 'data->>'));
    }));
  };
  return f;
}
// 450 commandes d'AUTRES annonces (autres sites, autres comptes), toutes plus récentes que `apres`.
function bruit(lignes, apres) {
  const sites = ['vinted:7700', 'leboncoin:33000', 'vestiaire:5500'];
  for (let i = 0; i < 450; i++) {
    const t = apres + (i + 1) * 30 * MN;
    lignes[idCmd(t, i)] = { v: 1, site: sites[i % 3].split(':')[0], cle: sites[i % 3] + String(1000 + i), etat: 'fait', demandeLe: t, source: 'panneau', pour: MOI };
  }
}
const baisseFaite = (cle, uidRegle, t, site) => ({ v: 1, site, cle, etat: 'fait', demandeLe: t, source: 'regle', uidRegle, pour: MOI, regle: { pct: 10, jours: 30 } });

let ok = 0, ko = 0;
async function controles({ bg = BG, form = FORM } = {}) {
  const res = [];
  const dit = (c, m, d) => res.push({ ok: !!c, m, d: d == null ? '' : (typeof d === 'string' ? d : JSON.stringify(d).slice(0, 600)) });
  const essaie = async (nom, fn) => { try { await fn(); } catch (e) { dit(false, nom + ' a levé', String((e && e.stack) || e).slice(0, 400)); } };

  // ── R — RETIRER PARTOUT : une réactivation ratée ne sort plus du registre ──────────────────────────────
  await essaie('R', async () => {
    const LBC = 'aaaaaaaa-1111-4222-8333-444444444444', ID = '2600000017', K = 'leboncoin:' + ID;
    const monterR = (geste) => {
      const st = { vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'rt', expires_at: Date.now() + H, user_id: MOI, email: 'banc@exemple.fr' }, vrmCloisonne: true };
      const page = { modele: '/compte/part/mes-annonces', recherche: '' };
      st.vrmLbcUi = { pause: { etapes: [{ sig: { tag: 'button', attrs: { 'aria-label': 'Plus' } }, portee: 'ligne' }], page }, reprise: { etapes: [{ sig: { tag: 'button', attrs: { 'aria-label': 'Plus' } }, portee: 'ligne' }], page } };
      st.vrmLbcTransport = { 8: { source: 'prive', compte: 'lbc-account:' + LBC, at: Date.now() } };
      const onglets = [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 8, url: 'https://www.leboncoin.fr/compte/part/mes-annonces', status: 'complete' }];
      const lignes = {
        // Vente ailleurs ANNULÉE : liste COMPLÈTE sans l'annonce ⇒ VRM la réactive.
        main: { vrm_retirer_partout: { v: 1, at: Date.now() - MN, complet: true, items: [] }, vrm_securite_comptes: SECU },
        vrm_reglages_auto: { v: 1, at: Date.now(), par: 'extension', cles: { vrm_retirer_partout_reglage: { v: 1, leboncoin: true } } },
        lbc_listings: { items: { [ID]: { id: ID, subject: 'Paire de banc', status: 'active', account: 'lbc-account:' + LBC, pauseAt: iso(Date.now() - H) } } },
        vrm_retraits_partout: { v: 1, rev: 1, items: { [K]: { site: 'leboncoin', id: ID, num: '17', etat: 'retiree', voulu: true, compte: LBC, depuis: Date.now() - 2 * H, retireeLe: Date.now() - 2 * H } } },
      };
      const f = faireFond({ src: bg, lignes, store: st, onglets });
      const gestes = [];
      f.ctx.gesteLbcInterface = async (quoi, compte, url, ordre) => { gestes.push({ quoi, id: ordre && ordre.id }); return geste(quoi); };
      return { f, gestes };
    };
    const reg = (f) => ((f.lignes.vrm_retraits_partout || {}).items || {})[K];
    const tick = async (f) => { f.store.vrmRetirerProchain = {}; f.store.vrmSecu = { presence: { vinted: Date.now(), vestiaire: Date.now(), leboncoin: Date.now() } }; return f.ctx.retirerPartoutTick('banc'); };
    for (const [nom, geste, mot] of [
      ['refusée (le bouton appris n’est plus sur la page)', () => ({ rien: true, code: 'bouton-absent', raison: 'bouton absent' }), 'reprise-refuse'],
      ['incertaine (la page ne dit pas avoir envoyé)', () => ({ rep: null }), 'reprise-incertain'],
    ]) {
      let essai = 0;
      const { f, gestes } = monterR((q) => (++essai === 1 ? geste(q) : { rep: { ok: true, statut: 200, geste: true, confirme: true } }));
      await tick(f);
      const e1 = reg(f);
      dit(gestes.length === 1 && gestes[0].quoi === 'reprise' && e1 && e1.etat === 'retiree' && e1.voulu === true && String(e1.raison || '').startsWith(mot) && Number(e1.repriseRateeAt) > 0,
        `R1 réactivation ${nom} ⇒ la ligne reste « retirée » (voulu), avec sa raison`, { gestes, e1 });
      await tick(f);
      const e2 = reg(f);
      dit(gestes.length === 1 && e2 && e2.etat === 'retiree', `R2 … au passage suivant elle est TOUJOURS au registre, et rien ne repart avant 24 h (${nom})`, { gestes: gestes.length, e2 });
      if (e2) e2.repriseRateeAt = Date.now() - 25 * H;
      await tick(f);
      dit(gestes.length === 2 && gestes[1].quoi === 'reprise' && !reg(f), `R3 … 24 h plus tard, un nouvel essai part ; réussi ⇒ la ligne sort du registre (${nom})`, { gestes, e3: reg(f) });
    }
  });

  // ── B — BAISSE PAR RÈGLE : la dernière baisse est retrouvée au-delà des 400 commandes récentes ─────────
  const UID = '111', A1 = '91020001';
  const itemV = (id, prix, ageJ) => ({ id: Number(id), title: 'x', price: { amount: String(prix), currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false, created_at_ts: Math.floor((Date.now() - ageJ * J) / 1000) });
  const corpsV = (id, prix) => ({ item: { id: Number(id), title: 'Paire de banc', description: 'Très bon état', price: { amount: String(prix), currency_code: 'EUR' }, catalog_id: 1234, assigned_photos: [{ id: 501, orientation: 0 }] } });
  const monterV = ({ cmds = {}, regle = { actif: true, pct: 10, jours: 30 }, prix0 = 59 } = {}) => {
    const st = { vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'rt', expires_at: Date.now() + H, user_id: MOI, email: 'banc@exemple.fr' }, vrmCloisonne: true };
    const lignes = Object.assign({
      main: { vrm_securite_comptes: SECU, vinted_baisse_regle: { v: 1, comptes: regle ? { [UID]: regle } : {} }, vinted_annonce_numeros: { [A1]: { numero: '12', accountId: UID, min: '20' } } },
      [`harvest_${UID}_listings`]: { capturedAt: iso(Date.now() - 10 * MN), payload: { items: [itemV(A1, prix0, 60)] } },
      vrm_vinted_modele: { [A1]: { corps: JSON.stringify(corpsV(A1, prix0)), at: iso(Date.now()), uid: UID } },
      [`coffre_${UID}_${A1}`]: { id: A1, photos: ['a'] },
    }, cmds);
    const prix = { [A1]: prix0 };
    const vinted = (e) => {
      const m = /^\/api\/v2\/item_upload\/items\/(\d+)$/.exec(e.chemin);
      if (m && prix[m[1]] !== undefined) {
        if (e.methode === 'GET') return { status: 200, body: { item: { id: Number(m[1]), title: 'Paire de banc', description: 'Très bon état', price: { amount: String(prix[m[1]]), currency_code: 'EUR' }, photos: [{ id: 501 }] } } };
        if (e.methode === 'PUT') { try { prix[m[1]] = Number(JSON.parse(e.corps).item.price.amount); } catch (_) {} return { status: 200, body: {} }; }
      }
      return { status: 404, body: {} };
    };
    const f = servirCmds(faireFond({ src: bg, lignes, store: st, vinted, connecte: UID, comptes: [{ vinted_user_id: UID, login: 'compte_un', domain: 'www.vinted.fr', access_token: 'j1' }] }));
    f.prix = prix;
    return f;
  };
  const deposees = (f, cle) => Object.entries(f.lignes).filter(([k, d]) => /^cmd_prix_/.test(k) && d.cle === cle && d.etat === 'attente');
  await essaie('B-vinted', async () => {
    const t0 = Date.now() - 10 * J;   // baissée par la règle il y a 10 j (règle : 30 j)
    const cmds = { [idCmd(t0, 'a1')]: baisseFaite('vinted:' + A1, UID, t0, 'vinted') }; bruit(cmds, t0);
    const f = monterV({ cmds });
    const r = await f.ctx.regleBaisseTick('banc');
    dit(deposees(f, 'vinted:' + A1).length === 0 && r && r.raisons && r.raisons['trop-tot'] === 1,
      'B1 Vinted : baissée il y a 10 j (règle −10 % / 30 j), 450 commandes plus récentes ailleurs ⇒ AUCUNE nouvelle baisse (trop tôt)', { r });
    const t1 = Date.now() - 31 * J;
    const c2 = { [idCmd(t1, 'a1')]: baisseFaite('vinted:' + A1, UID, t1, 'vinted') }; bruit(c2, t1);
    const f2 = monterV({ cmds: c2 });
    const r2 = await f2.ctx.regleBaisseTick('banc');
    dit(deposees(f2, 'vinted:' + A1).length === 1, 'B1b … témoin : baissée il y a 31 j ⇒ la baisse suivante est déposée (le banc sait rougir)', { r2 });
  });
  await essaie('B-lbc', async () => {
    const LBC = 'cccccccc-1111-4222-8333-444444444444', ID = '2600000042', CLE = 'leboncoin:' + ID;
    const monterL = (cmds) => {
      const st = { vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'rt', expires_at: Date.now() + H, user_id: MOI, email: 'banc@exemple.fr' }, vrmCloisonne: true, vrmLbcCompte: { v: 2, id: 'lbc-account:' + LBC } };
      const lignes = Object.assign({
        main: { vrm_securite_comptes: SECU, vinted_baisse_regle: { v: 1, comptes: { ['lbc:' + LBC]: { actif: true, pct: 10, jours: 30 } } }, vrm_lbc_liens: { [ID]: '42' }, vinted_annonce_numeros: { 9101: { numero: '42', min: '20' } } },
        lbc_listings: { items: { [ID]: { id: ID, status: 'active', account: 'lbc-account:' + LBC, price: [59], publieeLe: iso(Date.now() - 60 * J) } } },
      }, cmds);
      return servirCmds(faireFond({ src: bg, lignes, store: st, onglets: ONGLETS_SITES }));
    };
    const t0 = Date.now() - 10 * J;
    const cmds = { [idCmd(t0, 'l1')]: baisseFaite(CLE, 'lbc:' + LBC, t0, 'leboncoin') }; bruit(cmds, t0);
    const f = monterL(cmds);
    const r = await f.ctx.regleBaisseLbcTick('banc');
    dit(deposees(f, CLE).length === 0 && r && r.raisons && r.raisons['trop-tot'] === 1, 'B2 Leboncoin : baissée il y a 10 j (règle 30 j), 450 commandes plus récentes ailleurs ⇒ AUCUNE nouvelle baisse', { r });
    const t1 = Date.now() - 31 * J;
    const c2 = { [idCmd(t1, 'l1')]: baisseFaite(CLE, 'lbc:' + LBC, t1, 'leboncoin') }; bruit(c2, t1);
    const f2 = monterL(c2);
    const r2 = await f2.ctx.regleBaisseLbcTick('banc');
    dit(deposees(f2, CLE).length === 1, 'B2b … témoin : baissée il y a 31 j ⇒ la suivante est déposée', { r2 });
  });
  await essaie('B-vc', async () => {
    const CPT = '77665544', ART = '4410001', CLE = 'vestiaire:' + ART;
    const monterVc = (cmds) => {
      const st = { vrmSession: { access_token: 'jeton.vrm.banc', refresh_token: 'rt', expires_at: Date.now() + H, user_id: MOI, email: 'banc@exemple.fr' }, vrmCloisonne: true,
        vrmVcRecettePrix: { recette: { methode: 'PATCH', hote: 'apiv2.vestiairecollective.com', rejouable: true, modele: '/products/{produit}', fixes: [[['price', 'cents'], '{prixCents}', 'number']], entetes: [] }, at: iso(Date.now()) } };
      const lignes = Object.assign({
        main: { vrm_securite_comptes: SECU, vinted_baisse_regle: { v: 1, comptes: { ['vc:' + CPT]: { actif: true, pct: 10, jours: 30 } } }, vrm_articles_sites: { ['Vestiaire:' + ART]: { min: '100' } } },
        vc_listings: { items: { [ART]: { compte: CPT, statut: 'published', prix: { valeur: 249, devise: 'EUR', cle: 'product.price.cents' }, misEnLigne: iso(Date.now() - 60 * J) } }, liens: {} },
      }, cmds);
      return servirCmds(faireFond({ src: bg, lignes, store: st, onglets: ONGLETS_SITES }));
    };
    const t0 = Date.now() - 10 * J;
    const cmds = { [idCmd(t0, 'v1')]: baisseFaite(CLE, 'vc:' + CPT, t0, 'vestiaire') }; bruit(cmds, t0);
    const f = monterVc(cmds);
    const r = await f.ctx.regleBaisseVcTick('banc');
    dit(deposees(f, CLE).length === 0 && r && r.raisons && r.raisons['trop-tot'] === 1, 'B3 Vestiaire : baissée il y a 10 j (règle 30 j), 450 commandes plus récentes ailleurs ⇒ AUCUNE nouvelle baisse', { r });
    const t1 = Date.now() - 31 * J;
    const c2 = { [idCmd(t1, 'v1')]: baisseFaite(CLE, 'vc:' + CPT, t1, 'vestiaire') }; bruit(c2, t1);
    const f2 = monterVc(c2);
    const r2 = await f2.ctx.regleBaisseVcTick('banc');
    dit(deposees(f2, CLE).length === 1, 'B3b … témoin : baissée il y a 31 j ⇒ la suivante est déposée', { r2 });
  });
  await essaie('B-attente', async () => {
    // Une baisse encore EN ATTENTE, déposée il y a 40 j (jamais partie, jamais expirée faute de passage) : jamais une deuxième.
    const t0 = Date.now() - 40 * J;
    const cmds = { [idCmd(t0, 'a2')]: Object.assign(baisseFaite('vinted:' + A1, UID, t0, 'vinted'), { etat: 'attente' }) }; bruit(cmds, t0);
    const f = monterV({ cmds });
    await f.ctx.regleBaisseTick('banc');
    dit(deposees(f, 'vinted:' + A1).length === 1, 'B4 une baisse encore en attente, ancienne et loin derrière 450 commandes, est vue : jamais deux', { n: deposees(f, 'vinted:' + A1).length });
    const fr = monterV({ cmds });
    const sb = fr.ctx.sbGetTout; fr.ctx.sbGetTout = async (q) => (/cmd_prix_/.test(q) ? null : sb(q));
    const rr = await fr.ctx.regleBaisseTick('banc');
    dit(rr && rr.lu === false && deposees(fr, 'vinted:' + A1).length === 1, 'B5 lecture des commandes ratée ⇒ « pas su », rien n’est déposé', rr);
  });

  // ── A — une baisse de la règle déjà déposée ne part plus si la règle a été éteinte ou changée ─────────
  await essaie('A', async () => {
    const t = Date.now() - 5 * MN;
    const cmd = (o = {}) => ({ v: 1, site: 'vinted', args: { uid: UID, id: A1, prix: 53, prixAvant: 59 }, confirme: true, pour: MOI, demandeLe: t, expire: t + 24 * H, etat: 'attente', reports: 0, cle: 'vinted:' + A1, prix: 53, prixAvant: 59, num: '12', source: 'regle', uidRegle: UID, regle: { pct: 10, jours: 30 }, pasAvant: 0, ...o });
    const ID = idCmd(t, 'x1');
    const cas = [
      ['éteinte', { actif: false, pct: 10, jours: 30 }, false],
      ['retirée de ce compte', null, false],
      ['changée (−5 % au lieu de −10 %)', { actif: true, pct: 5, jours: 30 }, false],
      ['toujours la même (témoin)', { actif: true, pct: 10, jours: 30 }, true],
    ];
    for (const [nom, regle, part] of cas) {
      const f = monterV({ cmds: { [ID]: cmd() }, regle });
      // Le fond lit `owner` des lignes de commande : la fausse base le rend par `servirCmds`.
      await f.ctx.prixAttenteTick('banc');
      const puts = f.j.vinted.filter((v) => v.methode === 'PUT').length;
      const d = f.lignes[ID] || {};
      if (part) dit(puts === 1 && f.prix[A1] === 53 && d.etat === 'fait', `A4 règle ${nom} ⇒ la baisse part (59 → 53 €)`, { puts, etat: d.etat, code: d.code });
      else dit(puts === 0 && f.prix[A1] === 59 && d.etat === 'annulee' && d.code === 'regle-changee', `A${cas.findIndex((c) => c[0] === nom) + 1} règle ${nom} depuis le dépôt ⇒ RIEN ne part, la commande est annulée et le dit`, { puts, etat: d.etat, code: d.code });
    }
    const f = monterV({ cmds: { [ID]: cmd() } });
    const lm = f.ctx.lireMain; f.ctx.lireMain = async (cles) => (Array.isArray(cles) && cles.length === 1 && cles[0] === 'vinted_baisse_regle' ? null : lm(cles));
    await f.ctx.prixAttenteTick('banc');
    dit(f.j.vinted.filter((v) => v.methode === 'PUT').length === 0 && (f.lignes[ID] || {}).etat === 'attente', 'A5 règle illisible (« pas su ») ⇒ rien ne part, la commande attend', { etat: (f.lignes[ID] || {}).etat });
  });

  // ── J — REPUB_PAR_JOUR : une entrée par paire republiée ─────────────────────────────────────────────
  await essaie('J', async () => {
    const MODELE = JSON.stringify({ item: { id: 9101, title: 'Basket test 42', description: 'Très bon état, boîte', price: '60.0', currency: 'EUR', catalog_id: 1234, brand_id: 53, color_ids: [1], item_attributes: [{ code: 'size', ids: [56] }, { code: 'condition', ids: [2] }], package_size_id: 1, assigned_photos: [{ id: 1 }] } });
    const PHOTOS = ['https://images1.vinted.net/t/01_0121e_testAAAA0001/f800/1.jpeg', 'https://images1.vinted.net/t/02_02248_testBBBB0002/f800/2.jpeg'];
    const v = { ancienne: 'en-ligne', brouillon: 'brouillon', nPhotos: 500 };
    const lignes = { main: { capturedAt: iso(Date.now()), vinted_annonce_numeros: { '9101': { numero: '41' } } }, vinted_item_details: {}, vrm_vinted_modele: { '9101': { corps: MODELE, at: iso(Date.now()), uid: '111' } },
      coffre_111_9101: { id: '9101', uid: '111', title: 'Basket test 42', price: 60, desc: 'Très bon état, boîte', photos: PHOTOS } };
    const f = faireFond({ src: bg, lignes, connecte: '111', store: {}, cdn: () => ({ status: 200 }), vinted: (e) => {
      if (e.methode === 'GET' && /\/item_upload\/(colors)$/.test(e.chemin)) return { status: 404, body: {} };
      if (e.methode === 'POST' && /\/item_upload\/attributes$/.test(e.chemin)) return { status: 404, body: {} };
      if (e.methode === 'GET' && /\/api\/v2\/item_upload\/items\/9101$/.test(e.chemin)) return v.ancienne === 'en-ligne' ? { status: 200, body: { item: { id: 9101, is_draft: false } } } : { status: 404, body: {} };
      if (e.methode === 'GET' && /\/api\/v2\/item_upload\/items\/88001$/.test(e.chemin)) return { status: 200, body: { item: { id: 88001, is_draft: v.brouillon !== 'en-ligne', photos: [{ id: 701 }, { id: 702 }] } } };
      if (e.methode === 'POST' && /\/api\/v2\/photos$/.test(e.chemin)) return { status: 200, body: { id: ++v.nPhotos } };
      if (e.methode === 'POST' && /\/api\/v2\/item_upload\/drafts\/?$/.test(e.chemin)) return { status: 200, body: { draft: { id: 88001 } } };
      if (e.methode === 'POST' && /\/api\/v2\/item_upload\/drafts\/\d+\/completion$/.test(e.chemin)) { v.brouillon = 'en-ligne'; return { status: 200, body: { item: { id: 88001 } } }; }
      if (e.methode === 'POST' && /\/api\/v2\/items\/9101\/delete$/.test(e.chemin)) { v.ancienne = 'partie'; return { status: 200, body: {} }; }
      return { status: 404, body: {} };
    } });
    const r = await f.ctx.recreerVinted({ cmd: 'recreerVinted', uid: '111', id: '9101', num: '41', prix: 54, titre: 'Basket test 42', viaBrouillon: true, differer: true, confirme: true }).catch((e) => ({ erreur: String(e && e.message) }));
    const loc = ((f.store.vrmRepubJour || {})['111'] || []).length;
    const base = Object.values(f.lignes).filter((d) => d && d.versBrouillon && d.versBrouillon.supprimeLe).length;
    dit(r && r.etape === 'fait' && v.ancienne === 'partie' && v.brouillon === 'en-ligne', 'J0 la republication complète par le formulaire est faite (coffre → brouillon → suppression → mise en ligne)', { etape: r && r.etape, raison: r && (r.raison || r.erreur) });
    dit(loc === 1 && base === 1, 'J1 UNE paire republiée = UNE entrée dans le compteur du jour (comme la base : un `supprimeLe`) — le plafond reste celui du compte (30 par défaut depuis le 23 déc.)', { local: loc, base });
    // 23 déc. (Julien : « 30 par défaut ») : REPUB_PAR_JOUR = 30 sans réglage (audit-pays-repub juge la cadence jusqu'à 50).
    f.store.vrmRepubJour = { '111': Array.from({ length: 29 }, (_, i) => Date.now() - (i + 1) * MN) };
    dit((await f.ctx.gardeJourRepub('111')) === null, 'J2 29 paires republiées ces 24 h ⇒ la 30e passe encore (REPUB_PAR_JOUR = 30 par défaut)', null);
  });

  // ── F — vrm-formulaire.js : jamais la réponse d'un essai précédent ───────────────────────────────────
  await essaie('F', async () => {
    const SRC = fs.readFileSync(form, 'utf8');
    const page = (reponse) => {
      const ss = new Map();
      let surClic = null;
      const btn = { isConnected: true, offsetParent: {}, getClientRects: () => [1], closest: () => null, getAttribute: () => null, scrollIntoView() {}, click() { if (surClic) surClic(); } };
      const ctx = {
        console: { log() {}, warn() {}, error() {} }, URL, Date, Math, JSON, Promise, Error, RegExp, String, Number, Array, Object, Map, Set, WeakMap,
        setTimeout: (fn, ms) => setTimeout(fn, Math.min(ms || 0, 20)), clearTimeout, setInterval: (fn, ms) => setInterval(fn, Math.min(ms || 0, 20)), clearInterval,
        location: new URL('https://www.vinted.fr/items/new'), innerHeight: 800, innerWidth: 1200,
        sessionStorage: { getItem: (k) => (ss.has(k) ? ss.get(k) : null), setItem: (k, v) => ss.set(k, String(v)), removeItem: (k) => ss.delete(k) },
        document: { querySelectorAll: () => [], querySelector: (s) => (/upload-form-save-draft-button|upload-form-save-button/.test(String(s)) ? btn : null) },
        fetch: async (u, init) => { const r = reponse(String(u), init); return { status: r.status, headers: { get: () => null }, clone() { return this; }, text: async () => JSON.stringify(r.body) }; },
      };
      ctx.globalThis = ctx; ctx.self = ctx; ctx.window = ctx;
      vm.createContext(ctx);
      vm.runInContext(SRC, ctx, { filename: 'vrm-formulaire.js' });
      return { ctx, ss, clicAlors: (fn) => { surClic = fn; } };
    };
    // F1 — brouillon : un ancien 400 rangé ; le nouveau « Sauvegarder » part sans réponse lue ⇒ relu : « pas su », jamais 400.
    { const p = page(() => ({ status: 200, body: {} }));
      p.ss.set('vrm_form_b9101', JSON.stringify({ status: 400, ok: false, json: { code: 0 } }));
      const r = await p.ctx.__vrmFormulaire('brouillon', { cle: 'b9101' });
      const re = await p.ctx.__vrmFormulaire('reponse', { cle: 'b9101' });
      dit(r && r.code === 'sans-reponse' && re && re.ok === false && re.code === 'sans-reponse', 'F1 brouillon sans réponse lue : la relecture dit « pas su », jamais le 400 d’un essai précédent', { r, re }); }
    // F2 — mise en ligne : un ancien 400 rangé ; l'essai de « Reprendre » sans réponse ⇒ « pas su ».
    { const p = page(() => ({ status: 200, body: {} }));
      p.ss.set('vrm_form_p88001', JSON.stringify({ status: 400, ok: false }));
      const r = await p.ctx.__vrmFormulaire('publier', { draftId: '88001', cle: 'p88001' });
      const re = await p.ctx.__vrmFormulaire('reponse', { cle: 'p88001' });
      dit(r && r.code === 'sans-reponse' && re && re.code === 'sans-reponse', 'F2 mise en ligne sans réponse lue : jamais le refus d’un essai précédent', { r, re }); }
    // F3 — témoin : la réponse de CE geste est bien rangée et relue (200 après un ancien 400).
    { const p = page(() => ({ status: 200, body: { draft: { id: 88002 } } }));
      p.ss.set('vrm_form_b9101', JSON.stringify({ status: 400, ok: false }));
      p.clicAlors(() => { p.ctx.fetch('/api/v2/item_upload/drafts', { method: 'POST', body: '{"draft":{}}' }); });
      const r = await p.ctx.__vrmFormulaire('brouillon', { cle: 'b9101' });
      const re = await p.ctx.__vrmFormulaire('reponse', { cle: 'b9101' });
      dit(r && r.ok === true && r.rep && r.rep.status === 200 && re && re.ok === true && re.rep.status === 200, 'F3 la réponse de CE geste est rangée et relue (200), à la place de l’ancienne', { r: r && { ok: r.ok, s: r.rep && r.rep.status }, re: re && re.rep && re.rep.status }); }
  });
  return res;
}

(async () => {
  const res = await controles();
  for (const r of res) console.log(`${r.ok ? '✅' : '❌'} ${r.m}${r.ok ? '' : ' — ' + r.d}`);
  ok = res.filter((r) => r.ok).length; ko = res.length - ok;
  let mutKo = 0;
  if (process.argv.includes('--prouve')) {
    const bg = fs.readFileSync(BG, 'utf8'), fm = fs.readFileSync(FORM, 'utf8');
    const remplace = (t, a, b) => { if (!t.includes(a)) throw new Error('mutation introuvable : ' + a.slice(0, 80)); return t.split(a).join(b); };
    const MUT = [
      ['R : réactivation ratée effacée (ancienne règle)', 'bg', (t) => remplace(t, "if (quoi === 'reprise' && maj && maj.etat) {", "if (quoi === 'reprise' && maj && maj.etat && maj.etat !== 'refuse' && maj.etat !== 'incertain') {")],
      ['R : nouvel essai tout de suite', 'bg', (t) => remplace(t, "if (Number(r.repriseRateeAt) > 0 && t - Number(r.repriseRateeAt) < RP_REFUS_ATTENTE_MS) continue;", '')],
      ['R : jamais de nouvel essai', 'bg', (t) => remplace(t, "if (Number(r.repriseRateeAt) > 0 && t - Number(r.repriseRateeAt) < RP_REFUS_ATTENTE_MS) continue;", 'if (Number(r.repriseRateeAt) > 0) continue;')],
      ['B : fenêtre de 400 rétablie', 'bg', (t) => remplace(t, "const recentes = await sbGetTout(`${base}&meta->>demandeLe=gte.${depuis}&order=id.desc`);", "const recentes = await sbGet(`app_data?id=like.cmd_prix_*&select=id,cle:meta->>cle,etat:meta->>etat,demandeLe:meta->>demandeLe,source:meta->>source,uidRegle:meta->>uidRegle&order=id.desc&limit=400`);")],
      ['B : en attente anciennes oubliées', 'bg', (t) => remplace(t, "const ouvertes = await sbGetTout(`${base}&meta->>etat=in.(attente,pris)&order=id.desc`);", 'const ouvertes = [];')],
      ['J : compté deux fois', 'bg', (t) => remplace(t, 'if (j.compterJour === true) await noterRepubJour(uid);', 'await noterRepubJour(uid);')],
      ['F : réponse précédente gardée', 'form', (t) => remplace(t, "try { if (cle) sessionStorage.removeItem('vrm_form_' + cle); } catch (_) {}", '')],
      ['A : règle pas relue', 'bg', (t) => remplace(t, "if (x.d.source === 'regle' && x.d.regle && x.d.regle.pct != null) {", 'if (false) {')],
      ['A : réglage changé accepté', 'bg', (t) => remplace(t, 'if (!rr || rr.pct !== Number(x.d.regle.pct) || rr.jours !== Number(x.d.regle.jours)) {', 'if (!rr) {')],
    ];
    for (const [nom, cible, fn] of MUT) {
      let rouge = false;
      try {
        const p = path.join(os.tmpdir(), `registres-mut-${process.pid}-${cible}.js`);
        fs.writeFileSync(p, fn(cible === 'bg' ? bg : fm));
        const r2 = await controles(cible === 'bg' ? { bg: p } : { form: p });
        fs.rmSync(p, { force: true });
        rouge = r2.some((x) => !x.ok);
      } catch (e) { console.log('   ' + String(e.message)); rouge = false; }
      console.log(`${rouge ? '✅' : '❌'} mutation « ${nom} » ${rouge ? 'rougit' : 'NE ROUGIT PAS'}`);
      if (!rouge) mutKo++;
    }
  }
  console.log(ko || mutKo ? `❌ ${ko} contrôle(s) rouge(s), ${mutKo} mutation(s) qui ne rougissent pas` : `✅ registres de l'extension : ${ok} contrôles verts`);
  process.exit(ko || mutKo ? 1 : 0);
})();
