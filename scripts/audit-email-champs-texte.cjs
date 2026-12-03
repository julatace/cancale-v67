// ⚠️ CONTRÔLE PERMANENT — UN E-MAIL AUX CHAMPS « PAS DU TEXTE » (2 déc., chasse aux bugs n°3).
//
// Mesuré : un collecteur qui envoie un sujet en NOMBRE, en TABLEAU ou en OBJET
// faisait lever la route (`subject.match` sur un nombre) ⇒ réponse 500, rejouée à
// l'infini pour un e-mail qui ne changera jamais, sans que personne soit prévenu.
// Règle (§5) : on ne jette aucun e-mail, une panne de rangement répond 503.
//   1. Chaque champ lu est du TEXTE (`normaliserEntrant`) : un tel e-mail est rangé
//      (200) et son corps brut CONSERVÉ (`email_inconnu_*`), jamais 500.
//   2. Une panne inattendue pendant le traitement répond 503 (le collecteur rejoue,
//      la série alerte le propriétaire), jamais 500 ni 200.
// EXÉCUTE la vraie route (§4.10) sur la fausse base de `_faux-inbound.cjs`.
'use strict';
const path = require('path');
const R = path.join(__dirname, '..');
const { fauxInbound } = require(path.join(__dirname, '_faux-inbound.cjs'));
let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log(`${c ? '✅' : '❌'} ${m}${d ? ' — ' + d : ''}`); };
const log = console.log; console.log = (...a) => { if (typeof a[0] === 'string' && /^\[email/.test(a[0])) return; log(...a); };

(async () => {
  const F = fauxInbound(R);
  const route = await F.charger();
  let n = 0;
  const appel = async (body) => {
    global.fetch = F.fauxFetch;
    const r = { code: null, corps: null };
    r.status = (c) => { r.code = c; return r; }; r.json = (o) => { r.corps = o; return r; }; r.setHeader = () => {}; r.end = () => r;
    try { await route.default({ method: 'POST', query: {}, headers: { 'x-vrm-email-key': 'cle-banc-inbound' }, body }, r); }
    catch (e) { r.code = 'LEVÉE'; r.corps = String(e && e.message); }
    return r;
  };
  const base = () => ({ to: 'boite@banc.test', messageId: `<champs-${++n}@banc.test>`, from: 'no-reply@vinted.fr', text: 'Bonjour' });

  const cas = [
    ['sujet en nombre', { subject: 42 }, '42'],
    ['sujet en tableau', { subject: ['Bonjour', 'à toi', 3] }, 'Bonjour à toi 3'],
    ['sujet en objet', { subject: { a: 1 } }, ''],
    ['sujet booléen', { subject: true }, 'true'],
    ['expéditeur en objet', { subject: 'Salut', from: { address: 'x@y.test' } }, 'Salut'],
    ['html en nombre', { subject: 'Salut', html: 7 }, 'Salut'],
    ['pièce jointe nulle', { subject: 'Salut', attachments: [null, 3, { filename: 9, content: 1 }] }, 'Salut'],
  ];
  for (const [nom, extra, sujetAttendu] of cas) {
    F.vider();
    const r = await appel({ ...base(), ...extra });
    const gardes = F.ids(/^email_inconnu_/);
    dit(r.code === 200 && r.corps && r.corps.ok === true, `${nom} : rangé (200), jamais 500`, `code ${r.code} ${JSON.stringify(r.corps).slice(0, 80)}`);
    dit(gardes.length === 1, `${nom} : le corps reçu est conservé (email_inconnu)`, `${gardes.length} ligne(s)`);
    dit(r.corps && r.corps.subject === sujetAttendu, `${nom} : sujet lu comme texte « ${sujetAttendu} »`, JSON.stringify(r.corps && r.corps.subject));
  }

  // Postmark : `Attachments` qui n'est pas un tableau.
  F.vider();
  const pm = await appel({ To: 'boite@banc.test', From: 'no-reply@vinted.fr', Subject: 12, TextBody: 'x', Attachments: { a: 1 }, Headers: [{ Name: 'Message-ID', Value: '<pm-1@banc.test>' }] });
  dit(pm.code === 200, 'Postmark, sujet en nombre et pièces jointes pas en tableau : rangé (200)', `code ${pm.code}`);

  // Une panne INATTENDUE au milieu du traitement : 503 (rejoué + alerte), jamais 500.
  F.vider();
  let acces = 0;
  const piege = base(); piege.subject = 'Hello';
  Object.defineProperty(piege, 'sourceDate', { enumerable: false, get() { if (++acces > 1) throw new Error('panne simulée'); return undefined; } });
  const p = await appel(piege);
  dit(acces > 1, 'la panne simulée a bien eu lieu pendant le traitement', `${acces} accès`);
  dit(p.code === 503, 'panne inattendue : 503 (le collecteur rejoue), jamais 500 ni 200', `code ${p.code}`);
  const suivi = F.ids(/^email_reception_/).map((l) => l.data)[0];
  dit(suivi && suivi.etat === 'erreur', 'le suivi de réception dit « erreur » (rien de faussement rangé)', JSON.stringify(suivi && suivi.etat));

  console.log = log;
  console.log(ko ? `\n❌ ${ko} échec(s)` : '\n✅ audit-email-champs-texte : tout est bon');
  process.exit(ko ? 1 : 0);
})();
