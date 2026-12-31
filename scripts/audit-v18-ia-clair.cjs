#!/usr/bin/env node
// audit-v18-ia-clair — L'IA, DITE PARTOUT PAREIL (27 déc. 2026, Julien : « on ne sait pas trop ce que l'IA fait, c'est un peu chiant. Il faut vraiment
// qu'on soit au courant de tout. »). EXÉCUTE la règle partagée (src/ia/iaClair.js), le dessin de l'extension (vrm-ui.js) et les gestes du vrai
// background.js (« Refaire », l'aperçu). `--recopie` : recopie la règle et les mots de l'app dans l'extension. `--mutation` : chaque règle réaffaiblie ⇒ rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const R = path.join(__dirname, '..'), LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const motsApp = (rac) => { const o = {}; for (const l of LANGUES) { const t = fs.readFileSync(path.join(rac, `src/i18n/langues/${l}/iaClair.js`), 'utf8'); o[l] = new Function(t.replace(/^export default/m, 'return'))(); } return o; };
const blocMots = (rac) => { const M = motsApp(rac); return Object.keys(M.fr).map((k) => `    iac_${k.slice(4).replace(/\./g, '_')}: { ${LANGUES.map((l) => `${l}: ${JSON.stringify(M[l][k])}`).join(', ')} },`).join('\n'); };
const blocRegle = (rac) => { const t = fs.readFileSync(path.join(rac, 'src/ia/iaClair.js'), 'utf8'); return t.slice(t.indexOf('// <ia-clair-regle>'), t.indexOf('// </ia-clair-regle>') + 23).replace(/^export /gm, '').split('\n').map((l) => (l ? '  ' + l : l)).join('\n'); };
const RE_REGLE = /  \/\/ <ia-clair-regle>[\s\S]*?\/\/ <\/ia-clair-regle>/, RE_MOTS = /    \/\/ <ia-clair-mots>[^\n]*\n[\s\S]*?    \/\/ <\/ia-clair-mots>/;
if (process.argv.includes('--recopie')) {
  const p = path.join(R, 'vinted-sync-extension/vrm-ui.js'); let s = fs.readFileSync(p, 'utf8');
  s = s.replace(RE_REGLE, () => blocRegle(R)).replace(RE_MOTS, () => '    // <ia-clair-mots> — COPIE de src/i18n/langues/*/iaClair.js (node scripts/audit-v18-ia-clair.cjs --recopie). Ne pas modifier ici.\n' + blocMots(R) + '\n    // </ia-clair-mots>');
  fs.writeFileSync(p, s); console.log('recopié'); process.exit(0);
}
let muet = false;
async function controler(rac) {
  let ko = 0; const dit = (c, m, d) => { if (!c) ko++; if (!muet) console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || d === undefined ? '' : ' → ' + JSON.stringify(d).slice(0, 500))); };
  const lire = (p) => { try { return fs.readFileSync(path.join(rac, p), 'utf8'); } catch (_) { return ''; } }, essai = async (m, f) => { try { await f(); } catch (e) { dit(false, m, String(e && e.message)); } };
  // R — la règle
  await essai('R la règle partagée', async () => {
    const I = await import('file://' + path.join(rac, 'src/ia/iaClair.js') + '?v=' + Math.random()); const c = (u, t) => ({ utilise: u, total: t }), pro = (r, a) => ({ actif: true, branche: true, reponses: r, annonces: a });
    const k = (o) => { const m = I.moteurIa(o); return [m.k, m.u, m.t].join(); };
    dit(k({ lieu: 'reponses', chrome: 'disponible', etat: pro(c(3, 70), c(1, 9)) }) === 'chrome,,', 'R1 Chrome prêt ⇒ « IA de Google Chrome · gratuite », même avec une offre', k({ lieu: 'reponses', chrome: 'disponible', etat: pro(c(3, 70), c(1, 9)) }));
    dit(k({ lieu: 'reponses', chrome: 'absente', etat: pro(c(3, 70), c(1, 9)) }) === 'vrmN,3,70' && k({ lieu: 'annonce', chrome: 'absente', etat: pro(c(3, 70), c(1, 9)) }) === 'vrmN,1,9', 'R2 celle de VRM : le compteur de CET endroit, lu au serveur');
    dit(k({ lieu: 'reponses', chrome: 'absente', etat: pro(c(70, 70), c(1, 9)) }) === 'finies,70,70', 'R3 limite atteinte : dite');
    dit(k({ lieu: 'reponses', chrome: 'absente', etat: null }) === 'passu,,' && k({ lieu: 'reponses', chrome: 'absente', etat: pro(null, null) }) === 'passu,,', 'R4 pas lu ⇒ dit pas lu, jamais « gratuite » ni 0');
    dit(k({ lieu: 'annonce', chrome: 'disponible', etat: { offertes: true, actif: false, annonces: c(2, 9) } }) === 'chromeN,2,9' && k({ lieu: 'annonce', chrome: 'disponible', etat: { offertes: true, annonces: c(9, 9) } }) === 'finies,9,9', 'R5 annonces offertes : l’IA de Chrome est comptée aussi');
    dit(k({ lieu: 'reponses', chrome: 'disponible', etat: pro(c(1, 2), null), hors: true }) === 'hors,,' && k({ lieu: 'absence', chrome: 'disponible' }) === 'sans,,', 'R6 hors offre : dit ; la réponse d’absence est SON texte, sans IA');
    dit(I.modeIa('reponses', { actif: true }) === 'seule' && I.modeIa('reponses', { actif: false }) === 'eteinte' && I.modeIa('offres', { actif: true, essai: true }) === 'essai' && I.modeIa('annonce') === 'propose' && I.modeIa('annonce', { seule: true }) === 'publie', 'R7 envoie seule · propose · essai · éteinte · publie seule');
    const r = I.resteIa({ reponses: c(12, 70), annonces: c(11, 9) }); dit(I.resteIa(null) === null && r[0].reste === 58 && r[1].reste === 0, 'R8 ce qui reste, jamais négatif ; pas lu ⇒ null', r);
    const n = 1e12, g = I.rangerDecisionsIa([{ etat: 'prevu', du: 9, at: n }, { etat: 'prevu', du: 5, at: n }, { etat: 'prevu', essai: true, at: n }, { etat: 'au_vendeur', at: n }, { etat: 'au_vendeur', at: n - 9 * 864e5 }, { etat: 'fait', at: n }, { etat: 'saute', raison: 'role_pas_su', at: n }, { etat: 'saute', raison: 'fil_change', at: n }], n); dit(g.prevues.map((x) => x.du).join() === '5,9' && g.atoi.length === 2, 'R9 va partir (le prochain d’abord), t’attend (récent) ; un essai n’est ni l’un ni l’autre', g);
    dit(I.raisonIa({ raison: 'sans_plancher' }) === 'sansmini' && I.raisonIa({ raison: 'filtre_delai' }) === 'passur' && I.raisonIa({ raison: 'ia_quota' }) === 'quota' && I.raisonIa({ etat: 'incertain', raison: 'x' }) === 'incertain' && I.raisonIa({ raison: 'inconnue' }) === 'autre' && I.raisonIa({ etat: 'saute', raison: 'role_pas_su' }) === 'role', 'R10 pourquoi elle t’a laissé la main : une raison par code');
  });
  // T — les mots
  await essai('T les mots', async () => {
    const M = motsApp(rac), L = Object.keys(M.fr), I = await import('file://' + path.join(rac, 'src/ia/iaClair.js') + '?v=' + Math.random());
    dit(LANGUES.every((l) => Object.keys(M[l]).join() === L.join()), 'T1 les cinq langues ont les mêmes clés');
    const manque = []; for (const x of Object.keys(I.LIEUX_IA)) for (const s of ['fera', 'jamais', 'pq']) if (!M.fr[`iaC.l.${x}.${s}`]) manque.push(x + s); for (const r of ['manque', 'sansmini', 'prix', 'passur', 'risque', 'iaabsente', 'quota', 'troptard', 'eviter', 'dispo', 'lot', 'refus', 'incertain', 'autre', 'rate', 'role']) if (!M.fr['iaC.r.' + r] || !M.fr[`iaC.r.${r}.f`]) manque.push(r);
    dit(!manque.length, 'T2 chaque endroit dit ce qu’elle fait, ce qu’elle ne fera jamais, pourquoi ; chaque raison dit quoi faire', manque);
    const long = L.filter((k) => /\.(fera|jamais)$|^iaC\.r\.|^iaC\.mode/.test(k) && M.fr[k].split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length > 9); dit(!long.length, 'T3 une phrase courte par bloc', long.map((k) => M.fr[k]));
    const tout = LANGUES.flatMap((l) => Object.values(M[l])).join('\n'); dit(!/\bpaires?\b|\bpairs?\b|\bcoppia\b|à confirmer|gemini|nano|flash|gpt|claude/i.test(tout), 'T4 « article », jamais « à confirmer », jamais un nom de modèle');
    const chiffres = [...new Set((tout.replace(/\{\w+\}/g, '').match(/\d+/g) || []))].filter((x) => !['3', '20'].includes(x)); dit(!chiffres.length, 'T5 aucun quota écrit en dur (seulement l’attente de 3 à 20 minutes)', chiffres);
    const ui = lire('vinted-sync-extension/vrm-ui.js'); dit(ui.includes(blocRegle(rac)), 'T6 la règle de l’extension est celle de l’app, mot pour mot'); dit(ui.includes(blocMots(rac)), 'T7 les phrases de l’extension sont celles de l’app (5 langues)');
  });
  // P — partout où elle agit
  const B = lire('vinted-sync-extension/vrm-badge.js'), PL = [['Messages', B, /bandeIa18\('reponses', IC \? IC\.mode/], ['Automatisations', B, /bandeIa18\('reponses', IC \? IC\.mode\('reponses', \{ actif: !!\(Rb/], ['Réécriture', B, /bandeIa18\('reecriture', 'propose'\)/], ['Offres', lire('vinted-sync-extension/vrm-offres.js'), /<\/header>\$\{bandeIA\(\)\}/], ['Photos en vrac', lire('vinted-sync-extension/vrm-vrac.js'), /\$\{bandeIA\(\)\}\$\{choixEtat\('lot'\)\}/], ['Fiche à publier', lire('vinted-sync-extension/vrm-publier.js'), /return `\$\{bandeIa18\(\)\}<div class="pb-btns"/],
    ['app · réponses', lire('src/automatisations/ReglagesReponses.jsx'), /<IaClair lieu="reponses" actif=/], ['app · nouvel article', lire('src/enAttente/EnAttente.jsx'), /motIA === 'ia' \? <IaClair lieu="annonce"/], ['app · série', lire('src/serie/Serie.jsx'), /a\.mode === 'ia' \? <IaClair lieu="annonce"/], ['app · eBay', lire('src/ebay/publierIa/AidesIaEbay.jsx'), /<IaClair lieu="annonce"/], ['app · prix', lire('src/publier/AnnonceAutonome.jsx'), /p\.source === 'ia' \? <IaClair lieu="prix"/], ['app · republier', lire('src/republier/ReglagesRepub.jsx'), /<IaClair lieu="reecriture"/], ['app · relances', lire('src/automatisations/FeuilleGuide.jsx'), /<IaClair lieu="relances"/], ['app · absence', lire('src/vacances/VacancesPartout.jsx'), /<IaClair lieu="absence" actif=\{B\.repondre/], ['app · atelier', lire('src/atelier/Atelier.jsx'), /<IaClair lieu="annonce"/]];
  const sans = PL.filter(([, t, re]) => !re.test(t)).map((x) => x[0]); dit(!sans.length, `P1 la même bande aux ${PL.length} endroits où l’IA écrit`, sans);
  dit(/data-ia18-accueil/.test(B) && /* (31 déc.) depuis 8b98d56851 « L’IA » est une rangée de « Ce qui tourne » (plus sous les nombres) */ /carreau\('mz-4', esc\(TU\('tu17b_tourne'\)\)[^\n]*\(H\.ia \|\| ''\) \+ autos\)/.test(lire('vinted-sync-extension/vrm-accueil.js')) && /pg9_activite: \{ fr: "L’IA"/.test(lire('vinted-sync-extension/vrm-ui.js')) && /libelle: tr\('iaC\.nom'\)/.test(lire('src/App.jsx')), 'P2 « L’IA » à un toucher : l’Accueil et la colonne de l’extension, le Menu de l’app');
  dit(/quoi: 'annuler', id \}, \(r\) => \{ lireIaR9\(true\); if \(!\(r && r\.ok\)\) return/.test(B), 'P3 « Modifier » : le départ est annulé d’abord ; pas annulé ⇒ le texte n’est pas repris (jamais deux envois)');
  // U — le dessin de l'extension, exécuté
  await essai('U le dessin', async () => {
    const c = vm.createContext({ navigator: { language: 'fr-FR', userAgent: 'x', maxTouchPoints: 0 }, console, setTimeout, clearTimeout, URL, chrome: { runtime: { getURL: (x) => x }, storage: { local: { get() {} }, onChanged: { addListener() {} } }, i18n: { getUILanguage: () => 'fr' } }, document: { documentElement: {}, addEventListener() {} } }); c.globalThis = c; c.window = c;
    vm.runInContext(lire('vinted-sync-extension/vrm-ui.js'), c); const I = c.VRM_UI.iaClair, h = I.bande({ lieu: 'reponses', mode: 'seule', moteur: { k: 'vrmN', u: 4, t: 70 } });
    dit(/Envoie seule/.test(h) && /Jamais sous ton prix minimum/.test(h) && /IA de VRM · incluse, 4 sur 70 ce mois-ci/.test(h) && /aria-expanded="false"/.test(h) && / hidden/.test(h), 'U1 la bande : envoie seule, jamais, quelle IA, le reste replié', h.slice(0, 300)); I.pq('reponses'); dit(/aria-expanded="true"/.test(I.bande({ lieu: 'reponses', mode: 'seule' })), 'U2 « Pourquoi ? » s’ouvre et reste ouvert');
    dit(/aria-label="Refaire ce texte"/.test(I.refaire('data-x')) && /disabled/.test(I.refaire('data-x', true)) && /width:44px;height:44px/.test(I.CSS), 'U3 la flèche : nommée, 44 px, pas deux demandes à la fois');
  });
  // G — les gestes du vrai fond (« Refaire », l'aperçu)
  await essai('G les gestes du fond', async () => {
    const { faireFond } = require('./_fond-vm.cjs'), A = fs.readFileSync(path.join(R, 'scripts/audit-ia-conv-recentes.cjs'), 'utf8');
    const { monter, U, UID } = new Function('faireFond', 'SRC', "const UID = '111', U = '0b2c3d4e-5f60-4a1b-9c2d-3e4f5a6b7c8d', IT = 7001, ACC = { vinted_user_id: UID, domain: 'www.vinted.fr', login: 'banc' };\n" + A.slice(A.indexOf('const iso ='), A.indexOf('const ecr =')) + '\nreturn { monter, U, UID };')(faireFond, path.join(rac, 'vinted-sync-extension/background.js'));
    const S = { tab: { id: 7, url: 'https://www.vinted.fr/' } }, envois = (f) => f.j.vinted.filter((v) => v.methode !== 'GET').length, reel = { repondreAcheteurs: { actif: true, allumeAt: 1 } };
    const f = monter({ sect: reel }); vm.runInContext('Math.random = () => 0', f.ctx); let calme = true;   /* le hasard figé : sans la mémoire de l'ancien texte, « Refaire » rendrait le même */ f.ctx.garde = async () => (calme ? { ok: false, code: 'discretion', quoi: 'calme', attendreMs: 90000, error: 'Moment calme' } : null); await f.ctx.raTick(UID); let j = await f.ctx.raJournal(UID); const e0 = j[0];
    f.ctx.offresTick = async () => {}; let r = await f.ctx.raCarte({ quoi: 'refaire', id: e0.id }, S); j = await f.ctx.raJournal(UID); dit(r && r.ok && j.length === 1 && j[0].etat === 'attente' && !j[0].texte && !envois(f), 'G1 « Refaire » : la réponse prévue ne part plus, elle est réécrite', [r, j]);
    await f.ctx.raTick(UID); j = await f.ctx.raJournal(UID); dit(j.length === 1 && j[0].etat === 'prevu' && j[0].texte && j[0].texte !== e0.texte && Number(j[0].du) > Date.now() - 1000 && !envois(f), 'G2 un AUTRE texte, une seule réponse, rien n’est parti', [e0.texte, j]);
    r = await f.ctx.raCarte({ quoi: 'annuler', id: j[0].id }, S); calme = false; await f.ctx.raTick(UID); dit(r && r.ok && !envois(f), 'G3 annulée : elle ne part jamais, même après', envois(f));
    r = await f.ctx.raCarte({ quoi: 'refaire', id: j[0].id }, S); dit(r && r.ok === false, 'G4 refaire une réponse qui n’est plus prévue : refusé');
    const g = monter({}); r = await g.ctx.raCarte({ quoi: 'apercu', exemple: 'Bonjour, elle est toujours disponible ?' }, S); const jg = await g.ctx.raJournal(UID); dit(r && r.ok && r.reel === true && r.texte && r.qui === 'lea_banc' && !envois(g) && !(jg || []).length, 'G5 l’aperçu avant d’allumer : une VRAIE question reçue, sa vraie réponse, rien d’envoyé ni de prévu', [r, jg]);
    const v = await g.ctx.iaVue({ comptes: true }, S); dit(v && v.ok && v.etat === null && v.comptes == null, 'G6 quelle IA : serveur pas joint ⇒ « pas lu » (null), jamais un compteur inventé ; 31 déc. <un-compte-regle> (Julien : « il n\u2019y ait vraiment que les gens du compte Vinted connecté ») : les AUTRES comptes ne sont plus donnés au panneau', v);
  });
  return ko;
}
(async () => {
  const rac = (process.argv.find((x) => x.startsWith('--racine=')) || '').slice(9) || R; const n = await controler(rac); console.log(n ? `\n${n} rouge(s)` : '\nTout est bon'); let mal = n;
  if (process.argv.includes('--mutation')) {
    const M = [['src/ia/iaClair.js', "if (!etat) return { k: 'passu', u: null, t: null };", "if (!etat) return { k: 'chrome', u: null, t: null };"], ['src/ia/iaClair.js', "{ k: u >= t ? 'finies' : 'vrmN', u, t }", "{ k: 'vrmN', u, t }"], ['src/ia/iaClair.js', "filter((x) => x && !x.essai)", 'filter((x) => x)'], ['src/i18n/langues/fr/iaClair.js', '"Jamais sous ton prix minimum."', '"Souvent sous ton prix."'],
      ['vinted-sync-extension/background.js', "if (att && att.avantTexte) deja.push(att.avantTexte);", ''], ['vinted-sync-extension/background.js', "etat: 'attente', geste: 'attente', raison: 'refaire'", "etat: 'prevu', geste: 'attente', raison: 'refaire'"], ['vinted-sync-extension/vrm-offres.js', '</header>${bandeIA()}', '</header>'], ['src/serie/Serie.jsx', 'a.mode === \'ia\' ? <IaClair lieu="annonce"/>', 'a.mode === \'x\' ? null'], ['vinted-sync-extension/vrm-ui.js', "o ? '' : ' hidden'", "''"]];
    muet = true; const d = fs.mkdtempSync(path.join(os.tmpdir(), 'iac-')); try { for (const x of ['src', 'api', 'vinted-sync-extension', 'package.json', 'public']) fs.symlinkSync(path.join(R, x), path.join(d, x));
      for (const [p, a, b] of M) { const t = fs.readFileSync(path.join(R, p), 'utf8'); if (!t.includes(a)) { mal++; console.log('  ❌ mutation introuvable : ' + p + ' ' + a.slice(0, 50)); continue; }
        const top = p.split('/')[0]; fs.unlinkSync(path.join(d, top)); fs.cpSync(path.join(R, top), path.join(d, top), { recursive: true }); fs.writeFileSync(path.join(d, p), t.split(a).join(b)); const k = await controler(d); fs.rmSync(path.join(d, top), { recursive: true }); fs.symlinkSync(path.join(R, top), path.join(d, top)); if (!k) mal++; console.log((k ? '  ✅ rouge : ' : '  ❌ VERT : ') + p + ' · ' + a.slice(0, 60)); } } finally { fs.rmSync(d, { recursive: true, force: true }); }
  }
  process.exit(mal ? 1 : 0);
})();
