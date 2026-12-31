// ═══════════════════════════════════════════════════════════════════════════
// ARGENT · ANALYSES — la section « Analyses » du Résumé d'Argent (23 déc. 2026, lot argent-analyses ; offre « Tout VRM »)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « tout doit être parfaitement perceptible, là on ne comprend pas trop, ce n'est pas très visuel » ; « beaucoup
// plus d'infos et d'analyses poussées — paniers moyens, stocks, rotation de stock — mais bien encadré, bien fait ».
// Une CARTE = UNE question (« Mon panier moyen ? ») : le chiffre qui y répond, UNE ligne courte (la couverture), un
// graphique simple (colonnes ou barres couchées, une seule teinte, la valeur écrite), le geste qui corrige ce qui manque,
// et le détail sous « Pourquoi ? ». AUCUN calcul ici : tout vient de src/argent/analyses.js (règles existantes assemblées).
// Trois états : en lecture (squelette de la même taille) · pas su (« — » et la raison) · lu.
// Porte : l'écran Argent entier n'est monté qu'à « Tout VRM » (src/abonnement/comptaOffre.js `porteCompta`) — au Gratuit
// et à 9,99 €, la carte de l'offre prend sa place (src/abonnement/ChiffreFerme.jsx), aucun chiffre n'est calculé derrière.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, localeCourante, nombre } from '../i18n/index.js';
import { montant } from '../format.js';
import { AUTH, DEMANDE_SAISIE_PRIX, LiveStatsCarte, lireTout } from '../App.jsx';
import { useValeurStock } from '../CascadeVente.jsx';
import { useReleveStats } from './releveStats.js';
import { lireOffresTxn } from '../statsVendeurLecture.js';
import { CLE_INCONNUE, CLE_AUTRES } from '../argentRepartitions.js';
import { analysesArgent, PERIODES_ANALYSES, AXES_ROTATION, largeur, jours, compteDeCle, rangTranche, MIN_CAS } from './analyses.js';
import { LogoSite } from '../natif/LogoSite.jsx';
import './analyses-argent.css';
import ConstatsArgent from './ConstatsArgent.jsx';   // (24 déc., lot constats-decisions) les constats pour décider, sous les analyses

const CLE_PERIODE = 'vrm_argent_analyses_periode';
const SITE_LOGO = { Vinted: 'vinted', Leboncoin: 'leboncoin', eBay: 'ebay', Vestiaire: 'vestiaire' };
const eur = (v) => montant(v);
const pct = (v) => (v == null ? '—' : nombre(Math.round(v)) + '\u00a0%');
const cents = (v) => (v == null || !Number.isFinite(Number(v)) ? '' : String(Math.round(Number(v) * 100)));
const nomPays = (cc) => { try { return new Intl.DisplayNames([localeCourante()], { type: 'region' }).of(cc) || cc; } catch (_) { return cc; } };
const lettreMois = (de) => { try { return new Date(de).toLocaleDateString(localeCourante(), { month: 'narrow' }); } catch (_) { return ''; } };
const moisLong = (de) => { try { return new Date(de).toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric' }); } catch (_) { return ''; } };

// La lecture qui ne part que quand la carte paraît (les offres : une projection, mémorisée dix minutes).
function useQuandVisible(lire) {
  const [el, setEl] = React.useState(null);   // une référence-fonction : la carte peut paraître après le premier rendu
  const [v, setV] = React.useState(undefined);
  const parti = React.useRef(false);
  React.useEffect(() => {
    if (!el || parti.current) return undefined;
    // (29 déc., revue argent n° 14) Une lecture pas finie quand l'élément change (la carte remplacée) repartira au prochain : sinon
    // `parti` restait vrai, le résultat était jeté, et la carte attendait pour toujours (la lecture est mémorisée : la relancer ne coûte rien).
    let mort = false, fini = false;
    const go = () => { if (parti.current) return; parti.current = true; Promise.resolve().then(lire).then((x) => { fini = true; if (!mort) setV(x == null ? null : x); }, () => { fini = true; if (!mort) setV(null); }); };
    const lacher = () => { mort = true; if (!fini) parti.current = false; };
    if (typeof IntersectionObserver !== 'function') { go(); return lacher; }
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { go(); io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(el);
    return () => { lacher(); io.disconnect(); };
  }, [el]);   // eslint-disable-line react-hooks/exhaustive-deps
  return [v, setEl];
}

// ── LES PIÈCES ──────────────────────────────────────────────────────────────
export function Chiffre({ valeur, unite = '', pasSu = false, attrs = null }) {
  return (
    <p className="argan-chiffre" data-argan-pas-su={pasSu ? '' : undefined} {...(attrs || {})}>
      <span className="argan-chiffre-n">{pasSu ? '—' : valeur}</span>{!pasSu && unite ? <span className="argan-chiffre-u">{unite}</span> : null}
    </p>
  );
}

// (26 déc., Julien : « que des données ») Une carte qui n'a PAS encore son chiffre tient en une ligne (sa question, « — ») : toucher l'ouvre,
// avec sa raison, sa saisie et ses rangées. Rien n'est retiré ; un mur de tirets n'est plus montré.
export function Carte({ id, question, chiffre, ligne, children, pourquoi, geste, refCarte = null, attente = false, sansRien = false }) {
  const [ouverte, setOuverte] = React.useState(false);
  const vide = !attente && (sansRien || !!(chiffre && chiffre.props && chiffre.props.pasSu)), replie = vide && !ouverte;
  return (
    <section ref={refCarte} className="argan-carte" data-argan-carte={id} data-argan-vide-carte={vide ? (replie ? 'repliee' : 'ouverte') : undefined} aria-labelledby={'argan-q-' + id} aria-busy={attente ? 'true' : undefined}>
      <h3 className="argan-q" id={'argan-q-' + id}>{vide ? <button type="button" className="argan-q-bouton" aria-expanded={replie ? 'false' : 'true'} onClick={() => setOuverte(replie)}><span>{question}</span>{replie ? <b aria-hidden="true">—</b> : null}</button> : question}</h3>
      {attente ? <div className="argan-sq" aria-hidden="true"><i className="argan-sq-n"/><i className="argan-sq-l"/><i className="argan-sq-g"/></div> : <div className="argan-corps" hidden={replie}>
        {chiffre}
        {ligne ? <p className="argan-ligne" data-argan-ligne="">{ligne}</p> : null}
        {children}
        {geste || null}
        {pourquoi ? <details className="argan-pourquoi" data-argan-pourquoi=""><summary>{tr('argan.pourquoi')}</summary><div className="argan-pourquoi-txt">{pourquoi}</div></details> : null}
      </div>}
    </section>
  );
}

// Des colonnes (12 mois, 7 jours) : une teinte, la valeur écrite au-dessus de la colonne CHOISIE seulement (la dernière
// connue par défaut) ; une colonne « pas su » est un contour, jamais une colonne à zéro.
export function Colonnes({ points, libelle, texte, ton = 'glacier', attrs = null }) {
  const dernier = (() => { for (let i = points.length - 1; i >= 0; i -= 1) if (points[i].v != null) return i; return points.length - 1; })();
  const [choisi, setChoisi] = React.useState(dernier);
  React.useEffect(() => { setChoisi(dernier); }, [dernier, points.length]);
  const max = Math.max(0, ...points.map((p) => (p.v != null && p.v > 0 ? p.v : 0)));
  return (
    <div className={'argan-cols is-' + ton} role="group" aria-label={libelle} style={{ '--argan-n': points.length }} {...(attrs || {})}>
      {points.map((p, i) => {
        const h = p.v == null ? 100 : Math.max(p.v > 0 ? 4 : 0, largeur(p.v, max));
        const nom = `${p.long} : ${p.v == null ? tr('argan.pasSuCourt') : texte(p.v)}`;
        return (
          <button key={p.cle} type="button" className="argan-col" aria-pressed={i === choisi} aria-label={nom} title={nom}
            data-vide={p.v == null ? '' : undefined} data-argan-col={p.v == null ? '' : String(p.v)} onClick={() => setChoisi(i)}>
            <span className="argan-col-piste">
              {i === choisi ? <span className="argan-col-v" style={{ bottom: `calc(${p.v == null ? 0 : h}% + 4px)` }}>{p.v == null ? '—' : texte(p.v)}</span> : null}
              <i style={{ height: `${h}%`, '--argan-i': i }}/>
            </span>
            <span className="argan-col-l" aria-hidden="true">{p.l}</span>
          </button>
        );
      })}
    </div>
  );
}

// Des barres couchées : libellé (logo du site s'il y en a un), barre, valeur écrite à droite. Une seule teinte.
export function Barres({ lignes, libelle, ton = 'sauge', attrs = null }) {
  if (!lignes.length) return null;
  const max = Math.max(0, ...lignes.map((l) => (l.v != null && l.v > 0 ? l.v : 0)));
  return (
    <div className={'argan-barres is-' + ton} role="list" aria-label={libelle} {...(attrs || {})}>
      {lignes.map((l, i) => (
        <div key={l.cle} className="argan-barre" role="listitem" data-argan-barre={l.cle} data-argan-v={l.v == null ? '' : String(l.v)} aria-label={`${l.nomLu || l.nom} : ${l.texte}`}>
          <span className="argan-barre-nom">{l.site ? <LogoSite site={l.site} taille={14}/> : null}<span className="argan-barre-txt">{l.nom}</span></span>
          <span className="argan-barre-piste" aria-hidden="true"><i data-neutre={l.neutre ? '' : undefined} style={{ width: `${l.v == null ? 0 : Math.max(l.v > 0 ? 2 : 0, largeur(l.v, max))}%`, '--argan-i': i }}/></span>
          <b className="argan-barre-v" data-argan-pas-su={l.v == null ? '' : undefined}>{l.texte}</b>
        </div>
      ))}
    </div>
  );
}

export function SousTitre({ children }) { return <p className="argan-sous">{children}</p>; }
export function Duo({ cases }) {
  return (
    <div className="argan-duo" style={{ '--argan-n': cases.length }}>
      {cases.map((c) => (
        <div key={c.cle} className="argan-duo-case" data-argan-case={c.cle} data-argan-v={c.attr == null ? '' : String(c.attr)}>
          <b data-argan-pas-su={c.pasSu ? '' : undefined}>{c.pasSu ? '—' : c.valeur}</b><span>{c.libelle}</span>
        </div>
      ))}
    </div>
  );
}
export function Geste({ libelle, onClick, attrs = null }) {
  return <button type="button" className="sb-touche argan-geste" onClick={onClick} {...(attrs || {})}>{libelle}<span aria-hidden="true" className="argan-geste-chev">›</span></button>;
}

const nomCompte = (k) => { const c = compteDeCle(k); return c.compte || tr('argan.compteSansNom'); };
const ventesN = (n) => tr('argan.ventes', { n });

// ── LES CARTES ──────────────────────────────────────────────────────────────
// (29 déc., revue argent n° 26) En lecture, LA MÊME carte dit son attente : le contenu lu la remplace en place (plus d'entrée jouée deux fois).
function CartePanier({ A }) {
  if (A.etat === 'encours') return <Carte id="panier" question={tr('argan.panier.q')} attente/>;
  const P = A.panier;
  const pts = P.mois.map((m) => ({ cle: String(m.de), l: lettreMois(m.de), long: moisLong(m.de), v: m.valeur }));
  const sites = P.sites.length >= 2 ? P.sites.map((g) => ({ cle: g.k, nom: g.k, site: SITE_LOGO[g.k] || '', v: g.panier, texte: g.panier == null ? tr('argan.peuCourt') : eur(g.panier) })) : [];
  const comptes = P.comptes.length >= 2 ? P.comptes.slice(0, 5).map((g) => ({ cle: g.k, nom: nomCompte(g.k), site: SITE_LOGO[compteDeCle(g.k).site] || '', v: g.panier, texte: g.panier == null ? tr('argan.peuCourt') : eur(g.panier) })) : [];
  return (
    <Carte id="panier" question={tr('argan.panier.q')}
      chiffre={<Chiffre valeur={P.valeur == null ? '' : eur(P.valeur)} pasSu={P.valeur == null} attrs={{ 'data-argan-panier': cents(P.valeur) }}/>}
      ligne={P.valeur == null ? tr('argan.peu', { min: MIN_CAS }) : tr('argan.panier.ligne', { n: P.k })}
      pourquoi={<p>{tr('argan.panier.pourquoi', { min: MIN_CAS })}</p>}>
      <SousTitre>{tr('argan.panier.mois')}</SousTitre>
      <Colonnes points={pts} libelle={tr('argan.panier.mois')} texte={eur} ton="glacier" attrs={{ 'data-argan-graphe': 'panier-mois' }}/>
      {sites.length ? <><SousTitre>{tr('argan.parSite')}</SousTitre><Barres lignes={sites} libelle={tr('argan.parSite')} ton="glacier" attrs={{ 'data-argan-graphe': 'panier-sites' }}/></> : null}
      {comptes.length ? <><SousTitre>{tr('argan.parCompte')}</SousTitre><Barres lignes={comptes} libelle={tr('argan.parCompte')} ton="glacier" attrs={{ 'data-argan-graphe': 'panier-comptes' }}/></> : null}
    </Carte>
  );
}

function CarteBenefice({ A }) {
  if (A.etat === 'encours') return <Carte id="benefice" question={tr('argan.benef.q')} attente/>;
  const B = A.benefice;
  const marques = B.marques.slice(0, 5).map((g) => ({ cle: g.k, nom: g.k, v: g.brut, texte: eur(g.brut) }));
  const parVente = B.parVente != null ? B.parVente : null;
  return (
    <Carte id="benefice" question={tr('argan.benef.q')}
      chiffre={<Chiffre valeur={parVente == null ? '' : eur(parVente)} pasSu={parVente == null} attrs={{ 'data-argan-par-vente': cents(parVente) }}/>}
      ligne={B.k === 0 ? tr('argan.benef.aucun') : tr('argan.benef.couv', { k: B.k, n: B.n })}
      geste={B.aRelier > 0 ? <Geste libelle={tr('argan.benef.saisir', { n: B.aRelier })} onClick={() => DEMANDE_SAISIE_PRIX.ouvrir()} attrs={{ 'data-argan-geste': 'prix', 'data-argan-n': String(B.aRelier) }}/> : null}
      pourquoi={<>
        <p>{tr('argan.benef.pourquoi', { min: MIN_CAS })}</p>
        {B.articles.length ? <><SousTitre>{tr('argan.benef.articles')}</SousTitre>
          <ol className="argan-liste" data-argan-articles={B.articles.length}>{B.articles.map((x) => (
            <li key={x.cle}><span className="argan-liste-t">{x.numero ? <b className="argan-num">{x.numero}</b> : null}{x.titre || tr('argan.sansTitre')}</span>
              <span className="argan-liste-v">{eur(x.eur)} − {eur(x.achat)} = <b>{(x.brut > 0 ? '+' : '') + eur(x.brut)}</b></span></li>
          ))}</ol></> : null}
      </>}>
      <Duo cases={[
        { cle: 'marge', libelle: tr('argan.benef.marge'), valeur: pct(B.marge), pasSu: B.marge == null, attr: B.marge },
        { cle: 'brut', libelle: tr('argan.benef.brut'), valeur: eur(B.brut), pasSu: B.brut == null, attr: B.brut },
      ]}/>
      {marques.length ? <><SousTitre>{tr('argan.benef.marques')}</SousTitre><Barres lignes={marques} libelle={tr('argan.benef.marques')} ton="sauge" attrs={{ 'data-argan-graphe': 'benef-marques' }}/></> : null}
    </Carte>
  );
}

function CarteStock({ S, onNav }) {
  const V = S.valeur, G = S.ages;
  const attente = V === undefined && G === undefined;
  const total = G ? G.tranches.reduce((s, t) => s + t.n, 0) : 0;
  return (
    <Carte id="stock" question={tr('argan.stock.q')} attente={attente}
      chiffre={<Chiffre valeur={V && V.centimes != null ? eur(V.centimes / 100) : ''} pasSu={!V || V.centimes == null} attrs={{ 'data-argan-stock': V && V.centimes != null ? String(V.centimes) : '' }}/>}
      ligne={!V ? tr('argan.stock.pasSu') : tr('argan.stock.couv', { n: V.n, k: V.nPrix })}
      geste={V && V.nSans > 0 ? <Geste libelle={tr('argan.benef.saisir', { n: V.nSans })} onClick={() => DEMANDE_SAISIE_PRIX.ouvrir()} attrs={{ 'data-argan-geste': 'prix-stock', 'data-argan-n': String(V.nSans) }}/>
        : !V && onNav ? <Geste libelle={tr('argan.ouvrirAnnonces')} onClick={() => onNav('annonces')} attrs={{ 'data-argan-geste': 'annonces' }}/> : null}
      pourquoi={<p>{tr('argan.stock.pourquoi')}</p>}>
      {G && total > 0 ? <>
        <SousTitre>{tr('argan.stock.ages')}</SousTitre>
        <div className="argan-pile" role="img" aria-label={G.tranches.map((t) => `${tr('argan.stock.' + t.k)} : ${t.n}`).join(', ')} data-argan-graphe="stock-ages"
          data-argan-ages={G.tranches.map((t) => t.n).join(',')}>
          {G.tranches.map((t, i) => (t.n > 0 ? <i key={t.k} data-argan-tranche={t.k} style={{ flexGrow: t.n, '--argan-i': i }} className={'argan-pile-' + i}/> : null))}
        </div>
        <ul className="argan-legende">{G.tranches.map((t, i) => (
          <li key={t.k} data-argan-legende={t.k}><i className={'argan-pile-' + i} aria-hidden="true"/><span>{tr('argan.stock.' + t.k)}</span><b>{nombre(t.n)}</b></li>
        ))}</ul>
        {G.sansDate > 0 ? <p className="argan-note">{tr('argan.stock.sansDate', { n: G.sansDate })}</p> : null}
      </> : null}
    </Carte>
  );
}

function CarteRotation({ A, axe, setAxe }) {
  const R = A.rotation;
  const nomGroupe = (k) => (axe === 'prix' ? (rangTranche(k) >= 0 ? tr('argan.prix.' + rangTranche(k)) : k) : axe === 'taille' && /^\d+([.,]\d+)?$/.test(k) ? tr('argan.taille', { t: k }) : k);
  const versLigne = (g) => ({ cle: g.k, nom: nomGroupe(g.k), v: g.mediane, texte: tr('argan.jours', { n: jours(g.mediane) }) });
  return (
    <Carte id="rotation" question={tr('argan.rot.q')}
      chiffre={<Chiffre valeur={R.mediane == null ? '' : jours(R.mediane)} unite={R.mediane == null ? '' : tr('argan.jUnite')} pasSu={R.mediane == null} attrs={{ 'data-argan-mediane': R.mediane == null ? '' : String(R.mediane) }}/>}
      ligne={R.mediane == null ? tr('argan.rot.peu') : tr('argan.rot.ligne', { n: R.k })}
      pourquoi={<p>{tr('argan.rot.pourquoi')}</p>}>
      <Duo cases={[
        { cle: 'taux', libelle: tr('argan.rot.taux'), valeur: pct(R.tauxVente), pasSu: R.tauxVente == null, attr: R.tauxVente },
        { cle: 'ecoule', libelle: tr('argan.rot.ecoule'), valeur: R.joursStock == null ? '' : tr('argan.jours', { n: nombre(R.joursStock) }), pasSu: R.joursStock == null, attr: R.joursStock },
      ]}/>
      <div className="argan-axes" role="radiogroup" aria-label={tr('argan.rot.axeAria')}>
        {AXES_ROTATION.map((x) => <button key={x} type="button" role="radio" aria-checked={axe === x ? 'true' : 'false'} className="argan-axe" data-argan-axe={x} onClick={() => setAxe(x)}>{tr('argan.rot.axe.' + x)}</button>)}
      </div>
      {R.groupes.length >= 2 ? <>
        <SousTitre>{tr('argan.rot.vite')}</SousTitre>
        <Barres lignes={R.vite.map(versLigne)} libelle={tr('argan.rot.vite')} ton="sauge" attrs={{ 'data-argan-graphe': 'rot-vite' }}/>
        <SousTitre>{tr('argan.rot.lent')}</SousTitre>
        <Barres lignes={R.lent.map(versLigne)} libelle={tr('argan.rot.lent')} ton="sable" attrs={{ 'data-argan-graphe': 'rot-lent' }}/>
      </> : <p className="argan-note" data-argan-rot-peu="">{tr('argan.rot.peuGroupes', { min: MIN_CAS })}</p>}
    </Carte>
  );
}

function CarteOffres({ A, refCarte }) {
  const O = A.offres;
  const attente = O === undefined;
  const tranches = O && O.tranches ? O.tranches.map((t) => ({ cle: t.k, nom: tr('argan.off.' + t.k), v: t.n, texte: nombre(t.n) })) : [];
  return (
    <Carte id="offres" question={tr('argan.off.q')} refCarte={refCarte} attente={attente}
      chiffre={<Chiffre valeur={O && O.remiseMediane != null ? nombre(O.remiseMediane) : ''} unite={'\u00a0%'} pasSu={!O || O.remiseMediane == null} attrs={{ 'data-argan-remise': O && O.remiseMediane != null ? String(O.remiseMediane) : '' }}/>}
      ligne={!O ? tr('argan.off.pasSu') : O.remiseMediane == null ? tr('argan.off.peu') : tr('argan.off.ligne')}
      pourquoi={<p>{tr('argan.off.pourquoi')}</p>}>
      {O && O.taux != null ? <Duo cases={[{ cle: 'taux', libelle: tr('argan.off.taux'), valeur: pct(O.taux), attr: O.taux }, { cle: 'lues', libelle: tr('argan.off.lues'), valeur: nombre(O.lues), attr: O.lues }]}/> : null}
      {tranches.some((t) => t.v > 0) ? <><SousTitre>{tr('argan.off.tranches')}</SousTitre><Barres lignes={tranches} libelle={tr('argan.off.tranches')} ton="sable" attrs={{ 'data-argan-graphe': 'off-tranches' }}/></> : null}
    </Carte>
  );
}

function CarteOu({ A }) {
  const sites = A.sites.map((g) => ({ cle: g.k, nom: g.k, site: SITE_LOGO[g.k] || '', v: g.part, texte: g.part == null ? '—' : pct(g.part) }));
  const comptes = A.comptes.length >= 2 ? A.comptes.slice(0, 6).map((g) => ({ cle: g.k, nom: nomCompte(g.k), site: SITE_LOGO[compteDeCle(g.k).site] || '', v: g.part, texte: g.part == null ? '—' : pct(g.part) })) : [];
  const premier = A.sites.find((g) => g.part != null) || null;
  return (
    <Carte id="ou" question={tr('argan.ou.q')}
      chiffre={<Chiffre valeur={premier ? pct(premier.part) : ''} pasSu={!premier} attrs={{ 'data-argan-part': premier ? String(premier.part) : '' }}/>}
      ligne={premier ? tr('argan.ou.ligne', { site: premier.k }) : tr('argan.pasSuCourt')}
      pourquoi={<p>{tr('argan.ou.pourquoi')}</p>}>
      {sites.length >= 2 ? <><SousTitre>{tr('argan.parSite')}</SousTitre><Barres lignes={sites} libelle={tr('argan.parSite')} ton="glacier" attrs={{ 'data-argan-graphe': 'ou-sites' }}/></> : null}
      {comptes.length ? <><SousTitre>{tr('argan.parCompte')}</SousTitre><Barres lignes={comptes} libelle={tr('argan.parCompte')} ton="glacier" attrs={{ 'data-argan-graphe': 'ou-comptes' }}/></> : null}
    </Carte>
  );
}

function CartePaysEbay({ A }) {
  const P = A.paysEbay;
  if (!P || P.etat === 'aucune') return null;
  if (P.etat !== 'lu') return null;
  const parts = P.parts.map((p) => ({ cle: p.k, nom: p.k === CLE_INCONNUE ? tr('argan.pays.inconnu') : p.k === CLE_AUTRES ? tr('argan.pays.autres') : p.nom, neutre: !!p.neutre, v: p.pct, texte: p.pct == null ? '—' : pct(p.pct) }));
  const premier = P.parts.find((p) => !p.neutre && p.pct != null) || null;
  return (
    <Carte id="pays-ebay" question={tr('argan.pays.q')}
      chiffre={<Chiffre valeur={premier ? pct(premier.pct) : ''} pasSu={!premier} attrs={{ 'data-argan-pays': premier ? premier.k : '' }}/>}
      ligne={premier ? tr('argan.pays.ligne', { pays: premier.nom }) : tr('argan.pays.inconnuLigne')}
      pourquoi={<p>{tr('argan.pays.pourquoi')}</p>}>
      <Barres lignes={parts} libelle={tr('argan.pays.q')} ton="glacier" attrs={{ 'data-argan-graphe': 'pays-ebay' }}/>
    </Carte>
  );
}

// ── LA SECTION ──────────────────────────────────────────────────────────────
export default function AnalysesArgent({ liveStats = null, ebayCommandes, onNav = null }) {
  const liveCoque = React.useContext(LiveStatsCarte);
  const live = liveStats || liveCoque;
  const vendu = !live ? undefined : live.venduPasSu ? null : Array.isArray(live.venduLignes) ? live.venduLignes : undefined;
  const owner = (AUTH.user && AUTH.user.id) || '';
  const { lignes, stock } = useReleveStats();
  const valeurStock = useValeurStock(owner);
  const [periode, setPeriode] = React.useState(() => { try { const p = localStorage.getItem(CLE_PERIODE); return PERIODES_ANALYSES.includes(p) ? p : 'annee'; } catch (_) { return 'annee'; } });
  React.useEffect(() => { try { localStorage.setItem(CLE_PERIODE, periode); } catch (_) {} }, [periode]);
  const [axe, setAxe] = React.useState('marque');
  const [txn, refOffres] = useQuandVisible(() => (owner ? lireOffresTxn({ lireTout, owner }) : null));
  const A = React.useMemo(() => analysesArgent({ lignes, vendu, valeurStock, stockPub: stock, txn, ebay: ebayCommandes, periode, axeRotation: axe, nomPays }),
    [lignes, vendu, valeurStock, stock, txn, ebayCommandes, periode, axe]);
  return (
    <section className="argan" data-argan={A.etat} data-argan-periode={periode} data-argan-n={A.etat === 'lu' ? String(A.n) : undefined} aria-labelledby="argan-titre">
      <div className="argan-tete">
        <h2 className="argan-titre" id="argan-titre">{tr('argan.titre')}</h2>
        <p className="argan-phrase">{tr('argan.phrase')}</p>
        <div className="argan-periodes" role="radiogroup" aria-label={tr('argan.periode.aria')}>
          {PERIODES_ANALYSES.map((p) => <button key={p} type="button" role="radio" aria-checked={periode === p ? 'true' : 'false'} className="argan-periode" data-argan-choix={p} onClick={() => setPeriode(p)}>{tr('argan.periode.' + p)}</button>)}
        </div>
        {A.etat === 'lu' && A.depuis != null && Number.isFinite(A.depuis) ? <p className="argan-phrase" data-argan-depuis={String(A.depuis)}>{tr('argan.depuis', { d: new Date(A.depuis).toLocaleDateString(localeCourante(), { month: 'long', year: 'numeric', timeZone: 'Europe/Paris' }) })}</p> : null}
      </div>
      {A.etat === 'passu' ? (
        <div className="argan-vide" data-argan-vide="passu"><b>{tr('argan.passu')}</b>
          {onNav ? <Geste libelle={tr('argan.ouvrirVentes')} onClick={() => onNav('cat_ventes')} attrs={{ 'data-argan-geste': 'ventes' }}/> : null}</div>
      ) : A.etat === 'lu' && A.n === 0 ? (
        <>
          <div className="argan-vide" data-argan-vide="0"><b>{tr('argan.aucune')}</b></div>
          <div className="argan-grille"><CarteStock S={A.stock} onNav={onNav}/></div>
        </>
      ) : (
        <div className="argan-grille">
          <>
            <CartePanier A={A}/>
            <CarteBenefice A={A}/>
          </>
          <CarteStock S={A.stock} onNav={onNav}/>
          {A.etat === 'encours' ? <Carte id="rotation" question={tr('argan.rot.q')} attente/> : null}
          {A.etat === 'lu' ? <>
            <CarteRotation A={A} axe={axe} setAxe={setAxe}/>
            <CarteOffres A={A} refCarte={refOffres}/>
            <CarteOu A={A}/>
            <CartePaysEbay A={A}/>
          </> : null}
        </div>
      )}
      {A.etat !== 'passu' ? <ConstatsArgent lignes={lignes} stockPub={stock} vendu={vendu} venduNonComptees={live && live.venduNonComptees}/> : null}
    </section>
  );
}
