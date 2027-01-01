'use strict';
// ════════════════════════════════════════════════════════════════════════════
//  CE QUI DISTINGUE LE PAQUET DU CHROME WEB STORE de l'extension installée à la main (1er janv. 2027) — tout est ICI.
//   1. background.js : la ligne `<paquet-boutique>` passe à `true` (aucun message automatique, accord avant toute collecte) ;
//   2. manifest.json : les accès FACULTATIFS aux sites fermés (Leboncoin, Vestiaire) et les fichiers ouverts à leurs pages retirés, et le stockage `*.amazonaws.com` qui
//      n'était demandé qu'avec Vestiaire ; les bordereaux Vinted ont leurs trois hôtes exacts (`host_permissions`, inchangés) ;
//   3. les commentaires de NOS fichiers retirés (acorn pour le JavaScript, postcss pour les styles des pages) : aucun nom changé,
//      aucune chaîne touchée, rien de compacté. Les bibliothèques tierces et les mentions de licence restent telles quelles.
//  `comparer` prouve fichier par fichier que le paquet EST la source, à ces trois différences près (arbre du programme identique).
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path');
// Chargés au moment de s'en servir : la fabrication des autres zips n'en a pas besoin.
const acorn = { parse: (...a) => require('acorn').parse(...a) }, postcss = { parse: (...a) => require('postcss').parse(...a) };

const LIGNE_BOUTIQUE = /^const PAQUET_BOUTIQUE = false; \/\/ <paquet-boutique>$/m;
function boutiquer(bg) {
  const s = String(bg);
  if ((s.match(new RegExp(LIGNE_BOUTIQUE.source, 'gm')) || []).length !== 1) throw new Error('background.js : la ligne <paquet-boutique> (PAQUET_BOUTIQUE = false) est introuvable ou en double');
  return s.replace(LIGNE_BOUTIQUE, 'const PAQUET_BOUTIQUE = true; // <paquet-boutique>');
}

const ACCES_FERMES = Object.freeze(['https://*.leboncoin.fr/*', 'https://*.vestiairecollective.com/*', 'https://*.amazonaws.com/*']);
function manifesteBoutique(m) {
  const b = JSON.parse(JSON.stringify(m));
  b.optional_host_permissions = (b.optional_host_permissions || []).filter((h) => !ACCES_FERMES.includes(h));
  // Les fichiers du paquet ouverts aux pages de ces sites : plus aucun (un site fermé ne charge rien de nous).
  b.web_accessible_resources = (b.web_accessible_resources || []).map((r) => ({ ...r, matches: (r.matches || []).filter((h) => !ACCES_FERMES.includes(h)) })).filter((r) => r.matches.length);
  return b;
}

const TIERS = /^pdf[-.]/i;                                            // pdf-lib, pdf.js : leurs fichiers d'origine, jamais retouchés
const LICENCE = /^!|@license|@preserve|copyright|SPDX-License/i;
const OPTIONS = { ecmaVersion: 'latest', sourceType: 'script', allowReturnOutsideFunction: true, allowHashBang: true, allowAwaitOutsideFunction: true };

// Retire des plages de texte. Un commentaire seul sur sa ligne part avec sa ligne ; en bout de ligne, avec les blancs qui le précèdent ;
// au milieu, un blanc le remplace (deux mots ne se collent jamais) ; s'il contenait un retour à la ligne, il en reste un (`return /*\n*/ x`).
function retirer(s, plages) {
  let out = '', k = 0;
  for (const [d, f] of plages) {
    let a = d; while (a > k && (s[a - 1] === ' ' || s[a - 1] === '\t')) a--;
    let z = f; while (s[z] === ' ' || s[z] === '\t') z++;
    const seulAvant = a === 0 || s[a - 1] === '\n', finit = z >= s.length || s[z] === '\n' || (s[z] === '\r' && s[z + 1] === '\n');
    if (seulAvant && finit) { out += s.slice(k, a); k = z >= s.length ? z : s[z] === '\r' ? z + 2 : z + 1; }
    else if (finit) { out += s.slice(k, a); k = z; }
    else { out += s.slice(k, a) + (s.slice(d, f).includes('\n') ? '\n' : ' '); k = z; }
  }
  return out + s.slice(k);
}
function jsSansCommentaires(js) {
  const l = [];
  acorn.parse(js, { ...OPTIONS, onComment: (bloc, t, d, f) => { if (!LICENCE.test(t.trim())) l.push([d, f]); } });
  return retirer(js, l);
}
function cssSansCommentaires(css) {
  const l = [];
  postcss.parse(css).walkComments((c) => { if (!LICENCE.test(c.text)) l.push([c.source.start.offset, c.source.end.offset]); });
  return retirer(css, l);
}
// Une page : ses blocs `<style>` (postcss) et ses commentaires HTML hors `<style>`/`<script>`.
function htmlSansCommentaires(h) {
  let out = '', i = 0;
  while (i < h.length) {
    const st = h.indexOf('<style', i), sc = h.indexOf('<script', i), co = h.indexOf('<!--', i);
    const p = [st, sc, co].filter((x) => x >= 0).sort((a, b) => a - b)[0];
    if (p === undefined) { out += h.slice(i); break; }
    if (p === co) { const f = h.indexOf('-->', p); if (f < 0) throw new Error('commentaire HTML sans fin'); h = retirer(h, [[p, f + 3]]); continue; }   // `h` raccourci, on reprend au même endroit
    const ferme = p === st ? '</style>' : '</script>', d = h.indexOf('>', p) + 1, f = h.indexOf(ferme, d); if (f < 0) throw new Error('bloc sans fin : ' + ferme);
    out += h.slice(i, d) + (p === st ? cssSansCommentaires(h.slice(d, f)) : h.slice(d, f)) + ferme; i = f + ferme.length;
  }
  return out;
}

// Le contenu attendu dans le paquet pour CE fichier de la source (Buffer → Buffer).
function versBoutiqueUn(nom, buf) {
  if (nom === 'manifest.json') return Buffer.from(JSON.stringify(manifesteBoutique(JSON.parse(buf.toString('utf8'))), null, 2) + '\n');
  if (TIERS.test(nom)) return buf;
  if (nom.endsWith('.js')) { const s = buf.toString('utf8'); return Buffer.from(jsSansCommentaires(nom === 'background.js' ? boutiquer(s) : s)); }
  if (nom.endsWith('.html')) return Buffer.from(htmlSansCommentaires(buf.toString('utf8')));
  return buf;
}

// ── LA PREUVE ── l'arbre du programme, sans les positions : mêmes instructions, mêmes noms, mêmes chaînes (texte brut compris).
function empreinteJs(js) {
  const ast = acorn.parse(js, OPTIONS);
  return JSON.stringify(ast, (k, v) => (k === 'start' || k === 'end' ? undefined : typeof v === 'bigint' ? String(v) + 'n' : v instanceof RegExp ? String(v) : v));
}
function commentairesRestants(js) { const l = []; acorn.parse(js, { ...OPTIONS, onComment: (b, t) => { if (!LICENCE.test(t.trim())) l.push(t.trim().slice(0, 80)); } }); return l; }
function comparerUn(nom, source, paquet) {
  if (!paquet) return 'absent du paquet';
  if (nom === 'manifest.json') { let p = null; try { p = JSON.parse(paquet.toString('utf8')); } catch (_) { return 'illisible'; } return JSON.stringify(p) === JSON.stringify(manifesteBoutique(JSON.parse(source.toString('utf8')))) ? '' : 'manifeste différent (au-delà des accès fermés)'; }
  if (nom.endsWith('.js') && !TIERS.test(nom)) {
    const s = source.toString('utf8'), p = paquet.toString('utf8');
    try {
      if (empreinteJs(nom === 'background.js' ? boutiquer(s) : s) !== empreinteJs(p)) return 'programme différent de la source';
      const r = commentairesRestants(p); return r.length ? `${r.length} commentaire(s) resté(s) : « ${r[0]} »` : '';
    } catch (e) { return 'ne s’analyse pas : ' + e.message; }
  }
  return Buffer.from(paquet).equals(versBoutique(nom, source)) ? '' : 'contenu différent';
}
// Un même contenu n'est jugé qu'une fois par lancement (les audits refabriquent le paquet une quinzaine de fois) : la clé est l'empreinte des octets.
const memo = new Map(), sha = (b) => (b ? require('crypto').createHash('sha256').update(b).digest('hex') : '-');
const unefois = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const versBoutique = (nom, buf) => (/\.(js|html|json)$/.test(nom) ? unefois('v:' + nom + sha(buf), () => versBoutiqueUn(nom, buf)) : buf);
const comparer = (nom, source, paquet) => unefois('c:' + nom + sha(source) + sha(paquet), () => comparerUn(nom, source, paquet));

// Un nom d'outil concurrent dans un fichier du paquet. Zéro partout, sauf les NOMS INTERNES ci-dessous (constantes, clés de réglages déjà
// rangées chez les vendeurs, commandes échangées avec l'app) : jamais affichés, les renommer perdrait des réglages. Liste FERMÉE : un de plus ⇒ rouge.
const CONCURRENTS = /bleam|vintex|v-?tools|vinkit|resellio|\bdotb\b|vendoo|crosslist/i;
const NOMS_INTERNES = new Set(['BLEAM_AU_POINT','BLEAM_CLE','BLEAM_LITIGE','BLEAM_MEMO','BLEAM_PRESETS','BLEAM_PROCHAIN','BLEAM_SECTIONS','BLEAM_STRATEGIES','BLEAM_TRIS','BLEAM_VENTES_N','COMME_BLEAM','INITIATEUR_BLEAM','ORDRE_MODIF_VINTEX','bleam','bleamCompte','bleamDe','bleamDetailHtml','bleamEnt','bleamEtapes','bleamSection','bleamTextes','bleam_eval_pas_appris','bleam_eval_pas_lu','bleam_eval_sans_conversation','bleam_ouverte','bleam_ouverte_ko_','brancherBleam','commeBleamHtml','commeBleamLire','commeBleamPoser','delaiOffreBleam','lireCommeBleam','lireMemoBleam','marquerLuCommeBleam','offreBleam','poserCommeBleam','poserMemoBleam','poserReglagesCommeBleam','reglagesCommeBleam','seqBleam','sequenceFavoriBleam','vinted_bleam','vintex','vrmBleamMemo','vrmBleamProchain','vrmCommeBleam']);
function concurrents(nom, buf) {
  if (TIERS.test(nom) || !/\.(js|json|html|css|txt|md)$/.test(nom)) return [];
  const vus = new Set();
  for (const m of buf.toString('utf8').matchAll(/[\p{L}\p{N}_$]*(?:bleam|vintex|v-?tools|vinkit|resellio|dotb|vendoo|crosslist)[\p{L}\p{N}_$]*/giu)) if (CONCURRENTS.test(m[0]) && !(nom.endsWith('.js') && NOMS_INTERNES.has(m[0]))) vus.add(m[0]);
  return [...vus];
}
module.exports = { concurrents, NOMS_INTERNES, boutiquer, manifesteBoutique, ACCES_FERMES, versBoutique, comparer, jsSansCommentaires, cssSansCommentaires, htmlSansCommentaires, empreinteJs, commentairesRestants, TIERS };
