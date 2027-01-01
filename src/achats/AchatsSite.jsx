// ── src/achats/AchatsSite.jsx — LES ACHATS D'UN SITE (Leboncoin, Vestiaire) DANS LA DISPOSITION DES ACHATS VINTED ───────
// (20 nov., « même squelette » — Julien : « pour toutes les plateformes tout doit être parfait ») Sous « À régler » et « À
// retirer » de l'onglet Achats : UN groupe « En route » puis « Reçus » (puis « Annulés »), des rangées natives (vignette,
// titre sur 2 lignes, état · date, prix à droite) ; et UN état vide, le même pour chaque site (« pas encore lus » + le geste,
// ou « aucun achat en route » + la lecture). Mêmes lectures, mêmes règles qu'avant (`lbcFinalisee`, `lbcAnnulee`,
// `lbcExpediee`, `vc_achats` lu par l'app) : seule la disposition change. Chargé avec l'écran (budget de démarrage).
import React from 'react';
import { tr } from '../i18n/index.js';
import { localeCourante } from '../i18n/index.js';
import { Groupe, Rangee, Vignette } from '../natif/index.js';
import { nomPlateforme, identiteCompteVente, nomCompteVente } from '../plateformes.js';
import { useChoixAchats, voitCompte } from './FiltreAchats.jsx';
import { photoArticle } from '../photosArticles.js';
import { ordreRecent, quandLeboncoin, quandVestiaire } from '../ordreRecent.js';
import { STYLE_FLOU } from '../flouCompte.js';
import { publierAchatsSite } from './nombresAchatsSites.js';
import { publierTuilesSite } from './tuilesAchatsSites.js';
import { useVueAchatsVitrine } from './vitrineRetraits.js';
import { motifDuMot, MOTIFS_RETOUR } from '../ventesAnnulees.js';
import { annuleAchatVc } from '../achatsAutresRelier.js';   // (29 déc., revue vinted-achats n° 4) une règle d'annulation Vestiaire
import { Icon, ilYaCourt, fmt, lbcEuro, lbcAnnulee, lbcFinalisee, lbcExpediee, dateCourteVc } from '../App.jsx';

// (11 déc.) La page « Mes achats » de Vestiaire (`ots/orders`) dit un CODE (« COMPLETED », « CANCELLED »…) : jamais affiché tel
// quel, il devient le mot de l'app (annulé · arrivé · en route) ; un mot lu en clair (« Livré ») reste tel quel.
const motAchatVc = (v) => {
  const e = String((v && v.etat) || '').trim();
  if (!e || !/^[A-Z][A-Z_ -]{2,40}$/.test(e)) return e;
  return /CANCEL|REFUND|RETURN/.test(e) ? tr('av.etat.annule') : /DELIVER|COMPLET|RECEIV/.test(e) ? tr('av.etat.arrive') : tr('av.etat.route');
};
function Liste({ site, etat, maj = null, geste = '', enRoute = [], recus = [], annules = [] }) {
  const nom = nomPlateforme(site);
  const rang = (l) => <Rangee key={l.cle} vignette={<Vignette src={l.photo || ''} alt=""/>} titre={l.titre || tr('achats.site.sansTitre')} lignes={2}
    sousTitre={l.sous || ''} valeur={l.prix || null} valeurForte fin={l.href ? 'chevron' : null} href={l.flou ? '' : (l.href || '')}
    attrs={l.flou ? { ...(l.attrs || {}), 'data-flou': '1', inert: '', 'aria-hidden': 'true', style: STYLE_FLOU } : (l.attrs || null)}/>;
  // (21 nov., captures de Julien : trois grands logos « Leboncoin », « eBay », « Vestiaire » avec rien dessous, et « Achats Vestiaire :
  //    pas encore lus ») Un site sans achat, ou pas encore lu, ne prend AUCUNE place dans Achats : son état se dit dans Paramètres
  //    → Extension (la page « ce navigateur ») ; seule une lecture RATÉE (« pas su ») garde sa ligne, discrète.
  if (etat !== 'passu' && (etat !== 'lu' || !(enRoute.length + recus.length + annules.length))) return null;
  if (etat !== 'lu' || !(enRoute.length + recus.length + annules.length)) {
    const titre = tr('achats.site.' + (etat === 'encours' ? 'lecture' : etat === 'passu' ? 'passu' : etat === 'jamais' ? 'jamais' : 'aucun'), { site: nom });
    const sous = etat === 'lu' && maj ? tr('achats.site.lu', { quand: ilYaCourt(maj) }) : etat === 'jamais' ? geste : '';
    return <Groupe titre={tr('achats.site.enRoute')} attrs={{ 'data-achats-site': site, 'data-achats-site-vide': etat }}>
      <Rangee icone={<Icon name="box" size={22}/>} titre={titre} lignes={2} sousTitre={sous} sousLignes={2}/>
    </Groupe>;
  }
  // Le site dit dans le titre du groupe (« Leboncoin · En route · 2 ») : plus de grand intertitre à logo au-dessus.
  const g = (cle, l) => (l.length ? <Groupe titre={`${nom} · ${tr('achats.site.' + cle)} · ${l.length}`} attrs={{ 'data-achats-groupe': cle }}>{l.map(rang)}</Groupe> : null);
  return <div data-achats-site={site}>{g('enRoute', enRoute)}{g('recus', recus)}{g('annules', annules)}</div>;
}

const date = (d) => (d && !isNaN(d) ? d.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }) : '');

// Les tuiles d'un site pour la vitrine (null : rien de lu). Mêmes règles d'état que la liste ci-dessous.
const prixN = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };
// (5 déc., A2) Le compte d'un achat (filtre Comptes) : l'identité posée par SA lecture (`identiteCompteVente`) et le nom lu
// (Leboncoin : le nom donné par Leboncoin ; Vestiaire : le pseudo lu, sinon rien — un achat sans nom n'entre dans aucun choix).
function compteDe(site, o) {
  const id = identiteCompteVente(site, o || {});
  const nom = site === 'leboncoin' ? String((o && o.accountName) || nomCompteVente(site, o || {}, {}) || '') : String(nomCompteVente(site, o || {}, {}) || '');
  return { compte: id ? nom.slice(0, 64) : '', compteCle: id ? site + ':' + id : '' };
}
// (10 déc. après-midi) « Retours et litiges » : le MOT lu du site dit un retour, un colis non réclamé ou un litige — la règle des
// motifs (src/ventesAnnulees.js `motifDuMot`, `MOTIFS_RETOUR`), jamais une autre. Le retour prime sur l'annulation.
const enRetour = (mot) => MOTIFS_RETOUR.includes(motifDuMot(mot));
// (22 déc., achats-plateformes) L'identité « Relier » d'un achat : celle que la feuille « Relier un achat » porte (src/achatsAutresRelier.js,
// la même forme) — Leboncoin côté ACHETEUR seulement (`isSeller === false`, jamais déduit), n° de transaction lisible ; sinon rien.
const ID_RELIER = /^[A-Za-z0-9_-]{1,40}$/;
const relierIdLbc = (o) => (o && o.isSeller === false && ID_RELIER.test(String(o.txId == null ? '' : o.txId).trim()) ? 'lbc:' + String(o.txId).trim() : '');
function tuilesDe(site, lbcVentes, d, floute) {
  if (site === 'leboncoin') {
    if (!lbcVentes || !Array.isArray(lbcVentes.achats)) return null;
    return lbcVentes.achats.filter((o) => o && o.txId != null).map((o) => {
      const annule = lbcAnnulee(o), recu = !annule && lbcFinalisee(o), route = !annule && !recu && lbcExpediee(o);
      const etat = annule ? tr('av.etat.annule') : recu ? tr('av.etat.arrive') : route ? tr('av.etat.route') : (String(o.stepLabel || '').trim() || tr('av.etat.paye'));
      const t = Date.parse(o.dateVente || '') || 0;
      return { cle: String(o.txId), titre: o.title || '', photo: photoArticle(o) || '', prix: lbcEuro(o.price) || '', prixN: o.price != null && Number.isFinite(Number(o.price)) && Number(o.price) > 0 ? Number(o.price) / 100 : null,   // centimes (comme `lbcEuro`)
        etat, cat: route ? 'route' : 'autre', etat3: enRetour([o.stepLabel, o.parcelStatus].filter(Boolean).join(' ')) ? 'retours' : annule ? 'annules' : recu ? 'finalises' : 'cours', t,
        relierId: relierIdLbc(o),   // (22 déc.) l'identité par laquelle un article porte CET achat (src/achatsAutresRelier.js) — '' : pas relié d'ici
        href: o.label && /^https?:\/\//.test(String(o.label.trackingUrl || '')) ? o.label.trackingUrl : '', flou: !!floute(o), ...compteDe('leboncoin', o) };
    });
  }
  if (!d || !d.achats) return null;
  const recuVc = (v) => /livr|reçu|recu|delivered|completed|termin/i.test(String(v.etat || ''));
  const annuleVc = annuleAchatVc;   // (10 déc.) la case d'Achats (src/achats/troisEtats.js) — (29 déc.) LA règle, partagée avec « Relier »
  return Object.entries(d.achats).filter(([, v]) => v && typeof v === 'object').map(([id, v]) => ({ cle: String(id), titre: v.nom || '', photo: v.photo || '',
    prix: v.montant && isFinite(Number(v.montant.valeur)) ? fmt(v.montant.valeur) : '', prixN: v.montant ? prixN(v.montant.valeur) : null,
    etat: motAchatVc(v) || (recuVc(v) ? tr('av.etat.arrive') : tr('av.etat.route')), cat: recuVc(v) ? 'autre' : 'route', etat3: enRetour(v.etat) ? 'retours' : annuleVc(v) ? 'annules' : recuVc(v) ? 'finalises' : 'cours', t: Date.parse(v.date || '') || 0, relierId: ID_RELIER.test(String(id)) ? 'vc:' + String(id) : '', href: '', flou: !!floute(v), ...compteDe('vestiaire', { ...v, compte: v.compte }) }));
}

// `floute(o)` : la ligne d'un AUTRE compte que celui ouvert (lbcFloute / vcFloute de l'écran) — estompée, inerte.
export default function AchatsSite({ site, lbcVentes = null, d = undefined, floute = () => false }) {
  // (25 nov., filtre par plateforme d'Achats) Le nombre d'achats que CE site montre, publié (src/achats/nombresAchatsSites.js) ;
  // pas encore lu ou pas su ⇒ rien publié (aucune entrée, jamais « 0 » inventé).
  const nPub = site === 'leboncoin'
    ? (lbcVentes && (Array.isArray(lbcVentes.achats) || lbcVentes.maj) ? (lbcVentes.achats || []).length : null)
    : (d && d.achats ? Object.values(d.achats).filter((v) => v && typeof v === 'object').length : null);
  // (3 déc.) Vestiaire dont la lecture a RATÉ (`d === null`) : « — pas lu » dans le filtre, jamais 0.
  const pasLuPub = site !== 'leboncoin' && d === null;
  React.useEffect(() => { publierAchatsSite(site, 'liste', nPub, { pasLu: pasLuPub }); }, [site, nPub, pasLuPub]);
  React.useEffect(() => () => publierAchatsSite(site, 'liste', null), [site]);
  // (4 déc. soir, A2 — règle 11) Les MÊMES achats, publiés en tuiles pour la grille de la vitrine d'Achats (une tuile par achat,
  // clé = SON identifiant : n° de transaction Leboncoin, id Vestiaire ; jamais rapprochée d'une autre). Sous la vitrine, ce
  // morceau ne montre plus sa propre liste (les mêmes achats seraient deux fois à l'écran).
  const vitrine = useVueAchatsVitrine();
  const { comptes: comptesC } = useChoixAchats();   // (5 déc.) la rangée Plateformes · Comptes : les listes suivent les comptes cochés
  const tuiles = tuilesDe(site, lbcVentes, d, floute);
  const sigT = tuiles ? tuiles.map((t) => t.cle + '~' + t.etat + '~' + t.prix).join('|') : '';
  React.useEffect(() => { publierTuilesSite(site, 'liste', tuiles); }, [site, sigT]);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => () => publierTuilesSite(site, 'liste', null), [site]);
  if (vitrine) return null;
  if (site === 'leboncoin') {
    const achats = ((lbcVentes && lbcVentes.achats) || []).filter((o) => voitCompte(comptesC, compteDe('leboncoin', o)));   // (5 déc.) les comptes cochés
    const etape = (o) => (lbcAnnulee(o) ? '' : lbcFinalisee(o) ? tr('achats.site.recus') : lbcExpediee(o) ? tr('achats.site.enRoute') : String(o.stepLabel || '').trim());
    const ligne = (o) => ({ cle: String(o.txId), titre: o.title, photo: photoArticle(o), prix: lbcEuro(o.price),
      sous: [etape(o), date(o.dateVente ? new Date(o.dateVente) : null)].filter(Boolean).join(' · '),
      href: o.label && /^https?:\/\//.test(String(o.label.trackingUrl || '')) ? o.label.trackingUrl : '', attrs: { 'data-lbc-achat': String(o.txId || '') }, flou: !!floute(o) });
    const tri = (arr) => ordreRecent(arr, (o) => quandLeboncoin(o)).map(ligne);
    const actives = achats.filter((o) => !lbcAnnulee(o));
    return <Liste site="leboncoin" etat={achats.length || (lbcVentes && lbcVentes.maj) ? 'lu' : 'jamais'} maj={(lbcVentes && lbcVentes.maj) || null} geste={tr('achats.site.gesteLbc')}
      enRoute={tri(actives.filter((o) => !lbcFinalisee(o)))} recus={tri(actives.filter(lbcFinalisee))} annules={tri(achats.filter(lbcAnnulee))}/>;
  }
  // Vestiaire : `d` = undefined en cours · null pas su · { achats, lecture }
  const etat = d === undefined ? 'encours' : d === null ? 'passu' : !d.achats ? 'jamais' : 'lu';
  const liste = d && d.achats ? ordreRecent(Object.entries(d.achats).filter(([, v]) => v && typeof v === 'object' && voitCompte(comptesC, compteDe('vestiaire', v))).map(([id, v]) => ({ id, ...v })), quandVestiaire) : [];
  const recu = (v) => /livr|reçu|recu|delivered|completed|termin/i.test(String(v.etat || ''));
  const ligne = (v) => ({ cle: v.id, titre: v.nom || '', photo: v.photo || '', prix: v.montant && isFinite(Number(v.montant.valeur)) ? fmt(v.montant.valeur) : null,
    sous: [motAchatVc(v), dateCourteVc(v.date) || '', v.suivi ? (v.transporteur || '') : ''].filter(Boolean).join(' · '), attrs: { 'data-vc-achat': v.id }, flou: !!floute(v) });
  return <Liste site="vestiaire" etat={etat} maj={d && d.lecture ? d.lecture.at : null} geste={tr('achats.site.gesteVc')}
    enRoute={liste.filter((v) => !recu(v)).map(ligne)} recus={liste.filter(recu).map(ligne)}/>;
}
