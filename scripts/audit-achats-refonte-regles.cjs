#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// (19 déc., refonte d'Achats) LES RÈGLES DE DONNÉES derrière l'écran que Julien trouvait faux — exécutées :
//  E. `etapeAchat` (App.jsx) : un achat que la règle des colis à retirer met « à vérifier » (`pickupUnion.txAVerifier`)
//     ne se dit plus « À retirer » dans la liste ; sans cette preuve, inchangé ; un retiré prouvé gagne.
//  S. « N achats sans n° de suivi » ne compte que les achats EN COURS (en route, au point) — pas tout l'historique.
//  P. Points relais : le point écrit dans l'e-mail de CE colis (SON n°) donne une identité de point (`lieuDeEmail` +
//     `identitePoint`) ; une rue sans numéro n'en fabrique aucune.
//  `node scripts/audit-achats-refonte-regles.cjs [--racine <arbre>]`
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const { sourceApp } = require('./_source-app.cjs');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + d : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const imp = async (f) => { try { return await import(pathToFileURL(path.join(RACINE, f)).href); } catch (e) { return { _err: e.message }; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
function fonction(app, nom) {
  const i = app.indexOf(`\nfunction ${nom}(`); if (i < 0) return null;
  const out = []; for (const l of app.slice(i + 1).split('\n')) { out.push(l); if (l === '}') break; }
  return out.join('\n');
}
const STATUT_RELAIS = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";   // mesuré

(async () => {
  console.log('— E. L’étiquette d’Achats (etapeAchat, exécutée)');
  let app = ''; try { app = sourceApp(RACINE); } catch (_) { app = lire('src/App.jsx'); }
  const M = await imp('api/_lib/colis-non-retire.js');
  const src = ['tusDe', 'phaseAchat', 'etapeAchat'].map((n) => fonction(app, n) || (new RegExp(`\\nconst ${n} = [^\\n]*`).exec(app) || [''])[0]).join('\n');
  const isAtRelayStatus = (s) => /d[ée]pos[ée]/i.test(s) && /point\s+relais/i.test(s) && !/retour|annul|rembours/i.test(s);
  const ctx = vm.createContext({ C: { warn: 'w', muted: 'm', danger: 'd', blue: 'b', accent: 'a' }, ACHAT_A_RENVOYER: /retour\s*initi|retour\s+en\s+cours|retour\s+demand/i,
    isAtRelayStatus, tusDe: (o) => String((o && o.transaction_user_status) || ''), etatColisNonRetire: M.etatColisNonRetire, tr: (k) => k });
  let ea = null; try { vm.runInContext(src + ';globalThis.__e = etapeAchat;', ctx); ea = ctx.__e; } catch (e) { dit(false, 'E0 etapeAchat se charge', e.message); }
  const lab = (o, tk, opt) => { try { return ea ? ea(o, tk, opt || {}) : null; } catch (e) { return { label: 'ERREUR ' + e.message }; } };
  const o = { status: STATUT_RELAIS, transaction_user_status: 'needs_action' };
  const e1 = lab(o, null, { aVerifier: true });
  dit(e1 && e1.label !== 'À retirer' && e1.aVerifier === true && e1.inconnu === true && e1.step !== 3, 'E1 au point mais « à vérifier » par la règle des retraits ⇒ plus « À retirer », rangé « À vérifier »', JSON.stringify(e1));
  const e2 = lab(o, { status: 'available' }, { aVerifier: true });
  dit(e2 && e2.label !== 'À retirer' && e2.aVerifier === true, 'E2 idem avec l’e-mail « disponible » de SON n°', JSON.stringify(e2));
  const e3 = lab(o, null, {});
  dit(e3 && e3.label === 'À retirer', 'E3 sans cette preuve ⇒ « À retirer » (inchangé)', JSON.stringify(e3));
  const e4 = lab(o, null, { aVerifier: true, fini: true });
  dit(e4 && e4.label === 'Arrivé', 'E4 retiré prouvé ⇒ « Arrivé » (gagne toujours)', JSON.stringify(e4));
  const C = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  dit(/txAVerifier\.add\(tx\)/.test(C) && /aVerifier: !!\(o && pickupUnion\.txAVerifier && pickupUnion\.txAVerifier\.has\(String\(o\.transaction_id\)\)\)/.test(C), 'E5 Achats passe la règle des retraits (`txAVerifier`) à l’étiquette');
  const fr = await imp('src/i18n/langues/fr/colisNonRetire.js');
  dit(fr.default ? !!fr.default['achats.etape.aVerifier'] : Object.values(fr).some((x) => x && typeof x === 'object' && x['achats.etape.aVerifier']), 'E6 la clé « achats.etape.aVerifier » existe (traduite au rendu)');

  console.log('— S. « sans n° de suivi » : les achats en cours seulement');
  const m = /const nSansSuivi = ([^\n]+)/.exec(C);
  let f = null; try { f = m ? new Function('lignesA', 'return ' + m[1].replace(/;\s*$/, '')) : null; } catch (e) { f = null; }
  const L = [{ manque: 'suivi-pas-lu', etape: { step: 4 } }, { manque: 'suivi-pas-lu', etape: { step: 4 } }, { manque: 'suivi-pas-lu', etape: { step: 2 } }, { manque: 'suivi-pas-lu', etape: { step: 3 } }, { manque: 'pas-expedie', etape: { step: 1 } }];
  const n = f ? f(L) : null;
  dit(n === 2, 'S1 2 en cours sans n° sur 4 sans n° ⇒ 2 (avant : tout l’historique, « 1830 »)', String(n));

  console.log('— P. Points relais : le point de l’e-mail de CE colis');
  const ST = await imp('src/statsTransporteurs.js'), PR = await imp('src/statsPointsRelais.js');
  const ld = typeof ST.lieuDeEmail === 'function' ? ST.lieuDeEmail : null;
  const p1 = ld ? ld('Tabac Exemple, 12 rue de l\'Essai, 99999 Villebanc') : null;
  const id1 = p1 && PR.identitePoint ? PR.identitePoint({ carrier: 'chronopost', ...p1 }) : null;
  dit(!!(id1 && id1.padr && /99999/.test(id1.padr)), 'P1 « Nom, 12 rue X, 99999 Ville » ⇒ une identité de point (rue numérotée + code postal)', JSON.stringify(id1));
  const p2 = ld ? ld('Relais Test, rue sans numero, 99999 Ville') : null;
  const id2 = p2 && PR.identitePoint ? PR.identitePoint({ carrier: 'chronopost', ...p2 }) : { pid: '', padr: '' };
  dit(!!p2 && !id2.pid && !id2.padr, 'P2 une rue sans numéro ⇒ aucune identité (mieux vaut un blanc qu’un faux)', JSON.stringify(id2));
  dit(ld ? ld('Relais seul') === null && ld('') === null : false, 'P3 un nom seul ⇒ rien');
  dit(/lieu: eS\.relais \|\| \(su \? lieuMail\.get\(su\)/.test(C) && /lieuMail\.set\(k, lm\)/.test(C) && /sensColis\(tm, suivisEnvoyes\) === 'sortant'/.test(C), 'P4 la publication lit l’e-mail de SON n° (entrant), après le point posé par Vinted');

  console.log('— V. « À vérifier » : chaque raison dite, une seule ligne');
  const RV = await imp('src/retraitsVue.js');
  const mv = typeof RV.mentionVerif === 'function' ? RV.mentionVerif : () => 'autre';
  dit(mv({ aVerifier: true, raisonCode: 'sms_inconnu' }) !== 'autre' && mv({ aVerifier: true, raisonCode: 'sans_suivi' }) !== 'autre', 'V1 « SMS pas relié » et « e-mail sans n° » disent LEUR raison (avant : « À vérifier » nu)');
  const V3 = sansCommentaires(lire('src/natif/ecrans/AchatsV3.jsx'));
  dit(/'sms-inconnu': 'retraits\.m\.smsInconnu'/.test(V3) && /'sans-suivi': 'retraits\.m\.sansSuivi'/.test(V3), 'V2 la vitrine traduit ces deux raisons');
  const AR = sansCommentaires(lire('src/designV2/ARegler.jsx')), APP = sansCommentaires(lire('src/App.jsx'));
  dit(/sans\.includes\(/.test(AR) && /SANS_REGLER_VITRINE = \['retrait-a-verifier', 'retrait-en-verification'\]/.test(APP) && /sans=\{t === 'achats' && vitrineAchatsCoque \? SANS_REGLER_VITRINE/.test(APP), 'V3 « À régler » ne redit pas « colis à vérifier » sur la vitrine d’Achats');

  console.log('— A. Même adresse : un casier et l’accueil du même magasin se suivent, jamais fusionnés');
  {
    const G = typeof RV.grouperParPointTransporteur === 'function' ? RV.grouperParPointTransporteur : null;
    // Données INVENTÉES : « Casier 24/7 Marchebanc » et « MARCHEBANC » (même code postal, même rue écrite autrement), un autre point
    // entre les deux par le nom ; un 4e à la même rue mais d'un AUTRE identifiant de point ; un 5e sans rue.
    const P = (cle, nom, rue, cp, pointId = '') => ({ cle, nom, rue, cp, ville: 'Villebanc', pointId });
    const pts = [P('a', 'Casier 24/7 Marchebanc', 'Le Portail', '99001', 'X1'), P('b', 'Boulangerie Banc', 'Rue Autre', '99001'), P('c', 'MARCHEBANC', 'LE PORTAIL', '99001'),
      P('d', 'Marchebanc Drive', 'le portail', '99001', 'X2'), P('e', 'Marchebanc Accueil', '', '99001')];
    let g = []; try { g = G ? G(pts, { colisDe: (p) => ({ comptes: [{ cle: p.cle }], verif: [] }) }) : []; } catch (e) { dit(false, 'A0 grouperParPointTransporteur', e.message); }
    const ordre = g.map((x) => x.p.cle).join(''), meme = Object.fromEntries(g.map((x) => [x.p.cle, x.memeAdresse || '']));
    dit(g.length === 5, 'A1 aucun point fusionné (5 points ⇒ 5 cartes)', ordre);
    dit(/ac|ca/.test(ordre) && !!(meme.c || meme.a), 'A2 même code postal + même rue ⇒ les deux cartes se suivent, la seconde dit « même adresse »', ordre + ' ' + JSON.stringify(meme));
    dit(!meme.d && !meme.e && !meme.b, 'A3 un AUTRE identifiant de point, ou aucune rue, ou une autre rue ⇒ rien n’est dit', JSON.stringify(meme));
    dit(/av3\.memeAdresse/.test(V3) && /gp\.memeAdresse/.test(V3), 'A4 la vitrine dit « même adresse » sous le nom du point');
  }
  console.log('— R. La rangée au téléphone : un état court, jamais « Transporteur »');
  {
    dit(/MENTION_COURT\[raison\]/.test(V3) && /'trop-long': 'retraits\.mc\.tropLong'/.test(V3), 'R1 au téléphone l’état « à vérifier » est sa forme courte (aucune phrase coupée)');
    const frD = lire('src/i18n/langues/fr/designV2.js'); const courts = [...frD.matchAll(/"retraits\.mc\.[a-zA-Z]+": "([^"]*)"/g)].map((m) => m[1]);
    dit(courts.length === 7 && courts.every((t) => t.length <= 26), 'R2 sept états courts, 26 signes au plus', JSON.stringify(courts));
    dit(/\.find\(\(t\) => t && t !== 'autre'\)/.test(V3), 'R3 un transporteur « autre » (pas dit) ne s’écrit pas « Transporteur »');
    const SC = sansCommentaires(lire('src/natif/StatutsChoix.jsx'));
    dit(/ref=\{defile\}/.test(SC) && /\[aria-checked="true"\]/.test(SC) && /useLayoutEffect/.test(SC), 'R4 la rangée de statuts garde la puce choisie entière à l’écran');
  }

  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s).` : `\n✅ Les règles derrière Achats tiennent (${ok}).`);
  process.exit(ko ? 1 : 0);
})();
