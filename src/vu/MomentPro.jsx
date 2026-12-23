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
//   · L'ANIMATION (rare, une fois : le budget « plaisir ») : la feuille monte ; l'avatar entre (scale .95 → 1, 320 ms) puis le
//     badge « Pro » se pose dessus (260 ms, à 360 ms), les trois lignes suivent à 60 ms d'écart. Transform et opacité seulement,
//     courbe ease-out forte. Mouvement réduit : des fondus, rien ne bouge.
// Les `data-mpro-*` sont ce que lisent les bancs.
import React from 'react';
import { tr } from '../i18n/index.js';
import { Feuille, Bouton, Pourquoi, AvatarCompte } from '../natif/index.js';
import { comptesProAMontrer, marquerVus, lierCompte, lireRegistre, CLE_COMPTES_PRO } from '../comptesEntreprise.js';
import { entrepriseConnue } from '../compteProSiret.js';
import './moment-pro.css';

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
        const registre = deps.load(CLE_COMPTES_PRO, null);
        const comptes = comptesProAMontrer({ typesVinted, typesEbay, registre });
        if (!comptes.length) return;
        const anciennes = { invoiceSettings: deps.load('vinted_invoice_settings', null), entreprises: deps.load('vinted_entreprises', null) };
        const connue = fiche !== undefined && fiche !== null && entrepriseConnue(fiche, anciennes);
        // Vinted sans entreprise : la feuille « Bravo » d'abord (une fois). eBay sans entreprise : ce moment, avec « Saisir ».
        const montres = connue ? comptes : comptes.filter((c) => c.site === 'ebay');
        if (!montres.length) return;
        const nom = (fiche && typeof fiche.nom === 'string' && fiche.nom.trim()) || '';
        if (mort || fermeCetteSession) return;
        if (occupe()) { t = setTimeout(essai, DELAI_MS); return; }   // un formulaire s'est ouvert pendant la lecture
        setEtat({ comptes: montres, nom, connue, logins: deps.logins ? deps.logins() : {} });
      } catch (_) {}
    };
    t = setTimeout(essai, DELAI_MS);
    return () => { mort = true; clearTimeout(t); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!etat || ferme) return null;
  const { comptes, nom, connue, logins } = etat;
  const nomE = nom || tr('cpro.monEntreprise');
  const fermer = () => {
    fermeCetteSession = true;
    deps.save(CLE_COMPTES_PRO, marquerVus(deps.load(CLE_COMPTES_PRO, null), comptes.map((c) => c.cle)));
    setFerme(true);
  };
  const relier = (c) => {
    const r = lierCompte(deps.load(CLE_COMPTES_PRO, null), c.cle, { parToucher: true });
    deps.save(CLE_COMPTES_PRO, lireRegistre(r));
    setRelies((x) => ({ ...x, [c.cle]: true }));
  };
  const tous = () => { let r = deps.load(CLE_COMPTES_PRO, null); for (const c of comptes) r = lierCompte(r, c.cle, { parToucher: true }); deps.save(CLE_COMPTES_PRO, lireRegistre(r)); setRelies(Object.fromEntries(comptes.map((c) => [c.cle, true]))); };
  const tousRelies = comptes.every((c) => relies[c.cle] || deps.estRelie(c.cle));
  return (
    <Feuille ouverte={!retenu} onFermer={fermer} titre={comptes.length > 1 ? tr('cpro.titrePlus', { n: comptes.length }) : tr('cpro.titre')} z={deps.z} attrs={{ 'data-mpro': String(comptes.length) }}>
      <div className="vrm-mpro" data-mpro-scene="">
        <div className="vrm-mpro-avatars">
          {comptes.slice(0, 3).map((c, i) => (
            <span key={c.cle} className="vrm-mpro-av" style={{ '--i': i }} data-mpro-compte={c.cle}>
              <AvatarCompte compte={{ uid: c.ref, ref: c.ref, login: logins[c.cle] || c.ref, site: c.site, type: 'particulier' }} taille={56}/>
              <i className="vrm-mpro-badge" data-mpro-badge="">{tr('cpro.badge')}</i>
            </span>
          ))}
        </div>
        <p className="vrm-mpro-lu">{tr('cpro.lu', { site: [...new Set(comptes.map((c) => NOM_SITE[c.site]))].join(' · ') })}</p>
        <div className="vrm-mpro-change" data-mpro-change="">
          <b>{tr('cpro.change')}</b>
          {['cpro.c1', 'cpro.c2', 'cpro.c3'].map((k, i) => <span key={k} className="vrm-mpro-ligne" style={{ '--i': i }}>{tr(k)}</span>)}
        </div>
        <div className="vrm-mpro-actions">
          {connue ? (tousRelies
            ? <span className="vrm-mpro-relie" data-mpro-relie="">{tr('cpro.relie', { nom: nomE })}</span>
            : comptes.length > 1
              ? <Bouton variante="plein" large onClick={tous} attrs={{ 'data-mpro-relier': 'tous' }}>{tr('cpro.relier', { nom: nomE })}</Bouton>
              : <Bouton variante="plein" large onClick={() => relier(comptes[0])} attrs={{ 'data-mpro-relier': comptes[0].cle }}>{tr('cpro.relier', { nom: nomE })}</Bouton>)
            : <Bouton variante="plein" large onClick={() => { fermer(); deps.ouvrirFactures && deps.ouvrirFactures(); }} attrs={{ 'data-mpro-saisir': '' }}>{tr('cpro.saisir')}</Bouton>}
          <Bouton variante="texte" onClick={fermer} attrs={{ 'data-mpro-fermer': '' }}>{tr('cpro.plusTard')}</Bouton>
        </div>
        <Pourquoi>{tr('cpro.pourquoi')}</Pourquoi>
      </div>
    </Feuille>
  );
}
