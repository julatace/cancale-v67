#!/usr/bin/env node
// AUDIT — LES DATES ÉCRITES SANS ANNÉE, AUTOUR DU 1ER JANVIER (31 déc. 2026).
// EXÉCUTE les lecteurs de date des e-mails et des SMS sur des textes INVENTÉS : l'année est celle qui met la date au plus près
// de la RÉCEPTION (jour de Paris), dans les deux sens — jamais celle de « maintenant » ; « 1er janvier » se lit comme « 2 janvier ».
// Preuve d'échec : `AUDIT_RACINE=<arbre d'avant>` doit rendre rouge.
'use strict';
const path = require('path'), { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);
let ok = 0, ko = 0;
const est = (vu, voulu, l) => { if (vu === voulu) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + ` — lu « ${vu} », attendu « ${voulu} »`); } };
(async () => {
  const [r, v, s, l] = await Promise.all(['api/_lib/retrait-colis.js', 'api/_lib/vente-email-classeur.js', 'api/_lib/sms-vestiaire.js', 'src/litiges.js'].map(imp));
  const RECU = [['30 déc.', '2026-12-30T10:00:00Z'], ['31 déc. 23 h 30 Paris', '2026-12-31T22:30:00Z'], ['1er janv. 0 h 30 Paris (31 déc. UTC)', '2026-12-31T23:30:00Z'], ['3 janv.', '2027-01-03T10:00:00Z'], ['10 janv.', '2027-01-10T10:00:00Z']];
  const DATES = [['31 décembre', '31/12', '2026-12-31'], ['1er janvier', '01/01', '2027-01-01'], ['5 janvier', '05/01', '2027-01-05']];
  for (const [quand, iso] of RECU) for (const [mots, chiffres, jour] of DATES) {
    const n = ` · « ${mots} » reçu le ${quand}`;
    est(v.limiteEnvoi(`Expédiez votre article avant le ${mots}.`, iso).slice(0, 10), jour, 'envoi (mots)' + n);
    est(v.limiteEnvoi(`Expédiez votre article avant le ${chiffres}.`, iso).slice(0, 10), jour, 'envoi (chiffres)' + n);
    est(s.lireSmsVestiaire({ texte: `N'oubliez pas d'expédier votre article Banc avant le ${mots}, sinon la vente sera annulée.`, smsAt: iso }).limite?.slice(0, 10), jour, 'SMS Vestiaire' + n);
    est((l.limiteDuJour(parseInt(mots, 10), mots.split(' ')[1], iso) || {}).jour, jour, 'litige / retour' + n);
    // Le retrait garde sa fenêtre [veille, +30 j] : hors d'elle, rien n'est deviné.
    const ecart = Math.round((Date.parse(jour) - Date.parse(new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Europe/Paris' }))) / 864e5);
    est(r.limiteRetraitDepuisTexte(`À retirer jusqu'au ${mots}`, iso), ecart >= -1 ? jour : null, 'retrait (mots)' + n);
    est(r.limiteRetraitDepuisTexte(`RETRAIT JUSQU'AU ${chiffres}`, iso), ecart >= -1 ? jour : null, 'retrait (chiffres)' + n);
  }
  est(r.limiteRetraitDepuisTexte("Récupérez votre colis jusqu'au vendredi 1er janvier 2027 inclus", RECU[0][1]), '2027-01-01', 'retrait · « vendredi 1er janvier 2027 »');
  for (const [t, jour] of [['ship by December 31st', '2026-12-31'], ['ship by Jan 2', '2027-01-02'], ['versenden Sie bis zum 2. Januar', '2027-01-02'], ['spedisci entro il 1º gennaio', '2027-01-01'], ['envía antes del 2 de enero', '2027-01-02'], ['envía antes del 2 de enero de 2027', '2027-01-02']])
    est(v.limiteEnvoi(t, RECU[2][1]).slice(0, 10), jour, `envoi · « ${t} »`);
  est((l.limiteDuSignalement('janvier 1, 13:21', RECU[0][1]) || {}).iso, '2027-01-01T12:21:00.000Z', 'litige · « janvier 1, 13:21 »');
  est((l.SUJET_RETOUR_ACHAT.exec("Retourne ta commande d'ici le 1er janv. : Banc") || [])[1], '1', 'retour · « d\'ici le 1er janv. »');
  // Loin du Nouvel An, rien ne change.
  est(v.limiteEnvoi('Expédiez avant le 9 novembre.', '2026-11-02T10:00:00Z').slice(0, 10), '2026-11-09', 'témoin · novembre');
  est(v.limiteEnvoi('Expédiez avant le 9 juin.', '2026-11-02T10:00:00Z'), '', 'témoin · à plus de 60 jours : rien');
  console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack)); process.exit(1); });
