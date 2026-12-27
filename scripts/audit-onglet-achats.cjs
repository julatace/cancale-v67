// ════════════════════════════════════════════════════════════════════════
//  AUDIT « ONGLET ACHATS » (21 déc., ext. 5.744 `ongletachats`)
//
//  Julien : « dans l'extension les favoris, les annonces, les ventes et les achats […] un onglet achat dédié, avec déjà
//  tous les achats des comptes, comme ça on voit si l'extension capte bien ». Le VRAI background.js (`_fond-vm.cjs`)
//  sur une fausse base À LA FORME RÉELLE (scripts/bancs/_onglet-achats-donnees.cjs, tout inventé) :
//   A. tous ses comptes Vinted, le compte de l'onglet d'abord, puis les autres (le plus récent achat d'abord) ;
//      du plus récent au plus ancien dans chaque groupe ;
//   B. une lecture honnête : lu (heure), jamais lu (aucune liste ⇒ jamais « aucun achat »), base muette ⇒ « pas su »
//      (jamais `[]` présenté comme lu, §4.1) ; le compte de l'onglet périmé est relu dans le budget (`retourSurVinted`) ;
//   C. l'état d'un achat : point relais avec SON point et SON code (par n° de transaction), reçu, payé — `needs_action`
//      d'un ACHAT n'est jamais « expédié » ni « à expédier » (§5 colis) —, statut inconnu ⇒ « pas_su » ;
//   D. Kops (offre à 20 € SEULEMENT, `kopsDansOffre`) relié par IDENTITÉ : n° de transaction, n° de suivi ; le MÊME
//      TITRE ne relie rien ; un code porté par deux achats ne relie rien (ambigu) ; un compte vu seulement par Kops a
//      son groupe ; offre Extension ⇒ rien de Kops ; offre pas lue ⇒ « pas-su » ;
//   E. le panneau : l'onglet Achats existe (ONGLETS5, barre, PAGES6), le bandeau « Autorise VRM à lire tes comptes
//      d'achat » n'est plus posé sur toutes les pages (il ne vit que sur la ligne Kops de l'onglet Achats) ;
//   G. « Dans Kops, pas encore relié » : une ressemblance (même compte, mots, prix, date) PROPOSE ; UN achat ⇒ « même achat ? »,
//      deux ⇒ il choisit ; rien n'est relié avant SON toucher ; « Non » retenu par paire ; liens rangés par compte VRM ;
//   F. les textes passent par TU (5 langues) ; la capacité `ongletachats` est déclarée (version, App, cohérence).
//  `--src <background.js>` et `BANC_EXT=<dossier>` jugent une autre copie (preuve sur le code d'AVANT, §6.1).
// ════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const { fondAchats } = require('./bancs/_onglet-achats-donnees.cjs');
const RACINE = path.join(__dirname, '..');
const iSrc = process.argv.indexOf('--src');
const SRC = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(RACINE, 'vinted-sync-extension', 'background.js');
const EXT = process.env.BANC_EXT || path.dirname(SRC);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? '  → ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

(async () => {
  console.log('— A/B/C/D : le fond (`carteAchats`), offre à 20 €');
  const pro = await fondAchats({ src: SRC, plan: 'pro' });
  const r = pro.rep;
  dit(!pro.absente && r && r.ok === true, 'le fond répond à « carteAchats »', pro.absente ? 'carteAchats absente' : r);
  const G = (r && r.groupes) || [];
  const g = (id) => G.find((x) => x.id === id) || { achats: [], lecture: {} };
  dit(G.map((x) => x.id).join(',') === '111,222,333', 'A : TOUS ses comptes, celui de l’onglet d’abord, puis le plus récent achat', G.map((x) => x.id));
  dit(g('111').ici === true && g('222').ici === false, 'A : le compte de l’onglet est marqué « ici », et lui seul');
  const dates = g('111').achats.map((a) => a.date);
  dit(dates.length === 4 && dates.every((d, i) => i === 0 || dates[i - 1] >= d), 'A : du plus récent au plus ancien dans le groupe', dates);
  dit(g('111').lecture.etat === 'lu' && Number(g('111').lecture.at) > 0 && g('111').total === 31, 'B : lu, avec son heure et le total lu (31)', g('111').lecture);
  dit(g('333').lecture.etat === 'jamais' && g('333').achats.length === 0 && g('333').total === null, 'B : jamais lu ⇒ « jamais », total inconnu (pas 0)', g('333'));
  dit(pro.relus.length === 0, 'B : un compte de l’onglet lu il y a 10 min n’est pas relu', pro.relus);
  const a1 = g('111').achats.find((a) => a.tx === '5001001') || {};
  dit(a1.etat === 'relais' && a1.code === '482913' && a1.relais === 'Tabac du Port, Vannes' && a1.suivi === 'MR48291300' && a1.transporteur === 'Mondial Relay', 'C : au point relais, SON point, SON code, SON suivi (par n° de transaction)', a1);
  const a3 = g('111').achats.find((a) => a.tx === '5001003') || {};
  dit(a3.etat === 'paye', 'C : `needs_action` + « bordereau envoyé au vendeur » sur un ACHAT ⇒ payé (jamais expédié)', a3.etat);
  dit((g('111').achats.find((a) => a.tx === '5001002') || {}).etat === 'recu', 'C : « Commande finalisée » (completed) ⇒ reçu');
  dit((g('111').achats.find((a) => a.tx === '5001004') || {}).etat === 'pas_su', 'C : statut jamais vu ⇒ « pas su », jamais deviné');
  dit((g('222').achats.find((a) => a.tx === '5002001') || {}).etat === 'expedie' && (g('222').achats.find((a) => a.tx === '5002002') || {}).etat === 'annule', 'C : en transit ⇒ expédié ; annulée ⇒ annulé (même avec un code rangé)');
  const k2 = (g('111').achats.find((a) => a.tx === '5001002') || {});
  dit(r && r.kops && r.kops.etat === 'oui' && k2.kops && k2.kopsPar === 'tx', 'D : Kops relié par n° de transaction (offre à 20 €)', k2.kops || (r && r.kops));
  const k3 = (g('222').achats.find((a) => a.tx === '5002001') || {});
  dit(k3.kops && k3.kopsPar === 'suivi', 'D : Kops relié par n° de suivi (aucun n° de transaction chez Kops)', k3);
  const a4 = g('111').achats.find((a) => a.tx === '5001004') || {};
  dit(!a1.kops && !a4.kops && ['5009999', '5009998'].every((tx) => (g('111').kopsSeuls || []).some((k) => k.tx === tx)), 'D : le MÊME TITRE ne relie rien, même unique (montré à part, sous son compte)', { a1: a1.kops, a4: a4.kops, seuls: g('111').kopsSeuls });
  const seuls444 = ((r && r.kops && r.kops.seuls) || []).find((x) => x.compteId === '444') || { achats: [] };
  dit(seuls444.achats.some((k) => k.cle === 'item:88002' && k.ambigu === true) && !g('111').achats.concat(g('222').achats).some((a) => a.kops && a.kops.cle === 'item:88002'), 'D : un code porté par deux achats ne relie rien (ambigu)', seuls444);
  dit(seuls444.achats.some((k) => k.code === 'K7Q2Z9' && k.point === 'Relais Pickup Gare'), 'D : un compte vu seulement par Kops a son groupe (point et code)', seuls444);

  console.log('— G : « Dans Kops, pas encore relié » — la ressemblance PROPOSE, SON toucher relie (§5)');
  const s111 = g('111').kopsSeuls || [];
  const k98 = s111.find((k) => k.cle === 'tx:5009998') || {}, k99 = s111.find((k) => k.cle === 'tx:5009999') || {};
  dit(k98.suggestion && k98.suggestion.tx === '5001004' && !a4.kops, 'G : ressemble à UN seul achat ⇒ la question « même achat ? » (5001004), et AUCUN lien avant son toucher', { sugg: k98.suggestion, lien: a4.kops });
  dit(!k99.suggestion && Array.isArray(k99.possibles) && k99.possibles.map((c) => c.tx).sort().join(',') === '5001001,5001003' && !a1.kops && !a3.kops, 'G : ressemble à DEUX achats ⇒ aucune question, « 2 achats possibles », rien de relié', k99);
  dit(!s111.some((k) => k.suggestion && k.suggestion.tx === '5001002') && !((r && r.kops && r.kops.seuls) || []).some((x) => x.achats.some((k) => k.suggestion || k.possibles)), 'G : jamais une suggestion vers un autre compte ni vers un achat déjà relié', s111);
  if (pro.f.ctx.achatsLier) {
    const r1 = await pro.f.ctx.achatsLier({ kops: 'tx:5009998', tx: '5001004', decision: 'relier' });
    const apres = await pro.lire();
    const a4b = ((apres.groupes || []).find((x) => x.id === '111') || { achats: [] }).achats.find((a) => a.tx === '5001004') || {};
    dit(r1 && r1.ok && a4b.kops && a4b.kops.cle === 'tx:5009998' && a4b.kopsPar === 'clic' && !(((apres.groupes || []).find((x) => x.id === '111') || {}).kopsSeuls || []).some((k) => k.cle === 'tx:5009998'), 'G : SON « Relier » ⇒ rangé, la ligne Kops se fond dans l’achat Vinted (« Kops : Payé », relié par toi)', { r1, a4b });
    const neuf = await fondAchats({ src: SRC, plan: 'pro' });
    await neuf.f.ctx.achatsLier({ kops: 'tx:5009998', tx: '5001004', decision: 'non' });
    const apresNon = await neuf.lire();
    const k98n = (((apresNon.groupes || []).find((x) => x.id === '111') || {}).kopsSeuls || []).find((k) => k.cle === 'tx:5009998') || null;
    const k98r = (((await neuf.lire()).groupes || []).find((x) => x.id === '111') || {}).kopsSeuls || [];
    dit(k98n && !k98n.suggestion && !k98n.possibles && !k98r.find((k) => k.cle === 'tx:5009998').suggestion && !((apresNon.groupes || []).find((x) => x.id === '111') || { achats: [] }).achats.some((a) => a.kops && a.kops.cle === 'tx:5009998'), 'G : SON « Non » est retenu : la question ne revient plus pour cette paire, rien de relié', k98n);
    const bad = await pro.f.ctx.achatsLier({ kops: 'tx:5009998', tx: 'abc', decision: 'relier' });
    dit(bad && bad.ok === false, 'G : un n° de transaction qui n’en est pas un ne range rien', bad);
  } else dit(false, 'G : `achatsLier` (SON toucher) existe dans le fond', 'absente');
  const lienPose = await fondAchats({ src: SRC, plan: 'pro', liens: { liens: { 'tx:5009999': { tx: '5001003', at: 1 } } } });
  const a3l = ((lienPose.rep.groupes || []).find((x) => x.id === '111') || { achats: [] }).achats.find((a) => a.tx === '5001003') || {};
  dit(a3l.kops && a3l.kopsPar === 'clic' && !((lienPose.rep.groupes || []).find((x) => x.id === '111').achats.find((a) => a.tx === '5001001') || {}).kops, 'G : un lien rangé (son choix parmi deux) relie CET achat-là, et lui seul', a3l);
  const autre = await fondAchats({ src: SRC, plan: 'pro', liens: { owner: 'un-autre-compte', liens: { 'tx:5009998': { tx: '5001004', at: 1 } } } });
  dit(!(((autre.rep.groupes || []).find((x) => x.id === '111') || { achats: [] }).achats.find((a) => a.tx === '5001004') || {}).kops, 'G : les liens d’un autre compte VRM ne s’appliquent pas', null);

  console.log('— D : offre Extension, offre muette');
  const ext = await fondAchats({ src: SRC, plan: 'extension' });
  const toutesE = ((ext.rep && ext.rep.groupes) || []).flatMap((x) => x.achats);
  dit(ext.rep && ext.rep.kops && ext.rep.kops.etat === 'non' && !toutesE.some((a) => a.kops) && !(ext.rep.kops.seuls || []).length && !((ext.rep.groupes || []).some((x) => x.kopsSeuls)), 'D : offre Extension (10 €) ⇒ rien de Kops', ext.rep && ext.rep.kops);
  const muet = await fondAchats({ src: SRC, plan: 'muet' });
  dit(muet.rep && muet.rep.kops && muet.rep.kops.etat === 'pas-su' && !((muet.rep.groupes || []).flatMap((x) => x.achats).some((a) => a.kops)), 'D : offre pas lue ⇒ Kops caché, « pas-su »', muet.rep && muet.rep.kops);

  console.log('— B : base muette, compte de l’onglet périmé');
  const ko1 = await fondAchats({ src: SRC, plan: 'pro', baseKO: true });
  const gk = (ko1.rep && ko1.rep.groupes) || [];
  dit(gk.length === 3 && gk.every((x) => x.lecture.etat === 'pas-su' && x.achats.length === 0), 'B : base muette ⇒ chaque compte « pas su », jamais « jamais lu » ni « aucun »', gk.map((x) => x.lecture));
  const vieux = await fondAchats({ src: SRC, plan: 'pro', iciVieux: true });
  const gv = ((vieux.rep && vieux.rep.groupes) || []).find((x) => x.id === '111') || { lecture: {} };
  dit(gv.lecture.etat === 'en-cours' && gv.lecture.avant === 'lu' && vieux.relus.length === 1, 'B : le compte de l’onglet lu il y a 5 h est relu (budget de lecture) et dit « en cours »', { l: gv.lecture, relus: vieux.relus });

  console.log('— E/F : le panneau, les textes, la version');
  const B = fs.readFileSync(path.join(EXT, 'vrm-badge.js'), 'utf8'), Bc = sansCommentaires(B);
  const UI = fs.readFileSync(path.join(EXT, 'vrm-ui.js'), 'utf8');
  const onglets = ((/const ONGLETS5 = \[([^\]]*)\]/.exec(Bc) || ['', ''])[1]);
  dit(/'achats'/.test(onglets), 'E : « achats » est une page du panneau (ONGLETS5)', onglets);
  dit(/achats:\s*'v6_achats'/.test(Bc) && (/nav\('achats'/.test(Bc) || (Bc.match(/\[[^\]]*'achats'[^\]]*\]\.map\(\(k\) => montrer9\(k, e\) \? nav\(k/g) || []).length === 2) && /tab\('achats'/.test(Bc), 'E : l’onglet est dans la barre (ordinateur, téléphone, petit panneau)');
  dit(/action: 'carteAchats'/.test(Bc), 'E : le panneau demande `carteAchats` au fond');
  dit(/action: 'achatsLier'/.test(Bc) && /data-achats-lier="\$\{d\}"/.test(Bc) && /\bbouton\('relier'/.test(Bc) && /\bbouton\('non'/.test(Bc), 'E : la suggestion a « Relier » et « Non », envoyés au fond (`achatsLier`)');
  dit(!/tiersBandeauHtml\(\)\s*,|\$\{tiersBandeauHtml\(\)\}/.test(Bc), 'E : le bandeau « Autorise VRM à lire tes comptes d’achat » n’est plus posé sur chaque page');
  const cles = [...new Set([...Bc.matchAll(/TU\('(ac9_[a-z0-9_]*[a-z0-9])'/g)].map((m) => m[1]))];
  const dyn = ['ac9_s_paye', 'ac9_s_expedie', 'ac9_s_relais', 'ac9_s_recu', 'ac9_s_annule', 'ac9_s_retour', 'ac9_s_litige', 'ac9_r_base', 'ac9_r_inconnue'];
  const manque = cles.concat(dyn, ['c_achats', 'v6_achats']).filter((k) => { const m = new RegExp('\\n\\s*' + k + ': \\{([^\\n]*)\\}').exec(UI); return !m || !['fr', 'en', 'es', 'it', 'de'].every((l) => new RegExp('\\b' + l + ': ["\']').test(m[1])); });
  dit(cles.length >= 20 && !manque.length, `F : chaque texte de l’onglet passe par TU, en 5 langues (${cles.length} clés)`, manque);
  const man = JSON.parse(fs.readFileSync(path.join(EXT, 'manifest.json'), 'utf8'));
  const app = fs.existsSync(path.join(RACINE, 'src', 'App.jsx')) ? fs.readFileSync(path.join(RACINE, 'src', 'App.jsx'), 'utf8') : '';
  const cap = (/ongletachats: '(\d+\.\d+\.\d+)'/.exec(app) || [])[1];
  const vers = (v) => String(v || '0').split('.').map(Number).reduce((s, n) => s * 10000 + n, 0);
  dit(cap && vers(cap) > vers('5.743.0') && vers(man.version) >= vers(cap) && fs.readFileSync(SRC, 'utf8').includes(`const CODE_VERSION = '${man.version}'`), 'F : capacité `ongletachats` au-dessus de 5.743.0, manifeste et CODE_VERSION d’accord', { cap, man: man.version });
  console.log(`\n${ko ? '❌' : '✅'} onglet Achats : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
