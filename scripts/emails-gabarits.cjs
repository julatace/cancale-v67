#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  LES GABARITS DE L'IA DE SECOURS ⇒ UNE PROPOSITION DE RÈGLE (22 déc. 2026, lot emails-ia)
// ════════════════════════════════════════════════════════════════════════════
// La lecture de secours (api/_lib/email-ia-secours.js) consigne, pour chaque e-mail que les règles n'ont pas su lire, un
// GABARIT anonymisé : le texte où chaque valeur trouvée est remplacée par son jeton (⟨CODE⟩, ⟨SUIVI⟩, ⟨LIEU⟩, ⟨LIMITE⟩,
// ⟨TRANSACTION⟩, ⟨MONTANT⟩) et le reste par ⟨NUM⟩, ⟨DATE⟩, ⟨NOM⟩, ⟨RUE⟩, ⟨CP_VILLE⟩…
// Ce script lit ces gabarits et PROPOSE, pour chacun, une règle : le sujet en expression régulière et, pour chaque champ
// que l'IA a trouvé, l'expression qui le lit à partir des mots qui le précèdent dans le gabarit. Il N'ÉCRIT RIEN : ni dans
// le code, ni en base. Une session relit la proposition, l'ajoute à api/email-inbound.js avec un e-mail INVENTÉ de la même
// forme dans un audit, puis pose `regle: true` sur le gabarit (l'IA n'est plus appelée pour lui). L'IA ne modifie jamais
// une règle.
//
// Usage :
//   node scripts/emails-gabarits.cjs export.json         un export de la ligne `email_ia_gabarits` ({ gabarits } ou { data: { gabarits } })
//   node scripts/emails-gabarits.cjs --base              la lit en base (LECTURE SEULE, SUPABASE_URL + SUPABASE_SERVICE_KEY)
//   options : --min N (au moins N fois, défaut 1), --json (sortie machine)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs');

const JETONS = { code: 'CODE', suivi: 'SUIVI', lieu: 'LIEU', limite: 'LIMITE', transaction: 'TRANSACTION', montant: 'MONTANT' };
// La forme qu'une règle capture pour chaque champ (les mêmes bornes que la garde de l'IA).
const FORME = {
  code: '([A-Z0-9-]{3,14})',
  suivi: '([A-Z0-9]{8,30})',
  transaction: '(\\d{6,20})',
  montant: '(\\d{1,6}(?:[.,]\\d{1,2})?)\\s?(?:€|EUR)',
  limite: '(\\d{1,2}[/.]\\d{1,2}(?:[/.]\\d{2,4})?|\\d{1,2}(?:er)?\\s+[a-zéû]+\\.?(?:\\s+\\d{4})?)',
  lieu: '([^\\n]{4,120})',
};
const echap = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Un bout de gabarit ⇒ une expression : les jetons génériques deviennent des jokers bornés, le reste est littéral (espaces souples).
function enRegex(bout) {
  return bout.split(/(⟨[A-Z_]+⟩)/).map((p) => {
    if (p === '⟨NUM⟩') return '[A-Z0-9]+';
    if (p === '⟨DATE⟩') return '[^\\n]{1,20}';
    if (p === '⟨HEURE⟩') return '\\d{1,2}\\s?[h:]\\s?\\d{2}';
    if (/^⟨[A-Z_]+⟩$/.test(p)) return '[^\\n]{1,80}';
    return echap(p).replace(/\s+/g, '\\s+');
  }).join('');
}
// Les mots juste avant le jeton du champ (jusqu'à 40 caractères, sans traverser un autre jeton) : l'ancre de la règle.
function ancreAvant(gabarit, jeton) {
  const i = gabarit.indexOf(`⟨${jeton}⟩`);
  if (i < 0) return null;
  let avant = gabarit.slice(Math.max(0, i - 40), i);
  const k = avant.lastIndexOf('⟩'); if (k >= 0) avant = avant.slice(k + 1);
  avant = avant.replace(/^[^A-Za-zÀ-ÿ]+/, '');
  return avant.trim().length >= 3 ? avant : null;
}
function proposer(g) {
  const champs = [];
  for (const k of Object.keys(JETONS)) {
    if (!(g.trouves && Number(g.trouves[k]) > 0)) continue;
    const a = ancreAvant(String(g.gabarit || ''), JETONS[k]);
    champs.push(a ? { champ: k, ancre: a.trim(), regex: `/${enRegex(a).replace(/\\s\+$/, '')}\\s*${FORME[k]}/i` } : { champ: k, ancre: null, regex: null, note: 'aucune ancre sûre : relire le gabarit à la main' });
  }
  const sujet = String(g.sujet || '').trim();
  return { cle: g.cle, n: g.n, domaine: g.domaine, sujet, sujetRegex: sujet ? `/^${enRegex(sujet)}$/i` : null, manquants: g.manquants || [], champs, jamaisTrouve: (g.manquants || []).filter((k) => !(g.trouves && Number(g.trouves[k]) > 0)) };
}

async function lireBase() {
  const url = process.env.SUPABASE_URL, cle = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !cle) throw new Error('SUPABASE_URL et SUPABASE_SERVICE_KEY requis pour --base (lecture seule)');
  const r = await fetch(`${url}/rest/v1/app_data?owner=eq.00000000-0000-0000-0000-000000000000&id=eq.email_ia_gabarits&select=data&limit=1`, { headers: { apikey: cle, Authorization: `Bearer ${cle}` } });
  if (!r.ok) throw new Error(`base : HTTP ${r.status}`);
  const j = await r.json();
  return (j[0] && j[0].data) || {};
}

if (require.main === module) (async () => {
  const args = process.argv.slice(2);
  const min = Number((args[args.indexOf('--min') + 1] || '').trim()) || 1;
  let d;
  if (args.includes('--base')) d = await lireBase();
  else {
    const f = args.find((a) => !a.startsWith('--') && a !== String(min));
    if (!f) { console.error('usage : node scripts/emails-gabarits.cjs export.json | --base [--min N] [--json]'); process.exit(2); }
    d = JSON.parse(fs.readFileSync(f, 'utf8'));
  }
  const gab = (d && d.gabarits) || (d && d.data && d.data.gabarits) || {};
  const liste = Object.entries(gab).map(([cle, x]) => ({ cle, ...x })).filter((x) => !x.regle && (Number(x.n) || 0) >= min)
    .sort((a, b) => (Number(b.n) || 0) - (Number(a.n) || 0));
  const props = liste.map(proposer);
  if (args.includes('--json')) { console.log(JSON.stringify(props, null, 2)); return; }
  if (!props.length) { console.log('Aucun gabarit à apprendre : les règles lisent tout.'); return; }
  for (const p of props) {
    console.log(`\n── ${p.domaine} · « ${p.sujet} » · ${p.n} fois (clé ${p.cle})`);
    console.log(`   sujet  : ${p.sujetRegex || '—'}`);
    for (const c of p.champs) console.log(`   ${c.champ.padEnd(11)}: ${c.regex || '— ' + c.note}${c.ancre ? `   (après « ${c.ancre} »)` : ''}`);
    if (p.jamaisTrouve.length) console.log(`   jamais trouvé par l'IA : ${p.jamaisTrouve.join(', ')} (l'e-mail ne l'écrit peut-être pas)`);
  }
  console.log('\nÀ relire, puis : ajouter la règle dans api/email-inbound.js, un e-mail INVENTÉ de la même forme dans un audit, et `regle: true` sur le gabarit.');
})().catch((e) => { console.error(String(e && e.message || e)); process.exit(1); });

module.exports = { proposer, enRegex, ancreAvant };
