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
    { site: 'ebay', ancien: '305512345678', compte: 'principal', agit: false, toi: 'rec.toiEbay' },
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
  console.log(`\n${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
