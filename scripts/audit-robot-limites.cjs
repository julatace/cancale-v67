#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  28 déc. (robot-limites) — Julien : « parle-moi des limites d'envoi des messages aux favoris… c'était vraiment très peu. Hier,
//  ça s'est arrêté assez rapidement » ; « les informations transmises par le robot ne sont vraiment pas claires et pas bonnes » ;
//  « il faut vraiment pas faire peur aux clients… il faut expliquer » ; « regarde aussi la cohérence des messages ».
//
//  On EXÉCUTE le vrai `background.js` (scripts/_fond-vm.cjs) : chaque garde du moteur des messages aux favoris est mise dans l'état
//  qui l'arrête (15 messages de l'heure, cadence ralentie par la note du compte, limite des ACTIONS, prudence, limite du jour,
//  ouverture de Vinted, autre compte, même série ailleurs, SA pause), le VRAI tour de l'agent (`piloteFavorisTick`) tourne, et la
//  phrase qu'il pose dans la série est rendue sur CHAQUE surface — le robot de vinted.fr et le panneau (table `rf_*` de vrm-ui.js),
//  « Maintenant » du robot (fond, `rjMaintenant` + `rjTexte`, 5 langues), Messages → Favoris de l'app (`robotfav.*`) :
//    L  la phrase NOMME la raison (sa clé), dit le NOMBRE de la limite quand il est su, et l'HEURE de reprise exacte ;
//    C  les surfaces disent la MÊME chose, mot pour mot, dans les 5 langues (une seule table, refabriquée par script) ;
//    D  « Pourquoi ? » dit la cadence ralentie : combien, d'habitude combien, après combien de refus, retour normal à l'heure
//       que le carnet donne (vérifiée : la note y repasse à 100 %, une minute avant pas encore) ;
//    T  aucune phrase du robot, du panneau ni de la notification de frein n'emploie un mot qui fait peur (liste ci-dessous).
//  Aucune donnée réelle (le dépôt est public) : comptes, heures et nombres inventés.
//    node scripts/audit-robot-limites.cjs [--arbre <dossier>]   (le code d'avant : il doit être ROUGE)
//    node scripts/audit-robot-limites.cjs --prouve              (chaque règle réaffaiblie, une par une ⇒ rouge)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const arg = (n) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : ''; };
const R = arg('--arbre') ? path.resolve(arg('--arbre')) : path.join(__dirname, '..');
// Les mots qui font peur (Julien, 28 déc. : « pas "Attention", pas "Vinted bloque" ») — dans les 5 langues.
const MOTS_INTERDITS = /\b(attention|bloqu\w*|danger\w*|risque\w*|banni\w*|bannir|suspendu\w*|alerte\w*|warning|blocked|block\w*|dangerous|risk\w*|banned|suspended|alert\w*|atenci[oó]n|bloquead\w*|peligro\w*|riesgo\w*|banead\w*|suspendid\w*|attenzione|blocc\w*|pericol\w*|rischi\w*|bannat\w*|sospes\w*|achtung|gesperrt|sperr\w*|gefahr\w*|risiko\w*|warnung\w*|blockiert\w*)/i;
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const MUTATIONS = {
  // le tour de l'agent ne dit plus que « jour / heure / sorte », comme avant (ouverture, autre compte, série : muets ; actions dites « messages »)
  muet: ['fond', 'const ev = GARDES_APP.rfArretDeGarde(av, ce, maintenant); if (ev) await rfNoter(uid, ev);',
    "if (av.quoi === 'jour' || av.quoi === 'heure' || av.quoi === 'sorte') await rfNoter(uid, { quoi: 'arret', code: av.quoi === 'jour' ? 'jour' : 'quota', jusqua: maintenant + av.ms, max: Number(av.limite) || 0 });"],
  // la cadence ralentie dite comme « ta limite »
  reduite: ['fond', 'max < reg ? "reduite" : "quota"', 'max < reg ? "quota" : "quota"'],
  // la limite des ACTIONS dite comme une limite de messages
  actions: ['fond', 'av.prudence ? "prudence" : "actions"', 'av.prudence ? "prudence" : "quota"'],
  // « Maintenant » ne dit plus l'arrêt des favoris (« Rien en cours » pendant que rien ne part)
  maintenant: ['fond', 'if (sf && sf.etat === "arret" && sf.code && sf.code !== "eteint")', 'if (false)'],
  // « Pourquoi ? » ne dit plus la cadence ralentie
  pourquoi: ['fond', 'if (cd && rjEnt(cd.nf) != null', 'if (false && cd && rjEnt(cd.nf) != null'],
  // l'heure de retour normal mal calculée (la première borne venue, pas celle où la note repasse à 100 %)
  retour: ['fond', 'if (n2.pct >= 100) { h = c + 1000; break; }', '{ h = c + 1000; break; }'],
  // (31 déc.) la montée en douceur remise : un compte récent de 2 j s'arrête à 5/h (« même pour les nouveaux » défait)
  montee: ['fond', 'const MONTEE_RETIREE = true;', 'const MONTEE_RETIREE = false;'],
  // un mot qui fait peur revient dans une phrase du robot
  peur: ['src/i18n/langues/fr/robotFavoris15dec.js', '"robotfav.arret_vinted": "Pause de prudence', '"robotfav.arret_vinted": "Attention : Vinted bloque · Pause de prudence'],
  // la table du panneau diverge de celle de l'app (copie à la main)
  copie: ['vinted-sync-extension/vrm-ui.js', '"arret_quota_n":{"fr":"{n} messages envoyés cette heure-ci, c’est la limite.', '"arret_quota_n":{"fr":"{n} messages cette heure, c’est ta limite.'],
};
if (process.argv.includes('--prouve')) {
  let rouges = 0;
  for (const nom of Object.keys(MUTATIONS)) {
    let code = 0; try { execFileSync('node', [__filename, '--mutation', nom], { stdio: 'pipe' }); } catch (e) { code = e.status || 1; }
    if (code) rouges++;
    console.log(`${code ? '✅' : '❌'} mutation « ${nom} » ${code ? 'passe au rouge' : 'reste VERTE'}`);
  }
  console.log(`\n${rouges}/${Object.keys(MUTATIONS).length} mutations rouges`);
  process.exit(rouges === Object.keys(MUTATIONS).length ? 0 : 1);
}
const mut = arg('--mutation');
let SRC = path.join(R, 'vinted-sync-extension', 'background.js'), UI = path.join(R, 'vinted-sync-extension', 'vrm-ui.js'), LANG = path.join(R, 'src', 'i18n', 'langues'), tmp = '';
if (mut) {
  const [ou, de, vers] = MUTATIONS[mut] || (console.log('mutation inconnue'), process.exit(2));
  const f = ou === 'fond' ? SRC : path.join(R, ou), s = fs.readFileSync(f, 'utf8');
  if (s.split(de).length !== 2) { console.log(`❌ ancre de « ${mut} » trouvée ${s.split(de).length - 1} fois`); process.exit(0); }   // 0 ⇒ « reste verte » : la preuve échoue
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-limites-'));
  const cible = path.join(tmp, path.basename(f));
  if (ou.startsWith('src/i18n/')) { LANG = path.join(tmp, 'langues'); fs.cpSync(path.join(R, 'src', 'i18n', 'langues'), LANG, { recursive: true }); fs.writeFileSync(path.join(LANG, path.relative(path.join(R, 'src', 'i18n', 'langues'), f)), s.replace(de, vers)); }
  else { fs.writeFileSync(cible, s.replace(de, vers)); if (ou === 'fond') SRC = cible; else UI = cible; }
}
process.on('exit', () => { if (tmp) try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });
const { faireFond } = require(path.join(__dirname, '_fond-vm.cjs'));
let ok = 0, ko = 0;
const dit = (bon, quoi, det) => { if (bon) ok++; else ko++; console.log(`  ${bon ? '✅' : '❌'} ${quoi}${!bon && det !== undefined ? ' — ' + (typeof det === 'string' ? det : JSON.stringify(det)) : ''}`); };
const net = (t) => String(t == null ? '' : t).replace(/[\u00a0\u202f]/g, ' ');
const M = 60000, H = 36e5;
const T0 = Date.parse('2026-12-27T15:00:00Z');   // inventé
const U = '111';                                   // le compte connecté du banc (inventé)
const LOC = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' };
const hm = (ms, l = 'fr') => net(new Intl.DateTimeFormat(LOC[l], { hour: '2-digit', minute: '2-digit' }).format(new Date(ms)));

(async () => {
  // ── Les tables : l'app (src/i18n), l'extension (le bloc refabriqué de vrm-ui.js) ─────────────────────────────────────────────
  const APP = {}, APPRJ = {};
  for (const l of LANGUES) {
    const fav = path.join(LANG, l, 'robotFavoris15dec.js'), rj = path.join(LANG, l, 'robotJournal.js');
    APP[l] = fs.existsSync(fav) ? (await import(pathToFileURL(fav).href + '?' + Date.now())).default : {};
    APPRJ[l] = fs.existsSync(rj) ? (await import(pathToFileURL(rj).href + '?' + Date.now())).default : {};
  }
  const ui = fs.readFileSync(UI, 'utf8');
  let EXT = {};
  { const m = /const RF_MOTS = (\{.*\});/.exec(ui); if (m) try { EXT = JSON.parse(m[1]); } catch (_) { EXT = {}; } }
  // l'extension écrit `rf_<clé>` (vrm-ui.js `rfTexte`) : même gabarit, mêmes heures.
  const remplir = (s, v) => { let x = String(s); for (const k of Object.keys(v || {})) x = x.split('{' + k + '}').join(String(v[k])); return x; };
  const heureDe = (ms, l, t) => { const d = new Date(Number(ms)); const auj = new Date(t).toDateString() === d.toDateString(); return net(new Intl.DateTimeFormat(LOC[l], auj ? { hour: '2-digit', minute: '2-digit' } : { weekday: 'short', hour: '2-digit', minute: '2-digit' }).format(d)); };
  const vals = (p, l, t) => { const v = Object.assign({}, p.v || {}); if (v.h != null) v.h = heureDe(v.h, l, t); if (v.d != null) v.d = Math.max(1, Math.ceil((Number(v.d) - t) / 60000)); return v; };
  const texteApp = (p, l, t) => { const s = APP[l]['robotfav.' + p.cle]; return typeof s === 'string' ? net(remplir(s, vals(p, l, t))) : ''; };
  const texteExt = (p, l, t) => { const o = EXT[p.cle]; return o && typeof o[l] === 'string' ? net(remplir(o[l], vals(p, l, t))) : ''; };

  // ── Le fond, monté ────────────────────────────────────────────────────────────────────────────────────────────────────────────
  const monter = () => {
    const store = {};
    const f = faireFond({ src: SRC, store, lignes: {} });
    vm.runInContext('(function(){ var r = Date.now; Date.now = function(){ return globalThis.__t || r(); }; })();', f.ctx);
    f.ctx.__t = T0;
    return { f, store, G: vm.runInContext('GARDES_APP', f.ctx) };
  };
  const base = monter();
  const G = base.G;
  dit(!!(G && typeof G.rfArretDeGarde === 'function'), 'R0 la règle « quelle attente dire » existe dans le fond (rfArretDeGarde)');

  // ── L · chaque garde, le VRAI tour de l'agent, la phrase posée ────────────────────────────────────────────────────────────────
  // Une série annoncée (4 nouveaux favoris), l'agent allumé chez VRM, le compte de l'onglet : le tour s'arrête à la garde voulue.
  const serieAnnonce = { v: 1, id: 'sbanc', debut: T0 - 5 * M, total: 4, faits: 1, messages: 1, lots: 0, lotPour: '', sautes: 0, etat: 'cours', code: '', jusqua: 0, premier: 0, n: 2, at: T0 - M };
  const cas = [
    { nom: '15 messages de l’heure (la limite de Vinted)', cle: 'arret_quota_n', n: 15, poser: (s) => { s.vrmSortes = { [U]: { favori: Array.from({ length: 15 }, (_, i) => T0 - 50 * M + i * M), at: T0 } }; }, h: T0 + 10 * M },
    { nom: 'cadence ralentie par la note (6 refus 403 en 24 h ⇒ note 40 ⇒ 3/h)', cle: 'arret_reduite_n', n: 3, poser: (s) => { s.vrmCarnet = { [U]: Array.from({ length: 6 }, (_, i) => ({ t: T0 - (i + 1) * H, s: '403' })) }; s.vrmSortes = { [U]: { favori: [T0 - 40 * M, T0 - 39 * M, T0 - 38 * M], at: T0 } }; }, h: T0 + 20 * M },
    { nom: '45 actions de l’heure (pas des messages)', cle: 'arret_actions_n', n: 45, poser: (s) => { s.vrmActions = { [U]: Array.from({ length: 45 }, () => T0 - 55 * M) }; }, h: T0 + 5 * M },
    { nom: 'prudence 24 h après un refus (20 actions/h)', cle: 'arret_prudence_n', n: 20, poser: (s) => { s.vrmPrudence = { [U]: { jusqua: T0 + 20 * H, depuis: T0 - 4 * H } }; s.vrmActions = { [U]: Array.from({ length: 20 }, () => T0 - 30 * M) }; }, h: T0 + 30 * M },
    // (31 déc.) la montée en douceur est RETIRÉE (Julien : « 38 minutes pour une publication… même pour les nouveaux ») : un compte
    //   récent ne s'arrête plus qu'aux gardes de tous — ici la prudence (20/h), dite « prudence », jamais « compte récent ».
    { nom: 'compte récent (2 j) en prudence après un refus (20 actions/h, pas de rodage)', cle: 'arret_prudence_n', n: 20, poser: (s) => { s.vrmMontee = { [U]: { at: T0, debut: T0 - 2 * 864e5 } }; s.vrmPrudence = { [U]: { jusqua: T0 + 20 * H, depuis: T0 - 4 * H } }; s.vrmActions = { [U]: Array.from({ length: 20 }, () => T0 - 20 * M) }; }, h: T0 + 40 * M },
    { nom: 'compte récent (2 j), 5 actions de l’heure : PAS arrêté (« même pour les nouveaux »)', pas: 'arret_rodage_n', poser: (s) => { s.vrmMontee = { [U]: { at: T0, debut: T0 - 2 * 864e5 } }; s.vrmActions = { [U]: Array.from({ length: 5 }, () => T0 - 20 * M) }; } },
    { nom: 'limite du jour (150 actions aujourd’hui)', cle: 'arret_jour_n', n: 150, poser: (s, f) => { s.vrmJourTire = { [U]: { d: f.ctx.jourParis(T0), f: 0.75 } }; s.vrmActionsJour = { [U]: Array.from({ length: 145 }, () => T0 - 2 * H) }; }, hf: (f) => f.ctx.finJourParis(T0) },
    { nom: 'Vinted vient d’être ouvert', cle: 'arret_attente_ouverture', poser: (s) => { s.vrmOuverture = { [U]: { depuis: T0 - M, attente: 4 * M } }; }, h: T0 + 3 * M },
    { nom: 'un autre compte vient d’agir', cle: 'arret_attente_autre', poser: (s) => { s.vrmVerrouCompte = { uid: '222', jusqua: T0 + 7 * M, at: T0 - 3 * M }; }, h: T0 + 7 * M },
    { nom: 'la même série sur un autre compte', cle: 'arret_attente_serie', poser: (s) => { s.vrmSeries = { favori: { uid: '222', dernier: T0 - 10 * M, ecart: 35 * M, at: T0 - 10 * M } }; }, h: T0 + 25 * M },
  ];
  for (const c of cas) {
    const { f, store } = monter();
    store.vrmPiloteFavoris = { relu: { [U]: { actif: true, pause: false, lot: true, at: T0 } }, prochain: 0 };
    store.vrmRobotFavoris = { [U]: serieAnnonce };
    c.poser(store, f);
    if (c.hf) c.h = c.hf(f);
    f.ctx.compteOngletPourAuto = async () => U;
    f.ctx.lireEtatFavorisCarte = async () => null;
    f.ctx.precieuxBloque = async () => false;
    f.ctx.clocheAgentSiDue = async () => ({ etat: 'pas_due' });
    f.ctx.horsLigne = () => false;
    let r = null; try { r = await f.ctx.piloteFavorisTick(T0); } catch (e) { r = { erreur: String(e && e.message || e) }; }
    await f.ctx._rfFil;
    const serie = G.rfLue(store.vrmRobotFavoris && store.vrmRobotFavoris[U]);
    const ph = serie ? (G.rfPhrases(serie, T0) || [])[0] : null;
    if (c.pas) {
      const arrete = !!(serie && serie.etat === 'arret') || !!(ph && /^arret_/.test(ph.cle));
      dit(!arrete && !(ph && ph.cle === c.pas), `L ${c.nom} ⇒ la série continue, jamais « ${c.pas} »`, { tour: r, phrase: ph, serie: serie && { etat: serie.etat, code: serie.code } });
      continue;
    }
    dit(ph && ph.cle === c.cle, `L ${c.nom} ⇒ la phrase « ${c.cle} »`, { tour: r, phrase: ph, serie: serie && { etat: serie.etat, code: serie.code, max: serie.max, w: serie.w } });
    if (!ph) continue;
    const fr = texteApp(ph, 'fr', T0);
    dit(fr.includes(hm(c.h)), `L ${c.nom} ⇒ l’heure de reprise exacte (${hm(c.h)})`, fr);
    if (c.n) dit(new RegExp('(^|\\D)' + c.n + '(\\D|$)').test(fr), `L ${c.nom} ⇒ le nombre de la limite (${c.n})`, fr);
    // C · la même phrase sur chaque surface, 5 langues : panneau / robot de la page (rf_*), Messages → Favoris (robotfav.*), « Maintenant » du fond
    const faits = { site: 'vinted', relie: true, ta: 0, file: { pause: '', cours: null, prochain: null, n: 0 }, depassee: false, sante: { etat: 'bon', raison: 'bon' }, pause: null, favoris: serie };
    const m = G.rjMaintenant(faits, T0);
    for (const l of LANGUES) {
      const a = texteApp(ph, l, T0), e = texteExt(ph, l, T0);
      const tr = f.ctx.rjTraduire(l), mt = net(G.rjTexte(m, tr, LOC[l], T0));
      dit(!!a && a === e && a === mt, `C ${c.nom} · ${l} : app = panneau = « Maintenant »`, { app: a, panneau: e, maintenant: mt });
    }
  }

  // ── Les arrêts posés AILLEURS que les gardes (pause de Vinted, SA pause, session, vérification) : la même règle de phrase ──────
  {
    const pz = T0 + 95 * M;
    const s = G.rfSuivante(serieAnnonce, { quoi: 'arret', code: 'vinted', jusqua: pz }, T0);
    const ph = (G.rfPhrases(s, T0) || [])[0];
    const fr = ph ? texteApp(ph, 'fr', T0) : '';
    dit(ph && ph.cle === 'arret_vinted' && fr.includes(hm(pz)) && /prudence/i.test(fr) && /rien à faire/i.test(fr), 'L pause de Vinted (403/429) ⇒ « Pause de prudence jusqu’à HH:MM … Rien à faire »', fr);
    const ev = G.rfArretDeGarde({ ms: 60000, quoi: 'file-pause' }, null, T0);
    dit(ev && ev.code === 'pause', 'L SA pause (« Pause après celle-ci ») ⇒ « En pause (ton choix) », jamais « courte pause de VRM »', ev);
    const pp = G.rjMaintenant({ site: 'vinted', relie: true, ta: 0, file: { pause: '', n: 0 }, depassee: false, sante: { etat: 'pause', raison: 'pause_vinted' }, pause: { jusqua: pz, statut: 403 } }, T0);
    const t = net(G.rjTexte(pp, base.f.ctx.rjTraduire('fr'), 'fr-FR', T0));
    dit(pp.cle === 'm_pause_403' && t.includes(hm(pz)) && /^Vinted a refusé une demande : reprise à/.test(t) && !/bloqu/i.test(t), '« Maintenant » pendant une pause 403 ⇒ « Vinted a refusé une demande : reprise à HH:MM », jamais « bloqué »', t);
  }

  // ── D · « Pourquoi ? » : la cadence ralentie, ses nombres, l'heure du retour normal ─────────────────────────────────────────────
  {
    const { f, store } = monter();
    const evs = [1, 2, 3, 5, 8, 20].map((h) => ({ t: T0 - h * H, s: '403' }));   // 6 refus en 24 h
    store.vrmCarnet = { [U]: evs };
    const cd = await f.ctx.cadencePourRobot(U, T0).catch(() => null);
    dit(cd && cd.reduite === true && cd.nf === 3 && cd.na === 10 && cd.rf === 15 && cd.ra === 50 && cd.k === '403' && cd.n === 6 && cd.hh === 24, 'D la cadence appliquée lue du moteur (note 40 ⇒ 20 %) : 3 messages et 10 actions par heure (d’habitude 15 et 50), 6 refus 403 en 24 h', cd);
    if (cd && cd.h) {
      const n1 = f.ctx.snNote({ ev: evs, masquees: [], vues: null }, cd.h), n0 = f.ctx.snNote({ ev: evs, masquees: [], vues: null }, cd.h - 2 * M);
      dit(n1.pct === 100 && n0.pct < 100, 'D le retour normal est l’instant où la note repasse à 100 % (une minute avant : pas encore)', { h: new Date(cd.h).toISOString(), avant: n0.pct, apres: n1.pct });
    } else dit(false, 'D une heure de retour normal est donnée', cd);
    const det = G.rjDetails({ site: 'vinted', sante: { h: 3, maxH: 20, j: 9, maxJ: 150 }, file: { n: 0 }, cadence: cd, envoiAt: 0, version: '5.818.0', depassee: false });
    const d = det.find((x) => /^d_cadence/.test(x.cle));
    const t = d ? net(G.rjTexte(d, f.ctx.rjTraduire('fr'), 'fr-FR', T0)) : '';
    dit(!!d && /\b3 messages\b/.test(t) && /\b10 actions\b/.test(t) && /15 et 50/.test(t) && /6 refus de Vinted \(403\)/.test(t) && cd && cd.h && t.includes(heureDe(cd.h, 'fr', T0)), 'D « Pourquoi ? » ⇒ « Rythme ralenti par VRM : 3 messages et 10 actions par heure (d’habitude 15 et 50), après 6 refus… retour normal vers HH:MM »', t);
    const m = G.rjMaintenant({ site: 'vinted', relie: true, ta: 0, file: { pause: '', cours: null, prochain: null, n: 0 }, depassee: false, sante: { etat: 'attention', raison: 'refus' }, pause: null, cadence: cd }, T0);
    dit(m.cle === 'm_ralenti', '« Maintenant » ne dit jamais « tout va bien » pendant que la cadence est ralentie', m);
    for (const l of LANGUES) { const x = d ? net(G.rjTexte(d, f.ctx.rjTraduire(l), LOC[l], T0)) : ''; dit(!!x && !/\{\w+\}/.test(x), `D « Pourquoi ? » rendu en ${l}`, x); }
  }

  // ── C · une seule table : l'extension = l'app, mot pour mot ────────────────────────────────────────────────────────────────────
  {
    const cles = Object.keys(APP.fr).map((k) => k.replace(/^robotfav\./, ''));
    const diff = [];
    for (const c of cles) for (const l of LANGUES) if (!EXT[c] || EXT[c][l] !== APP[l]['robotfav.' + c]) diff.push(l + ':' + c);
    dit(cles.length > 30 && diff.length === 0, `C le panneau et le robot de la page lisent la table de l’app (${cles.length} phrases × 5 langues)`, diff.slice(0, 6));
    const restes = cles.filter((c) => new RegExp('^    rf_' + c + ': \\{', 'm').test(ui));
    dit(restes.length === 0, 'C aucune copie à la main de ces phrases dans vrm-ui.js', restes);
    const fond = [];
    for (const l of LANGUES) { const tb = G['RF_' + l.toUpperCase()] || {}; for (const k of Object.keys(APP[l])) if (tb[k] !== APP[l][k]) fond.push(l + ':' + k); }
    dit(fond.length === 0 && Object.keys(G.RF_FR || {}).length > 30, 'C le fond (« Maintenant ») a la même table, 5 langues', fond.slice(0, 6));
    // Chaque code d'arrêt a sa phrase dans les 5 langues (aucun état muet ni « undefined »).
    const muets = [];
    for (const code of G.RF_CODES_ARRET || []) for (const v of [{ jusqua: T0 + H, max: 7 }, { jusqua: T0 + H }, { jusqua: 0 }]) for (const w of code === 'attente' ? ['ouverture', 'autre', 'serie', 'pause'] : ['']) {
      const s = G.rfSuivante(serieAnnonce, Object.assign({ quoi: 'arret', code, w }, v), T0);
      const ph = s && (G.rfPhrases(s, T0) || [])[0];
      for (const l of LANGUES) { const x = ph ? texteApp(ph, l, T0) : ''; if (!x || /\{\w+\}|undefined/.test(x)) muets.push(`${code}${w ? ':' + w : ''}:${l}`); }
    }
    dit((G.RF_CODES_ARRET || []).length > 15 && muets.length === 0, 'C chaque arrêt du moteur a sa phrase dans les 5 langues', muets.slice(0, 8));
  }

  // ── T · le ton : aucune phrase du robot, du panneau, de la notification de frein ne fait peur ─────────────────────────────────
  {
    const fautes = [];
    for (const l of LANGUES) for (const tb of [APP[l], APPRJ[l]]) for (const [k, v] of Object.entries(tb || {})) if (MOTS_INTERDITS.test(String(v))) fautes.push(`${l} ${k} : ${v}`);
    for (const [c, o] of Object.entries(EXT)) for (const l of LANGUES) if (MOTS_INTERDITS.test(String(o[l] || ''))) fautes.push(`ext rf_${c} ${l} : ${o[l]}`);
    for (const m of ui.matchAll(/^    (sa_\w+): (\{.*\}),?\s*$/gm)) { let o = null; try { o = Function('return ' + m[2])(); } catch (_) { o = null; } for (const [l, v] of Object.entries(o || {})) if (MOTS_INTERDITS.test(String(v))) fautes.push(`ext ${m[1]} ${l} : ${v}`); }
    const notif = fs.readFileSync(path.join(R, 'api', '_lib', 'notif-sortes.js'), 'utf8');
    for (const m of notif.matchAll(/arretFrein: '([^']*)', arretFreinCorps: \(h\) => `([^`]*)`/g)) for (const v of [m[1], m[2]]) if (MOTS_INTERDITS.test(v) || /frein|brems|frena|rallenta VRM|slowing VRM/i.test(v)) fautes.push('notif : ' + v);
    dit(fautes.length === 0, 'T aucun mot qui fait peur (attention, bloqué, danger, risque, banni, suspendu… en 5 langues) dans le robot, le panneau, la notification', fautes.slice(0, 8));
  }

  console.log(`\n${ok} ✅  ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ banc tombé :', e && e.stack || e); process.exit(1); });
