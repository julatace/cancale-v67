// ════════════════════════════════════════════════════════════════════════════
//  LE TUTO « RELIER MA BOÎTE » (13 déc., lot tuto-boite) — les parties pures
//   src/tutoBoite.js : les chapitres (les MÊMES étapes que le parcours), le texte à dire, la frappe, les temps ;
//   src/voixOff.js   : jamais une voix « compacte » (robotique), la langue de VRM, la région exacte d'abord.
// ════════════════════════════════════════════════════════════════════════════
import test from 'node:test';
import assert from 'node:assert/strict';
import { chapitresTuto, texteAParler, dureeChapitre, frappe, tempsDe, TEMPS, MOTS_EN_PLUS, ANIMATION_MS } from '../../src/tutoBoite.js';
import { ETAPES_MESSAGERIE, filDuParcours } from '../../src/relierMaBoite.js';
import { meilleureVoix, noteVoix } from '../../src/voixOff.js';

test('les chapitres suivent le parcours : idée, adresse, LES étapes de la messagerie, essai, fin', () => {
  for (const m of Object.keys(ETAPES_MESSAGERIE)) {
    const c = chapitresTuto(m);
    assert.deepEqual(c.map((x) => x.k), ['idee', 'adresse', ...ETAPES_MESSAGERIE[m].map(() => 'etape'), 'essai', 'fin'], m);
    // Les ids des étapes sont ceux du parcours (ouvrir le tuto depuis une étape part de CETTE étape).
    const ids = filDuParcours(m).filter((x) => x.k === 'messagerie-etape').map((x) => x.id);
    assert.deepEqual(c.filter((x) => x.k === 'etape').map((x) => x.id), ids, m);
    assert.deepEqual(c.filter((x) => x.k === 'etape').map((x) => x.cle), ETAPES_MESSAGERIE[m].map((e) => e.cle), m);
  }
  assert.equal(chapitresTuto('').filter((x) => x.k === 'etape')[0].id, 'inconnue.1');
  assert.equal(chapitresTuto('autre').filter((x) => x.k === 'etape')[0].id, 'inconnue.1');
});

test('iCloud fait aussi suivre les transporteurs et les autres sites', () => {
  const e = ETAPES_MESSAGERIE.icloud;
  assert.equal(e[e.length - 1].geste, 'mots');
  assert.deepEqual([...MOTS_EN_PLUS], ['mondialrelay', 'chronopost', 'relaiscolis', 'leboncoin', 'ebay', 'vestiairecollective', 'colissimo', 'laposte.fr', 'dpd', 'gls-', 'ups.com']);
  // « vinted » couvre Vinted Go (vintedgo.com) : pas de mot en double.
  assert.ok(!MOTS_EN_PLUS.includes('vintedgo') && 'noreply@vintedgo.com'.includes('vinted'));
});

test('la voix ne dit ni « ⚙ » ni « → » ni guillemets : des mots', () => {
  const t = texteAParler('Ouvre le transfert. Sur un ordinateur : ⚙︎ → Voir tous les paramètres → « Transfert et POP/IMAP ».', { roue: 'la roue dentée', puis: 'puis' });
  assert.equal(t, 'Ouvre le transfert. Sur un ordinateur: la roue dentée puis Voir tous les paramètres puis Transfert et POP/IMAP.');
  assert.ok(!/[⚙︎→«»]/.test(t));
  assert.equal(texteAParler('Une phrase simple.'), 'Une phrase simple.');   // rien d'inventé
  assert.equal(texteAParler('Mail Orange → ⚙ → Préférences', { roue: 'la roue', puis: 'puis' }), 'Mail Orange puis la roue puis Préférences');
});

test('sans voix, un chapitre dure le temps de lire, jamais moins que l’animation, jamais plus de 12 s', () => {
  assert.ok(dureeChapitre('') >= ANIMATION_MS + 1400);
  assert.ok(dureeChapitre('x'.repeat(80)) > dureeChapitre('x'.repeat(20)));
  assert.equal(dureeChapitre('x'.repeat(2000)), 12000);
});

test('la frappe et les temps de la scène ; mouvement réduit : tout posé', () => {
  assert.equal(frappe('vinted', 0), '');
  assert.equal(frappe('vinted', TEMPS.effet + 45 * 3 + 1), 'vin');
  assert.equal(frappe('vinted', 99999), 'vinted');
  assert.equal(frappe('vinted', 0, true), 'vinted');
  assert.equal(tempsDe(0), 'debut');
  assert.equal(tempsDe(TEMPS.glisse), 'glisse');
  assert.equal(tempsDe(TEMPS.touche), 'touche');
  assert.equal(tempsDe(TEMPS.effet), 'effet');
  assert.equal(tempsDe(0, true), 'effet');
});

test('la voix : jamais la compacte, la langue de VRM, la région exacte d’abord', () => {
  const V = [
    { name: 'Thomas', voiceURI: 'com.apple.compact.Thomas', lang: 'fr-FR' },
    { name: 'Google français', voiceURI: 'Google français', lang: 'fr-FR' },
    { name: 'Microsoft Antoine Online (Natural) - French (Canada)', voiceURI: 'x', lang: 'fr-CA' },
    { name: 'Microsoft Denise Online (Natural) - French (France)', voiceURI: 'y', lang: 'fr-FR' },
    { name: 'Google UK English Female', voiceURI: 'z', lang: 'en-GB' },
  ];
  assert.equal(meilleureVoix(V, 'fr-FR').name, 'Microsoft Denise Online (Natural) - French (France)');
  assert.equal(meilleureVoix(V, 'en-GB').name, 'Google UK English Female');
  assert.equal(meilleureVoix(V, 'de-DE'), null);                       // aucune voix allemande ⇒ pas de voix
  assert.equal(meilleureVoix([V[0]], 'fr-FR'), null);                   // seulement la compacte ⇒ pas de voix
  assert.equal(noteVoix(V[0]), 0);
  assert.equal(meilleureVoix([{ name: 'Anna (Enhanced)', voiceURI: 'a', lang: 'de_DE' }], 'de-DE').name, 'Anna (Enhanced)');
});
