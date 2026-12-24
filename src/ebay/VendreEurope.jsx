// ── src/ebay/VendreEurope.jsx — « Vendre en Europe » (9 déc., Julien : « fais des trucs de ouf pour eBay ») ─────────
// Une annonce eBay.fr EN EUROS, aussi sur eBay.de, .it, .es et (23 déc.) eBay.co.uk — la règle : src/ebay/europe.js
// `siteEurope`. Prix PAR PAYS (src/ebay/europePrix.js) : SA règle en euros, SON prix en livres saisi, jamais converti ;
// dollars jamais proposés. Port payé par l'acheteur (livraison gérée par eBay :
// la politique d'expédition DU site, jamais « livraison gratuite », jamais d'étiquette achetée — CLAUDE.md §2.8).
// Titre et description traduits SUR L'APPAREIL par le traducteur intégré du navigateur (API Translator, aucune clé,
// aucune IA serveur — §2.9 du 28 nov.) ; sans lui, la phrase le dit et il traduit à la main. Il RELIT tout.
// Une publication = SON toucher, un site à la fois, le même SKU `VRM-{n°}` ; la confirmation dit le prix, que le port
// est payé par l'acheteur et qu'une vente sur un site retire les autres (fait par le serveur à la relecture des
// commandes, par identité : api/_lib/ebay-europe.js `retirerFreresEurope`).
// Le serveur rejoue TOUT (prix relu chez eBay = prix vu, politique, copie déjà là) : rien ne part sur la foi de l'écran.
// Props : annonces (undefined en cours · null pas su · [...] ses annonces `ebay_listings`), appel(corps) ⇒ { code, j },
//         corpsCompte() ⇒ { compte… }, confirmer(opts) ⇒ bool.
import React from 'react';
import { Groupe, Rangee, Bouton, Feuille, Pourquoi, Vignette, Plaque } from '../natif/index.js';
import { tr, monnaie } from '../i18n/index.js';
import { TITRE_MAX } from './europe.js';
import { traductionPresente } from '../TraduireLocal.jsx';
// (23 déc., ebay-innov chantier 7) LE PRIX ET LE PORT PAR PAYS : SA règle (euros) ou SON prix en livres (eBay.co.uk), SA
// politique d'expédition — la même règle que le serveur (src/ebay/europePrix.js), qui la refait avant d'envoyer.
import { prixSurSite, reglePays, centimesSaisis, POURCENT_MIN, POURCENT_MAX } from './europePrix.js';
import { ajouterTextes } from '../i18n/index.js';
import fr from '../i18n/langues/fr/ebayInnov.js';
import en from '../i18n/langues/en/ebayInnov.js';
import es from '../i18n/langues/es/ebayInnov.js';
import it from '../i18n/langues/it/ebayInnov.js';
import de from '../i18n/langues/de/ebayInnov.js';
import './espace-ebay.css';
import './innov.css';

ajouterTextes({ fr, en, es, it, de });   // les textes du lot ebay-innov, chargés avec la page

const eur = (c, devise = 'EUR') => (Number.isInteger(c) ? monnaie(c / 100, devise) : '—');
const numDeSku = (sku) => { const m = /^VRM-([A-Za-z]?\d{1,6})$/i.exec(String(sku || '').trim()); return m ? m[1].toUpperCase() : ''; };
const prixC = (p) => { const n = Number(String(p == null ? '' : p).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
const NOMS_SITES = { FR: 'eBay.fr', DE: 'eBay.de', IT: 'eBay.it', ES: 'eBay.es', BE: 'eBay.be', NL: 'eBay.nl', AT: 'eBay.at', IE: 'eBay.ie', GB: 'eBay.co.uk' };
const GESTES_REFUS = new Set(['prix-change', 'deja', 'compte-pas-eligible', 'aspects', 'titre-long', 'prix-livres', 'choix-port-offert', 'choix-absent']);
const MODES = ['meme', 'pourcent', 'montant'];

// Traduire sur l'appareil (pure, le traducteur passé en argument pour les bancs). Rend le texte traduit, ou null
// (pas de traducteur, langue indisponible, échec) — jamais un texte à moitié traduit.
export async function traduireSurAppareil(textes, de, vers, T = (typeof window !== 'undefined' ? window.Translator : null)) {
  if (!T || typeof T.create !== 'function' || !de || !vers || de === vers) return null;
  try {
    if (typeof T.availability === 'function' && (await T.availability({ sourceLanguage: de, targetLanguage: vers })) === 'unavailable') return null;
    const t = await T.create({ sourceLanguage: de, targetLanguage: vers });
    const r = [];
    for (const x of textes) r.push(x ? String(await t.translate(String(x))) : '');
    if (typeof t.destroy === 'function') t.destroy();
    return r;
  } catch (_) { return null; }
}

// La feuille d'UN site : relire, traduire, vérifier, publier.
function FeuilleSite({ source, site, onFermer, appel, corpsCompte, confirmer, surPubliee }) {
  const [titre, setTitre] = React.useState(source.titre || '');
  const [description, setDescription] = React.useState(source.description || '');
  const [aspects, setAspects] = React.useState(() => Object.fromEntries((site.aspects || []).map((a) => [a.nom, a.valeur || ''])));
  const [trad, setTrad] = React.useState(traductionPresente() ? '' : 'absent');
  const [frais, setFrais] = React.useState(undefined);       // undefined pas vérifié · null pas dit · centimes
  const [msg, setMsg] = React.useState('');
  const livres = site.devise === 'GBP';
  const r0 = reglePays(site.site, site.regle);
  const [mode, setMode] = React.useState(livres ? 'saisi' : r0.mode);
  const [valeur, setValeur] = React.useState(r0.mode === 'pourcent' ? String(r0.valeur) : r0.mode === 'montant' ? String(r0.valeur / 100).replace('.', ',') : '');
  const [saisi, setSaisi] = React.useState('');
  const [politique, setPolitique] = React.useState(site.politique ? site.politique.id : '');
  // SA règle, lue strictement : un écart illisible n'est jamais deviné (le prix reste celui d'origine et l'écran le dit).
  const regle = livres ? null : mode === 'pourcent' ? { mode, valeur: Number(valeur) } : mode === 'montant' ? { mode, valeur: (() => { const neg = /^\s*-/.test(valeur); const c = centimesSaisis(String(valeur).replace(/^\s*[-+]/, '')); return c == null ? NaN : neg ? -c : c; })() } : { mode: 'meme' };
  const regleLue = livres ? null : reglePays(site.site, regle);
  const ecartIllisible = !livres && mode !== 'meme' && regleLue.mode === 'meme';
  const px = prixSurSite({ site: site.site, prixSourceC: source.prixC, regle: regleLue, saisiC: livres ? centimesSaisis(saisi) : null });
  const devise = livres ? 'GBP' : 'EUR';
  const corps = () => ({ site: site.site, itemId: source.itemId, titre: titre.trim(), description, aspects, prixVuC: px.ok ? px.prixC : 0,
    ...(livres ? { prixSaisiC: px.ok ? px.prixC : null } : { regle: regleLue }), politiqueId: politique, ...corpsCompte() });
  const phraseRefus = (j) => (j && GESTES_REFUS.has(j.reason) ? tr(['prix-livres', 'choix-port-offert', 'choix-absent'].includes(j.reason) ? 'ebi.eu.err.' + j.reason : 'ebayEurope.err.' + j.reason) : (j && j.error) || tr('ebayEurope.err.autre'));
  const traduire = async () => {
    setTrad('encours');
    const r = await traduireSurAppareil([titre, description], source.langue || 'fr', site.langue);
    if (!r) { setTrad('ko'); return; }
    setTitre(r[0].slice(0, TITRE_MAX)); setDescription(r[1]); setTrad('faite'); setFrais(undefined);
  };
  const verifier = async () => {
    setMsg('');
    const { j } = await appel({ action: 'europeverif', ...corps() });
    if (j && j.ok) setFrais(Number.isInteger(j.fraisC) ? j.fraisC : null); else setMsg(phraseRefus(j));
  };
  const publier = async () => {
    setMsg('');
    if (!px.ok) return;
    const ok = await confirmer({ title: tr('ebayEurope.conf.titre', { site: site.nom, prix: eur(px.prixC, devise) }), desc: tr(livres ? 'ebi.eu.conf.livres' : 'ebi.eu.conf.euros'), ok: tr('ebayEurope.conf.ok'), cancel: tr('ebayEurope.annuler') });
    if (!ok) return;
    const { j } = await appel({ action: 'europepublier', ...corps(), confirme: true });
    if (j && j.ok) { surPubliee(site.site, j); onFermer(); } else setMsg(phraseRefus(j));
  };
  const long = titre.trim().length;
  const requisVides = (site.aspects || []).filter((a) => a.requis && !String(aspects[a.nom] || '').trim());
  return (
    <Feuille ouverte onFermer={onFermer} titre={site.nom} detente="pleine" attrs={{ 'data-europe-feuille': site.site }}
      pied={<Bouton variante="plein" large onClick={publier} indisponible={!long || long > TITRE_MAX || !description.trim() || requisVides.length > 0 || !px.ok || ecartIllisible}
        raison={requisVides.length ? tr('ebayEurope.err.aspects') : !px.ok ? tr('ebi.eu.prix.' + (px.raison || 'a-saisir')) : ''} attrs={{ 'data-europe-publier': site.site }}>{tr('ebayEurope.publier')} · {px.ok ? eur(px.prixC, devise) : '—'}</Bouton>}>
      <div className="ebt-europe-feuille">
        <fieldset className="ebt-europe-prix" data-europe-prix={site.site} data-europe-prix-c={px.ok ? px.prixC : ''} data-europe-devise={devise}>
          <legend>{tr('ebi.eu.prix.titre')}</legend>
          {livres ? (
            <label className="ebt-europe-champ">
              <span>{tr('ebi.eu.prix.livres')}</span>
              <input className="ebt-europe-saisie" inputMode="decimal" value={saisi} placeholder="0,00" onChange={(e) => { setSaisi(e.target.value); setFrais(undefined); }} data-europe-livres={site.site}/>
            </label>
          ) : (<>
            <div className="ebt-europe-modes" role="radiogroup" aria-label={tr('ebi.eu.prix.titre')}>
              {MODES.map((m) => <button key={m} type="button" role="radio" aria-checked={mode === m} className="ebt-europe-mode" data-europe-mode={m}
                onClick={() => { setMode(m); setFrais(undefined); }}>{tr('ebi.eu.mode.' + m)}</button>)}
            </div>
            {mode !== 'meme' ? (
              <label className="ebt-europe-champ">
                <span>{tr(mode === 'pourcent' ? 'ebi.eu.ecart.pourcent' : 'ebi.eu.ecart.montant', { min: POURCENT_MIN, max: POURCENT_MAX })}</span>
                <input className="ebt-europe-saisie" inputMode="decimal" value={valeur} placeholder={mode === 'pourcent' ? '+10' : '+5'} onChange={(e) => { setValeur(e.target.value); setFrais(undefined); }} data-europe-ecart={site.site}/>
              </label>
            ) : null}
          </>)}
          <p className="ebt-europe-prix-final" role="status">
            <b data-europe-prix-final="">{px.ok ? eur(px.prixC, devise) : '—'}</b>
            <span>{ecartIllisible ? tr('ebi.eu.ecart.illisible') : px.ok ? (livres ? tr('ebi.eu.prix.tonPrix') : mode === 'meme' ? tr('ebi.eu.prix.meme', { prix: eur(source.prixC) }) : tr('ebi.eu.prix.regle', { prix: eur(source.prixC) })) : tr('ebi.eu.prix.' + (px.raison || 'a-saisir'))}</span>
          </p>
          {Array.isArray(site.politiques) && site.politiques.length > 1 ? (
            <label className="ebt-europe-champ">
              <span>{tr('ebi.eu.port')}</span>
              <select className="ebt-europe-saisie" value={politique} onChange={(e) => { setPolitique(e.target.value); setFrais(undefined); }} data-europe-politique={site.site}>
                {site.politiques.map((p) => <option key={p.id} value={p.id}>{p.nom || p.id}</option>)}
              </select>
            </label>
          ) : site.politique ? <p className="ebt-europe-note">{tr('ebi.eu.portUn', { nom: site.politique.nom || site.politique.id })}</p> : null}
          <Pourquoi>{tr(livres ? 'ebi.eu.pourquoi.livres' : 'ebi.eu.pourquoi.euros')}</Pourquoi>
        </fieldset>
        <div className="ebt-europe-trad" data-europe-trad={trad || 'pret'}>
          {trad === 'absent' ? <p className="ebt-europe-note">{tr('ebayEurope.trad.absent')}</p>
            : <Bouton variante="teinte" onClick={traduire} chargement={trad === 'encours'} attrs={{ 'data-europe-traduire': site.site }}>{tr('ebayEurope.traduire')}</Bouton>}
          {trad === 'ko' || trad === 'faite' || trad === 'encours' ? <p className="ebt-europe-note" role="status">{tr('ebayEurope.trad.' + trad)}</p> : null}
        </div>
        <label className="ebt-europe-champ">
          <span data-europe-long={long}>{tr('ebayEurope.champTitre', { n: long })}</span>
          <input className="ebt-europe-saisie" value={titre} maxLength={TITRE_MAX} onChange={(e) => { setTitre(e.target.value); setFrais(undefined); }} data-europe-titre={site.site}/>
        </label>
        <label className="ebt-europe-champ">
          <span>{tr('ebayEurope.champDescription')}</span>
          <textarea className="ebt-europe-saisie" rows={6} value={description} onChange={(e) => { setDescription(e.target.value); setFrais(undefined); }} data-europe-description={site.site}/>
        </label>
        {(site.aspects || []).length ? (
          <fieldset className="ebt-europe-aspects">
            <legend>{tr('ebayEurope.aspects')}</legend>
            {site.aspects.map((a) => (
              <label key={a.nom} className="ebt-europe-champ">
                <span>{a.nom}{a.requis ? ' · ' + tr('ebayEurope.requis') : ''}</span>
                <input className="ebt-europe-saisie" value={aspects[a.nom] || ''} maxLength={65} onChange={(e) => setAspects((x) => ({ ...x, [a.nom]: e.target.value }))} data-europe-aspect={a.nom}/>
              </label>
            ))}
          </fieldset>
        ) : null}
        <div className="ebt-europe-verif">
          <Bouton variante="teinte" onClick={verifier} attrs={{ 'data-europe-verifier': site.site }}>{tr('ebayEurope.verifier')}</Bouton>
          {frais !== undefined ? <span data-europe-frais={frais == null ? 'passu' : frais}>{frais == null ? tr('ebayEurope.fraisPasSu') : tr('ebayEurope.frais', { frais: eur(frais, devise) })}</span> : null}
        </div>
        {msg ? <p className="ebt-europe-msg" role="alert" data-europe-msg="">{msg}</p> : null}
      </div>
    </Feuille>
  );
}

export default function VendreEurope({ annonces, appel, corpsCompte = () => ({}), confirmer }) {
  const [choisie, setChoisie] = React.useState('');
  const [prep, setPrep] = React.useState(undefined);         // undefined en cours · null pas su · { source, sites }
  const [raison, setRaison] = React.useState('');
  const [ouvert, setOuvert] = React.useState('');
  const [faites, setFaites] = React.useState({});
  const lire = React.useCallback(async (id) => {
    setPrep(undefined); setRaison('');
    const { j } = await appel({ action: 'europeprep', itemId: id, ...corpsCompte() });
    if (j && j.ok && j.source && Array.isArray(j.sites)) setPrep(j); else { setPrep(null); setRaison((j && j.error) || ''); }
  }, [appel, corpsCompte]);
  React.useEffect(() => { if (choisie) lire(choisie); }, [choisie, lire]);
  // Seulement ses annonces EN EUROS portant un N° : sans identité, une vente ailleurs ne saurait pas les retirer.
  // (23 déc.) eBay.co.uk rejoint les sites d'arrivée ; l'annonce d'ORIGINE reste en euros (rien n'est converti).
  const candidates = Array.isArray(annonces) ? annonces.filter((a) => a && a.itemId && numDeSku(a.sku) && (!a.currency || a.currency === 'EUR')).slice(0, 40) : annonces;
  const site = prep && ouvert ? prep.sites.find((s) => s.site === ouvert) : null;
  return (
    <section className="ebt-europe" data-europe={choisie ? (prep === undefined ? 'charge' : prep === null ? 'passu' : 'pret') : 'liste'}>
      <Groupe titre={tr('ebayEurope.titre')} pied={<Pourquoi>{tr('ebayEurope.pourquoi')}</Pourquoi>}>
        {!choisie ? (
          candidates === undefined ? <Rangee titre={tr('ebayEurope.lecture')} attrs={{ 'data-europe-liste': 'charge' }}/>
            : candidates === null ? <Rangee titre={tr('ebayEurope.passu')} attrs={{ 'data-europe-liste': 'passu' }}/>
              : !candidates.length ? <Rangee titre={tr('ebayEurope.aucune')} attrs={{ 'data-europe-liste': '0' }}/>
                : candidates.map((a) => (
                  <Rangee key={a.itemId} titre={a.title || a.itemId} lignes={2} plaque={<Plaque numero={numDeSku(a.sku)}/>} valeur={eur(prixC(a.price))}
                    vignette={a.photo ? <Vignette src={a.photo} taille={44}/> : null} onClick={() => setChoisie(a.itemId)} attrs={{ 'data-europe-annonce': a.itemId }}/>
                ))
        ) : prep === undefined ? <Rangee titre={tr('ebayEurope.lecture')}/>
          : prep === null ? (
            <>
              <Rangee titre={tr('ebayEurope.passu')} sousTitre={raison} sousLignes={3} attrs={{ 'data-europe-passu': '' }}/>
              <Rangee titre={tr('ebayEurope.reessayer')} onClick={() => lire(choisie)}/>
              <Rangee titre={tr('ebayEurope.autre')} onClick={() => setChoisie('')}/>
            </>
          ) : (
            <>
              <Rangee titre={prep.source.titre} plaque={<Plaque numero={prep.source.num}/>} sousTitre={tr('ebayEurope.sous')} sousLignes={2} valeur={eur(prep.source.prixC)} valeurForte
                vignette={prep.source.photo ? <Vignette src={prep.source.photo} taille={44}/> : null} attrs={{ 'data-europe-source': prep.source.itemId }}/>
              {prep.sites.map((s) => {
                const fait = faites[s.site];
                const etat = fait ? 'deja' : s.etat;
                const url = fait ? fait.url : s.url;
                return (
                  <Rangee key={s.site} titre={s.nom || NOMS_SITES[s.site] || s.site} sousTitre={fait ? tr('ebayEurope.publiee', { site: s.nom || NOMS_SITES[s.site] }) : tr('ebayEurope.etat.' + etat)} sousLignes={2}
                    valeur={etat === 'pret' ? (Number.isInteger(s.prixC) ? eur(s.prixC, s.devise || 'EUR') : s.devise === 'GBP' ? tr('ebi.eu.aPoser') : null) : null}
                    attrs={{ 'data-europe-site': s.site, 'data-europe-etat': etat }}
                    fin={etat === 'pret' ? <Bouton variante="teinte" taille="compact" onClick={() => setOuvert(s.site)} attrs={{ 'data-europe-preparer': s.site }}>{tr('ebayEurope.preparer')}</Bouton>
                      : etat === 'deja' && url ? <a className="ebt-lien" href={url} target="_blank" rel="noreferrer">{tr('ebayEurope.voir')}</a>
                        : etat === 'pas-su' ? <Bouton variante="texte" taille="compact" onClick={() => lire(choisie)}>{tr('ebayEurope.reessayer')}</Bouton> : null}/>
                );
              })}
              <Rangee titre={tr('ebayEurope.autre')} onClick={() => { setChoisie(''); setOuvert(''); }} attrs={{ 'data-europe-autre': '' }}/>
            </>
          )}
      </Groupe>
      {site ? <FeuilleSite key={site.site} source={prep.source} site={site} appel={appel} corpsCompte={corpsCompte} confirmer={confirmer}
        onFermer={() => setOuvert('')} surPubliee={(code, j) => setFaites((x) => ({ ...x, [code]: { url: j.url, itemId: j.itemId } }))}/> : null}
    </section>
  );
}
