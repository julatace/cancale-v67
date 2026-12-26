#!/usr/bin/env node
// scripts/audit-mails-lissage.cjs — (24 déc., lot mails-lissage) LA FILE DES E-MAILS NON VITAUX, LE BUDGET DU JOUR,
// LA RÈGLE PAR PERSONNE. EXÉCUTE le vrai code (api/_lib/mails-file.js, cycle-mails.js, relances-essai.js), avec une
// base EN MÉMOIRE qui reproduit `modifierNeutre` (decider → { data, valeur } ; null = « pas su ») et un faux SMTP.
// Aucun appel réseau : SUPABASE_URL pointe sur 127.0.0.1:9 (un oubli échoue en local, jamais vers la production).
//
// Ce qu'il prouve :
//   A. une inscription / un début d'essai n'envoie PLUS de bienvenue immédiate (webhook Stripe, bienvenue J+0) : en file ;
//   B. la file part au passage `?moment=groupe` du cron (valeur existante), et nulle part ailleurs de nouveau ;
//   C. au-delà du budget du jour (`VRM_MAILS_BUDGET_JOUR`), les e-mails ATTENDENT (rien jeté, le compteur le dit) et
//      partent le lendemain ;
//   D. les e-mails vitaux passent toujours (tout de suite, même compteur muet, même budget atteint) ;
//   E. compteur illisible ⇒ RIEN ne part et RIEN n'est effacé de la file ;
//   F. par personne : 1 par jour (plusieurs en file ⇒ UN e-mail regroupé), 3 par semaine ; désinscription relue au
//      serveur ; sans lien de désinscription, rien n'entre ;
//   G. l'inventaire docs/passation/2026-12-24-emails-frequence.md nomme chaque expéditeur et chaque modèle ;
//   H. MUTATIONS : chaque garde réaffaiblie dans une copie du code ⇒ le contrôle correspondant devient rouge.
'use strict';
process.env.SUPABASE_URL = 'http://127.0.0.1:9';
process.env.SUPABASE_SERVICE_KEY = '';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.resolve(__dirname, '..');
const LIB = path.join(RACINE, 'api', '_lib');

const ENV = { RELANCES_SMTP_HOTE: 'smtp.exemple.fr', RELANCES_SMTP_UTILISATEUR: 'u', RELANCES_SMTP_MOT_DE_PASSE: 'p', RELANCES_EXPEDITEUR: 'vrm@exemple.fr', SUPABASE_SERVICE_KEY: 'cle-de-banc' };
const O = (n) => `0000000${n}-aaaa-4bbb-8ccc-00000000000${n}`;
const ADR = { etat: 'ok', email: 'vendeur@exemple.fr', langue: 'fr' };
const T0 = Date.parse('2026-12-28T10:00:00+01:00');   // un lundi, 10 h de Paris
const JOUR = 86400e3;

function base() {
  const neutre = new Map(); const pannes = new Set();
  const modifier = async (id, decider) => {
    if ([...pannes].some((p) => id.startsWith(p))) return null;
    const d = neutre.has(id) ? neutre.get(id) : null;
    const c = decider(d ? JSON.parse(JSON.stringify(d)) : null);
    if (c && c.data !== undefined) neutre.set(id, c.data);
    return { valeur: c ? c.valeur : undefined };
  };
  return { neutre, pannes, modifier };
}
function depsFileBanc(M, b, { choix = {} } = {}) {
  const envois = []; const registres = new Map();
  return {
    envois, registres,
    deps: {
      cfg: { pret: true }, modifier: b.modifier,
      listerFiles: async () => (b.pannes.has('liste') ? null : [...b.neutre.entries()].filter(([k, v]) => k.startsWith('mails_file_') && v.n > 0).map(([, v]) => ({ owner: v.owner }))),
      lireFile: async (o) => (b.neutre.get(M.idFile(o)) || null),
      lireChoix: async (o, id) => (b.pannes.has('choix') ? undefined : (choix[`${o}:${id}`] || null)),
      adresse: async () => ADR,
      desinscription: (o) => `https://vrm.center/api/compte?mode=relances&d=${o}.sig`,
      reserverRegistre: async (o, reg) => { const k = `${o}:${reg.id}:${reg.cle}`; if (registres.get(k) === 'envoye') return { reserve: false, raison: 'deja' }; registres.set(k, 'en-cours'); return { reserve: true }; },
      conclureRegistre: async (o, reg, issue) => { const k = `${o}:${reg.id}:${reg.cle}`; if (issue === 'refuse') registres.delete(k); else registres.set(k, issue); },
      envoyer: async (m) => { envois.push(m); return { issue: 'envoye' }; },
    },
  };
}
const item = (n, extra = {}) => ({ cle: `bvn-j0:${n}`, nature: 'bvn-j0', sujet: `Sujet ${n}`, texte: `Texte ${n}`, html: `<p>${n}</p>`, lien: 'https://vrm.center/?tab=extension', bouton: 'Brancher', desinscription: 'https://vrm.center/api/compte?mode=relances&d=x', ...extra });

async function charger(dossier = LIB, noms = {}) {
  const imp = (f) => import(pathToFileURL(path.join(dossier, noms[f] || f)).href + `?v=${Math.random()}`);
  return { M: await imp('mails-file.js'), C: await imp('cycle-mails.js'), R: await imp('relances-essai.js') };
}

// ── LES CONTRÔLES (rendent la liste des échecs) ──────────────────────────────
async function controles({ M, C, R }) {
  const ko = []; const ok = (c, m) => { if (!c) ko.push(m); };
  // A1. Le webhook Stripe (début d'essai) : plus d'envoi, la file.
  {
    const envois = []; const file = [];
    const r = await R.envoyerBienvenue({ owner: O(1), fin: new Date(T0 + 3 * JOUR).toISOString(), maintenant: T0, env: ENV, proprio: new Set(),
      envoyer: async (m) => { envois.push(m); return { issue: 'envoye' }; }, adresse: async () => ADR, choix: async () => ({}), envois: async () => ({ envois: {} }),
      enfiler: async (o, it) => { file.push(it); return 'en file'; } });
    ok(r === 'en-file' && envois.length === 0 && file.length === 1 && file[0].registre && file[0].registre.cle === 'j1', `A1 bienvenue de l'essai au webhook : attendu « en-file » sans envoi, eu ${r} (envois ${envois.length}, file ${file.length})`);
  }
  // A2. La bienvenue J+0 (et toute étape non vitale du cycle) : en file, jamais envoyée sur l'instant.
  {
    const b = base(); const envois = [];
    const deps = { cfg: { pret: true }, service: 'cle-de-banc', lireChoix: async () => ({}), adresse: async () => ADR,
      reserver: async () => ({ reserve: true }), conclure: async () => {}, envoyer: async (m) => { envois.push(m); return { issue: 'envoye' }; },
      enfiler: (o, it, t) => M.enfilerMail(o, it, { maintenant: t, modifier: b.modifier }) };
    const r = await C.envoyerCycle({ owner: O(2), type: 'bvn-j0', cle: `bvn-j0:${O(2)}`, maintenant: T0, deps });
    const f = b.neutre.get(M.idFile(O(2)));
    ok(r === 'en-file' && envois.length === 0 && f && f.items.length === 1, `A2 bienvenue J+0 : attendu « en-file » sans envoi, eu ${r} (envois ${envois.length})`);
    ok(f && /^https:\/\//.test(f.items[0].desinscription), 'A2 l’e-mail en file porte son lien de désinscription');
    const r2 = await C.envoyerCycle({ owner: O(2), type: 'ins-j1', cle: `ins-j1:${O(2)}`, maintenant: T0, deps: { ...deps, enfiler: undefined } });
    ok(r2 !== 'envoye' && envois.length === 0, `A2 sans file branchée, un non vital ne part JAMAIS en direct (eu ${r2})`);
  }
  // B. La file part au passage du cron.
  {
    const b = base(); const { deps, envois } = depsFileBanc(M, b);
    await M.enfilerMail(O(3), item(3), { maintenant: T0, modifier: b.modifier });
    const p = await M.passageFile({ maintenant: T0 + 60e3, env: ENV, deps });
    ok(p.envoyes === 1 && envois.length === 1 && envois[0].sujet === 'Sujet 3', `B la file part au passage : ${JSON.stringify(p)}`);
    ok(envois[0] && /One-Click/.test(envois[0].entetes['List-Unsubscribe-Post'] || '') && /^<https:/.test(envois[0].entetes['List-Unsubscribe'] || ''), 'B désinscription en un clic dans les en-têtes');
    ok((b.neutre.get(M.idFile(O(3))) || {}).n === 0, 'B la file est vidée après l’envoi');
    const nuit = await M.passageFile({ maintenant: Date.parse('2026-12-28T03:00:00+01:00'), env: ENV, deps });
    ok(nuit.envoyes === 0 && nuit.saute, 'B rien la nuit');
  }
  // C. Le budget du jour.
  {
    const b = base(); const { deps, envois } = depsFileBanc(M, b);
    for (const n of [4, 5, 6]) await M.enfilerMail(O(n), item(n), { maintenant: T0, modifier: b.modifier });
    const env = { ...ENV, VRM_MAILS_BUDGET_JOUR: '2' };
    const p = await M.passageFile({ maintenant: T0, env, deps });
    const compteur = b.neutre.get(M.idBudget(M.jourParis(T0))) || {};
    const reste = [4, 5, 6].filter((n) => ((b.neutre.get(M.idFile(O(n))) || {}).n || 0) > 0);
    ok(envois.length === 2 && reste.length === 1 && p.budget.atteint === true, `C budget 2 : attendu 2 envois et 1 en attente, eu ${envois.length} / ${reste.length}`);
    ok(compteur.n === 2 && compteur.attente >= 1 && compteur.budget === 2, `C le compteur dit le budget atteint : ${JSON.stringify(compteur)}`);
    const p2 = await M.passageFile({ maintenant: T0 + JOUR, env, deps });
    ok(p2.envoyes === 1 && envois.length === 3, `C le lendemain, l’e-mail en attente part (eu ${p2.envoyes})`);
    ok(M.budgetJour({}) === 200 && M.budgetJour({ VRM_MAILS_BUDGET_JOUR: 'x' }) === 200, 'C budget par défaut 200');
  }
  // D. Les vitaux passent toujours.
  {
    const envois = [];
    const deps = { cfg: { pret: true }, service: 'cle-de-banc', lireChoix: async () => ({ desinscrit: true }), adresse: async () => ADR,
      reserver: async () => ({ reserve: true }), conclure: async () => {}, envoyer: async (m) => { envois.push(m); return { issue: 'envoye' }; },
      enfiler: async () => { throw new Error('compteur muet'); } };
    const r = await C.envoyerCycle({ owner: O(7), type: 'recu', cle: 'paye:in_test123456', vars: { montant: 1999, ref: 'in_test123456', date: T0, offre: 'VRM Pro' }, maintenant: T0, deps });
    const r2 = await C.envoyerCycle({ owner: O(7), type: 'impaye-j0', cle: 'impaye-j0:in_x', vars: { montant: 1999 }, maintenant: T0, deps });
    ok(r === 'envoye' && r2 === 'envoye' && envois.length === 2, `D reçu et paiement échoué partent tout de suite, file muette (eu ${r}, ${r2})`);
    for (const v of ['recu', 'facture-pro', 'preuve-adresse', 'reinitialisation', 'code-connexion', 'rappel-prelevement', 'suppression']) ok(M.estVital(v), `D « ${v} » est vital`);
    const b = base();
    ok(await M.enfilerMail(O(7), item(7, { nature: 'recu' }), { maintenant: T0, modifier: b.modifier }) === 'vital : jamais en file', 'D un vital n’entre jamais dans la file');
    for (const [type, mod] of Object.entries(C.MODELES)) ok(!!mod.transactionnel === M.estVital(type), `D « ${type} » : transactionnel ⇔ vital`);
  }
  // E. Compteur illisible ⇒ rien ne part, rien n'est effacé.
  for (const panne of ['mails_budget_', 'mails_freq_']) {
    const b = base(); const { deps, envois } = depsFileBanc(M, b);
    await M.enfilerMail(O(8), item(8), { maintenant: T0, modifier: b.modifier });
    await M.enfilerMail(O(9), item(9), { maintenant: T0, modifier: b.modifier });
    b.pannes.add(panne);
    const p = await M.passageFile({ maintenant: T0, env: ENV, deps });
    const n8 = (b.neutre.get(M.idFile(O(8))) || {}).n, n9 = (b.neutre.get(M.idFile(O(9))) || {}).n;
    ok(envois.length === 0 && p.envoyes === 0 && p.fait === false, `E ${panne} muet : rien ne part (eu ${envois.length})`);
    ok(n8 === 1 && n9 === 1, `E ${panne} muet : la file n’est pas touchée (${n8}, ${n9})`);
    const freq = b.neutre.get(M.idFreq(O(8)));
    ok(!freq || !freq.envois || freq.envois.length === 0, `E ${panne} muet : la personne n’est pas comptée pour rien`);
  }
  {
    const b = base(); const { deps, envois } = depsFileBanc(M, b);
    await M.enfilerMail(O(8), item(8, { choixId: 'relances_essai_choix' }), { maintenant: T0, modifier: b.modifier });
    b.pannes.add('choix');
    await M.passageFile({ maintenant: T0, env: ENV, deps });
    ok(envois.length === 0 && (b.neutre.get(M.idFile(O(8))) || {}).n === 1, 'E choix illisible : rien ne part, rien n’est retiré');
    const b2 = base(); const d2 = depsFileBanc(M, b2); b2.pannes.add('mails_file_');
    ok(await M.enfilerMail(O(8), item(8), { maintenant: T0, modifier: b2.modifier }) === 'file pas sue', 'E file illisible ⇒ « file pas sue »');
    void d2;
  }
  // F. Par personne.
  {
    const b = base(); const { deps, envois } = depsFileBanc(M, b);
    await M.enfilerMail(O(1), item('a'), { maintenant: T0, modifier: b.modifier });
    await M.enfilerMail(O(1), item('b', { cle: 'essai-j1:x', nature: 'essai-j1-bienvenue', lien: '' }), { maintenant: T0, modifier: b.modifier });
    await M.enfilerMail(O(1), item('a'), { maintenant: T0, modifier: b.modifier });   // même clé : une fois
    await M.passageFile({ maintenant: T0, env: ENV, deps });
    ok(envois.length === 1 && /Texte a/.test(envois[0].texte) === false && /Sujet a/.test(envois[0].texte) && /Sujet b/.test(envois[0].texte), `F deux e-mails du jour ⇒ UN e-mail regroupé (eu ${envois.length})`);
    await M.enfilerMail(O(1), item('c', { cle: 'c' }), { maintenant: T0 + 3600e3, modifier: b.modifier });
    await M.passageFile({ maintenant: T0 + 3600e3, env: ENV, deps });
    ok(envois.length === 1, 'F au plus 1 e-mail non vital par jour et par personne');
    await M.passageFile({ maintenant: T0 + JOUR, env: ENV, deps });
    await M.enfilerMail(O(1), item('d', { cle: 'd' }), { maintenant: T0 + JOUR, modifier: b.modifier });
    await M.passageFile({ maintenant: T0 + 2 * JOUR, env: ENV, deps });
    await M.enfilerMail(O(1), item('e', { cle: 'e' }), { maintenant: T0 + 2 * JOUR, modifier: b.modifier });
    await M.passageFile({ maintenant: T0 + 3 * JOUR, env: ENV, deps });
    ok(envois.length === 3, `F 3 e-mails en 3 jours (eu ${envois.length})`);
    ok((b.neutre.get(M.idFile(O(1))) || {}).n === 1, 'F le 4e attend : au plus 3 par semaine, rien jeté');
    await M.passageFile({ maintenant: T0 + 7 * JOUR, env: ENV, deps });
    ok(envois.length === 4, 'F la semaine suivante, il part');
  }
  {
    const b = base(); const { deps, envois } = depsFileBanc(M, b, { choix: { [`${O(2)}:relances_essai_choix`]: { desinscrit: true } } });
    await M.enfilerMail(O(2), item(2, { choixId: 'relances_essai_choix' }), { maintenant: T0, modifier: b.modifier });
    await M.passageFile({ maintenant: T0, env: ENV, deps });
    ok(envois.length === 0 && (b.neutre.get(M.idFile(O(2))) || {}).n === 0, 'F désinscrit (relu au serveur) ⇒ rien ne part, retiré de la file');
    ok(await M.enfilerMail(O(2), item(2, { desinscription: '' }), { maintenant: T0, modifier: b.modifier }) === 'sans désinscription', 'F sans lien de désinscription, rien n’entre');
  }
  return ko;
}

// ── LES CONTRÔLES DE TEXTE (le cron, l'inventaire) ─────────────────────────
function controlesTexte() {
  const ko = []; const ok = (c, m) => { if (!c) ko.push(m); };
  const sr = fs.readFileSync(path.join(RACINE, 'api', 'ship-reminders.js'), 'utf8').replace(/^\s*\/\/.*$/gm, '');
  const g = sr.indexOf("if (moment === 'groupe') {");
  const fin = g >= 0 ? sr.indexOf('\n    return;\n  }', g) : -1;
  ok(g >= 0 && fin > g && /passageFile\(/.test(sr.slice(g, fin)), 'B passageFile est appelé dans le passage `groupe`');
  ok((sr.match(/passageFile\(/g) || []).length === 1, 'B la file ne part que du passage `groupe`');
  const moments = new Set([...sr.matchAll(/moment === '([a-z]+)'/g)].map((m) => m[1]));
  const connus = ['sondes', 'sauvegarde', 'colis', 'factures', 'groupe', 'alertes', 'ebayveille', 'ebayauto', 'soir', 'reveil', 'ebayprevues'];   // (train app 7) ebayprevues : ebay-port, sans e-mail
  ok([...moments].every((m) => connus.includes(m)), `B aucune valeur de moment nouvelle (${[...moments].join(', ')})`);
  ok(fs.readdirSync(path.join(RACINE, 'api')).filter((f) => f.endsWith('.js')).length <= 12, 'B toujours 12 fonctions api/ au plus');
  const docP = path.join(RACINE, 'docs', 'passation', '2026-12-24-emails-frequence.md');
  if (!fs.existsSync(docP)) { ok(false, 'G inventaire absent'); return ko; }
  const doc = fs.readFileSync(docP, 'utf8');
  const expediteurs = [];
  for (const d of [path.join(RACINE, 'api'), LIB]) for (const f of fs.readdirSync(d)) {
    if (!f.endsWith('.js') || f === 'smtp.js') continue;
    const s = fs.readFileSync(path.join(d, f), 'utf8');
    if (/envoyerSmtp\b|envoyerCycle\(|enfilerMail\(/.test(s)) expediteurs.push(f);
  }
  for (const f of expediteurs) ok(doc.includes(f), `G l’inventaire nomme l’expéditeur ${f}`);
  const cyc = fs.readFileSync(path.join(LIB, 'cycle-mails.js'), 'utf8');
  for (const m of cyc.matchAll(/^ {2}'([a-z0-9-]+)': \{ k: /gm)) ok(doc.includes(`\`${m[1]}\``), `G l’inventaire nomme le modèle ${m[1]}`);
  return ko;
}

// ── LES MUTATIONS (une garde réaffaiblie ⇒ rouge) ───────────────────────────
const MUTATIONS = [
  { f: 'mails-file.js', nom: 'budget jamais atteint', de: 'if (n >= budget) return', vers: 'if (false) return' },
  { f: 'mails-file.js', nom: 'compteur du jour muet pris pour « oui »', de: 'const b = await deps.modifier(idBudget(jour), (d) => deciderBudget(d, { maintenant, budget }));', vers: 'const b = (await deps.modifier(idBudget(jour), (d) => deciderBudget(d, { maintenant, budget }))) || { valeur: { ok: true } };' },
  { f: 'mails-file.js', nom: '9 par jour et par personne', de: 'export const MAX_PERSONNE_JOUR = 1;', vers: 'export const MAX_PERSONNE_JOUR = 9;' },
  { f: 'mails-file.js', nom: '9 par semaine', de: 'export const MAX_PERSONNE_SEMAINE = 3;', vers: 'export const MAX_PERSONNE_SEMAINE = 9;' },
  { f: 'mails-file.js', nom: 'pas de regroupement (le premier seul)', de: 'const m = regrouper(reserves,', vers: 'const m = regrouper(reserves.slice(0, 1),' },
  { f: 'mails-file.js', nom: 'désinscription ignorée', de: 'export const choixRefuse = (c) => !!(c && (c.desinscrit === true || c.actif === false));', vers: 'export const choixRefuse = (c) => false;' },
  { f: 'cycle-mails.js', nom: 'non vital envoyé tout de suite', de: 'if (!M.transactionnel) {', vers: 'if (false) {' },
  { f: 'relances-essai.js', nom: 'bienvenue de l’essai envoyée au webhook', de: "    const f = await enfiler(o, { cle: `essai-j1:${o}`", vers: "    await envoyer({ a: adr.email, sujet: t.sujet, texte: t.texte, html: t.html }); return 'envoye';\n    const f = await enfiler(o, { cle: `essai-j1:${o}`" },
];

(async () => {
  const ko = [...(await controles(await charger())), ...controlesTexte()];
  let mutKo = 0;
  if (!process.env.SANS_MUTATIONS) {
    for (const mu of MUTATIONS) {
      const src = fs.readFileSync(path.join(LIB, mu.f), 'utf8');
      if (!src.includes(mu.de)) { console.log(`  ✗ mutation introuvable : ${mu.nom}`); mutKo++; continue; }
      const nomMut = `_mut_${mu.f.replace(/[^a-z]/g, '_')}_${Date.now()}.js`;
      const p = path.join(LIB, nomMut);
      // La copie mutée remplace l'import du module d'origine chez ses voisins (copies aussi).
      const voisins = {};
      fs.writeFileSync(p, src.replace(mu.de, mu.vers));
      const copies = [p];
      try {
        for (const autre of ['mails-file.js', 'cycle-mails.js', 'relances-essai.js']) {
          if (autre === mu.f) continue;
          const nomV = `_mut_v_${autre.replace(/[^a-z]/g, '_')}_${Date.now()}.js`;
          const sv = fs.readFileSync(path.join(LIB, autre), 'utf8').split(`'./${mu.f}'`).join(`'./${nomMut}'`);
          fs.writeFileSync(path.join(LIB, nomV), sv); copies.push(path.join(LIB, nomV)); voisins[autre] = nomV;
        }
        let r;
        try { r = await controles(await charger(LIB, { [mu.f]: nomMut, ...voisins })); } catch (e) { r = [`plante : ${e.message}`]; }
        if (r.length) console.log(`  ✓ mutation « ${mu.nom} » ⇒ rouge (${r[0]})`);
        else { console.log(`  ✗ mutation « ${mu.nom} » reste VERTE`); mutKo++; }
      } finally { for (const c of copies) fs.rmSync(c, { force: true }); }
    }
  }
  for (const k of ko) console.log(`  ✗ ${k}`);
  if (ko.length || mutKo) { console.log(`audit-mails-lissage : ROUGE (${ko.length} contrôle(s), ${mutKo} mutation(s))`); process.exit(1); }
  console.log(`audit-mails-lissage : VERT (file, budget, par personne, vitaux, compteur muet ; ${MUTATIONS.length} mutations rouges)`);
})().catch((e) => { console.error(e); process.exit(1); });
