// api/_lib/gestes-auto-textes.js — (23 déc., ext. 5.791) « Ce que VRM a fait seul » : les règles PURES (quels gestes, le texte
// en cinq langues). La route : api/_lib/gestes-auto-notif.js ; la rédaction : sorte `gestesAuto` de api/_lib/notif-redaction.js.
export const SORTES_AUTO = ['offre_acceptee', 'offre_refusee', 'contre_offre', 'reponse'];
export const FRAIS_MS = 24 * 3600000;   // un geste de plus de 24 h n'est plus « à l'instant » : jamais dit en retard
const L = ['fr', 'en', 'es', 'it', 'de'];
const lg = (l) => (L.includes(l) ? l : 'fr');
const prixOk = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 && n < 1e6 ? n : null; };
const eur = (n, l) => { try { return n.toLocaleString({ fr: 'fr-FR', en: 'en-GB', es: 'es-ES', it: 'it-IT', de: 'de-DE' }[lg(l)], { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 }); } catch (_) { return `${n} €`; } };

// PUR. Les gestes faits SEULS, prouvés par le journal, pas encore dits, de moins de 24 h — du plus ancien au plus récent.
//   lignes : [{ id, e: [entrées] }] (journal_vrm_{uid}_*) ; dits : { clé: t } du mémo.
export const cleGeste = (uid, e) => `${uid}:${e.s}:${e.x || e.a || ''}:${e.t}`;
export function gestesNeufs({ uid, lignes, dits, maintenant = Date.now() }) {
  const u = String(uid || '');
  const vus = new Set(), out = [];
  for (const r of Array.isArray(lignes) ? lignes : []) {
    if (!r || !new RegExp(`^journal_vrm_${u}_[0-9a-f]{16}$`).test(String(r.id || ''))) continue;
    for (const e of Array.isArray(r.e) ? r.e : []) {
      if (!e || e.auto !== true || !SORTES_AUTO.includes(e.s)) continue;
      if (e.s === 'reponse' && /essai/.test(String(e.r || ''))) continue;   // un essai n'a rien envoyé chez Vinted
      const t = Number(e.t);
      if (!(t > maintenant - FRAIS_MS && t <= maintenant + 60000)) continue;
      const k = cleGeste(u, e);
      if (vus.has(k) || (dits && dits[k])) continue;
      vus.add(k); out.push({ ...e, k });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

const W = {
  fr: { acc: (p) => (p ? `Offre de ${p} acceptée` : 'Offre acceptée'), ref: (p) => (p ? `Offre de ${p} refusée` : 'Offre refusée'), sousSeuil: 'sous ton seuil de refus',
    contre: (v) => (v ? `Contre-offre à ${v} envoyée` : 'Contre-offre envoyée'), recue: (p) => `offre reçue : ${p}`, rep: 'Réponse envoyée seule', repOffre: (p) => `avec une offre à ${p}`,
    n: (k, toutes) => (toutes ? `${k} offres traitées` : `${k} gestes faits seul`), cAcc: (k) => `${k} acceptée${k > 1 ? 's' : ''}`, cRef: (k) => `${k} refusée${k > 1 ? 's' : ''}`,
    cContre: (k) => `${k} contre-offre${k > 1 ? 's' : ''}`, cRep: (k) => `${k} réponse${k > 1 ? 's' : ''}`, seul: 'par VRM, seul' },
  en: { acc: (p) => (p ? `${p} offer accepted` : 'Offer accepted'), ref: (p) => (p ? `${p} offer declined` : 'Offer declined'), sousSeuil: 'below your decline threshold',
    contre: (v) => (v ? `Counter-offer at ${v} sent` : 'Counter-offer sent'), recue: (p) => `offer received: ${p}`, rep: 'Reply sent automatically', repOffre: (p) => `with an offer at ${p}`,
    n: (k, toutes) => (toutes ? `${k} offers handled` : `${k} actions done for you`), cAcc: (k) => `${k} accepted`, cRef: (k) => `${k} declined`, cContre: (k) => `${k} counter-offer${k > 1 ? 's' : ''}`, cRep: (k) => `${k} repl${k > 1 ? 'ies' : 'y'}`, seul: 'by VRM, on its own' },
  es: { acc: (p) => (p ? `Oferta de ${p} aceptada` : 'Oferta aceptada'), ref: (p) => (p ? `Oferta de ${p} rechazada` : 'Oferta rechazada'), sousSeuil: 'bajo tu umbral de rechazo',
    contre: (v) => (v ? `Contraoferta de ${v} enviada` : 'Contraoferta enviada'), recue: (p) => `oferta recibida: ${p}`, rep: 'Respuesta enviada sola', repOffre: (p) => `con una oferta de ${p}`,
    n: (k, toutes) => (toutes ? `${k} ofertas gestionadas` : `${k} acciones hechas solas`), cAcc: (k) => `${k} aceptada${k > 1 ? 's' : ''}`, cRef: (k) => `${k} rechazada${k > 1 ? 's' : ''}`, cContre: (k) => `${k} contraoferta${k > 1 ? 's' : ''}`, cRep: (k) => `${k} respuesta${k > 1 ? 's' : ''}`, seul: 'por VRM, solo' },
  it: { acc: (p) => (p ? `Offerta di ${p} accettata` : 'Offerta accettata'), ref: (p) => (p ? `Offerta di ${p} rifiutata` : 'Offerta rifiutata'), sousSeuil: 'sotto la tua soglia di rifiuto',
    contre: (v) => (v ? `Controfferta a ${v} inviata` : 'Controfferta inviata'), recue: (p) => `offerta ricevuta: ${p}`, rep: 'Risposta inviata da sola', repOffre: (p) => `con un’offerta a ${p}`,
    n: (k, toutes) => (toutes ? `${k} offerte gestite` : `${k} azioni fatte da sole`), cAcc: (k) => `${k} accettat${k > 1 ? 'e' : 'a'}`, cRef: (k) => `${k} rifiutat${k > 1 ? 'e' : 'a'}`, cContre: (k) => `${k} controffert${k > 1 ? 'e' : 'a'}`, cRep: (k) => `${k} rispost${k > 1 ? 'e' : 'a'}`, seul: 'da VRM, da solo' },
  de: { acc: (p) => (p ? `Angebot über ${p} angenommen` : 'Angebot angenommen'), ref: (p) => (p ? `Angebot über ${p} abgelehnt` : 'Angebot abgelehnt'), sousSeuil: 'unter deiner Ablehnungsschwelle',
    contre: (v) => (v ? `Gegenangebot über ${v} gesendet` : 'Gegenangebot gesendet'), recue: (p) => `Angebot erhalten: ${p}`, rep: 'Antwort automatisch gesendet', repOffre: (p) => `mit Angebot über ${p}`,
    n: (k, toutes) => (toutes ? `${k} Angebote bearbeitet` : `${k} Aktionen erledigt`), cAcc: (k) => `${k} angenommen`, cRef: (k) => `${k} abgelehnt`, cContre: (k) => `${k} Gegenangebot${k > 1 ? 'e' : ''}`, cRep: (k) => `${k} Antwort${k > 1 ? 'en' : ''}`, seul: 'von VRM, allein' },
};

// PUR. Le texte d'un lot de gestes : `gestes` = [{ s, p, vers, titre }] (titre de l'article : lu, sinon absent).
export function redigerGestesAuto(d, langue = 'fr') {
  const g = (Array.isArray(d && d.gestes) ? d.gestes : []).filter((x) => x && SORTES_AUTO.includes(x.s));
  if (!g.length) return null;
  const l = lg(langue), T = W[l], sep = ' · ';
  const titreArt = (x) => (typeof x.titre === 'string' ? x.titre.replace(/\s+/g, ' ').trim().slice(0, 60) : '');
  if (g.length === 1) {
    const x = g[0], p = prixOk(x.p), v = prixOk(x.vers), a = titreArt(x);
    if (x.s === 'offre_acceptee') return { title: T.acc(p ? eur(p, l) : null), body: a || T.seul, ligne: a };
    if (x.s === 'offre_refusee') return { title: T.ref(p ? eur(p, l) : null), body: [T.sousSeuil, a].filter(Boolean).join(sep), ligne: a };
    if (x.s === 'contre_offre') return { title: T.contre(v ? eur(v, l) : null), body: [p ? T.recue(eur(p, l)) : null, a].filter(Boolean).join(sep) || T.seul, ligne: a };
    return { title: T.rep, body: [p ? T.repOffre(eur(p, l)) : null, a].filter(Boolean).join(sep) || T.seul, ligne: a };
  }
  const c = (s) => g.filter((x) => x.s === s).length;
  const toutes = !c('reponse');
  const parts = [c('offre_acceptee') ? T.cAcc(c('offre_acceptee')) : null, c('offre_refusee') ? T.cRef(c('offre_refusee')) : null, c('contre_offre') ? T.cContre(c('contre_offre')) : null, c('reponse') ? T.cRep(c('reponse')) : null].filter(Boolean);
  return { title: T.n(g.length, toutes), body: parts.join(', '), ligne: parts.join(', ') };
}

