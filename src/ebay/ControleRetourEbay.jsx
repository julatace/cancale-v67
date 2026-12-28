// ── src/ebay/ControleRetourEbay.jsx — LA FEUILLE « CONTRÔLER LA PAIRE » D'UN RETOUR eBAY (9 déc.) ──
// Ouverte depuis eBay → À traiter → Retours (`EbayRetours`, src/ebayGestion.jsx) sur un retour en route ou
// arrivé, pas encore remboursé. Ce qu'il voit, côte à côte :
//   · ce qu'il AVAIT envoyé : les photos de SA fiche (par le N°, lui-même lu par le SKU de l'annonce : §5),
//     celles de l'annonce eBay, les photos du colis (src/ebay/preuvesRetour.js) ;
//   · ce qu'il a REÇU : quatre cases à SON toucher — N° écrit, étiquette de taille, boîte, état (aucune
//     remplie à sa place).
// Puis, selon SES cases (src/ebay/retourControle.js `verdictControle`) :
//   · « Ce n'est pas ma paire » ⇒ AUCUN remboursement proposé ; « Préparer le dossier » (PDF, src/dossierLitige.js)
//     et « Ouvrir l'assistant litige » ;
//   · sa paire ⇒ « Rembourser » (entier) ; la RETENUE seulement si eBay la propose pour son site ET son compte
//     (lue sur la réponse de l'API), montant SAISI par lui, champ vide par défaut, confirmation avec le chiffre ;
//     « Remettre en stock sous le N°… » (son N° d'origine, src/ebay/retourStock.js).
// Trois états partout : en cours · pas su (dit, avec la raison) · lu. Tout texte par tr().
import React from 'react';
import { tr, monnaie } from '../i18n/index.js';
import { Feuille } from '../natif/Feuille.jsx';
import { Groupe } from '../natif/Groupe.jsx';
import { Rangee } from '../natif/Rangee.jsx';
import { Bouton } from '../natif/Bouton.jsx';
import { Plaque } from '../natif/Plaque.jsx';
import { CASES_CONTROLE, verdictControle, remboursementAvecRetenue, RETENUE_PART_MAX } from './retourControle.js';
import { ficheRetourEbay, jugerRemiseRetourEbay, ecrireRemiseRetourEbay } from './retourStock.js';
import { photosPreuveRetour } from './preuvesRetour.js';
import { motsVendeur } from '../profilVendeur.js';
import RevendreRetourEbay from './RevendreRetourEbay.jsx';   // (23 déc., ebay-parite) l'article revenu, remis en vente sous SON N°

const euros = (m) => { if (!m) return '—'; try { return monnaie(Number(m.value), m.currency || 'EUR'); } catch (_) { return `${m.value} ${m.currency || ''}`.trim(); } };
const RAISON_RETENUE = { site: 'erv.retenue.nonSite', compte: 'erv.retenue.nonCompte', 'pas-lu': 'erv.retenue.pasSu' };
const ERREUR_RETENUE = { 'pas-saisie': 'erv.retenue.saisir', 'retenue-invalide': 'erv.retenue.invalide', 'retenue-totale': 'erv.retenue.totale', 'retenue-max': 'erv.retenue.max', prevu: 'erv.retenue.prevu' };

function Photos({ titre, photos, etat, attrs }) {
  return (
    <div className="erv-photos" {...(attrs || {})}>
      <span className="erv-photos-titre">{titre}</span>
      {etat === 'lu' && photos.length > 0 ? (
        <ul className="erv-photos-liste">
          {photos.map((src, i) => <li key={src.slice(0, 80) + i}><img src={src} alt={tr('erv.photoN', { titre, n: i + 1 })} width="96" height="96" loading="lazy" decoding="async"/></li>)}
        </ul>
      ) : <span className="erv-photos-vide" data-erv-photos-etat={etat}>{tr(etat === 'encours' ? 'erv.lecture' : etat === 'pas-su' ? 'erv.photos.pasSu' : etat === 'non-gere' ? 'erv.photos.nonGere' : 'erv.photos.aucune')}</span>}
    </div>
  );
}

export function ControleRetourEbay({ retour, appel, confirm, deps = {}, onAssistant = null, onFermer, onFait = null }) {
  const r = retour || {};
  const [lu, setLu] = React.useState(undefined);       // undefined en cours · null pas su · { retour, retenue, annonce }
  const [raison, setRaison] = React.useState('');
  const [preuves, setPreuves] = React.useState({ etat: 'encours', photos: [] });
  const [cases, setCases] = React.useState({});
  const [retenue, setRetenue] = React.useState('');    // vide : JAMAIS une valeur proposée
  const [motif, setMotif] = React.useState('');
  const [msg, setMsg] = React.useState({ t: '', ok: false });
  const [fait, setFait] = React.useState('');          // '' · 'rembourse' · 'incertain'
  const [stock, setStock] = React.useState('');        // '' · 'ok'
  const [dossier, setDossier] = React.useState('');    // '' · 'encours' · 'ok' · 'passu'

  React.useEffect(() => {
    let vivant = true;
    appel('retourcontrole', { returnId: r.returnId }).then((j) => { if (vivant) setLu(j && j.retour ? j : null); }, (e) => { if (vivant) { setLu(null); setRaison((e && e.message) || ''); } });
    photosPreuveRetour(r.orderId).then((p) => { if (vivant) setPreuves(p); }, () => { if (vivant) setPreuves({ etat: 'pas-su', photos: [] }); });
    return () => { vivant = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.returnId]);

  const rt = (lu && lu.retour) || r;
  const annonce = lu ? lu.annonce : undefined;
  const fiche = lu ? ficheRetourEbay({ itemId: rt.itemId, sku: annonce && annonce.sku }, deps) : null;
  const verdict = verdictControle(cases);
  const prevu = rt.remboursementPrevu || null;
  const permise = lu && lu.retenue ? lu.retenue : null;
  const calc = retenue.trim() ? remboursementAvecRetenue(prevu && prevu.value, retenue) : null;
  const titre = rt.titre || (annonce && annonce.titre) || tr('erv.annonce', { id: String(rt.itemId || '') });

  const poser = (k, v) => setCases((c) => ({ ...c, [k]: c[k] === v ? '' : v }));
  const finir = (etat, texte) => { setFait(etat); setMsg({ t: texte, ok: etat === 'rembourse' }); if (onFait) onFait(etat); };

  const rembourserEntier = async () => {
    if (!prevu || fait) return;
    const ok = await confirm({ title: tr('erv.conf.entier.titre', { montant: euros(prevu) }), desc: tr('erv.conf.entier.desc', { titre, montant: euros(prevu) }), ok: tr('erv.conf.entier.ok', { montant: euros(prevu) }), cancel: tr('erv.annuler') });
    if (!ok) return;
    setMsg({ t: '', ok: false });
    try { const j = await appel('rembourserretour', { returnId: rt.returnId, montantVu: prevu.value, devise: prevu.currency, confirme: true }, { write: true }); finir('rembourse', j && j.deja ? tr('erv.deja') : tr('erv.rembourse', { montant: euros(prevu) })); }
    catch (e) { if (e && e.reason === 'incertain') finir('incertain', tr('erv.incertain')); else setMsg({ t: (e && e.message) || tr('erv.refus'), ok: false }); }
  };
  const rembourserRetenue = async () => {
    if (!prevu || fait || !calc || !calc.ok || !permise || permise.etat !== 'oui') return;
    const m = { value: calc.montant, currency: prevu.currency }, g = { value: calc.retenue, currency: prevu.currency };
    const ok = await confirm({ title: tr('erv.conf.retenue.titre', { montant: euros(m) }), desc: tr('erv.conf.retenue.desc', { titre, prevu: euros(prevu), retenue: euros(g), montant: euros(m) }), ok: tr('erv.conf.retenue.ok', { montant: euros(m) }), cancel: tr('erv.annuler') });
    if (!ok) return;
    setMsg({ t: '', ok: false });
    try { const j = await appel('rembourserpartiel', { returnId: rt.returnId, montantVu: prevu.value, devise: prevu.currency, retenue: calc.retenue, montantAttendu: calc.montant, motif, confirme: true }, { write: true }); finir('rembourse', j && j.deja ? tr('erv.deja') : tr('erv.rembourseRetenue', { montant: euros(m), retenue: euros(g) })); }
    catch (e) { if (e && e.reason === 'incertain') finir('incertain', tr('erv.incertain')); else setMsg({ t: (e && e.message) || tr('erv.refus'), ok: false }); }
  };
  const remettre = async () => {
    const j = jugerRemiseRetourEbay({ num: fiche && fiche.num }, deps);
    if (!j.ok) return;
    const desc = j.conflit ? tr('erv.conf.stock.conflit', { n: j.num }) : j.archive ? tr('erv.conf.stock.archive', { n: j.num }) : j.presentsSu ? tr('erv.conf.stock.desc', { n: j.num }) : tr('erv.conf.stock.pasSu', { n: j.num });
    const ok = await confirm({ title: tr('erv.conf.stock.titre', { n: j.num }), desc, ok: tr(j.conflit ? 'erv.conf.stock.okSans' : 'erv.conf.stock.ok'), cancel: tr('erv.annuler') });
    if (!ok) return;
    if (ecrireRemiseRetourEbay({ returnId: rt.returnId, num: j.conflit ? null : j.num, archive: j.archive }, deps)) setStock('ok');
  };
  const faireDossier = async () => {
    if (dossier === 'encours') return;
    setDossier('encours');
    try {
      const { contenuDossierLitige, pdfDossierLitige, nomFichierDossier, imageEnOctets } = await import('../dossierLitige.js');
      const pas = CASES_CONTROLE.filter((k) => cases[k] === 'non').map((k) => tr('erv.case.' + k));
      const srcAnnonce = (fiche && fiche.photos[0]) || (annonce && annonce.photos && annonce.photos[0]) || '';
      const srcColis = preuves.etat === 'lu' && preuves.photos[0] ? preuves.photos[0].src : '';
      const [ia, ic] = await Promise.all([srcAnnonce ? imageEnOctets(srcAnnonce).catch(() => null) : null, srcColis ? imageEnOctets(srcColis).catch(() => null) : null]);
      const contenu = contenuDossierLitige({
        carte: { num: fiche && fiche.num, plateforme: 'ebay', titre, tx: rt.orderId, libelle: tr('erv.dossier.libelle'), etape: pas.length ? tr('erv.dossier.pas', { liste: pas.join(', ') }) : '' },
        photos: { annonce: !srcAnnonce ? 'absente' : ia ? 'ok' : 'ratee', carton: preuves.etat === 'pas-su' ? 'passu' : !srcColis ? 'absente' : ic ? 'ok' : 'ratee' },
      });
      const octets = await pdfDossierLitige(contenu, { images: { annonce: ia, carton: ic } });
      const blob = new Blob([octets], { type: 'application/pdf' });
      if (typeof deps.telecharger === 'function') deps.telecharger(blob, nomFichierDossier(contenu), 'application/pdf');
      else { const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = nomFichierDossier(contenu); a.click(); setTimeout(() => URL.revokeObjectURL(u), 60000); }
      setDossier('ok');
    } catch (_) { setDossier('passu'); }
  };

  const fichePhotosEtat = lu === undefined ? 'encours' : lu === null ? 'pas-su' : 'lu';
  const annoncePhotos = annonce && Array.isArray(annonce.photos) ? annonce.photos : [];
  const plein = verdict === 'pas-ma-paire'
    ? <Bouton variante="plein" icone={null} chargement={dossier === 'encours'} attrs={{ 'data-erv-dossier': dossier || 'pret' }} onClick={faireDossier}>{tr('erv.dossier')}</Bouton>
    : (verdict === 'ma-paire' || verdict === 'abimee') && prevu && !fait
      ? <Bouton variante="plein" attrs={{ 'data-erv-rembourser': 'entier' }} onClick={rembourserEntier}>{tr('erv.rembourser', { montant: euros(prevu) })}</Bouton>
      : null;

  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('erv.titre')} detente="pleine" pied={plein} className="erv-feuille"
      attrs={{ 'data-erv': rt.returnId, 'data-erv-etat': lu === undefined ? 'en-cours' : lu === null ? 'pas-su' : 'lu', 'data-erv-verdict': verdict }}>
      <Groupe titre={tr('erv.envoye')} attrs={{ 'data-erv-envoye': '' }}>
        <Rangee titre={titre} sousTitre={[rt.acheteur ? tr('erv.acheteur', { nom: rt.acheteur }) : '', rt.orderId ? tr('erv.commande', { id: rt.orderId }) : ''].filter(Boolean).join(' · ')} sousLignes={2}
          plaque={fiche && fiche.num ? <Plaque numero={fiche.num}/> : null} attrs={{ 'data-erv-num': fiche && fiche.num ? fiche.num : (lu === undefined ? 'en-cours' : 'aucun') }}/>
        {lu === null && <Rangee titre={tr('erv.pasSu')} sousTitre={raison} sousLignes={2} attrs={{ 'data-pas-su': 'retour' }}/>}
        {lu && !(fiche && fiche.num) && <Rangee titre={tr('erv.sansNum')} sousTitre={tr('erv.sansNumSous')} sousLignes={2} attrs={{ 'data-erv-sans-num': '' }}/>}
        <div className="erv-cote">
          <Photos titre={tr('erv.photos.fiche')} photos={fiche ? fiche.photos : []} etat={fichePhotosEtat === 'lu' && fiche && !fiche.num ? 'aucune' : fichePhotosEtat} attrs={{ 'data-erv-photos': 'fiche', 'data-n': fiche ? fiche.photos.length : undefined }}/>
          <Photos titre={tr('erv.photos.annonce')} photos={annoncePhotos} etat={lu === undefined ? 'encours' : annonce ? 'lu' : 'pas-su'} attrs={{ 'data-erv-photos': 'annonce', 'data-n': annoncePhotos.length }}/>
          <Photos titre={tr('erv.photos.colis')} photos={preuves.photos.map((p) => p.src)} etat={preuves.etat === 'lu' ? 'lu' : preuves.etat} attrs={{ 'data-erv-photos': 'colis', 'data-erv-preuves': preuves.etat }}/>
        </div>
      </Groupe>

      <Groupe titre={tr('erv.recu')} attrs={{ 'data-erv-cases': '' }}>
        {CASES_CONTROLE.map((k) => (
          <Rangee key={k} titre={tr('erv.case.' + k, { n: fiche && fiche.num ? fiche.num : '—' })} attrs={{ 'data-erv-case': k, 'data-erv-valeur': cases[k] || '' }}
            fin={<span className="erv-oui-non">
              <Bouton variante="teinte" taille="compact" attrs={{ 'aria-pressed': cases[k] === 'oui' ? 'true' : 'false', 'data-erv-oui': k }} onClick={() => poser(k, 'oui')}>{tr('erv.oui')}</Bouton>
              <Bouton variante="teinte" taille="compact" attrs={{ 'aria-pressed': cases[k] === 'non' ? 'true' : 'false', 'data-erv-non': k }} onClick={() => poser(k, 'non')}>{tr('erv.non')}</Bouton>
            </span>}/>
        ))}
      </Groupe>

      {verdict === 'pas-ma-paire' && (
        <Groupe titre={tr(motsVendeur().nom === 'paire' ? 'erv.pasMaPaire' : 'erv.pasMaPaire.art')} pied={tr('erv.pasMaPaireSous')} attrs={{ 'data-erv-litige': '' }}>
          {dossier === 'ok' && <Rangee titre={tr('erv.dossierOk')} attrs={{ role: 'status' }}/>}
          {dossier === 'passu' && <Rangee titre={tr('erv.dossierPasSu')} attrs={{ role: 'status' }}/>}
          {onAssistant && <Rangee titre={tr('erv.assistant')} fin="chevron" onClick={onAssistant} attrs={{ 'data-erv-assistant': '' }}/>}
        </Groupe>
      )}

      {(verdict === 'ma-paire' || verdict === 'abimee') && (
        <Groupe titre={tr('erv.rembourserTitre')} attrs={{ 'data-erv-remboursement': prevu ? prevu.value : 'inconnu' }}>
          <Rangee titre={tr('erv.prevu')} valeur={euros(prevu)} attrs={{ 'data-erv-prevu': prevu ? prevu.value : '' }}/>
          {!prevu && <Rangee titre={tr('erv.prevuInconnu')} sousLignes={2}/>}
          {permise && permise.etat === 'oui' && prevu ? (
            <Rangee titre={tr('erv.retenue')} sousTitre={tr('erv.retenue.sous', { pct: String(Math.round(RETENUE_PART_MAX * 100)) })} sousLignes={2} attrs={{ 'data-erv-retenue': 'oui' }}
              pied={<span className="erv-retenue">
                <span className="n-champ-ligne"><input className="n-champ-saisie" inputMode="decimal" aria-label={tr('erv.retenue.aria')} placeholder={tr('erv.retenue.place')} value={retenue} onChange={(e) => setRetenue(e.target.value)} data-erv-retenue-saisie=""/></span>
                <span className="n-champ-ligne"><input className="n-champ-saisie" maxLength={500} aria-label={tr('erv.retenue.motifAria')} placeholder={tr('erv.retenue.motif')} value={motif} onChange={(e) => setMotif(e.target.value)}/></span>
                {calc && !calc.ok && <span className="erv-note" data-erv-retenue-erreur={calc.raison}>{tr(ERREUR_RETENUE[calc.raison] || 'erv.retenue.invalide')}</span>}
                <Bouton variante="teinte" indisponible={!calc || !calc.ok || !!fait} raison={!calc ? tr('erv.retenue.saisir') : ''} attrs={{ 'data-erv-rembourser': 'retenue' }} onClick={rembourserRetenue}>
                  {calc && calc.ok ? tr('erv.rembourserRetenue', { montant: euros({ value: calc.montant, currency: prevu.currency }) }) : tr('erv.rembourserRetenueSans')}
                </Bouton>
              </span>}/>
          ) : (
            <Rangee titre={tr('erv.retenue')} sousTitre={tr(permise ? RAISON_RETENUE[permise.raison] || 'erv.retenue.pasSu' : lu === undefined ? 'erv.lecture' : 'erv.retenue.pasSu')} sousLignes={2}
              attrs={{ 'data-erv-retenue': permise ? permise.etat : (lu === undefined ? 'en-cours' : 'pas-su'), 'data-erv-retenue-raison': permise ? permise.raison : '' }}/>
          )}
          {msg.t && <Rangee titre={msg.t} attrs={{ role: 'status', 'data-erv-msg': msg.ok ? 'ok' : (fait === 'incertain' ? 'incertain' : 'ko') }}/>}
        </Groupe>
      )}

      {verdict !== 'pas-ma-paire' && (
        <Groupe titre={tr('erv.stock')} attrs={{ 'data-erv-stock': stock || (fiche && fiche.num ? 'pret' : 'sans-num') }}>
          {stock === 'ok'
            ? <Rangee titre={tr('erv.stockOk', { n: fiche.num })} attrs={{ role: 'status' }}/>
            : fiche && fiche.num
              ? <Rangee titre={tr('erv.stockGeste', { n: fiche.num })} sousTitre={verdict === 'a-finir' ? tr('erv.stockAvant') : ''} indisponible={verdict === 'a-finir'} raison={tr('erv.stockAvant')} fin="chevron" onClick={verdict === 'a-finir' ? null : remettre} attrs={{ 'data-erv-remettre': fiche.num }}/>
              : <Rangee titre={tr('erv.stockSansNum')} sousLignes={2}/>}
        </Groupe>
      )}
      {/* (23 déc., ebay-parite, chantier 13) Remis en stock ⇒ « Remettre en vente sur eBay » sous SON N° d'origine (SON toucher). */}
      {stock === 'ok' && fiche && fiche.num && rt.returnId ? <RevendreRetourEbay returnId={rt.returnId} numero={fiche.num} appel={appel} confirm={confirm}/> : null}
      {verdict === 'a-finir' && <p className="erv-note" data-erv-a-finir="">{tr('erv.aFinir')}</p>}
    </Feuille>
  );
}

export default ControleRetourEbay;
