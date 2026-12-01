// Découpé d'App.jsx (démarrage léger, 8 nov.) : chargé à la demande par App.jsx.
// Déplacement MÉCANIQUE (le code est celui d'App.jsx, inchangé) — voir docs/passation/2026-11-08-demarrage-leger.md.
import { vendCourant } from '../profilVendeur.js';   // (28 nov., main-vert) Sneakers seulement
import { C, Card, LignePanne, ScreenHead } from '../App.jsx';
import { tr } from '../i18n/index.js';
import { Groupe, Rangee, Carte, Pourquoi } from '../natif/index.js';   // (28 nov., lot sneakers-cote) l'entrée de la feuille « Sneakers »
import '../natif/ecrans/stats.css';   // (1er déc., lot argent-simple) le chiffre et sa ligne (.n-pm-*)


// ⟦← App.jsx #1⟧
function PrixMarche({ data, baseKO, sousNav = null }) {
  const eur2 = (n) => n.toFixed(n % 1 ? 2 : 0).replace('.', ',');
  const groups = data && data.groups;
  const valo = data && data.valo;
  return (
    <div data-prix-marche="" data-espace="argent" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 16 }}>
      <ScreenHead titreCoque icon="euro" title={tr('nav.compta')} sous={sousNav ? <div className="vrm-stats-sous-nav" data-stats-sous-nav="">{sousNav}</div> : null}
        desc="Ce que tes ventes disent du prix — par modèle et taille, pour tarifer et racheter juste." />
      {baseKO ? (
        <LignePanne>{tr('stats.ventesLuesPrix')}</LignePanne>
      ) : groups == null ? (
        <div style={{ fontSize: 13, color: C.muted }}>{tr('stats.lectureVentes')}</div>
      ) : (<>
        {/* (1er déc., lot argent-simple — Julien : « simple mais beau ») LE chiffre, et UNE ligne : sur combien d'annonces
            (la couverture NOMMÉE à côté, CLAUDE.md §5). La règle et l'écart d'affichage passent sous « Pourquoi ? ». */}
        {valo && valo.reconnu > 0 && (
          <Carte attrs={{ 'data-pm-valeur': String(Math.round(valo.marche * 100)), 'data-pm-sur': String(valo.reconnu), 'data-pm-total': String(valo.total) }}>
            <div className="n-pm-tete">
              <p className="n-pm-lib">{tr('stats.valeurStockLigne')}</p>
              <p className="n-pm-v" data-pm-chiffre="">≈ {eur2(valo.marche)}&nbsp;€</p>
              <p className="n-pm-sur" data-pm-couverture="">{valo.total > valo.reconnu ? tr('ars.pm.surSur', { n: valo.reconnu, total: valo.total }) : tr('ars.pm.sur', { n: valo.reconnu })}</p>
              <Pourquoi attrs={{ 'data-pm-pourquoi': 'valeur' }}>
                {tr('ars.pm.regle')}
                {valo.affiche > 0 ? (() => { const ec = Math.round((valo.affiche / (valo.marcheAffiche || valo.marche) - 1) * 100);   // (12 nov.) mêmes annonces des deux côtés
                  return <> {tr('ars.pm.affiche', { v: eur2(valo.affiche) })} {Math.abs(ec) >= 5 ? tr(ec > 0 ? 'ars.pm.audessus' : 'ars.pm.dessous', { p: Math.abs(ec) }) : tr('ars.pm.aligne')}</>; })() : null}
              </Pourquoi>
            </div>
          </Carte>
        )}
        {/* (28 nov., lot sneakers-cote) la valeur du stock au prix VRM par RÉFÉRENCE fabricant (SES ventes), l'entonnoir, en masse. */}
        {vendCourant() === 'sneakers' ? <Groupe attrs={{ 'data-snk-entree': 'prix-marche' }}><Rangee titre={tr('ars.pm.parReference')} sousTitre={tr('snk.entreeDetail')} fin="chevron" onClick={() => { try { window.dispatchEvent(new CustomEvent('vrm:sneakers', { detail: 'valeur' })); } catch (_) {} }} attrs={{ 'data-snk-ouvrir': 'valeur' }}/></Groupe> : null}
        {groups.length === 0 ? (
        <Card style={{ padding: 16 }}>
          <div style={{ fontSize: 13, color: C.text, lineHeight: 1.55 }}>
            {tr('stats.encoreAssezVentes')} <b>{tr('stats.moinsDeuxVentes')}</b> {tr('stats.memeModeleTaille')}
          </div>
        </Card>
      ) : (<>
        {/* « Prix habituel » (plus « médian ») dit UNE fois, dans l'en-tête du groupe ; la taille à l'encre (le vert est réservé
            à un écart positif réel). La règle : sous « Pourquoi ? ». */}
        <Groupe titre={tr('ars.pm.groupe')} attrs={{ 'data-pm-groupe': String(groups.length) }}>
          {groups.map((gr, i) => (
            <Rangee key={i} titre={<><span style={{ textTransform: 'capitalize' }}>{gr.modele}</span> <span className="n-pm-taille" data-pm-taille="">T{gr.taille}</span></>}
              sousTitre={tr('ars.pm.ventes', { n: gr.n }) + ' · ' + tr('ars.pm.fourchette', { min: eur2(gr.min), max: eur2(gr.max) }) + (gr.stock > 0 ? tr('stats.stock', { stock: String(gr.stock) }) : '')}
              valeur={eur2(gr.med) + '\u00a0€'} valeurForte attrs={{ 'data-pm-ligne': '', 'data-pm-med': String(Math.round(gr.med * 100)), 'data-pm-n': String(gr.n) }}/>
          ))}
        </Groupe>
        <Pourquoi attrs={{ 'data-pm-pourquoi': 'liste' }}>{tr('ars.pm.regleListe')} {tr('stats.modeleHorsGrands')}</Pourquoi>
      </>)}
      </>)}
    </div>
  );
}
export { PrixMarche };
