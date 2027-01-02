// TOUS LES CAS — LES PETITS TRAVAUX : baisse de prix, dépôt d'annonces, « Tout est conforme ». Même monde, mêmes évènements que
// scripts/audit-tous-les-cas.cjs (qui le charge). Le vrai background.js ; seule la PAGE de Vinted (formulaire, bouton) est un faux à son contrat.
module.exports = (X) => {
  const { monde, fond, vinted, ETAPE, EVENEMENTS, UID, OWNER, MIN, S, FC, lancerMain, de, wait, copie, BLOQUE } = X;
  const J = (x) => JSON.stringify(x), FICHES = ['ea1', 'ea2', 'ea3'], TX = '60001', CV = '3900';
  const CAPTCHA = '<html><script src="https://geo.captcha-delivery.com/c.js"></script></html>', repJ = (status, body) => ({ ok: status < 400, status, headers: { get: () => 'application/json' }, json: async () => body, text: async () => J(body) });
  const posC = (m, o) => { const id = m.cmd = 'cmd_prix_banc000' + (m.nCmd = (m.nCmd || 0) + 1); m.table[id] = { id, owner: OWNER, data: Object.assign({ v: 1, site: 'vinted', args: { uid: UID, id: '9101', prix: 50, prixAvant: 60 }, confirme: true, pour: OWNER, demandeLe: m.t(), expire: m.t() + 864e5, etat: 'attente', reports: 0, cle: 'vinted:9101', prix: 50, prixAvant: 60, source: 'panneau' }, o || {}) }; };
  // Les lignes cmd_prix_* avec leur propriétaire et leurs conditions, comme la vraie base.
  function baseCommandes(m, f) {
    const C = f.ctx, orig = C.fetch;
    C.fetch = async (url, o = {}) => {
      const u = decodeURIComponent(String(url)), met = (o.method || 'GET').toUpperCase();
      if (!/\/rest\/v1\/app_data\?/.test(u) || !/[?&]id=(eq|like|in)\.\(?cmd_prix_/.test(u)) return orig(url, o);
      if (!f.vif()) return BLOQUE(); if (m.baseMuette || m.reseau) throw new TypeError('Failed to fetch');
      const eq = (/[?&]id=eq\.([^&]+)/.exec(u) || [])[1], et = (/meta->>etat=eq\.([a-z-]+)/.exec(u) || [])[1]; let r = Object.values(m.table).filter((x) => (!eq || x.id === eq) && (!et || x.data.etat === et));
      if (met === 'GET') return repJ(200, r.map((x) => (/select=id,owner,data/.test(u) ? copie(x) : Object.assign({ id: x.id }, copie(x.data)))));
      if (met === 'PATCH' && r.length) { const d = JSON.parse(o.body).data; r[0].data = d; (m.etats = m.etats || []).push(d.etat + ':' + (d.code || '')); }
      return repJ(200, r.map((x) => ({ id: x.id })));
    };
  }
  // La page de Vinted : une étape = une demande de la page, qui subit les mêmes pannes qu'une requête.
  async function page(m, f, t, corps) {
    if (!m.onglets.length) return { code: 'onglet' }; if (m.reseau) return { code: 'perdu', parti: true };
    m.pas.push({ t, ecrit: true, id: '', at: m.t() });
    if (m.compte !== UID) m.mal.push('I5 geste de page sur un autre compte : ' + t);
    let r; try { r = m.expire ? { status: 401, body: {} } : m.captcha ? { status: 403, body: CAPTCHA } : await m.coup(t, { methode: 'POST', chemin: '', corps }); } catch (_) { return { code: 'perdu', parti: true }; }
    if (!f.vif()) { m.flou = t === 'clic' && m.achat && !m.achat.clics; return BLOQUE(); } if (m.captcha && (!r || r.status === 403)) return { code: 'captcha' };
    return { rep: r || null };
  }
  const P = {
    'baisse de prix': {
      seul: true, etapes: ['file', 'lecture', 'prix', 'relecture'], poser: (m) => { m.v.prix = { 9101: 60 }; m.table = {}; posC(m); }, brancher: (m, f) => baseCommandes(m, f),
      tour: (m, f) => { if (!m.nT || m.t() - m.nT > 30 * MIN) { m.nT = m.t(); if (!m.expire && !m.reseau && !m.baseMuette && !m.captcha && m.onglets.length) m.lignes[`harvest_${UID}_listings`] = { capturedAt: new Date(m.t()).toISOString(), payload: { items: [{ id: 9101, title: 'Article test 9101', price: { amount: String(m.v.prix[9101]), currency_code: 'EUR' }, is_closed: false, is_hidden: false }] } }; } return f.ctx.prixAttenteTick('banc'); }, fini: (m) => m.v.prix[9101] === 50 && m.table[m.cmd].data.etat === 'fait', rendu: (m) => !['attente', 'pris'].includes(m.table[m.cmd].data.etat), dit: (m) => m.table[m.cmd].data.etat + ':' + (m.table[m.cmd].data.code || '') + ' ' + (m.table[m.cmd].data.attend || ''),
      sur: (m) => m.table[m.cmd].data.etat === 'incertain' && m.v.prix[9101] === 50, toucher: async (m) => posC(m, { args: { uid: UID, id: '9101', prix: 50, prixAvant: m.v.prix[9101] } }), ecrits: ['prix'],
      verifier: (m) => { if ((m.v.nPrix || 0) > 1) m.mal.push('I3 prix changé ' + m.v.nPrix + ' fois'); if (m.v.prix[9101] !== 60 && m.v.prix[9101] !== 50) m.mal.push('I3 prix faux'); if (m.table[m.cmd].data.etat === 'fait' && m.v.prix[9101] !== 50) m.mal.push('I4 « fait » et le prix n’a pas changé'); if (m.table[m.cmd].data.etat === 'refuse' && m.v.prix[9101] === 50 && m.table[m.cmd].data.code !== 'coupee-relue') m.mal.push('I4 « rien n’a changé » et le prix a changé : ' + m.table[m.cmd].data.code); },
    },
    'dépôt d’annonces': {
      seul: true, etapes: ['file', 'photo', 'brouillon', 'entre'],
      poser: (m) => { m.depots = {}; m.store.vrmDepotLot = { v: 1, uid: UID, ids: FICHES.slice(), i: 0, mode: 'brouillon', etat: 'cours', prochain: 0, lanceLe: m.t(), fiches: Object.fromEntries(FICHES.map((id, i) => [id, { etape: 'attente', numero: String(601 + i), preuves: {} }])) }; },
      brancher: (m, f) => {
        const C = f.ctx, muet = () => m.baseMuette || m.reseau, VAL = { catalog_id: 'Cat', size: 'T', condition: 'E', color: 'C', brand: 'M' };
        C.fichesDepotLues = async () => (muet() ? null : FICHES.map((id, i) => ({ id, numero: String(601 + i), titre: 'Article ' + id, prix: 20, prepare: true, manquePublier: [], manqueBrouillon: [], aFinir: [], depose: Object.values(m.lignes).some((l) => l && l.ficheId === id) ? 'brouillon' : '', draftId: '', fiche: { id, numero: String(601 + i), titre: 'Article ' + id, description: 'Très bon état, peu porté', prix: 20, categorie: 'Cat', taille: 'T', etat: 'E', couleur: 'C', marque: 'M', colis: 1, depot: { photos: ['p'] } } })));
        C.photosStudioToutes = async () => (muet() ? null : [{ id: 'p', img: 'data:image/jpeg;base64,AAAA' }]); C.idsDepot = async () => null; C.vracApresDepot = async () => {}; C.affinerCategorieFiche = async () => {}; C.pauseFormulaire = async () => {};
        C.valeursFiche = async (u, a, c) => [['11', VAL[c]]]; C.grilleTailles = async () => ({}); C.couleursConnues = async () => []; C.marquesConnuesVinted = async () => ({}); C.nomCategorieVinted = async () => ({ nom: 'Cat' });
        C.photosFicheFormulaire = async (p) => ({ photos: p.map((x, i) => ({ nom: 'p' + i })) }); C.ongletTravailVinted = async () => (m.onglets.length ? { tabId: m.onglets[0].id } : { refus: 'onglet' }); C.naviguerTravail = async () => !!m.onglets.length && !m.expire && !m.reseau;
        C.etapeFormulaireBrute = async (acc, tab, etape, d) => {
          if (!['photos', 'brouillon'].includes(etape)) return m.onglets.length ? { ok: true } : { ok: false, code: 'onglet' };
          const id = String((d && d.cle) || '').slice(2), r = await page(m, f, etape === 'photos' ? 'photo' : 'brouillon', J({ id })); if (!('rep' in r)) { if (r.code === 'captcha') await C.poserCaptcha(acc, 0); return Object.assign({ ok: false }, r); }
          if (etape === 'photos') return r.rep && r.rep.status >= 400 ? (await C.constaterFormulaire(acc, { status: r.rep.status, ok: false, chemin: '/api/v2/photos', methode: 'POST' }, 'formulaire'), { ok: false, code: 'refus', status: r.rep.status }) : { ok: true, envoyes: [] };
          if (r.rep && r.rep.status >= 400) { const rep = { status: r.rep.status, ok: false, json: {}, corps: '{}', chemin: '/api/v2/item_upload/drafts' }; await C.constaterFormulaire(acc, rep, 'formulaire'); return { ok: true, rep }; }
          const draft = m.depots[id] || (m.depots[id] = []); draft.push(++m.v.nDraft); if (draft.length > 1) m.mal.push('I3 deux brouillons pour la même fiche ' + id);
          if (m.coupApres) { await m.coupApres(); if (!f.vif()) return BLOQUE(); }
          return { ok: true, rep: { status: 200, ok: true, json: { draft: { id: m.v.nDraft } }, corps: '{}', chemin: '/api/v2/item_upload/drafts' } };
        };
      },
      tour: (m, f) => f.ctx.depotTick(), fini: (m) => FICHES.every((id) => (m.depots[id] || []).length === 1) && m.store.vrmDepotLot.etat !== 'cours', rendu: (m) => m.store.vrmDepotLot.etat !== 'cours',
      dit: (m) => { const l = m.store.vrmDepotLot; return l.etat + ' ' + J(l.arret || l.attente || '') + ' ' + FICHES.map((i) => l.fiches[i].etape + ':' + (l.fiches[i].code || '') + ':' + (l.fiches[i].raison || '').slice(0, 60)).join(' | '); }, sur: () => false,
      // « Déposer » encore, avec ce qui n'est pas parti (le même bouton du panneau).
      toucher: async (m, f) => { const l = FICHES.filter((id) => !(m.depots[id] || []).length); return l.length ? f.ctx.depotLancer({ ids: l, mode: 'brouillon', confirme: true }, de(m)) : { ok: true }; }, ecrits: ['photo', 'brouillon'],
      verifier: (m) => { for (const id of FICHES) { const e = m.store.vrmDepotLot.fiches[id]; if (e && e.etape === 'fait' && !(m.depots[id] || []).length) m.mal.push('I4 « fait » sans brouillon ' + id); if (e && e.etape === 'arret' && (m.depots[id] || []).length && !/déjà/.test(e.raison || '')) m.mal.push('I4 « rien n’est parti » et le brouillon existe ' + id); } },
    },
    '« Tout est conforme »': {
      etapes: ['file', 'lecture', 'clic', 'relecture'], unique: true, poser: (m) => { m.achat = { st: 230, ss: 400, clics: 0 }; },
      brancher: (m, f) => { f.ctx.interfaceVinted = async () => { const r = await page(m, f, 'clic', ''); if (r.code === 'onglet') return { ok: false, rienParti: true, sansPage: 'onglet' }; if (r.code === 'captcha') return { ok: false, rienParti: true, sansPage: 'robot', raison: 'vérification' }; if (r.code) { m.flou = true; return { ok: false, incertain: true, status: 0 }; } if (r.rep && r.rep.status >= 400) return { ok: false, status: r.rep.status }; m.achat.clics++; m.achat.st = 450; if (m.achat.clics > 1) m.mal.push('I3 achat confirmé deux fois'); if (m.coupApres) { await m.coupApres(); if (!f.vif()) return BLOQUE(); } return { ok: true, status: 200 }; }; },
      tour: async (m, f) => { if (m.demande) { m.demande = false; const g = (m.gestes = (m.gestes || 0) + 1); m.issue = null; const r = await Promise.all((m.double ? [1, 2] : [1]).map(() => f.ctx.confirmerAchatVinted(UID, { tx: TX, conv: CV }, { confirme: true, attentes: [1, 1] }))); if (g === m.gestes) m.issue = r.find((x) => x && x.accepte) || r[0]; } },
      fini: (m) => m.achat.st === 450 && !!m.issue && m.issue.accepte === true, rendu: (m) => !m.demande, dit: (m) => J(m.issue), sur: (m) => !!(m.flou && m.issue && m.issue.incertain), toucher: async (m) => { m.demande = true; }, ecrits: ['clic'],
      verifier: (m) => { if (m.issue && m.issue.accepte && m.achat.st !== 450) m.mal.push('I4 « confirmé » à tort'); if (m.issue && m.issue.rienParti && m.achat.clics) m.mal.push('I4 « rien n’est parti » et c’est confirmé : ' + m.issue.code); },
    },
  };
  const arretDepot = { voulu: 'depot', fait: async (m, f) => { await f.ctx.depotArreter(); } };
  const CAS = []; for (const [tr, T] of Object.entries(P)) for (const et of T.etapes) for (const [evn, ev] of Object.entries(Object.assign({}, EVENEMENTS, tr[0] === 'd' ? { 'dépôt arrêté': arretDepot } : {}, { 'double toucher': { double: true } }))) {
    if (/^série|éteints|main arrêté/.test(evn) || (tr[0] === '«' && et === 'file' && ev.voulu) || (evn === 'double toucher' && (et !== 'file' || tr[0] === 'b'))) continue;
    CAS.push({ nom: `${tr} · ${et} · ${evn}`, T, et, ev, evn, petit: true });
  }
  async function jouer(cas) {
    const { T, et, ev } = cas, m = monde({ serie: false }), notes = []; T.poser(m); m.store.vrmCloisonne = true; m.store.vrmSession = { access_token: 'a.b.c', refresh_token: 'r', user_id: OWNER, email: 'banc@vrm.test', expires_at: Date.now() + 365 * 864e5 }; m.demande = true; m.double = !!ev.double && !ev.fait; m.nP = { vus: 0, puts: 0 };
    let fait = false, fini = false, depuis = 0, stop = null, renduDepuis = 0, touchers = 0, f;
    const nouveau = () => { f = fond(m); T.brancher(m, f); };
    const agir = async () => { fait = true; depuis = m.t(); if (ev.fait) await ev.fait(m, f); if (ev.voulu) { m.stopA = m.pas.length; stop = { at: m.t() }; } };
    const panne = async () => { if (ev.rep) { fait = true; depuis = m.t(); return ev.rep(); } await agir(); if (!f.vif()) { m.flou = et === 'clic'; return BLOQUE(); } if (m.perdue) { m.perdue = false; throw new TypeError('Failed to fetch'); } if (m.expire) return { status: 401, body: {} }; if (m.captcha) return { status: 403, body: CAPTCHA, headers: { 'x-datadome': 'protected' } }; return undefined; };
    m.coupApres = async () => { if (!fait && et === 'brouillon' && !ev.avant && !ev.rep) await agir(); else if (!fait && et === 'clic' && !ev.avant && !ev.rep) await agir(); };
    m.coup = async (t, e) => {
      const c = e.chemin || ''; let q = t;
      if (/\/item_upload\/items\/9101$/.test(c)) q = e.methode === 'PUT' ? 'prix' : m.v.nPrix ? 'relecture' : 'lecture'; if (new RegExp('/transactions/' + TX + '$').test(c)) q = m.achat && m.achat.clics ? 'relecture' : 'lecture';
      if (!fait && q === et) { const avant = ev.avant || ev.rep || !['prix', 'brouillon', 'clic'].includes(et); if (avant) { const r = await panne(); if (r !== undefined) return r; } }
      if (q === 'prix') { const v = Number((JSON.parse(e.corps || '{}').item || {}).price); m.v.prix[9101] = v; m.v.nPrix = (m.v.nPrix || 0) + 1; if (!fait && et === 'prix' && !ev.avant && !ev.rep) { await agir(); if (!f.vif()) return BLOQUE(); } return { status: 200, body: { item: { id: 9101 } } }; }
      if (m.v.prix && /\/item_upload\/items\/9101$/.test(c)) { const r = vinted(m, e); r.body.item.price = String(m.v.prix[9101]); return r; }
      if (m.achat && new RegExp('/transactions/' + TX + '$').test(c)) return { status: 200, body: { transaction: { id: Number(TX), user_side: 'buyer', status: m.achat.st, shipment: { status: m.achat.ss }, user_msg_thread_id: Number(CV), status_title: 'x' } } };
      return undefined;
    };
    nouveau(); await wait(3);
    const hors = () => m.expire || m.captcha || m.reseau || m.baseMuette || m.compte !== UID || !m.onglets.length;
    const course = async (fn) => { if (!f.vif()) return; let ok = false; Promise.resolve(fn()).then(() => { ok = true; }, (e) => { ok = true; notes.push('levé ' + String(e && e.stack).slice(0, 260)); }); for (let k = 0; k < 3000 && !ok && f.vif(); k++) await wait(1); if (!ok && f.vif()) m.mal.push('BLOQUÉ : un tour ne finit jamais'); };
    const favOk = () => [...(m.attendus || []), ...(m.attendusMain || [])].every((i) => m.v.messages[3000 + i]);
    for (let t = 0; t < 1100; t++) {
      if (!f.vif()) { nouveau(); await wait(3); for (const fn of (m.demarre && f.j.surDemarrage) || []) try { fn(); } catch (_) {} for (const fn of (m.misAJour && f.j.surInstalle) || []) try { fn({ reason: 'update', previousVersion: '5.827.0' }); } catch (_) {} m.demarre = m.misAJour = false; await wait(3); }
      if (!fait && ((et === 'file' && t === 0) || (et === 'entre' && Object.keys(m.depots).length === 1))) { if (ev.rep) { fait = true; depuis = m.t(); const c0 = m.coup; let k = 0; m.coup = async (...a) => (k++ ? c0(...a) : ev.rep()); } else await agir(); }
      if (fait && ev.fin && !fini && m.t() - depuis >= (ev.apres || 0) * MIN) { fini = true; await ev.fin(m, f); }
      await course(() => T.tour(m, f)); if (m.attendus || m.attendusMain) { await course(() => f.ctx.tickFavorisCarte()); await course(() => f.ctx.piloteFavorisTick()); }
      if (f.vif()) T.verifier(m);
      if (stop && m.t() - stop.at > 40 * MIN && f.vif()) { const l = m.pas.slice(m.stopA).filter((p) => T.ecrits.includes(p.t)); if (l.length) m.mal.push('I2 continue après SON arrêt : ' + l.map((p) => p.t).join()); stop = null; if (ev.voulu === 'tout') await f.ctx.poserToutArrete(false); }
      if (fait && (!ev.fin || fini) && !stop && f.vif()) {
        if ((T.fini(m) || T.sur(m)) && favOk()) break;
        // Rendu sans être fini : c'est dit, et SON toucher relance — il doit marcher.
        if (T.rendu(m) && !T.fini(m) && !T.sur(m) && !hors()) { renduDepuis = renduDepuis || m.t(); if (m.t() - renduDepuis > 45 * MIN) { if (++touchers > 2) { m.mal.push('I2 le bouton ne relance pas : ' + T.dit(m).slice(0, 400)); break; } notes.push('touché : ' + T.dit(m).slice(0, 300)); const r = await T.toucher(m, f); if (r && r.ok === false) notes.push('refusé ' + J(r).slice(0, 200)); renduDepuis = 0; } } else renduDepuis = 0;
      }
      m.dec += t < 500 ? 30000 : 180000;
    }
    if (!fait) m.mal.push('MONTAGE étape jamais atteinte ' + m.pas.map((p) => p.t).join().slice(0, 200) + ' ' + T.dit(m));
    else if (!T.fini(m) && !T.sur(m)) m.mal.push('I2 pas fini : ' + String(T.dit(m)).slice(0, 400));
    if (touchers && T.seul && !ev.voulu && !(ev.apres >= 1440 || /30 h/.test(cas.evn)) /* 24 h : la durée de vie d'une baisse, l'attente d'un dépôt ; dit, et le bouton relance */ && !(ev.tue && m.cmd) /* baisse coupée en plein geste : jamais rejouée, dite (14 déc.) */ && ['file', 'entre', 'lecture'].includes(et)) m.mal.push('I2 rien n’était parti et le travail ne repart pas seul : ' + notes.find((x) => /^touché/.test(x)));
    if (!favOk()) m.mal.push('I1 favoris pas finis');
    if (f.j.maxEnVol > 1) m.mal.push('I5 ' + f.j.maxEnVol + ' requêtes Vinted à la fois');
    return { mal: [...new Set(m.mal)], notes, m, touchers };
  }
  return { CAS, jouer };
};
