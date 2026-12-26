// ── src/robotChangements.js — LE ROBOT NOMME CE QUI A CHANGÉ (20 déc. 2026, `robotdiff`) ─────────────────────────────────────
// Julien (20 déc.) : le robot ne dit plus des nombres (« Lu : 49 annonces »), il nomme CHAQUE changement en clair :
//   « 1 nouvelle vente : Nike Air Max 90, 45 € » · « 2 annonces passées en pause : Asics Gel-Kayano 14, Vans Old Skool »
//   « Offre reçue : 38 € sur New Balance 550 » · « Achat arrivé au point relais : Veste Nike · 38 »
// UNE règle pure, la même pour l'extension (recopiée dans background.js par scripts/recopier-gardes-extension.cjs) et pour
// l'app (« Maintenant », le journal du robot). Rien ici ne lit ni n'écrit.
// <robot-changements-regle>
//   · PAR IDENTITÉ seulement (id d'annonce, n° de transaction, conversation@offre) : jamais par titre ni ressemblance (§5).
//   · Les valeurs viennent de la LIGNE LUE (titre, prix, état, taille) ; titre inconnu ⇒ pas nommé (ni « — » ni « : »), jamais inventé.
//   · Un « nouveau » est celui que l'appelant a prouvé neuf (sa mémoire d'identités, née après le point de départ) ; un
//     changement d'état compare l'état RANGÉ de CETTE identité à celui qu'on vient de lire. Une identité absente d'une lecture
//     n'est JAMAIS « partie » (une absence ne prouve rien : page partielle, filtre, pause).
//   · Première lecture d'une identité (aucun état rangé) ⇒ aucun changement dit : c'est le point de départ.
//   · Plusieurs ⇒ groupés par sorte et par geste, 3 noms au plus puis « et N autres ».
//   · L'argent est en euros : un prix dans une autre devise n'est pas dit (« — » n'est pas mis à la place d'un montant).
//   · (26 déc., Julien : « il dit beaucoup de la merde ») LA PORTE DE LA PAROLE, mesurée sur ses vraies lectures :
//       – un état se compare par son ÉTAPE (`rcEtape`), jamais par ses mots : la même liste relue en anglais faisait dire
//         « 124 ventes mises à jour » alors que rien n'avait bougé ;
//       – une vente annulée ou remboursée n'est jamais « 1 nouvelle vente », un achat remboursé jamais « 1 nouvel achat » ;
//       – « nouveau » = né il y a moins de RC_NEUF_MS (48 h) : après 40 jours sans ouvrir le compte, il annonçait 62
//         « nouvelles ventes », presque toutes déjà terminées ;
//       – un état rangé il y a plus de RC_ETAT_FRAIS_MS (3 jours) devient un point de départ, en silence ;
//       – de ce qui change, il ne dit que ce qui compte : vendu, argent reçu, annulé, arrivé au point relais, offre reçue.
//         Le reste (prix, pause, colis en route…) reste lisible dans son journal, sans être dit (`rcAVoix`).
// </robot-changements-regle>

export const RC_SORTES = ['ventes', 'achats', 'annonces', 'offres', 'messages', 'aimes'];
// Les gestes, dans l'ordre où on les dit.
export const RC_GESTES = ['nouv', 'relais', 'finie', 'annulee', 'pause', 'ligne', 'reservee', 'prix', 'etat'];
export const RC_NOMS_MAX = 3;
export const RC_ETATS_MAX = 3000;          // identités gardées par sorte (les plus récentes)
const RC_GESTES_SORTE = {
  annonces: ['nouv', 'pause', 'ligne', 'reservee', 'prix'],
  ventes: ['nouv', 'finie', 'annulee', 'etat'],
  achats: ['nouv', 'relais', 'annulee', 'etat'],
  offres: ['nouv'],
  messages: ['nouv'],
  aimes: ['nouv'],
};
export const RC_NEUF_MS = 48 * 3600000;
export const RC_ETAT_FRAIS_MS = 3 * 86400000;
// L'ÉTAPE d'une commande, quel que soit la langue ou la tournure de son état. L'ordre compte : une commande « annulée et
// remboursée » n'est pas « terminée ». Un état que la règle ne connaît pas ⇒ null : rien n'est dit de lui.
const RC_ETAPES = [
  ['annulee', /annul|cancel|rembours|refund|reembols|rimbors|erstatt|storn|refus|[ée]chou|[ée]chec|fail|non r[ée]clam|retourn|returned/i],
  ['litige', /suspend|suspens|retour|return|litige|dispute|devoluci|reso\b|r[üu]cksend/i],
  ['finie', /finalis|termin|complet|abgeschlossen|\baccepted the item/i],
  ['relais', /^relais$|pr[êe]te? [àa] [êe]tre retir|ready (?:for|to) (?:be )?(?:pick|collect)/i],
  ['livree', /livr[ée]e|delivered|entregad|consegnat|zugestellt/i],
  ['envoyee', /exp[ée]di|shipped|on its way|enviad|spedit|versendet|achemin/i],
  ['payee', /bordereau|shipping label|paiement (?:a [ée]t[ée] )?valid|payment|etiqueta|etichetta|versandetikett|pago|pagament|zahlung/i],
];
export function rcEtape(etat) {
  const t = String(etat == null ? '' : etat).trim();
  if (!t) return null;
  for (const [k, re] of RC_ETAPES) if (re.test(t)) return k;
  return null;
}
// Né il y a moins de 48 h ? Sans date lisible ⇒ pas « nouveau » (« pas su » ne vaut pas « oui »).
export const rcRecent = (t, maintenant) => { const n = Number(t); return Number.isFinite(n) && n > 0 && maintenant - n < RC_NEUF_MS && n - maintenant < 3600000; };
// Une commande qui n'en est plus une (annulée, remboursée, litige) n'est jamais annoncée comme neuve.
export const rcVivante = (sorte, etat) => !((sorte === 'ventes' || sorte === 'achats') && ['annulee', 'litige'].includes(rcEtape(etat)));
// Ce que le robot dit À VOIX HAUTE ; le reste (prix, pause, étapes d'un colis…) est noté dans son journal, à sa demande.
const RC_VOIX = { ventes: ['nouv', 'finie', 'annulee'], achats: ['relais', 'annulee'], offres: ['nouv'], annonces: [], messages: [], aimes: ['nouv'] };
export const rcAVoix = (ph) => !!ph && (RC_VOIX[ph.s] || []).includes(ph.g);
const RE_ID = /^[\w:.@+-]{1,120}$/;
// Un texte de donnée (titre, taille, statut) remis propre : sans caractère de contrôle, espaces resserrés, borné.
export function rcTexteDonnee(x, max = 60) {
  if (x == null || typeof x === 'object') return null;
  const t = String(x).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!t) return null;
  return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t;
}
// Un montant en euros : `{ amount, currency_code }`, `"45.0"`, 45 ; une autre devise ⇒ null (jamais converti).
export function rcPrix(v) {
  if (v == null || v === '') return null;
  let a = v, dev = null;
  if (typeof v === 'object') { a = v.amount; dev = v.currency_code || v.currency || null; }
  if (dev != null && String(dev).toUpperCase() !== 'EUR') return null;
  const n = Number(String(a == null ? '' : a).replace(',', '.'));
  return Number.isFinite(n) && n >= 0 && n < 1e7 ? Math.round(n * 100) / 100 : null;
}
// Une ligne lue, normalisée : { id, m (titre), p (prix €), e (état : code ou statut lu), z (taille) }.
export function rcItem(x) {
  if (!x || typeof x !== 'object') return null;
  const id = String(x.id == null ? '' : x.id);
  if (!RE_ID.test(id)) return null;
  const i = x.i && typeof x.i === 'object' ? x.i : {};
  return { id, m: rcTexteDonnee(i.m), p: rcPrix(i.p), e: rcTexteDonnee(i.e, 40), z: rcTexteDonnee(i.z, 20) };
}
// L'état rangé d'une identité : [état, prix].
const lireRange = (avant, id) => { const v = avant && Object.prototype.hasOwnProperty.call(avant, id) ? avant[id] : undefined; return Array.isArray(v) ? { e: v[0] == null ? null : String(v[0]), p: typeof v[1] === 'number' ? v[1] : null } : null; };
// Compare une lecture à ce qui est rangé. `avant` : { id: [état, prix] } (null = rien de rangé pour cette sorte) ;
// `items` : les lignes lues ({ id, i: { m, p, e, z } }) ; `nouveaux` : les identités que l'appelant a prouvées neuves.
// Rend { ch: [{ g, id, m, p, z, e, a }], etat } — `etat` : ce qu'il faut ranger (fusionné, l'ancien gardé, borné).
export function rcComparer(sorte, avant, items, nouveaux) {
  const gestes = RC_GESTES_SORTE[sorte] || ['nouv'];
  const neufs = new Set((Array.isArray(nouveaux) ? nouveaux : nouveaux instanceof Set ? [...nouveaux] : []).map(String));
  const base = avant && typeof avant === 'object' && !Array.isArray(avant) ? avant : null;
  const etat = Object.assign({}, base || {});
  const ch = [];
  const vus = new Set();
  for (const brut of Array.isArray(items) ? items : []) {
    const it = rcItem(brut);
    if (!it || vus.has(it.id)) continue;
    vus.add(it.id);
    const r = lireRange(base, it.id);
    const ligne = { id: it.id, m: it.m, p: it.p, z: it.z, e: it.e };
    if (neufs.has(it.id) && gestes.includes('nouv')) { if (rcVivante(sorte, it.e)) ch.push(Object.assign({ g: 'nouv' }, ligne)); }
    else if (r) {
      const e0 = r.e, e1 = it.e;
      let g = null;
      if (sorte === 'annonces') {
        if (e1 === 'pause' && e0 && e0 !== 'pause') g = 'pause';
        else if (e1 === 'ligne' && e0 === 'pause') g = 'ligne';
        else if (e1 === 'reservee' && e0 && e0 !== 'reservee') g = 'reservee';
      } else if (sorte === 'achats') {
        // Deux ÉTAPES connues et différentes : la même étape dite autrement (langue, tournure) n'est pas un changement.
        const a = rcEtape(e0), b = rcEtape(e1);
        // « relais » est jugé par la règle AT_RELAY sur SON statut (le code `relais`) : l'étape d'avant n'a pas besoin d'être connue.
        if (e0 && b === 'relais' && a !== 'relais') g = 'relais';
        else if (a && b && a !== b) g = b === 'annulee' ? 'annulee' : 'etat';
      } else if (sorte === 'ventes') {
        const a = rcEtape(e0), b = rcEtape(e1);
        if (a && b && a !== b) g = b === 'finie' ? 'finie' : b === 'annulee' ? 'annulee' : 'etat';
      }
      if (g && gestes.includes(g)) ch.push(Object.assign({ g }, ligne));
      else if (gestes.includes('prix') && e0 === e1 && r.p != null && it.p != null && r.p !== it.p) ch.push(Object.assign({ g: 'prix', a: r.p }, ligne));
    }
    // L'état rangé : ce qu'on vient de lire ; un champ illisible garde l'ancien (« pas su » n'efface rien).
    const e = it.e != null ? it.e : (r ? r.e : null), p = it.p != null ? it.p : (r ? r.p : null);
    delete etat[it.id];
    etat[it.id] = [e, p];
  }
  const cles = Object.keys(etat);
  if (cles.length > RC_ETATS_MAX) for (const k of cles.slice(0, cles.length - RC_ETATS_MAX)) delete etat[k];
  return { ch, etat };
}
// Les changements groupés en phrases : [{ s, g, n, it: [≤ 3 lignes], r }] (r : combien ne sont pas nommés).
export function rcPhrases(sorte, ch, max = RC_NOMS_MAX) {
  if (!RC_SORTES.includes(sorte)) return [];
  const l = Array.isArray(ch) ? ch : [];
  const out = [];
  for (const g of RC_GESTES) {
    const lot = l.filter((x) => x && x.g === g);
    if (!lot.length) continue;
    const it = lot.slice(0, max).map((x) => {
      const o = {};
      const m = rcTexteDonnee(x.m); if (m) o.m = m;
      const p = rcPrix(x.p); if (p != null) o.p = p;
      const a = rcPrix(x.a); if (a != null) o.a = a;
      const z = rcTexteDonnee(x.z, 20); if (z) o.z = z;
      const e = rcTexteDonnee(x.e, 40); if (e && g === 'etat') o.e = e;
      return o;
    });
    out.push({ s: sorte, g, n: lot.length, it, r: Math.max(0, lot.length - it.length) });
  }
  return out;
}
// Une phrase relue (stockage, présence) remise en forme ; illisible ⇒ null (jamais une phrase inventée).
export function rcPhraseLue(ph) {
  if (!ph || typeof ph !== 'object' || !RC_SORTES.includes(ph.s) || !(RC_GESTES_SORTE[ph.s] || []).includes(ph.g)) return null;
  const n = Number(ph.n);
  if (!Number.isSafeInteger(n) || n < 1) return null;
  const it = (Array.isArray(ph.it) ? ph.it : []).slice(0, RC_NOMS_MAX).map((x) => {
    const o = {}; if (!x || typeof x !== 'object') return o;
    const m = rcTexteDonnee(x.m); if (m) o.m = m;
    const p = rcPrix(x.p); if (p != null) o.p = p;
    const a = rcPrix(x.a); if (a != null) o.a = a;
    const z = rcTexteDonnee(x.z, 20); if (z) o.z = z;
    const e = rcTexteDonnee(x.e, 40); if (e) o.e = e;
    return o;
  });
  if (!it.length) return null;
  const r = Math.max(0, Math.min(n - it.length, 99999));
  return { s: ph.s, g: ph.g, n: Math.min(n, 99999), it, r };
}
// Un montant dit comme un vendeur le dit : « 45 € », « 45,50 € ».
export function rcEuros(x, locale) {
  const n = Number(x);
  if (!Number.isFinite(n)) return '';
  try { return new Intl.NumberFormat(locale || 'fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(n); } catch (_) { return String(n) + ' €'; }
}
// UNE phrase en texte, dans la langue de celui qui parle : `traduire(cle, vars)` (l'app : tr ; l'extension : ses dictionnaires
// recopiés). Clé inconnue ⇒ '' (jamais une phrase inventée).
export function rcTexte(phrase, traduire, locale) {
  const ph = rcPhraseLue(phrase);
  if (!ph || typeof traduire !== 'function') return '';
  const tx = (k, v) => { const t = traduire('rj.' + k, v); return typeof t === 'string' && t && t !== 'rj.' + k ? t : ''; };
  const eur = (v) => rcEuros(v, locale);
  // (20 déc., revue du coordinateur) Titre inconnu ⇒ AUCUN tiret ni deux-points : ce qui est su sans le titre (le montant d'une
  // offre ou d'une vente, l'ancien et le nouveau prix, le nouvel état) est dit seul ; sinon l'article n'est pas nommé et compte
  // dans « et N autres » ; aucun nommé du tout ⇒ la phrase seule (« 1 annonce réservée »). Jamais un titre deviné.
  const libelle = (o) => {
    const m = o.m || '';
    if (ph.s === 'offres') return o.p != null ? (m ? tx('rc_offre_item', { p: eur(o.p), m }) : eur(o.p)) : m;
    if (ph.g === 'prix') return o.a != null && o.p != null ? (m ? tx('rc_prix_item', { m, a: eur(o.a), p: eur(o.p) }) : eur(o.a) + ' → ' + eur(o.p)) : m;
    if (ph.g === 'etat') return m ? (o.e ? m + ' (' + o.e + ')' : m) : (o.e || '');
    if (!m) return (ph.g === 'nouv' || ph.g === 'finie') && ph.s === 'ventes' && o.p != null ? eur(o.p) : '';
    if (ph.g === 'finie') return o.p != null ? m + ', ' + eur(o.p) : m;
    if (ph.s === 'achats') return o.z ? m + ' · ' + o.z : m;
    if (ph.g === 'nouv' && ph.s === 'ventes') return o.p != null ? m + ', ' + eur(o.p) : m;
    return m;
  };
  const cle = 'rc_' + ph.s + '_' + ph.g + (ph.n === 1 ? '_1' : '_n');
  const noms = ph.it.map(libelle).filter(Boolean);
  const reste = ph.r + (ph.it.length - noms.length);
  if (!noms.length) return rcSansNoms(tx(cle, { n: ph.n, x: RC_TROU }));
  // Les noms séparés par « , » ; un libellé qui porte déjà une virgule (« Nike, 45 € ») ⇒ séparés par « · ».
  let x = noms.join(noms.some((y) => y.includes(', ')) ? ' · ' : ', ');
  if (reste > 0) { const y = tx(reste === 1 ? 'rc_reste_1' : 'rc_reste', { x, n: reste }); if (!y) return ''; x = y; }
  return tx(cle, { n: ph.n, x });
}
// La phrase sans aucun nom : le modèle rendu avec un repère à la place de la liste, puis le repère ET les deux-points (ou
// l'espace) qui le précèdent retirés. Un modèle où le repère n'est pas à la fin ⇒ '' (jamais une phrase cassée).
const RC_TROU = '\u0000RC\u0000';
export function rcSansNoms(t) {
  if (typeof t !== 'string' || !t.endsWith(RC_TROU)) return '';
  const y = t.slice(0, -RC_TROU.length).replace(/[\s\u00a0\u202f]*[:：][\s\u00a0\u202f]*$/, '').replace(/[\s\u00a0\u202f]+$/, '');
  return y && !y.includes(RC_TROU) ? y : '';
}
