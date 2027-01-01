// ── LA FEUILLE « PUBLIER AILLEURS » (5 nov.) — règle : src/publierAilleurs.js ─
// Un article (son N°), trois sites (Leboncoin, Vestiaire, eBay), quatre étapes
// visibles par site : Vérifier · Ce qui part · Publier · Suivi. Ce qui partira
// est MONTRÉ avant (titre, prix, photos, description, la référence qui porte le
// N°) ; ce qui manque est DIT avec son geste ; « Publier » ouvre le moteur
// existant du site sur CET article (fiche Leboncoin, formulaire eBay, ligne
// Vestiaire) — cette feuille n'envoie rien elle-même. Aucune couleur hors
// l'ambre d'un geste à faire (§7).
import { tr } from './i18n/index.js';   // (20 nov.) « Publier dans l'extension »
import React from 'react';
import { createPortal } from 'react-dom';
import { ETATS_PUBLIER, frisePublication, etapeCourante } from './publierAilleurs.js';
import { TITRE_MAX } from './verifAnnonce.js';
import { LogoSite } from './SelecteurSites.jsx';
import { EtatSite, etatVisuelSite } from './plateformes/MarqueSite.jsx';
import { ApercuAnnonce } from './plateformes/ApercuSite.jsx';   // (15 déc., rendu-sites) l'aperçu à la manière du site, l'état dit par un mot
import { nomPlateforme } from './plateformes.js';
import './styles-annonces-outils.css';
import './styles-publier-ailleurs.css';
import './styles-publier-ailleurs-feuille.css';   // (20 nov.) la feuille, à la demande (budget de démarrage)
import { EncartPhotosAutresComptes } from './PhotosEntreComptes.jsx';   // (11 nov., lot photos-comptes)
import { BoutonIcone as BoutonIconeNatif } from './natif/Bouton.jsx';
import { Glyphe as GlypheNatif } from './natif/icones.jsx';
import { useFaitsAgir, agirMaintenant } from './agir/porte.js';
import ChoixAnnonce from './publier/ChoixAnnonce.jsx';   // (20 déc., autre-site) « Une annonce déjà en ligne » : tous sites, la recherche
import { PasConnectee, attrsPorte, compteLbcOuvertAgir } from './agir/Agir.jsx';
// (1er déc., agir-connecte-partout) Publier sur Leboncoin / Vestiaire passe par l'extension : la PORTE d'avance (Leboncoin : un
// compte ouvert par une extension connectée, ou le panneau d'ici ; Vestiaire : le panneau d'ici). eBay : l'écran eBay, pas ici.
function usePortePublier(site) {
  const f = useFaitsAgir();
  if (site === 'leboncoin') return compteLbcOuvertAgir(f) ? { ok: true } : agirMaintenant('leboncoin', '*', 'publier', 'panneau');
  if (site === 'vestiaire') return agirMaintenant('vestiaire', '*', 'publier', 'panneau');
  return { ok: true };
}

const eur = (n) => (n == null ? '—' : `${(Math.round(n * 100) / 100).toFixed(Number.isInteger(n) ? 0 : 2).replace('.', ',')}\u00a0€`);
const MAX_TITRE = { leboncoin: TITRE_MAX.lbc, ebay: TITRE_MAX.ebay, vestiaire: null };
// (29 déc., revue vinted-annonces) Chaque texte visible par `tr()` (5 langues) : la règle (src/publierAilleurs.js) rend des CODES
// (site, état, étape, manque), traduits ici ; un manque d'une autre règle (src/verifAnnonce.js) garde son texte.
const verbe = (site) => tr('pa.verbe.' + site);
const MANQUES_TR = new Set(['numero', 'retire', 'hors-vinted', 'prix-absent']);
const etatMot = (etat) => (ETATS_PUBLIER[etat] ? tr('pa.etat.' + etat) : '');
const texteManque = (m, ap) => (MANQUES_TR.has(m.code) ? { texte: tr('pa.manque.' + m.code), geste: tr('pa.manque.' + m.code + '.geste', { ref: (ap && ap.ref) || 'VRM-{n°}' }) } : { texte: m.texte, geste: m.geste });

function CarteSite({ c, ouvertDefaut, onPublier, Photo }) {
  const [ouvert, setOuvert] = React.useState(!!ouvertDefaut);
  const nom = nomPlateforme(c.site);
  const frise = frisePublication(c.etat, c.manques);
  const ici = etapeCourante(c.etat, c.manques);
  const vP0 = usePortePublier(c.site);
  const vP = c.site !== 'ebay' && c.etat !== 'publiee' ? vP0 : { ok: true };   // « Voir » n'est pas un geste : jamais éteint
  // (18 déc., publier-relier-gestes n°3) Déjà dans la file (lu, `c.enFile`) : « Publier » éteint, le mot à côté — pas de double envoi.
  const bloque = c.manques.some((m) => m.bloque) || !vP.ok || !!c.enFile;
  const ap = c.apercu || {};
  const max = MAX_TITRE[c.site];
  const fini = c.etat === 'vue-en-ligne';
  return (
    <section className="vrm-pa-site" data-pa-site={c.site} data-pa-etat={c.etat} data-pa-etape={ici} aria-label={nom}>
      <header className="vrm-pa-site-tete">
        <span className="vrm-pa-site-nom"><LogoSite site={c.site}/>{nom}</span>
        <span className="vrm-pa-etat" data-pa-etat-libelle={c.etat} data-ton={bloque && !fini ? 'geste' : undefined}>{etatVisuelSite(c.etat) && !(bloque && !fini) ? <EtatSite site={c.site} etat={c.etat} mot={etatMot(c.etat)} avecMarque={false}/> : etatMot(c.etat)}</span>
      </header>
      <ol className="vrm-pa-frise" aria-label={tr('pa.etapesSur', { nom })}>
        {frise.map((e, i) => (
          <li key={e.cle} data-pa-etape-cle={e.cle} data-pa-etape-etat={e.etat} aria-current={e.etat === 'ici' ? 'step' : undefined}>
            <span className="vrm-pa-pastille" aria-hidden="true">{e.etat === 'fait' ? '✓' : e.etat === 'a-corriger' ? '!' : i + 1}</span>
            <span className="vrm-pa-etape-nom">{tr('pa.etape.' + e.cle)}</span>
          </li>
        ))}
      </ol>
      {c.manques.length
        ? <ul className="vrm-pa-manques" data-pa-manques={c.manques.length}>
            {c.manques.map((m) => { const t = texteManque(m, ap); return (
              <li key={m.code} data-pa-manque={m.code} data-bloque={m.bloque ? '1' : '0'}>
                <b>{t.texte}</b><small>{t.geste}</small>
              </li>
            ); })}
          </ul>
        : <p className="vrm-pa-rien" data-pa-rien-ne-manque="">{tr('pa.rienNeManque')}</p>}
      <div className="vrm-pa-apercu" data-pa-apercu={ouvert ? 'ouvert' : 'ferme'}>
        <button type="button" className="vrm-pa-apercu-bouton" aria-expanded={ouvert} data-pa-apercu-bouton={c.site} onClick={() => setOuvert((v) => !v)}>
          <span>{tr('pa.cePart')}</span><span aria-hidden="true">{ouvert ? '−' : '+'}</span>
        </button>
        {ouvert ? (
          <>
          {/* (15 déc., rendu-sites) L'annonce telle qu'elle apparaîtra sur le site (src/plateformes/MarqueSite.jsx `ApercuAnnonce`) :
              la disposition du site, dans les jetons de VRM. Titre, prix et photos y gardent leurs `data-pa-*`. */}
          <ApercuAnnonce site={c.site} ap={ap} Photo={Photo} parts={{ titre: { 'data-pa-titre': '' }, prix: { 'data-pa-prix': ap.prix == null ? '' : String(ap.prix) }, photos: { 'data-pa-photos': ap.nPhotos || 0 } }}/>
          <dl className="vrm-pa-dl">
            {max && ap.titre ? <div><dt>{tr('site.apercu.longueur')}</dt><dd><small data-pa-titre-long={ap.titre.length}>{ap.titre.length}/{max}</small></dd></div> : null}
            {ap.nPhotos > 1 || ap.photosEcartees > 0 ? <div><dt>{tr('site.apercu.photosCourt')}</dt><dd>
              {ap.nPhotos ? <span className="vrm-pa-vignettes">{ap.photos.slice(0, 6).map((u) => <span key={u} className="vrm-pa-vignette">{Photo ? Photo(u) : null}</span>)}{ap.nPhotos > 6 ? <span className="vrm-pa-plus">+{ap.nPhotos - 6}</span> : null}</span> : tr('pa.aucunePhoto')}
              {ap.photosEcartees > 0 ? <small> · {tr('pa.deTrop', { n: ap.photosEcartees })}</small> : null}
            </dd></div> : null}
            <div><dt>N°</dt><dd data-pa-identite={ap.identite ? ap.identite.valeur : ''}>{ap.identite ? <><b>{ap.identite.valeur}</b> <small>{ap.identite.quoi.toLowerCase()} {ap.identite.ou}</small></> : '—'}</dd></div>
            <div className="vrm-pa-desc"><dt>{tr('pa.description')}</dt><dd data-pa-description="">{ap.description || '—'}</dd></div>
          </dl>
          </>
        ) : null}
      </div>
      <div className="vrm-pa-actions">
        {fini
          ? (c.lien ? <a className="vrm-ao-ouvrir" href={c.lien} target="_blank" rel="noopener noreferrer" data-pa-voir={c.site}>{tr('pa.voirAnnonce')}</a> : <span className="vrm-pa-rien">{tr('pa.enLigne')}</span>)
          : <><button type="button" className={ici === 'publier' ? 'vrm-ao-principal' : 'vrm-ao-second'} data-pa-publier={c.site} disabled={bloque} aria-disabled={bloque ? 'true' : undefined} {...(vP.ok ? {} : attrsPorte(vP, c.site, 'publier'))}
              onClick={() => { if (!bloque) onPublier(c.site); }}>
              {c.site !== 'ebay' && c.etat !== 'publiee' ? tr('actionsExt.publier') : c.etat === 'preparee' ? tr('pa.reprendreSur', { nom }) : c.etat === 'publiee' ? tr('pa.voirDans', { nom }) : verbe(c.site)}
            </button>{c.enFile ? <small className="vrm-pa-note" data-pa-en-file={c.enFile}>{tr(c.enFile === 'pris' ? 'fd.enFile.pris' : 'fd.enFile.attente')}</small> : vP.ok ? null : <PasConnectee verdict={vP}/>}</>}
        {c.etat === 'publiee' ? <small className="vrm-pa-note" data-pa-attente="">{tr('pa.vueProchaine', { nom })}</small> : null}
        {c.etat === 'pas-su' ? <small className="vrm-pa-note" data-pa-passu="">{tr(c.site === 'ebay' ? 'partout.raison.passuVerifie' : 'partout.raison.passuSite', { site: nom })}</small> : null}
      </div>
    </section>
  );
}

export default function PublierAilleurs({ paire = null, paires, lecture = false, cartes = [], partout = [], siteDemande = null, avis = '', onChoisir, onChanger, onPublier, onFermer, Photo, Retour, chercher, avant = null, choix = null }) {
  const [q, setQ] = React.useState('');
  React.useEffect(() => {
    const k = (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); onFermer(); } };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  }, [onFermer]);
  if (typeof document === 'undefined') return null;
  const ordre = siteDemande ? [...cartes].sort((a, b) => (a.site === siteDemande ? -1 : b.site === siteDemande ? 1 : 0)) : cartes;
  const liste = !paire && Array.isArray(paires) ? (chercher ? chercher(paires, q) : paires) : [];
  return createPortal(
    // (4 déc., audit-site-2, robot chaque-bouton) Au-dessus des pages poussées du natif (la fiche d'un article, 18000) : ouverte depuis
    // la fiche (« Ailleurs », « Publier sur… »), la feuille restait DESSOUS (voile commun à 9100) — invisible, le geste semblait mort.
    // Sous les feuilles natives (19000) et les confirmations (20000), qu'elle peut ouvrir.
    <div className="vrm-ao-voile" style={{ zIndex: 18100 }} data-publier-ailleurs={paire ? paire.num : 'choix'} onClick={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      {Retour ? <Retour fermer={onFermer}/> : null}
      <div className="vrm-ao-feuille vrm-pa-feuille" role="dialog" aria-modal="true" aria-label={tr('rhs.stock.ailleurs')}>
        <header className="vrm-ao-tete">
          <h2>{!paire && choix ? tr('pac.titre') : tr('rhs.stock.ailleurs')}</h2>
          {paire ? <span className="vrm-ao-num">N°{paire.num}</span> : null}
          <BoutonIconeNatif libelle={tr('partout.fermer')} icone={<GlypheNatif nom="close"/>} className="vrm-ao-x" onClick={onFermer} attrs={{ 'data-pa-fermer': "" }}/>
        </header>
        {/* (24 déc., rendu-sites M0) Le site VISÉ se voit dès le choix de l'article (« Vers ● Leboncoin ») : la feuille ne disait pas où elle publie. */}
        {!paire && !choix && siteDemande ? <p className="vrm-pa-vers" data-pa-vers={siteDemande}>{tr('pa.vers')}<LogoSite site={siteDemande}/>{nomPlateforme(siteDemande)}</p> : null}
        {!paire && choix ? <ChoixAnnonce annonces={choix.annonces} pasLus={choix.pasLus} cle={choix.cle} onChoisir={choix.onChoisir} Photo={Photo}/>
        : !paire ? (
          <div className="vrm-pa-choix" data-pa-choix-liste={Array.isArray(paires) ? liste.length : ''}>
            {avis ? <p className="vrm-ao-vide" data-pa-avis="">{avis}</p> : null}
            <input className="vrm-pa-cherche" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr('aox.numOuTitre')} aria-label={tr('td.chercherArticleNOu')} data-pa-cherche="" autoComplete="off"/>
            {paires === undefined ? <p className="vrm-ao-vide">…</p>
              : paires === null ? <p className="vrm-ao-vide" data-pa-passu-paires="">{tr('pa.passuPaires')}</p>
              : !liste.length ? <p className="vrm-ao-vide" data-pa-aucune="">{tr(q ? 'pa.aucuneNum' : 'pa.aucune')}</p>
              : <ul className="vrm-pa-paires">{liste.slice(0, 60).map((p) => (
                  <li key={p.id}><button type="button" data-pa-choix={p.id} data-pa-choix-num={p.num} onClick={() => onChoisir(p)}>
                    <span className="vrm-pa-paire-photo">{p.cover && Photo ? Photo(p.cover) : null}</span>
                    <span className="vrm-pa-paire-txt"><b>N°{p.num}</b><span>{p.title || '—'}</span></span>
                    <span className="vrm-pa-paire-prix">{eur(p.prix != null && p.prix !== '' ? Number(p.prix) : null)}</span>
                  </button></li>))}</ul>}
          </div>
        ) : (
          <>
            <div className="vrm-pa-article" data-pa-article={paire.id}>
              <span className="vrm-pa-paire-photo">{paire.cover && Photo ? Photo(paire.cover) : null}</span>
              <span className="vrm-pa-paire-txt"><b>{paire.title || '—'}</b>
                <span data-pa-partout={partout.join(',')} className={partout.length ? 'vrm-pa-partout-ligne' : undefined}>{partout.length ? <>{partout.map((s) => <EtatSite key={s} site={s} etat="en-ligne" mot={nomPlateforme(s)} className="vrm-pa-partout" attrs={{ title: tr('a11y.enLigneSur', { site: nomPlateforme(s) }), 'aria-label': tr('a11y.enLigneSur', { site: nomPlateforme(s) }) }}/>)}</> : lecture ? '…' : tr('pa.memeNumero')}</span>
              </span>
              {onChanger ? <button type="button" className="vrm-ao-second" data-pa-changer="" onClick={onChanger}>{tr('pa.changer')}</button> : null}
            </div>
            {/* (11 nov., lot photos-comptes) Une photo de cet article déjà EN LIGNE sur un AUTRE compte Vinted :
                l'encart ambre le dit (miniature, compte) ; publier reste possible (son choix). */}
            <EncartPhotosAutresComptes sources={[{ id: paire.id, compte: paire.uid || '' }]} photos={Array.isArray(paire.photos) ? paire.photos : []} Photo={Photo}/>
            {/* (28 nov.) AVANT de publier : relier l'achat, dire le prix minimum accepté (les contre-offres en partent). */}
            {avant ? <div className="vrm-pa-avant" data-pa-avant="">{avant}</div> : null}
            {lecture ? <p className="vrm-ao-vide" data-pa-lecture="">{tr('pa.lectureSites')}</p> : null}
            {ordre.map((c) => <CarteSite key={c.site + ':' + paire.id} c={c} ouvertDefaut={c.site === siteDemande} onPublier={onPublier} Photo={Photo}/>)}
          </>
        )}
      </div>
    </div>, document.body);
}
