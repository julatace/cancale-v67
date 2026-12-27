// ═══════════════════════════════════════════════════════════════════════════
// LES ÉCRANS DES DÉMOS (20 déc. 2026) — des écrans de VRM REDESSINÉS en petit, sur les données inventées de
// ./donnees.js. Rien n'est lu ni écrit : chaque scène est une fonction de son `etat` (./scenarios.js).
// Le curseur vise `data-demo-cible` ; le lecteur pose `data-demo-appui` sur la cible enfoncée.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, date as dateLocale } from '../i18n/index.js';
import { MarqueSite } from '../plateformes/MarqueSite.jsx';
import { parmiProposes } from '../../api/_lib/plateformes-ouvertes.js';   // (27 déc., Julien) le film ne montre que les sites proposés
import { ARTICLES, MEMBRES, CODE_RETRAIT, SITES, NOMS, DOMAINES, ARGENT, eur } from './donnees.js';

const Tete = ({ cle, vars }) => <div className="demo-tete"><span className="demo-tete-titre">{tr(cle, vars)}</span></div>;
const Photo = ({ a, grand }) => <img className={'demo-photo' + (grand ? ' is-grand' : '')} src={a.photo} alt="" width={grand ? 96 : 40} height={grand ? 96 : 40}/>;
const Etiquette = ({ ton = 'gris', children }) => <span className={'demo-etiquette is-' + ton}>{children}</span>;
const Ligne = ({ a, sous, fin, cible, choisi, entre, i = 0 }) => (
  <div className={'demo-ligne' + (choisi ? ' is-choisi' : '') + (entre ? ' is-entre' : '')} data-demo-cible={cible} style={{ '--i': i }}>
    <Photo a={a}/>
    <span className="demo-ligne-texte"><b>{a.titre}</b><small>{sous}</small></span>
    <span className="demo-ligne-fin">{fin}</span>
  </div>
);
const Bouton = ({ cible, plein, children }) => <span role="presentation" className={'demo-bouton' + (plein ? ' is-plein' : '')} data-demo-cible={cible}>{children}</span>;
const Coche = ({ on }) => <span className={'demo-coche' + (on ? ' is-on' : '')} aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>;
const sousArticle = (a) => `${tr('demo.s.taille', { t: a.taille })} · ${a.n}`;

function Sites({ etat }) {
  return (<>
    <Tete cle="demo.s.comptes"/>
    <div className="demo-groupe-titre">{tr('demo.s.ajouterSite')}</div>
    <div className="demo-grille">
      {SITES.map((s, i) => (
        <div key={s} className={'demo-tuile' + (etat.choisi === s ? ' is-choisi' : '')} data-demo-cible={'site-' + s} style={{ '--i': i }}>
          <MarqueSite site={s} taille={32} forme="seule" ton="encre"/><span>{NOMS[s]}</span>
        </div>
      ))}
    </div>
  </>);
}
function Brancher({ etat }) {
  const s = etat.site;
  const pas = [['pas-extension', 'demo.s.pasExtension', {}], ['pas-ouvrir', 'demo.s.pasOuvrir', { domaine: DOMAINES[s] }]];
  return (<>
    <Tete cle="demo.s.comptes"/>
    <div className="demo-feuille">
      <div className="demo-feuille-tete"><MarqueSite site={s} taille={24} forme="seule" ton="encre"/><b>{tr('demo.s.brancherTitre', { site: NOMS[s] })}</b></div>
      {pas.map(([c, k, v], i) => (
        <div key={c} className={'demo-pas' + (etat.fait > i ? ' is-fait' : '')} data-demo-cible={c}>
          <span className="demo-pas-n">{etat.fait > i ? <Coche on/> : i + 1}</span><span>{tr(k, v)}</span>
        </div>
      ))}
    </div>
  </>);
}
function Annonces({ etat }) {
  return (<>
    <Tete cle="demo.s.annonces"/>
    <div className="demo-groupe-titre"><MarqueSite site={etat.site || 'vinted'} taille={14} forme="seule" ton="doux"/> {NOMS[etat.site || 'vinted']}</div>
    {ARTICLES.slice(0, etat.n || 4).map((a, i) => <Ligne key={a.n} a={a} i={i} entre={etat.arrivent} sous={sousArticle(a)} fin={<><b>{eur(a.prix)}</b><Etiquette>{tr('demo.s.enLigne')}</Etiquette></>}/>)}
  </>);
}
function Fiche({ etat }) {
  const a = ARTICLES[etat.article || 0];
  return (<>
    <Tete cle="demo.s.annonces"/>
    <div className="demo-fiche">
      <Photo a={a} grand/>
      <b className="demo-fiche-titre">{a.titre} · {a.couleur}</b>
      <span className="demo-fiche-sous">{sousArticle(a)}</span>
      <div className="demo-fiche-chiffres"><span><small>{tr('demo.s.prix')}</small><b>{eur(a.prix)}</b></span><span><small>{tr('demo.s.achat')}</small><b>{eur(a.achat)}</b></span></div>
      <Bouton cible="vendre-partout" plein>{tr('demo.s.vendrePartout')}</Bouton>
    </div>
  </>);
}
function Partout({ etat }) {
  const a = ARTICLES[etat.article || 0];
  return (<>
    <Tete cle="demo.s.annonces"/>
    <div className="demo-feuille">
      <div className="demo-feuille-tete"><Photo a={a}/><b>{tr('demo.s.ouCa')}</b></div>
      {parmiProposes(SITES).map((s) => (
        <div key={s} className="demo-pas" data-demo-cible={'coche-' + s}>
          <MarqueSite site={s} taille={20} forme="seule" ton="encre"/><span>{NOMS[s]}</span><Coche on={(etat.coches || []).includes(s)}/>
        </div>
      ))}
      <Bouton cible="publier" plein>{tr('demo.s.publier')}</Bouton>
    </div>
  </>);
}
function EnLigne({ etat }) {
  const a = ARTICLES[etat.article || 0];
  return (<>
    <Tete cle="demo.s.annonces"/>
    <div className="demo-fiche is-court"><Photo a={a}/><b className="demo-fiche-titre">{a.titre} · {a.couleur}</b></div>
    {parmiProposes(SITES).map((s, i) => (
      <div key={s} className="demo-pas">
        <MarqueSite site={s} taille={20} forme="seule" ton="encre"/><span>{NOMS[s]}</span>
        {etat.faits > i ? <Etiquette>{tr('demo.s.enLigne')}</Etiquette> : <Etiquette>{tr('demo.s.enCours')}</Etiquette>}
      </div>
    ))}
  </>);
}
function Dorment({ etat }) {
  const n = (etat.choisis || []).length;
  return (<>
    <Tete cle="demo.s.dorment"/>
    {ARTICLES.slice(0, 4).map((a, i) => <Ligne key={a.n} a={a} i={i} cible={'dort-' + i} choisi={(etat.choisis || []).includes(i)} sous={tr('demo.s.jours', { n: a.jours })} fin={<Coche on={(etat.choisis || []).includes(i)}/>}/>)}
    <div className="demo-bas"><Bouton cible="republier" plein>{tr('demo.s.republier', { n })}</Bouton></div>
  </>);
}
function Repub({ etat }) {
  return (<>
    <Tete cle="demo.s.annonces"/>
    {ARTICLES.slice(1, 4).map((a, i) => <Ligne key={a.n} a={a} i={i} sous={sousArticle(a)} fin={etat.faits > i ? <Etiquette>{tr('demo.s.enLigne')}</Etiquette> : <Etiquette>{tr('demo.s.brouillon')}</Etiquette>}/>)}
  </>);
}
function Favoris({ etat }) {
  const a = ARTICLES[0];
  return (<>
    <Tete cle="demo.s.favoris"/>
    <div className="demo-fiche is-court"><Photo a={a}/><span className="demo-ligne-texte"><b>{a.titre}</b><small>{tr('demo.s.membres', { n: MEMBRES.length })}</small></span></div>
    {MEMBRES.map((m) => <div key={m} className="demo-pas"><span className="demo-avatar" aria-hidden="true">{m[0].toUpperCase()}</span><span>{m}</span></div>)}
    <div className="demo-bas"><Bouton cible="envoyer-offre" plein>{tr('demo.s.envoyerOffre')}</Bouton></div>
  </>);
}
function File({ etat }) {
  const attentes = [0, 34, 51];
  return (<>
    <Tete cle="demo.s.favoris"/>
    <div className="demo-groupe-titre">{tr('demo.s.offre')}</div>
    {MEMBRES.map((m, i) => (
      <div key={m} className="demo-pas"><span className="demo-avatar" aria-hidden="true">{m[0].toUpperCase()}</span><span>{m}</span>
        {etat.envoyes > i ? <Etiquette>{tr('demo.s.envoye')}</Etiquette> : <Etiquette>{tr('demo.s.attente', { n: attentes[i] || 20 })}</Etiquette>}
      </div>
    ))}
  </>);
}
function Ventes({ etat }) {
  const a = ARTICLES[0];
  return (<>
    <Tete cle="demo.s.ventes"/>
    {etat.nouvelle ? <Ligne a={a} entre cible="vente-0" sous={tr('demo.s.nouvelle')} fin={<><b>{eur(65)}</b><Etiquette ton="ambre">{tr('demo.s.aPoster')}</Etiquette></>}/> : null}
    {ARTICLES.slice(1, 3).map((b, i) => <Ligne key={b.n} a={b} i={i + 1} sous={sousArticle(b)} fin={<><b>{eur(b.prix)}</b><Etiquette>{tr('demo.s.enRoute')}</Etiquette></>}/>)}
  </>);
}
function VenteFiche({ etat }) {
  const a = ARTICLES[0];
  return (<>
    <Tete cle="demo.s.ventes"/>
    <div className="demo-fiche">
      <Photo a={a} grand/>
      <b className="demo-fiche-titre">{a.titre} · {a.couleur}</b>
      <span className="demo-fiche-sous">{sousArticle(a)}</span>
      {etat.parti ? <Etiquette>{tr('demo.s.depose')}</Etiquette>
        : etat.pret ? <Etiquette>{tr('demo.s.bordereauPret')}</Etiquette>
          : <Bouton cible="imprimer" plein>{tr('demo.s.imprimer')}</Bouton>}
    </div>
  </>);
}
function Achats({ etat }) {
  const a = ARTICLES[2];
  const limite = dateLocale(new Date(Date.now() + 6 * 864e5), { weekday: 'short', day: 'numeric', month: 'short' });
  return (<>
    <Tete cle="demo.s.achats"/>
    <Ligne a={a} cible="achat-0" sous={etat.etat === 'relais' ? tr('demo.s.limite', { date: limite }) : tr('demo.s.relais')}
      fin={etat.etat === 'relais' ? <><Etiquette ton="ambre">{tr('demo.s.auRelais')}</Etiquette><span className="demo-diode" aria-hidden="true"/></> : <Etiquette>{tr('demo.s.enRoute')}</Etiquette>}/>
    {ARTICLES.slice(3, 4).map((b) => <Ligne key={b.n} a={b} sous={tr('demo.s.relais')} fin={<Etiquette>{tr('demo.s.enRoute')}</Etiquette>}/>)}
  </>);
}
function Retrait({ etat }) {
  const a = ARTICLES[2];
  return (<>
    <Tete cle="demo.s.achats"/>
    <div className="demo-fiche">
      <Photo a={a}/>
      <small className="demo-fiche-sous">{tr('demo.s.code')}</small>
      <b className="demo-code">{CODE_RETRAIT}</b>
      <span className="demo-fiche-sous">{tr('demo.s.relais')}</span>
      {etat.retire ? <Etiquette>{tr('demo.s.dansStock')}</Etiquette> : <Bouton cible="retire">{tr('demo.s.retire')}</Bouton>}
    </div>
  </>);
}
function Courbe({ points }) {
  const max = Math.max(...points), min = Math.min(...points);
  const d = points.map((v, i) => `${i ? 'L' : 'M'}${(i / (points.length - 1)) * 100},${36 - ((v - min) / (max - min || 1)) * 32}`).join(' ');
  return <svg className="demo-courbe" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>;
}
function Argent({ etat }) {
  const tuiles = [['tuile-vendu', 'demo.s.vendu', ARGENT.vendu], ['tuile-benefice', 'demo.s.benefice', ARGENT.benefice], ['tuile-urssaf', 'demo.s.urssaf', ARGENT.urssaf]];
  return (<>
    <Tete cle="demo.s.argent"/>
    <div className="demo-heros"><small>{tr('demo.s.vendu')}</small><b>{eur(ARGENT.vendu)}</b><Courbe points={ARGENT.courbe}/></div>
    <div className="demo-tuiles">
      {tuiles.slice(1).map(([c, k, v], i) => <div key={c} className={'demo-tuile-chiffre' + (etat.montre > i + 1 ? ' is-vu' : '')} data-demo-cible={c}><b>{eur(v)}</b><small>{tr(k)}</small></div>)}
    </div>
    <div className="demo-pas" data-demo-cible="calcul"><span>{tr('demo.s.calcul')}</span><span className="demo-chevron" aria-hidden="true">›</span></div>
    {etat.calcul ? <div className="demo-calcul">{tr('demo.s.calculDetail')}</div> : null}
  </>);
}
function Scanner({ etat }) {
  const a = ARTICLES[1];
  return (<>
    <Tete cle="demo.s.scanner"/>
    <div className={'demo-viseur is-' + etat.phase}>
      <Photo a={a} grand/>
      <span className="demo-viseur-coins" aria-hidden="true"/>
      {etat.phase === 'lit' ? <span className="demo-viseur-trait" aria-hidden="true"/> : null}
    </div>
    {etat.phase === 'trouve'
      ? <div className="demo-fiche is-court is-entre"><Photo a={a}/><span className="demo-ligne-texte"><b>{a.titre} · {a.couleur}</b><small>{tr('demo.s.reconnu')} · {sousArticle(a)}</small></span></div>
      : <div className="demo-groupe-titre">{tr(etat.phase === 'lit' ? 'demo.s.lecture' : 'demo.s.vise')}</div>}
    {etat.phase === 'trouve' ? <div className="demo-bas"><Bouton cible="ouvrir-fiche" plein>{tr('demo.s.ouvrirFiche')}</Bouton></div> : null}
  </>);
}

export const SCENES = { sites: Sites, brancher: Brancher, annonces: Annonces, fiche: Fiche, partout: Partout, enLigne: EnLigne, dorment: Dorment, repub: Repub, favoris: Favoris, file: File, ventes: Ventes, venteFiche: VenteFiche, achats: Achats, retrait: Retrait, argent: Argent, scanner: Scanner };
