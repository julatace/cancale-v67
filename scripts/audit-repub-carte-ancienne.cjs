// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « ANCIENNE ENCORE EN LIGNE → SUPPRIMER » ET LA RANGÉE JAMAIS MUETTE (20 déc. 2026, lot repub-reconnu-20dec)
//  Julien : « le bouton supprimer ne marchera que si l'extension est allumée, sinon ça lui dira bien : il faudra que tu ailles
//  supprimer manuellement » ; « ça doit marcher sur tous les sites ».
//  EXÉCUTE src/reconnu/supprimerAncienne.js et src/filigraneAttente.js tels quels, avec une fausse porte `peutAgir`, un faux envoi,
//  une fausse confirmation et une fausse base locale (aucune donnée réelle) :
//   C1 par site (Vinted, Leboncoin, Vestiaire, eBay) : porte OUVERTE pour CE compte ⇒ Vinted et Leboncoin : « Supprimer » confirmé
//      (« sans retour ») puis UNE commande `supprimer` à l'extension, l'identité de l'ANCIENNE ; Vestiaire et eBay (aucune commande de
//      suppression par la file) ⇒ rien ne part, la carte dit le geste à faire soi-même et donne le lien ;
//   C2 porte FERMÉE (extension pas connectée, autre compte, en retard…) ⇒ rien n'est envoyé ni demandé, la phrase de Julien est dite ;
//   C3 son « Non » à la confirmation ⇒ rien ne part ; le suivi Vinted note la commande (`supp.voie = 'ext'`) seulement si elle est partie ;
//   R  la rangée : « Filigrane pas encore lu » / « N° 216 · ancienne en ligne » / « N° 216 reconnu » par l'IDENTITÉ de l'annonce
//      (jamais un titre) ; une annonce qui a un N° ne dit plus rien ; la numérotation publie TOUT à chaque passage.
//   E  (21 déc., décision n° 3 de Julien) eBay : « Supprimer » TERMINE l'annonce par la route serveur de toujours (`terminerSurEbay`) :
//      SA confirmation d'abord, puis UN appel `terminerannonce` (l'annonce de l'ANCIENNE, son compte, `confirme`) ; son « Non » ⇒ AUCUN
//      appel ; route absente ⇒ la phrase et le lien, rien ne part ; la carte ne l'appelle que dans le geste de SON toucher (jamais seule).
//  `--src <arbre>` : juge une autre copie (le code d'avant : rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log(`${c ? '✅' : '❌'} ${m}${!c && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : ''}`); };
const imp = async (f) => { try { return await import('file://' + path.join(RACINE, f)); } catch (e) { return { __err: String(e && e.message || e) }; } };

(async () => {
  const S = await imp('src/reconnu/supprimerAncienne.js'), F = await imp('src/filigraneAttente.js'), I = await imp('src/i18n/index.js');
  dit(!S.__err && typeof S.supprimerAncienne === 'function', 'les modules sont trouvés (src/reconnu/supprimerAncienne.js)', S.__err);
  dit(!F.__err && typeof F.etatFiligraneArticle === 'function', 'les modules sont trouvés (src/filigraneAttente.js)', F.__err);
  if (S.__err || F.__err) { console.log(`\n${ok} vert(s), ${ko} rouge(s)`); process.exit(1); }
  // Les textes français de l'app, chargés comme la page les charge (sinon `tr` rend la clé).
  for (const f of ['atelierVente', 'egalite']) { const d = await imp(`src/i18n/langues/fr/${f}.js`); if (d && d.default && I && typeof I.ajouterSourceApp === 'function') I.ajouterSourceApp(d.default); }
  const tr = I && I.tr ? I.tr : (k) => k;
  const CAS = [
    { site: 'vinted', ancien: '20017', compte: '111', agit: true, toi: 'rec.extPasConnectee' },
    { site: 'leboncoin', ancien: '2650001234', compte: 'lbc-acc-1', agit: true, toi: 'rec.extPasConnecteeLbc' },
    { site: 'vestiaire', ancien: '41230987', compte: 'vc-1', agit: false, toi: 'rec.toiVc' },
  ];
  const monde = ({ porte, oui = true, suivi = null }) => {
    const j = { portes: [], envois: [], confirmations: 0, dits: [], base: { vrm_repub_main: suivi ? { 20017: suivi } : {} } };
    return { j, deps: {
      agir: (site, compte, geste, par) => { j.portes.push({ site, compte, geste, par }); return porte ? { ok: true, voie: 'file' } : { ok: false, raison: 'extension' }; },
      envoyer: async (x) => { j.envois.push(x); return { ok: true, id: 'cmd_dist_' + 'a1b2c3d4e5' }; },
      confirmer: async () => { j.confirmations++; return oui; },
      load: (k, d) => (k in j.base ? j.base[k] : d), save: (k, v) => { j.base[k] = v; }, dire: (t) => j.dits.push(t),
    } };
  };
  const suiviV = { uid: '111', num: '216', marquees: true, marqueId: 610610, photosAt: '2026-12-20T08:00:00Z' };
  for (const c of CAS) {
    // C1 · porte ouverte pour CE compte.
    const m = monde({ porte: true, suivi: c.site === 'vinted' ? suiviV : null });
    const r = await S.supprimerAncienne({ ancien: c.ancien, uid: c.compte, numero: '216', titre: 'Nike Shox TL 42', site: c.site }, m.deps);
    if (c.agit) {
      const e = m.j.envois[0] || {};
      dit(r.fait === true && m.j.confirmations === 1 && m.j.envois.length === 1 && e.site === c.site && e.compte === c.compte && e.distGeste === 'supprimer' && e.confirme === true && e.args && e.args.id === c.ancien,
        `C1 ${c.site} · extension prête pour CE compte ⇒ SA confirmation puis UNE commande « supprimer » de l’ANCIENNE (${c.ancien})`, { r, j: m.j });
      dit(S.voieCarte({ ok: true }, c.site) === 'agir', `C1 ${c.site} · la carte montre « Supprimer »`);
    } else {
      dit(r.fait === false && m.j.envois.length === 0 && m.j.confirmations === 0 && m.j.dits[0] === tr(c.toi) && S.voieCarte({ ok: true }, c.site) === 'toi' && /^https:\/\//.test(S.lienAnnonce(c.ancien, c.site)),
        `C1 ${c.site} · aucune suppression par l’extension sur ce site ⇒ rien ne part, la carte dit « ${tr(c.toi)} » et donne le lien`, { r, j: m.j, lien: S.lienAnnonce(c.ancien, c.site) });
    }
    dit(m.j.portes.every((p) => p.site === c.site && p.compte === c.compte && p.geste === 'supprimer'), `C1 ${c.site} · la porte est demandée pour LE compte de l’ancienne, geste « supprimer »`, m.j.portes);
    // C2 · porte fermée.
    const m2 = monde({ porte: false, suivi: c.site === 'vinted' ? suiviV : null });
    const r2 = await S.supprimerAncienne({ ancien: c.ancien, uid: c.compte, numero: '216', site: c.site }, m2.deps);
    dit(r2.fait === false && r2.raison === 'extension' && m2.j.envois.length === 0 && m2.j.confirmations === 0 && m2.j.dits[0] === tr(c.toi) && S.voieCarte({ ok: false }, c.site) === 'toi',
      `C2 ${c.site} · extension pas connectée ⇒ rien n’est envoyé ni demandé, la carte dit « ${tr(c.toi)} »`, { r2, j: m2.j });
  }
  dit(tr('rec.extPasConnectee') === 'Extension pas connectée : supprime-la toi-même sur Vinted', 'C2 · la phrase de Julien, mot pour mot', tr('rec.extPasConnectee'));
  { // C3 · son « Non » ; le suivi noté seulement si la commande est partie.
    const m = monde({ porte: true, oui: false, suivi: suiviV });
    const r = await S.supprimerAncienne({ ancien: '20017', uid: '111', numero: '216' }, m.deps);
    dit(r.fait === false && m.j.envois.length === 0 && !(m.j.base.vrm_repub_main[20017] || {}).supp, 'C3 · son « Non » à la confirmation ⇒ rien ne part, rien n’est noté', { r, j: m.j });
    const m2 = monde({ porte: true, suivi: suiviV });
    await S.supprimerAncienne({ ancien: '20017', uid: '111', numero: '216' }, m2.deps);
    const sp = (m2.j.base.vrm_repub_main[20017] || {}).supp || {};
    dit(sp.voie === 'ext' && /^cmd_dist_/.test(sp.cmd || ''), 'C3 · partie ⇒ son suivi note la suppression demandée (voie ext, la commande)', sp);
    const m3 = monde({ porte: true });
    const r3 = await S.supprimerAncienne({ ancien: 'pas-un-id', uid: '111' }, m3.deps);
    dit(r3.fait === false && m3.j.envois.length === 0, 'C3 · une identité d’annonce invalide ⇒ rien', r3);
  }
  // R · la rangée.
  {
    F.poserEtatsFiligrane({ 9501: { etat: 'lecture' }, 9502: { etat: 'ancienne', numero: '216', ancien: '8501' }, 9503: { etat: 'reconnu', numero: '217' }, abc: { etat: 'lecture' } });
    const E = F.etatsFiligrane();
    const art = (id, o = {}) => ({ cle: 'vinted#' + id, numero: '', titre: 'Nike Shox TL 42', annonces: [{ site: 'vinted', id: String(id) }], ...o });
    dit(F.etatFiligraneArticle(art(9501)).etat === 'lecture' && F.etatFiligraneArticle(art(9502)).etat === 'ancienne' && F.etatFiligraneArticle(art(9502)).numero === '216' && F.etatFiligraneArticle(art(9503)).etat === 'reconnu',
      'R · chaque rangée dit SON état, par l’identifiant de SON annonce', E);
    dit(F.etatFiligraneArticle(art(9504, { titre: 'Nike Shox TL 42' })) === null, 'R · une autre annonce au MÊME titre ne dit rien (jamais par le titre)');
    dit(F.etatFiligraneArticle(art(9501, { numero: '281' })) === null, 'R · une annonce qui a son N° ne dit plus rien');
    dit(!('abc' in E), 'R · un identifiant invalide n’est pas publié', E);
    F.poserEtatsFiligrane({ 9502: { etat: 'ancienne', numero: '216', ancien: '8501' } });
    dit(!F.etatsFiligrane()['9501'] && F.nbEnLecture() === 0, 'R · chaque passage publie TOUT : ce qui n’attend plus disparaît (l’écran cesse de relire)', F.etatsFiligrane());
    dit(tr('egalite.filigranePasLu') === 'Filigrane pas encore lu' && tr('egalite.filigraneAncienne', { n: '216' }) === 'N° 216 · ancienne en ligne', 'R · les textes de la rangée (fr)', [tr('egalite.filigranePasLu'), tr('egalite.filigraneAncienne', { n: '216' })]);
  }
  // E · eBay : la route de toujours, après SA confirmation, jamais sans elle.
  {
    const fs = require('fs');
    const ebay = ({ oui = true, route = true, porte = true, reponse = { code: 200, j: { ok: true } } } = {}) => {
      const m = monde({ porte, oui });
      const appels = [], ordre = [];
      const conf0 = m.deps.confirmer; m.deps.confirmer = async (o) => { ordre.push('confirmation'); m.j.derniere = o; return conf0(o); };
      if (route) { m.deps.appelEbay = async (c) => { ordre.push('appel'); appels.push(c); return reponse; }; m.deps.corpsEbay = (ref) => (ref && ref !== 'principal' ? { compte: String(ref) } : {}); }
      return { m, appels, ordre };
    };
    const A1 = ebay();
    const r1 = await S.supprimerAncienne({ ancien: '305512345678', uid: 'ebay-2', numero: '216', titre: 'Nike Shox TL 42', site: 'ebay' }, A1.m.deps);
    const c1 = A1.appels[0] || {};
    dit(r1.fait === true && A1.m.j.confirmations === 1 && A1.appels.length === 1 && c1.action === 'terminerannonce' && c1.itemId === '305512345678' && c1.compte === 'ebay-2' && c1.confirme === true && A1.m.j.envois.length === 0,
      'E1 eBay · SA confirmation, puis UN appel « terminerannonce » de l’ANCIENNE sur SON compte (aucune commande à l’extension)', { r1, appels: A1.appels, j: A1.m.j });
    dit(A1.ordre.join('>') === 'confirmation>appel' && A1.m.j.derniere && A1.m.j.derniere.irreversible === true && A1.m.j.derniere.danger === true,
      'E1 eBay · la confirmation « sans retour » vient AVANT l’appel', { ordre: A1.ordre, conf: A1.m.j.derniere });
    dit(S.voieCarte(null, 'ebay') === 'agir' && S.voieCarte({ ok: false }, 'ebay') === 'agir', 'E1 eBay · la carte montre « Supprimer » (la route serveur n’attend pas l’extension)');
    const A2 = ebay({ oui: false });
    const r2 = await S.supprimerAncienne({ ancien: '305512345678', uid: 'ebay-2', site: 'ebay' }, A2.m.deps);
    dit(r2.fait === false && A2.m.j.confirmations === 1 && A2.appels.length === 0 && A2.m.j.envois.length === 0, 'E2 eBay · son « Non » ⇒ AUCUN appel à eBay', { r2, appels: A2.appels });
    const A3 = ebay({ route: false });
    const r3 = await S.supprimerAncienne({ ancien: '305512345678', uid: 'principal', site: 'ebay' }, A3.m.deps);
    dit(r3.fait === false && A3.m.j.confirmations === 0 && A3.m.j.envois.length === 0 && A3.m.j.dits[0] === tr('rec.toiEbay') && /^https:\/\/www\.ebay\.fr\/itm\/305512345678$/.test(S.lienAnnonce('305512345678', 'ebay')),
      'E3 eBay · route absente ⇒ rien ne part, « Termine-la toi-même sur eBay » et le lien', { r3, j: A3.m.j });
    const A4 = ebay({ reponse: { code: 504, j: null } });
    const r4 = await S.supprimerAncienne({ ancien: '305512345678', uid: 'principal', site: 'ebay' }, A4.m.deps);
    dit(r4.fait === false && A4.appels.length === 1 && !('compte' in (A4.appels[0] || {})) && A4.m.j.dits.length === 1, 'E4 eBay · pas de réponse ⇒ « pas fait », dit une fois (jamais « terminée » sans le OK d’eBay) ; le principal sans clé de compte', { r4, appels: A4.appels, dits: A4.m.j.dits });
    const A5 = ebay();
    const r5 = await S.supprimerAncienne({ ancien: 'pas-un-id', uid: 'principal', site: 'ebay' }, A5.m.deps);
    dit(r5.fait === false && A5.appels.length === 0 && A5.m.j.confirmations === 0, 'E5 eBay · identité d’annonce invalide ⇒ ni question ni appel', r5);
    // La carte : l'appel ne vit QUE dans le geste (`faire`) de SON toucher, avec la route de l'app.
    const src = fs.readFileSync(path.join(RACINE, 'src/reconnu/annoncer.js'), 'utf8').replace(/\/\/[^\n]*/g, '');
    const appelsCarte = src.split('supprimerAncienne(').length - 1;
    const dansFaire = /faire:\s*\(\)\s*=>\s*\{[^]*?supprimerAncienne\(/.test(src);
    dit(appelsCarte === 1 && dansFaire && /appelEbay:\s*A\.appelEbay/.test(src) && /corpsEbay:\s*A\.corpsCompteEbay/.test(src),
      'E6 la carte n’appelle la suppression que dans le geste de SON toucher, avec la route eBay de l’app', { appelsCarte, dansFaire });
  }
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
