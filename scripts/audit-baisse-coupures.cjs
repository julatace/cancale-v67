// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LES BAISSES AUTOMATIQUES QUI SE TAISAIENT (14 déc., ext-fix-baisse) — EXÉCUTÉ
//    node scripts/audit-baisse-coupures.cjs            les contrôles
//    node scripts/audit-baisse-coupures.cjs --prouve   + chaque mutation doit rougir, + le code d'origin/main (§6.1)
//    node scripts/audit-baisse-coupures.cjs --src f    le background.js d'un autre arbre
//
//  Le VRAI `background.js` dans un vm (scripts/_fond-vm.cjs), une base à état qui garde le PROPRIÉTAIRE des lignes
//  `cmd_prix_*` (projection, `meta->>etat=eq.`/`in.()`, `meta->>cle=eq.`, écriture conditionnelle), un faux Vinted qui
//  compte chaque requête. Les constats (audit des automatismes du 14 déc.) :
//   A  une baisse « prise » puis coupée (worker tué, Chrome fermé) restait « pris » À VIE : l'annonce n'était plus
//      jamais baissée. ⇒ tranchée par le prix RANGÉ relu après la prise, sans JAMAIS rejouer l'écriture ; un « pris »
//      de plus de 6 h ne bloque plus une nouvelle baisse ;
//   B  la règle Vinted exigeait un « format appris » que le chemin par défaut (requêtes de la page, 5.569) n'utilise plus :
//      la plupart des annonces étaient sautées sans rien dire. ⇒ exigé seulement pour le formulaire, lu projeté ; le
//      bilan du passage (dues, raisons) rangé par compte ;
//   C  (eBay : scripts/audit-ebay-automatismes.cjs, C3) ;
//   D  une baisse jamais partie (périmée, annulée, coupée) relançait le compteur de jours ; Leboncoin et Vestiaire
//      déposaient sans onglet ouvert (la commande périmait 24 h plus tard). ⇒ seules les baisses qui ont pu changer le
//      prix comptent, les autres bloquent 24 h ; pas d'onglet du site ⇒ rien n'est déposé ;
//   E  la règle Leboncoin n'acceptait que le lien posé à la main : une annonce publiée par VRM ou portant « VRM-n° »
//      n'était jamais baissée. ⇒ les identités de l'app (`numeroLbcIdentite`), une seule sinon rien, jamais le titre ;
//      le prix mini de l'annonce (`vrm_articles_sites`) compte, dans la règle et la garde du prix ;
//   F  cycle de vie : l'étape « baisse » était marquée faite dès le dépôt ⇒ une baisse jamais partie était perdue.
//      ⇒ elle attend l'issue de SA commande : faite / incertaine ⇒ faite ; périmée, annulée, refusée ⇒ elle revient ;
//   G  une annonce Vinted dont la paire est vendue (prouvée) ailleurs continuait d'être baissée tant qu'elle n'était
//      pas masquée. ⇒ la liste « vendue ailleurs » fraîche de l'app l'écarte de la règle et du cycle de vie.
//  Aucune donnée réelle : tout est inventé (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const RACINE = path.join(__dirname, '..');
const { faireFond, cheminSource } = require('./_fond-vm.cjs');
const BG = cheminSource();
const H = 3600000, J = 864e5, M = 60000;
const MOI = '0b0b0b0b-0000-4000-8000-00000000000a';
const UID = '111', UID2 = '222';
const A1 = '91020001', A2 = '91020002', A3 = '91020003';
const iso = (t) => new Date(t).toISOString();
const lueAnnonce = (id, prix) => ({ item: { id: Number(id), title: 'Nike P-6000', description: 'Très bon état', price: { amount: String(prix), currency_code: 'EUR' }, photos: [{ id: 501 }] } });
const corpsAnnonce = (id, prix) => ({ item: { id: Number(id), title: 'Nike P-6000', description: 'Très bon état', price: { amount: String(prix), currency_code: 'EUR' }, catalog_id: 1234, assigned_photos: [{ id: 501, orientation: 0 }] } });
const misEnLigne = (joursAvant) => ({ photo: { url: 'https://images1.vinted.net/t/x.jpeg', high_resolution: { id: 'hr', timestamp: Math.floor((Date.now() - joursAvant * J) / 1000) } } });
const item = (id, prix, o = {}) => Object.assign({ id: Number(id), title: 'x', price: { amount: String(prix), currency_code: 'EUR' }, is_closed: false, is_hidden: false, is_draft: false }, misEnLigne(20), o);
const SECU = { plateformes: { vinted: { repos: { actif: false } }, leboncoin: { repos: { actif: false } }, vestiaire: { repos: { actif: false } } } };
const regle = (o = {}, cle = UID) => ({ v: 1, comptes: { [cle]: Object.assign({ actif: true, pct: 5, jours: 14 }, o) } });
const fiche = (num, o = {}) => Object.assign({ numero: num, accountId: UID }, o);

// Le fond, une base, un Vinted. `main` : les clés de la ligne main ; `items` : le dressing de UID ; `cmds` : lignes cmd_prix_*.
function monter({ src, main = {}, items = [], dressingAge = 10 * M, connecte = UID, store = {}, modeles = [], lignes: plus = {}, cmds = {}, onglets } = {}) {
  const st = store;
  st.vrmSession = { access_token: 'jeton.vrm.banc', refresh_token: 'rt', expires_at: Date.now() + H, user_id: MOI, email: 'banc@exemple.fr' };
  st.vrmCloisonne = true;
  const lignes = Object.assign({
    main: Object.assign({ vrm_securite_comptes: SECU }, main),
    [`harvest_${UID}_listings`]: { capturedAt: iso(Date.now() - dressingAge), payload: { items } },
    vrm_vinted_modele: Object.fromEntries(modeles.map((id) => [id, { corps: JSON.stringify(corpsAnnonce(id, 59)), at: iso(Date.now()), uid: UID }])),
  }, plus);
  for (const id of [A1, A2, A3]) lignes[`coffre_${UID}_${id}`] = { id, photos: ['a'] };
  const prix = Object.fromEntries(items.map((x) => [String(x.id), Number(x.price.amount)]));
  const vinted = (e) => {
    const m = /^\/api\/v2\/item_upload\/items\/(\d+)$/.exec(e.chemin);
    if (m) {
      if (prix[m[1]] === undefined) return { status: 404, body: {} };
      if (e.methode === 'GET') return { status: 200, body: lueAnnonce(m[1], prix[m[1]]) };
      if (e.methode === 'PUT') { try { prix[m[1]] = Number(JSON.parse(e.corps).item.price.amount); } catch (_) {} return { status: 200, body: {} }; }
    }
    return { status: 404, body: {} };
  };
  const comptes = [{ vinted_user_id: UID, login: 'compte_un', domain: 'www.vinted.fr', access_token: 'j1' }, { vinted_user_id: UID2, login: 'compte_deux', domain: 'www.vinted.fr', access_token: 'j2' }];
  const f = faireFond({ src, lignes, store: st, vinted, connecte, comptes, ...(onglets ? { onglets } : {}) });
  f.ctx.activeAccountId = async () => connecte;
  f.ctx.activeUidForDomain = async () => connecte;
  const table = {};
  for (const [id, data] of Object.entries(cmds)) table[id] = { id, owner: MOI, data: JSON.parse(JSON.stringify(data)) };
  const orig = f.ctx.fetch;
  const repJ = (status, body) => ({ ok: status >= 200 && status < 400, status, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) });
  const ecritures = [];
  f.ctx.fetch = async (url, opts = {}) => {
    const u = decodeURIComponent(String(url));
    const meth = (opts.method || 'GET').toUpperCase();
    if (/\/rest\/v1\/app_data/.test(u) && meth === 'POST') {
      let rows = []; try { rows = JSON.parse(opts.body || '[]'); } catch (_) {}
      const cs = (Array.isArray(rows) ? rows : []).filter((r) => r && /^cmd_prix_/.test(String(r.id)));
      if (cs.length) { for (const r of cs) { table[r.id] = { id: r.id, owner: r.owner || MOI, data: JSON.parse(JSON.stringify(r.data)) }; ecritures.push({ id: r.id, etat: r.data.etat }); } return repJ(201, ''); }
    }
    if (/\/rest\/v1\/app_data\?/.test(u) && /[?&]id=(?:eq\.|like\.|in\.\()cmd_prix_/.test(u)) {
      const eq = /[?&]id=eq\.([^&]+)/.exec(u), like = /[?&]id=like\.cmd_prix_/.test(u);
      if (meth === 'GET') {
        const inn = /[?&]id=in\.\(([^)]*)\)/.exec(u);
        let rows = like ? Object.values(table) : inn ? inn[1].split(',').map((k) => table[k]).filter(Boolean) : (eq && table[eq[1]] ? [table[eq[1]]] : []);
        const fe = /meta->>etat=eq\.([a-z-]+)/.exec(u), fin = /meta->>etat=in\.\(([^)]*)\)/.exec(u), fc = /meta->>cle=eq\.([^&]+)/.exec(u), fl = /meta->>cle=like\.([a-z]+):\*/.exec(u), fd = /meta->>demandeLe=gte\.(\d+)/.exec(u);
        if (fe) rows = rows.filter((r) => r.data.etat === fe[1]);
        if (fin) { const ks = fin[1].split(','); rows = rows.filter((r) => ks.includes(r.data.etat)); }
        if (fc) rows = rows.filter((r) => r.data.cle === fc[1]);
        if (fl) rows = rows.filter((r) => String(r.data.cle || '').startsWith(fl[1] + ':'));
        if (fd) rows = rows.filter((r) => String(r.data.demandeLe) >= fd[1]);
        rows.sort((a, b) => a.id.localeCompare(b.id));
        const sel = (/[?&]select=([^&]+)/.exec(u) || [])[1] || '';
        return repJ(200, rows.map((r) => {
          if (/^id,owner,data$/.test(sel)) return { id: r.id, owner: r.owner, data: JSON.parse(JSON.stringify(r.data)) };
          const o = {};
          for (const ch of sel.split(',')) { const mm = /^(?:(\w+):)?(?:meta->>|data->>)?(\w+)$/.exec(ch); if (!mm) continue; const k = mm[2]; o[mm[1] || k] = k === 'id' ? r.id : (r.data[k] == null ? null : String(r.data[k])); }
          return o;
        }));
      }
      if (meth === 'PATCH') {
        const own = (/[?&]owner=eq\.([^&]+)/.exec(u) || [])[1], cond = (/meta->>etat=eq\.([^&]+)/.exec(u) || [])[1];
        const r = eq && table[eq[1]];
        let corps = {}; try { corps = JSON.parse(opts.body || '{}'); } catch (_) {}
        if (!r || (own && r.owner !== own) || (cond && r.data.etat !== cond)) return repJ(200, []);
        r.data = corps.data; ecritures.push({ id: r.id, etat: r.data.etat }); return repJ(200, [{ id: r.id }]);
      }
    }
    return orig(url, opts);
  };
  return Object.assign(f, { table, prix, lignes, ecritures });
}
// Une ligne cmd_prix_* Vinted (59 → 56) dans l'état voulu.
const cmdVinted = (o = {}) => Object.assign({ v: 1, site: 'vinted', args: { uid: UID, id: A1, prix: 56, prixAvant: 59 }, confirme: true, pour: MOI, demandeLe: Date.now() - H - 5 * M, expire: Date.now() - H - 5 * M + J,
  etat: 'pris', prisLe: Date.now() - H, reports: 0, cle: 'vinted:' + A1, prix: 56, prixAvant: 59, num: '134', source: 'regle', uidRegle: UID, regle: { pct: 5, jours: 14 } }, o);
const ID_PRIS = 'cmd_prix_mpris0001abcdefgh';
const deposees = (f) => Object.values(f.table).filter((r) => r.data.etat === 'attente' && r.id !== ID_PRIS);
const ecrituresSite = (f) => f.j.vinted.filter((v) => v.methode !== 'GET');

async function controles({ bg }) {
  const res = [];
  const dit = (ok, m, d) => res.push({ ok: !!ok, m, d: d == null ? '' : (typeof d === 'string' ? d : JSON.stringify(d)) });
  const essaie = async (m, fn) => { try { await fn(); } catch (e) { dit(false, m + ' — a levé', String(e && e.stack).slice(0, 300)); } };
  const src = bg;
  const tickP = async (f) => f.ctx.prixAttenteTick('banc');
  const tickR = async (f) => f.ctx.regleBaisseTick('banc');

  // ══ A : LA PRISE COUPÉE ══
  const baseA = (o = {}) => ({ src, main: { vinted_baisse_regle: regle(), vinted_annonce_numeros: { [A1]: fiche('134', { min: '50' }) } }, items: o.items || [item(A1, 59)], dressingAge: o.dressingAge == null ? 10 * M : o.dressingAge,
    modeles: [A1], cmds: { [ID_PRIS]: cmdVinted(o.cmd || {}) }, store: Object.assign({ vrmPrixAttVus: { [ID_PRIS]: { at: Date.now() - H } } }, o.store || {}) });
  await essaie('A1', async () => {
    const f = monter(baseA());
    const r = await tickP(f);
    const d = f.table[ID_PRIS].data;
    dit(d.etat === 'refuse' && d.code === 'coupee' && d.prixVu === 59 && f.j.vinted.length === 0,
      'A1 prise coupée il y a 1 h, dressing relu APRÈS la prise au prix d’avant (59) ⇒ refusée « coupée, rien n’a changé », AUCUNE requête Vinted', { r, etat: d.etat, code: d.code, req: f.j.vinted.length });
  });
  await essaie('A2', async () => {
    const f = monter(baseA({ items: [item(A1, 56)] }));
    await tickP(f);
    const d = f.table[ID_PRIS].data;
    dit(d.etat === 'fait' && d.prixVu === 56 && ecrituresSite(f).length === 0, 'A2 … dressing relu au prix VOULU (56) ⇒ « fait » (relu), aucune écriture vers Vinted', { etat: d.etat, code: d.code });
  });
  await essaie('A3', async () => {
    const f = monter(baseA({ items: [item(A1, 52)] }));
    await tickP(f);
    const d = f.table[ID_PRIS].data;
    dit(d.etat === 'incertain' && d.prixVu === 52 && ecrituresSite(f).length === 0, 'A3 … ni l’ancien ni le nouveau prix (52) ⇒ « incertain », rien rejoué', { etat: d.etat, code: d.code });
  });
  await essaie('A4', async () => {
    const f = monter(baseA({ dressingAge: 2 * H }));
    await tickP(f);
    const f2 = monter(baseA({ cmd: { prisLe: Date.now() - 10 * M }, dressingAge: M }));
    await tickP(f2);
    dit(f.table[ID_PRIS].data.etat === 'pris' && f2.table[ID_PRIS].data.etat === 'pris' && f.j.vinted.length === 0 && f2.j.vinted.length === 0,
      'A4 dressing pas relu depuis la prise, ou prise de 10 min (peut-être encore en vol) ⇒ la ligne attend, rien n’est tranché ni envoyé', [f.table[ID_PRIS].data.etat, f2.table[ID_PRIS].data.etat]);
  });
  await essaie('A5', async () => {
    const f = monter(baseA({ dressingAge: 30 * H, cmd: { prisLe: Date.now() - 25 * H, demandeLe: Date.now() - 26 * H } }));
    await tickP(f);
    const d = f.table[ID_PRIS].data;
    dit(d.etat === 'incertain' && /coupee/.test(d.code) && f.j.vinted.length === 0, 'A5 prise coupée depuis 25 h, jamais relue ⇒ « incertain » (vérifie-le), jamais un « pris » à vie', { etat: d.etat, code: d.code });
  });
  await essaie('A6', async () => {
    const autre = monter(Object.assign(baseA(), { cmds: {} }));
    autre.table[ID_PRIS] = { id: ID_PRIS, owner: 'ffffffff-0000-4000-8000-00000000000f', data: cmdVinted({ pour: 'ffffffff-0000-4000-8000-00000000000f' }) };
    const ra = await tickP(autre);
    const v = ((autre.store.vrmPrixAttVus || {})[ID_PRIS]) || {};
    dit(autre.table[ID_PRIS].data.etat === 'pris' && !v.d && autre.j.vinted.length === 0 && !JSON.stringify((ra && ra.issues) || []).includes('coupee'), 'A6 la ligne prise d’un AUTRE vendeur n’est jamais touchée (aucune issue préparée, rien lu chez Vinted)', v);
  });
  await essaie('A7', async () => {
    // La défense : une prise de 20 jours (ni tranchée ni tranchable) ne bloque plus la règle.
    const f = monter(Object.assign(baseA({ cmd: { prisLe: Date.now() - 20 * J, demandeLe: Date.now() - 20 * J } }), { modeles: [A1] }));
    const r = await tickR(f);
    const d = (deposees(f)[0] || {}).data || {};
    dit(deposees(f).length === 1 && d.args && d.args.prix === 56, 'A7 un « pris » de plus de 6 h ne bloque plus : la règle range une nouvelle baisse (le prix d’avant est relu au geste, jamais deux baisses)', r);
    const g = monter(Object.assign(baseA({ cmd: { prisLe: Date.now() - H, demandeLe: Date.now() - 20 * J } }), { modeles: [A1] }));
    await tickR(g);
    dit(deposees(g).length === 0, 'A8 … un « pris » d’1 h bloque toujours (jamais deux baisses en même temps)');
  });
  await essaie('A9', async () => {
    const LBC = '3123456789', VC = '45678901';
    const cl = cmdVinted({ site: 'leboncoin', args: { id: LBC, prix: 56, prixAvant: 59 }, cle: 'leboncoin:' + LBC, uidRegle: 'lbc:x' });
    const cv = cmdVinted({ site: 'vestiaire', args: { id: VC, prix: 56, prixAvant: 59 }, cle: 'vestiaire:' + VC, uidRegle: 'vc:x' });
    const f = monter({ src, cmds: { cmd_prix_mpris0002abcdefgh: cl, cmd_prix_mpris0003abcdefgh: cv }, lignes: {
      lbc_listings: { items: { [LBC]: { id: LBC, price: [59], status: 'active', seenAt: iso(Date.now() - 5 * M) } } },
      vc_listings: { items: { [VC]: { prix: { valeur: 56, devise: 'EUR', cle: 'product.price.cents' }, statut: 'published', vuAt: iso(Date.now() - 5 * M) } }, liens: {} } } });
    await tickP(f);
    const dl = f.table.cmd_prix_mpris0002abcdefgh.data, dv = f.table.cmd_prix_mpris0003abcdefgh.data;
    dit(dl.etat === 'refuse' && dl.code === 'coupee' && dv.etat === 'fait' && f.j.vinted.length === 0, 'A9 Leboncoin et Vestiaire : la même reprise par « Mes annonces » rangée (Leboncoin au prix d’avant ⇒ coupée ; Vestiaire au prix voulu ⇒ fait)', [dl.etat, dl.code, dv.etat, dv.code]);
  });
  // ══ B : LA RÈGLE VINTED N'EXIGE LE FORMAT APPRIS QUE POUR LE FORMULAIRE ══
  const baseB = (o = {}) => ({ src, main: { vinted_baisse_regle: regle(), vinted_annonce_numeros: { [A1]: fiche('134', { min: '50' }) } }, items: [item(A1, 59)], modeles: o.modeles || [], store: o.store || {} });
  await essaie('B1', async () => {
    const f = monter(baseB({ store: { __modifRequetes: true } }));
    const r = await tickR(f);
    const d = (deposees(f)[0] || {}).data || {};
    dit(deposees(f).length === 1 && d.args && d.args.prix === 56 && f.j.vinted.length === 0, 'B1 chemin par défaut (requêtes de la page), annonce JAMAIS modifiée à la main (aucun format appris) ⇒ la baisse est rangée', r);
    const b = ((f.store.vrmRegleBaisseBilan || {})[UID]) || null;
    dit(!!b && b.dues === 1, 'B2 le bilan du passage est rangé pour le compte (`vrmRegleBaisseBilan` : dues, raisons)', b);
  });
  await essaie('B3', async () => {
    const f = monter(baseB({ store: { vrmModifChemin: 'interface' } }));
    const r = await tickR(f);
    const b = ((f.store.vrmRegleBaisseBilan || {})[UID]) || {};
    const g = monter(baseB({ store: { vrmModifChemin: 'interface' }, modeles: [A1] }));
    await tickR(g);
    dit(deposees(f).length === 0 && r.raisons && r.raisons.sansFormat === 1 && b.raisons && b.raisons.sansFormat === 1 && deposees(g).length === 1,
      'B3 chemin par le FORMULAIRE (réserve) : sans format appris ⇒ rien, et c’est DIT (sansFormat au bilan) ; format appris ⇒ rangée', { r, b });
  });
  // ══ D : UNE BAISSE JAMAIS PARTIE NE RELANCE PLUS LE COMPTEUR ; LEBONCOIN / VESTIAIRE NE DÉPOSENT PAS SANS ONGLET ══
  const ID_D = 'cmd_prix_mdddd0001abcdefgh';
  const baseD = (cmd) => ({ src, main: { vinted_baisse_regle: regle(), vinted_annonce_numeros: { [A1]: fiche('134', { min: '50' }) } }, items: [item(A1, 59)], modeles: [A1], cmds: cmd ? { [ID_D]: cmd } : {} });
  const fin = (etat, demandeLe, o = {}) => cmdVinted(Object.assign({ etat, demandeLe, expire: demandeLe + J, finiLe: demandeLe + H, prisLe: undefined }, o));
  const deposeesD = (f) => Object.values(f.table).filter((r) => r.data.etat === 'attente' && r.id !== ID_D);
  await essaie('D1', async () => {
    const f = monter(baseD(fin('expiree', Date.now() - 30 * H, { code: 'expiree' })));
    const r = await tickR(f);
    dit(deposeesD(f).length === 1, 'D1 une baisse PÉRIMÉE hier (jamais partie) ne relance pas les 14 j : l’annonce est due aujourd’hui ⇒ rangée', r);
  });
  await essaie('D2', async () => {
    const f = monter(baseD(fin('annulee', Date.now() - 2 * H, { code: 'regle-changee' })));
    const r = await tickR(f);
    const g = monter(baseD(fin('refuse', Date.now() - 2 * H, { code: 'coupee' })));
    await tickR(g);
    dit(deposeesD(f).length === 0 && deposeesD(g).length === 0 && r.raisons && r.raisons.reessai === 1, 'D2 annulée ou coupée il y a 2 h ⇒ pas de nouvel essai avant 24 h (et c’est dit : `reessai`)', r);
  });
  await essaie('D3', async () => {
    const f = monter(baseD(fin('fait', Date.now() - 3 * J)));
    const r = await tickR(f);
    const g = monter(baseD(fin('refuse', Date.now() - 3 * J, { code: 'prix-change' })));
    const rg = await tickR(g);
    const h = monter(baseD(fin('incertain', Date.now() - 3 * J, { code: 'ecart' })));
    await tickR(h);
    dit(deposeesD(f).length === 0 && deposeesD(g).length === 0 && deposeesD(h).length === 0 && r.raisons && r.raisons['trop-tot'] === 1 && rg.raisons && rg.raisons['trop-tot'] === 1,
      'D3 faite, incertaine, ou refusée parce que le prix avait changé il y a 3 j ⇒ les 14 j courent depuis elle (trop tôt)', [r, rg]);
  });
  const LBC = '3123456700';
  const monterLbc = (avecOnglet) => monter({ src, main: { vinted_baisse_regle: regle({ pct: 10, jours: 7 }, 'lbc:moi'), vrm_lbc_liens: { [LBC]: '12' }, vinted_annonce_numeros: { 4242: { numero: '12', accountId: UID, min: 60 } }, vinted_buyprice_by_num: {} },
    lignes: { lbc_listings: { items: { [LBC]: { id: LBC, subject: 'Paire', price: [100], status: 'active', account: 'lbc-account:moi', publieeLe: iso(Date.now() - 20 * J) } } } },
    store: { vrmLbcCompte: { v: 2, id: 'lbc-account:moi', name: 'Sophie' } },
    onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }].concat(avecOnglet ? [{ id: 8, url: 'https://www.leboncoin.fr/compte/', status: 'complete' }] : []) });
  await essaie('D4', async () => {
    const f = monterLbc(false);
    const r = await f.ctx.regleBaisseLbcTick('banc');
    const g = monterLbc(true);
    const rg = await g.ctx.regleBaisseLbcTick('banc');
    const dg = (deposees(g)[0] || {}).data || {};
    dit(deposees(f).length === 0 && r.saute === 'onglet' && deposees(g).length === 1 && dg.site === 'leboncoin' && dg.prix === 90,
      'D4 Leboncoin : aucun onglet leboncoin.fr ouvert ⇒ rien n’est déposé (elle périmerait) ; onglet ouvert ⇒ déposée (100 → 90)', [r, rg]);
  });
  await essaie('D5', async () => {
    const VC = '4410001';
    const monterVc = (avecOnglet) => monter({ src, main: { vinted_baisse_regle: regle({ pct: 10, jours: 7 }, 'vc:77665544'), vrm_articles_sites: { ['Vestiaire:' + VC]: { min: '100' } } },
      lignes: { vc_listings: { items: { [VC]: { compte: '77665544', statut: 'published', prix: { valeur: 249, devise: 'EUR', cle: 'product.price.cents' }, misEnLigne: iso(Date.now() - 20 * J) } }, liens: {} } },
      store: { vrmVcRecettePrix: { recette: { methode: 'PATCH', hote: 'apiv2.vestiairecollective.com', rejouable: true, modele: '/products/{produit}', fixes: [[['price', 'cents'], '{prixCents}', 'number']], entetes: [] }, at: iso(Date.now()) } },
      onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }].concat(avecOnglet ? [{ id: 9, url: 'https://www.vestiairecollective.com/', status: 'complete' }] : []) });
    const f = monterVc(false); const r = await f.ctx.regleBaisseVcTick('banc');
    const g = monterVc(true); await g.ctx.regleBaisseVcTick('banc');
    dit(deposees(f).length === 0 && r.saute === 'onglet' && deposees(g).length === 1, 'D5 Vestiaire : la même porte (sans onglet ⇒ rien ; onglet ouvert ⇒ déposée)', r);
  });
  // ══ E : RÈGLE LEBONCOIN — TOUTES LES IDENTITÉS DE L'APP, JAMAIS LE TITRE ══
  const LE = '3123456711';
  const monterE = ({ ad = {}, main = {}, publiees = null } = {}) => monter({ src,
    main: Object.assign({ vinted_baisse_regle: regle({ pct: 10, jours: 7 }, 'lbc:moi'), vinted_annonce_numeros: { 4242: { numero: '42', accountId: UID, min: 60 } }, vinted_buyprice_by_num: {} }, main),
    lignes: Object.assign({ lbc_listings: { items: { [LE]: Object.assign({ id: LE, subject: 'Paire', price: [100], status: 'active', account: 'lbc-account:moi', publieeLe: iso(Date.now() - 20 * J) }, ad) } } },
      publiees ? { lbc_publiees: { publiees } } : {}),
    store: { vrmLbcCompte: { v: 2, id: 'lbc-account:moi', name: 'Sophie' } },
    onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }, { id: 8, url: 'https://www.leboncoin.fr/compte/', status: 'complete' }] });
  const tickL = (f) => f.ctx.regleBaisseLbcTick('banc');
  const prixDepose = (f) => { const d = deposees(f)[0]; return d ? d.data.prix : null; };
  await essaie('E1', async () => {
    const f = monterE({ publiees: { [LE]: { numero: '42' } } }); const r = await tickL(f);
    const g = monterE({ ad: { customRef: 'VRM-42' } }); await tickL(g);
    dit(prixDepose(f) === 90 && prixDepose(g) === 90 && (deposees(f)[0] || {}).data.num === '42', 'E1 annonce PUBLIÉE par VRM (`lbc_publiees`) ou portant « VRM-42 », sans lien posé à la main ⇒ baissée (100 → 90, plancher de la fiche N°42)', r);
  });
  await essaie('E2', async () => {
    const f = monterE({ ad: { customRef: 'VRM-42' }, publiees: { [LE]: { numero: '43' } }, main: { vinted_annonce_numeros: { 4242: { numero: '42', min: 60 }, 4343: { numero: '43', min: 60 } } } }); const r = await tickL(f);
    const g = monterE({ ad: { subject: 'Air Max n°42' } }); const rg = await tickL(g);
    dit(deposees(f).length === 0 && deposees(g).length === 0 && r.raisons && r.raisons.sansLien === 1 && rg.raisons && rg.raisons.sansLien === 1, 'E2 deux identités différentes (VRM-42 et publiée 43) ⇒ rien ; le « n°42 » du TITRE seul ⇒ rien (jamais par le titre)', [r, rg]);
  });
  await essaie('E3', async () => {
    const f = monterE({ ad: { customRef: 'VRM-42' }, main: { vrm_numerotation: { archive: 'B', lbcAnnonces: { [LE]: { 42: 'B42' } } }, vinted_annonce_numeros: { 4242: { numero: '42', min: 60 }, 4343: { numero: 'B42', min: 95 } } } });
    await tickL(f);
    dit(prixDepose(f) === 95 && (deposees(f)[0] || {}).data.num === 'B42', 'E3 « VRM-42 » d’une annonce d’avant la remise à zéro désigne la B42 (plancher 95), jamais la nouvelle 42', (deposees(f)[0] || {}).data);
  });
  await essaie('E4', async () => {
    const f = monterE({ ad: { customRef: 'VRM-42' }, main: { vrm_articles_sites: { ['Leboncoin:' + LE]: { min: '95' } } } }); await tickL(f);
    const g = monterE({ ad: { customRef: 'VRM-42' }, main: { vinted_annonce_numeros: { 4242: { numero: '42', min: 60 }, 4243: { numero: '42', min: 70 } } } }); const rg = await tickL(g);
    const plg = await f.ctx.plancherPourGarde('leboncoin', LE, '42');
    dit(prixDepose(f) === 95 && deposees(g).length === 0 && rg.raisons && rg.raisons.numeroDouble === 1 && plg && plg.c === 9500,
      'E4 le prix mini de l’ANNONCE (95 €) l’emporte s’il est plus haut (règle ET garde du prix) ; un N° porté par deux fiches ⇒ rien n’est deviné', { p: prixDepose(f), rg, plg });
  });
  // ══ F : CYCLE DE VIE — L'ÉTAPE « BAISSE » N'EST FAITE QUE SI SA COMMANDE A PU CHANGER LE PRIX ══
  const bleamCy = { v: 1, comptes: { [UID]: { cycle: { actif: true, strategie: 'anti', rythme: { jours: [0, 1, 2, 3, 4, 5, 6], heureDebut: 0, heureFin: 24, prix: { min: 1, max: 1 }, repub: { min: 0, max: 0 } } } } } };
  const monterF = () => monter({ src, main: { vinted_bleam: bleamCy, vinted_annonce_numeros: { [A1]: fiche('134', { min: '50' }) }, vinted_buyprice_by_num: {} }, items: [item(A1, 100)], modeles: [A1] });
  const tickC = (f) => f.ctx.cycleVieTick('banc');
  const lendemain = async (f) => { await f.ctx.chrome.storage.local.set({ vrmBleamProchain: {}, vrmCycleJour: {} }); };
  const cmdsCy = (f) => Object.values(f.table).filter((r) => r.data.cle === 'vinted:' + A1);
  await essaie('F1', async () => {
    const f = monterF();
    const r1 = await tickC(f);
    const c1 = cmdsCy(f);
    const e1 = (f.store.vrmCycleEtat || {})[UID + ':n134'] || {};
    dit(c1.length === 1 && c1[0].data.prix === 90 && !(e1.faits || []).includes(0) && e1.attend && e1.attend.id === c1[0].id,
      'F1 cycle : la baisse est déposée (100 → 90) ; l’étape n’est PAS marquée faite, elle attend SA commande', { r1, e1 });
    c1[0].data.etat = 'expiree'; c1[0].data.code = 'expiree';
    await lendemain(f);
    const r2 = await tickC(f);
    const c2 = cmdsCy(f).filter((r) => r.data.etat === 'attente');
    dit(c2.length === 1 && c2[0].id !== c1[0].id, 'F2 … la commande a PÉRIMÉ (jamais partie) ⇒ l’étape revient : une nouvelle baisse est déposée au créneau suivant', r2);
  });
  await essaie('F3', async () => {
    const f = monterF();
    await tickC(f);
    const c1 = cmdsCy(f)[0];
    c1.data.etat = 'fait';
    await lendemain(f);
    await tickC(f);
    const e = (f.store.vrmCycleEtat || {})[UID + ':n134'] || {};
    dit(cmdsCy(f).length === 1 && (e.faits || []).includes(0) && !e.attend, 'F3 … la commande est FAITE ⇒ l’étape est faite, aucune autre baisse déposée', e);
  });
  // ══ G : VENDUE AILLEURS (PROUVÉE) ⇒ PLUS JAMAIS BAISSÉE PAR LA RÈGLE NI PAR LE CYCLE ══
  const listeMasq = (items, at = Date.now() - M) => ({ v: 1, at, complet: true, items });
  const monterG = (liste) => monter({ src, main: { vinted_baisse_regle: regle(), vinted_annonce_numeros: { [A1]: fiche('134', { min: '50' }) }, vinted_masquer_ailleurs: liste }, items: [item(A1, 59)], modeles: [A1] });
  await essaie('G1', async () => {
    const f = monterG(listeMasq([{ id: A1, uid: UID, num: '134', site: 'Leboncoin' }])); const r = await tickR(f);
    const g = monterG(listeMasq([{ id: A1, uid: UID }], Date.now() - 50 * H)); await tickR(g);
    const h = monterG(listeMasq([{ id: A1, uid: UID2 }])); await tickR(h);
    dit(deposees(f).length === 0 && r.raisons && r.raisons.vendueAilleurs === 1 && deposees(g).length === 1 && deposees(h).length === 1,
      'G1 vendue (prouvée) sur Leboncoin, liste fraîche ⇒ aucune baisse, et c’est dit ; liste périmée (50 h) ou d’un autre compte ⇒ rien ne change', r);
  });
  await essaie('G2', async () => {
    const f = monter({ src, main: { vinted_bleam: bleamCy, vinted_annonce_numeros: { [A1]: fiche('134', { min: '50' }) }, vinted_buyprice_by_num: {}, vinted_masquer_ailleurs: listeMasq([{ id: A1, uid: UID }]) }, items: [item(A1, 100)], modeles: [A1] });
    await tickC(f);
    dit(cmdsCy(f).length === 0, 'G2 cycle de vie : la même liste ⇒ aucune baisse déposée');
  });
  return res;
}

const MUT = {
  'vendue ailleurs ignorée (règle)': ["    if (vendueAilleurs.has(id)) { raisons.vendueAilleurs = (raisons.vendueAilleurs || 0) + 1; continue; }\n", ''],
  'vendue ailleurs ignorée (cycle)': ["    if (vendueAilleurs.has(String(it.id))) continue;\n", ''],
  'liste périmée prise': ["  if (masquerListeDit(liste, t) !== null) return out;", "  if (!liste || !Array.isArray(liste.items)) return out;"],
  'autre compte pris': ["if (e && typeof e === 'object' && String(e.uid) === String(uid) && /", "if (e && typeof e === 'object' && /"],
  'étape faite au dépôt': ["    if (attendId) e.attend = { id: attendId, i: x.r.i };\n    else {", "    {"],
  'issue jamais relue': ["    const enAttente = Object.entries(etats).filter(([, e]) => e && e.attend && PRIX_ATT_RE_ID.test(String(e.attend.id || '')));", "    const enAttente = [];"],
  'fait jamais compté': ["if (et === 'fait' || et === 'incertain') { if (!e2.faits.includes(e.attend.i)) e2.faits.push(e.attend.i); }", "void 0;"],
  'lien seul (avant)': ["  if (!ad || typeof ad !== 'object') return '';\n  const a = Object.assign({}, ad, { id });", "  if (true) return '';\n  const a = Object.assign({}, ad, { id });"],
  'plusieurs identités ⇒ la première': ["  return ks.size === 1 ? [...ks][0] : '';\n}\n// Le plancher d'une annonce Leboncoin", "  return ks.size >= 1 ? [...ks][0] : '';\n}\n// Le plancher d'une annonce Leboncoin"],
  'remise à zéro ignorée': ["if (k) ks.add(numeroLbcLu(k, a, mk)); }", "if (k) ks.add(k); }"],
  'faits de l’annonce ignorés': ["m.vrm_articles_sites['Leboncoin:' + id] : null;", "null : null;"],
  'doublon deviné': ["    if (f === null) return { c: null, doublon: true };\n    if (f) { const p = plancherBaisse(f, m.vinted_buyprice_by_num); if (p) cands.push(p); }\n    else if (!faits) { const p = plancherBaisse({ numero: num }", "    if (f) { const p = plancherBaisse(f, m.vinted_buyprice_by_num); if (p) cands.push(p); }\n    else if (!faits) { const p = plancherBaisse({ numero: num }"],
  'toute commande relance le compteur': ["    const aPuChanger = c.etat === 'fait'", "    const aPuChanger = true || c.etat === 'fait'"],
  'jamais d’attente de 24 h': ["  return { derniere, reessaiApres: essai ? essai + 864e5 : 0 };", "  return { derniere, reessaiApres: 0 };"],
  'prix-change ne compte pas': ["(c.etat === 'refuse' && c.code === 'prix-change')", "false"],
  'Leboncoin sans onglet': ["  if (!(await prixAttPeutPartir({ site: 'leboncoin' }))) return { saute: 'onglet' };\n", ''],
  'Vestiaire sans onglet': ["  if (!(await prixAttPeutPartir({ site: 'vestiaire' }))) return { saute: 'onglet' };", ''],
  'format exigé partout': ["  if (chemin === 'interface') {\n    for (let i = 0; i < dues0.length; i += 40) {", "  if (true) {\n    for (let i = 0; i < dues0.length; i += 40) {"],
  'format jamais exigé': ["part.forEach((x, k) => { if (r0['c' + k]) dues.push(x);", "part.forEach((x, k) => { if (true) dues.push(x);"],
  'bilan pas rangé': ['b[uid] = { at: t, dues: dues.length, raisons }; await chrome.storage.local.set({ [REGLE_BILAN]: b });', 'void b;'],
  'pris jamais repris': ['  const coupees = await reprendrePrisCoupes(moi, await lirePrixAttVus());', '  const coupees = [];'],
  'écriture rejouée au lieu de relire': ["      const lu = await prixRangeApres(c, pris);", "      const lu = await prixRangeApres(c, pris); try { await prixAttExecuter(c, d.num, true, d); } catch (_) {}"],
  'relu avant la prise': ["if (!dr || !Array.isArray(dr.items) || !(Date.parse(String(dr.capturedAt || '')) > apres)) return null;", "if (!dr || !Array.isArray(dr.items)) return null;"],
  'tranchée trop tôt': ['if (!(pris > 0) || t - pris < PRIX_ATT_COUPEE_MS) continue;', 'if (!(pris > 0)) continue;'],
  'autre vendeur': ["if (!PRIX_ATT_RE_ID.test(id) || String(row.owner || '') !== moi || String(d.pour || '') !== moi || d.etat !== 'pris') continue;", "if (!PRIX_ATT_RE_ID.test(id) || d.etat !== 'pris') continue;"],
  'pris bloque à vie': ['  return !(p > 0 && t - p > PRIX_ATT_PRIS_BLOQUE_MS);', '  return true;'],
  'pris ne bloque jamais': ['  return !(p > 0 && t - p > PRIX_ATT_PRIS_BLOQUE_MS);', '  return false;'],
};

(async () => {
  const ecrire = (txt) => { const f = path.join(os.tmpdir(), `bg-coupures-${process.pid}-${Math.random().toString(36).slice(2)}.js`); fs.writeFileSync(f, txt); return f; };
  const base = await controles({ bg: BG });
  let ko = 0;
  for (const c of base) { if (!c.ok) ko++; console.log((c.ok ? '✅ ' : '❌ ') + c.m + (c.ok || !c.d ? '' : '  → ' + c.d)); }
  if (process.argv.includes('--prouve')) {
    console.log('\n── preuve : mutations (chacune doit faire rougir au moins un contrôle) ──');
    const bgSrc = fs.readFileSync(BG, 'utf8');
    let tenues = 0;
    for (const [nom, [de, vers]] of Object.entries(MUT)) {
      if (!bgSrc.includes(de)) { console.log(`❌ mutation ${nom} : le texte visé est introuvable`); ko++; continue; }
      const f = ecrire(bgSrc.split(de).join(vers));
      const rouges = (await controles({ bg: f })).filter((x) => !x.ok);
      try { fs.unlinkSync(f); } catch (_) {}
      if (rouges.length) tenues++; else ko++;
      console.log(`${rouges.length ? '✅' : '❌'} mutation ${nom} : ${rouges.length} rouge(s)${rouges.length ? ' — ' + rouges[0].m.slice(0, 90) : ''}`);
    }
    console.log(`${tenues}/${Object.keys(MUT).length} mutations tenues`);
    const refAvant = process.env.VRM_REF_AVANT || 'origin/main';
    let av = null; try { av = cp.execFileSync('git', ['show', `${refAvant}:vinted-sync-extension/background.js`], { cwd: RACINE, maxBuffer: 128 * 1024 * 1024, stdio: ['ignore', 'pipe', 'ignore'] }).toString(); } catch (_) { av = null; }
    if (av == null) console.log(`— ${refAvant} illisible ici : preuve sur le code d’avant non jouée (dit, pas conclu)`);
    else if (av.includes('function reprendrePrisCoupes')) console.log(`— ${refAvant} porte déjà la correction : preuve d’avant sans objet`);
    else {
      const f = ecrire(av);
      const r = await controles({ bg: f }); try { fs.unlinkSync(f); } catch (_) {}
      const rouges = r.filter((x) => !x.ok).map((x) => x.m.split(' ')[0]);
      const attendus = ['A1', 'A2', 'A3', 'A5', 'A7', 'B1', 'B2', 'B3', 'D1', 'D2', 'D4', 'D5', 'E1', 'E3', 'E4', 'F1', 'F2', 'G1', 'G2'];
      const manque = attendus.filter((k) => !rouges.includes(k));
      console.log(`${manque.length ? '❌' : '✅'} §6.1 sur le code de ${refAvant} : ${rouges.length} rouge(s) — ${rouges.join(' ')}${manque.length ? ' ; attendus aussi : ' + manque.join(' ') : ''}`);
      if (manque.length) ko++;
    }
  }
  console.log(ko ? `\n❌ audit-baisse-coupures : ${ko} rouge(s)` : `\n✅ audit-baisse-coupures : ${base.length} contrôles`);
  process.exit(ko ? 1 : 0);
})();
