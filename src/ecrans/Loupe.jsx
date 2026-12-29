// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { motsVendeur } from '../profilVendeur.js';
import { tr, localeCourante } from '../i18n/index.js';
import { C, commandeEbayEngagee, etapeVente, lbcAnnulee, lbcEuro, lbcFinalisee, prixCourt, rechercheParNumero, PhotoVinted, orderPhoto, Icon } from '../App.jsx';
import { etapeMotVc } from '../../api/_lib/vestiaire-regle.js';
import { motEtatVente } from '../ventesEcran.js';   // (18 déc., chasse-defauts-suite) « À expédier » s'écrit « À envoyer », comme Ventes
import { titreTaille } from '../natif/v4.jsx';
import { CompteV4 } from '../natif/CompteV4.jsx';
import { MarqueSite } from '../plateformes/MarqueSite.jsx';   // (15 déc., rendu-sites) la case du site : la marque unique   // (9 déc., v4) « Modèle · taille »
import '../natif/v4-annonces.css';   // (9 déc., maquette v4 48)
import { Plaque } from '../natif/Plaque.jsx';


// (4 déc., lot parite-app) Les états que la loupe sait dire, un texte traduit chacun ; un autre ⇒ « état pas dit ».
const ETATS_LBC = ['active', 'pause', 'aconfirmer', 'plusvue', 'vendue', 'retiree', 'inconnu'];
const ETATS_VC = ['en-ligne', 'attente', 'corriger', 'refusee', 'a-confirmer', 'vendue', 'retiree', 'autre', 'pas-dit'];
// ⟦← App.jsx #1⟧
function ToutSurLeNumero({ q, achatDuNum = null, numData, comptes, onNav, onStock, onChercher, onFiche }) {
  const lecture = !numData;
  const { rn, nd, shipDone } = rechercheParNumero(q, numData, comptes);
  if (rn.etat === 'invalide') return null;
  const k = rn.cle;
  const jour = (d) => { const t = new Date(d); return isNaN(t.getTime()) ? '' : t.toLocaleDateString(localeCourante(), { day: 'numeric', month: 'short' }); };
  const lien = { minHeight: 44, background: 'transparent', border: 0, padding: 0, color: C.text, textDecoration: 'underline', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13 };
  // (9 déc., maquette v4 48) UNE rangée de groupe : (lettre du site) · titre · (détail gris) · valeur à droite · chevron. 54 px.
  const ligne = (cle, attrs, titre, detail, onClick, icone, val = null, site = '') => (
    <button key={cle} type="button" className="vrm-tout-num-ligne n-v4a-r" {...attrs} onClick={onClick}>
      {site ? <span className="n-v4a-site" aria-hidden="true" data-case-site={site}><MarqueSite site={site} taille={16}/></span> : icone ? <span className="vrm-tout-num-ico n-v4a-ic" aria-hidden="true"><Icon name={icone} size={17}/></span> : null}
      <span className="v4l-t">
        <span className="v4l-tt">{titre}</span>
        {detail ? <span className="v4l-d">{detail}</span> : null}
      </span>
      {val ? <span className="n-v4a-val">{val}</span> : null}
      <span aria-hidden="true" className="v4l-chev">›</span>
    </button>
  );
  const groupe = (cle, lab, lignes) => { const l = lignes.filter(Boolean); return l.length ? <div key={cle} className="v4l-bloc" data-v4l-groupe={cle}>{lab ? <p className="n-v4a-lab">{lab}</p> : null}<div className="n-v4a-g">{l}</div></div> : null; };
  // (29 déc., revue stock) Les mots de l'écran passent par tr() (loupe.num.*), comme le reste.
  const ETAT_ANN = Object.fromEntries(['en-ligne', 'a-confirmer', 'masquee', 'plus-en-ligne', 'passu'].map((e) => [e, tr('loupe.num.etat.' + e)]));
  const ETAT_BORD = Object.fromEntries(['pret', 'imprime', 'poste', 'attente'].map((e) => [e, tr('loupe.num.bord.' + e)]));
  const { vinted, lbc, ebay } = rn.ventes;
  // (4 déc., lot parite-app — §2.11) Vestiaire et les annonces Leboncoin / Vestiaire, comme Vinted et eBay (par identité).
  const vc = rn.ventes.vc || [], annLbc = rn.annoncesLbc || [], annVc = rn.annoncesVc || [];
  const rien = rn.etat === 'rien';
  const rienDautre = !rn.annonces.length && !vinted.length && !lbc.length && !ebay.length && !vc.length && !rn.annoncesEbay.length && !annLbc.length && !annVc.length && !rn.stock && !rn.importe && !rn.reattribues.length;
  // L'en-tête : l'annonce de la fiche (photo, titre, état), sinon la première vente reliée — rien de deviné.
  const a0 = rn.annonces[0] || null, v0 = vinted[0] || null;
  const tete = a0
    ? { photo: a0.photo || null, titre: a0.title || '', etat: ETAT_ANN[a0.etat] + (a0.price ? ' · ' + prixCourt(String(a0.price).replace(',', '.')) : '') }
    : v0 ? { photo: orderPhoto(v0) || null, titre: v0.title || '', etat: '' }
    : vc[0] ? { photo: /^https:\/\//.test(String(vc[0].photo || '')) ? vc[0].photo : null, titre: String(vc[0].titre || ''), etat: '' }
    : { photo: null, titre: '', etat: '' };
  const annoncesListe = rn.annonces.length > 1 ? rn.annonces : [];
  // (4 déc., lot parite-app) Comme la ligne Vinted : le titre déjà écrit dans l'en-tête ne se répète pas — la ligne dit
  // alors le site (« Vente Vestiaire ») et son état ; un autre titre est écrit, avec le site devant l'état.
  const ligneSite = (cle, attrs, titre, quoi, etat, onClick, icone) => {
    const t = String(titre || ''), meme = !!t && t === tete.titre;
    // (9 déc., maquette v4 48) la lettre du site sur la rangée (V · L · e · VC), comme « Vinted · compte ».
    const site = attrs['data-tout-annonce-lbc'] != null ? 'leboncoin' : (attrs['data-tout-annonce-vc'] != null || attrs['data-tout-vente'] === 'vestiaire') ? 'vestiaire' : '';
    return ligne(cle, attrs, meme ? quoi : (t || tr('loupe.num.sansTitre')), meme ? etat : `${quoi} · ${etat}`, onClick, meme ? (icone || null) : null, null, site);
  };
  // (9 déc., maquette v4 48) De haut en bas : le titre (28) et la plaque N°, la ligne « taille · rangement » ; puis les groupes
  // Annonce · Vente · Colis · (le reste : histoire, stock, ancien N°). Chaque ligne d'hier est gardée, à sa place de groupe.
  const prixA = (p) => (p ? prixCourt(String(p).replace(',', '.')) : null);
  const sousTete = [a0 && a0.taille, rn.stock ? (rn.stock.nom || rn.stock.itemName) : null].filter(Boolean).join(' · ');
  // (9 déc., Julien) un compte = sa photo et son pseudo (CompteV4) : « Vinted · compte_1 » de la maquette.
  const compteDe = (uid) => { const c = (comptes || []).find((x) => x && String(x.vinted_user_id) === String(uid)); return uid != null ? <CompteV4 compte={{ uid: String(uid), login: (c && c.login) || '#' + uid, site: 'vinted' }} taille={28}/> : 'Vinted'; };
  const lignesAnnonce = [
    ...(a0 && !annoncesListe.length ? [ligne('a' + a0.id, { 'data-tout-annonce': a0.id, 'data-tout-annonce-etat': a0.etat }, compteDe(a0.accountId), ETAT_ANN[a0.etat], () => (onFiche && rn.etat === 'trouve' ? onFiche(k) : onNav('cat_annonces')), null, prixA(a0.price), a0.accountId != null ? '' : 'vinted')] : []),
    ...annoncesListe.map((a) => ligne('a' + a.id, { 'data-tout-annonce': a.id, 'data-tout-annonce-etat': a.etat }, a.title || tr('loupe.num.sansTitre'), ETAT_ANN[a.etat], () => (onFiche && rn.etat === 'trouve' ? onFiche(k) : onNav('cat_annonces')), null, prixA(a.price), 'vinted')),
    ...annLbc.map((a) => ligneSite('al' + a.id, { 'data-tout-annonce-lbc': a.id, 'data-tout-annonce-etat': a.etat || 'inconnu' }, a.title, tr('pa.loupe.annonceLbc'), tr('pa.loupe.etatLbc.' + (ETATS_LBC.includes(a.etat) ? a.etat : 'inconnu')), () => onNav('plat_leboncoin'))),
    ...annVc.map((a) => ligneSite('av' + a.id, { 'data-tout-annonce-vc': a.id, 'data-tout-annonce-etat': a.etat || 'pas-dit' }, a.title, tr('pa.loupe.annonceVc'), tr('pa.loupe.etatVc.' + (ETATS_VC.includes(a.etat) ? a.etat : 'pas-dit')), () => onNav('plat_vestiaire'))),
    ...rn.annoncesEbay.map((a) => ligne('ea' + a.itemId, { 'data-tout-annonce-ebay': String(a.itemId) }, a.title || tr('loupe.num.annonceEbay'), tr('loupe.num.enVenteEbay'), () => onNav('ebay_annonces'), null, null, 'ebay')),
  ];
  const lignesVente = [
    ...vinted.map((o) => { const etape = `${motEtatVente(etapeVente(o, { poste: (x) => !!shipDone[String(x.transaction_id)] }).label)}${o.date ? ' · ' + jour(o.date) : ''}`; const meme = !!o.title && o.title === tete.titre;
      return ligne('v' + o._tx, { 'data-tout-vente': 'vinted', 'data-tout-tx': o._tx }, meme ? tr('loupe.num.venteVinted') : (o.title || tr('loupe.num.sansTitre')), meme ? etape : `${tr('loupe.num.venteVinted')} · ${etape}`, () => onNav('cat_ventes', { type: 'vente', tx: String(o._tx) }), meme ? 'bag' : null); }),
    ...lbc.map((v) => ligne('l' + v._id, { 'data-tout-vente': 'leboncoin' }, v.title || tr('loupe.num.sansTitre'), `${tr('loupe.num.venteLbc')} · ${tr(lbcAnnulee(v) ? 'loupe.num.lbc.annulee' : lbcFinalisee(v) ? 'loupe.num.lbc.finalisee' : 'loupe.num.lbc.enCours')}${v.price != null ? ' · ' + lbcEuro(v.price) : ''}`, () => onNav('plat_leboncoin'))),
    ...ebay.map((c) => ligne('e' + c.orderId, { 'data-tout-vente': 'ebay' }, ((c.lineItems || [])[0] || {}).title || tr('loupe.num.commandeEbay'), `${tr('loupe.num.venteEbay')} · ${tr(commandeEbayEngagee(c) ? 'loupe.num.ebay.payee' : 'loupe.num.ebay.annulee')}${c.creationDate ? ' · ' + jour(c.creationDate) : ''}`, () => onNav('ebay_ventes'))),
    ...vc.map((v) => { const e = v.aExpedier === true ? 'a-expedier' : (etapeMotVc(v) || 'pas-dit');
      return ligneSite('vc' + v.id, { 'data-tout-vente': 'vestiaire', 'data-tout-vc': String(v.id), 'data-tout-vc-etape': e }, String(v.titre || ''), tr('pa.loupe.venteVc'), `${tr('pa.loupe.etapeVc.' + e)}${v.date ? ' · ' + jour(v.date) : ''}`, () => onNav('plat_vestiaire'), 'bag'); }),
  ];
  // (9 déc., maquette v4 48) L'ACHAT : seulement celui RELIÉ à cette paire par identité (n° de transaction posé sur sa fiche ou sa
  // vente, `achatDuNum` d'App.jsx) — jamais deviné ; aucun lien ⇒ le groupe est absent. Un double N° ne désigne aucune paire ⇒ rien.
  const achatLie = achatDuNum && rn.etat === 'trouve' && !rn.double ? (() => { try { return achatDuNum(k); } catch (_) { return null; } })() : null;
  const lignesAchat = achatLie ? [
    ligne('achat', { 'data-tout-achat': achatLie.tx }, achatLie.date && jour(achatLie.date) ? tr('v4a.acheteLe', { date: jour(achatLie.date) }) : tr('v4a.achete'), null, onFiche ? () => onFiche(k) : null, null, achatLie.prix != null ? prixCourt(String(achatLie.prix)) : null),
    achatLie.recu ? ligne('recu', { 'data-tout-recu': achatLie.tx }, tr('v4a.recuAchat'), null, achatLie.onRecu, null) : null,
  ] : [];
  const lignesColis = rn.bordereaux.map((b) => ligne('b' + b.tx, { 'data-tout-bord': b.tx, 'data-tout-bord-etat': b.etat }, ETAT_BORD[b.etat], tr('loupe.num.colisVinted'), () => onNav('cat_bord', b.etat === 'poste' ? null : { type: 'colis', tx: String(b.tx) })));
  const lignesReste = [
    onFiche && rn.etat === 'trouve' ? ligne('parcours', { 'data-tout-parcours': k }, tr('loupe.num.histoire'), null, () => onFiche(k), 'clock') : null,
    rn.importe ? ligne('imp', { 'data-tout-importe': rn.importe.numero }, rn.importe.titre || tr('er.loupe.importeeSansTitre'),
      [tr('er.loupe.importee'), rn.importe.emplacement ? tr('er.loupe.emplacement', { lieu: rn.importe.emplacement }) : '', rn.importe.prix != null ? tr('er.loupe.achat', { prix: prixCourt(String(rn.importe.prix).replace(',', '.')) }) : ''].filter(Boolean).join(' · '),
      () => (onFiche ? onFiche(k) : onStock(k))) : null,
    rn.stock
      ? ligne('s', { 'data-tout-stock': rn.stock.itemName || 'range' }, tr('loupe.num.range', { lieu: rn.stock.itemName || tr('loupe.num.unMeuble') }), [rn.stock.roomName, rn.stock.nom].filter(Boolean).join(' · '), () => onStock(k), 'grid')
      : rn.annonces.length > 0 && !rn.importe ? ligne('s0', { 'data-tout-stock': '' }, tr('loupe.num.stock'), rn.manques.includes('ton Stock') ? tr('loupe.num.stockPasLu') : tr('loupe.num.pasRange'), () => onStock(k), 'grid') : null,
    rn.ancien ? ligne('ancien', { 'data-tout-ancien': rn.ancien }, tr('loupe.num.ancien', { n: String(rn.ancien) }), tr('loupe.num.ancienSous'), () => onChercher(rn.ancien), 'restore') : null,
  ];
  return (
    <div data-tout-num={k} data-tout-etat={lecture && rn.etat !== 'trouve' ? 'lecture' : rn.etat} data-tout-lecture={lecture ? '1' : '0'} className="vrm-tout-num v4l">
      <h2 className="vrm-tout-num-sr">{tr('loupe.num.toutSur', { k: String(k) })}</h2>
      <div className="vrm-tout-num-tete v4l-tete" data-tout-tete={k}>
        <div className="v4l-tete-t">
          <p className="v4l-titre">{tete.titre ? titreTaille(tete.titre, a0 && a0.taille) : (rien ? `N°${k}` : tr('loupe.num.sansTitre'))}</p>
          {sousTete ? <p className="v4l-sous">{sousTete}</p> : null}
        </div>
        <span className="v4l-plaque"><Plaque numero={k} doublon={!!rn.double} grand/></span>
      </div>
      {rn.ancienNumero && <p className="v4l-note">{tr('loupe.num.ancienNumero')}</p>}
      {rn.double && (
        <div data-tout-double="1" role="alert" className="v4l-double" style={{ color: C.doublon }}>
          Deux {motsVendeur().noms} présent{motsVendeur().e}s portent le N°{k}. Vérifie là où {motsVendeur().elle}s sont rangé{motsVendeur().e}s avant d'imprimer un bordereau.
          <button type="button" onClick={() => onNav('cat_annonces')} className="v4l-lien">Voir dans Annonces</button>
        </div>
      )}
      {rn.reattribues.map((r) => (
        <div key={'r' + r.id + r.sens} data-tout-reattribue={r.sens} className="v4l-note">
          {r.sens === 'parti'
            ? <>Le N°{r.de} a été remplacé (doublon réglé) : « {r.title || 'un article'} » porte maintenant le <b>N°{r.vers}</b>. </>
            : <>Ce numéro remplace le N°{r.de} (doublon réglé){r.ecrit ? '.' : ' — pas encore écrit là où l’article est rangé.'}</>}
          {r.sens === 'parti' && <button type="button" onClick={() => onChercher(r.vers)} className="v4l-lien">Voir le N°{r.vers}</button>}
        </div>
      ))}
      {groupe('annonce', tr('v4a.lAnnonce'), lignesAnnonce)}
      {groupe('vente', tr('v4a.lVente'), lignesVente)}
      {groupe('achat', tr('v4a.lAchat'), lignesAchat)}
      {groupe('colis', tr('loupe.num.colis'), lignesColis)}
      {groupe('reste', '', lignesReste)}
      {rn.etat === 'trouve' && rienDautre && rn.servi &&
        <p data-tout-servi="1" className="v4l-note">{tr('loupe.num.servi')}</p>}
      {rien && <p data-tout-rien="1" className="v4l-note">{tr('loupe.num.jamaisServi', { k: String(k) })}</p>}
      {!rien && rn.manques.length > 0 && (
        <p data-tout-manques={rn.manques.length} className="v4l-note">
          {lecture ? tr('loupe.num.lecture') : tr('loupe.num.pasPuLire', { liste: rn.manques.join(', ') })}{rn.etat === 'passu' && !lecture ? tr('loupe.num.rienReste') : ''}
        </p>
      )}
    </div>
  );
}
export { ToutSurLeNumero };
