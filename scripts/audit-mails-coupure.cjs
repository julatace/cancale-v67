#!/usr/bin/env node
// AUDIT — LA FILE DES E-MAILS : UNE COUPURE ENTRE L'ENVOI ET LA MARQUE (31 déc. 2026). EXÉCUTE le vrai `passageFile`
// (api/_lib/mails-file.js), base EN MÉMOIRE et faux SMTP : aucun réseau. Un bilan (sans registre d'origine) dont le retrait
// de la file rate après l'envoi ne repart JAMAIS le lendemain ; un refus SMTP, lui, le garde. `AUDIT_RACINE=<arbre d'avant>` ⇒ rouge.
'use strict';
process.env.SUPABASE_URL = 'http://127.0.0.1:9'; process.env.SUPABASE_SERVICE_KEY = '';
const path = require('path'), { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
let ok = 0, ko = 0; const dit = (c, l, d = '') => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + l + (c ? '' : ' — ' + d)); };
const O = '00000001-aaaa-4bbb-8ccc-000000000001', T0 = Date.parse('2026-12-28T10:00:00+01:00'), JOUR = 86400e3;
(async () => {
  const M = await import(pathToFileURL(path.join(R, 'api/_lib/mails-file.js')).href);
  const monde = () => {
    const base = new Map(), envois = []; const m = { base, envois, issue: 'envoye', coupe: false };
    m.modifier = async (id, f) => {
      if (m.coupe && envois.length && id.startsWith('mails_file_')) return null;        // la fonction est coupée après l'envoi
      const c = f(base.has(id) ? structuredClone(base.get(id)) : null); if (c.data !== undefined) base.set(id, c.data); return { valeur: c.valeur };
    };
    m.deps = { cfg: { pret: true }, modifier: m.modifier, listerFiles: async () => ((base.get(M.idFile(O)) || {}).n > 0 ? [{ owner: O }] : []),
      lireFile: async () => structuredClone(base.get(M.idFile(O)) || null), lireChoix: async () => null, adresse: async () => ({ etat: 'ok', email: 'v@exemple.fr', langue: 'fr' }),
      desinscription: () => 'https://vrm.center/x', reserverRegistre: async () => ({ reserve: true }), conclureRegistre: async () => {},
      envoyer: async (x) => { envois.push(x); return { issue: m.issue }; } };
    m.passe = (t) => M.passageFile({ maintenant: t, env: {}, deps: m.deps });
    return m;
  };
  const enfile = (m) => M.enfilerMail(O, { cle: 'bilan-mois:2026-12-28', nature: 'bilan-mois', sujet: 'Bilan', texte: 'Banc', desinscription: 'https://vrm.center/x' }, { maintenant: T0, modifier: m.modifier });
  let m = monde(); await enfile(m); m.coupe = true; await m.passe(T0); m.coupe = false;
  dit(m.envois.length === 1, 'C1 le bilan part une fois', m.envois.length);
  await m.passe(T0 + 60e3); await m.passe(T0 + JOUR); await m.passe(T0 + 2 * JOUR);
  dit(m.envois.length === 1, 'C2 coupure après l’envoi : jamais renvoyé, ni le lendemain ni après', `${m.envois.length} envois`);
  dit(!(m.base.get(M.idFile(O)) || {}).n, 'C3 et il a quitté la file');
  m = monde(); await enfile(m); m.issue = 'refuse'; await m.passe(T0); m.issue = 'envoye'; await m.passe(T0 + 15 * 60e3);
  dit(m.envois.length === 2 && !(m.base.get(M.idFile(O)) || {}).n, 'C4 refus SMTP : gardé, puis parti au passage suivant', m.envois.length);
  m = monde(); await enfile(m); await Promise.all([m.passe(T0), m.passe(T0)]);
  dit(m.envois.length === 1, 'C5 deux passages en même temps : un seul envoi', m.envois.length);
  console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + e.stack); process.exit(1); });
