// ── src/GestesPartout.jsx — « PARTOUT » SUR LA FICHE D'UN ARTICLE (3 déc. 2026, lot gestes-partout) ─────────────────────
// Julien : « un geste dans VRM, et chaque site le fait à sa façon, y compris eBay ». Les sites où CET article est en vente
// (par identité : `partoutDuNumero`, src/gestesSites.js) et, en un endroit, les quatre gestes : le prix, écrire aux
// intéressés, retirer / mettre en pause, republier.
// (3 déc., revue : « pas compréhensible », trop de texte) LA FORME :
//   · UNE GRILLE COMPACTE : une ligne par geste (icône, nom court) et, à droite, une PUCE par site de l'article (son logo),
//     dans l'un de trois états — disponible (plein) · éteint (pâli, cadenas) · « pas sur ce site » (contour, tiret). Toucher
//     la ligne ouvre SA feuille (le prix : la feuille « Changer le prix » existante), où vit le détail site par site ;
//   · UN BANDEAU par site quand plusieurs gestes y sont éteints pour la MÊME raison de la porte (`peutAgir`) : une phrase
//     courte (« Vinted : extension pas connectée », ≤ 8 mots), UN geste (Ouvrir Vinted, Régler, Relier…), la phrase
//     entière sous « Pourquoi ? ». Les puces de ce site sont alors seulement pâlies (la raison n'est pas répétée) ;
//   · dans la feuille d'un geste, une rangée éteinte dit une raison courte ; la phrase entière est sous « Pourquoi ? ».
// Les confirmations des chemins existants sont TOUTES gardées ; la suppression d'une annonce Vinted n'est jamais ici
// (« Retirer » sur Vinted = masquer, réversible). eBay : aucune étiquette achetée, aucune livraison touchée.
// Forme : les composants natifs (`Groupe`, `Rangee`, `Feuille`, `Pourquoi`, `LogoSite`) — aucune couleur ici (src/natif/fiche.css :
// jetons `--n-*` seulement, aucune animation).
import { plateformeCachee } from './plateformesVisibles.js';
import { LIEN_RELIER_EBAY } from './liensEcrans.js';   // (13 déc.) « Relier eBay » : un seul endroit
import React from 'react';
import { lazySur } from './chargementSur.js';
import { tr } from './i18n/index.js';
import { Groupe, Rangee, Glyphe, Feuille, Pourquoi, LogoSite } from './natif/index.js';
import { useFaitsAgir, agirMaintenant, envoyerSerie, republierDansApp } from './agir/porte.js';
import { texteRaison, issueTexte, pauseLbcAgir } from './agir/Agir.jsx';
import { ouvrirPanneau, DOMAINES_PANNEAU } from './ouvrirPanneau.js';
import { GESTES_PARTOUT, SITES_PARTOUT, gesteDe, celluleGeste, porteDe, bandeauxPartout } from './gestesSites.js';
import { askConfirm, askChoix, toast, appelEbay, corpsCompteEbay, SUPABASE_URL, sbAuth, withOwner, AUTH, chargerPhotoBoite } from './App.jsx';
import { lirePhotosArticleLbc, garderPlanLbc } from './republier/photosLbc.js';   // (21 déc., repub-lbc-photos) SES retouches, aussi sur Leboncoin
import { cleArticle } from './republier/photosRepub.js';
// (21 déc., repub-lbc-photos, ext. `repubretoucheslbc`) « Republier » d'une annonce Leboncoin : la feuille « Republier » de l'app (SES
// photos, retouchables), puis le panneau de l'extension où C'EST LUI qui confirme. Chargée à la demande.
const ChoixRepublierLazy = lazySur(() => import('./agir/ChoixRepublier.jsx'));   // (21 déc.) lazySur, jamais React.lazy nu (audit-ouverture)
import './natif/fiche.css';
import './natif/ile.css';   // la feuille d'un geste est une île noire (style de l'île dynamique)   // la grille « Partout » vit avec les autres sections de la fiche

const NOM = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };
const ICONE = { prix: 'tag', ecrire: 'chat', retirer: 'eyeOff', republier: 'sync' };
const eur = (c) => (Number.isInteger(c) ? `${(c / 100).toFixed(c % 100 ? 2 : 0).replace('.', ',')} €` : '—');
const REMISES = [10, 15, 20];
const aller = (q) => { try { window.dispatchEvent(new CustomEvent('vrm:aller', { detail: q })); } catch (_) {} };

// LES ENVOIS — chacun le chemin existant que nomme la table (src/gestesSites.js), sur SON toucher.
export function faireGeste(geste, a, { num = '', onPrix } = {}) {
  const site = a.site;
  if (geste === 'prix') { if (onPrix) onPrix(); return Promise.resolve(); }
  if (geste === 'ecrire') {
    // Vinted, Leboncoin, Vestiaire : le panneau de l'extension sur les intéressés de CETTE annonce (son identifiant), SON clic là-bas.
    if (site === 'vinted' || site === 'leboncoin' || site === 'vestiaire') { ouvrirPanneau({ site, page: 'favoris', action: 'envoyer', compte: a.compte, ids: [String(a.id)] }); return Promise.resolve(); }
    if (site === 'ebay') return (async () => {
      const remise = await askChoix({ title: tr('gp.ebay.remise'), options: REMISES.map((r) => [String(r), tr('gp.ebay.remiseN', { n: r, prix: eur(Math.round(a.prixC * (100 - r) / 100)) })]), cancel: tr('gp.annuler') });
      if (!remise) return;
      const ok = await askConfirm({ title: tr('gp.ebay.offreTitre', { n: remise }), desc: tr('gp.ebay.offreDesc', { prix: eur(a.prixC) }), ok: tr('gp.ebay.offreOui'), cancel: tr('gp.annuler') });
      if (!ok) return;
      const r = await appelEbay({ action: 'offre', listingId: String(a.id), remise: Number(remise), confirme: true, prixVu: (a.prixC / 100).toFixed(2), ...corpsCompteEbay(a.compte) });
      toast(r.j && r.j.ok ? tr('gp.ebay.offreFaite', { n: Number(r.j.envoyees) || 0 }) : ((r.j && r.j.error) || tr('gp.ebay.pasDeReponse')), r.j && r.j.ok ? undefined : 'err');
    })();
  }
  if (geste === 'retirer') {
    if (site === 'vinted') return envoyerSerie('masquer', 'masquer', [{ site: 'vinted', compte: a.compte, id: a.id, args: { id: String(a.id) }, num }])
      .then((r) => toast(r.n ? tr('gp.masquer.fait') : issueTexte({ ok: false, raison: r.deja ? 'deja' : 'base', verdict: r.verdict }), r.n ? undefined : 'err'));
    if (site === 'leboncoin') return pauseLbcAgir({ id: a.id, compte: a.compte, numero: num }, {});
    // Vestiaire : SUPPRIMER (sans retour) — le panneau de l'extension sur CETTE annonce ; SA confirmation là-bas, jamais d'ici.
    if (site === 'vestiaire') { ouvrirPanneau({ site, page: 'annonces', action: 'supprimer', compte: a.compte, ids: [String(a.id)] }); return Promise.resolve(); }
    if (site === 'ebay') return (async () => {
      const ok = await askConfirm({ title: tr('gp.ebay.retirerTitre'), desc: tr('gp.ebay.retirerDesc'), ok: tr('gp.ebay.retirerOui'), cancel: tr('gp.annuler'), danger: true });
      if (!ok) return;
      const r = await appelEbay({ action: 'retirer', itemId: String(a.id), confirme: true, ...corpsCompteEbay(a.compte) });
      toast(r.j && r.j.ok ? tr('gp.ebay.retireFait') : ((r.j && r.j.error) || tr('gp.ebay.pasDeReponse')), r.j && r.j.ok ? undefined : 'err');
    })();
  }
  // Leboncoin : le panneau de l'extension sur CETTE annonce ; SA confirmation « sans retour » là-bas (copie gardée avant).
  if (geste === 'republier' && site === 'leboncoin') { ouvrirPanneau({ site, page: 'annonces', action: 'republier', compte: a.compte, ids: [String(a.id)] }); return Promise.resolve(); }
  if (geste === 'republier' && site === 'vinted') {
    return republierDansApp([{ compte: a.compte, id: a.id, num }], () => askConfirm({ title: tr('gp.republier.titre', { num }), desc: tr('agir.republier.confirmer'), ok: tr('agir.republier.oui'), cancel: tr('gp.annuler') }))
      .then((r) => { if (r && !r.annule) toast(r.ok ? tr('gp.republier.fait') : issueTexte({ ok: false, verdict: r.verdict }), r.ok ? undefined : 'err'); });
  }
  return Promise.resolve();
}

// Le verdict de la porte pour une case (pur : les faits sont lus une fois par la section, `useFaitsAgir`).
// (12 déc., ext. 5.640 `lbcrepubseul`) Republier une annonce Leboncoin dont l'article n'a AUCUNE annonce Vinted : la copie vient
// de l'annonce Leboncoin elle-même — seule une extension qui sait le faire le promet (`republierseul`, src/agir/peutAgir.js).
const gestePorte = (a, p, geste, l) => (a.site === 'leboncoin' && geste === 'republier' && Array.isArray(l) && !l.some((x) => x && x.site === 'vinted') ? 'republierseul' : p.geste);
const verdictDe = (a, geste, l) => { const p = porteDe(a.site, geste); return p ? agirMaintenant(a.site, a.compte, gestePorte(a, p, geste, l), p.par) : null; };
// La phrase COURTE d'une case éteinte (≤ 8 mots) ; la phrase entière (`texteRaison`) va sous « Pourquoi ? ».
export function courtDe(c, site) {
  if (!c || c.sorte !== 'eteint') return '';
  if (!c.porte) return tr(c.cle, { site: NOM[site] });
  return tr('gp.court.' + (c.geste || 'autre'), { site: NOM[site] });
}
const longDe = (c, site) => (c && c.sorte === 'eteint' ? (c.porte ? texteRaison({ ok: false, cle: c.cle, vars: c.vars }) : tr(c.cle, { site: NOM[site] })) : '');

// LE GESTE d'un bandeau (un seul) : ouvrir le site, régler l'extension, relier le compte, relier eBay.
function GesteBandeau({ b }) {
  const nom = NOM[b.site];
  if (b.geste === 'ouvrir-site' && DOMAINES_PANNEAU[b.site]) return <a className="gp-bandeau-a" href={DOMAINES_PANNEAU[b.site]} target="_blank" rel="noreferrer" data-gp-bandeau-geste={b.geste}>{tr('gp.b.ouvrir', { site: nom })}</a>;
  const q = b.geste === 'brancher' || b.geste === 'mettre-a-jour' ? '?tab=extension' : b.geste === 'ouvrir-comptes' ? '?tab=vintedaccounts' : b.geste === 'relier-ebay' || b.geste === 'reconnecter-ebay' ? LIEN_RELIER_EBAY : '';
  if (!q) return null;
  return <button type="button" className="gp-bandeau-a" onClick={() => aller(q)} data-gp-bandeau-geste={b.geste}>{tr('gp.b.' + (b.geste === 'ouvrir-comptes' ? 'relier' : b.geste.endsWith('ebay') ? 'relierEbay' : 'regler'))}</button>;
}

// LA FEUILLE D'UN GESTE : une rangée par site de l'article — le geste, ou éteinte (raison courte) ; « pas sur » au pied.
function FeuilleGeste({ geste, l, sites, num, onFermer, onPrix, onRepublierLbc = null }) {
  useFaitsAgir();
  const lignes = l.filter((a) => gesteDe(a.site, geste)).map((a) => ({ a, c: { ...celluleGeste(a.site, geste, a, verdictDe(a, geste, l)) } }));
  for (const x of lignes) if (x.c.porte) x.c.geste = (verdictDe(x.a, geste, l) || {}).geste || 'autre';
  const sans = sites.filter((s) => !gesteDe(s, geste));
  const longs = lignes.filter((x) => x.c.sorte === 'eteint').map((x) => ({ cle: x.a.site + ':' + x.a.id, t: NOM[x.a.site] + ' : ' + longDe(x.c, x.a.site) }));
  return (
    <Feuille ouverte onFermer={onFermer} titre={tr('gp.g.' + geste)} className="n-feuille-ile" attrs={{ 'data-gp-feuille': geste }}>
      <Groupe pied={sans.length ? tr('gp.pasSurListe', { sites: sans.map((s) => NOM[s]).join(', ') }) : ''} attrs={{ 'data-gp-feuille-sites': lignes.length, 'data-gp-pas-sur': sans.join(',') || undefined }}>
        {lignes.map(({ a, c }) => {
          const attrs = { 'data-gp-site': a.site, 'data-gp-geste': geste, 'data-gp-detail': c.sorte, 'data-gp-id': String(a.id), 'data-gp-raison': c.sorte === 'eteint' ? c.raison : undefined };
          const titre = tr('gp.' + geste + '.' + a.site);
          const valeur = geste === 'prix' ? eur(a.prixC) : null;
          if (c.sorte === 'eteint') return <Rangee key={a.site + a.id} icone={<LogoSite site={a.site} taille={22} nom={NOM[a.site]}/>} titre={titre} valeur={valeur} indisponible raison={courtDe(c, a.site)} attrs={attrs}/>;
          return <Rangee key={a.site + a.id} icone={<LogoSite site={a.site} taille={22} nom={NOM[a.site]}/>} titre={titre} valeur={valeur} fin="chevron" attrs={attrs}
            onClick={() => { onFermer(); if (geste === 'republier' && a.site === 'leboncoin' && onRepublierLbc) { onRepublierLbc(a); return; } faireGeste(geste, a, { num, onPrix }).catch(() => toast(tr('gp.ebay.pasDeReponse'), 'err')); }}/>;
        })}
      </Groupe>
      {longs.length ? <div className="gp-pourquoi"><Pourquoi attrs={{ 'data-gp-pourquoi': geste }}>{longs.map((x) => <p key={x.cle}>{x.t}</p>)}</Pourquoi></div> : null}
    </Feuille>
  );
}

// LA FEUILLE « Republier » d'une annonce Leboncoin : SES photos (celles que la remise publiera : la fiche Vinted si l'article a UNE
// annonce Vinted en ligne, sinon l'annonce Leboncoin), SON plan rangé, puis le panneau (`faireGeste`, inchangé) — rien lancé d'ici.
export function RepublierLbc({ a, l = [], num = '', titre = '', photo = '', onFermer, M = null }) {
  const vs = (Array.isArray(l) ? l : []).filter((x) => x && x.site === 'vinted' && x.etat === 'en-ligne');
  const vinted = vs.length === 1 ? { compte: String(vs[0].compte || ''), id: String(vs[0].id) } : null;
  const art = { compte: String(a.compte || ''), id: String(a.id), titre, photo, numero: num };
  const deps = M || { SUPABASE_URL, sbAuth, withOwner, AUTH };
  const photos = React.useMemo(() => ({ lire: (x) => (deps.lirePhotos ? deps.lirePhotos(x, vinted) : lirePhotosArticleLbc(x, { url: SUPABASE_URL, entetes: sbAuth, vinted })), lirePixels: deps.lirePixels || ((u) => chargerPhotoBoite(u)) }), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const onLbc = async (plans) => {
    const r = await garderPlanLbc(deps, { id: art.id, compte: art.compte, plan: (plans && plans[cleArticle(art)]) || null });
    if (!r || !r.ok) return { ok: false };
    await faireGeste('republier', { ...a, site: 'leboncoin' }, { num });   // le panneau, inchangé : C'EST LUI qui y confirme
    return { ok: true };
  };
  return (
    <React.Suspense fallback={null}>
      <ChoixRepublierLazy site="leboncoin" n={1} cibles={[{ site: 'leboncoin', compte: art.compte }]} articles={[art]} photos={photos} onLbc={onLbc} onFermer={onFermer}/>
    </React.Suspense>);
}

export default function GestesPartout({ annonces = [], pasLus = [], enCours = false, num = '', onPrix = null, lecture = false, titre = '', photo = '' }) {
  useFaitsAgir();
  const [ouvert, setOuvert] = React.useState('');
  const [repLbc, setRepLbc] = React.useState(null);   // l'annonce Leboncoin à republier (la feuille « Republier » ouverte)
  const l = (Array.isArray(annonces) ? annonces : []).filter((a) => a && SITES_PARTOUT.includes(a.site) && a.id && !plateformeCachee(a.site));   // (1er janv. 2027) un site caché n'a ni puce ni geste
  const sites = [...new Set(l.map((a) => a.site))];
  const pasLu = enCours ? [] : (Array.isArray(pasLus) ? pasLus : []).filter((s) => !sites.includes(s) && !plateformeCachee(s));
  // Chaque case : sa sorte, et pour une porte fermée le geste qu'elle demande (le bandeau les regroupe).
  const cases = {};
  for (const geste of GESTES_PARTOUT) for (const a of l) {
    const v = gesteDe(a.site, geste) ? verdictDe(a, geste, l) : null;
    const c = celluleGeste(a.site, geste, a, v);
    cases[geste + '|' + a.site + '|' + a.id] = { ...c, geste: c.porte ? (v && v.geste) || 'autre' : undefined, long: c.porte ? texteRaison(v) : '' };
  }
  const bandeaux = bandeauxPartout(l, cases);
  const enBandeau = new Set(bandeaux.map((b) => b.site));
  const ouvrir = (geste) => { if (geste === 'prix' && onPrix) { onPrix(); return; } setOuvert(geste); };
  // Une puce par site : l'état du site pour ce geste (plusieurs annonces sur un site : disponible si l'une l'est).
  const puce = (geste, site) => {
    if (!gesteDe(site, geste)) return 'pas-sur';
    const s = l.filter((a) => a.site === site).map((a) => cases[geste + '|' + site + '|' + a.id].sorte);
    return s.includes('action') ? 'action' : 'eteint';
  };
  return (
    <section className="nf-section gp" aria-label={tr('gp.titre')} data-gp={l.length} data-gp-sites={sites.join(',')} data-gp-pas-lus={pasLu.join(',') || undefined} data-gp-en-cours={enCours ? '1' : undefined}>
      <h3 className="nf-section-titre">{tr('gp.titre')}</h3>
      {!l.length ? <p className="nf-vide" data-gp-vide={lecture || enCours ? 'lecture' : 'aucune'}>{lecture || enCours ? tr('gp.lectureSites') : tr('gp.aucune')}</p> : <>
        {bandeaux.map((b) => (
          <div key={b.site} className="gp-bandeau" role="status" data-gp-bandeau={b.site} data-gp-bandeau-raison={b.raison}>
            <span className="gp-bandeau-ic" aria-hidden="true"><Glyphe nom="lock" taille={16}/></span>
            <span className="gp-bandeau-t">{tr('gp.court.' + b.geste, { site: NOM[b.site] })}</span>
            <GesteBandeau b={b}/>
            <div className="gp-bandeau-pq"><Pourquoi attrs={{ 'data-gp-bandeau-pourquoi': b.site }}><p>{b.long}</p></Pourquoi></div>
          </div>
        ))}
        <ul className="gp-grille" data-gp-grille="">
          {GESTES_PARTOUT.map((geste) => {
            const etats = sites.map((s) => [s, puce(geste, s)]);
            const dispo = etats.filter(([, e]) => e === 'action').length;
            const resume = etats.map(([s, e]) => NOM[s] + ' : ' + tr('gp.etat.' + e, { site: NOM[s] })).join(' · ');
            return (
              <li key={geste} className="gp-ligne-li">
                <button type="button" className="gp-ligne" onClick={() => ouvrir(geste)} aria-label={tr('gp.g.' + geste) + ' · ' + resume}
                  data-gp-groupe={geste} data-gp-dispo={dispo} data-gp-pas-sur={etats.filter(([, e]) => e === 'pas-sur').map(([s]) => s).join(',') || undefined}>
                  <span className="gp-ligne-ic" aria-hidden="true"><Glyphe nom={ICONE[geste]} taille={20}/></span>
                  <span className="gp-ligne-nom">{tr('gp.c.' + geste)}</span>
                  <span className="gp-puces" aria-hidden="true">
                    {etats.map(([s, e]) => {
                      const premier = l.find((a) => a.site === s);
                      const c = premier ? cases[geste + '|' + s + '|' + premier.id] : null;
                      return <span key={s} className={'gp-puce is-' + e} data-gp-site={s} data-gp-geste={geste} data-gp-cellule={e} data-gp-id={premier ? String(premier.id) : undefined}
                        data-gp-raison={e === 'eteint' && c ? c.raison : undefined} data-gp-en-bandeau={e === 'eteint' && c && c.porte && enBandeau.has(s) ? '1' : undefined}>
                        {e === 'pas-sur' ? <span className="gp-puce-tiret">—</span> : <LogoSite site={s} taille={16}/>}
                        {e === 'eteint' ? <span className="gp-puce-cadenas"><Glyphe nom="lock" taille={10}/></span> : null}
                      </span>;
                    })}
                  </span>
                  <span className="gp-ligne-fin" aria-hidden="true"><Glyphe nom="chevron" taille={16}/></span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="gp-legende" aria-hidden="true">{tr('gp.legende')}</p>
      </>}
      {pasLu.length ? <p className="nf-vide" data-gp-pas-lu={pasLu.join(',')}>{tr('gp.pasLus', { sites: pasLu.map((s) => NOM[s]).join(', ') })}</p> : null}
      {ouvert ? <FeuilleGeste geste={ouvert} l={l} sites={sites} num={num} onPrix={onPrix} onFermer={() => setOuvert('')} onRepublierLbc={setRepLbc}/> : null}
      {repLbc ? <RepublierLbc a={repLbc} l={l} num={num} titre={titre} photo={photo} onFermer={() => setRepLbc(null)}/> : null}
    </section>
  );
}
