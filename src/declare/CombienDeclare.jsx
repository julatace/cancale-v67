// ══════════════════════════════════════════════════════════════════════════
// vrm.center/combien-je-declare — « COMBIEN JE DÉCLARE ? » (15 déc. 2026, page publique, sans compte)
// ══════════════════════════════════════════════════════════════════════════
// Une calculette pour un vendeur particulier ou micro-entrepreneur. Tout le calcul est dans
// src/declare/regleDeclare.js, qui IMPORTE les règles de l'app (profil fiscal, frais par site, DAC7, URSSAF,
// seuils) : ici, seulement la saisie et le rendu. Aucun nombre de seuil ni de taux n'est écrit dans ce fichier
// (scripts/audit-combien-declare.cjs le refuse). Rien de ce qui est saisi ne part : ni envoi, ni stockage.
// Un morceau à part (chargé seulement sur cette adresse) ; ses textes aussi (`ajouterTextes`, 5 langues).
// CSP : aucun script en ligne ; le titre et la description sont posés par le script de la page.
// ══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, monnaie, nombre, date, ajouterTextes } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import ChoixLangue from '../i18n/ChoixLangue.jsx';
import { calculDeclare, STATUTS, SITES, TAUX_PROPOSES, detailTauxStandard, lireTaux, DAC7, SOURCES_FRAIS, SOURCES_OFFICIELLES, SOURCES_SEUILS } from './regleDeclare.js';
import fr from '../i18n/langues/fr/declare.js';
import en from '../i18n/langues/en/declare.js';
import es from '../i18n/langues/es/declare.js';
import it from '../i18n/langues/it/declare.js';
import de from '../i18n/langues/de/declare.js';
import './declare.css';

ajouterTextes({ fr, en, es, it, de });

const NOMS_SITES = { vinted: 'Vinted', leboncoin: 'Leboncoin', ebay: 'eBay', vestiaire: 'Vestiaire Collective' };
const LEGAL = [['legal.cgv', '/legal/cgv.html'], ['legal.confidentialite', '/legal/confidentialite.html'], ['legal.mentions', '/legal/mentions-legales.html']];
const eur = (c) => (c == null ? '—' : monnaie(c / 100));
const pct = (v) => nombre(v, { maximumFractionDigits: 1 });
// Un taux à écrire dans le champ : la virgule de la langue, sans séparateur de milliers.
const tauxSaisi = (v) => nombre(v, { maximumFractionDigits: 1, useGrouping: false });

function poserMeta() {
  try {
    document.title = tr('cd.titrePage');
    let m = document.querySelector('meta[name="description"]');
    if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'description'); document.head.appendChild(m); }
    m.setAttribute('content', tr('cd.description'));
  } catch (_) {}
}

function Champ({ id, label, valeur, onChange, mode = 'decimal', erreur = false, msgErreur = '', petit = false }) {
  const idErr = `${id}-err`;
  return (
    <div className={'cd-champ' + (petit ? ' cd-champ-petit' : '')}>
      <label htmlFor={id}>{label}</label>
      <input id={id} type="text" inputMode={mode} autoComplete="off" value={valeur} onChange={(e) => onChange(e.target.value)}
        aria-invalid={erreur ? 'true' : undefined} aria-describedby={erreur ? idErr : undefined} data-cd-champ={id}/>
      {erreur ? <p id={idErr} className="cd-erreur" data-cd-erreur={id}>{msgErreur}</p> : null}
    </div>
  );
}

function Source({ s }) {
  const texte = s.releve ? tr('cd.source', { titre: s.titre, date: date(s.releve + 'T12:00:00') }) : s.titre;
  return s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{texte}</a> : <span>{texte}</span>;
}

export default function CombienDeclare() {
  const langue = useLangue();
  const [statut, setStatut] = React.useState(null);
  const [sites, setSites] = React.useState({});
  const [taux, setTaux] = React.useState(() => tauxSaisi(TAUX_PROPOSES[0].taux));
  React.useEffect(poserMeta, [langue]);
  const r = React.useMemo(() => calculDeclare({ statut, sites, taux }), [statut, sites, taux, langue]);
  const poser = (site, champ) => (v) => setSites((s) => ({ ...s, [site]: { ...(s[site] || {}), [champ]: v } }));
  const det = detailTauxStandard();

  const calcule = r.statut && r.statut !== 'inconnu';
  const resultat = !r.statut ? <p className="cd-note" data-cd-etat="aChoisir">{tr('cd.res.choisis')}</p>
    : r.statut === 'inconnu' ? null
    : r.erreur ? <p className="cd-note" data-cd-etat="erreur">{tr('cd.res.erreur')}</p>
    : !r.utilises ? <p className="cd-note" data-cd-etat="vide">{tr('cd.res.vide')}</p>
    : (
      <>
        <section className="cd-bloc" aria-labelledby="cd-touche">
          <h3 id="cd-touche">{tr('cd.touche.titre')}</h3>
          <ul className="cd-liste">
            {r.lignes.filter((l) => l.utilise).map((l) => (
              <li key={l.site} data-cd-touche={l.site} data-cd-touche-etat={l.touche.etat}>
                <span className="cd-liste-nom">{NOMS_SITES[l.site]}</span>
                <span className="cd-liste-valeur">
                  <b data-cd-centimes={l.touche.cTouche == null ? '' : l.touche.cTouche}>{eur(l.touche.cTouche)}</b>
                  <small>{l.touche.etat === 'releve' ? tr('cd.touche.releve')
                    : l.touche.etat === 'inconnu' ? tr(l.touche.raison === 'montant' ? 'cd.touche.montant' : l.touche.raison === 'nonVerifie' ? 'cd.touche.nonVerifie' : 'cd.touche.statutPasSu')
                    : tr('cd.touche.aucuns')}</small>
                </span>
              </li>
            ))}
          </ul>
        </section>

        {r.profil.dac7 ? (
          <section className="cd-bloc" aria-labelledby="cd-dac7">
            <h3 id="cd-dac7">{tr('cd.dac7.titre')}</h3>
            <ul className="cd-liste">
              {r.lignes.filter((l) => l.utilise).map((l) => (
                <li key={l.site} data-cd-dac7={l.site} data-cd-dac7-verdict={l.dac7 && l.dac7.verdict ? l.dac7.verdict : 'passu'}>
                  <span className="cd-liste-nom">{NOMS_SITES[l.site]}</span>
                  <span className="cd-liste-valeur"><b>{!l.dac7 || !l.dac7.verdict ? '—' : l.dac7.verdict === 'atteint' ? tr('cd.dac7.atteint') : tr('cd.dac7.sous')}</b>
                    {!l.dac7 || !l.dac7.verdict ? <small>{tr('cd.dac7.pasSu')}</small> : null}</span>
                </li>
              ))}
            </ul>
            <p className="cd-note">{tr('cd.dac7.regle', { n: DAC7.ventes, montant: monnaie(DAC7.centimes / 100, 'EUR', { maximumFractionDigits: 0 }) })}</p>
          </section>
        ) : null}

        {r.statut === 'particulier' ? <p className="cd-phrase" data-cd-urssaf="rien">{tr('cd.particulier.urssaf')}</p> : null}
        {r.statut === 'societe' ? <p className="cd-phrase" data-cd-societe="">{tr('cd.societe')}</p> : null}

        {r.urssaf ? (
          <section className="cd-bloc" aria-labelledby="cd-urssaf" data-cd-urssaf="micro">
            <h3 id="cd-urssaf">{tr('cd.micro.titre')}</h3>
            <div className="cd-chiffres">
              <div><span>{tr('cd.micro.ca')}</span>
                <b data-cd-ca={r.urssaf.ca == null ? '' : r.urssaf.ca} data-cd-partiel={r.urssaf.partiel ? '1' : '0'}>
                  {r.urssaf.ca == null ? '—' : r.urssaf.partiel ? tr('cd.auMoins', { montant: monnaie(r.urssaf.ca) }) : monnaie(r.urssaf.ca)}</b></div>
              <div><span>{tr('cd.micro.cotisations')}</span>
                <b data-cd-apayer={r.urssaf.aPayer == null ? '' : r.urssaf.aPayer}>
                  {r.urssaf.aPayer == null ? '—' : r.urssaf.partiel ? tr('cd.auMoins', { montant: monnaie(r.urssaf.aPayer) }) : monnaie(r.urssaf.aPayer)}</b>
                {r.urssaf.taux != null ? <small>{tr('cd.micro.taux', { taux: pct(r.urssaf.taux) })}</small> : null}</div>
            </div>
            {r.urssaf.partiel ? <p className="cd-note" data-cd-manquent={r.urssaf.manquent.join(',')}>{tr('cd.micro.manque', { sites: r.urssaf.manquent.map((s) => NOMS_SITES[s]).join(', ') })}</p> : null}
            <p className="cd-note">{tr('cd.micro.recu')}</p>
          </section>
        ) : null}

        {r.profil.cotisations && r.urssaf && r.urssaf.ca != null ? (
          r.seuils ? (
            <section className="cd-bloc" aria-labelledby="cd-seuils">
              <h3 id="cd-seuils">{tr('cd.seuils.titre', { annee: String(r.seuils.annee) })}</h3>
              <ul className="cd-liste">
                <li data-cd-seuil="plafond" data-cd-seuil-etat={r.seuils.plafond.etat}>
                  <span className="cd-liste-nom">{tr('cd.seuils.plafond')}<small>{monnaie(r.seuils.plafond.seuil, 'EUR', { maximumFractionDigits: 0 })}</small></span>
                  <span className="cd-liste-valeur"><b>{r.seuils.partiel ? tr('cd.seuils.auMoins', { pct: pct(r.seuils.plafond.pct) }) : tr('cd.seuils.pct', { pct: pct(r.seuils.plafond.pct) })}</b>
                    {r.seuils.plafond.etat === 'depasse' ? <small>{tr('cd.seuils.plafondDepasse')}</small> : null}</span>
                </li>
                <li data-cd-seuil="tva" data-cd-seuil-etat={r.seuils.tva.etat}>
                  <span className="cd-liste-nom">{tr('cd.seuils.tva')}<small>{tr('cd.seuils.tvaSeuils', { seuil: monnaie(r.seuils.tva.seuil, 'EUR', { maximumFractionDigits: 0 }), majore: monnaie(r.seuils.tva.majore, 'EUR', { maximumFractionDigits: 0 }) })}</small></span>
                  <span className="cd-liste-valeur"><b>{r.seuils.partiel ? tr('cd.seuils.auMoins', { pct: pct(r.seuils.tva.pct) }) : tr('cd.seuils.pct', { pct: pct(r.seuils.tva.pct) })}</b>
                    {r.seuils.tva.etat === 'base_depasse' ? <small>{tr('cd.seuils.tvaBase')}</small> : r.seuils.tva.etat === 'majore_depasse' ? <small>{tr('cd.seuils.tvaMajore')}</small> : null}</span>
                </li>
              </ul>
              <p className="cd-sources">{SOURCES_SEUILS.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{tr(s.cle)}</a>)}</p>
            </section>
          ) : <p className="cd-note" data-cd-seuils="pasVerifies">{tr('cd.seuils.pasVerifies', { annee: String(r.annee) })}</p>
        ) : null}
      </>
    );

  return (
    <div className="cd" data-combien-declare="" data-cd-statut={r.statut || ''}>
      <header className="cd-nav">
        <a className="cd-marque" href="/"><img src="/vrm-logo-v5-96.png" srcSet="/vrm-logo-v5-96.png 1x, /vrm-logo-v5-192.png 2x" alt="" width="28" height="28"/><b>VRM</b></a>
      </header>
      <main className="cd-in">
        <section className="cd-hero">
          <p className="cd-surtitre">{tr('cd.surtitre')}</p>
          <h1 className="cd-h1">{tr('cd.titre')}</h1>
          <p className="cd-chapo">{tr('cd.chapo')}</p>
        </section>

        <form className="cd-form" onSubmit={(e) => e.preventDefault()} noValidate>
          <fieldset className="cd-carte">
            <legend className="cd-h2">{tr('cd.statut.titre')}</legend>
            <div className="cd-statuts">
              {STATUTS.map((s) => (
                <label key={s} className="cd-statut" data-cd-statut-choix={s}>
                  <input type="radio" name="cd-statut" value={s} checked={statut === s} onChange={() => setStatut(s)}/>
                  <span><b>{tr(`cd.statut.${s}`)}</b><small>{tr(`cd.statut.${s}.sous`)}</small></span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset className="cd-carte">
            <legend className="cd-h2">{tr('cd.ventes.titre', { annee: String(r.annee) })}</legend>
            <div className="cd-sites">
              {r.lignes.map((l) => {
                const v = sites[l.site] || {};
                const recu = l.frais.regle !== 'aucune';
                return (
                  <div key={l.site} className="cd-site" data-cd-site={l.site}>
                    <h3>{NOMS_SITES[l.site]}</h3>
                    <div className="cd-site-champs">
                      <Champ id={`cd-${l.site}-n`} label={tr('cd.ventes.n')} mode="numeric" valeur={v.n || ''} onChange={poser(l.site, 'n')} erreur={l.erreurs.n} msgErreur={tr('cd.erreur.nombre')} petit/>
                      <Champ id={`cd-${l.site}-montant`} label={tr('cd.ventes.montant')} valeur={v.montant || ''} onChange={poser(l.site, 'montant')} erreur={l.erreurs.montant} msgErreur={tr('cd.erreur.montant')}/>
                      {recu ? <Champ id={`cd-${l.site}-recu`} label={tr('cd.ventes.recu')} valeur={v.recu || ''} onChange={poser(l.site, 'recu')} erreur={l.erreurs.recu} msgErreur={tr('cd.erreur.montant')}/> : null}
                    </div>
                    <p className="cd-site-source">{recu ? <span>{tr(l.site === 'vinted' ? 'cd.ventes.recuVinted' : 'cd.ventes.recuAide')} </span> : null}
                      {(SOURCES_FRAIS[l.site] || []).filter((s) => s.url).map((s) => <Source key={s.url} s={s}/>)}</p>
                  </div>
                );
              })}
            </div>
          </fieldset>

          {r.profil.cotisations ? (
            <fieldset className="cd-carte" data-cd-taux="">
              <legend className="cd-h2">{tr('cd.taux.titre')}</legend>
              <div className="cd-taux">
                <Champ id="cd-taux" label={tr('cd.taux.label')} valeur={taux} onChange={setTaux} erreur={r.urssaf ? r.urssaf.tauxErreur : false} msgErreur={tr('cd.taux.erreur')} petit/>
                <div className="cd-pilules" role="group" aria-label={tr('cd.taux.proposes')}>
                  {TAUX_PROPOSES.map((t) => (
                    <button key={t.id} type="button" className="cd-pilule" aria-pressed={lireTaux(taux).v === t.taux ? 'true' : 'false'}
                      onClick={() => setTaux(tauxSaisi(t.taux))} data-cd-taux-propose={t.id}>{tr(`cd.taux.${t.id}`)} · {pct(t.taux)} %</button>
                  ))}
                </div>
              </div>
              <p className="cd-note">{tr('cd.taux.detail', { taux: pct(TAUX_PROPOSES[0].taux), cot: pct(det[0].taux), form: pct(det[1].taux) })}</p>
            </fieldset>
          ) : null}
        </form>

        <section className="cd-carte cd-resultat" aria-labelledby="cd-res" aria-live="polite" data-cd-calcule={calcule ? '1' : '0'}>
          <h2 id="cd-res" className="cd-h2">{tr('cd.res.titre')}</h2>
          {r.statut === 'inconnu' ? (
            <div data-cd-etat="inconnu">
              {[1, 2, 3].map((i) => <p key={i} className="cd-phrase">{tr(`cd.inconnu.${i}`)}</p>)}
            </div>
          ) : resultat}
        </section>

        <section className="cd-fin">
          <p className="cd-mention" data-cd-mention="">{tr('cd.mention')}</p>
          <p className="cd-sources" data-cd-officielles="">{SOURCES_OFFICIELLES.map((s) => <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.nom}</a>)}</p>
          <p className="cd-note">{tr('cd.prive')}</p>
          <a className="cd-essayer" href="/?inscription" data-cta="inscription-declare">{tr('cd.essayer')}</a>
        </section>
      </main>
      <footer className="cd-pied">
        <nav aria-label={tr('cd.pied')}>
          <a href="/">{tr('cd.accueil')}</a>
          <a href="/tarifs">{tr('cd.tarifs')}</a>
          {LEGAL.map(([l, h]) => <a key={h} href={h}>{tr(l)}</a>)}
        </nav>
        <ChoixLangue className="cd-langue"/>
      </footer>
    </div>
  );
}
