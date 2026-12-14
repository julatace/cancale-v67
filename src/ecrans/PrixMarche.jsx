// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
// (2 déc., lot argent-v2 — Julien : « moche », « trop de texte », « je ne veux plus de texte ») La FORME seulement : le
// chiffre et sa couverture en anneau, un graphique des ventes par modèle, le TOP 3 en cartes (photo d'une vente DE CE
// groupe, par identité : `gr.photo`, posée par grouperPrixMarche depuis la commande elle-même, jamais devinée), le reste
// regroupé par modèle et replié, la fourchette seulement si elle n'est pas « de X à X ». Aucun chiffre ne change
// (grouperPrixMarche, valoriserStock) ; les phrases passent sous « Pourquoi ? ».
import React from 'react';
import { vendReel } from '../profilVendeur.js';   // (28 nov., main-vert) Sneakers seulement
import { C, Card, LignePanne, ScreenHead, Icon } from '../App.jsx';
import { tr } from '../i18n/index.js';
import { montant } from '../format.js';
import { Groupe, Rangee, Carte, Pourquoi, Anneau } from '../natif/index.js';
import { ChampRecherche } from '../composants/ChampRecherche.jsx';   // (2 déc.) la recherche de Factures, la même forme   // (28 nov., lot sneakers-cote) l'entrée de la feuille « Sneakers »
import '../natif/ecrans/stats.css';   // (1er déc., lot argent-simple) le chiffre et sa ligne (.n-pm-*)

// (14 déc., fix-design — captures : « ≈ 21061 € ») Le montant par le formateur de l'app (`montant`, src/format.js) : les milliers
// groupés (« 21 061 »), les centimes seulement s'ils existent ; l'unité reste posée par l'écran (« &nbsp;€ »).
const eur2 = (n) => montant(n, { centimes: 'auto' }).replace(/\u00a0€$/, '');
// (14 déc., fix-design — captures : « Xt 6 », « Gel Kayano ») Le modèle est une CLÉ de regroupement (minuscules, sans tiret :
// `extractModel`) ; il s'écrit comme la marque l'écrit (« XT-6 », « Gel-Kayano »), jamais « mis en majuscules » mot à mot.
// Un modèle absent de la table garde l'ancienne écriture (chaque mot commence par une majuscule).
const NOMS_MODELES = {
  'xt 6': 'XT-6', 'p 6000': 'P-6000', 'p6000': 'P-6000', 'sl 72': 'SL 72', 'gel kayano': 'Gel-Kayano', 'gel nimbus': 'Gel-Nimbus', 'gel lyte': 'Gel-Lyte',
  'gel resolution': 'Gel-Resolution', 'fuelcell': 'FuelCell', 'zoom fly': 'Zoom Fly', 'mexico 66': 'Mexico 66', 'old skool': 'Old Skool',
};
const nomModele = (m) => { const k = String(m || '').trim().toLowerCase(); return NOMS_MODELES[k] || k.replace(/(^|\s)\S/g, (c) => c.toUpperCase()); };
// La fourchette n'est dite que si elle en est une (« de 102 à 102 € » ne s'affiche jamais).
const plage = (gr) => (gr.min !== gr.max ? tr('ars.pm.plage', { min: eur2(gr.min), max: eur2(gr.max) }) : '');

function VignettePm({ photo, petite = false }) {
  const [ko, setKo] = React.useState(false);
  return (
    <span className={`n-pm-vignette${petite ? ' is-petite' : ''}`} aria-hidden="true" data-pm-photo={photo && !ko ? '1' : '0'}>
      {photo && !ko ? <img src={photo} alt="" loading="lazy" decoding="async" onError={() => setKo(true)}/> : <Icon name="tag" size={petite ? 18 : 26}/>}
    </span>
  );
}

// Le graphique : les ventes par modèle (somme des ventes de ses tailles), les 5 premiers — la même source que la liste.
function VentesParModele({ modeles }) {
  const top = modeles.slice(0, 5);
  const max = Math.max(1, ...top.map((m) => m.n));
  if (!top.length) return null;
  return (
    <figure className="n-pm-graphe" data-pm-graphe={String(top.length)}>
      <figcaption className="n-pm-graphe-titre">{tr('ars.pm.grapheTitre')}</figcaption>
      <ol>
        {top.map((m, i) => (
          <li key={m.modele} data-pm-barre={m.modele}>
            <span className="n-pm-graphe-nom">{nomModele(m.modele)}</span>
            <span className="n-pm-graphe-piste" aria-hidden="true"><span className={`n-pm-graphe-plein${i === 0 ? ' is-fort' : ''}`} style={{ width: `${Math.max(6, Math.round((m.n / max) * 100))}%` }}/></span>
            <span className="n-pm-graphe-n">{m.n}</span>
          </li>
        ))}
      </ol>
    </figure>
  );
}

// ⟦← App.jsx #1⟧
function PrixMarche({ data, baseKO, sousNav = null }) {
  const groups = data && data.groups;
  const valo = data && data.valo;
  const [q, setQ] = React.useState('');
  // Par modèle, le plus vendu d'abord (l'ordre de grouperPrixMarche est gardé dedans).
  const modeles = React.useMemo(() => {
    const m = new Map();
    for (const gr of (groups || [])) { if (!m.has(gr.modele)) m.set(gr.modele, { modele: gr.modele, n: 0, lignes: [] }); const x = m.get(gr.modele); x.n += gr.n; x.lignes.push(gr); }
    return [...m.values()].sort((a, b) => b.n - a.n);
  }, [groups]);
  const top = React.useMemo(() => (groups || []).slice(0, 3), [groups]);
  const reste = React.useMemo(() => {
    const dansTop = new Set(top);
    const cherche = q.trim().toLowerCase().replace(/\s+/g, ' ');
    const garde = (gr) => !cherche || String(gr.modele).toLowerCase().includes(cherche) || ('t' + gr.taille) === cherche.replace(/\s/g, '') || String(gr.taille) === cherche;
    return modeles.map((m) => ({ ...m, lignes: m.lignes.filter((gr) => !dansTop.has(gr) && garde(gr)) })).filter((m) => m.lignes.length);
  }, [modeles, top, q]);
  const nReste = Math.max(0, (groups || []).length - top.length);
  return (
    <div data-prix-marche="" data-espace="argent" className="n-pm" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 24 }}>
      <ScreenHead titreCoque icon="euro" title={tr('nav.compta')} sous={sousNav ? <div className="vrm-stats-sous-nav" data-stats-sous-nav="">{sousNav}</div> : null}
        desc="Ce que tes ventes disent du prix — par modèle et taille, pour tarifer et racheter juste." />
      {baseKO ? (
        <LignePanne>{tr('stats.ventesLuesPrix')}</LignePanne>
      ) : groups == null ? (
        <div style={{ fontSize: 13, color: C.muted }}>{tr('stats.lectureVentes')}</div>
      ) : (<>
        {/* LE chiffre, sa couverture en anneau (§5 : la couverture NOMMÉE à côté), le graphique des modèles ; les phrases sous « Pourquoi ? ». */}
        {valo && valo.reconnu > 0 ? (
          <Carte attrs={{ 'data-pm-valeur': String(Math.round(valo.marche * 100)), 'data-pm-sur': String(valo.reconnu), 'data-pm-total': String(valo.total) }}>
            <div className="n-pm-tete">
              <div className="n-pm-tete-ligne">
                <div className="n-pm-tete-chiffre">
                  <p className="n-pm-lib">{tr('ars.pm.valeur')}</p>
                  <p className="n-pm-v" data-pm-chiffre="">≈ {eur2(valo.marche)}&nbsp;€</p>
                  <p className="n-pm-sur" data-pm-couverture="">{tr('ars.pm.couverture', { n: valo.reconnu, total: valo.total })}</p>
                </div>
                <Anneau valeur={valo.reconnu} total={valo.total} taille={72} epaisseur={8} className="n-pm-anneau"
                  centre={`${Math.floor((valo.reconnu / Math.max(1, valo.total)) * 100)} %`} libelle={tr('ars.pm.couverture', { n: valo.reconnu, total: valo.total })}/>
              </div>
              <VentesParModele modeles={modeles}/>
              <Pourquoi attrs={{ 'data-pm-pourquoi': 'valeur' }}>
                {tr('ars.pm.regle')}
                {valo.affiche > 0 ? (() => { const ec = Math.round((valo.affiche / (valo.marcheAffiche || valo.marche) - 1) * 100);   // (12 nov.) mêmes annonces des deux côtés
                  return <> {tr('ars.pm.affiche', { v: eur2(valo.affiche) })} {Math.abs(ec) >= 5 ? tr(ec > 0 ? 'ars.pm.audessus' : 'ars.pm.dessous', { p: Math.abs(ec) }) : tr('ars.pm.aligne')}</>; })() : null}
              </Pourquoi>
            </div>
          </Carte>
        ) : null}
        {/* (28 nov., lot sneakers-cote) la valeur du stock au prix VRM par RÉFÉRENCE fabricant (SES ventes), l'entonnoir, en masse. */}
        {vendReel() === 'sneakers' ? <Groupe attrs={{ 'data-snk-entree': 'prix-marche' }}><Rangee titre={tr('ars.pm.parReference')} fin="chevron" onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:sneakers', { detail: 'valeur' })); } catch (_) {} }} attrs={{ 'data-snk-ouvrir': 'valeur' }}/></Groupe> : null}
        {groups.length === 0 ? (
        <Card style={{ padding: 16 }}>
          <div style={{ fontSize: 13, color: C.text, lineHeight: 1.55 }}>
            {tr('stats.encoreAssezVentes')} <b>{tr('stats.moinsDeuxVentes')}</b> {tr('stats.memeModeleTaille')}
          </div>
        </Card>
      ) : (<>
        {/* LE TOP 3 : les références qui se vendent le plus (l'ordre de grouperPrixMarche), en cartes. */}
        <section className="n-pm-top" data-pm-top={String(top.length)}>
          <h2 className="n-pm-section">{tr('ars.pm.top')}</h2>
          <ol className="n-pm-top-grille">
            {top.map((gr, i) => (
              <li key={gr.modele + '|' + gr.taille} className="n-pm-top-carte" data-pm-top-carte={String(i + 1)} data-pm-ligne="" data-pm-med={String(Math.round(gr.med * 100))} data-pm-n={String(gr.n)}>
                <VignettePm photo={gr.photo}/>
                <span className="n-pm-top-rang" aria-hidden="true">{i + 1}</span>
                <span className="n-pm-top-nom">{nomModele(gr.modele)}</span>
                <span className="n-pm-top-taille" data-pm-taille="">T{gr.taille}</span>
                <span className="n-pm-top-prix">{eur2(gr.med)}&nbsp;€</span>
                <span className="n-pm-pastilles">
                  <span className="n-pm-pastille">{tr('ars.pm.ventes', { n: gr.n })}</span>
                  {gr.stock > 0 ? <span className="n-pm-pastille is-stock" data-pm-stock={String(gr.stock)}>{tr('ars.pm.stock', { n: gr.stock })}</span> : null}
                </span>
              </li>
            ))}
          </ol>
        </section>
        {/* Le reste : par modèle, replié ; une recherche au-delà de 10 références. */}
        {nReste > 0 ? (
          <section className="n-pm-reste" data-pm-reste={String(nReste)}>
            <h2 className="n-pm-section">{tr('ars.pm.parModele')}</h2>
            {groups.length > 10 ? <div className="n-pm-recherche" data-pm-recherche=""><ChampRecherche valeur={q} onChange={setQ} placeholder={tr('ars.pm.chercher')} label={tr('ars.pm.chercher')}/></div> : null}
            <div className="n-pm-modeles">
              {reste.map((m) => (
                <details key={m.modele} className="n-pm-modele" data-pm-modele={m.modele} open={q.trim() ? true : undefined}>
                  <summary>
                    <VignettePm photo={(m.lignes.find((gr) => gr.photo) || {}).photo} petite/>
                    <span className="n-pm-modele-nom">{nomModele(m.modele)}</span>
                    <span className="n-pm-modele-n">{m.lignes.length}</span>
                  </summary>
                  <ul>
                    {m.lignes.map((gr) => (
                      <li key={gr.taille} className="n-pm-ligne" data-pm-ligne="" data-pm-med={String(Math.round(gr.med * 100))} data-pm-n={String(gr.n)}>
                        <span className="n-pm-taille" data-pm-taille="">T{gr.taille}</span>
                        <span className="n-pm-pastille">{tr('ars.pm.ventes', { n: gr.n })}</span>
                        {gr.stock > 0 ? <span className="n-pm-pastille is-stock" data-pm-stock={String(gr.stock)}>{tr('ars.pm.stock', { n: gr.stock })}</span> : null}
                        <span className="n-pm-ligne-prix">{plage(gr) ? <small data-pm-plage="">{plage(gr)}</small> : null}<b>{eur2(gr.med)}&nbsp;€</b></span>
                      </li>
                    ))}
                  </ul>
                </details>
              ))}
              {!reste.length ? <p className="n-pm-rien" data-pm-rien="">—</p> : null}
            </div>
          </section>
        ) : null}
        <Pourquoi attrs={{ 'data-pm-pourquoi': 'liste' }}>{tr('ars.pm.regleListe')} {tr('stats.modeleHorsGrands')}</Pourquoi>
      </>)}
      </>)}
    </div>
  );
}
export { PrixMarche };
