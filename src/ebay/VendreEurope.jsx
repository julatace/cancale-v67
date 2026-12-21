// ── src/ebay/VendreEurope.jsx — « Vendre en Europe » (9 déc., Julien : « fais des trucs de ouf pour eBay ») ─────────
// Une annonce eBay.fr EN EUROS, aussi sur eBay.de, .it, .es — zone euro SEULEMENT (GBP/USD jamais proposés ni convertis,
// la règle : src/ebay/europe.js `siteEurope`). Même prix en euros, port payé par l'acheteur (livraison gérée par eBay :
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
import './espace-ebay.css';

const eur = (c) => (Number.isInteger(c) ? monnaie(c / 100, 'EUR') : '—');
const numDeSku = (sku) => { const m = /^VRM-([A-Za-z]?\d{1,6})$/i.exec(String(sku || '').trim()); return m ? m[1].toUpperCase() : ''; };
const prixC = (p) => { const n = Number(String(p == null ? '' : p).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
const NOMS_SITES = { DE: 'eBay.de', IT: 'eBay.it', ES: 'eBay.es' };
const GESTES_REFUS = new Set(['prix-change', 'deja', 'compte-pas-eligible', 'aspects', 'titre-long']);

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
  const corps = () => ({ site: site.site, itemId: source.itemId, titre: titre.trim(), description, aspects, prixVuC: source.prixC, ...corpsCompte() });
  const phraseRefus = (j) => (j && GESTES_REFUS.has(j.reason) ? tr('ebayEurope.err.' + j.reason) : (j && j.error) || tr('ebayEurope.err.autre'));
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
    const ok = await confirmer({ title: tr('ebayEurope.conf.titre', { site: site.nom, prix: eur(source.prixC) }), desc: tr('ebayEurope.conf.desc'), ok: tr('ebayEurope.conf.ok'), cancel: tr('ebayEurope.annuler') });
    if (!ok) return;
    const { j } = await appel({ action: 'europepublier', ...corps(), confirme: true });
    if (j && j.ok) { surPubliee(site.site, j); onFermer(); } else setMsg(phraseRefus(j));
  };
  const long = titre.trim().length;
  const requisVides = (site.aspects || []).filter((a) => a.requis && !String(aspects[a.nom] || '').trim());
  return (
    <Feuille ouverte onFermer={onFermer} titre={site.nom} detente="pleine" attrs={{ 'data-europe-feuille': site.site }}
      pied={<Bouton variante="plein" large onClick={publier} indisponible={!long || long > TITRE_MAX || !description.trim() || requisVides.length > 0}
        raison={requisVides.length ? tr('ebayEurope.err.aspects') : ''} attrs={{ 'data-europe-publier': site.site }}>{tr('ebayEurope.publier')} · {eur(source.prixC)}</Bouton>}>
      <div className="ebt-europe-feuille">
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
          {frais !== undefined ? <span data-europe-frais={frais == null ? 'passu' : frais}>{frais == null ? tr('ebayEurope.fraisPasSu') : tr('ebayEurope.frais', { frais: eur(frais) })}</span> : null}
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
