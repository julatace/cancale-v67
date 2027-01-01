#!/usr/bin/env node
// scripts/audit-mails-cycle-inscription.cjs
// ════════════════════════════════════════════════════════════════════════════
// LES E-MAILS DU CYCLE D'INSCRIPTION, D'AUTH ET DE FACTURE (7 déc., fix-mails-cycle). Exécute le VRAI code
// serveur (CLAUDE.md §4.10) — api/_lib/*, le handler d'api/compte.js, scripts/modeles-email.cjs,
// scripts/configurer-auth-production.mjs, src/facturePro/regle.js — sur des faux, et juge chaque défaut corrigé :
//   M17 rappel J-3 d'un abonnement À L'ANNÉE : « par an », jamais « par mois » (5 langues) ;
//   M18 inscrit Leboncoin / eBay / Vestiaire seul : « relié » se lit sur TOUS les sites (ins-j1 ne part pas) ;
//   M19 page « ne plus recevoir » dans la langue du compte (sinon du navigateur), titre neutre ; Réglages montre
//       l'interrupteur à TOUT compte, ses textes par tr() (aussi défauts 32, 64, 65) ;
//   M20 « pendant ton absence » : 3 jours sans session, pendant l'essai (plus au dernier matin) ;
//   M21 série des inscrits : « Démarrer mon essai » / « 7 jours offerts » seulement si le paiement est OUVERT ;
//   M24 les 6 notifications de sécurité : les bonnes clés de l'API Supabase, allumées ;
//   M25 « Ton adresse a changé » : « Ce n'est pas moi » écrit à VRM (mailto), pas Réglages ;
//   M26 l'app web : le champ du code visible (ouvert), « 123 456 » accepté, libellé qui parle du code ;
//   M27 hors français, plus de capture de l'app en français dans les e-mails de compte ;
//   M28 factures Pro automatiques : abonnement coupé ⇒ pause dite, rien d'émis ; pas su ⇒ rien ;
//   M29/M36 e-mails de l'essai et du lien de preuve : « compte de vente », « e-mails de vente », jamais « Vinted » seul ;
//   M30 e-mail de l'AVOIR : son propre texte (« l'avoir … annule la facture … ») ;
//   M31 e-mail de facture : « Total payé » et « Payée le », jamais « à payer ».
// Les défauts 33, 34, 35 (lien de preuve : langue, plafond compté à l'envoi, lien remplacé) sont jugés par le
// bloc 13 de scripts/audit-preuve-adresse.cjs (sa fausse base à état) ; le défaut 22 et 23 par #1836/#1838.
//
//   node scripts/audit-mails-cycle-inscription.cjs                 contrôles + mutations
//   AUDIT_RACINE=<arbre> node scripts/audit-mails-cycle-inscription.cjs --sans-preuve   sur un autre arbre (origin/main)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');
const RACINE = path.resolve(process.env.AUDIT_RACINE || path.join(__dirname, '..'));
const imp = (rel) => import(pathToFileURL(path.join(RACINE, rel)).href);
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const J = 86400e3;
const T0 = Date.parse('2026-12-01T05:00:00Z');
const A = '11111111-1111-4111-8111-111111111111', P = '99999999-9999-4999-8999-999999999999';
process.env.SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY_BANC || 'cle-de-service-du-banc';
process.env.SUPABASE_URL = 'https://banc.supabase.test';

const fautes = [];
let verts = 0;
const dit = (ok, quoi, detail) => { if (ok) verts++; else fautes.push(quoi + (detail !== undefined ? ` — ${String(typeof detail === 'string' ? detail : JSON.stringify(detail)).slice(0, 240)}` : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { fautes.push(`${nom} (planté) — ${String((e && e.message) || e).slice(0, 240)}`); } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

// La fausse base : chaque test pose sa table de réponses (chemin → corps).
let routes = [];
global.fetch = async (u, o = {}) => {
  const url = decodeURIComponent(String(u));
  const r = routes.find(([re]) => re.test(url));
  const corps = r ? (typeof r[1] === 'function' ? r[1](url, o) : r[1]) : [];
  const code = r && r[2] ? r[2] : 200;
  return { ok: code >= 200 && code < 300, status: code, json: async () => corps, text: async () => JSON.stringify(corps), headers: { get: () => null } };
};
const faireRes = () => { const x = { code: null, corps: null, entetes: {} }; x.setHeader = (k, v) => { x.entetes[k.toLowerCase()] = v; }; x.status = (c) => { x.code = c; return x; }; x.send = (b) => { x.corps = b; return x; }; x.json = (b) => { x.corps = b; return x; }; x.end = (b) => { if (b !== undefined) x.corps = b; return x; }; return x; };

function fauxDeps({ registre = new Map(), envoyes = [] } = {}) {
  return {
    cfg: { pret: true, modeTest: false, port: 465, manque: [] }, service: 'cle-de-service-de-banc', registre, envoyes,
    adresse: async () => ({ etat: 'ok', email: 'vendeur@exemple.test', langue: 'fr' }),
    lireChoix: async () => ({ desinscrit: false }),
    lireEnvois: async (o) => Object.fromEntries([...registre].filter(([k]) => k.startsWith(o + '|')).map(([k, v]) => [k.split('|')[1], v])),
    reserver: async (o, cle) => { const k = `${o}|${cle}`; if (registre.get(k)) return { reserve: false, raison: 'deja' }; registre.set(k, { issue: 'en-cours' }); return { reserve: true }; },
    conclure: async (o, cle, issue) => { registre.set(`${o}|${cle}`, { issue }); return true; },
    envoyer: async (m) => { envoyes.push(m); return { issue: 'envoye' }; },
    // (24 déc., mails-lissage) Les non vitaux passent par la FILE (api/_lib/mails-file.js, audit-mails-lissage) : ce faux la
    // sert sur-le-champ (réserve la clé, envoie, conclut) pour que les contrôles de contenu ci-dessous restent les mêmes.
    enfiler: async function (o, it, t) { const r = await this.reserver(o, it.registre.cle, t); if (!r || !r.reserve) return 'déjà en file'; const ad = await this.adresse(o); const e = await this.envoyer({ a: ad && ad.email, sujet: it.sujet, texte: it.texte, html: it.html, entetes: { 'Auto-Submitted': 'auto-generated', 'List-Unsubscribe': `<${it.desinscription}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }); await this.conclure(o, it.registre.cle, e.issue, t); return 'en file'; },
  };
}

async function controles() {
  const TM = await imp('api/_lib/mail-textes.js');

  // ── M17 rappel J-3 à l'année ──
  await essaie('M17', async () => {
    const RP = await imp('api/_lib/rappel-prelevement.js');
    const CY = await imp('api/_lib/cycle-mails.js');
    const MOIS = { fr: 'par mois', en: 'a month', es: 'al mes', it: 'al mese', de: 'pro Monat' };
    const AN = { fr: 'par an', en: 'a year', es: 'al año', it: 'all’anno', de: 'pro Jahr' };
    const sub = { items: { data: [{ price: { recurring: { interval: 'year' } } }] } };
    const iv = typeof CY.intervallePrix === 'function' ? CY.intervallePrix(sub) : undefined;
    dit(iv === 'year', 'M17 l’intervalle de l’abonnement (Stripe price.recurring.interval) est lu', iv);
    for (const l of LANGUES) {
      const t = RP.texteRappel({ essai: true, plan: 'solo', centimes: 16990, date: '2026-12-10T10:00:00Z', langue: l, intervalle: 'year', service: '' });
      dit(!t.texte.includes(MOIS[l]) && t.texte.includes(AN[l]), `M17 ${l} : abonnement à l’année ⇒ « ${AN[l]} », jamais « ${MOIS[l]} »`, t.texte.slice(0, 200));
      const m = RP.texteRappel({ essai: true, plan: 'solo', centimes: 1699, date: '2026-12-10T10:00:00Z', langue: l, intervalle: 'month', service: '' });
      dit(m.texte.includes(MOIS[l]), `M17 ${l} : au mois, « ${MOIS[l]} » reste`, m.texte.slice(0, 160));
      const n = RP.texteRappel({ essai: true, plan: 'solo', centimes: 1699, date: '2026-12-10T10:00:00Z', langue: l, intervalle: null, service: '' });
      dit(!n.texte.includes(MOIS[l]) && !n.texte.includes(AN[l]), `M17 ${l} : intervalle pas su ⇒ ni mois ni an (jamais deviné)`, n.texte.slice(0, 160));
    }
  });

  // ── M18 sites reliés ──
  await essaie('M18', async () => {
    const SR = await imp('api/_lib/sites-relies.js');
    const lbcSeul = async (c) => (c.startsWith('vinted_accounts') ? [] : c.includes('lbc_accounts') ? [{ a: { '12345': { id: '12345', name: 'boutique', sessionAt: '2026-11-30T10:00:00Z' } } }] : c.includes('vc_session') ? [] : []);
    const s = await SR.sitesRelies(A, { lire: lbcSeul });
    dit(s.un === true && s.leboncoin === true && s.vinted === false, 'M18 un inscrit Leboncoin seul est RELIÉ', s);
    const rien = await SR.sitesRelies(A, { lire: async () => [] });
    dit(rien.un === false, 'M18 aucun site ⇒ pas relié', rien);
    const pasSu = await SR.sitesRelies(A, { lire: async (c) => (c.startsWith('vinted_accounts') ? [] : null) });
    dit(pasSu.un === null, 'M18 une lecture ratée ⇒ « pas su », jamais « pas relié »', pasSu);
    // Le passage réel : son `relie` par défaut lit les quatre sites (la fausse base sert un compte Leboncoin).
    routes = [[/\/rest\/v1\/vinted_accounts/, []], [/id=eq\.lbc_accounts/, [{ a: { '12345': { id: '12345', name: 'b' } } }]], [/./, []]];
    const IN = await imp('api/_lib/inscrits-mails.js');
    const deps = fauxDeps();
    await IN.passageInscrits({ maintenant: T0, deps, proprio: new Set([P]), abonnes: async () => new Set(), crees: async () => [{ id: A, creeLe: new Date(T0 - 1 * J).toISOString() }],
      aUnAbonnement: async () => false, essaiOffert: async () => null, offreOuverte: async () => true });
    dit(deps.envoyes.length === 0, 'M18 « Branche ton premier compte » ne part pas à un inscrit déjà relié sur Leboncoin', deps.envoyes.map((m) => m.sujet));
    routes = [];
  });

  // ── M21 l'offre ouverte ──
  await essaie('M21', async () => {
    const IN = await imp('api/_lib/inscrits-mails.js');
    for (const ouverte of [false, null]) {
      for (const jours of [3, 7, 30]) {
        const deps = fauxDeps();
        await IN.passageInscrits({ maintenant: T0, deps, proprio: new Set([P]), abonnes: async () => new Set(), crees: async () => [{ id: A, creeLe: new Date(T0 - jours * J).toISOString() }],
          aUnAbonnement: async () => false, relie: async () => true, essaiOffert: async () => true, offreOuverte: async () => ouverte,
          semaineDe: async () => ({ vendu: { etat: 'su', n: 3, eur: 210 }, benefice: { etat: 'su', brut: 64, n: 3, nCout: 3 }, aEnvoyer: { etat: 'su', n: 1 }, aRetirer: { etat: 'su', n: 0 } }) });
        dit(deps.envoyes.length === 0, `M21 J+${jours} : paiement ${ouverte === null ? 'pas su' : 'fermé'} ⇒ aucun e-mail qui promet l’essai`, deps.envoyes.map((m) => m.sujet));
      }
    }
    const deps = fauxDeps();
    await IN.passageInscrits({ maintenant: T0, deps, proprio: new Set([P]), abonnes: async () => new Set(), crees: async () => [{ id: A, creeLe: new Date(T0 - 7 * J).toISOString() }],
      aUnAbonnement: async () => false, relie: async () => true, essaiOffert: async () => true, offreOuverte: async () => true });
    dit(deps.envoyes.length === 1, 'M21 paiement ouvert ⇒ « 7 jours offerts » part', deps.envoyes.length);
  });

  // ── M20 inactif ──
  await essaie('M20', async () => {
    const CY = await imp('api/_lib/cycle-mails.js');
    const e = (derniere, fin) => (CY.etapeInactif({ subId: 's', derniere, fin, maintenant: T0 }) || {}).type || null;
    dit(e(T0 - 3 * J, T0 + 4 * J + 3600e3) === 'essai-inactif', 'M20 3 jours sans session, au milieu d’un essai de 7 jours ⇒ « pendant ton absence »');
    dit(e(T0 - 7 * J, T0 + 3600e3) === null, 'M20 jamais le dernier matin de l’essai');
  });

  // ── M19 page de désinscription traduite ──
  await essaie('M19', async () => {
    const RE = await imp('api/_lib/relances-essai.js');
    const CO = await imp('api/compte.js');
    const jeton = RE.jetonDesinscription(A, process.env.SUPABASE_SERVICE_KEY);
    routes = [[/\/auth\/v1\/admin\/users\//, { id: A, email: 'hans@exemple.test', email_confirmed_at: '2026-11-01T10:00:00Z', user_metadata: { langue: 'de' } }], [/./, []]];
    const r = faireRes();
    await CO.default({ method: 'GET', query: { mode: 'relances', d: jeton }, headers: { 'accept-language': 'fr-FR' } }, r);
    const h = String(r.corps || '');
    dit(r.code === 200 && /<html lang="de"/.test(h) && h.includes(TM.tm('de', 'desinsc.bouton')), 'M19 compte en allemand ⇒ la page « ne plus recevoir » est en allemand', h.slice(0, 200));
    dit(!/e-mails de l.essai/i.test(h), 'M19 titre neutre (plus « les e-mails de l’essai » à qui n’en a jamais eu)');
    routes = [[/./, [], 404]];
    const r2 = faireRes();
    await CO.default({ method: 'GET', query: { mode: 'relances', d: 'illisible' }, headers: { 'accept-language': 'es-ES,es;q=0.9' } }, r2);
    dit(/<html lang="es"/.test(String(r2.corps || '')), 'M19 lien illisible ⇒ la langue du navigateur (espagnol)', String(r2.corps || '').slice(0, 120));
    routes = [];
    const reg = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/ecrans/Reglages.jsx'), 'utf8'));
    // (14 déc., simplifier-reglages) La fonction reçoit `{ signaler }` (la carte « Par e-mail » dit « pas su » une fois) : on la trouve
    // quels que soient ses paramètres ; la règle jugée est la même.
    const carte = (reg.split(/function RelancesEssaiSetting\([^)]*\)/)[1] || '').split('\nfunction ')[0];
    dit(!!carte && !/!r\.proprietaire && !r\.essai\) return null/.test(carte) && /tr\('mcy\.conseils\.lib'\)/.test(carte) && !/Trois au plus/.test(carte), 'M19 Réglages : l’interrupteur pour tout compte, par tr(), sans « Trois au plus »');
  });

  // ── M24 notifications de sécurité ──
  await essaie('M24', async () => {
    const code = `import(${JSON.stringify(pathToFileURL(path.join(RACINE, 'scripts/configurer-auth-production.mjs')).href)}).then((m) => { const c = m.changementsAuth({ sujets: { password_changed: { sujet: 's' }, confirmation: { sujet: 'c' } }, lireModele: (id) => '<p>' + id + '</p>' }); process.stdout.write(JSON.stringify(c)); });`;
    let c = null;
    try { c = JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })); } catch (_) { c = null; }
    dit(!!c && c.mailer_subjects_password_changed_notification === 's' && c.mailer_templates_password_changed_notification_content === '<p>password_changed</p>' && c.mailer_notifications_password_changed_enabled === true && !('mailer_subjects_password_changed' in c) && c.mailer_subjects_confirmation === 'c',
      'M24 notifications de sécurité : clés `_notification` de l’API Supabase, allumées ; les autres modèles inchangés', c);
  });

  // ── M25 / M27 modèles Supabase ──
  await essaie('M25', async () => {
    delete require.cache[require.resolve(path.join(RACINE, 'scripts/modeles-email.cjs'))];
    const ME = require(path.join(RACINE, 'scripts/modeles-email.cjs'));
    const m = ME.MODELES.find((x) => x.id === 'email_changed');
    const blocs = ME.blocsLangues(ME.html(m));
    for (const l of LANGUES) dit(blocs && /href="mailto:[^"]+\{\{ \.OldEmail \}\}/.test(blocs[l]) && !blocs[l].includes('section=appareils'), `M25 ${l} : « Ce n’est pas moi » écrit à VRM avec l’ancienne adresse`);
    for (const id of ['password_changed', 'recovery', 'invite']) {
      const b = ME.blocsLangues(ME.html(ME.MODELES.find((x) => x.id === id)));
      for (const l of ['en', 'es', 'it', 'de']) dit(b && !/mails\/v-(securite|accueil)/.test(b[l]), `M27 ${id} ${l} : aucune capture de l’app en français`);
      // (11 déc., emails-da-vrm) v4 : plus AUCUNE capture, en français non plus (la seule image est le signe de VRM).
      dit(b && !/mails\/v-/.test(b.fr), `M27 ${id} fr : aucune capture non plus (v4)`);
    }
  });

  // ── M26 le champ du code ──
  await essaie('M26', async () => {
    const cx = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/ecrans/Connexion.jsx'), 'utf8'));
    const fr = (await imp('src/i18n/langues/fr.js')).default;
    // (16 déc., onboarding) Le code a son étape (src/codeEmail/CodeEmail.jsx) : le champ est posé AVANT tout volet <details>.
    const ce = (() => { try { return sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/codeEmail/CodeEmail.jsx'), 'utf8')); } catch (_) { return ''; } })();
    const avantVolet = ce.split('<details')[0];
    dit(/<details className="vrm-cx-aide-confirmation" open>/.test(cx) || (/<CodeEmail[\s\S]{0,400}onValider=\{confirmerCode\}/.test(cx) && /data-code-champ/.test(avantVolet)), 'M26 le champ du code est visible sans ouvrir de volet');
    dit(/replace\(\/\\D\/g, ''\)/.test(cx.split('const authConfirmFromLink')[1] || ''), 'M26 « 123 456 » ou « 123-456 » est accepté (chiffres seuls)');
    // (20 déc., codes anti-robot) la longueur dite = LONGUEUR_CODE (src/codeEmail/regle.js), jamais un chiffre resté d'avant.
    const nCode = Number((fs.readFileSync(path.join(RACINE, 'src/codeEmail/regle.js'), 'utf8').match(/export const LONGUEUR_CODE = (\d+)/) || [])[1]);
    const nLib = Number(((fr['auth.lienAide.label'] || '').match(/(\d+)\s*chiffres/) || [])[1]);
    dit(nCode >= 6 && nLib === nCode && /code/i.test(fr['auth.lienAide.placeholder'] || ''), `M26 le libellé parle du code à ${nCode} chiffres (LONGUEUR_CODE)`, fr['auth.lienAide.label']);
  });

  // ── M28 factures auto, abonnement coupé ──
  await essaie('M28', async () => {
    const ecrits = [];
    routes = [[/id=eq\.vrm_pro_facture/, [{ data: { envoiAuto: true, envoiAutoDepuis: '2026-11-20T10:00:00Z', envoiPar: 'vrm' } }]], [/id=eq\.vrm_facture_auto/, (u, o) => { if ((o.method || 'GET') !== 'GET') { ecrits.push(String(o.body || '')); return []; } return []; }], [/./, (u, o) => { if ((o.method || 'GET') !== 'GET') ecrits.push(u + ' ' + String(o.body || '')); return []; }]];
    const FA = await imp('api/_lib/factures-auto.js');
    const r = await FA.factureAutoVendeur(A, { maintenant: T0, env: {}, acces: async () => false });
    dit(r && r.pause === 'abonnement' && ecrits.some((b) => b.includes('"abonnement"')) && !ecrits.some((u) => /email_invoice/.test(u)), 'M28 abonnement coupé ⇒ pause « abonnement » au journal, aucune facture émise', { r, ecrits: ecrits.length });
    const r2 = await FA.factureAutoVendeur(A, { maintenant: T0, env: {}, acces: async () => null });
    dit(r2 && r2.fait === false && r2.raison === 'pas-su', 'M28 abonnement pas su ⇒ rien (le passage suivant relit)', r2);
    routes = [];
  });

  // ── M29 / M36 « compte de vente », « e-mails de vente » ──
  await essaie('M29', async () => {
    const RE = await imp('api/_lib/relances-essai.js');
    for (const l of LANGUES) {
      const j3 = RE.texteRelance('j3', { fin: T0 + 4 * J, relie: { compte: false, emails: false, notifications: false }, lien: 'https://vrm.center/x', langue: l });
      const j1 = RE.texteRelance('j1', { fin: T0 + 6 * J, lien: 'https://vrm.center/x', langue: l });
      dit(!/Vinted/.test(j3.texte + j1.texte), `M29 ${l} : les e-mails de l’essai ne supposent pas Vinted`, (j3.texte.match(/.{0,40}Vinted.{0,40}/) || [''])[0]);
      dit(!/Vinted/.test(TM.tm(l, 'preuve.p1') + TM.tm(l, 'preuve.apercu')), `M36 ${l} : le lien de preuve parle des e-mails de vente`);
    }
    const reg = sansCommentaires(fs.readFileSync(path.join(RACINE, 'src/ecrans/Reglages.jsx'), 'utf8'));
    dit(!/Vinted t[’']écrit|e-mails Vinted vers VRM|range tes e-mails Vinted/.test(reg), 'M36 Réglages → Mes adresses de réception : « tes sites de vente », plus « Vinted » seul');
  });

  // ── M30 / M31 e-mails de facture ──
  await essaie('M30', async () => {
    const RG = await imp('src/facturePro/regle.js');
    const f = (o = {}) => ({ v: 1, type: 'facture', numero: 'FA-2026-0007', emiseJour: '11/11/2026', venteJour: '10/11/2026', vendeur: { nom: 'Boutique', adresse: [], legal: [], email: 'v@exemple.test' }, acheteur: { nom: 'Client', adresse: [], email: 'c@exemple.test' },
      lignes: [{ designation: 'Paire 42', quantite: 1, unite: 7490, total: 7490 }], paiement: 'Facture acquittée — payée le 10/11/2026 via Vinted.', regime: 'franchise', taux: null, totaux: { ht: 7490, tva: null, ttc: 7490 }, ...o });
    const txt = (h) => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
    const fa = RG.emailFacture({}, f());
    // (14 déc., lot factures-simples — « le mail des factures est vraiment dégueulasse ») L'e-mail court : le n° et le
    // montant sont DANS le texte (plus d'encadré « Total payé ») ; jamais « à payer » (la facture est déjà payée).
    // (30 déc., e-mail en cases — remplace « dans le texte ») le n° et le montant ont chacun SA case ; jamais « à payer ».
    dit(/data-carte="numero"[^>]*>FA-2026-0007</.test(fa.html) && /data-carte="montant"[^>]*>74,90</.test(fa.html) && /Voici votre facture FA-2026-0007 de 74,90/.test(fa.texte) && !/à payer/i.test(txt(fa.html)), 'M31 facture : le n° et le montant dans leurs cases (et dans le texte brut), jamais « à payer »', txt(fa.html).slice(0, 300));
    const av = RG.emailFacture({}, f({ type: 'avoir', numero: 'AV-2026-0002', origine: 'FA-2026-0007', paiement: '', totaux: { ht: -7490, tva: null, ttc: -7490 } }));
    dit(/l’avoir AV-2026-0002, qui annule la facture FA-2026-0007/.test(av.texte) && !/la facture AV-/.test(av.texte), 'M30 avoir : son propre texte (annule la facture d’origine)', av.texte.slice(0, 200));
    dit(/data-carte="montant"[^>]*>74,90</.test(av.html) && /Remboursé/.test(txt(av.html)) && /data-carte="origine"[^>]*>FA-2026-0007</.test(av.html) && !/-74/.test(txt(av.html)), 'M30 avoir : « Remboursé », le montant en positif, « Avoir de FA-… »', txt(av.html).slice(0, 300));
    const perso = RG.emailFacture({ message: 'Merci {acheteur} !' }, f({ type: 'avoir', numero: 'AV-1', origine: 'FA-1', totaux: { ht: -7490, tva: null, ttc: -7490 } }));
    dit(perso.texte === 'Merci Client !', 'M30 un message écrit par le vendeur reste le sien', perso.texte);
  });
}

// ── Les mutations : une copie de l'arbre, une règle réaffaiblie ⇒ rouge ──
const MUTATIONS = [
  ['M17 l’intervalle ignoré', 'api/_lib/cycle-mails.js', 'const cleP1 = M.parIntervalle ? (M.parIntervalle[intervalle] || M.parIntervalle.autre) : `${M.k}.p1`;', 'const cleP1 = `${M.k}.p1`;'],
  ['M18 Vinted seul', 'api/_lib/sites-relies.js', "const un = v.includes(true) ? true : v.every((x) => x === false) ? false : null;", 'const un = sites.vinted;'],
  ['M20 seuil de 7 jours', 'api/_lib/cycle-mails.js', 'export const JOURS_INACTIF = 3;', 'export const JOURS_INACTIF = 7;'],
  ['M21 offre non exigée', 'api/_lib/inscrits-mails.js', '  if (PROMETTENT_L_OFFRE.has(type) && faits.offreOuverte !== true) return false;\n', ''],
  ['M19 page en français', 'api/compte.js', '  if (owner) { try { const a = await adresseDuCompte(owner); if (a && a.etat === \'ok\' && a.langue) return langueMail(a.langue); } catch (_) {} }\n  return langueNavigateurReq(req);', "  return 'fr';"],
  ['M24 anciennes clés', 'scripts/configurer-auth-production.mjs', 'if(NOTIFICATIONS.includes(id)){', 'if(false){'],
  ['M25 Réglages', 'scripts/modeles-email.cjs', "  const vol = m.id === 'email_changed' && CONTACT;", '  const vol = false;'],
  ['M27 capture partout', 'scripts/modeles-email.cjs', "  const corps = teteVerre({ titreHtml: t.titre })", "  const corps = '<img src=\"https://vrm.center/mails/v-securite.jpg\" alt=\"\" width=\"10\" height=\"10\">' + teteVerre({ titreHtml: t.titre })"],
  ['M28 abonnement ignoré', 'api/_lib/factures-auto.js', '  if (ouvert !== true && ouvert !== false) return { fait: false, raison: \'pas-su\' };\n  if (ouvert === false) {', '  if (false) {'],
  ['M29 relier Vinted', 'api/_lib/mail-textes.js', "'relier.compte': \"Votre compte de vente : installez l’extension, ouvrez le site où vous vendez.\",", "'relier.compte': \"Votre compte Vinted : installez l’extension, ouvrez Vinted.\","],
  ['M30 avoir comme facture', 'src/facturePro/regle.js', "  const baseFr = avoir ? MESSAGE_DEFAUT_AVOIR_L.fr : MESSAGE_DEFAUT;", '  const baseFr = MESSAGE_DEFAUT;'],
  ['M31 total à payer', 'src/facturePro/regle.js', "export const MESSAGE_DEFAUT = 'Bonjour {prenom},\\nVoici votre facture {numero} de {montant}, en pièce jointe.", "export const MESSAGE_DEFAUT = 'Bonjour {prenom},\\nTotal à payer : {montant}."],
  // (16 déc., onboarding) le code a son étape (CodeEmail) : la mutation la retire de l'écran de connexion.
  ['M26 étape du code retirée', 'src/ecrans/Connexion.jsx', 'onValider={confirmerCode}', 'onValider={undefined}'],
];

(async () => {
  await controles();
  for (const x of fautes) console.error('❌ ' + x);
  console.log(fautes.length ? `❌ audit-mails-cycle-inscription : ${fautes.length} rouge(s), ${verts} vert(s)` : `✅ audit-mails-cycle-inscription : ${verts} contrôles verts`);
  let rouge = fautes.length;
  if (!rouge && !process.argv.includes('--sans-preuve')) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mails-cycle-mut-'));
    try {
      for (const [nom, rel, de, vers] of MUTATIONS) {
        const src = fs.readFileSync(path.join(RACINE, rel), 'utf8');
        if (!src.includes(de)) { console.error(`❌ mutation « ${nom} » : le texte visé n’existe plus`); rouge++; continue; }
        const dst = fs.mkdtempSync(path.join(tmp, 'm-'));
        for (const d of ['api', 'src', 'scripts', 'supabase']) fs.cpSync(path.join(RACINE, d), path.join(dst, d), { recursive: true, filter: (s) => !/\/(bancs|captures|fx)(\/|$)/.test(s) });
        fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(dst, 'package.json'));
        fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(dst, 'node_modules'));
        fs.writeFileSync(path.join(dst, rel), src.replace(de, vers));
        let vu = false;
        try { execFileSync(process.execPath, [__filename, '--sans-preuve'], { env: { ...process.env, AUDIT_RACINE: dst }, stdio: 'ignore' }); } catch (_) { vu = true; }
        console.log(vu ? `✓ prouvé : « ${nom} » est vu` : `❌ mutation « ${nom} » passe inaperçue`);
        if (!vu) rouge++;
        fs.rmSync(dst, { recursive: true, force: true });
      }
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  process.exit(rouge ? 1 : 0);
})();
