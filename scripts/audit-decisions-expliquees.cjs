// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : « VRM A DÉCIDÉ » — chaque décision automatique dite une fois (11 déc., lot decisions-expliquees)
//         node scripts/audit-decisions-expliquees.cjs            → contrôle
//         node scripts/audit-decisions-expliquees.cjs --prouve   → chaque mutation doit faire rougir
// ═══════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : « je veux un pop-up quand l'app pense que j'ai expédié les colis » ; « On doit pouvoir comprendre les
// décisions de l'application quand elle supprime quelque chose ou pas. » Exécute les modules PURS (src/colisPartis/regle.js,
// src/decisions/regle.js, src/journalVrmPlus.js, src/securiteCompte.js) sur des données INVENTÉES (dépôt public), puis juge le
// code qui les branche (Colis publie, la coque monte la porte à la demande, le journal montre la même chose, le réglage).
'use strict';
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const { prouver, sansCommentaires } = require('./_mutations-gardien.cjs');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['pop-up sur une ABSENCE (une vente sans preuve comptée partie)', 'src/colisPartis/regle.js', 'const force = forceDepart(v.raison);\n    if (!force) continue;', "const force = v.raison ? forceDepart(v.raison) : 'sur';\n    if (!force) continue;"],
    ['redit deux fois (le mémo « déjà dit » ignoré)', 'src/decisions/regle.js', 'if (!cle || deja.has(cle) || vus[cle]) continue;', 'if (!cle || deja.has(cle)) continue;'],
    ['dépôt ancien annoncé (plus de borne de 48 h)', 'src/decisions/regle.js', 'if (at == null || at < maintenant - FENETRE_MS || at > maintenant + AVANCE_MS) continue;', 'if (at == null) continue;'],
    ['dépôt sans date annoncé (« pas su » pris pour récent)', 'src/decisions/regle.js', 'const at = ms(e.at);\n    if (at == null ||', 'const at = ms(e.at) || maintenant;\n    if (at == null ||'],
    ['preuve faible comptée « partie »', 'src/colisPartis/regle.js', "if (TYPES_FAIBLES.includes(r.type)) return 'faible';", "if (TYPES_FAIBLES.includes(r.type)) return 'sur';"],
    ['SON geste (« Colis fait ») annoncé comme une décision de VRM', 'src/colisPartis/regle.js', "export const TYPES_SURS = Object.freeze(['transporteur', 'email', 'vinted', 'finalisee', 'recue']);", "export const TYPES_SURS = Object.freeze(['transporteur', 'email', 'vinted', 'finalisee', 'recue', 'colis-fait']);"],
    ['une décision de SUPPRESSION sans pop-up (masquée sur Vinted plus branchée)', 'src/decisions/regle.js', "  annonce_masquee: 'retraits',\n", ''],
    ['une pause Leboncoin automatique sans pop-up', 'src/journalVrmPlus.js', "r.site !== 'leboncoin' || r.etat !== 'retiree' || r.voulu !== true", "r.site !== 'leboncoin' || r.etat !== 'retiree' || r.voulu !== true || true"],
    ['une vente plus « à expédier » (annulée…) annoncée partie', 'src/colisPartis/regle.js', 'if (!tx || deja.has(tx) || v.aExpedier !== true) continue;', 'if (!tx || deja.has(tx)) continue;'],
    ['le réglage éteint ignoré', 'src/decisions/regle.js', 'if (!r.actif || !Array.isArray(evenements) || !estObjet(vus)) return [];', 'if (!Array.isArray(evenements) || !estObjet(vus)) return [];'],
    ['un mémo illisible pris pour vide (on redirait tout)', 'src/decisions/regle.js', 'if (!r.actif || !Array.isArray(evenements) || !estObjet(vus)) return [];', 'if (!r.actif || !Array.isArray(evenements)) return []; vus = vus || {};'],
    ['un colis déjà dit « parti » redit « à vérifier »', 'src/decisions/regle.js', "if (e.type === 'colis_a_verifier' && vus[cle.replace(/:v$/, ':p')]) continue;", ''],
    ['Colis ne publie plus les départs (la coque n’a rien à dire)', 'src/ecrans/Comptabilite.jsx', '      publierDepartsConstates(l);\n', ''],
    ['la porte chargée au démarrage (import statique)', 'src/App.jsx', "const DecisionsPorteParesseuse = lazySur(() => import('./decisions/DecisionsPorte.jsx'));", "import DecisionsPorteParesseuse from './decisions/DecisionsPorte.jsx';"],
    ['le journal ne montre plus les colis du pop-up', 'src/ecrans/Reglages.jsx', 'plus.emails, plus.colis, plus.retraits);', 'plus.emails);'],
    // (11 déc., soir) Les îles du haut, à la place de la feuille.
    ['île sans preuve (la ligne « pourquoi » perdue)', 'src/decisions/textes.js', 't1: titreDecision(d, quoi), t2: textePourquoi(d),', "t1: titreDecision(d, quoi), t2: '',"],
    ['île redite (le mémo n’est plus posé quand elle part)', 'src/decisions/DecisionsPorte.jsx', 'try { deps.save(CLE_DECISIONS_VUES, marquerDites(vus, l)); } catch (_) {}', ''],
    ['île groupée sans détail (plus rien au toucher)', 'src/decisions/textes.js', "detail: lignes.map((l) => ({", "detail0: lignes.map((l) => ({"],
    ['le n° de suivi affiché d’emblée (plus caché derrière l’appui long)', 'src/natif/Ile.jsx', '<Textes x={e} montrerT3={deplie}', '<Textes x={e} montrerT3={true}'],
    ['une confirmation à RISQUE convertie par erreur en île', 'src/App.jsx', 'if (V4_CONFIRMATION) return <Suspense', "if (V4_CONFIRMATION) { montrerIle({ t1: String(titre) }); close(true); return null; } if (false) return <Suspense"],
    ['un autre pop-up d’information hors de l’île (ce que l’extension a capté)', 'src/capteNotif/CapteNotif.jsx', '    montrerIle({\n      cle: \'capte:\' + e.k', '    console.log({\n      cle: \'capte:\' + e.k'],
    // (11 déc., décision de Julien) « Annuler » une annonce masquée : la voie habituelle, la porte, la raison dite.
    ['« Annuler » part sans la porte (extension pas connectée ⇒ envoyé quand même)', 'src/decisions/DecisionsPorte.jsx', 'return v.ok ? { ok: true, faire } : { ok: false, faire, court: texteCourt(v), long: texteRaison(v) };', 'return { ok: true, faire };'],
    ['« Annuler » éteint qui agit quand même', 'src/natif/Ile.jsx', 'data-n-ile-eteint="" {...(a.attrs || {})} onClick={(x) => x.stopPropagation()}>', 'data-n-ile-eteint="" {...(a.attrs || {})} onClick={(x) => { x.stopPropagation(); a.faire(); }}>'],
    ['« Annuler » éteint sans sa raison', 'src/natif/Ile.jsx', "{a.raison ? <span className=\"n-ile-raison\"", "{false ? <span className=\"n-ile-raison\""],
    ['« Annuler » qui MASQUE au lieu de remettre en vue', 'src/decisions/DecisionsPorte.jsx', "geste: 'masquer', distGeste: 'afficher'", "geste: 'masquer', distGeste: 'masquer'"],
    ['la feuille plein écran des décisions revient', 'src/decisions/DecisionsPorte.jsx', "import { montrerIle } from '../natif/ile.js';", "import { montrerIle } from '../natif/ile.js';\nimport { V4Dialogue } from '../natif/V4Dialogue.jsx';"],
  ];
  process.exit(prouver(__filename, MUT, R) ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, nom, det = '') => { if (c) { ok++; console.log('  ✅ ' + nom); } else { ko++; console.log('  ❌ ' + nom + (det ? ' — ' + det : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };

(async () => {
  let C = null, D = null, J = null, S = null;
  try {
    C = await import('file://' + path.join(R, 'src/colisPartis/regle.js'));
    D = await import('file://' + path.join(R, 'src/decisions/regle.js'));
    J = await import('file://' + path.join(R, 'src/journalVrmPlus.js'));
    S = await import('file://' + path.join(R, 'src/securiteCompte.js'));
  } catch (e) { dit(false, 'les modules se chargent', e.message); }
  if (C && D && J && S) try {
    const T = Date.parse('2026-12-11T15:00:00+01:00');
    const h = (n) => T - n * 3600000;
    // 50 ventes « identiques » (même titre) : seules celles qui ont une PREUVE sortent (§5, jamais une ressemblance).
    const ventes = [];
    for (let i = 0; i < 50; i++) ventes.push({ tx: String(9000000 + i), aExpedier: true, raison: null, titre: 'Nike Air Max 90 blanche 42', photo: '', num: String(100 + i), compte: '123' });
    ventes[3].raison = { type: 'transporteur', at: h(2), carrier: 'chronopost', suivi: 'XX123456789FR' };
    ventes[7].raison = { type: 'email', at: h(5), carrier: 'mondialrelay', status: 'transit', depot: true, suivi: '12345678' };
    ventes[9].raison = { type: 'vinted', at: h(20), ss: '310' };
    ventes[11].raison = { type: 'email-tx', at: h(1), status: 'transit' };
    ventes[13].raison = { type: 'colis-fait', at: h(1) };
    ventes[14].raison = { type: 'expedie-main', at: null };
    ventes[15].raison = { type: 'panneau', at: h(1) };
    ventes[17].raison = { type: 'transporteur', at: h(60), carrier: 'chronopost' };          // plus de 48 h
    ventes[19].raison = { type: 'email', at: null, carrier: 'mondialrelay', status: 'transit' };   // sans date
    ventes[21].raison = { type: 'transporteur', at: h(3), carrier: 'chronopost' }; ventes[21].aExpedier = false;   // annulée / plus à expédier
    const ev = C.evenementsColisPartis(ventes);
    dit(C.evenementsColisPartis(null) === null, 'C1 publication pas encore faite ⇒ null (pas su), jamais []');
    const types = new Map(ev.map((e) => [e.cle.tx, e.type]));
    dit(!types.has('9000000') && !types.has('9000001') && ev.length === 6, 'C2 une vente SANS preuve n’est jamais un départ (50 ventes au même titre : 6 événements, pas 50)', `${ev.length}`);
    dit(types.get('9000003') === 'colis_parti' && types.get('9000007') === 'colis_parti' && types.get('9000009') === 'colis_parti', 'C3 suivi transporteur, e-mail de dépôt, détail Vinted ⇒ « parti »');
    dit(types.get('9000011') === 'colis_a_verifier', 'C4 une seule source faible (e-mail Vinted sans suivi) ⇒ « à vérifier », jamais « parti »');
    dit(!types.has('9000013') && !types.has('9000014') && !types.has('9000015'), 'C5 SON geste (Colis fait, expédié à la main, panneau) n’est pas une décision de VRM');
    dit(!types.has('9000021'), 'C6 une vente que Vinted ne dit plus « à expédier » n’est pas annoncée');
    const c3 = ev.find((e) => e.cle.tx === '9000003');
    dit(c3 && c3.depart && c3.depart.cle === 'suivi' && c3.depart.heure === true && c3.depart.carrier === 'chronopost' && c3.suivi === 'XX123456789FR', 'C7 la source de la déduction est portée (suivi Chronopost, heure de la prise en charge, n° derrière la ligne)');
    const c7 = ev.find((e) => e.cle.tx === '9000007');
    dit(c7 && c7.depart.cle === 'email-depot' && c7.depart.heure === false, 'C8 l’e-mail de dépôt ne prétend pas une heure de dépôt (celle de l’e-mail n’est pas celle du dépôt)');
    // Le tri : 48 h, une fois, réglage.
    const dites = D.aDire(ev, {}, null, T);
    const cles = dites.map((d) => d.cleDecision);
    dit(cles.includes('colis:9000003:p') && cles.includes('colis:9000011:v'), 'D1 parti et à vérifier sont dits');
    dit(!cles.some((k) => k.startsWith('colis:9000017')), 'D2 un dépôt de plus de 48 h se tait');
    dit(!cles.some((k) => k.startsWith('colis:9000019')), 'D3 un dépôt sans date se tait (« pas su » ne vaut pas « récent »)');
    const vus = D.marquerDites({}, dites, T);
    dit(D.aDire(ev, vus, null, T + 60000).length === 0, 'D4 jamais redit (mémo « déjà dit »)');
    dit(D.aDire(ev, null, null, T).length === 0, 'D5 mémo illisible ⇒ rien (on ne redit pas)');
    dit(D.aDire(ev, {}, { actif: false }, T).length === 0 && D.aDire(ev, {}, false, T).length === 0, 'D6 réglage éteint ⇒ rien');
    dit(D.aDire(ev, {}, { familles: { colis: false } }, T).length === dites.length && !('familles' in D.reglageDecisions({ familles: { colis: false } })), 'D7 UN SEUL réglage (décision du 11 déc.) : un ancien réglage par famille n’est plus lu');
    dit(D.reglageDecisions(null).actif === true && D.reglageDecisions(undefined).actif === true, 'D8 allumé par défaut');
    // À vérifier, puis confirmé : une fois chacun ; parti puis « à vérifier » : jamais.
    const vusV = D.marquerDites({}, [{ cleDecision: 'colis:9000011:v' }], T);
    const evConf = C.evenementsColisPartis([{ tx: '9000011', aExpedier: true, raison: { type: 'transporteur', at: h(0.5), carrier: 'chronopost' } }]);
    dit(D.aDire(evConf, vusV, null, T).length === 1, 'D9 « à vérifier » puis preuve sûre ⇒ dit une fois « parti »');
    const vusP = D.marquerDites({}, [{ cleDecision: 'colis:9000003:p' }], T);
    const evFaible = C.evenementsColisPartis([{ tx: '9000003', aExpedier: true, raison: { type: 'email-tx', at: h(0.5) } }]);
    dit(D.aDire(evFaible, vusP, null, T).length === 0, 'D10 un colis dit « parti » ne revient jamais « à vérifier »');
    // Les groupes : partis · à vérifier séparés.
    const g = D.grouper(dites);
    const gp = g.find((x) => x.id === 'colis_parti'); const gv = g.find((x) => x.id === 'a_verifier');
    dit(gp && gv && !gp.lignes.some((d) => d.type === 'colis_a_verifier'), 'D11 la feuille sépare « Partis » et « À vérifier »');
    // Ce qui ENLÈVE quelque chose : chaque type branché, avec un journal pour le dire.
    const jEv = [
      { at: h(2), type: 'annonce_masquee', site: 'vinted', compte: '123', cle: { item: '555' }, resultat: 'ok', source: 'extension' },
      { at: h(3), type: 'ebay_retrait', site: 'ebay', compte: 'principal', cle: { sku: 'VRM-42' }, resultat: 'ok', source: 'ebay_retraits_auto' },
      { at: h(3), type: 'ebay_retrait', site: 'ebay', compte: 'principal', cle: { sku: 'VRM-43' }, resultat: 'refuse', source: 'ebay_retraits_auto' },
      { at: h(1), type: 'offre_acceptee', site: 'vinted', compte: '123', cle: { tx: '1' }, resultat: 'ok', auto: true, source: 'extension' },
    ];
    const lbc = J.evenementsRetraitsPartout({ 'leboncoin:777': { site: 'leboncoin', id: '777', num: '312', etat: 'retiree', voulu: true, retireeLe: h(1) }, 'leboncoin:778': { site: 'leboncoin', id: '778', etat: 'refuse', at: h(1) }, 'leboncoin:779': { site: 'leboncoin', id: '779', etat: 'retiree', voulu: false, retireeLe: h(1) } });
    dit(J.evenementsRetraitsPartout(null) === null && lbc.length === 1 && lbc[0].type === 'lbc_pause_auto' && lbc[0].num === '312', 'R1 Leboncoin mis en pause PAR VRM (vendue ailleurs) ⇒ un événement ; refusé ou mis en pause par lui ⇒ rien');
    const nums = J.evenementsNumeros([{ quoi: 'doublon', at: new Date(h(4)).toISOString(), num: '312', de: '280', id: '556' }]);
    const tout = D.aDire([...jEv, ...lbc, ...nums], {}, null, T);
    const tt = new Set(tout.map((d) => d.type));
    dit(tt.has('annonce_masquee') && tt.has('ebay_retrait') && tt.has('lbc_pause_auto') && tt.has('numero_reattribue'), 'R2 masquée sur Vinted, retirée d’eBay, pause Leboncoin, N° réattribué ⇒ dits');
    dit(tout.filter((d) => d.type === 'ebay_retrait').length === 1, 'R3 un retrait REFUSÉ n’est pas dit comme fait');
    dit(!tt.has('offre_acceptee'), 'R4 ce qui n’est pas encore branché (offres) reste au journal seulement');
    for (const t of D.TYPES_QUI_ENLEVENT) dit(!!D.FAMILLES[t], `R5 « ${t} » (enlève quelque chose) a son pop-up`);
    // Chaque type du journal qui RETIRE / MASQUE / SUPPRIME / MET EN PAUSE est branché, ou nommé ici avec sa raison.
    const PAS_VRM = { moderation_masquee: 'fait par Vinted, pas par VRM', moderation_disparue: 'fait par Vinted', moderation_banni: 'fait par Vinted', moderation_restreint: 'fait par Vinted', vacances_retire: 'SON clic', vacances_pose: 'SON clic' };
    for (const [t, lib] of Object.entries(S.LIBELLES_TYPE)) {
      if (!/retir|masqu|pause|supprim|termin/i.test(lib + ' ' + t)) continue;
      if (t === 'baisse_prix_attente') continue;
      dit(!!D.FAMILLES[t] || !!PAS_VRM[t], `R6 journal « ${lib} » : branché au pop-up${PAS_VRM[t] ? ` (exclu : ${PAS_VRM[t]})` : ''}`);
    }
    // Le journal montre ce que dit le pop-up (une source).
    const l1 = S.ligneJournal({ type: 'colis_parti', num: '104', cle: { tx: '9000003' } }, {});
    dit(/N°104/.test(l1.article || '') && S.filtrerJournal([{ type: 'colis_parti' }], { type: 'colis' }).length === 1, 'J1 un colis parti se lit au journal, par SON N°, filtre « Colis »');
  } catch (e) { dit(false, 'les règles s’exécutent sans erreur', e && e.message); }
  // ── Le code qui branche ──────────────────────────────────────────────────
  const app = sansCommentaires(lire('src/App.jsx'));
  const compta = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  const regl = sansCommentaires(lire('src/ecrans/Reglages.jsx'));
  const porte = sansCommentaires(lire('src/decisions/DecisionsPorte.jsx'));
  const textes = sansCommentaires(lire('src/decisions/textes.js'));
  const ile = sansCommentaires(lire('src/natif/Ile.jsx'));
  const capte = sansCommentaires(lire('src/capteNotif/CapteNotif.jsx'));
  const pop = sansCommentaires(lire('src/natif/PopEvenements.jsx'));
  dit(/const DecisionsPorteParesseuse = lazySur\(\(\) => import\('\.\/decisions\/DecisionsPorte\.jsx'\)\)/.test(app) && !/import DecisionsPorte/.test(app), 'A1 la porte arrive À LA DEMANDE (rien de plus au démarrage)');
  dit(/<DecisionsPorteParesseuse deps=\{DEPS_DECISIONS\}[\s\S]{0,200}pret=\{[^}]*nuagePret[^}]*!baseKO[^}]*!horsLigne[^}]*!exempleActif\(\)/.test(app), 'A2 montée dans la coque : après le nuage, jamais base injoignable, hors ligne ni exemple');
  dit(/'vrm_decisions_vues', 'vrm_decisions_pop'/.test(app.match(/const SYNC_KEYS = \[[\s\S]*?\];/) ? app.match(/const SYNC_KEYS = \[[\s\S]*?\];/)[0] : ''), 'A3 le mémo « déjà dit » et le réglage suivent le compte (SYNC_KEYS)');
  dit(/if \(hiddenSales\.has\(k\) \|\| !aExpedier\(o\)\) continue;\s*const r = partisVinted\.get\(k\);\s*if \(!r\) continue;/.test(compta) && /publierDepartsConstates\(l\)/.test(compta), 'A4 Colis publie chaque vente « à expédier » qui a une raison de départ (la règle unique, jamais une absence)');
  dit(/deps\.save\(CLE_DECISIONS_VUES, marquerDites\(vus, l\)\)/.test(porte) && /for \(const ile of ilesDecisions\([\s\S]{0,80}\)\) montrerIle\(ile\)/.test(porte), 'A5 les décisions passent par L’ÎLE du haut (la file partagée), rangées « dites » dès qu’elles y entrent');
  dit(!/V4Dialogue|Feuille\b|<Feuille|FeuilleDecisions|createPortal/.test(porte + textes) && !fs.existsSync(path.join(R, 'src/decisions/FeuilleDecisions.jsx')), 'A6 plus de feuille plein écran des décisions (Julien, 11 déc. : « des petits pop-up en haut »)');
  dit(/agirMaintenant\('vinted', compte, 'masquer', 'file'\);\s*const faire[\s\S]{0,800}return v\.ok \? \{ ok: true, faire \} : \{ ok: false, faire, court: texteCourt\(v\)/.test(porte) && /envoyerGeste\(\{ site: 'vinted', compte, geste: 'masquer', distGeste: 'afficher', args: \{ id \}/.test(porte) && !/askConfirm|confirme: true/.test(porte), 'A15 « Annuler » (annonce masquée) : la commande `afficher` par la porte `peutAgir`, au nom du compte de l’événement, sans confirmation (rien de risqué)');
  dit(/aria-disabled="true"/.test(ile) && /onClick=\{\(x\) => x\.stopPropagation\(\)\}/.test(ile) && /\{a\.raison \? <span className="n-ile-raison"/.test(ile), 'A16 un geste éteint de l’île : visible, sans effet, sa raison dite');
  dit(/attendre: true/.test(textes) && /t2: textePourquoi\(d\)/.test(textes) && /data-dec-geste': 'pas-parti'/.test(textes), 'A7 chaque île : sa preuve dessous, « Pas parti ? » discret sur un colis, jamais par-dessus une feuille');
  dit(/<Textes x=\{e\} montrerT3=\{deplie\}/.test(ile) && /x\.t3 && montrerT3 \?/.test(ile) && /LONG_MS/.test(ile) && /detail\.map\(\(l\) => <LigneDetail/.test(ile), 'A8 l’île : n° de suivi caché (appui long), groupe déplié au toucher, une ligne par décision');
  dit(/montrerIle\(\{\s*cle: 'capte:'/.test(capte) && /montrerIle\(Object\.assign/.test(pop) && !/createPortal|<Feuille/.test(capte + pop), 'A9 les autres pop-up d’information (capté, événements) passent par la MÊME île');
  const conf = (app.match(/if \(V4_CONFIRMATION\) return[\s\S]{0,400}/) || [''])[0];
  dit(/^if \(V4_CONFIRMATION\) return <Suspense fallback=\{null\}><V4DialogueDiff ouverte/.test(conf) && !/montrerIle/.test(conf), 'A10 les confirmations à risque RESTENT des confirmations (jamais une île)');
  dit(/id:'decisions', type:'switch'/.test(regl) && /data-reglage-decisions/.test(regl), 'A11 Réglages → Notifications : « Me dire ce que VRM décide »');
  dit(/fusionnerJournal\(etat\.evenements, plus\.factures, plus\.numeros, plus\.emails, plus\.colis, plus\.retraits\)/.test(regl), 'A12 le journal montre les colis et les pauses Leboncoin (ce que dit l’île est au journal)');
  dit(!/Je d[ée]pose|Pr[ée]parer mes colis|Emballer/.test(textes + porte), 'A13 aucun geste de dépôt remis (§3 « Gestes d’envoi »)');
  const fr = lire('src/i18n/langues/fr/decisions.js');
  const cles = [...new Set([...(textes + porte).matchAll(/tr\('(dec\.[a-zA-Z_.]+)'/g)].map((m) => m[1]))];
  const manquent = cles.filter((k) => !fr.includes(`"${k}"`) && !/\.$/.test(k));
  dit(!manquent.length, 'A14 chaque texte des îles a sa clé française', manquent.join(', '));
  // Le contenu des îles, exécuté (textes.js, pur).
  try {
    const T2 = await import('file://' + path.join(R, 'src/decisions/textes.js'));
    const Tm = Date.now();
    const d1 = [{ type: 'colis_parti', cleDecision: 'colis:1:p', famille: 'colis', at: Tm, cle: { tx: '1' }, depart: { cle: 'suivi', carrier: 'chronopost', heure: true, at: Tm }, suivi: 'XW1' }];
    const un = T2.ilesDecisions(d1, () => ({ num: '301', titre: 'Article', photo: '' }), () => {});
    dit(un.length === 1 && un[0].t1 && un[0].t2 && un[0].t3 && !un[0].detail && un[0].actions.length === 1 && un[0].attendre === true, 'B1 une décision seule ⇒ UNE île : titre, preuve, n° caché, « Pas parti ? »');
    const d3 = [0, 1, 2].map((i) => ({ type: 'colis_parti', cleDecision: `colis:${i}:p`, famille: 'colis', at: Tm, cle: { tx: String(i) }, depart: { cle: 'vinted', etat: '310' } }));
    const gr = T2.ilesDecisions([...d3, { type: 'annonce_masquee', cleDecision: 'm', famille: 'retraits', at: Tm, cle: { item: '5' } }], (d) => ({ num: String(300 + Number((d.cle || {}).tx || 9)) }), () => {});
    dit(gr.length === 2 && gr[0].detail && gr[0].detail.length === 3 && gr[0].detail.every((l) => l.t2 && l.ouvrir) && !gr[1].detail, 'B2 trois colis ensemble ⇒ UNE île groupée (détail au toucher, chaque ligne sa preuve) ; une autre famille ⇒ sa propre île', JSON.stringify(gr.map((x) => [x.cle, (x.detail || []).length])));
    dit(gr.every((x) => (x.actions || []).every((a) => /pasParti|Pas parti/.test(a.libelle))) && !gr.some((x) => x.secondaire || x.confirmer), 'B3 aucune île ne demande de confirmation');
    const m1 = [{ type: 'annonce_masquee', cleDecision: 'm1', famille: 'retraits', at: Tm, site: 'vinted', compte: '42', cle: { item: '12345' } }];
    let appele = 0;
    const an = T2.ilesDecisions(m1, () => ({ num: '7' }), () => {}, () => ({ ok: true, faire: () => { appele++; } }));
    const ac = an[0] && an[0].actions || [];
    dit(ac.length === 2 && ac[0].attrs['data-dec-geste'] === 'voir' && ac[1].attrs['data-dec-geste'] === 'annuler' && !ac[1].eteint, 'B4 annonce masquée ⇒ « Voir » et « Annuler »');
    const off = T2.ilesDecisions(m1, () => ({ num: '7' }), () => {}, () => ({ ok: false, faire: () => { appele++; }, court: 'Extension pas connectée', long: 'x' }));
    const a2 = off[0] && off[0].actions && off[0].actions[1];
    if (a2) { try { a2.faire(); } catch (_) {} }
    dit(a2 && a2.eteint === true && a2.raison === 'Extension pas connectée' && appele === 0, 'B5 la porte dit non ⇒ « Annuler » éteint, sa raison dite, rien ne part');
    const sans = T2.ilesDecisions([{ type: 'annonce_demasquee', cleDecision: 'm2', famille: 'retraits', at: Tm, site: 'vinted', compte: '42', cle: { item: '12345' } }], () => ({}), () => {}, () => ({ ok: true, faire: () => {} }));
    dit(!(sans[0].actions || []).length, 'B6 une remise en vue n’a pas d’« Annuler »');
  } catch (e) { dit(false, 'textes.js s’exécute', e && e.message); }
  console.log(`\n${ko ? '❌' : '✅'} decisions-expliquees : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
