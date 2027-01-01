// (31 déc., v19 — Julien : « ça doit être comme dans Vinted, on n'a jamais ça ») CE QUE LA RANGÉE DIT, plus jamais « pas encore lu » :
// le dernier message ; une offre en mots (de qui, combien, où elle en est) ; une étape de commande ; sinon l'article, comme la boîte de
// Vinted ; rien du tout quand on ne sait vraiment rien (la personne, la date et la photo suffisent). `etat` : 'lu' · 'article' · 'rien'.
const ETATS_OFFRE = { acceptee: 'msg.offre.acceptee', refusee: 'msg.offre.refusee', attente: 'msg.offre.attente' };
export function apercuDuFil(d, { offre = null, titre = '', t = (k) => k, montant = String } = {}) {
  const o = d && d.derniereOffre;
  if (o && !(offre && Number(offre.prix) === Number(o.montant))) {   // la même offre est déjà l'étiquette de la rangée : pas deux fois
    const etat = ETATS_OFFRE[o.etat] ? t(ETATS_OFFRE[o.etat]) : o.etat === 'terminee' ? t('msg.offre.terminee') : '';
    const qui = t(o.sens === 'recue' ? 'msg.offre.recue' : o.sens === 'envoyee' ? 'msg.offre.tienne' : 'verre2.msg.offreDe', { m: montant(o.montant) });
    return { etat: 'lu', genre: 'offre', texte: etat ? qui + ' · ' + etat : qui, toi: false };
  }
  if (d && d.apercu) return { etat: 'lu', genre: d.genre || '', texte: d.apercu, toi: d.deMoi === true };
  return titre ? { etat: 'article', texte: titre, toi: false } : { etat: 'rien', texte: '', toi: false };
}
