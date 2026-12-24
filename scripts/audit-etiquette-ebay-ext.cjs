// ════════════════════════════════════════════════════════════════════════════
//  AUDIT : L'ÉTIQUETTE eBAY CÔTÉ EXTENSION (ext. 5.538 `etiquetteebay`, 4 déc., chantier F3 `bordereau-ebay`)
//         node scripts/audit-etiquette-ebay-ext.cjs [--mutations]
//  §2.8 (« pour ebay on est d'accord c'est l'acheteur qui paye le bordereau ») : VRM RÉCUPÈRE une étiquette existante,
//  il n'en ACHÈTE jamais. EXÉCUTE le vrai background.js (scripts/_fond-vm.cjs) et le vrai ebay-etiquette.js (dans un vm) :
//    X1  la garde d'adresse (en dur) : un achat (Logistics, checkout, paiement, PayPal…), hors eBay, http ⇒ refusé ;
//        une adresse eBay https de lecture ⇒ permise ;
//    X2  le jugement de la page : captcha, connexion, ACHAT, commande pas montrée, compte pas le bon ⇒ refus nommé ;
//    X3  la commande : n° mal formé ⇒ rien ; étiquette DÉJÀ rangée (e-mail OU extension) ⇒ « deja », aucun onglet ouvert ;
//        lecture de la base ratée ⇒ refus (rien ne part) ; 6 par heure ⇒ plafond ; pause captcha ⇒ refus ;
//    X4  la garde d'achat de la PAGE (ebay-etiquette.js) : un bouton « Acheter une étiquette », un prix sur un bouton,
//        « montant à payer », un champ de carte, un cadre de paiement ⇒ achat ; le lien « Imprimer l'étiquette » ⇒ rien.
//  `--mutations` réaffaiblit chaque garde dans une copie : chacune doit rendre ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), vm = require('vm');
const { faireFond } = require('./_fond-vm.cjs');
const EXT = path.join(__dirname, '..', 'vinted-sync-extension');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('OK  ' + m); } else { ko++; console.log('KO  ' + m + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 300) : '')); } return c; };
const PDF = Buffer.from('%PDF-1.4\n%%EOF\n').toString('base64');
const O = '12-34567-89001';

function pageDe(src) {
  const ctx = { console, URL, setTimeout, clearTimeout, setInterval, clearInterval };
  ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(src, ctx, { filename: 'ebay-etiquette.js' });
  return ctx.__vrmEbayEtiquette;
}

async function juger({ bg, page }) {
  const F = () => faireFond({ src: bg, lignes: {} });
  // X1
  { const { ctx } = F();
    const non = ['https://api.ebay.com/sell/logistics/v1_beta/shipping_quote', 'https://www.ebay.fr/ship/label/purchase?orderId=' + O, 'https://www.ebay.fr/checkout/x',
      'https://www.paypal.com/pay', 'http://www.ebay.fr/ship/label/print.pdf', 'https://evil.example.com/label.pdf', 'https://www.ebay.fr/x?action=buy'];
    const bad = non.filter((u) => ctx.etiqEbayUrlPermise(u));
    dit(bad.length === 0, 'X1 achat, paiement, hors eBay, http : refusés par la garde d’adresse', bad);
    dit(ctx.etiqEbayUrlPermise('https://www.ebay.fr/ship/label/print?orderId=' + O + '&format=pdf') === true, 'X1 une adresse eBay https de lecture : permise');
  }
  // X2
  { const { ctx } = F(); const J = (lu, a) => ctx.jugerPageEtiqEbay(lu, a);
    const base = { ok: true, commandeVue: true, pseudoVu: true };
    dit(J({ ...base, achat: 'bouton-mot' }) === 'achat', 'X2 page d’achat ⇒ « achat »');
    dit(J({ ...base, captcha: true }) === 'captcha' && J({ ...base, connexion: true }) === 'connexion', 'X2 captcha, connexion ⇒ nommés');
    dit(J({ ...base, commandeVue: false }) === 'commande', 'X2 la page ne montre pas CETTE commande ⇒ refus');
    dit(J({ ...base, pseudoVu: false }, { pseudoVisible: true }) === 'compte', 'X2 le pseudo attendu absent ⇒ « pas le bon compte »');
    dit(J(base, { pseudoVisible: true }) === '' && J(null) === 'page-muette', 'X2 page saine ⇒ lisible ; page muette ⇒ refus');
  }
  // X3
  const cmd = async (o, opts = {}) => { const f = faireFond({ src: bg, lignes: opts.lignes || {}, store: opts.store || {}, lectureKO: opts.lectureKO || (() => false) });
    const r = await f.ctx.etiquetteEbayCommande(Object.assign({ cmd: 'etiquetteEbay', domaine: 'www.ebay.fr' }, o)); await new Promise((s) => setTimeout(s, 30));
    return { r, crees: f.j.ongletsCrees || [] }; };
  let x = await cmd({ orderId: 'E-1' });
  dit(x.r.accepte === false && x.crees.length === 0, 'X3 n° mal formé ⇒ refus, aucun onglet', x.r);
  x = await cmd({ orderId: O }, { lignes: { ['email_bordebay_' + O]: { pdfB64: PDF } } });
  dit(x.r.etape === 'deja' && x.crees.length === 0, 'X3 étiquette déjà reçue par e-mail ⇒ « deja », aucun onglet', x);
  x = await cmd({ orderId: O }, { lignes: { ['ebay_label_' + O]: { pdfB64: PDF } } });
  dit(x.r.etape === 'deja' && x.crees.length === 0, 'X3 étiquette déjà rangée par l’extension ⇒ « deja », aucun onglet', x);
  x = await cmd({ orderId: O }, { lectureKO: (u) => /email_bordebay_|ebay_label_/.test(decodeURIComponent(u)) });
  dit(x.r.accepte === false && x.r.code === 'lecture' && x.crees.length === 0, 'X3 lecture ratée ⇒ rien ne part', x.r);
  const t = Date.now();
  x = await cmd({ orderId: O }, { store: { vrmEtiqEbay: { heure: [t - 1000, t - 2000, t - 3000, t - 4000, t - 5000, t - 6000] } } });
  dit(x.r.accepte === false && x.r.code === 'plafond' && x.crees.length === 0, 'X3 six par heure ⇒ plafond', x.r);
  x = await cmd({ orderId: O }, { store: { vrmEtiqEbay: { pause: t + 600000 } } });
  dit(x.r.accepte === false && x.r.code === 'captcha' && x.crees.length === 0, 'X3 pause captcha ⇒ refus', x.r);
  // (24 déc., 5.800 `ebaypays`) eBay.de, .it, .es sont pris en charge ; eBay.co.uk (autre monnaie) ne l'est pas.
  x = await cmd({ orderId: O, domaine: 'www.ebay.co.uk' });
  dit(x.r.accepte === false && x.crees.length === 0, 'X3 site eBay non pris en charge (eBay.co.uk) ⇒ refus', x.r);
  x = await cmd({ orderId: O });
  dit(x.r.accepte === true && x.crees.length === 1 && /\/ship\/single\/12-34567-89001$/.test(x.crees[0].url), 'X3 sinon : la page d’expédition de CETTE commande s’ouvre (une fois)', x);
  // X4
  const P = pageDe(page);
  const pg = (o) => Object.assign({ url: 'https://www.ebay.fr/ship/single/' + O, controles: [], champsPaiement: 0, cadresPaiement: 0, texte: 'Commande ' + O }, o);
  dit(P.estAchatEtiquette(pg({ controles: [{ texte: 'Acheter une étiquette' }] })) !== '', 'X4 bouton « Acheter une étiquette » ⇒ achat');
  dit(P.estAchatEtiquette(pg({ controles: [{ texte: 'Étiquette 6,50 €' }] })) !== '', 'X4 un prix sur un bouton ⇒ achat');
  dit(P.estAchatEtiquette(pg({ texte: 'Montant à payer : 6,50 €' })) !== '', 'X4 « montant à payer » ⇒ achat');
  dit(P.estAchatEtiquette(pg({ champsPaiement: 1 })) !== '' && P.estAchatEtiquette(pg({ cadresPaiement: 1 })) !== '', 'X4 champ de carte, cadre de paiement ⇒ achat');
  dit(P.estAchatEtiquette(pg({ controles: [{ texte: 'Purchase label' }] })) !== '' && P.estAchatEtiquette(pg({ controles: [{ texte: 'Etikett kaufen' }] })) !== '', 'X4 en anglais, en allemand ⇒ achat');
  dit(P.estAchatEtiquette(pg({ controles: [{ texte: 'Imprimer l’étiquette', href: 'https://www.ebay.fr/ship/label/print?orderId=' + O }] })) === '', 'X4 le lien « Imprimer l’étiquette » ⇒ pas un achat');
}

const MUTATIONS = [
  ['background.js', '/\\/checkout/i, /\\/pay(?:ment)?s?\\b/i,', ''],
  ['background.js', "if (lu.achat) return 'achat';", ''],
  ["background.js", "if (lignes.some((l) => l && l.pdf) || (e.faits && e.faits[orderId]))", 'if (false)'],
  ['background.js', "if (lignes === null) return { accepte: false, code: 'lecture'", "if (false) return { accepte: false, code: 'lecture'"],
  ['background.js', 'if (heure.length >= ETIQ_EBAY_PAR_HEURE)', 'if (false)'],
  ['ebay-etiquette.js', "acheter|achetez|achat|achats|", ''],
  ['ebay-etiquette.js', "if (Number(p.champsPaiement) > 0) return 'formulaire-paiement';", ''],
];

(async () => {
  const lire = (f) => fs.readFileSync(path.join(EXT, f), 'utf8');
  const bgPath = path.join(EXT, 'background.js');
  await juger({ bg: bgPath, page: lire('ebay-etiquette.js') });
  if (process.argv.includes('--mutations')) {
    for (const [f, a, b] of MUTATIONS) {
      const s = lire(f);
      if (!s.includes(a)) { dit(false, `M mutation introuvable : ${a}`); continue; }
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-etqx-'));
      const bg = path.join(d, 'background.js');
      fs.writeFileSync(bg, f === 'background.js' ? s.replace(a, b) : lire('background.js'));
      const page = f === 'ebay-etiquette.js' ? s.replace(a, b) : lire('ebay-etiquette.js');
      const avant = ko, okAvant = ok, log = console.log; console.log = () => {};
      try { await juger({ bg, page }); } catch (_) { ko++; }
      console.log = log;
      const rouges = ko - avant; ok = okAvant; ko = avant;
      dit(rouges > 0, `M ${f} « ${a.slice(0, 50)} » ⇒ ROUGE — ${rouges} contrôle(s) rouge(s)`);
      fs.rmSync(d, { recursive: true, force: true });
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-etiquette-ebay-ext : ${ok}/${ok + ko} verts`);
  process.exit(ko ? 1 : 0);
})();
