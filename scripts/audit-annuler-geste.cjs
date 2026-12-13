// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « ANNULER UN GESTE » (13 déc., apercu-annuler ; Julien : « oui »)
//  La règle PURE (src/automatisations/annuler.js) exécutée, et le câblage lu dans le source (commentaires retirés) :
//   · baisse de prix FAITE ⇒ remettre l'ancien prix LU dans l'entrée, prix vu = le prix posé (changé ⇒ l'extension ne
//     touche à rien) ; un geste plus récent sur la même annonce ⇒ refusé avant tout envoi (« le prix a bougé ») ;
//   · masquée par VRM ⇒ remise en vue ; déjà remise en vue ⇒ rien ;
//   · irréversibles (offre acceptée, message, favori, bordereau…) ⇒ aucun bouton, la phrase « ne s'annule pas » ;
//   · SA demande notée (`vrm_annulations`) et montrée au journal, liée à l'entrée d'origine ;
//   · l'envoi passe par `envoyerGeste` (porte `peutAgir`, file, extension), après SA confirmation ;
//   · aucun défaut, plafond ni garde-fou changé : le geste réutilise `modifier` / `afficher` de l'extension.
//    node scripts/audit-annuler-geste.cjs            les contrôles
//    node scripts/audit-annuler-geste.cjs --prouve   + chaque mutation doit rougir, + le code d'origin/main (§6.1)
//  Données inventées (dépôt public).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const F = path.join(RACINE, 'src', 'automatisations', 'annuler.js');
const F_UI = path.join(RACINE, 'src', 'automatisations', 'AnnulerGeste.jsx');
const F_J = path.join(RACINE, 'src', 'ecrans', 'Reglages.jsx');
const sansCommentaires = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

async function charger(texte) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'annuler-'));
  try { fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}'); fs.writeFileSync(path.join(dir, 'a.js'), texte); return await import(pathToFileURL(path.join(dir, 'a.js')).href); }
  finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {} }
}

const UID = '111', I1 = '91020001', I2 = '91020002';
const T = 1797000000000;
const baisse = (o = {}) => Object.assign({ at: T, type: 'baisse_prix', site: 'vinted', compte: UID, cle: { item: I1 }, prix: { de: 60, vers: 54 }, resultat: 'ok', source: 'extension' }, o);
const masquee = (o = {}) => Object.assign({ at: T, type: 'annonce_masquee', site: 'vinted', compte: UID, cle: { item: I2 }, resultat: 'ok', source: 'extension' }, o);

async function controles({ texte, ui, journal }) {
  const res = [];
  const dit = (ok, m, d) => res.push({ ok: !!ok, m, d: d == null ? '' : JSON.stringify(d) });
  let A = null;
  try { A = texte == null ? null : await charger(texte); } catch (e) { dit(false, 'U0 la règle se charge', e.message); }
  if (!A || typeof A.annulation !== 'function') { dit(false, 'U0 la règle `annulation` existe (src/automatisations/annuler.js)'); return res; }
  const e1 = baisse();
  const a1 = A.annulation(e1, [e1], {});
  dit(a1 && a1.ok && a1.distGeste === 'modifier' && a1.compte === UID && a1.args.id === I1 && a1.args.prix === 60 && a1.args.prixAvant === 54,
    'U1 baisse 60 → 54 € faite ⇒ « Annuler » remet 60 € (lu dans l’entrée), prix vu 54 € (changé chez Vinted ⇒ rien ne part)', a1);
  const plusTard = baisse({ at: T + 3600000, prix: { de: 54, vers: 50 } });
  const autre = baisse({ at: T + 3600000, cle: { item: I2 } });
  const modif = { at: T + 60000, type: 'annonce_modifiee', site: 'vinted', compte: UID, cle: { item: I1 }, resultat: 'ok', source: 'extension' };
  const a2 = A.annulation(e1, [plusTard, e1], {}), a2b = A.annulation(e1, [autre, e1], {}), a2c = A.annulation(e1, [modif, e1], {});
  dit(a2 && a2.non === 'a-bouge' && a2c && a2c.non === 'a-bouge' && a2b && a2b.ok, 'U2 un geste plus récent sur la MÊME annonce (baisse, modification) ⇒ « le prix a bougé », rien envoyé ; une autre annonce ne gêne pas', { a2, a2b, a2c });
  const m = masquee(), am = A.annulation(m, [m], {});
  const dem = { at: T + 1000, type: 'annonce_demasquee', site: 'vinted', compte: UID, cle: { item: I2 }, resultat: 'ok', source: 'extension' };
  const am2 = A.annulation(m, [dem, m], {});
  dit(am && am.ok && am.distGeste === 'afficher' && am.geste === 'masquer' && am.args.id === I2 && am2 && am2.non === 'deja', 'U3 masquée par VRM ⇒ remise en vue (`afficher`) ; déjà remise en vue ⇒ rien', { am, am2 });
  const irr = ['offre_acceptee', 'offre_refusee', 'offre_faite', 'message_envoye', 'favori', 'favori_offre', 'bordereau', 'bordereau_demande', 'lbc_publication', 'republication', 'facture_envoyee'];
  const rates = irr.filter((t) => { const r = A.annulation({ at: T, type: t, compte: UID, cle: { item: I1 }, resultat: 'ok' }, [], {}); return !(r && r.non === 'irreversible'); });
  dit(!rates.length, `U4 irréversibles (${irr.length} sortes : offre acceptée, message, favori, bordereau…) ⇒ aucun bouton, « ne s’annule pas »`, rates);
  const refus = A.annulation(baisse({ resultat: 'refuse' }), [], {}), sansDe = A.annulation(baisse({ prix: { p: 54 } }), [], {}), hausse = A.annulation(baisse({ prix: { de: 50, vers: 54 } }), [], {});
  const sansItem = A.annulation(baisse({ cle: {} }), [], {}), lbc = A.annulation(baisse({ site: 'leboncoin' }), [], {}), constate = A.annulation({ at: T, type: 'moderation_masquee', compte: UID, cle: { item: I1 }, resultat: 'ok' }, [], {});
  dit(refus === null && sansDe && sansDe.non === 'incomplet' && hausse && hausse.non === 'incomplet' && sansItem && sansItem.non === 'incomplet' && lbc === null && constate === null,
    'U5 rien de deviné : geste pas fait, ancien prix absent, « baisse » qui serait une hausse, annonce sans identifiant ⇒ pas de bouton ; ce que Vinted a fait seul n’est pas « annulable »', { refus, sansDe, hausse, sansItem, lbc, constate });
  const cle = A.cleEntree(e1);
  const reg = A.avecAnnulation({}, cle, { at: T + 5, cmd: 'cmd_dist_x', type: 'baisse_prix', id: I1, compte: UID });
  const deja = A.annulation(e1, [e1], reg);
  const ev = A.evenementsAnnulations(reg);
  dit(deja && deja.non === 'deja' && ev.length === 1 && ev[0].type === 'annulation' && ev[0].origine === cle && ev[0].cmd === 'cmd_dist_x' && ev[0].compte === UID && ev[0].cle.item === I1,
    'U6 SA demande notée : plus de second bouton ; au journal « Annulé par toi », liée à l’entrée d’origine et à SA commande', { deja, ev });
  let gros = {}; for (let i = 0; i < 260; i++) gros = A.avecAnnulation(gros, 'k' + i, { at: T + i, cmd: 'c' + i });
  dit(Object.keys(gros).length === A.ANNULATIONS_MAX && gros.k259 && !gros.k0, 'U7 registre borné (les plus récentes gardées)', Object.keys(gros).length);
  // Le câblage (source sans commentaires).
  const u = sansCommentaires(ui), j = sansCommentaires(journal);
  dit(/envoyerGeste\(\{[^}]*distGeste: a\.distGeste[^}]*confirme: true/.test(u) && /<BoutonAgir\b[^>]*geste=\{a\.geste\}[^>]*onClick=\{\(\) => setConfirmer\(true\)\}/.test(u) && /pied=\{<Bouton variante="plein" onClick=\{partir\}/.test(u) && (u.match(/\{partir\}/g) || []).length === 1 && /annuler\.oui/.test(u),
    'W1 l’envoi : SA confirmation (feuille « Oui, annuler »), puis `envoyerGeste` — la porte `peutAgir`, la file, l’extension et ses gardes');
  dit(/if \(r && r\.ok && r\.id\) poser\(avecAnnulation\(/.test(u), 'W2 notée seulement quand la commande est DÉPOSÉE (jamais « annulé » sur un refus de la porte)');
  dit(/<AnnulerGeste\b/.test(j) && /evenementsAnnulations\(annulations\)/.test(j) && /<SuiviAnnulation cmd=\{e\.cmd\}/.test(j), 'W3 « Ce que VRM a fait » montre le bouton, SES annulations et leur issue relue');
  dit(/annuler\.irreversible/.test(u) && /<Pourquoi\b/.test(u), 'W4 irréversible : la phrase sous « Pourquoi ? »');
  return res;
}

const MUT = {
  'ancien prix deviné': ["args: { id, prixAvant: versC / 100, prix: deC / 100 }", "args: { id, prix: deC / 100 }"],
  'geste plus récent ignoré': ["  if (apres(TOUCHE_PRIX)) return { non: 'a-bouge' };\n", ''],
  'irréversible annulable': ["  if (IRREVERSIBLES.includes(e.type)) return { non: 'irreversible' };\n", ''],
  'geste refusé annulable': ["  if (e.resultat !== 'ok' || (e.site && e.site !== 'vinted')) return null;", "  if (e.site && e.site !== 'vinted') return null;"],
  'deux annulations': ["  if (reg[cle]) return { non: 'deja' };\n", ''],
  'démasquée re-proposée': ["    if (apres(['annonce_demasquee'])) return { non: 'deja' };\n", ''],
};
const MUT_UI = {
  'sans confirmation': ["onClick={() => setConfirmer(true)}", 'onClick={partir}'],
  'noté sans dépôt': ['if (r && r.ok && r.id) poser(', 'poser('],
};

(async () => {
  const lire = (f) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null);
  const texte = lire(F), ui = lire(F_UI), journal = lire(F_J);
  const base = await controles({ texte, ui, journal });
  let ko = 0;
  for (const c of base) { if (!c.ok) ko++; console.log((c.ok ? '✅ ' : '❌ ') + c.m + (c.ok || !c.d ? '' : '  → ' + c.d)); }
  if (process.argv.includes('--prouve')) {
    console.log('\n── preuve : mutations ──');
    for (const [nom, [de, vers]] of Object.entries(MUT)) {
      if (!texte.includes(de)) { console.log(`❌ mutation ${nom} : texte introuvable`); ko++; continue; }
      const r = (await controles({ texte: texte.split(de).join(vers), ui, journal })).filter((x) => !x.ok);
      if (!r.length) ko++; console.log(`${r.length ? '✅' : '❌'} mutation ${nom} : ${r.length} rouge(s)${r.length ? ' — ' + r[0].m : ''}`);
    }
    for (const [nom, [de, vers]] of Object.entries(MUT_UI)) {
      if (!ui.includes(de)) { console.log(`❌ mutation ${nom} : texte introuvable`); ko++; continue; }
      const r = (await controles({ texte, ui: ui.split(de).join(vers), journal })).filter((x) => !x.ok);
      if (!r.length) ko++; console.log(`${r.length ? '✅' : '❌'} mutation ${nom} : ${r.length} rouge(s)${r.length ? ' — ' + r[0].m : ''}`);
    }
    const git = (p) => { try { return cp.execFileSync('git', ['show', `${process.env.VRM_REF_PUBLIEE || 'origin/main'}:${p}`], { cwd: RACINE, stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }).toString(); } catch (_) { return null; } };
    const r = (await controles({ texte: git('src/automatisations/annuler.js'), ui: git('src/automatisations/AnnulerGeste.jsx'), journal: git('src/ecrans/Reglages.jsx') })).filter((x) => !x.ok);
    console.log(`${r.length ? '✅' : '❌'} §6.1 sur le code d’avant : ${r.length} rouge(s)`); if (!r.length) ko++;
  }
  console.log(ko ? `\n❌ audit-annuler-geste : ${ko} rouge(s)` : `\n✅ audit-annuler-geste : ${base.length} contrôles — annuler seulement le réversible, l’ancien prix lu jamais deviné, rien si le prix a bougé, par la porte et SA confirmation`);
  process.exit(ko ? 1 : 0);
})();
