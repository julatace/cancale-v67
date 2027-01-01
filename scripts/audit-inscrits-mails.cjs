#!/usr/bin/env node
// scripts/audit-inscrits-mails.cjs
// ════════════════════════════════════════════════════════════════════════════
// « INSCRIT SANS ABONNEMENT » (1er déc., lot mails-neuf). Exécute les VRAIES fonctions
// (api/_lib/inscrits-mails.js + envoyerCycle/mailCycle de cycle-mails.js) sur des faux (comptes, registre,
// SMTP, adresses) et juge les RÈGLES :
//   N1 jamais à un abonné (une ligne `abonnements`, quel que soit le statut ; liste illisible ⇒ rien ;
//      la ligne relue juste avant l'envoi dit « oui » ou « pas su » ⇒ rien) ;
//   N2 une seule fois (deux passages le même jour, puis le lendemain dans la même fenêtre ⇒ un envoi) ;
//   N3 désinscrit écarté (et choix pas su ⇒ rien) ; chaque e-mail porte le lien de désinscription et List-Unsubscribe ;
//   N4 aucun chiffre inventé (ins-j3 seulement sur des chiffres sûrs ; ins-j7 seulement si l'essai est LU offert ;
//      j1/j14 seulement si « relié » est LU ; pas su ⇒ rien) ;
//   N5 à qui jamais : le propriétaire (et propriétaire pas su ⇒ personne), une adresse non confirmée ;
//   N6 calendrier : la bonne étape à J+1, J+3, J+7, J+14, J+30 ; rien entre deux fenêtres ni après J+45 ;
//   N7 câblage : le cron lance le passage seulement si RELANCES_INSCRITS=1 ; 12 fonctions au plus.
// Puis --prouve (par défaut) : chaque règle MUTÉE dans une copie du module doit rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
process.env.VRM_PAIEMENTS_OUVERTS = '1';   // (1er janv. 2027) ce contrôle juge la caisse OUVERTE ; fermée : audit-interrupteur-paiements.cjs
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', P = '99999999-9999-4999-8999-999999999999';
const C = '33333333-3333-4333-8333-333333333333';
const J = 86400e3;
const T0 = Date.parse('2026-12-01T05:00:00Z');
const cree = (jours) => new Date(T0 - jours * J).toISOString();
const SEMAINE_SURE = { vendu: { etat: 'su', n: 3, eur: 210 }, benefice: { etat: 'su', brut: 64, n: 3, nCout: 3 }, aEnvoyer: { etat: 'su', n: 1 }, aRetirer: { etat: 'su', n: 0 } };

function fauxDeps({ desinscrits = new Set(), choixPasSu = new Set(), nonConfirmees = new Set(), registre = new Map(), envoyes = [] } = {}) {
  return {
    cfg: { pret: true, modeTest: false, port: 465, manque: [] }, service: 'cle-de-service-de-banc', registre, envoyes,
    adresse: async (o) => (nonConfirmees.has(o) ? { etat: 'non-confirmee' } : { etat: 'ok', email: `${o.slice(0, 4)}@exemple.test`, langue: 'fr' }),
    lireChoix: async (o) => (choixPasSu.has(o) ? null : { desinscrit: desinscrits.has(o) }),
    lireEnvois: async (o) => Object.fromEntries([...registre].filter(([k]) => k.startsWith(o + '|')).map(([k, v]) => [k.split('|')[1], v])),
    reserver: async (o, cle) => { const k = `${o}|${cle}`; const x = registre.get(k); if (x && ['envoye', 'incertain', 'en-cours'].includes(x.issue)) return { reserve: false, raison: 'deja' }; registre.set(k, { issue: 'en-cours' }); return { reserve: true }; },
    conclure: async (o, cle, issue) => { const k = `${o}|${cle}`; if (issue === 'refuse') registre.delete(k); else registre.set(k, { issue }); return true; },
    envoyer: async (m) => { envoyes.push(m); return { issue: 'envoye' }; },
    // (24 déc., mails-lissage) Les non vitaux passent par la FILE (api/_lib/mails-file.js, audit-mails-lissage) : ce faux la
    // sert sur-le-champ (réserve la clé, envoie, conclut) pour que les contrôles de contenu ci-dessous restent les mêmes.
    enfiler: async function (o, it, t) { const r = await this.reserver(o, it.registre.cle, t); if (!r || !r.reserve) return 'déjà en file'; const ad = await this.adresse(o); const e = await this.envoyer({ a: ad && ad.email, sujet: it.sujet, texte: it.texte, html: it.html, entetes: { 'Auto-Submitted': 'auto-generated', 'List-Unsubscribe': `<${it.desinscription}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }); await this.conclure(o, it.registre.cle, e.issue, t); return 'en file'; },
  };
}
// Un passage avec des faux. `comptes` : [[owner, joursDepuisCréation]].
async function passe(IN, { comptes, abonnes = new Set(), proprio = new Set([P]), relie = {}, offert = {}, semaine = {}, relu = {}, maintenant = T0, deps = fauxDeps(), abonnesPasSus = false, creesPasSus = false, ouverte = true }) {
  const r = await IN.passageInscrits({
    maintenant, deps, proprio,
    abonnes: async () => (abonnesPasSus ? null : abonnes),
    crees: async () => (creesPasSus ? null : comptes.map(([id, j]) => ({ id, creeLe: new Date(T0 - j * J).toISOString() }))),
    aUnAbonnement: async (o) => (o in relu ? relu[o] : abonnes.has(o)),
    relie: async (o) => (o in relie ? relie[o] : null),
    essaiOffert: async (o) => (o in offert ? offert[o] : null),
    semaineDe: async (o) => (o in semaine ? semaine[o] : null),
    // (7 déc., fix-mails-cycle) « Démarrer mon essai » ne se promet que si le paiement est OUVERT (lu une fois par passage).
    offreOuverte: async () => ouverte,
  });
  return { r, deps };
}

async function controles(IN) {
  const f = [];
  const dit = (ok, quoi) => { if (!ok) f.push(quoi); };
  // ── N1 jamais à un abonné ──
  {
    // La liste suffit à elle seule (même si la relecture, plus tard, répondait « non ») : deux gardes indépendantes.
    const { deps } = await passe(IN, { comptes: [[A, 1], [B, 30]], abonnes: new Set([A, B]), relie: { [A]: false }, relu: { [A]: false, [B]: false } });
    dit(deps.envoyes.length === 0, 'N1 un compte avec une ligne `abonnements` a reçu un e-mail de la série');
    const x = await passe(IN, { comptes: [[A, 30]], abonnesPasSus: true });
    dit(x.deps.envoyes.length === 0 && x.r.arret, 'N1 liste des abonnés illisible : un e-mail est parti quand même');
    const y = await passe(IN, { comptes: [[A, 30], [B, 30]], relu: { [A]: true, [B]: undefined } });
    dit(y.deps.envoyes.length === 0, 'N1 ligne relue « oui » ou « pas su » juste avant l’envoi : un e-mail est parti');
    const z = await passe(IN, { comptes: [[A, 30]], creesPasSus: true });
    dit(z.deps.envoyes.length === 0, 'N1 comptes illisibles : un e-mail est parti');
  }
  // ── N2 une seule fois ──
  {
    const deps = fauxDeps();
    await passe(IN, { comptes: [[A, 30]], deps });
    await passe(IN, { comptes: [[A, 30]], deps });
    await passe(IN, { comptes: [[A, 31]], deps, maintenant: T0 + J });
    dit(deps.envoyes.length === 1, `N2 « un dernier mot » envoyé ${deps.envoyes.length} fois (1 attendu)`);
  }
  // ── N3 désinscription ──
  {
    const { deps } = await passe(IN, { comptes: [[A, 30], [B, 30]], deps: fauxDeps({ desinscrits: new Set([A]), choixPasSu: new Set([B]) }) });
    dit(deps.envoyes.length === 0, 'N3 un désinscrit (ou un choix pas su) a reçu un e-mail');
    const d2 = (await passe(IN, { comptes: [[C, 30]] })).deps;
    const m = d2.envoyes[0];
    dit(!!m && /List-Unsubscribe/.test(JSON.stringify(m.entetes || {})) && /relances|desinscri|choix/i.test(m.html + m.texte), 'N3 un e-mail de la série sans lien de désinscription ni List-Unsubscribe');
  }
  // ── N4 aucun chiffre inventé, aucune promesse sur un « pas su » ──
  {
    const a = await passe(IN, { comptes: [[A, 3], [B, 3]], semaine: { [B]: { vendu: { etat: 'pas-su' }, benefice: { etat: 'pas-su' }, aEnvoyer: { etat: 'pas-su' }, aRetirer: { etat: 'pas-su' } } } });
    dit(a.deps.envoyes.length === 0, 'N4 « ce que VRM a trouvé » envoyé sans chiffres sûrs');
    // La règle elle-même (en plus du refus de mailCycle) : pas su ⇒ la condition n'est pas remplie.
    const pasSu = { vendu: { etat: 'pas-su' }, benefice: { etat: 'pas-su' }, aEnvoyer: { etat: 'pas-su' }, aRetirer: { etat: 'pas-su' } };
    dit(IN.conditionRemplie('ins-j3', { semaine: pasSu, offreOuverte: true }) === false && IN.conditionRemplie('ins-j3', { semaine: null, offreOuverte: true }) === false && IN.conditionRemplie('ins-j3', { semaine: SEMAINE_SURE, offreOuverte: true }) === true, 'N4 conditionRemplie(ins-j3) accepte des chiffres pas sûrs');
    const b = await passe(IN, { comptes: [[A, 3]], semaine: { [A]: SEMAINE_SURE } });
    const h = b.deps.envoyes[0];
    dit(!!h && /210/.test(h.texte) && /\b3\b/.test(h.texte), 'N4 « ce que VRM a trouvé » : les chiffres sûrs n’apparaissent pas');
    const c = await passe(IN, { comptes: [[A, 7], [B, 7]], offert: { [A]: false } });
    dit(c.deps.envoyes.length === 0, 'N4 « 7 jours offerts » promis alors que l’essai est consommé ou pas su');
    const d = await passe(IN, { comptes: [[A, 7]], offert: { [A]: true } });
    dit(d.deps.envoyes.length === 1, 'N4 « 7 jours offerts » ne part pas quand l’essai est LU offert');
    const e = await passe(IN, { comptes: [[A, 1], [B, 14]] });
    dit(e.deps.envoyes.length === 0, 'N4 « relié » pas su : j1 ou j14 est parti quand même');
    const g = await passe(IN, { comptes: [[A, 1], [B, 14]], relie: { [A]: true, [B]: false } });
    dit(g.deps.envoyes.length === 0, 'N4 j1 à un compte relié ou j14 à un compte non relié');
  }
  // ── N5 à qui jamais ──
  {
    const a = await passe(IN, { comptes: [[P, 30]] });
    dit(a.deps.envoyes.length === 0, 'N5 le propriétaire a reçu un e-mail de la série');
    const b = await passe(IN, { comptes: [[A, 30]], proprio: null });
    dit(b.deps.envoyes.length === 0, 'N5 propriétaire pas su : un e-mail est parti');
    const c = await passe(IN, { comptes: [[A, 30]], deps: fauxDeps({ nonConfirmees: new Set([A]) }) });
    dit(c.deps.envoyes.length === 0, 'N5 adresse non confirmée : un e-mail est parti');
  }
  // ── N6 calendrier ──
  {
    const cas = [[1, 'ins-j1'], [2, 'ins-j1'], [3, 'ins-j3'], [5, 'ins-j3'], [7, 'ins-j7'], [10, 'ins-j7'], [14, 'ins-j14'], [20, 'ins-j14'], [30, 'ins-j30'], [45, 'ins-j30'], [0, null], [6, null], [11, null], [25, null], [46, null], [400, null]];
    for (const [j, t] of cas) {
      const e = IN.candidatDuJour({ owner: A, creeLe: cree(j), maintenant: T0 });
      if ((e && e.type) !== (t || undefined) && !(e === null && t === null)) f.push(`N6 jour ${j} : ${e ? e.type : 'rien'} au lieu de ${t || 'rien'}`);
    }
    const sujets = { 'ins-j1': /premier compte|première plateforme/i, 'ins-j30': /dernier mot/i };
    const a = await passe(IN, { comptes: [[A, 1]], relie: { [A]: false } });
    dit(a.deps.envoyes[0] && sujets['ins-j1'].test(a.deps.envoyes[0].sujet), 'N6 J+1 : pas « Branche ton premier compte »');
  }
  return f;
}

function cablage() {
  const f = [];
  const sr = fs.readFileSync(path.join(RACINE, 'api/ship-reminders.js'), 'utf8');
  if (!/process\.env\.RELANCES_INSCRITS === '1'\) \{ try \{ inscritsMails = await passageInscrits\(/.test(sr)) f.push('N7 le cron ne lance pas passageInscrits derrière RELANCES_INSCRITS=1');
  const n = fs.readdirSync(path.join(RACINE, 'api')).filter((x) => x.endsWith('.js')).length;
  if (n > 12) f.push(`N7 ${n} fonctions api/ (12 au plus)`);
  return f;
}

(async () => {
  const imp = (p) => import(pathToFileURL(p).href);
  const IN = await imp(path.join(RACINE, 'api/_lib/inscrits-mails.js'));
  const fautes = [...(await controles(IN)), ...cablage()];
  for (const x of fautes) console.error('❌ ' + x);
  let rouge = fautes.length;
  // (23 déc., train app 6) « L'offre est-elle ouverte ? » lit le MÊME prix que le paiement (api/compte.js `lirePrixPro`) :
  // `STRIPE_PRIX_PRO` sinon `CLE_PRIX_PRO`, la clé exacte ; jamais l'ancienne `STRIPE_PRICE_LOOKUP` (prix archivés, encore posée
  // en production). Juger le code sans ses commentaires ; preuve : l'ancienne lecture remise ⇒ rouge.
  const regleCle = (code) => { const c = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1'); const m = c.match(/export async function offreOuverteReelle\(\)[\s\S]*?\n}\n/); const corps = m ? m[0] : '';
    return !/STRIPE_PRICE_LOOKUP/.test(c) && /process\.env\.STRIPE_PRIX_PRO[^\n]*\|\|\s*CLE_PRIX_PRO/.test(corps) && /p\.lookup_key\s*!==\s*cle/.test(corps) && /import \{ CLE_PRIX_PRO \} from '\.\/plan-regle\.js'/.test(c); };
  {
    const code = fs.readFileSync(path.join(RACINE, 'api/_lib/inscrits-mails.js'), 'utf8');
    if (!regleCle(code)) { console.error('❌ offreOuverteReelle ne lit pas le prix du paiement (STRIPE_PRIX_PRO || CLE_PRIX_PRO, clé exacte)'); rouge++; }
    else console.log('✓ offreOuverteReelle lit le prix du paiement (vrm_toutes_mensuel), jamais STRIPE_PRICE_LOOKUP');
    const mutee = code.replace(/const cle = String\(process\.env\.STRIPE_PRIX_PRO \|\| ''\)\.trim\(\) \|\| CLE_PRIX_PRO;/, "const cle = process.env.STRIPE_PRICE_LOOKUP || 'vrm_solo_mensuel';");
    const mutee2 = code.replace(' || (!/^price_/.test(cle) && p.lookup_key !== cle)', '');
    if (mutee === code || mutee2 === code || regleCle(mutee) || regleCle(mutee2)) { console.error('❌ la règle du prix lu ne rougit pas sur l’ancienne lecture'); rouge++; }
    else console.log('✓ prouvé : l’ancienne clé, ou une clé non vérifiée, est vue');
  }
  if (!rouge) console.log('✅ N1–N7 : jamais à un abonné, une seule fois, désinscrit écarté, aucun chiffre inventé, à qui jamais, calendrier, câblage');
  if (!process.argv.includes('--sans-preuve')) {
    const src = fs.readFileSync(path.join(RACINE, 'api/_lib/inscrits-mails.js'), 'utf8');
    const cyc = fs.readFileSync(path.join(RACINE, 'api/_lib/cycle-mails.js'), 'utf8');
    const mutations = [
      ['abonnés non écartés', 'in', (s) => s.replace("if (ab.has(owner)) { ign('abonné'); continue; }", '')],
      ['liste des abonnés illisible acceptée', 'in', (s) => s.replace("if (!ab) return { pret: true, envoyes: 0, arret: 'abonnés pas sus' };", 'if (!ab) return passageInscrits({ maintenant, env, deps, proprio, abonnes: async () => new Set(), crees, aUnAbonnement, relie, essaiOffert, semaineDe, jusqua, horloge });')],
      ['relecture avant envoi ignorée', 'in', (s) => s.replace("if ((await aUnAbonnement(owner)) !== false) { ign('abonnement relu (oui ou pas su)'); continue; }", '')],
      ['registre ignoré (déjà fait jamais vu)', 'in', (s) => s.replace("return fait(envois, cle) ? null : { type: e.type, cle, jour: j };", 'return { type: e.type, cle: cle + ":" + Math.random(), jour: j };')],
      ['chiffres sûrs non exigés', 'in', (s) => s.replace("if (type === 'ins-j3') return chiffresSurs(faits.semaine);", "if (type === 'ins-j3') return true;")],
      ['essai promis sur un pas su', 'in', (s) => s.replace("if (type === 'ins-j7') return faits.essaiOffert === true;", "if (type === 'ins-j7') return faits.essaiOffert !== false;")],
      ['relié pas su pris pour non relié', 'in', (s) => s.replace("if (type === 'ins-j1') return faits.relie === false;", "if (type === 'ins-j1') return faits.relie !== true;")],
      ['propriétaire non écarté', 'in', (s) => s.replace("if (p.has(owner)) { ign('proprietaire'); continue; }", '')],
      ['fenêtre sans fin (rattrapage)', 'in', (s) => s.replace("{ type: 'ins-j30', de: 30, a: 45 },", "{ type: 'ins-j30', de: 30, a: 9999 },")],
      ['désinscription non exigée (cycle)', 'cy', (s) => s.replace("'ins-j30': { k: 'n30', bouton: 'c.offres', action: 'abonnement', p2: 'n30.p2', pied: 'inscrit', desinscription: true ,", "'ins-j30': { k: 'n30', bouton: 'c.offres', action: 'abonnement', p2: 'n30.p2', pied: 'inscrit' ,")],
    ];
    const fics = [];
    try {
      let i = 0;
      for (const [nom, cible, muter] of mutations) {
        const base = cible === 'in' ? src : cyc;
        const s2 = muter(base);
        if (s2 === base) { console.error(`❌ mutation « ${nom} » : le texte visé n’existe plus`); rouge++; continue; }
        const id = `${process.pid}-${i++}`;
        let ficIn, ficCy;
        if (cible === 'in') { ficIn = path.join(RACINE, 'api/_lib', `.inscrits-mails-mutation-${id}.js`); fs.writeFileSync(ficIn, s2); fics.push(ficIn); }
        else {
          ficCy = path.join(RACINE, 'api/_lib', `.cycle-mails-mutation-${id}.js`); fs.writeFileSync(ficCy, s2); fics.push(ficCy);
          ficIn = path.join(RACINE, 'api/_lib', `.inscrits-mails-mutation-${id}.js`);
          fs.writeFileSync(ficIn, src.replace("from './cycle-mails.js'", `from './${path.basename(ficCy)}'`)); fics.push(ficIn);
        }
        const INm = await imp(ficIn);
        const n = (await controles(INm)).length;
        if (n) console.log(`✓ prouvé : « ${nom} » est vu (${n})`);
        else { console.error(`❌ mutation « ${nom} » passe inaperçue`); rouge++; }
      }
    } finally { for (const x of fics) { try { fs.unlinkSync(x); } catch (_) {} } }
  }
  if (rouge) { console.error(`❌ ${rouge} rouge(s)`); process.exit(1); }
  console.log('✅ audit-inscrits-mails : tout est vert');
})().catch((e) => { console.error('❌ ' + (e && e.stack || e)); process.exit(1); });
