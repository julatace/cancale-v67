// ════════════════════════════════════════════════════════════════════════════
//  « ARRIVE À » — LA DESTINATION D'UN ACHAT (19 déc.)
//  Julien : « sur tous les achats, je veux qu'on puisse voir où ça va aller, la
//  case comme dans Kops » ; « ça doit capter où ça va arriver, comme quand ça
//  capte le numéro de suivi : le point relais et le numéro de suivi, avec toutes
//  les informations ». Et : « ça me propose des points relais que je n'ai même
//  pas choisis ».
//  Une règle PURE (aucune lecture, aucune écriture), exécutée par
//  scripts/audit-destination-achat.cjs. Elle ne reçoit QUE ce qui est relié à
//  CET achat par SES identités (n° de transaction, n° de suivi, code de retrait) :
//   · `prevu`  — l'expédition de SA commande, lue par l'extension avec son n° de
//                suivi (`harvest_{uid}_suivi_{tx}` : relaisNom/Rue/Cp/Ville,
//                relaisPointId, relaisHoraires, relaisSorte, livraison) ;
//   · `arrive` — le lieu LU à l'arrivée (e-mail du transporteur du MÊME n°, ou la
//                conversation de SA commande) avec code, QR, date limite ;
//   · `outil`  — le lieu que Kops donne pour la MÊME transaction (s'il en donne).
//  Jamais : le point « habituel », la liste des points proches de Vinted, un point
//  d'un autre colis du même nom, un titre (§5). Rien ⇒ « Point pas encore connu »,
//  avec le SEUL geste qui peut le faire lire, et seulement si l'extension sait le
//  lire depuis cette page.
// ════════════════════════════════════════════════════════════════════════════

const txt = (v, max = 200) => (typeof v === 'string' || typeof v === 'number' ? String(v).replace(/\s+/g, ' ').trim().slice(0, max) : '');
const norm = (s) => txt(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const CONSIGNE = /\b(?:consigne|locker|lockers|casier|casiers|automate)\b/i;

// La sorte : celle LUE (extension, e-mail « consigne »), sinon celle que le NOM du point dit ; un point nommé sans
// sorte dite est un point relais (un commerce) — `sorteDite` dit si elle a été lue.
function sorteDe(lu, nom, consigne) {
  if (lu === 'consigne' || consigne === true) return { sorte: 'consigne', dite: true };
  if (lu === 'relais') return { sorte: 'relais', dite: true };
  if (CONSIGNE.test(String(nom || ''))) return { sorte: 'consigne', dite: true };
  return { sorte: 'relais', dite: false };
}
// Une adresse en morceaux à partir d'un texte « RUE, 35000 VILLE » (le format des e-mails) ; rien n'est inventé.
function morceaux(adresse) {
  const a = txt(adresse, 240);
  const m = /^(.*?)[,\s]+(\d{5})[,\s]+(.+)$/.exec(a);
  if (m) return { rue: m[1].replace(/[,\s]+$/, ''), cp: m[2], ville: m[3].trim() };
  return { rue: a, cp: '', ville: '' };
}

/**
 * @param {object} p
 * @param {object|null} p.prevu  { nom, rue, cp, ville, pointId, horaires, sorte, livraison, transporteur }
 * @param {object|null} p.arrive { nom, adresse, rue, cp, ville, pointId, horaires, consigne, transporteur, code, qr, limite }
 * @param {object|null} p.outil  { nom, adresse, transporteur }
 * @param {string} [p.transporteur] le transporteur de CET achat (déjà jugé par l'écran)
 * @returns {{connu:true, sorte:string, ...}|{connu:false, raison:string}}
 */
export function destinationAchat({ prevu = null, arrive = null, outil = null, transporteur = '' } = {}) {
  const tr = txt(transporteur, 60);
  // 1. Le lieu LU à l'arrivée (le vrai) ; 2. le point de SA commande ; 3. celui de l'outil pour la même transaction.
  const a = arrive && txt(arrive.nom || arrive.adresse) ? arrive : null;
  const v = prevu && txt(prevu.nom) && prevu.livraison !== 'domicile' ? prevu : null;
  const o = outil && txt(outil.nom || outil.adresse) ? outil : null;
  if (!a && !v && prevu && prevu.livraison === 'domicile') {
    return { connu: true, sorte: 'domicile', sorteDite: true, nom: '', rue: '', cp: '', ville: '', adresse: '', transporteur: txt(prevu.transporteur, 60) || tr,
      pointId: '', horaires: '', limite: '', code: '', qr: '', source: 'vinted', change: false };
  }
  const base = a || v || o;
  if (!base) return { connu: false, raison: 'pas-lu' };
  const src = base === a ? (arrive.source === 'conversation' ? 'conversation' : arrive.source === 'outil' ? 'outil' : 'email') : base === v ? 'vinted' : 'outil';
  const mc = base.rue || base.cp || base.ville ? { rue: txt(base.rue, 120), cp: /^\d{5}$/.test(txt(base.cp)) ? txt(base.cp) : '', ville: txt(base.ville, 60) } : morceaux(base.adresse);
  // Le MÊME point (même nom, même code postal quand les deux en ont un) complète ce qui manque ; un AUTRE point ne
  // complète rien (il est dit « changé » : Vinted ou le transporteur l'a déplacé).
  const meme = (x) => !!x && x !== base && norm(x.nom) && norm(x.nom) === norm(base.nom) && (!(x.cp && mc.cp) || txt(x.cp) === mc.cp);
  const autres = [a, v, o].filter((x) => x && x !== base);
  const comp = autres.filter(meme);
  const pris = (k) => txt(base[k], k === 'horaires' ? 300 : 60) || comp.map((x) => txt(x[k], k === 'horaires' ? 300 : 60)).find(Boolean) || '';
  const rue = mc.rue || comp.map((x) => txt(x.rue, 120)).find(Boolean) || '';
  const cp = mc.cp || comp.map((x) => (/^\d{5}$/.test(txt(x.cp)) ? txt(x.cp) : '')).find(Boolean) || '';
  const ville = mc.ville || comp.map((x) => txt(x.ville, 60)).find(Boolean) || '';
  const s = sorteDe(base.sorte || comp.map((x) => x.sorte).find(Boolean), base.nom, base.consigne === true || comp.some((x) => x.consigne === true));
  const change = !!(a && v && norm(a.nom) && norm(v.nom) && norm(a.nom) !== norm(v.nom));
  const avecCode = a || null;
  return {
    connu: true, sorte: s.sorte, sorteDite: s.dite,
    nom: txt(base.nom, 80), rue, cp, ville,
    adresse: [rue, [cp, ville].filter(Boolean).join(' ')].filter(Boolean).join(', '),
    transporteur: txt(base.transporteur, 60) || comp.map((x) => txt(x.transporteur, 60)).find(Boolean) || tr,
    pointId: pris('pointId'), horaires: pris('horaires'),
    limite: avecCode && /^\d{4}-\d{2}-\d{2}/.test(txt(avecCode.limite)) ? txt(avecCode.limite).slice(0, 10) : '',
    code: avecCode ? txt(avecCode.code, 24) : '', qr: avecCode && /^https:\/\//.test(txt(avecCode.qr, 600)) ? txt(avecCode.qr, 600) : '',
    source: src, change,
  };
}

// Le geste quand le point n'est pas connu : UN seul, et seulement si l'extension sait le lire depuis cette page.
//  · achat Vinted, extension à jour (`achatsdest`) : ouvrir SA commande sur vinted.fr (la page charge l'expédition,
//    l'extension la lit) — et sans rien ouvrir, l'extension la lit seule à la visite suivante ;
//  · achat Vinted, extension absente ou en retard : la mettre à jour (aucune page ne servirait) ;
//  · un autre site, un outil, un import : aucun geste (aucune page ne le donne à l'extension) — dit.
//  `lienExt` : le lien d'installation pour CE navigateur (vide ⇒ aucun bouton, la phrase seule).
export function gesteDestination({ site = 'vinted', ext = 'absente', lien = '', lienExt = '' } = {}) {
  if (site !== 'vinted') return { cle: 'aucun', raison: 'site' };
  if (ext !== 'ok') return { cle: 'extension', raison: ext === 'retard' ? 'retard' : 'absente', ...(typeof lienExt === 'string' && /^(\/|https:\/\/)/.test(lienExt) ? { url: lienExt } : {}) };
  if (lien && /^https:\/\/www\.vinted\.[a-z.]+\//.test(lien)) return { cle: 'vinted', url: lien, raison: 'page' };
  return { cle: 'attendre', raison: 'visite' };
}

// « Itinéraire » : vers l'adresse du point (jamais vers un domicile, jamais sans adresse) ; Plans sur Apple.
export function itineraireDestination(d, { apple = false } = {}) {
  if (!d || !d.connu || d.sorte === 'domicile' || !d.adresse) return '';
  const cible = [d.nom, d.adresse].filter(Boolean).join(', ');
  return apple ? `https://maps.apple.com/?daddr=${encodeURIComponent(cible)}` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cible)}`;
}
