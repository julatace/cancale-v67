// Le reçu d'achat d'un achat lu sur VTools / Kops (7 déc., ext. 5.573) : la VRAIE fonction de l'app
// (`generateAchatJustificatif`, src/App.jsx), sur un achat INVENTÉ passé par les VRAIES règles (capte → e-mails reliés →
// commande). Le PDF est gardé (window.__pdf, base64) au lieu d'être téléchargé ; le banc le rend en image.
import { generateAchatJustificatif } from '../../src/App.jsx';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frOutils from '../../src/i18n/langues/fr/outils.js';
import { achatsDeLignesTiers } from '../../src/kopsCapte.js';
import { relierEmailsTiers, emailsPropres } from '../../src/achatsTiersEmails.js';
import { commandeDeRec } from '../../src/importAchatsCsv.js';

ajouterSourceApp(frOutils);
const blobs = [];
const orig = URL.createObjectURL.bind(URL);
URL.createObjectURL = (b) => { blobs.push(b); return orig(b); };
HTMLAnchorElement.prototype.click = function () {};
window.__recu = async (cas) => {
  const recs = achatsDeLignesTiers([{ id: 'harvest_0a1b2c3d-2222-4333-8444-955566667777_achats_tiers_t2', capturedAt: '2026-12-06T09:00:00Z', achats: cas.achats, comptes: {} }]);
  const rel = relierEmailsTiers(recs, emailsPropres(cas.emails));
  const r = rel.recs[cas.cle];
  const o = commandeDeRec(r);
  blobs.length = 0;
  await generateAchatJustificatif(o, { account: '', regime: 'micro' });
  const b = blobs[blobs.length - 1];
  const buf = new Uint8Array(await b.arrayBuffer());
  let s = ''; for (let i = 0; i < buf.length; i++) s += String.fromCharCode(buf[i]);
  return { b64: btoa(s), o: JSON.parse(JSON.stringify(o)), relies: rel.relies };
};
window.__pretRecu = true;
