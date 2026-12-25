#!/usr/bin/env node
// ── audit-ext-conseils — « LES 8 » idées 2, 3, 7, 8 (23 déc., ext-conseils) ─────────────────────────────────────────
// Exécute les VRAIES règles sur des données INVENTÉES dont on connaît la réponse :
//   H  meilleures heures PAR COMPTE, à l'heure de PARIS, sur la date de VENTE (src/meilleureHeure/meilleureHeure.js) :
//      H1 deux comptes, deux réponses (dimanche 18–21 h / mardi 9–12 h) ; H2 seuil honnête 30 (29 ⇒ « peu », couverture dite) ;
//      H3 l'heure de Paris même si la machine est à Auckland, hiver ET été ; H4 la date de vente, jamais du versement ;
//      H5 une vente sans heure n'entre pas dans la grille (dite) ; H6 pas su ⇒ null, en cours ⇒ undefined ;
//      H7 (24 déc.) l’extension ne propose plus aucune « meilleure heure » (règle, message, texte, bouton) ;
//      H8 « Programmer » garde le champ « Date et heure » (SON choix).
//   P  « Republier » : aucune case cochée d'avance (src/natif/ecrans/RepublierPriorite.jsx `selectionParDefaut`).
//   I  « Venir de Vintex ou Bleam » (src/venirDe/venirDe.js) : I1 un prix mini ne vise QUE l'identifiant d'annonce du fichier —
//      un titre identique à une annonce ne relie jamais ; I2 rien de posé n'est écrasé sans SON choix ; I3 annonces pas lues ⇒
//      aucun prix écrit ; I4 un rythme hors bornes est refusé (jamais raboté), plus vite ⇒ confirmation ; I5 variables
//      traduites, inconnue ⇒ écarté, 8 messages au plus ; I6 bornes et défauts = ceux de src/reglagesAutoLigne.js.
//   A  l'aide de l'extension (src/aideExtension/aide.js) : chaque question a sa réponse dans les 5 langues, la recherche,
//      « Réponse sous {h} h » d'UNE constante, Discord seulement s'il est posé, la copie du panneau identique ; les
//      chiffres des réponses = ceux du code (plafonds, paliers 429/403, prudence).
//   node scripts/audit-ext-conseils.cjs [--prouve] [--recopie]
//     --recopie : refabrique le bloc <aide-extension-donnees> de vinted-sync-extension/vrm-ui.js ;
//     --prouve  : chaque mutation (la règle réaffaiblie) doit rougir.
'use strict';
process.env.TZ = 'Pacific/Auckland';   // H3 : la machine n'est PAS à Paris
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
const lire = (p) => fs.readFileSync(path.join(R, p), 'utf8');

// ── La recopie du bloc d'aide dans le panneau ────────────────────────────────────────────────────────────────────────
async function blocAide() {
  const aide = lire('src/aideExtension/aide.js');
  const contact = await import(pathToFileURL(path.join(R, 'src/contact.js')).href);
  const { QUESTIONS, REPONSE_SOUS_HEURES } = await import(pathToFileURL(path.join(R, 'src/aideExtension/aide.js')).href);
  const textes = {};
  for (const L of ['fr', 'en', 'es', 'it', 'de']) {
    const m = (await import(pathToFileURL(path.join(R, `src/i18n/langues/${L}/conseils.js`)).href)).default;
    textes[L] = Object.fromEntries(Object.entries(m).filter(([k]) => k.startsWith('aidext.')).map(([k, v]) => [k.slice(7), v]));
  }
  const fn = (nom) => { const m = new RegExp(`export (const ${nom} = [^\\n]+\\n|function ${nom}\\([\\s\\S]*?\\n\\}\\n)`).exec(aide); if (!m) throw new Error('aide.js : ' + nom + ' introuvable'); return m[1].replace(/^function /, 'function ').trim(); };
  const corps = [
    `  const AIDE_EXT = ${JSON.stringify({ delai: REPONSE_SOUS_HEURES, discord: contact.discordLien(), questions: QUESTIONS, textes })};`,
    '  ' + fn('normaliser').replace('const normaliser', 'const aideNormaliser'),
    '  ' + fn('chercher').replace('function chercher', 'function aideChercher').replace(/normaliser\(/g, 'aideNormaliser(').replace(/\n/g, '\n  '),
  ].join('\n');
  return corps;
}
const DEBUT = '  // </aide-extension-donnees>';
function poserBloc(ui, corps) {
  const i = ui.indexOf('  // <aide-extension-donnees>'), j = ui.indexOf(DEBUT);
  if (i < 0 || j < 0) throw new Error('vrm-ui.js : balises <aide-extension-donnees> absentes');
  const tete = ui.slice(i, j).split('\n').slice(0, 2).join('\n') + '\n';
  return ui.slice(0, i) + tete + corps + '\n' + ui.slice(j);
}

const MUTATIONS = {
  'heure-locale': ['src/meilleureHeure/meilleureHeure.js', "timeZone: FUSEAU, weekday", "weekday"],
  'tous-comptes': ['src/meilleureHeure/meilleureHeure.js', "if (uid && String(l.uid || '') !== String(uid)) continue;", ''],
  'date-versement': ['src/meilleureHeure/meilleureHeure.js', "const ts = Number(l.ts);", "const ts = Number(l.tsVersement || l.ts);"],
  'seuil-bas': ['src/meilleureHeure/meilleureHeure.js', "export const SEUIL_VENTES = 30;", "export const SEUIL_VENTES = 10;"],
  'sans-heure-comptee': ['src/meilleureHeure/meilleureHeure.js', "{ sansHeure += 1; continue; }", "{ sansHeure += 1; }"],
  'passu-vide': ['src/meilleureHeure/meilleureHeure.js', "if (!Array.isArray(lignes)) return lignes === undefined ? undefined : null;", "if (!Array.isArray(lignes)) return {};"],
  'heure-revient': ['vinted-sync-extension/vrm-badge.js', "  const PROG_AVANCE_MIN = ", "  function mhLigne6(g) { return ''; }\n  const PROG_AVANCE_MIN = "],   // (24 déc.) la « meilleure heure » remise dans le panneau
  'heure-texte': ['vinted-sync-extension/vrm-ui.js', "    g6_prog_heure: {", "    mh6_choisir: { fr: 'Choisir {q}' },\n    g6_prog_heure: {"],
  'coche-tout': ['src/natif/ecrans/RepublierPriorite.jsx', "export const selectionParDefaut = () => new Set();", "export const selectionParDefaut = (l) => new Set((l || []).map((x) => x.cle));"],
  'titre-relie': ['src/venirDe/venirDe.js', "const a = ctx.annonces.get(String(p.item));", "const a = ctx.annonces.get(String(p.item)) || [...ctx.annonces.values()].find((v) => v.titre && v.titre === p.titre);"],
  'titre-identifiant': ['src/venirDe/venirDe.js', "if (!item) { out.pasRelies.push({ ligne, raison: 'sans-identifiant', titre }); return; }", "if (!item) { out.prix.push({ ligne, item: titre, min, titre }); return; }"],
  'ecrase': ['src/venirDe/venirDe.js', "if (x.avant != null && choix.prix !== 'remplacer') { prix.garder.push(x); continue; }", ''],
  'passu-prix': ['src/venirDe/venirDe.js', "if (L.prix.length && !(ctx.annonces instanceof Map)) prix.passu = true;\n  else for", "if (false) prix.passu = true;\n  else if (ctx.annonces) for"],
  'rabote': ['src/venirDe/venirDe.js', "if (v < b[0] || v > b[1]) { rythme.refus.push({ champ: k, raison: 'bornes', valeur: v, bornes: b }); continue; }", "if (v < b[0] || v > b[1]) { neuf[k] = Math.min(b[1], Math.max(b[0], v)); continue; }"],
  'variable-trou': ['src/venirDe/venirDe.js', "if (inconnues.length) return { ok: false, raison: 'variable', inconnues };", ''],
  'delai-ecrit': ['src/i18n/langues/fr/conseils.js', '"aidext.delai": "Réponse sous {h} h"', '"aidext.delai": "Réponse sous 24 h"'],
  'discord-invente': ['src/contact.js', "export const DISCORD_AIDE = '';", "export const DISCORD_AIDE = 'https://discord.gg/vrm';"],
};

async function charger(racine) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-conseils-'));
  for (const f of ['src/meilleureHeure/meilleureHeure.js', 'src/venirDe/venirDe.js', 'src/aideExtension/aide.js', 'src/contact.js', 'src/reglagesAutoLigne.js']) {
    const src = path.join(racine, f); if (!fs.existsSync(src)) continue;
    fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.copyFileSync(src, path.join(tmp, f));
  }
  for (const L of ['fr', 'en', 'es', 'it', 'de']) { const f = `src/i18n/langues/${L}/conseils.js`; const s = path.join(racine, f); if (fs.existsSync(s)) { fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.copyFileSync(s, path.join(tmp, f)); } }
  // reglagesAutoLigne importe d'autres modules : on importe celui du dépôt (il n'est jamais muté).
  const imp = async (f) => { try { return await import(pathToFileURL(path.join(tmp, f)).href + '?t=' + Date.now()); } catch (e) { return null; } };
  return { tmp, imp };
}

async function controler(racine, ecrire = (m) => console.log(m)) {
  const res = [];
  const ok = (nom, cond, detail = '') => { res.push({ nom, ok: !!cond }); ecrire(`${cond ? '✅' : '❌'} ${nom}${!cond && detail ? ' — ' + detail : ''}`); };
  const { tmp, imp } = await charger(racine);
  const lit = (f) => { try { return fs.readFileSync(path.join(racine, f), 'utf8'); } catch (_) { return ''; } };
  try {
    const MH = await imp('src/meilleureHeure/meilleureHeure.js');
    const has = (o, k) => o && typeof o[k] === 'function';
    // ── H : des ventes inventées dont on connaît la réponse ──
    const maintenant = Date.UTC(2026, 11, 23, 12, 0, 0);   // mer. 23 déc. 2026, 13 h à Paris (hiver, UTC+1)
    const JOUR = 86400000;
    const dimanches = (k) => Array.from({ length: k }, (_, i) => Date.UTC(2026, 11, 20, 18, 30, 0) - Math.floor(i / 3) * 7 * JOUR + (i % 3) * 1800000 + 1000);   // dim. 19 h 30 Paris
    const mardis = (k) => Array.from({ length: k }, (_, i) => Date.UTC(2026, 11, 22, 9, 15, 0) - Math.floor(i / 3) * 7 * JOUR + (i % 3) * 600000 + 1000);      // mar. 10 h 15 Paris
    const bruit = (uid, k) => Array.from({ length: k }, (_, i) => ({ plateforme: 'Vinted', uid, ts: Date.UTC(2026, 10, 1 + (i % 28), 1 + (i * 5) % 20, 7, 0) + 1000, eur: 50 }));
    const A = '111', B = '222';
    const lignes = [
      ...dimanches(36).map((ts) => ({ plateforme: 'Vinted', uid: A, ts, tsVersement: ts + 3 * JOUR + 9 * 3600000, eur: 60 })),
      ...bruit(A, 10),
      ...mardis(36).map((ts) => ({ plateforme: 'Vinted', uid: B, ts, tsVersement: ts + 2 * JOUR + 5 * 3600000, eur: 40 })),
      ...bruit(B, 10),
      { plateforme: 'Leboncoin', uid: A, ts: Date.UTC(2026, 11, 16, 6, 0, 0), eur: 20 },
    ];
    if (!has(MH, 'meilleuresHeuresParCompte')) { ok('H1 meilleuresHeuresParCompte existe', false, 'absente'); }
    else {
      const p = MH.meilleuresHeuresParCompte(lignes, { maintenant });
      const a = p && p[A], b = p && p[B];
      ok('H1 compte A : dimanche 18–21 h (heure de Paris)', a && a.etat === 'ok' && a.jour === 6 && a.debut === 18 && a.fin === 21, JSON.stringify(a && { etat: a.etat, jour: a.jour, debut: a.debut }));
      ok('H1 compte B : mardi 9–12 h, une réponse PAR COMPTE', b && b.etat === 'ok' && b.jour === 1 && b.debut === 9, JSON.stringify(b && { etat: b.etat, jour: b.jour, debut: b.debut }));
      ok('H1 couverture dite (sur N ventes du compte, Leboncoin hors grille)', a && a.n === 46 && b && b.n === 46, `${a && a.n} / ${b && b.n}`);
      // H2 seuil
      const peu = MH.meilleureHeureCompte(dimanches(29).map((ts) => ({ plateforme: 'Vinted', uid: A, ts })), A, { maintenant });
      const assez = MH.meilleureHeureCompte(dimanches(30).map((ts) => ({ plateforme: 'Vinted', uid: A, ts })), A, { maintenant });
      ok('H2 29 ventes datées ⇒ « pas assez pour conclure » (n et seuil dits)', peu && peu.etat === 'peu' && peu.n === 29 && peu.seuil === 30, JSON.stringify(peu));
      ok('H2 30 ventes ⇒ une réponse', assez && assez.etat === 'ok', assez && assez.etat);
      // H3 été : 17 h 30 UTC en juillet = 19 h 30 à Paris
      const ete = Array.from({ length: 33 }, (_, i) => ({ plateforme: 'Vinted', uid: A, ts: Date.UTC(2026, 6, 26, 17, 30, 0) - Math.floor(i / 3) * 7 * JOUR + (i % 3) * 60000 + 1000 }));
      const e = MH.meilleureHeureCompte(ete, A, { maintenant: Date.UTC(2026, 7, 1) });
      ok('H3 heure d’été de Paris (UTC+2) : dimanche 18–21 h, la machine à Auckland', e && e.etat === 'ok' && e.jour === 6 && e.debut === 18, JSON.stringify(e && { jour: e.jour, debut: e.debut }));
      // H4 la date de VENTE : les versements tombent mercredi/jeudi matin — la réponse reste dimanche soir
      ok('H4 la date de vente fait foi, jamais celle du versement', a && a.jour === 6 && b && b.jour === 1);
      // H5 sans heure
      const sh = MH.meilleureHeureCompte([...dimanches(30).map((ts) => ({ plateforme: 'Vinted', uid: A, ts })), ...Array.from({ length: 40 }, (_, i) => ({ plateforme: 'Vinted', uid: A, ts: Date.UTC(2026, 11, 21) - (i % 8) * 7 * JOUR, heureLue: false }))   /* 40 lundis « sans heure » : comptés, ils gagneraient */], A, { maintenant });
      ok('H5 une vente sans heure n’entre pas dans la grille (comptée à part)', sh && sh.etat === 'ok' && sh.jour === 6 && sh.sansHeure === 40, JSON.stringify(sh && { etat: sh.etat, jour: sh.jour, sansHeure: sh.sansHeure }));
      // H6 pas su
      ok('H6 ventes pas sues ⇒ null, en cours ⇒ undefined (jamais {} ni 0)', MH.meilleuresHeuresParCompte(null) === null && MH.meilleuresHeuresParCompte(undefined) === undefined);
      const res = MH.resumeHeures(p, maintenant);
      ok('H6 la ligne publiée porte le compte, l’état et la couverture', res && res.comptes[A] && res.comptes[A].n === 46 && res.comptes[A].jour === 6 && res.seuil === 30);
    }
    // H7 (24 déc., train ext 18 — décision de Julien du 23 déc., « oui fais tout » : plus de « meilleure heure » sur Vinted)
    //    L'extension ne propose plus d'heure sous « Programmer » : ni règle, ni message au fond, ni texte, ni bouton « Choisir ».
    //    Le champ « Date et heure » reste (SON choix). Jugé sur le code SANS ses commentaires.
    const sansComExt = (x) => String(x || '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
    const fond = lit('vinted-sync-extension/background.js');   // brut : A5 y lit les constantes
    const badge = sansComExt(lit('vinted-sync-extension/vrm-badge.js')), fondSc = sansComExt(fond), ui = sansComExt(lit('vinted-sync-extension/vrm-ui.js'));
    const MOTS_MH = /\b(heuresVenteCarte|HEURES_VENTE_CACHE|vrmHeuresVente|vrm_heures_vente|mhCharger6|mhLigne6|prochainParis6|parisParts6)\b|data-atelier-mh-choisir|action: 'heuresVente'|msg\.action === 'heuresVente'|\bmh6_/;
    const restesMh = [['vrm-badge.js', badge], ['background.js', fondSc], ['vrm-ui.js', ui]].map(([f, x]) => { const m = x.match(MOTS_MH); return m ? `${f} (${m[0]})` : null; }).filter(Boolean);
    ok('H7 l’extension ne propose plus de « meilleure heure » (règle, message, texte, bouton « Choisir »)', badge.length > 0 && fondSc.length > 0 && !restesMh.length, restesMh.join(', '));
    ok('H8 « Programmer » garde le champ « Date et heure » (SON choix)', /data-atelier-at\b/.test(badge) && /type="datetime-local"/.test(badge));
    // ── P : aucune case cochée d'avance ──
    const vue = lit('src/natif/ecrans/RepublierPriorite.jsx');
    const sd = /export const selectionParDefaut = ([^\n;]+);/.exec(vue);
    let sdVide = false; try { if (sd) { // eslint-disable-next-line no-new-func
      const f = new Function('return ' + sd[1])(); const s = f([{ cle: 'vinted:1' }, { cle: 'vinted:2' }]); sdVide = s instanceof Set && s.size === 0; } } catch (_) {}
    ok('P1 « Republier » : aucune case cochée à l’arrivée (SON choix)', sdVide && /React\.useState\(defaut\)/.test(vue) && /selectionParDefaut\(lignes\)/.test(vue));
    // ── I : venir de Vintex ou Bleam ──
    const V = await imp('src/venirDe/venirDe.js');
    if (!V || !has(V, 'lireImport')) ok('I venirDe.js existe', false);
    else {
      const annonces = new Map([['4001', { prix: 80, titre: 'Nike Air Max 90 42' }], ['4002', { prix: 80, titre: 'Nike Air Max 90 42' }], ['4003', { prix: 50, titre: 'Adidas Samba 41' }]]);
      const csv = 'titre;item_id;prix_minimum\nNike Air Max 90 42;;55\nNike Air Max 90 42;4002;60\nAdidas Samba 41;https://www.vinted.fr/items/4003-adidas-samba?ref=x;35\nAdidas Samba 41;9999;30\nNike Air Max 90 42;4001;95\n';
      const lu = V.lireImport(csv, { nom: 'export.csv' });
      const plan = V.planImport(lu, { annonces, miniDe: () => null, modeles: [], cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } });
      const ecrits = plan.prix.ecrire.map((x) => x.item).sort().join(',');
      ok('I1 un prix mini ne vise QUE l’identifiant du fichier (identifiant ou lien vinted.fr/items/…)', ecrits === '4002,4003', ecrits);
      ok('I1 une ligne au titre identique sans identifiant n’est JAMAIS reliée (listée « sans identifiant »)', plan.pasRelies.some((x) => x.raison === 'sans-identifiant' && x.ligne === 2) && !plan.prix.ecrire.some((x) => x.item === '4001'));
      ok('I1 identifiant inconnu (même titre qu’une annonce) ⇒ refusé, rien écrit', plan.prix.refus.some((x) => x.item === '9999' && x.raison === 'inconnue'));
      ok('I1 prix mini au-dessus du prix de l’annonce ⇒ refusé', plan.prix.refus.some((x) => x.item === '4001' && x.raison === 'au-dessus'));
      // I2 rien écrasé sans son choix
      const deja = (id) => (id === '4002' ? 45 : null);
      const p2 = V.planImport(lu, { annonces, miniDe: deja, modeles: [], cadence: {} });
      const p3 = V.planImport(lu, { annonces, miniDe: deja, modeles: [], cadence: {}, choix: { prix: 'remplacer' } });
      ok('I2 un prix mini déjà posé est GARDÉ par défaut', p2.prix.garder.some((x) => x.item === '4002' && x.avant === 45) && !p2.prix.ecrire.some((x) => x.item === '4002'));
      ok('I2 « Remplacer » (SON choix) seulement', p3.prix.ecrire.some((x) => x.item === '4002' && x.avant === 45));
      // I3 pas lues
      const p4 = V.planImport(lu, { annonces: null, miniDe: () => null, modeles: null, cadence: null });
      ok('I3 annonces pas lues ⇒ aucun prix écrit (pas su, jamais « rien »)', p4.prix.passu === true && !p4.prix.ecrire.length && p4.rien === true);
      // I4 rythme
      const r = V.lireImport('reglage,valeur\nmessages_par_heure,40\nactions_par_heure,80\npause_min,25\npause_max,90\nmode_turbo,1\n', { nom: 'r.csv' });
      const pr1 = V.planImport(r, { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 } });
      const pr2 = V.planImport(r, { cadence: { favorisHeure: 15, actionsHeure: 50, parJour: null, pauseMin: 20, pauseMax: 60 }, choix: { rythme: 'remplacer' } });
      ok('I4 hors bornes ⇒ refusé et dit (40 favoris/h > 15), jamais raboté', pr1.rythme.refus.some((x) => x.champ === 'favorisHeure' && x.raison === 'bornes' && x.bornes[1] === 15) && !(pr2.rythme.ecrire && 'favorisHeure' in pr2.rythme.ecrire));
      ok('I4 le sien gardé par défaut ; « Prendre » ⇒ écrit, plus vite ⇒ confirmation', !pr1.rythme.ecrire && pr2.rythme.ecrire && pr2.rythme.ecrire.actionsHeure === 80 && pr2.rythme.plusVite === true);
      ok('I4 un réglage inconnu est dit, ignoré', r.refus.some((x) => x.raison === 'inconnu'));
      // I5 messages
      const m = V.lireImport('Salut {username} ! Ton {item} est toujours dispo à {price} €\n\nBonjour {{prenom}}, une offre ?\n\n---\n\nCoucou {code_promo}\n', { nom: '' });
      const pm = V.planImport(m, { modeles: ['Bonjour {{prenom}}, une offre ?'.replace('{{prenom}}', '{pseudo}')] });
      ok('I5 variables traduites ({username} ⇒ {pseudo}, {item} ⇒ {article}, {price} ⇒ {prix})', pm.messages.ajoutes.includes('Salut {pseudo} ! Ton {article} est toujours dispo à {prix} €'), JSON.stringify(pm.messages.ajoutes));
      ok('I5 une variable inconnue écarte le message (jamais un trou envoyé)', pm.messages.refus.some((x) => x.raison === 'variable'));
      ok('I5 un message déjà là n’est pas doublé ; les siens gardés', pm.messages.ecrire && pm.messages.ecrire.length === 2 && pm.messages.ecrire[0] === 'Bonjour {pseudo}, une offre ?');
      const neuf = V.lireImport(Array.from({ length: 10 }, (_, i) => 'Message ' + i).join('\n\n'));
      const pn = V.planImport(neuf, { modeles: [] });
      ok('I5 8 messages au plus, le reste dit', pn.messages.ecrire.length === 8 && pn.messages.refus.filter((x) => x.raison === 'plein').length === 2);
      // I6 bornes = celles de l'app
      try {
        const RA = await import(pathToFileURL(path.join(R, 'src/reglagesAutoLigne.js')).href);
        ok('I6 bornes et défauts du rythme = src/reglagesAutoLigne.js', JSON.stringify(RA.RA_CADENCE_BORNES) === JSON.stringify(V.BORNES) && JSON.stringify(RA.RA_CADENCE_DEFAUT) === JSON.stringify(V.DEFAUTS));
      } catch (e) { ok('I6 bornes et défauts', false, e.message); }
      // JSON
      const j = V.lireImport(JSON.stringify({ messages: ['Hello {username}'], prix: { 4003: 30 }, settings: { actions_per_hour: 60 } }), { nom: 'x.json' });
      ok('I7 un JSON (messages, prix par identifiant, réglages) se lit', j.forme === 'json' && j.messages.length === 1 && j.prix.length === 1 && j.prix[0].item === '4003' && String(j.rythme.actionsHeure) === '60');
    }
    // ── A : l'aide ──
    const A2 = await imp('src/aideExtension/aide.js');
    const C2 = await imp('src/contact.js');
    if (!A2 || !has(A2, 'chercher')) ok('A aide.js existe', false);
    else {
      const T = {};
      for (const L of ['fr', 'en', 'es', 'it', 'de']) { const x = await imp(`src/i18n/langues/${L}/conseils.js`); T[L] = x ? x.default : {}; }
      const manque = []; for (const L of Object.keys(T)) for (const id of A2.QUESTIONS) for (const s of ['q', 'r']) if (!String(T[L][`aidext.${id}.${s}`] || '').trim()) manque.push(`${L}:${id}.${s}`);
      ok('A1 chaque question a sa réponse dans les 5 langues', !manque.length && A2.QUESTIONS.length >= 12, manque.slice(0, 5).join(' '));
      const E = A2.QUESTIONS.map((id) => ({ id, q: T.fr[`aidext.${id}.q`], r: T.fr[`aidext.${id}.r`] }));
      ok('A2 recherche : « captcha » ⇒ la question du captcha d’abord', (A2.chercher(E, 'captcha')[0] || {}).id === 'captcha');
      ok('A2 recherche sans accents : « arretee » ⇒ « Pourquoi l’extension s’est arrêtée ? »', (A2.chercher(E, 'arretee')[0] || {}).id === 'arret');
      ok('A2 rien tapé ⇒ tout ; des mots absents ⇒ rien', A2.chercher(E, '').length === E.length && A2.chercher(E, 'zzzqqq').length === 0);
      ok('A3 « Réponse sous {h} h » : UNE constante (24), aucun délai écrit en dur', A2.REPONSE_SOUS_HEURES === 24 && ['fr', 'en', 'es', 'it', 'de'].every((L) => /\{h\}/.test(T[L]['aidext.delai'] || '')));
      ok('A4 Discord : rien tant que src/contact.js n’en a pas (on n’invente pas)', C2 && C2.discordLien() === '' && C2.DISCORD_AIDE === '');
      // les chiffres des réponses = le code
      const fr = (id) => T.fr[`aidext.${id}.r`] || '';
      const RA = await import(pathToFileURL(path.join(R, 'src/reglagesAutoLigne.js')).href);
      const d = RA.RA_CADENCE_DEFAUT, b = RA.RA_CADENCE_BORNES;
      const jour = (/const DISCRETION_JOUR_DEFAUT = (\d+);/.exec(fond) || [])[1];
      const paliers = (/const PAUSE_PALIERS_MIN = \[([^\]]+)\]/.exec(fond) || [])[1];
      const prud = (/const PRUDENCE_ACTIONS_HEURE = (\d+);/.exec(fond) || [])[1];
      ok('A5 plafonds dits = le code (50 actions/h de 10 à 100, 15 favoris/h, 200 par jour, pause 20–60 s)', fr('plafonds').includes(`${d.actionsHeure} actions`) && fr('plafonds').includes(`de ${b.actionsHeure[0]} à ${b.actionsHeure[1]}`) && fr('plafonds').includes(`${b.favorisHeure[1]} messages`) && fr('plafonds').includes(`(${jour} par défaut)`) && fr('plafonds').includes(`entre ${d.pauseMin} et ${d.pauseMax} s`));
      ok('A5 paliers 429/403 dits = PAUSE_PALIERS_MIN (15, 30, 60, 120, 240 min)', paliers && paliers.replace(/\s/g, '') === '15,30,60,120,240' && /15 min, puis 30 min, 1 h, 2 h et 4 h/.test(fr('ralentir')));
      ok('A5 prudence dite = PRUDENCE_ACTIONS_HEURE (20/h, 24 h)', prud && fr('captcha').includes(`${prud} actions par heure`) && /PRUDENCE_MS = 24 \* 3600000/.test(fond) && fr('captcha').includes('24 h'));
      // la copie du panneau
      const ui = lit('vinted-sync-extension/vrm-ui.js');
      let attendu = null; try { if (racine === R) attendu = poserBloc(ui, await blocAide()); } catch (e) { attendu = e.message; }
      ok('A6 la copie du panneau (vrm-ui.js <aide-extension-donnees>) = la source (--recopie)', racine !== R || attendu === ui);
      // (24 déc., train ext 19 — sans-meilleure-heure, décision de Julien du 23 déc.) plus de question « meilleure heure ».
      { const blocA = (/<aide-extension-donnees>([\s\S]*?)<\/aide-extension-donnees>/.exec(ui) || [])[1] || '';
        ok('A7 la question `heures` est retirée de l’aide (source ET copie du panneau)', !/'heures'/.test((/export const QUESTIONS = [^\n]+/.exec(lit('src/aideExtension/aide.js')) || [''])[0]) && blocA.length > 0 && !/"heures"|'heures'|aidext\.heures/.test(blocA)); }
      ok('A6 le panneau a sa page « Aide » (Paramètres → L’extension), recherche comprise', /parSec6\('aide', aideHtml6\(\)/.test(badge) && /data-aide6-chercher/.test(badge));
    }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  return res;
}

(async () => {
  const args = process.argv.slice(2);
  if (args.includes('--recopie')) {
    const p = path.join(R, 'vinted-sync-extension/vrm-ui.js');
    fs.writeFileSync(p, poserBloc(fs.readFileSync(p, 'utf8'), await blocAide()));
    console.log('vrm-ui.js : bloc <aide-extension-donnees> refabriqué.');
  }
  const res = await controler(R);
  const rouges = res.filter((r) => !r.ok).length;
  if (args.includes('--prouve')) {
    console.log('\n── mutations (chacune doit rougir) ──');
    let tenues = 0;
    for (const [nom, [f, avant, apres]] of Object.entries(MUTATIONS)) {
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ext-conseils-mut-'));
      for (const g of ['src/meilleureHeure/meilleureHeure.js', 'src/venirDe/venirDe.js', 'src/aideExtension/aide.js', 'src/contact.js', 'src/natif/ecrans/RepublierPriorite.jsx', 'vinted-sync-extension/vrm-badge.js', 'vinted-sync-extension/background.js', 'vinted-sync-extension/vrm-ui.js', ...['fr', 'en', 'es', 'it', 'de'].map((L) => `src/i18n/langues/${L}/conseils.js`)]) {
        fs.mkdirSync(path.dirname(path.join(tmp, g)), { recursive: true }); fs.copyFileSync(path.join(R, g), path.join(tmp, g));
      }
      const cible = path.join(tmp, f); const s = fs.readFileSync(cible, 'utf8');
      if (!s.includes(avant)) { console.log(`❌ mutation ${nom} : texte introuvable`); tenues = -999; continue; }
      fs.writeFileSync(cible, s.replace(avant, apres));
      const r = await controler(tmp, () => {});
      const rouge = r.some((x) => !x.ok);
      console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'rouge' : 'VERTE (le contrôle ne la voit pas)'}`);
      if (rouge) tenues += 1;
      fs.rmSync(tmp, { recursive: true, force: true });
    }
    const n = Object.keys(MUTATIONS).length;
    console.log(`\n${tenues === n ? '✅' : '❌'} ${tenues}/${n} mutations rougissent`);
    if (tenues !== n) process.exitCode = 1;
  }
  console.log(`\n${rouges ? '❌' : '✅'} audit-ext-conseils : ${res.length - rouges} verts, ${rouges} rouge(s)`);
  if (rouges) process.exitCode = 1;
})();
