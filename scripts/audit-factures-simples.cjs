#!/usr/bin/env node
// scripts/audit-factures-simples.cjs — (14 déc., lot factures-simples) EXÉCUTE les vraies règles :
//   S  « Envoyée le … à … » : seulement la trace du serveur d'envoi (envoi.etat 'envoyee' ou journal `envois`) ; pas de
//      trace / date illisible ⇒ rien ; rangement à envoyer / envoyées ;
//   P  le PDF carré : aucune couleur (même si la fiche en porte une), aucune forme arrondie, toutes les mentions ;
//   M  l'e-mail : défaut court (n°, montant), SON objet et SON texte avec {prénom} {numéro} {montant}, refus d'une
//      variable inconnue, un modèle refusé jamais envoyé tel quel ; HTML sans encadré « Total payé » ;
//   R  la route d'envoi (api/_lib/facture-pro.js) passe bien `cfg` (lu dans vrm_pro_facture) à `emailFacture`.
// `--prouve` : chaque règle rougit sur une mutation (copie de l'arbre, règle réaffaiblie, l'audit relancé dessus).
'use strict';
const fs = require('fs'); const os = require('os'); const path = require('path'); const { execFileSync } = require('child_process');
const { pathToFileURL } = require('url');
const RACINE = process.env.RACINE_AUDIT || path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };
const imp = (p) => import(pathToFileURL(path.join(RACINE, p)).href);
const luhn = (s) => { let t = 0; for (let i = 0; i < s.length; i++) { let n = +s[s.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } t += n; } return t % 10 === 0; };

async function principal() {
  const E = await imp('src/facturePro/envoiAcheteur.js');
  const R = await imp('src/facturePro/regle.js');
  // ── S ──
  dit(typeof E.traceEnvoi === 'function', 'S0 la règle de la trace existe');
  if (typeof E.traceEnvoi === 'function') {
    const base = { emiseLe: '2026-12-10T08:00:00Z', numero: 'FA-2026-0001' };
    const t1 = E.traceEnvoi({ ...base, envoi: { etat: 'envoyee', at: '2026-12-12T13:32:00Z', via: 'vrm' } });
    const dh = t1 && E.dateHeureEnvoi(t1, 'fr-FR');
    dit(dh && /12 déc/.test(dh.date) && dh.heure === '14:32', 'S1 envoyée ⇒ « 12 déc. » à « 14:32 » (heure de Paris)', JSON.stringify(dh));
    dit(E.traceEnvoi({ ...base, envoi: { etat: 'refusee', at: '2026-12-12T13:32:00Z' } }) === null, 'S2 un envoi refusé n’est pas une trace');
    dit(E.traceEnvoi({ ...base, envoi: { etat: 'en-cours', at: '2026-12-12T13:32:00Z' } }) === null && E.traceEnvoi({ ...base, envoi: { etat: 'incertaine', at: '2026-12-12T13:32:00Z' } }) === null, 'S3 « en cours » / « incertaine » ne sont pas « envoyée »');
    dit(E.traceEnvoi({ ...base, status: 'sent', sentAt: '2026-12-12T13:32:00Z' }) === null, 'S4 un statut sans trace d’envoi ⇒ rien (jamais deviné)');
    dit(E.traceEnvoi({ ...base, envoi: { etat: 'envoyee', at: 'pas une date' } }) === null, 'S5 date illisible ⇒ rien');
    const t2 = E.traceEnvoi({ ...base, envoi: { etat: 'refusee', at: '2026-12-13T09:00:00Z' }, envois: [{ etat: 'envoyee', at: '2026-12-11T09:00:00Z' }, { etat: 'refusee', at: '2026-12-13T09:00:00Z' }] });
    dit(t2 && t2.at === '2026-12-11T09:00:00.000Z', 'S6 le journal `envois` garde l’envoi réussi même si un renvoi a échoué');
    const L = [{ id: 'a', ...base, envoi: { etat: 'envoyee', at: '2026-12-12T13:32:00Z' } }, { id: 'b', ...base }, { id: 'c', ...base, envoi: { etat: 'refusee', at: '2026-12-12T13:32:00Z' } }];
    dit(E.rangerParEnvoi(L, 'envoyees').map((x) => x.id).join() === 'a' && E.rangerParEnvoi(L, 'a-envoyer').map((x) => x.id).join() === 'b,c', 'S7 rangement : envoyées = trace ; à envoyer = émise ou échec');
  }
  // ── P ──
  const PL = await import(require.resolve('pdf-lib', { paths: [RACINE, path.join(__dirname, '..')] }));
  const { pdfFacture } = await imp('src/facturePro/pdf.js');
  const couleurs = []; const ronds = []; const textes = [];
  const PDFLib = { ...PL, PDFDocument: { create: async (...a) => {
    const doc = await PL.PDFDocument.create(...a); const ajout = doc.addPage.bind(doc);
    doc.addPage = (...b) => { const p = ajout(...b);
      for (const k of ['drawText', 'drawRectangle', 'drawLine', 'drawSvgPath']) { const d = p[k].bind(p); p[k] = (x, o = {}) => { for (const c of [o.color, o.borderColor]) if (c && c.type === 'RGB' && !(c.red === c.green && c.green === c.blue)) couleurs.push(k); if (k === 'drawSvgPath') ronds.push(x); if (k === 'drawText') textes.push(x); return d(x, o); }; }
      return p; };
    return doc; } } };
  const SN = (() => { for (let k = 0; k < 10; k++) if (luhn('90012345' + k)) return '90012345' + k; })();
  const SIRET = (() => { for (let k = 0; k < 1e5; k++) { const s = SN + String(k).padStart(5, '0'); if (luhn(s)) return s; } })();
  const CFG = { nom: 'Atelier Banc EI', forme: 'EI', siret: SIRET, adresse: '1 rue du Banc', codePostal: '35000', ville: 'Rennes', tva_regime: 'franchise', prefixe: 'FA', couleur: '#1f6f4a', email: 'atelier@banc.test' };
  const c = R.contenuFacture(CFG, { acheteur: { nom: 'Camille Exemple', adresse: ['8 rue des Exemples', '75011 Paris'], email: 'camille@banc.test' }, designation: 'Paire 42', centimes: 12950, venteLe: '2026-12-10T10:00:00Z', reference: '17123456789', plateforme: 'Vinted' }, { numero: 'FA-2026-0042', emiseLe: Date.parse('2026-12-12T08:00:00Z') });
  await pdfFacture(c, { PDFLib, facturx: false });
  dit(!couleurs.length, 'P1 noir sur blanc : aucune couleur posée (la couleur de la fiche ne colore plus rien)', couleurs.slice(0, 4).join(','));
  dit(!ronds.length, 'P2 carré : aucune forme arrondie', String(ronds.length));
  const T = textes.join(' ');
  dit(/TVA non applicable, art\. 293 B du CGI/.test(T) && /SIRET/.test(T) && /acquitt/.test(T) && /FA-2026-0042/.test(T) && /Désignation/.test(T) && /Qté/.test(T), 'P3 les mentions et le tableau sont tous là (293 B, SIRET, acquittée, n°, désignation, qté)');
  // ── M ──
  const m = R.emailFacture({}, c, { via: 'vrm' });
  dit(/^Bonjour Camille,\nVoici votre facture FA-2026-0042 de 129,50/.test(m.texte) && m.texte.split('\n').filter(Boolean).length <= 4, 'M1 défaut court : bonjour, une phrase (n° + montant), signature', m.texte);
  const txt = (h) => h.replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
  // (18 déc., kit « Facture ») le total vient APRÈS tout son message (jamais coincé entre « Bonjour » et sa signature).
  const tH = txt(m.html).replace(/\s+/g, ' '); const derniere = m.texte.trim().split('\n').pop().trim();
  const iB = tH.indexOf('Bonjour'); const iS = tH.indexOf(derniere, iB); const iT = tH.indexOf('Total payé');
  dit(iB >= 0 && iS > iB && iT > iS, 'M2 HTML : le « Total payé » après tout le message, jamais coincé dans le texte', `${iB} ${iS} ${iT}`);
  dit(typeof R.refusModeleMail === 'function', 'M3 la règle de refus existe');
  if (typeof R.refusModeleMail === 'function') {
    const p = R.emailFacture({ sujet: 'Ta facture {numéro} — {montant}', message: 'Salut {prénom} ! Merci 🙏 ({numero})' }, c);
    dit(p.sujet === 'Ta facture FA-2026-0042 — 129,50 €'.replace(' €', ' €') || /^Ta facture FA-2026-0042 — 129,50/.test(p.sujet), 'M4 SON objet, variables remplies', p.sujet);
    dit(p.texte === 'Salut Camille ! Merci 🙏 (FA-2026-0042)', 'M5 SON texte, tel quel, variables remplies', p.texte);
    dit(R.refusModeleMail('Bonjour {nom}') && R.refusModeleMail('Bonjour {prénom') && R.refusModeleMail('x'.repeat(3000)) && R.refusModeleMail('a\nb', { sujet: true, max: 150 }) && !R.refusModeleMail('Bonjour {Prénom}, {numéro} {montant} {boutique}'), 'M6 refus : variable inconnue, accolade seule, trop long, objet sur deux lignes ; accepté : les variables connues');
    const r = R.emailFacture({ message: 'Bonjour {nom}' }, c);
    dit(!/\{nom\}/.test(r.texte) && r.modeleRefuse === true && /Voici votre facture/.test(r.texte), 'M7 un modèle refusé n’est jamais envoyé tel quel : le texte proposé part, et c’est dit');
    const sansPrenom = R.emailFacture({}, { ...c, acheteur: { ...c.acheteur, nom: '' } });
    dit(/^Bonjour,\n/.test(sansPrenom.texte), 'M8 prénom absent ⇒ « Bonjour, » (jamais « Bonjour , »)', sansPrenom.texte.slice(0, 20));
  }
  // ── R ──
  const route = fs.readFileSync(path.join(RACINE, 'api/_lib/facture-pro.js'), 'utf8');
  dit(/lireLigne\('vrm_pro_facture', owner\)/.test(route) && /emailFacture\(cfg \|\| \{\}, c,/.test(route), 'R1 la route d’envoi lit SA fiche (vrm_pro_facture, côté serveur) et la passe à l’e-mail');
  const fiche = fs.readFileSync(path.join(RACINE, 'src/facturePro/ReglageEmail.jsx'), 'utf8');
  dit(/if \(!r\) upd\(k, v\)/.test(fiche), 'R2 l’écran n’enregistre qu’un texte accepté');
}

const MUTATIONS = [
  ['S trace = statut', 'src/facturePro/envoiAcheteur.js', "  if (f.envoi && typeof f.envoi === 'object' && f.envoi.etat === 'envoyee') cands.push(f.envoi);", "  if (f.envoi && typeof f.envoi === 'object') cands.push(f.envoi); if (f.sentAt) cands.push({ at: f.sentAt });"],
  ['P couleur revenue', 'src/facturePro/pdf.js', "const ENCRE = [0, 0, 0];", "const ENCRE = [0.1, 0.3, 0.8];"],
  ['M modèle refusé envoyé', 'src/facturePro/regle.js', "remplirModeleMail(sien && !refusM ? sien : defaut, vals)", "remplirModeleMail(sien || defaut, vals)"],
  ['M inconnue acceptée', 'src/facturePro/regle.js', "  if (inconnues.length) return { code: 'inconnue', inconnues: [...new Set(inconnues)] };", ''],
  ['R écran écrit tout', 'src/facturePro/ReglageEmail.jsx', 'if (!r) upd(k, v);', 'upd(k, v);'],
];
if (process.argv.includes('--prouve')) {
  const src = path.join(__dirname, '..'); let vus = 0;
  for (const [nom, f, avant, apres] of MUTATIONS) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'fs-mut-'));
    execFileSync('bash', ['-c', `cd "${src}" && git ls-files src api | tar -cf - -T - | tar -xf - -C "${d}"`]);
    const p = path.join(d, f); const s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log(`❌ mutation « ${nom} » : texte visé absent`); ko++; continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    let rouge = false; try { execFileSync(process.execPath, [__filename], { env: { ...process.env, RACINE_AUDIT: d }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    console.log(rouge ? `✓ prouvé : « ${nom} » est vu` : `❌ mutation « ${nom} » passe inaperçue`); if (rouge) vus++; else ko++;
    fs.rmSync(d, { recursive: true, force: true });
  }
  console.log(`${vus}/${MUTATIONS.length} mutations vues`); process.exit(ko ? 1 : 0);
}
principal().then(() => { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0); }).catch((e) => { console.error('❌', e); process.exit(1); });
