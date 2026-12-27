// ── src/vu/MomentPro.jsx — « COMPTE PRO DÉTECTÉ » : LE MOMENT, UNE FOIS (22 déc. 2026) ─────────────────────────────────────
// Julien : « des animations pour quand VRM détecte les comptes pro » ; « tout ce qui est fait sur Vinted doit être fait sur eBay » ;
// « relier ce compte pro à une entreprise ».
//   · QUELS comptes : ceux LUS pro (src/comptePro.js : Vinted par son profil, eBay par l'API officielle), jamais montrés
//     (`vrm_comptes_pro.vus`, réglage synchronisé : montré sur un appareil, jamais rejoué sur un autre). « Pas su » ⇒ rien.
//   · QUAND : nuage lu ET une entreprise déjà saisie (src/compteProSiret.js `entrepriseConnue`) — sans entreprise, la feuille
//     « Bravo » (src/CompteProSiret.jsx) la fait saisir UNE fois ; ce moment vient à l'ouverture suivante, jamais les deux à la fois.
//     eBay sans entreprise : un bouton « Saisir mon entreprise » (Factures).
//   · CE QU'IL DIT : ce qui change (précompte des plateformes, déjà payé / reste à déclarer, factures Pro), et « Relier à {nom} »
//     en un toucher (src/comptesEntreprise.js : SON toucher seul relie ; plusieurs comptes, la même entreprise).
//   · ⚠️ (23 déc., « ça me demande encore ») SA RÉPONSE EST RANGÉE ET RELUE : « Relier », « Plus tard » ou la croix écrivent
//     `vus` (une fois par compte vendeur, quelle que soit la réponse) dans le réglage synchronisé ; avant tout affichage, le registre est RELU
//     DANS LE NUAGE (`deps.lireRegistreNuage`) et uni à celui de l'appareil — un appareil neuf ou un stockage vidé ne la
//     rejoue pas ; nuage « pas su » ⇒ rien n'est montré. Relier à la main : Paramètres du compte (src/vu/LienEntreprise.jsx).
//   · L'ANIMATION (rare, une fois : le budget « plaisir ») : la feuille monte ; l'avatar entre (scale .95 → 1, 320 ms) puis le
//     badge « Pro » se pose dessus (260 ms, à 360 ms), les trois lignes suivent à 60 ms d'écart. Transform et opacité seulement,
//     courbe ease-out forte. Mouvement réduit : des fondus, rien ne bouge.
//   · ⚠️ (24 déc., Julien en prod : on ne voyait QUE la photo, le badge et le V) LE NOM DU COMPTE est écrit sous chaque avatar :
//     son login Vinted (`vinted_accounts`) ou son pseudo eBay (registre), passés par `deps.logins` (objet ou promesse). Sans
//     nom lu : « ce compte Vinted » — jamais un identifiant brut. Plus de 3 comptes : les 3 premiers nommés, « et N autres ».
//   · ⚠️ (24 déc.) Le précompte n'est dit au PRÉSENT qu'à partir du 1er janvier 2027, heure de Paris (`precompteCommence`,
//     src/urssafPrecompte.js, la date unique `DEBUT_PRECOMPTE`) ; avant : « Dès janvier… ».
// Les `data-mpro-*` sont ce que lisent les bancs.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille, Bouton, Pourquoi, AvatarCompte } from '../natif/index.js';
import { comptesProAMontrer, noterReponse, lierCompte, unirRegistres, lignesMomentPro, CLE_COMPTES_PRO } from '../comptesEntreprise.js';
import { entrepriseConnue } from '../compteProSiret.js';
import { precompteCommence } from '../urssafPrecompte.js';
import './moment-pro.css';
import '../design/debut.css';   // (27 déc.) le style commun des moments du début

const NOM_SITE = { vinted: 'Vinted', ebay: 'eBay' };
const DELAI_MS = 5000;   // après la feuille « Bravo » (4 s) : jamais l'une sur l'autre
// (23 déc., vinted-ebay-archi) Jamais par-dessus un geste en cours : un formulaire de publication ouvert (Vendre sur eBay,
// Nouvel article…) ou une autre feuille ⇒ le moment attend (on relit toutes les 5 s). Fermé une fois ⇒ plus jamais, ni dans
// cette session (même si l'écran remonte) ni après un rechargement (`vrm_comptes_pro.vus`, synchronisé).
const OCCUPE = '[data-publier-brouillon-id], [data-na-saisie], [role="dialog"][aria-modal="true"]';
const occupe = () => { try { return typeof document !== 'undefined' && !!document.querySelector(OCCUPE); } catch (_) { return false; } };
let fermeCetteSession = false;

export default function MomentPro({ deps, retenu = false }) {
  const [etat, setEtat] = React.useState(null);   // null · { comptes, nom, connue }
  const [relies, setRelies] = React.useState({});
  const [ferme, setFerme] = React.useState(false);
  React.useEffect(() => {
    let mort = false, t = null;
    const essai = async () => {
      try {
        if (mort || fermeCetteSession) return;
        if (occupe()) { t = setTimeout(essai, DELAI_MS); return; }
        if (typeof deps.isCloudReady === 'function' && !deps.isCloudReady()) return;
        const [typesVinted, typesEbay, fiche] = await Promise.all([deps.typesVinted(), deps.typesEbay(), Promise.resolve().then(() => deps.lireFiche()).catch(() => null)]);
        if (mort || !typesVinted && !typesEbay) return;
        // Relu dans le NUAGE avant tout affichage : « pas su » (undefined) ⇒ rien — jamais une feuille sur une réponse pas relue.
        const nuage = typeof deps.lireRegistreNuage === 'function' ? await Promise.resolve().then(() => deps.lireRegistreNuage()).catch(() => undefined) : undefined;
        if (mort || nuage === undefined) return;
        const registre = unirRegistres(deps.load(CLE_COMPTES_PRO, null), nuage);
        // Le registre commun des questions (src/questionsPosees.js) aussi : une réponse rangée là vaut de même.
        const comptes = comptesProAMontrer({ typesVinted, typesEbay, registre }).filter((c) => !(typeof deps.questionPosee === 'function' && deps.questionPosee('comptePro:' + c.cle)));
        if (!comptes.length) return;
        const anciennes = { invoiceSettings: deps.load('vinted_invoice_settings', null), entreprises: deps.load('vinted_entreprises', null) };
        const connue = fiche !== undefined && fiche !== null && entrepriseConnue(fiche, anciennes);
        // Vinted sans entreprise : la feuille « Bravo » d'abord (une fois). eBay sans entreprise : ce moment, avec « Saisir ».
        const montres = connue ? comptes : comptes.filter((c) => c.site === 'ebay');
        if (!montres.length) return;
        const nom = (fiche && typeof fiche.nom === 'string' && fiche.nom.trim()) || '';
        if (mort || fermeCetteSession) return;
        if (occupe()) { t = setTimeout(essai, DELAI_MS); return; }   // un formulaire s'est ouvert pendant la lecture
        // (23 déc.) Le pays LU de chaque compte (domaine Vinted ; eBay ⇒ pas su) et l'URSSAF du pays où il déclare (src/pays.js).
        const pays = typeof deps.paysComptes === 'function' ? deps.paysComptes() : {};
        const lignes = lignesMomentPro(montres.map((c) => (pays && pays[c.cle]) || null), typeof deps.urssafIci === 'function' ? deps.urssafIci() === true : false, precompteCommence(Date.now()));
        const lus = typeof deps.logins === 'function' ? await Promise.resolve().then(() => deps.logins()).catch(() => null) : null;
        if (mort || fermeCetteSession) return;
        if (occupe()) { t = setTimeout(essai, DELAI_MS); return; }   // (24 déc.) un geste ouvert pendant la lecture des noms : on attend
        // (27 déc., Julien : « c'est une fois ») Retenu dès l'AFFICHAGE, plus à la fermeture : recharger la page ne le fait pas revenir.
        fermeCetteSession = true;
        const vues = montres.map((c) => c.cle);
        if (typeof deps.noterQuestion === 'function') for (const k of vues) deps.noterQuestion('comptePro:' + k, 'vu');
        deps.save(CLE_COMPTES_PRO, noterReponse(registre, vues, 'vu'));
        setEtat({ comptes: montres, nom, connue, nuage, lignes, logins: lus && typeof lus === 'object' ? lus : {} });
      } catch (_) {}
    };
    t = setTimeout(essai, DELAI_MS);
    return () => { mort = true; clearTimeout(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!etat || ferme) return null;
  const { comptes, nom, connue, logins, nuage, lignes } = etat;
  const neutre = lignes[0] === 'cpro.n1';
  // Le nom LU du compte (login Vinted, pseudo eBay), sinon « ce compte Vinted » — jamais l'identifiant brut.
  const nomDe = (c) => { const l = logins[c.cle]; return typeof l === 'string' && l.trim() ? l.trim() : ''; };
  const autres = comptes.length - Math.min(comptes.length, 3);
  const nomE = nom || tr('cpro.monEntreprise');
  const cles = comptes.map((c) => c.cle);
  const courant = () => unirRegistres(deps.load(CLE_COMPTES_PRO, null), nuage);
  const tousRelies = comptes.every((c) => relies[c.cle] || deps.estRelie(c.cle));
  // SA réponse, rangée pour CES comptes : jamais rejouée, quelle qu'elle soit.
  const noterQ = (cs, rep) => { if (typeof deps.noterQuestion === 'function') for (const k of cs) deps.noterQuestion('comptePro:' + k, rep); };
  const fermer = (reponse) => {
    fermeCetteSession = true;
    noterQ(cles, tousRelies ? 'relier' : reponse);
    deps.save(CLE_COMPTES_PRO, noterReponse(courant(), cles, tousRelies ? 'relier' : reponse));
    setFerme(true);
  };
  const relier = (c) => {
    deps.save(CLE_COMPTES_PRO, noterReponse(lierCompte(courant(), c.cle, { parToucher: true }), [c.cle], 'relier'));
    noterQ([c.cle], 'relier');
    setRelies((x) => ({ ...x, [c.cle]: true }));
  };
  const tous = () => { let r = courant(); for (const c of comptes) r = lierCompte(r, c.cle, { parToucher: true }); deps.save(CLE_COMPTES_PRO, noterReponse(r, cles, 'relier')); noterQ(cles, 'relier'); setRelies(Object.fromEntries(comptes.map((c) => [c.cle, true]))); };
  return (
    <Feuille ouverte={!retenu} onFermer={() => fermer('croix')} titre={comptes.length > 1 ? tr('cpro.titrePlus', { n: comptes.length }) : tr('cpro.titre')} z={deps.z} attrs={{ 'data-mpro': String(comptes.length) }}>
      <div className="vrm-mpro" data-mpro-scene="">
        <div className="vrm-mpro-avatars" data-mpro-n={String(Math.min(comptes.length, 3))}>
          {comptes.slice(0, 3).map((c, i) => (
            <span key={c.cle} className="vrm-mpro-av" style={{ '--i': i }} data-mpro-compte={c.cle}>
              <span className="vrm-mpro-photo">
                <AvatarCompte compte={{ uid: c.ref, ref: c.ref, login: nomDe(c) || NOM_SITE[c.site], site: c.site, type: 'particulier' }} taille={56}/>
                <i className="vrm-mpro-badge" data-mpro-badge="">{tr('cpro.badge')}</i>
              </span>
              <span className={'vrm-mpro-nom' + (nomDe(c) ? ' vrm-sensible' : '')} data-mpro-nom={nomDe(c) ? 'lu' : 'passu'}>{nomDe(c) || tr('cpro.ceCompte', { site: NOM_SITE[c.site] })}</span>
            </span>
          ))}
        </div>
        {autres > 0 ? <p className="vrm-mpro-autres" data-mpro-autres={String(autres)}>{tr(autres > 1 ? 'cpro.etAutres' : 'cpro.etAutre', { n: autres })}</p> : null}
        <p className="vrm-mpro-lu">{tr('cpro.lu', { site: [...new Set(comptes.map((c) => NOM_SITE[c.site]))].join(' · ') })}</p>
        <div className="vrm-mpro-change" data-mpro-change={neutre ? 'neutre' : 'fr'}>
          <b>{tr('cpro.change')}</b>
          {lignes.map((k, i) => <span key={k} className="vrm-mpro-ligne" style={{ '--i': i }} data-mpro-ligne={k}>{tr(k)}</span>)}
        </div>
        <div className="vrm-mpro-actions">
          {connue ? (tousRelies
            ? <span className="vrm-mpro-relie" data-mpro-relie="">{tr('cpro.relie', { nom: nomE })}</span>
            : comptes.length > 1
              ? <Bouton variante="plein" large onClick={tous} attrs={{ 'data-mpro-relier': 'tous' }}>{tr('cpro.relier', { nom: nomE })}</Bouton>
              : <Bouton variante="plein" large onClick={() => relier(comptes[0])} attrs={{ 'data-mpro-relier': comptes[0].cle }}>{tr('cpro.relier', { nom: nomE })}</Bouton>)
            : <Bouton variante="plein" large onClick={() => { fermer('saisir'); deps.ouvrirFactures && deps.ouvrirFactures(); }} attrs={{ 'data-mpro-saisir': '' }}>{tr('cpro.saisir')}</Bouton>}
          <Bouton variante="texte" onClick={() => fermer('plusTard')} attrs={{ 'data-mpro-fermer': '' }}>{tr('cpro.plusTard')}</Bouton>
        </div>
        <Pourquoi>{tr(neutre ? 'cpro.pourquoiNeutre' : 'cpro.pourquoi')}</Pourquoi>
      </div>
    </Feuille>
  );
}
