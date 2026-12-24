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
// `--mutation` : réaffaiblit chaque règle dans une copie du module et exige que l'audit devienne ROUGE.
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { pathToFileURL } = require('url');

const RACINE = path.resolve(__dirname, '..');
const SRC = path.join(RACINE, 'src/vu/nouveaute.js');

async function verifier(cheminModule, { silencieux = false } = {}) {
  const M = await import(pathToFileURL(cheminModule).href + '?v=' + Math.random());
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
  const app = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8');
  const sync = app.slice(app.indexOf('const SYNC_KEYS = ['), app.indexOf('];', app.indexOf('const SYNC_KEYS = [')));
  ok(/\bCLE_CAPTES_VUS\b/.test(sync), 'G1 la clé du registre est dans SYNC_KEYS (vu sur un appareil, éteint partout)');
  ok(/brancherNouveautes\(\{\s*load,\s*save,\s*onCloudReady\b/.test(app), 'G2 la coque branche le registre après la lecture du nuage');
  const marques = {
    'src/natif/ecrans/Ventes.jsx': 'genre="ventes"', 'src/natif/ecrans/AnnoncesCartes.jsx': 'genre="annonces"', 'src/BoiteEmails.jsx': 'genre="emails"',
    'src/ecrans/Comptabilite.jsx': "genre:'messages'", 'src/favorisPilote/Centre.jsx': 'genre="favoris"', 'src/natif/RetraitsPoints.jsx': 'genre="retraits"',
    'src/ecrans/Leboncoin.jsx': 'genre="leboncoin"', 'src/ecrans/Vestiaire.jsx': 'genre="vestiaire"', 'src/ecrans/Ebay.jsx': 'genre="ebay"',
    'src/ecrans/FilsTous.jsx': 'genre="messages"', 'src/natif/ecrans/AchatsV3.jsx': 'genre="retraits"',
    'src/natif/ecrans/OffresSansReponse.jsx': 'genre="offres"', 'src/messages/FavorisMessages.jsx': 'genre="favenvois"',
  };
  for (const [f2, m] of Object.entries(marques)) ok(fs.readFileSync(path.join(RACINE, f2), 'utf8').includes(m), `G3 ${f2} porte la marque ${m}`);
  ok(M.GENRES_FORTS.includes('emails') && M.GENRES_FORTS.includes('retraits'), 'G4 e-mails et retraits ont la variante forte (Julien : « mets l’accent sur ça »)');

  // H. (23 déc.) le nombre du menu se calcule sur le registre du NUAGE (jamais un nombre gardé par l'appareil)
  {
    const R0 = { v: 1, depuis: { messages: H, ventes: H, annonces: H }, vus: {} };
    const L = M.listeACacher(R0, 'messages', [{ id: 'c1', t: H + min }, { id: 'c2', t: H + 2 * min }, { id: 'vieux', t: H - min }], H + 3 * min);
    ok(L && L.items.length === 2 && !L.items.some((x) => x[0] === 'vieux'), 'H1 la liste gardée ne contient que ce qui peut encore être nouveau (après l’amorce)');
    ok(M.compteGenre(R0, 'messages', L, null) === 2, 'H2 deux conversations nouvelles ⇒ 2');
    const Rvu = M.marquerVus(R0, 'messages', [{ id: 'c1', t: H + min }], H + 4 * min);
    ok(M.compteGenre(Rvu, 'messages', L, null) === 1, 'H3 vue sur l’AUTRE appareil (registre du nuage) ⇒ le nombre gardé ici tombe à 1');
    ok(M.compteGenre(null, 'messages', L, null) === null && M.compteGenre(undefined, 'messages', L, []) === null, 'H4 registre pas lu ⇒ pas su (aucune diode)');
    ok(M.compteGenre(R0, 'messages', null, null) === null, 'H5 ni liste ni journal ⇒ pas su');
    const J = M.journalVersGenres([
      { p: 'vinted', c: '1', s: 'ventes', id: '9001', t: H + 10 * min },
      { p: 'vinted', c: '1', s: 'messages', id: '77@1', t: H + 11 * min }, { p: 'vinted', c: '1', s: 'messages', id: '77@2', t: H + 12 * min },
      { p: 'vinted', c: '1', s: 'refus', id: 'x', t: H + 13 * min }, { p: 'leboncoin', c: 'a', s: 'ventes', id: 'L1', t: H + 13 * min },
    ]);
    ok(J.filter((e) => e.genre === 'messages').length === 1, 'H6 trois messages d’une conversation = UNE ligne (par identité)');
    ok(!J.some((e) => e.id.includes('|x')) && J.some((e) => e.genre === 'leboncoin'), 'H7 un refus n’allume rien ; une vente Leboncoin va à Leboncoin');
    ok(M.compteGenre(R0, 'ventes', null, J) === 1, 'H8 vente captée pendant l’absence, jamais calculée ici ⇒ comptée par le journal');
    ok(M.compteGenre(R0, 'ventes', { at: H + 20 * min, items: [] }, J) === 0, 'H9 une liste calculée APRÈS la capture la contient déjà : pas comptée deux fois');
    const Rv2 = M.marquerVus(R0, 'ventes', [{ id: 'autre', t: H + 15 * min }], H + 30 * min);
    ok(M.compteGenre(Rv2, 'ventes', null, J) === 0, 'H10 regardé ailleurs APRÈS la capture ⇒ éteint (jamais allumé sur un doute)');
    ok(M.compteGenre(R0, 'messages', L, J) === 3, 'H11 liste gardée + journal plus récent s’additionnent (2 + 1)');
    ok(M.compteEcran({ annonces: 4 }, 'paires') === 4, 'H12 l’onglet « Annonces » de la barre (identifiant « paires ») porte le nombre des annonces');
    ok(M.ECRAN_DU_GENRE.offres === 'messages' && M.ECRAN_DU_GENRE.favenvois === 'messages', 'H13 offres reçues et messages aux favoris envoyés comptent dans Messages');
    // H15-H17 (revue qualité du 23 déc.) : l'UNION par identité — jamais deux fois le même élément dans le menu.
    const Lc = M.listeACacher(R0, 'messages', [{ id: 'v:3150000000:40001234', t: H + min }], H + 5 * min);
    const Jc = M.journalVersGenres([{ p: 'vinted', c: '3150000000', s: 'messages', id: '40001234@9', t: H + 30 * min }]);
    ok(M.compteGenre(R0, 'messages', Lc, Jc) === 1, 'H15 conversation déjà listée (pas vue) + nouveau message au journal ⇒ 1, pas 2');
    const Rcv = M.marquerVus(R0, 'messages', [{ id: 'v:3150000000:40001234', t: H + min }], H + 6 * min);
    ok(M.compteGenre(Rcv, 'messages', Lc, Jc) === 1, 'H16 conversation vue puis nouveau message ⇒ elle se rallume (1)');
    const Jo = M.journalVersGenres([{ p: 'vinted', c: '1', s: 'offres', id: '55556666:o1', t: H + 30 * min }, { p: 'vinted', c: '1', s: 'messages', id: '55556666@3', t: H + 31 * min }]);
    ok(Jo.length === 1, 'H17 une offre ET un message d’une même conversation = 1 « nouveau »');
    const Ro = { v: 1, depuis: { messages: H, offres: H }, vus: {} };
    const tot = M.comptesGenres(Ro, { offres: { at: H + 5 * min, items: [['v:1:55556666:o1', H + 2 * min]] } }, Jo);
    ok((tot.offres || 0) + (tot.messages || 0) === 1, 'H18 une offre listée dans « offres » et rangée par le journal en « messages » compte UNE fois dans Messages (' + JSON.stringify(tot) + ')');
    const L3 = M.listeACacher(R0, 'messages', [{ id: 'v:3150000000:40000001', t: H + min }], H + 5 * min);
    const J3 = M.journalVersGenres([{ p: 'vinted', c: '3150000000', s: 'messages', id: '3150000000@1', t: H + 30 * min }]);
    ok(M.compteGenre(R0, 'messages', L3, J3) === 2, 'H19 une conversation listée + une entrée de journal dont l’identité vaut le n° du COMPTE ⇒ 2 (jamais fondue)');
    const Lx = M.listeACacher(R0, 'messages', [{ id: 'v:3150000011:40000001', t: H + min }, { id: 'v:3150000011:40000002', t: H + min }], H + 5 * min);
    const Jx = M.journalVersGenres([{ p: 'vinted', c: '3150000000', s: 'messages', id: '3150000011@1', t: H + 30 * min }]);
    ok(M.compteGenre(R0, 'messages', Lx, Jx) === 3, 'H20 une entrée dont l’identité vaut le n° d’un AUTRE compte ne se fond avec aucune de ses lignes ⇒ 3');
    ok(M.compteEspace({ ventes: 1, expedier: 2, annonces: 3, achats: 4, retraits: 5, messages: 7 }, 'vinted') === 15, 'H21 le site Vinted en tête de la colonne = ventes + colis + annonces + achats + retraits, sans Messages (qui a son entrée)');
    ok(M.compteEspace({ messages: 2, offres: 1, favenvois: 1 }, 'vinted', 'messages') === 4 && M.compteEspace({ leboncoin: 2 }, 'leboncoin', 'ventes') === 2 && M.compteEspace({}, 'vinted') === null, 'H22 un onglet d’espace porte ses genres ; rien de su ⇒ pas su');
    const appSrc = fs.readFileSync(path.join(RACINE, 'src/App.jsx'), 'utf8');
    ok(/nouveaux: <DiodeEspace site=\{t\.site\}\/>/.test(appSrc) && /nouveaux: <NouveauEcranOuDiode ecran=\{t\.id\}/.test(appSrc) && /nouveaux: <DiodeEspace site=\{espSite\} onglet=\{o\.id\}\/>/.test(appSrc), 'H23 la colonne à deux niveaux porte les diodes (tête : sites et écrans ; espace : ses onglets)');
    const NJ = fs.readFileSync(path.join(RACINE, 'src/vu/Nouveaute.jsx'), 'utf8').replace(/\/\/.*$/gm, '');
    ok(!/localStorage\.(get|set)Item\(\s*['"]vrm_captes_n['"]/.test(NJ) && /comptesGenres\(/.test(NJ), 'H14 le menu ne lit plus un nombre gardé par l’appareil (vrm_captes_n) : il recalcule sur le registre');
  }

  if (!silencieux) {
    if (echecs.length) { console.log('✗ audit-nouveautes-captees : ' + echecs.length + ' échec(s)'); for (const e of echecs) console.log('  · ' + e); }
    else console.log('✓ audit-nouveautes-captees : amorce, nouveau → vu, updated_at ignoré, pas su, élagage, deux appareils, branchement');
  }
  return echecs;
}

const MUTATIONS = [
  ['amorce ignorée (tout ce qui existe s’allume)', 'if (t <= depuis) return false;', ''],
  ['updated_at lu', "if (c === 'updated_at' || c === 'updatedAt') continue;", ''],
  ['updated_at dans la liste des champs', "export const CHAMPS_TEMPS = Object.freeze(['capturedAt',", "export const CHAMPS_TEMPS = Object.freeze(['updated_at', 'capturedAt',"],
  ['pas su allumé', "if (!genre || id == null || id === '' || !Number.isFinite(t) || t <= 0) return false;", "if (!genre || id == null || id === '') return false; if (!Number.isFinite(t)) return true;"],
  ['vu ignoré', 'return !(Number.isFinite(vu) && t <= vu);', 'return true;'],
  ['élagage sans relever l’amorce', 'const depuis = Math.max(Number(r.depuis[genre]) || 0, plafond);', 'const depuis = Number(r.depuis[genre]) || 0;'],
  ['pas d’élagage', 'if (ids.length <= max) return r;', 'return r;'],
  ['avenir accepté', 'if (ms < PLANCHER_MS || ms > maintenant + AVENIR_TOLERE_MS) return null;', ''],
  ['nombre du menu sans le registre', "if (aListe) for (const [id, t] of liste.items) if (estNouveau(r, genre, id, t)) comptes.add(genre + '#' + id);", "if (aListe) for (const [id] of liste.items) comptes.add(genre + '#' + id);"],
  ['registre pas lu ⇒ zéro au lieu de pas su', "const r = lireRegistre(brut); if (!r || !Number.isFinite(r.depuis[genre])) return null;\n  const aListe", "const r = lireRegistre(brut) || { v: 1, depuis: { [genre]: 0 }, vus: {} };\n  const aListe"],
  ['journal sans plancher', 'if (e.genre !== genre || !(e.t > plancher)) continue;', 'if (e.genre !== genre) continue;'],
  ['journal sans le dernier regard', 'aListe ? Number(liste.at) || 0 : 0, dernierVu(r, genre));', 'aListe ? Number(liste.at) || 0 : 0);'],
  ['alias « paires » retiré', 'const cible = ALIAS_ECRAN[ecran] || ecran;', 'const cible = ecran;'],
  ['messages comptés un par un', "const k = g + '|' + e.p + '|' + e.c + '|' + ident;", "const k = g + '|' + e.p + '|' + e.c + '|' + id;"],
  ['sans dédoublonnage liste / journal', "String(e.ident) !== String(e.c) ? index.get(String(e.ident)) : null;", "false ? index.get(String(e.ident)) : null;"],
  ['le n° du compte relie', "String(e.ident).length >= 4 && String(e.ident) !== String(e.c) ?", "String(e.ident).length >= 4 ?"],
  ['morceau partagé relie', "for (const [x, l] of [...index]) if (new Set(l.map((y) => y.cle)).size > 1) index.delete(x);", ""],
  ['sœurs ignorées', "for (const [g, l] of soeurs) indexer(g, l);", ""],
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
    fs.rmSync(dir, { recursive: true, force: true });
  }
  process.exit(rouge ? 1 : 0);
})();
