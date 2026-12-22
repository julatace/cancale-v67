#!/usr/bin/env node
// AUDIT — « Nouveau » : tout ce qui est capté est en surbrillance tant qu'il n'a pas été vu (21 déc. 2026, src/vu/nouveaute.js).
// Exécute la VRAIE règle (module pur) sur des cas réels de forme :
//   A. amorce : la première fois, rien de ce qui existe ne s'allume ; avant l'amorce, rien n'est nouveau ;
//   B. nouveau ⇒ vu ⇒ éteint ; un temps de capture qui avance (nouveau message) rallume ;
//   C. `updated_at` est IGNORÉ (la colonne ment, CLAUDE.md §4.3) ;
//   D. « pas su » (aucun temps, temps illisible, temps dans l'avenir) ⇒ pas de surbrillance ;
//   E. élagage : au plus N par genre, une ligne élaguée ne se rallume jamais ;
//   F. deux appareils : la fusion du nuage (src/fusionNuage.js `fusion3`) garde les vus des deux ;
//   G. branchement : la clé est dans SYNC_KEYS, la coque branche le registre, chaque écran porte sa marque.
//   H. (22 déc., nouveau-fin) UN SEUL POINT (« Nouveau ») : non lu n'est plus un point (Messages, conversations des sites, e-mails) ;
//      Achats a la même mémoire du « déjà vu » que Ventes ; retours/litiges et bordereaux gardent l'heure de capture LUE (jamais la
//      date de la vente ni l'heure de relecture) ; le menu compte les nouveautés DISTINCTES par écran, recalculées sur le registre.
// `--mutation` couvre aussi les sources (FilsTous, LigneConv, e-mails, Achats, litiges, retours, bordereaux).
// `--mutation` : réaffaiblit chaque règle dans une copie du module et exige que l'audit devienne ROUGE.
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');

const RACINE = path.resolve(__dirname, '..');
const SRC = path.join(RACINE, 'src/vu/nouveaute.js');

const LIRE = (f) => fs.readFileSync(path.join(RACINE, f), 'utf8');
async function verifier(cheminModule, { silencieux = false, lire = LIRE, modules = {} } = {}) {
  const M = await import(pathToFileURL(cheminModule).href + '?v=' + Math.random());
  const mod = (f) => import(pathToFileURL(modules[f] || path.join(RACINE, f)).href + '?v=' + Math.random());
  const { fusion3 } = await import(pathToFileURL(path.join(RACINE, 'src/fusionNuage.js')).href);
  const echecs = [];
  const ok = (cond, msg) => { if (!cond) echecs.push(msg); };
  const H = Date.UTC(2026, 11, 21, 10, 0, 0);
  const min = 60e3;

  // A. amorce
  ok(!M.estNouveau(null, 'ventes', 'tx1', H), 'A1 sans registre, une vente ne peut pas être nouvelle');
  let r = M.amorcer(null, 'ventes', H);
  ok(r && r.depuis && r.depuis.ventes === H, 'A2 l’amorce pose « depuis » au moment présent');
  ok(!M.estNouveau(r, 'ventes', 'ancienne', H - 5 * min), 'A3 une vente captée AVANT l’amorce ne s’allume pas');
  ok(M.amorcer(r, 'ventes', H + min) === null, 'A4 l’amorce ne se refait pas (une seule fois par genre)');
  ok(!M.estNouveau(r, 'achats', 'x', H + min), 'A5 un genre pas amorcé n’allume rien');

  // B. nouveau ⇒ vu ⇒ éteint ; rallumé si le temps avance
  ok(M.estNouveau(r, 'ventes', 'tx2', H + 2 * min), 'B1 une vente captée après l’amorce est nouvelle');
  ok(M.compter(r, 'ventes', [{ id: 'tx2', t: H + 2 * min }, { id: 'old', t: H - min }, { id: 'tx3', t: H + 3 * min }]) === 2, 'B2 le compte = 2 nouvelles');
  const r2 = M.marquerVus(r, 'ventes', [{ id: 'tx2', t: H + 2 * min }], H + 4 * min);
  ok(r2 && !M.estNouveau(r2, 'ventes', 'tx2', H + 2 * min), 'B3 vue ⇒ plus nouvelle');
  ok(r2 && M.estNouveau(r2, 'ventes', 'tx3', H + 3 * min), 'B4 une autre reste nouvelle');
  ok(r2 && M.estNouveau(r2, 'messages', 'x', 1) === false, 'B5 un genre n’allume pas l’autre');
  const rm = M.amorcer(r2, 'messages', H);
  const rm2 = M.marquerVus(rm, 'messages', [{ id: 'c1', t: H + min }], H + 2 * min);
  ok(rm2 && !M.estNouveau(rm2, 'messages', 'c1', H + min), 'B6 conversation vue ⇒ éteinte');
  ok(rm2 && M.estNouveau(rm2, 'messages', 'c1', H + 10 * min), 'B7 un nouveau message (temps qui avance) la rallume');
  const rHorloge = M.marquerVus(rm2, 'messages', [{ id: 'c2', t: H + 30 * min }], H + 20 * min);   // horloge de l'appareil en retard
  ok(rHorloge && !M.estNouveau(rHorloge, 'messages', 'c2', H + 30 * min), 'B8 une horloge en retard ne laisse pas une ligne vue allumée');
  ok(M.marquerVus(r2, 'ventes', [{ id: 'tx2', t: H + 2 * min }], H + 5 * min) === null, 'B9 rien de neuf vu ⇒ rien à écrire');

  // C. updated_at ignoré
  const futur = new Date(H + 3600e3).toISOString();
  ok(M.tempsCapture({ updated_at: futur }, undefined, H) === null, 'C1 une ligne qui n’a que `updated_at` n’a PAS de temps de capture');
  ok(M.tempsCapture({ updatedAt: futur }, undefined, H) === null, 'C2 `updatedAt` ignoré aussi');
  ok(M.tempsCapture({ updated_at: futur, data: { capturedAt: H - min } }, undefined, H) === H - min, 'C3 data.capturedAt gagne, updated_at jamais lu');
  ok(M.tempsCapture({ updated_at: futur }, ['updated_at', 'capturedAt'], H) === null, 'C4 même demandé, `updated_at` n’est jamais lu');
  ok(!M.CHAMPS_TEMPS.includes('updated_at') && !M.CHAMPS_TEMPS.includes('updatedAt'), 'C5 la liste des champs ne contient pas updated_at');

  // D. pas su
  for (const [t, nom] of [[null, 'null'], [undefined, 'undefined'], [NaN, 'NaN'], ['', 'vide'], ['pas une date', 'texte'], [0, 'zéro'], [-5, 'négatif']]) {
    ok(!M.estNouveau(r, 'ventes', 'p-' + nom, t), `D1 temps ${nom} ⇒ pas de surbrillance`);
    ok(M.versMs(t, H) === null, `D2 versMs(${nom}) ⇒ null`);
  }
  ok(M.versMs(H + 400 * 86400e3, H) === null, 'D3 un temps loin dans l’avenir est faux ⇒ pas su');
  ok(M.versMs(Math.floor((H + min) / 1000), H) === H + min - ((H + min) % 1000), 'D4 des secondes (Vinted) sont lues en ms');
  ok(M.versMs(new Date(H).toISOString(), H) === H, 'D5 une date ISO est lue');
  ok(!M.estNouveau(r, 'ventes', '', H + min) && !M.estNouveau(r, 'ventes', null, H + min), 'D6 sans identité ⇒ rien (jamais par titre)');

  // E. élagage
  let re = M.amorcer(null, 'favoris', H);
  const items = [1, 2, 3, 4, 5].map((i) => ({ id: 'f' + i, t: H + i * min }));
  for (const x of items) re = M.marquerVus(re, 'favoris', [x], H + x.t - H + min, 3) || re;
  ok(Object.keys(re.vus.favoris).length === 3, 'E1 au plus 3 identités gardées (borne)');
  ok(!M.estNouveau(re, 'favoris', 'f1', H + min) && !M.estNouveau(re, 'favoris', 'f2', H + 2 * min), 'E2 une ligne élaguée (déjà vue) ne se rallume pas');
  ok(M.estNouveau(re, 'favoris', 'f9', H + 60 * min), 'E3 une vraie nouveauté après l’élagage s’allume encore');
  const gros = M.amorcer(null, 'emails', H); let rg = gros;
  rg = M.marquerVus(rg, 'emails', Array.from({ length: M.MAX_PAR_GENRE + 50 }, (_, i) => ({ id: 'e' + i, t: H + 1 + i })), H + 1e7);
  ok(Object.keys(rg.vus.emails).length === M.MAX_PAR_GENRE, 'E4 la borne par défaut est tenue (' + M.MAX_PAR_GENRE + ')');
  ok(JSON.stringify(rg).length < 120000, 'E5 un genre plein reste petit dans la ligne `main` (< 120 Ko)');

  // F. deux appareils
  const base = M.amorcer(null, 'ventes', H);
  const a = M.marquerVus(base, 'ventes', [{ id: 'A', t: H + min }], H + 2 * min);
  const b = M.marquerVus(base, 'ventes', [{ id: 'B', t: H + min }], H + 3 * min);
  const f = fusion3(base, a, b);
  ok(f && !M.estNouveau(f, 'ventes', 'A', H + min) && !M.estNouveau(f, 'ventes', 'B', H + min), 'F1 vu sur l’iPhone ET sur l’ordinateur : les deux éteints après fusion');

  // G. branchement (le code réel)
  const app = lire('src/App.jsx');
  const sync = app.slice(app.indexOf('const SYNC_KEYS = ['), app.indexOf('];', app.indexOf('const SYNC_KEYS = [')));
  ok(/\bCLE_CAPTES_VUS\b/.test(sync), 'G1 la clé du registre est dans SYNC_KEYS (vu sur un appareil, éteint partout)');
  ok(/brancherNouveautes\(\{\s*load,\s*save,\s*onCloudReady\s*\}\)/.test(app), 'G2 la coque branche le registre après la lecture du nuage');
  const marques = {
    'src/natif/ecrans/Ventes.jsx': 'genre="ventes"', 'src/natif/ecrans/AnnoncesCartes.jsx': 'genre="annonces"', 'src/BoiteEmails.jsx': 'genre="emails"',
    'src/ecrans/Comptabilite.jsx': "genre:'messages'", 'src/favorisPilote/Centre.jsx': 'genre="favoris"', 'src/natif/RetraitsPoints.jsx': 'genre="retraits"',
    'src/ecrans/Leboncoin.jsx': 'genre="leboncoin"', 'src/ecrans/Vestiaire.jsx': 'genre="vestiaire"', 'src/ecrans/Ebay.jsx': 'genre="ebay"',
    'src/ecrans/FilsTous.jsx': 'genre="messages"', 'src/natif/ecrans/AchatsV3.jsx': 'genre="retraits"',
  };
  for (const [f2, m] of Object.entries(marques)) ok(lire(f2).includes(m), `G3 ${f2} porte la marque ${m}`);
  ok(M.GENRES_FORTS.includes('emails') && M.GENRES_FORTS.includes('retraits'), 'G4 e-mails et retraits ont la variante forte (Julien : « mets l’accent sur ça »)');

  // H. (22 déc., nouveau-fin)
  const sansCom = (t) => t.replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  // H1 un seul point : aucune rangée ne dessine plus de point « non lu »
  const fils = sansCom(lire('src/ecrans/FilsTous.jsx'));
  ok(!/data-fil-nl|vrm-kr-nl/.test(fils), 'H1 Messages : plus de point « non lu » sur une conversation (le gras le dit)');
  ok(!/vrm-nouveau-sans-diode/.test(fils) && /<MarqueNouveau genre="messages" id=\{f\.cle\} t=\{f\.at\}\/>/.test(fils), 'H2 Messages : le point de la rangée est TOUJOURS « Nouveau » (jamais tu sur une non lue)');
  ok(/is-nonlu/.test(fils) && /tr\('messages\.nonLu'\)/.test(fils), 'H3 Messages : « non lu » reste dit (gras + lecteur d’écran)');
  const lc = sansCom(app.slice(app.indexOf('function LigneConv('), app.indexOf('function CadreFil(')));
  ok(lc.length > 100 && !/vrm-msg-dot/.test(lc) && /is-nonlu/.test(lc), 'H4 conversations des sites (LigneConv) : non lu = gras, plus de point');
  const boite = sansCom(lire('src/BoiteEmails.jsx'));
  ok(!/data-boite-point=/.test(boite) && /data-pas-lu=/.test(boite), 'H5 e-mails : non lu = sujet en gras, plus de point');
  const css = lire('src/messages/messages-21dec.css');
  ok(!/vrm-nouveau-sans-diode/.test(css), 'H6 la règle « la diode Nouveau se tait sur une non lue » est retirée');
  ok(M.SENS_DU_POINT === 'nouveau', 'H7 le point a UN sens : « Nouveau »');
  const ncss = lire('src/vu/nouveaute.css');
  ok(/\.vrm-nav-badge-point[\s\S]{0,200}\.vrm-nav-nouveau-point[\s\S]{0,200}width: 6px !important/.test(ncss), 'H8 menu : les points du menu sont LE point « Nouveau » (6 px, accent)');
  // H9-H11 plusieurs identités sur une rangée, le menu dédoublonné (une fonction absente rapporte, ne fait pas tomber l'audit)
  const F = { nouvellesEntrees: typeof M.nouvellesEntrees === 'function' ? M.nouvellesEntrees : () => [], compteEcranListes: typeof M.compteEcranListes === 'function' ? M.compteEcranListes : () => undefined };
  let rv = M.amorcer(M.amorcer(M.amorcer(null, 'ventes', H), 'bordereaux', H), 'litiges', H);
  rv = M.marquerVus(rv, 'ventes', [{ id: 'v:1', t: H + min }], H + 2 * min);
  const ent = F.nouvellesEntrees(rv, [{ genre: 'ventes', id: 'v:1', t: H + min }, { genre: 'bordereaux', id: 'v:1', t: H + 5 * min }]);
  ok(ent.length === 1 && ent[0] && ent[0].genre === 'bordereaux', 'H9 vente vue, bordereau arrivé ensuite : la rangée est nouvelle par SON bordereau');
  ok(F.nouvellesEntrees(rv, [{ genre: 'ventes', id: 'v:1', t: H + min }, { genre: 'bordereaux', id: 'v:1', t: null }]).length === 0, 'H10 bordereau sans heure de capture ⇒ pas su ⇒ rien');
  const listes = { ventes: [{ id: 'v:2', t: H + min }], bordereaux: [{ id: 'v:2', t: H + 2 * min }, { id: 'v:3', t: H + 2 * min }], litiges: [{ id: 'vinted:9', t: H + 3 * min }] };
  ok(F.compteEcranListes(rv, listes, 'ventes') === 3, 'H11 menu Ventes : vente + son bordereau = 1, + un bordereau, + un litige = 3 (distincts)', String(F.compteEcranListes(rv, listes, 'ventes')));
  ok(F.compteEcranListes(rv, listes, 'achats') === null && F.compteEcranListes(null, listes, 'ventes') === null, 'H12 menu : rien publié ou nuage pas lu ⇒ pas su (jamais 0 inventé)');
  const rv2 = M.marquerVus(rv, 'bordereaux', [{ id: 'v:2', t: H + 2 * min }, { id: 'v:3', t: H + 2 * min }], H + 4 * min);
  ok(F.compteEcranListes(rv2, listes, 'ventes') === 2, 'H13 vu ailleurs (registre synchronisé) ⇒ le nombre du menu baisse sans rouvrir l’écran', String(F.compteEcranListes(rv2, listes, 'ventes')));
  ok(M.ECRAN_DU_GENRE.litiges === 'ventes' && M.ECRAN_DU_GENRE.bordereaux === 'ventes' && M.ECRAN_DU_GENRE.achats === 'achats', 'H14 litiges et bordereaux comptent au menu Ventes, achats au menu Achats');
  ok(M.GENRES_FORTS.includes('bordereaux'), 'H15 un bordereau arrivé a la variante forte');
  const nv = lire('src/vu/Nouveaute.jsx');
  ok(/compteEcranListes\(brut, items, ecran\)/.test(nv) && !/vrm_captes_n'\)\s*\|\|/.test(nv), 'H16 le menu recalcule sur le registre (plus de nombre figé de la dernière visite)');
  // H17 Achats : la même mémoire que Ventes
  const ach = sansCom(lire('src/natif/ecrans/AchatsV3.jsx'));
  ok(/<MarqueNouveau genre="achats" id=\{t\.cle\} t=\{t\.t\}\/>/.test(ach) && /useNouveautes\('achats'/.test(ach) && (ach.match(/<MarqueAchat t=\{t\}\/>/g) || []).length >= 4, 'H17 Achats : chaque rangée (photos, liste, tableau, lot) porte « Nouveau », nombre au menu');
  // H18-H22 l'heure de capture des retours, litiges, bordereaux
  const Lt = await mod('src/litiges.js'); const St = await mod('src/retoursStock.js'); const Cas = await mod('src/retoursLitigesCas.js');
  const v = [{ transaction_id: 11, title: 'X', status: 'Retour en cours', date: '2026-12-01T10:00:00Z' }, { transaction_id: 12, title: 'Y', status: 'Vendu', date: '2026-12-01T10:00:00Z' }];
  const etats = (tx) => (tx === '12' ? { s: 430, su: '2026-12-21T09:00:00Z', cap: '2026-12-22T09:00:00Z' } : tx === '11' ? { s: 0, su: '2026-12-20T08:00:00Z', cap: '2026-12-22T09:30:00Z' } : null);
  const lit = Lt.litigesEnCours({ ventes: v, achats: [], emails: [], etats, maintenant: H + 86400e3 });
  const l12 = lit.lignes.find((x) => x.cle === 'v:12');
  ok(l12 && l12.captureLe === '2026-12-21T09:00:00Z', 'H18 litige : l’heure de capture = la date que Vinted pose sur l’état (su), jamais la relecture (cap) ni la vente', l12 && l12.captureLe);
  const ret = St.retoursEnCours({ ventes: v, etats, maintenant: H + 86400e3 });
  const r11 = ret.lignes.find((x) => x.cle === '11');
  ok(r11 && r11.captureLe === '2026-12-20T08:00:00Z', 'H19 retour : l’heure de capture = la date du retour lue', r11 && r11.captureLe);
  const res = Cas.casRetoursLitiges({ litiges: { etat: 'lu', cartes: [{ cle: 'v:11', tx: '11', plateforme: 'vinted', genre: 'retour', captureLe: '2026-12-19T08:00:00Z' }, { cle: 'v:13', tx: '13', plateforme: 'vinted', genre: 'probleme' }], anciennes: [], plateformes: [], manques: [] },
    retours: { etat: 'lu', lignes: [{ cle: '11', tx: '11', plateforme: 'vinted', etape: 'initie', captureLe: '2026-12-20T08:00:00Z' }] } });
  const tous = Cas.GROUPES_RLC.flatMap((g) => res.groupes[g]);
  const c11 = tous.find((c) => c.identite === 'vinted:11'), c13 = tous.find((c) => c.identite === 'vinted:13');
  ok(c11 && c11.capteLe === Date.parse('2026-12-20T08:00:00Z'), 'H20 un cas : l’événement le plus RÉCENT (carte ou retour) le date', c11 && String(c11.capteLe));
  ok(c13 && c13.capteLe === null, 'H21 un cas sans heure lue ⇒ null (pas de « Nouveau »)');
  const MV = await mod('src/ventes/modeleVentes.js');
  const rg2 = MV.rangeeEnvoyer({ cle: 'v:1', bordAt: [null, '2026-12-22T08:00:00Z'], vendueLe: '2026-12-01T10:00:00Z' });
  ok(rg2.bordAt === Date.parse('2026-12-22T08:00:00Z') && MV.rangeeEnvoyer({ cle: 'v:2', vendueLe: '2026-12-01T10:00:00Z' }).bordAt === null, 'H22 bordereau : l’heure de capture (e-mail, sinon étiquette captée), jamais la date de vente');
  const compta = lire('src/ecrans/Comptabilite.jsx');
  ok(/bordAt: \[b && b\.receivedAt, capte && capte\.capturedAt\]/.test(compta), 'H23 Ventes : la rangée reçoit l’heure de réception du bordereau / de capture de l’étiquette');
  const vt = sansCom(lire('src/natif/ecrans/Ventes.jsx')), cr = sansCom(lire('src/natif/ecrans/CasRetours.jsx'));
  ok((vt.match(/genre: 'bordereaux', id: r\.cle, t: r\.bordAt/g) || []).length >= 2 && /useNouveautes\('bordereaux'/.test(vt), 'H24 Ventes « À envoyer » (rangée et liste) : un bordereau capté allume SA vente (une marque), nombre au menu');
  ok(/<MarqueNouveau genre="litiges" id=\{c\.identite\} t=\{c\.capteLe\}\/>/.test(cr) && /useNouveautes\('litiges'/.test(cr), 'H25 Retours et litiges : chaque cas à SON identité porte « Nouveau »');

  if (!silencieux) {
    if (echecs.length) { console.log('✗ audit-nouveautes-captees : ' + echecs.length + ' échec(s)'); for (const e of echecs) console.log('  · ' + e); }
    else console.log('✓ audit-nouveautes-captees : amorce, nouveau → vu, updated_at ignoré, pas su, élagage, deux appareils, branchement');
  }
  return echecs;
}

// Les sources (fichier, de, vers) : réaffaiblies une à une dans une copie lue par l'audit.
const MUTATIONS_SOURCES = [
  ['le point « non lu » revient dans Messages', 'src/ecrans/FilsTous.jsx', "{f.nonLu === true ? <span className=\"vrm-sr-seul\" data-fil-nonlu-dit=\"\">", "{f.nonLu === true ? <i className=\"vrm-kr-nl\" data-fil-nl=\"\"/> : null}{f.nonLu === true ? <span className=\"vrm-sr-seul\" data-fil-nonlu-dit=\"\">"],
  ['la diode « Nouveau » se tait sur une non lue', 'src/ecrans/FilsTous.jsx', '<MarqueNouveau genre="messages" id={f.cle} t={f.at}/>', "<MarqueNouveau genre=\"messages\" id={f.cle} t={f.at} className={f.nonLu === true ? 'vrm-nouveau-sans-diode' : ''}/>"],
  ['LigneConv redessine le point', 'src/App.jsx', "{point ? <span className=\"vrm-sr-seul\" data-conv-nonlu-dit=\"\">", "{point && <span className=\"vrm-msg-dot\"/>}{point ? <span className=\"vrm-sr-seul\" data-conv-nonlu-dit=\"\">"],
  ['e-mails : le point revient', 'src/BoiteEmails.jsx', '<span className="n-mail-point" aria-hidden="true"/>{/*', "<span className=\"n-mail-point\" aria-hidden=\"true\" data-boite-point={pasLu ? '1' : '0'}/>{/*"],
  ['Achats sans marque', 'src/natif/ecrans/AchatsV3.jsx', '<MarqueNouveau genre="achats" id={t.cle} t={t.t}/>', 'null'],
  ['litige daté par la relecture (cap)', 'src/litiges.js', 'return e && Number.isFinite(Date.parse(str(e.su))) ? str(e.su) : null;', 'return e && Number.isFinite(Date.parse(str(e.cap || e.su))) ? str(e.cap || e.su) : null;'],
  ['retour sans heure de capture', 'src/retoursStock.js', 'retourLe: su, captureLe: su };', 'retourLe: su };'],
  ['cas : la carte seule', 'src/retoursLitigesCas.js', 'cas.capteLe = plusTard(cas.capteLe, msDe(l.captureLe));', ''],
  ['bordereau daté par la vente', 'src/ventes/modeleVentes.js', 'bordAt: tempsVente(f.bordAt),', 'bordAt: tempsVente(f.vendueLe),'],
  ['Ventes sans le bordereau', 'src/natif/ecrans/Ventes.jsx', "aussi={[{ genre: 'bordereaux', id: r.cle, t: r.bordAt }]}", ''],
];

const MUTATIONS = [
  ['amorce ignorée (tout ce qui existe s’allume)', 'if (t <= depuis) return false;', ''],
  ['updated_at lu', "if (c === 'updated_at' || c === 'updatedAt') continue;", ''],
  ['updated_at dans la liste des champs', "export const CHAMPS_TEMPS = Object.freeze(['capturedAt',", "export const CHAMPS_TEMPS = Object.freeze(['updated_at', 'capturedAt',"],
  ['pas su allumé', "if (!genre || id == null || id === '' || !Number.isFinite(t) || t <= 0) return false;", "if (!genre || id == null || id === '') return false; if (!Number.isFinite(t)) return true;"],
  ['vu ignoré', 'return !(Number.isFinite(vu) && t <= vu);', 'return true;'],
  ['élagage sans relever l’amorce', 'const depuis = Math.max(Number(r.depuis[genre]) || 0, plafond);', 'const depuis = Number(r.depuis[genre]) || 0;'],
  ['pas d’élagage', 'if (ids.length <= max) return r;', 'return r;'],
  ['avenir accepté', 'if (ms < PLANCHER_MS || ms > maintenant + AVENIR_TOLERE_MS) return null;', ''],
  ['menu sans dédoublonnage', 'for (const id of nouveaux(brut, g, listes[g])) ids.add(id);', 'for (const id of nouveaux(brut, g, listes[g])) ids.add(g + id);'],
  ['menu : 0 inventé', 'return connu ? ids.size : null;', 'return ids.size;'],
  ['plusieurs identités : la première seule', "return entrees.filter((e) => e && estNouveau(brut, e.genre, e.id, versMs(e.t)));", "return entrees.slice(0, 1).filter((e) => e && estNouveau(brut, e.genre, e.id, versMs(e.t)));"],
];

(async () => {
  const echecs = await verifier(SRC);
  let rouge = echecs.length > 0;
  if (process.argv.includes('--mutation')) {
    const texte = fs.readFileSync(SRC, 'utf8');
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nouv-mut-'));
    for (const [nom, de, vers] of MUTATIONS) {
      if (!texte.includes(de)) { console.log('✗ mutation introuvable : ' + nom); rouge = true; continue; }
      const f = path.join(dir, 'nouveaute-' + Math.random().toString(36).slice(2) + '.mjs');
      fs.writeFileSync(f, texte.replace(de, vers));
      const e = await verifier(f, { silencieux: true });
      if (e.length) console.log(`✓ mutation « ${nom} » ⇒ rouge (${e.length} échec(s), ex. ${e[0]})`);
      else { console.log(`✗ mutation « ${nom} » n’a rien fait rougir`); rouge = true; }
    }
    const JS_MODULES = new Set(['src/litiges.js', 'src/retoursStock.js', 'src/retoursLitigesCas.js', 'src/ventes/modeleVentes.js']);
    for (const [nom, fichier, de, vers] of MUTATIONS_SOURCES) {
      const orig = LIRE(fichier);
      if (!orig.includes(de)) { console.log('✗ mutation introuvable : ' + nom); rouge = true; continue; }
      const mute = orig.replace(de, vers);
      const opts = { silencieux: true, lire: (f) => (f === fichier ? mute : LIRE(f)), modules: {} };
      let copie = null;
      if (JS_MODULES.has(fichier)) {   // un module exécuté : la copie mutée est posée À CÔTÉ (ses imports relatifs restent justes), puis retirée
        copie = path.join(RACINE, path.dirname(fichier), '.mut-' + Math.random().toString(36).slice(2) + '.mjs');
        fs.writeFileSync(copie, mute); opts.modules[fichier] = copie;
      }
      try {
        const e = await verifier(SRC, opts);
        if (e.length) console.log(`✓ mutation « ${nom} » ⇒ rouge (${e.length} échec(s), ex. ${e[0]})`);
        else { console.log(`✗ mutation « ${nom} » n’a rien fait rougir`); rouge = true; }
      } finally { if (copie) fs.rmSync(copie, { force: true }); }
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  process.exit(rouge ? 1 : 0);
})();
