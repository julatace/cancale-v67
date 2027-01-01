#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT « LE PAYS DU VENDEUR » (22 déc., international-22dec)
//  Exécute les VRAIES règles (src/pays.js, src/compteProSiret.js, api/_lib/rappel-urssaf.js, api/_lib/rappel-fiscal.js)
//  et lit le code qui les branche (App.jsx, Connexion, i18n). Étude : docs/passation/2026-12-22-fiscalite-pays.md.
//   P1  sans réponse ⇒ la France (tous les comptes existants) ; une valeur illisible n'est jamais un pays ;
//   P2  hors de France : aucun rappel URSSAF, aucun rappel fiscal français ; en France : rien ne change (témoin) ;
//   P3  « Mon entreprise » : les numéros du PAYS (IT Partita IVA, pas de SIRET ; FR SIRET) ;
//   P4  UNE seule fiche (`vrm_pro_facture`) : chaque numéro de chaque pays est un champ que la règle « entreprise déjà
//       renseignée » reconnaît — une entreprise italienne saisie une fois n'est jamais redemandée (coordonné avec
//       `claude/entreprise-une-fois-22dec`) ;
//   P5  le pays est SYNCHRONISÉ (ligne `main`), demandé à l'inscription, et la langue reste CACHÉE (`CHOIX_LANGUE_OUVERT`
//       = false, §3) : le pays ne choisit pas la langue ;
//   P6  la feuille « compte pro » lit le pays APRÈS le nuage (avant, `vrm_pays` vaudrait la France) ;
//   P7  e-mails, notifications et facture : la langue du COMPTE = celle que l'app affiche (alignée à chaque session :
//       le français tant que le choix est caché), la facture Pro dans la langue de la DESTINATION de l'acheteur
//       (adresse, puis pays Vinted), sinon celle du vendeur ; le pays du vendeur ne la change jamais.
//  `--prouve` : chaque contrôle est réaffaibli sur une copie de la règle et doit passer au rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
let ko = 0, n = 0;
const dit = (ok, l, d) => { n++; if (!ok) ko++; console.log(`${ok ? 'OK  ' : 'KO  '}${l}${!ok && d !== undefined ? ' — ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : ''}`); };

// Mutations : (fichier, avant, après, contrôle attendu rouge)
const MUTATIONS = {
  'pays-aux-anciens': ['src/pays.js', ' && t >= PAYS_PLUS_TARD_DEPUIS', '', 'P5'],
  'defaut-espagne': ['src/pays.js', "export const PAYS_DEFAUT = 'FR';", "export const PAYS_DEFAUT = 'ES';", 'P1'],
  'urssaf-partout': ['api/_lib/rappel-urssaf.js', "if (main && mainHorsFrance(main)) return", 'if (false) return', 'P2'],
  'fiscal-partout': ['api/_lib/rappel-fiscal.js', "if (mainHorsFrance(m)) return", 'if (false) return', 'P2'],
  'siret-italie': ['src/pays.js', "{ k: 'partitaIva', cle: 'pays.champ.partitaIva'", "{ k: 'siret', cle: 'pays.champ.partitaIva'", 'P3'],
  'fiche-oublie': ['src/compteProSiret.js', "'partitaIva', ", '', 'P4'],
  'facture-vendeur': ['src/facturePro/langues.js', "const a = langueDuPays(pays);", "const a = null;", 'P7'],
  'langue-ouverte': ['src/i18n/index.js', 'export const CHOIX_LANGUE_OUVERT = false;', 'export const CHOIX_LANGUE_OUVERT = true;', 'P5'],
};
const mut = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const tmpFichiers = [];
// Copie mutée d'un module ESM, à côté de l'original (ses imports relatifs restent justes), effacée à la fin.
async function charger(f) {
  const m = MUTATIONS[mut];
  if (!m || m[0] !== f) return import('file://' + path.join(R, f));
  const s = lire(f);
  if (!s.includes(m[1])) { console.error('ancre absente : ' + m[1]); process.exit(2); }
  const p = path.join(R, path.dirname(f), `.audit-pays-${process.pid}-${path.basename(f, '.js')}.mjs`);
  fs.writeFileSync(p, s.replace(m[1], m[2])); tmpFichiers.push(p);
  return import('file://' + p);
}
const texte = (f) => { const m = MUTATIONS[mut]; const s = lire(f); return m && m[0] === f ? s.replace(m[1], m[2]) : s; };

async function auditer() {
  const L = await charger('src/facturePro/langues.js');
  const P = await charger('src/pays.js');
  const C = await charger('src/compteProSiret.js');
  const U = await charger('api/_lib/rappel-urssaf.js');
  const F = await charger('api/_lib/rappel-fiscal.js');

  // P1
  dit(P.paysEffectif(null, null) === 'FR' && P.paysEffectif(undefined, 'xx') === 'FR' && P.paysLu('Italie') === null && P.paysLu(42) === null
    && P.paysEffectif({ pays: 'IT', at: '2026-12-22' }, 'FR') === 'IT' && P.paysEffectif(null, 'DE') === 'DE',
  'P1 sans réponse ⇒ la France ; une valeur illisible n’est jamais un pays ; sa réponse rangée gagne, puis celle de l’inscription');

  // P2
  const mainFr = { vinted_regime: 'micro', vinted_urssaf_freq: 'mensuel', vinted_urssaf_taux: 12.3, vrm_urssaf_declare: {}, vinted_urssaf_mois: { at: Date.now(), mois: [] } };
  const mainIt = { ...mainFr, vrm_pays: { pays: 'IT', at: '2026-12-22T10:00:00Z', source: 'inscription' } };
  const nFr = U.notificationUrssaf({ today: '2027-02-01', main: mainFr });
  const nIt = U.notificationUrssaf({ today: '2027-02-01', main: mainIt });
  dit(nFr && nFr.envoyer === true && nIt && nIt.envoyer === false, 'P2 rappel URSSAF du 1er : envoyé en France (témoin), jamais hors de France', { fr: nFr && nFr.envoyer, it: nIt && nIt.raison });
  let fFr = null, fIt = null;
  for (const j of ['2027-01-14', '2027-04-14', '2027-05-14', '2027-07-14', '2027-09-30', '2027-10-14', '2027-12-14']) {
    const a = F.rappelVeilleFiscal({ today: j, main: { ...mainFr, vinted_urssaf_freq: 'trimestriel' } });
    if (a && a.envoyer) { fFr = j; fIt = F.rappelVeilleFiscal({ today: j, main: { ...mainIt, vinted_urssaf_freq: 'trimestriel' } }); break; }
  }
  dit(!!fFr && fIt && fIt.envoyer === false, 'P2 rappel fiscal de la veille : un jour où la France le reçoit (témoin), l’Italie ne le reçoit pas', { jourFr: fFr, it: fIt });

  // P3
  const it = P.champsEntreprise('IT').map((c) => c.k), fr = P.champsEntreprise('FR').map((c) => c.k);
  dit(it.includes('partitaIva') && !it.includes('siret') && fr.includes('siret') && P.verifierChamp(P.champsEntreprise('IT')[0], '12345678901') === 'ok',
    'P3 « Mon entreprise » : Partita IVA en Italie (pas de SIRET), SIRET en France', { it, fr });

  // P4 — une fiche italienne complète, saisie une fois : reconnue comme renseignée par la règle de la feuille « compte pro ».
  const tous = [...new Set(Object.values(P.CHAMPS_ENTREPRISE).flat().map((c) => c.k))];
  const manque = tous.filter((k) => !C.CHAMPS_ENTREPRISE.includes(k));
  const ficheIt = { nom: '', partitaIva: '12345678901', prefixe: 'FA', couleur: '#16181D', envoiPar: 'vrm', copie: true };
  const connue = typeof C.ficheEntamee === 'function' ? C.ficheEntamee(ficheIt) : (typeof C.entrepriseConnue === 'function' ? C.entrepriseConnue(ficheIt) : null);
  dit(!manque.length && connue === true, 'P4 une seule fiche : chaque numéro de chaque pays est reconnu ; une fiche italienne (Partita IVA seule) n’est jamais redemandée', { manque, connue });

  // P5
  const app = texte('src/App.jsx'), cnx = texte('src/ecrans/Connexion.jsx'), idx = texte('src/i18n/index.js');
  const sync = /CLES_PROFIL_FISCAL\s*=\s*\[[^\]]*CLE_PAYS/.test(app) && /\n\s*CLE_PAYS,\s*\n/.test(app);
  const D = { creeLe: '2027-01-02T10:00:00Z' }, ecranArgent = texte('src/ecrans/Compta.jsx');
  // (1er janv. 2027, décision) plus à l'inscription : au premier passage dans Argent, à un compte neuf sans réponse seulement ; jamais à un compte d'avant.
  const demande = P.paysADemander(D) === true && P.paysADemander({ ...D, range: { pays: 'IT' } }) === false && P.paysADemander({ ...D, meta: 'DE' }) === false && P.paysADemander({ creeLe: '2026-12-30T10:00:00Z' }) === false && P.paysADemander({}) === false && P.paysADemander() === false;
  dit(sync && demande && /<PaysAuBonMoment /.test(ecranArgent) && !/valeurPays|paysDevine/.test(cnx) && /export const CHOIX_LANGUE_OUVERT = false;/.test(idx),
    'P5 le pays est synchronisé (main), demandé une fois dans Argent à un compte neuf (jamais deviné à l’inscription, jamais redemandé aux anciens), et la langue reste cachée (CHOIX_LANGUE_OUVERT = false)', { sync });

  // P6
  const cps = texte('src/CompteProSiret.jsx');
  const iNuage = cps.indexOf('deps.isCloudReady()'), iPays = cps.indexOf('horsFrance(');
  dit(iNuage > 0 && iPays > iNuage, 'P6 la feuille « compte pro » lit le pays après le nuage', { iNuage, iPays });

  // P7
  const fa = [L.langueFacture({ pays: 'IT', paysVinted: 'FR', langueVendeur: 'fr' }).langue, L.langueFacture({ pays: '', paysVinted: 'DE', langueVendeur: 'fr' }).langue, L.langueFacture({ langueVendeur: 'fr' }).langue];
  // (24 déc., train 7) Depuis le 23 déc. (e50ff0e8ac), la langue rangée passe par la règle `langueDesMails` (audit-mails-langue) :
  // elle reçoit la langue AFFICHÉE et rend celle à ranger. Ancienne forme (langue: langueCourante()) ou nouvelle, l'une des deux.
  const aligne = /alignerLangueCompte\(\{[^}]*langue:\s*langueCourante\(\)/.test(app)
    || (/langueDesMails\(\{[^}]*affichee:\s*langueCourante\(\)/.test(app) && /alignerLangueCompte\(\{[^}]*langue:\s*lm\.langue\s*\}/.test(app));
  const push = /user_metadata\.langue/.test(texte('api/_lib/push.js')), mails = /langueMail/.test(texte('api/_lib/facture-pro.js'));
  dit(fa.join() === 'it,de,fr' && aligne && push && mails, 'P7 facture Pro dans la langue de l’acheteur (adresse IT ⇒ it, Vinted DE ⇒ de, sinon le vendeur) ; e-mails et notifications dans la langue du compte, alignée sur l’app', { fa, aligne, push, mails });
}

(async () => {
  if (process.argv.includes('--prouve')) {
    const { execFileSync } = require('child_process');
    let tuees = 0;
    for (const [nom, m] of Object.entries(MUTATIONS)) {
      let sortie = '';
      try { sortie = execFileSync(process.execPath, [__filename, '--mutation=' + nom], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch (e) { sortie = String(e.stdout || ''); }
      const tuee = new RegExp('^KO  ' + m[3] + ' ', 'm').test(sortie);
      if (tuee) tuees++;
      console.log(`${tuee ? 'tuée   ' : 'VIVANTE'} ${nom} (${m[3]})`);
    }
    console.log(`\n${tuees}/${Object.keys(MUTATIONS).length} mutations tuées`);
    process.exit(tuees === Object.keys(MUTATIONS).length ? 0 : 1);
  }
  try { await auditer(); }
  catch (e) { dit(false, 'les règles se chargent', String(e && e.message)); }
  finally { for (const p of tmpFichiers) try { fs.unlinkSync(p); } catch (_) {} }
  console.log(ko ? `\n❌ audit-pays : ${ko} rouge(s)${mut ? ' (mutation ' + mut + ')' : ''}` : `\n✅ audit-pays : ${n} verts`);
  process.exit(ko ? 1 : 0);
})();
