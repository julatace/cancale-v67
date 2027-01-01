// ════════════════════════════════════════════════════════════════════════════
//  ARGENT → DÉCLARER, PAS À PAS (17 déc., lot urssaf-accompagne)
//  Julien : « Il doit y avoir un accompagnement pour la déclaration URSSAF. Ça doit être beau, clair, précis. Actuellement
//  c'est encore trop flou : des données un peu partout, mal arrangé, mal isolé. Fais quelque chose de sobre, minimaliste. »
//  UN endroit, cinq étapes, toujours dans le même ordre et à la même place :
//    1 · le montant à déclarer (la case du formulaire nommée, « Copier », le détail par site replié) ;
//    2 · ce qui manque (ventes sans date, non comptées, site pas lu — chacune avec SON geste ; absente quand rien ne manque) ;
//    3 · les cotisations estimées (montant × taux, le taux et le statut nommés) ;
//    4 · où déclarer (la date limite, le site officiel) ;
//    5 · « J'ai déclaré » (SON clic — le relevé du mois dans Ventes, `demanderDeclaration` —, puis la confirmation et l'historique).
//  AUCUN CALCUL ICI : tout arrive calculé par src/ecrans/Compta.jsx (`GuideDeclarerCompta`) depuis le propriétaire unique — la
//  ligne publiée `vinted_urssaf_mois` (datée au VERSEMENT, comptes choisis seulement), `previsionUrssaf`, `sitesDeclarer`,
//  `estimeSurMois`, `groupesNonComptees`, le registre `vrm_urssaf_declare`. Trois états : `undefined` en lecture · `null` pas su
//  (« — ») · la valeur. Une phrase par étape (≤ 8 mots), le reste sous « Pourquoi ? ». Jamais « encaissé », jamais « ≥ ».
//  Chargé à la demande (morceau à part) ; sa place est réservée par la même boîte (`.n-dg`) : rien ne bouge quand il arrive.
// ════════════════════════════════════════════════════════════════════════════
import '../../argent/quatre.css';
import React from 'react';
import { tr } from '../../i18n/index.js';
import { Pourquoi, useOrdinateur } from '../index.js';
import { BoutonBlanc, Lab } from '../v4.jsx';
import { ListeGroupee, LigneListe, IconeV3 } from '../v3.jsx';
import { MarqueSite } from '../../plateformes/MarqueSite.jsx';   // (17 déc.) la tuile du logo, celle de « Mes sites » (contraste 3:1 au minimum, banc declarer-guide)
import { cx } from '../outils.js';
import { nombre, date as dateLoc } from '../../i18n/index.js';
import { Colonnes, Barres, LectureCtx, Legende } from '../../graphes/pieces.jsx';
import '../../graphes/graphes.css';

const NOM_SITE = { Vinted: 'Vinted', eBay: 'eBay', Leboncoin: 'Leboncoin', Vestiaire: 'Vestiaire Collective' };
const LOGO_SITE = { Vinted: 'vinted', eBay: 'ebay', Leboncoin: 'leboncoin', Vestiaire: 'vestiaire' };
const cts = (x) => (x == null || !Number.isFinite(Number(x)) ? '' : String(Math.round(Number(x) * 100)));

// Le montant en grand : chiffres tabulaires, « € » plus petit, gris. `null` ⇒ « — » à la taille du texte.
function Montant({ valeur, montant, attrs = null }) {
  if (valeur === undefined) return <span className="n-dg-gros" aria-busy="true"><span className="n-v4-os n-dg-os" aria-hidden="true"/></span>;
  if (valeur == null) return <span className="n-dg-gros" {...(attrs || {})}><span className="n-dg-inconnu">—</span></span>;
  const t = montant(valeur);
  const m = String(t).match(/^(.*?)[\s\u00a0\u202f]*€$/);
  return <span className="n-dg-gros" {...(attrs || {})}>{m ? <>{m[1]}<small>€</small></> : t}</span>;
}

// Une étape : son numéro, son titre, UNE phrase, son contenu, son « Pourquoi ? ».
// (29 déc., revue) `garde` : la phrase est la SEULE chose que dit l'étape (pas de bouton) — l'ordinateur, qui tait les phrases du cadre
// « Déclarer », la garde (graphes.css `.n-dg-phrase:not(.is-garde)`) : « Déclarable à partir du … », « Rien à recopier encore ».
function Etape({ n, cle, titre, phrase, pourquoi = null, fait = false, garde = false, children, attrs = null }) {
  return (
    <section className={cx('n-dg-etape', fait && 'is-fait')} data-dg-etape={cle} aria-labelledby={`dg-t-${cle}`} {...(attrs || {})}>
      <header className="n-dg-tete">
        <span className="n-dg-num" aria-hidden="true">{fait ? <IconeV3 nom="coche" taille={14}/> : n}</span>
        <div className="n-dg-tete-txt">
          <h3 className="n-dg-titre" id={`dg-t-${cle}`}>{titre}</h3>
          {phrase ? <p className={cx('n-dg-phrase', garde && 'is-garde')} data-dg-phrase="" data-dg-phrase-garde={garde ? '' : undefined}>{phrase}</p> : null}
        </div>
      </header>
      {children ? <div className="n-dg-corps">{children}</div> : null}
      {pourquoi ? <Pourquoi attrs={{ 'data-dg-pq': cle }}>{pourquoi}</Pourquoi> : null}
    </section>
  );
}

// Une question qui bloque tout le reste (statut, rythme, Ventes jamais ouvert, statut sans déclaration URSSAF).
function Question({ D }) {
  const q = D.question;
  return (
    <div className="n-dg" data-dg={D.etat} {...(D.racine || {})}>
      <Etape n={1} cle="question" titre={q.titre} phrase={q.phrase} pourquoi={q.pourquoi || null} attrs={{ 'data-dg-question': D.etat }}>
        {Array.isArray(q.choix) ? (
          <div className="n-dg-choix" role="group" aria-label={q.titre}>
            {q.choix.map((c) => <button key={c.cle} type="button" className="sb-touche n-dg-touche n-dg-choix-b" onClick={c.onClick} data-dg-rythme={c.cle} data-prevision-rythme={c.cle}>{c.libelle}</button>)}
          </div>
        ) : q.geste && q.geste.href ? <a className="sb-touche n-dg-touche n-dg-large" href={q.geste.href} target="_blank" rel="noopener noreferrer" data-dg-question-geste={D.etat}>{q.geste.libelle}</a>
        : q.geste ? <button type="button" className="sb-touche n-dg-touche n-dg-large" onClick={q.geste.onClick} data-dg-question-geste={D.etat}>{q.geste.libelle}</button> : null}
      </Etape>
      <Plus D={D}/>
    </div>
  );
}

function Plus({ D }) {
  const P = Array.isArray(D.plus) ? D.plus.filter(Boolean) : [];
  if (!P.length) return null;
  return <>
    <Lab attrs={{ 'data-dg-plus-titre': '' }}>{tr('dg.plus.titre')}</Lab>
    <ListeGroupee className="n-v4a-liste n-dg-plus" attrs={{ 'data-dg-plus': String(P.length) }}>
      {P.map((p) => <LigneListe key={p.cle} titre={p.titre} valeur={p.valeur == null ? null : p.valeur} fin="chevron" onClick={p.onClick} attrs={{ 'data-dg-plus-ligne': p.cle, ...(p.attrs || {}) }}/>)}
    </ListeGroupee>
  </>;
}

// ── LE TABLEAU DE L'ANNÉE (26 déc.) : la disposition de la Comptabilité de l'extension. Des nombres reçus tels quels, aucun calcul de règle. ──
const court = (v) => (Math.abs(v) >= 1000 ? `${nombre(v / 1000, { maximumFractionDigits: 1 })}\u00a0k€` : `${nombre(v, { maximumFractionDigits: 0 })}\u00a0€`);
function CadreT({ titre, droite = null, classe = '', attrs = null, children }) {
  return <section className={cx('gx-carte n-dg-cadre', classe)} {...(attrs || {})}><header className="n-dg-cadre-tete"><h3>{titre}</h3>{droite}</header>{children}</section>;
}
function AnneeRecue({ T, montant }) {
  const [an, setAn] = React.useState(T.an), [lu, setLu] = React.useState('');
  const M = T.annees[an] || [], P = T.annees[an - 1] || null, som = (L) => (L ? L.reduce((s, m) => s + (m.c || 0), 0) : 0), A = (T.totaux || {})[an] || null, AV = (T.totaux || {})[an - 1] || null, tot = A ? Math.round(A.ca * 100) : som(M), part = A ? A.partiel : M.some((m) => m.partiel), eur = (c) => montant(c / 100), nomM = (m) => dateLoc(new Date(m.ym + '-15T12:00'), { month: 'long', year: 'numeric' });
  const connu = !!A || M.some((m) => m.c != null), prec = P && som(P) > 0;
  return <CadreT titre={tr('dg.t.recu', { a: String(an) })} classe="is-large" attrs={{ 'data-dg-annee-recue': connu ? String(tot) : '' }}
    droite={<span className="gx-seg">{[T.an, T.an - 1].map((a) => <button key={a} type="button" className="gx-choix" aria-pressed={a === an ? 'true' : 'false'} onClick={() => { setAn(a); setLu(''); }}>{a}</button>)}</span>}>
    <p className="gx-val" aria-live="polite">{lu ? <span className="gx-lu">{lu}</span> : <><b>{connu && tot > 0 ? eur(tot) : '—'}</b>{part ? <span className="gx-couv">{tr('gx.partielC')}</span> : null}</>}</p>
    {/* (28 déc., Julien : « ça part du moment où tu captes bien la vente ») Plus de carrés « Mois connu / À dater » : la date de réception
        est la transaction « Commande finalisée » de la vente, que l'extension va lire seule. Un mois qui attend encore des dates est hachuré
        et sa bulle dit combien de ventes de ce mois sont en lecture (`lecture`) — le manque NOMMÉ, sans carte ni geste. */}
    <LectureCtx.Provider value={setLu}><Colonnes h={250} aria={tr('dg.t.recu', { a: String(an) })} court={court} groupes={M.map((m, i) => ({ k: m.ym, m, p: prec ? P[i] : null, lib: dateLoc(new Date(2024, i, 1), { month: 'short' }).replace(/\.$/, ''), fort: m.courant, sous: m.declare ? '✓' : '',
      barres: [...(prec ? [{ k: 'p', v: (P[i].c || 0) / 100, couleur: 'var(--gx-avant)' }] : []), { k: 'c', v: (m.c || 0) / 100, couleur: m.courant ? 'var(--vrm-vif)' : 'var(--gx-doux)', hachure: m.partiel }] }))}
      lire={(g) => [nomM(g.m), g.m.c == null ? '—' : eur(g.m.c), g.m.declare ? tr('dg.t.declare') : '', g.m.lecture > 0 ? tr('dg.t.enLecture', { n: g.m.lecture, v: nombre(g.m.lecture) }) : g.m.partiel ? tr('gx.partielC') : ''].filter(Boolean).join(' · ')}/></LectureCtx.Provider>
    <Legende L={[{ k: 'c', nom: String(an), couleur: 'var(--gx-doux)' }, ...(prec ? [{ k: 'p', nom: `${an - 1} · ${eur(AV ? Math.round(AV.ca * 100) : som(P))}`, couleur: 'var(--gx-avant)' }] : []), ...(part ? [{ k: 'h', nom: tr('dg.t.partiel'), couleur: 'repeating-linear-gradient(135deg, var(--gx-doux) 0 2px, transparent 2px 4px)' }] : [])]}/>
  </CadreT>;
}
// Des carrés : un mot, un nombre, un petit mot dessous.
const Carres = ({ L, attrs = null }) => <div className="n-dg-carres" {...(attrs || {})}>{L.map(([t, v, x]) => <div key={t}><span>{t}</span><b>{v}</b><small>{x || '\u00a0'}</small></div>)}</div>;
function Reste({ T, montant }) {
  const R = T.reste, C = (v) => Math.round(Number(v || 0) * 100), eur = (c) => `${c < 0 ? '−' : ''}${montant(Math.abs(c) / 100)}`, titre = tr('dg.t.reste', { a: String(T.an) });
  // (28 déc., Julien — CLAUDE.md §2.10 « pas de carte de reproche ») Plus de bouton « k / n prix connus » qui renvoie à la saisie : le bénéfice
  // reste honnête par SA couverture (« Bénéfice connu · k / n »), sans rien réclamer.
  const prix = null;
  // (28 déc., Julien : « Achats 4 200 €, j'ai dépensé bien plus ») « Achats » disait le prix d'achat des seules ventes RELIÉES à leur achat
  // (le coût des ventes au prix connu, k sur n) : lu comme une dépense, il paraissait faux. Le carré dit maintenant ce qu'il a PAYÉ en achats
  // cette année — la publication `vrm_achats_stats` (la règle de « Dépensé » : tous ses comptes et sites, un lot une fois, annulés écartés),
  // les achats sans prix NOMMÉS sous le montant quand il en manque (jamais « au moins ») ; pas publiée ⇒ « — ». Le bénéfice garde SA règle (coût des ventes).
  const AA = T.achatsAn, achatsCarre = AA === undefined ? [tr('dg.t.achatsAn', { a: String(T.an) }), '…', ''] : !AA || AA.total == null ? [tr('dg.t.achatsAn', { a: String(T.an) }), '—', '']
    : [tr('dg.t.achatsAn', { a: String(T.an) }), eur(Math.round(AA.total * 100)), AA.sansPrix > 0 ? tr('dg.t.achatsSansPrix', { n: AA.sansPrix, v: nombre(AA.sansPrix) }) : tr('dg.t.nAchats', { n: AA.n, v: nombre(AA.n) })];
  if (!R) return <CadreT titre={titre} classe="is-reste" droite={prix}><p className="gx-val"><b>—</b></p>{AA ? <Carres attrs={{ 'data-dg-achats-an': AA.total == null ? '' : String(Math.round(AA.total * 100)) }} L={[achatsCarre]}/> : null}</CadreT>;
  // (27 déc., Julien : « aucune rigueur ») Un prix d'achat qui manque n'est pas une dépense : le reste attend, ce qui est sûr tient dans des carrés.
  if (!R.complet) return <CadreT titre={titre} classe="is-reste" droite={prix} attrs={{ 'data-dg-reste': '', 'data-dg-recu': String(C(R.recu)) }}><p className="gx-val"><b>—</b><span className="gx-couv">{tr('q4.pasCalculable')}</span></p>
    <Carres attrs={{ 'data-dg-achats-an': AA && AA.total != null ? String(Math.round(AA.total * 100)) : '' }} L={[[tr('dg.t.recuC'), eur(C(R.recu)), tr('q4.nVentes', { n: R.n })], ...(R.sansCotis ? [] : [[tr('dg.t.cotis'), R.cotisations == null ? '—' : '≈ ' + eur(C(R.cotisations)), '']]), achatsCarre,
      ...(R.charges > 0 ? [[tr('dg.t.depenses'), eur(C(R.charges)), '']] : []), [tr('q4.benefConnu'), R.sur ? eur(C(R.sur.v)) : '—', R.sur ? `${nombre(R.sur.n)}\u00a0/\u00a0${nombre(R.nBenef != null ? R.nBenef : R.n)}` : '']]}/></CadreT>;
  const ca = C(R.recu), fin = C(R.reste), L = [{ k: 'recu', t: tr('dg.t.recuC'), v: ca, sous: tr('q4.nVentes', { n: R.n }), a: 0, b: ca }];
  let x = ca; const moins = (k, t, v) => { if (!(v > 0)) return; L.push({ k, t, v: -v, a: x - v, b: x }); x -= v; };
  // (28 déc.) le coût des articles VENDUS (la règle du bénéfice), nommé comme tel. (29 déc., revue) Les trois retraits suivants étaient
  // tombés dans ce commentaire : la cascade montrait Reçu − Achats = un Reste qui ne s'additionnait pas (banc declarer-guide, somme data-r).
  moins('achats', tr('dg.t.achatsVendus'), C(R.achats));
  moins('frais', tr('dg.t.frais'), C(R.frais));
  moins('depenses', tr('dg.t.depenses'), C(R.charges));
  if (!R.sansCotis) moins('cotis', tr('dg.t.cotis'), C(R.cotisations));
  L.push({ k: 'reste', t: tr('dg.t.resteC'), v: fin, a: Math.min(0, fin), b: Math.max(0, fin) });
  const mx = Math.max(1, ca), p = (c) => `${Math.max(0, Math.min(100, (c / mx) * 100))}%`;
  return <CadreT titre={titre} classe="is-reste" droite={prix} attrs={{ 'data-dg-reste': String(fin), 'data-dg-recu': String(ca) }}><ul className="gx-reste">{L.map((l) => <li key={l.k} data-r={l.k}><span>{l.t}{l.sous ? <small>{l.sous}</small> : null}</span><i aria-hidden="true"><u style={{ left: p(l.a), width: p(l.b - l.a) }}/></i><b>{eur(l.v)}</b></li>)}</ul></CadreT>;
}
function Seuils({ T, montant }) {
  const S = T.seuils; if (!S) return null;
  const rond = (v) => montant(v).replace(/[.,]\d\d(?=\s*€|\u00a0€|\u202f€)/, ''), l = (k, q) => ({ k, nom: tr('dg.t.' + k), v: Math.min(100, Math.max(0, q.pct || 0)), ecrit: `${nombre(q.pct || 0, { maximumFractionDigits: 1 })}\u00a0%`, sous: `${rond(S.ca)} / ${rond(q.max)}${q.prorata ? ' · ' + tr('dg.t.prorata') : ''}${S.partiel ? ' · ' + tr('gx.partielC') : ''}` });   // (29 déc., revue) le seuil du pourcentage, prorata nommé
  return <CadreT titre={tr('dg.t.seuils', { a: String(S.an) })} classe="is-seuils" attrs={{ 'data-dg-seuils': '' }}><Barres aria={tr('dg.t.seuils', { a: String(S.an) })} max={100} L={[l('plafond', S.plafond), l('tva', S.tva)]}/></CadreT>;
}

export default function DeclarerGuide({ D, montant }) {
  const [copie, setCopie] = React.useState(false);
  const [sitesOuverts, setSitesOuverts] = React.useState(false);
  const ordi = useOrdinateur();
  React.useEffect(() => { if (!copie) return undefined; const t = setTimeout(() => setCopie(false), 1800); return () => clearTimeout(t); }, [copie]);
  if (!D || D.etat === 'lecture') return <div className="n-dg n-dg-attente" data-dg="lecture" aria-busy="true"><span className="n-v4-os n-dg-os-bloc" aria-hidden="true"/></div>;
  if (D.question) return <Question D={D}/>;

  const enCours = D.etat === 'encours';
  const confTete = enCours && !!D.confirme;
  const manque = Array.isArray(D.manque) ? D.manque : [];
  const sites = Array.isArray(D.sites) ? D.sites : [];
  const copier = async () => { if (D.copier && (await D.copier.faire())) setCopie(true); };
  const T = D.tableau || null, declares = T ? (D.historique || []).filter((h) => h.ym.slice(0, 4) === String(T.an)).reduce((t, h) => t + Math.round((h.ca || 0) * 100), 0) : 0;
  let n = 0;
  const num = () => { n += 1; return n; };
  let nManque = 0;   // « Ce qui manque » reste l'étape 2 (la ligne sous le montant y renvoie), même rangée plus bas dans le tableau
  // (27 déc.) Au téléphone elle est À SA PLACE, entre 1 et 3 : tout en bas, on lisait 1, 3, 4, 5… puis 2. Absente quand rien ne manque.
  const blocManque = () => (
    <>{manque.length ? (
        <Etape n={nManque} cle="manque" titre={tr('dg.e2.titre')} phrase={tr('dg.e2.phrase')} pourquoi={tr('dg.e2.pq')} attrs={{ 'data-urssaf-manque': String(manque.length) }}>
          <ul className="n-dg-manques">
            {manque.map((m) => (
              <li key={m.cle} className="n-dg-manque" {...(m.attrs || {})}>
                <span className="n-dg-manque-txt"><b>{m.titre}</b>{m.sous ? <small>{m.sous}</small> : null}</span>
                {m.geste ? (m.geste.href
                  ? <a className="sb-touche n-dg-touche" href={m.geste.href} target="_blank" rel="noopener noreferrer" data-dg-geste={m.cle}>{m.geste.libelle}</a>
                  : <button type="button" className="sb-touche n-dg-touche" onClick={m.geste.onClick} data-dg-geste={m.cle}>{m.geste.libelle}</button>) : null}
              </li>
            ))}
          </ul>
        </Etape>
    ) : null}</>
  );
  return (
    <div className="n-dg" data-dg={D.etat} data-prevision-ca-v4={cts(D.ca)} data-arg-partiel={D.partiel ? '1' : undefined} {...(D.racine || {})}>
      {/* (31 déc., dessin validé par Julien) UN écran d'abord : la question, l'anneau ou « Tout est en règle ». Les cinq étapes s'ouvrent par « Déclarer ». */}
      {D.heros || null}
      <div className="n-dg-tableau gx" data-dg-heros={D.heros ? '' : undefined}>{D.heros ? null : <div className="n-dg-cadre is-declarer">
      {/* La période et sa date limite, une ligne. */}
      <header className="n-dg-periode" data-dg-periode={D.yms ? D.yms.join(',') : ''}>
        <p className="n-dg-periode-nom">{D.periodeTitre}</p>
        <p className="n-dg-periode-quand" data-dg-echeance={D.joursRestants == null ? '' : String(D.joursRestants)}>{D.quand}</p>
        {/* La période d'avant vient d'être notée et celle-ci est en cours : la confirmation calme EN TÊTE (une fois, pas à l'étape 5). */}
        {confTete ? <p className="n-dg-confirme n-dg-confirme-tete" data-dg-confirme={D.confirme.ym} data-dg-confirme-tete=""><IconeV3 nom="coche" taille={16}/><span>{D.confirme.texte}</span></p> : null}
      </header>

      {/* 1 · LE MONTANT À DÉCLARER */}
      <Etape n={num()} cle="montant" titre={D.auMoins || (D.precompte && D.precompte.couvertC > 0) ? tr('upc.reste') : tr('dg.e1.titre')} phrase={enCours ? tr('dg.e1.phraseEnCours') : tr('dg.e1.phrase')} garde={enCours || !D.copier} pourquoi={D.pqMontant}>
        <p className="n-dg-case" data-dg-case="">{D.caseNom}</p>
        <div className="n-dg-ligne-montant" data-dg-ca={cts(D.ca)} data-urssaf-ligne="ca" data-eur={D.ca == null ? '' : String(D.ca)}>
          <Montant valeur={D.ca} montant={montant} attrs={{ 'data-dg-ca-val': '' }}/>
          {D.copier && !enCours && D.ca != null ? (
            <button type="button" className="sb-touche n-dg-touche n-dg-copier" onClick={copier} data-dg-copier={D.copier.texte} aria-label={tr('dg.copierAria', { m: D.copier.texte })} aria-live="polite">
              <IconeV3 nom={copie ? 'coche' : 'copier'} taille={16}/><span>{copie ? tr('dg.copie') : tr('dg.copier')}</span>
            </button>
          ) : null}
        </div>
        {D.couverture ? <p className="n-dg-couv" data-arg-couverture={D.couverture} {...(D.estime ? { 'data-urssaf-estime-c': String(D.estime.c), 'data-urssaf-estime-n': String(D.estime.n), 'data-dg-en-lecture': String(D.estime.n) } : {})}>{D.couvertureVers
          ? <a href={`#dg-t-${D.couvertureVers}`} className="n-dg-couv-lien" data-dg-couv-vers={D.couvertureVers}
            onClick={(e) => { const t = document.getElementById(`dg-t-${D.couvertureVers}`); if (t) { e.preventDefault(); t.scrollIntoView({ block: 'center', behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } }}>{D.couverture}</a>
          : D.couverture}</p> : null}
        {/* (24 déc., report dans le train) Précompte eBay : ce que la plateforme a déjà déclaré, dit à côté du montant (jamais dedans). */}
        {D.precompte && (D.precompte.couvertC > 0 || D.precompte.aVerifierC > 0) ? <p className="n-dg-couv n-dg-precompte" data-urssaf-ligne="precompte" data-precompte-couvert={String(D.precompte.couvertC)} data-precompte-averifier={String(D.precompte.aVerifierC)}>
          {D.precompte.couvertC > 0 ? <><span>{tr('upc.dejaEbay')}</span><span aria-hidden="true">{' · '}</span><b>{montant(D.precompte.couvertC / 100)}</b><span aria-hidden="true">{' · '}</span></> : null}
          <span>{D.precompte.aVerifierC > 0 ? tr('upc.aVerifier', { x: montant(D.precompte.aVerifierC / 100) }) : tr('upc.pasRedeclarer')}</span>
        </p> : null}
        {/* Par site : un seul site ⇒ sa ligne tout de suite (« Vinted · 3 ventes », sans redire le total) ; plusieurs ⇒ replié, leurs logos à la place d'un compte. */}
        {sites.length ? <>
          {sites.length > 1 ? (
            <button type="button" className="n-dg-replie" aria-expanded={sitesOuverts} onClick={() => setSitesOuverts((v) => !v)} data-dg-sites-ouvrir="" data-arg-v4-sites={String(sites.length)}>
              <span>{tr('dg.sites')}</span>
              <span className="n-dg-replie-logos" aria-hidden="true">{sites.map((s) => (LOGO_SITE[s.site] ? <MarqueSite key={s.site} site={LOGO_SITE[s.site]} taille={24} forme="tuile" ton="encre" attrs={{ 'data-dg-logo': s.site }}/> : null))}</span>
              <span className={cx('n-dg-chev', sitesOuverts && 'is-ouvert')} aria-hidden="true">›</span>
            </button>
          ) : null}
          <ul className={cx('n-dg-sites', sites.length === 1 && 'is-seul')} hidden={sites.length > 1 && !sitesOuverts} data-arg-v4-sites={sites.length === 1 ? '1' : undefined}>
            {sites.map((s) => {
              const pasLu = s.etat === 'pasLu';
              return <li key={s.site} className="n-dg-site" data-dg-site={s.site} data-arg-v4-site={s.site} data-etat={s.etat} data-cts={s.centimes == null ? '' : String(s.centimes)}>
                <span className="n-dg-site-logo">{LOGO_SITE[s.site] ? <MarqueSite site={LOGO_SITE[s.site]} taille={24} forme="tuile" ton="encre" attrs={{ 'data-dg-logo': s.site }}/> : null}</span>
                <span className="n-dg-site-nom">{NOM_SITE[s.site] || s.site}<small>{pasLu ? tr('dg.site.pasLu') : tr('dg.site.ventes', { n: s.n })}</small></span>
                {/* Un seul site : son montant EST le total, déjà écrit en grand — jamais le même nombre deux fois. */}
                {sites.length > 1 ? <span className="n-dg-site-val">{pasLu || s.centimes == null ? '—' : montant(s.centimes / 100)}</span> : null}
              </li>;
            })}
          </ul>
        </> : null}
      </Etape>

      {/* 3 · LES COTISATIONS ESTIMÉES */}
      {(() => { if (manque.length) nManque = num(); return null; })()}
      {ordi ? null : blocManque()}
      <Etape n={num()} cle="cotis" titre={tr('dg.e3.titre')} phrase={tr('dg.e3.phrase')} pourquoi={D.pqCotis}>
        <div className="n-dg-ligne-cotis" data-dg-cotis={cts(D.cotis)}>
          <span className="n-dg-moyen">{D.cotis == null || D.auMoins ? '—' : montant(D.cotis)}</span>
          <span className="n-dg-taux-bloc"><span className="n-dg-taux" data-dg-taux="">{tr('dg.e3.taux', { taux: D.taux })}</span><span className="n-dg-regime" data-dg-regime="">{D.regimeNom}</span></span>
        </div>
        {/* (29 déc., revue) Montant partiel ⇒ les cotisations aussi, marquées partielles (sans « ≥ » ; le manque est NOMMÉ sous le montant,
            une fois — le même nombre ne s'écrit pas deux fois). */}
        {D.partiel && D.cotis != null ? <p className="n-dg-couv" data-dg-cotis-couv="">{tr('gx.partielC')}</p> : null}
      </Etape>

      {/* 4 · OÙ DÉCLARER */}
      <Etape n={num()} cle="ou" titre={tr('dg.e4.titre')} phrase={D.limiteTexte ? tr('dg.e4.phrase', { date: D.limiteTexte }) : ''} pourquoi={D.pqOu}>
        <a className="sb-touche n-dg-touche n-dg-large n-dg-lien" href={D.lien} target="_blank" rel="noopener noreferrer" data-dg-lien="" data-dg-limite={D.limiteIso || ''} data-declarer-urssaf="" data-urssaf-site="">
          <span>{tr('dg.e4.lien')}</span><IconeV3 nom="externe" taille={15}/>
        </a>
      </Etape>

      {/* 5 · J'AI DÉCLARÉ */}
      <Etape n={num()} cle="declarer" titre={tr('dg.e5.titre')} fait={!!D.confirme && !D.declarer && !confTete}
        phrase={D.declarer ? tr('dg.e5.phrase') : D.confirme && !confTete ? tr('dg.e5.phraseFait') : D.ouvreLe ? tr('dg.e5.pasEncore', { date: D.ouvreLe }) : ''}
        garde={!D.declarer && !(D.confirme && !confTete)} pourquoi={tr('dg.e5.pq')}>
        {D.confirme && !confTete ? <p className="n-dg-confirme" data-dg-confirme={D.confirme.ym}><IconeV3 nom="coche" taille={16}/><span>{D.confirme.texte}</span></p> : null}
        {D.declarer ? <div className="n-dg-geste"><BoutonBlanc icone={<IconeV3 nom="coche" taille={18}/>} onClick={D.declarer.onClick}
          attrs={{ 'data-dg-declare': D.declarer.ym, 'data-urssaf-cest-declare': D.declarer.ym, 'data-fu-geste': '' }}>{D.declarer.libelle}</BoutonBlanc></div> : null}
      </Etape>

      </div>}
      <CadreT titre={tr('dg.t.declarations')} classe="is-declarations" droite={T && declares > 0 ? <span className="gx-couv">{tr('dg.t.declares', { m: montant(declares / 100), a: String(T.an) })}</span> : null}>
        {Array.isArray(D.historique) && D.historique.length ? <ul className="n-dg-hist" data-dg-historique={String(D.historique.length)}>
          {D.historique.map((h) => <li key={h.ym} data-dg-hist={h.ym}><span>{h.libelle}</span><span className="n-dg-hist-val">{h.ca == null ? '—' : montant(h.ca)}</span><span className="n-dg-hist-coche" aria-hidden="true"><IconeV3 nom="coche" taille={14}/></span></li>)}
        </ul> : <p className="gx-val"><span className="gx-couv">{tr('dg.t.aucune')}</span></p>}
      </CadreT>
      {T ? <AnneeRecue T={T} montant={montant}/> : null}
      {T ? <Reste T={T} montant={montant}/> : null}
      {T ? <Seuils T={T} montant={montant}/> : null}
      {/* 2 · CE QUI MANQUE, à l'ordinateur : sous le tableau, sur toute la largeur. */}
      {ordi && !D.heros ? blocManque() : null}

      <div className="n-dg-docs"><Plus D={D}/></div>
      </div>
    </div>
  );
}
