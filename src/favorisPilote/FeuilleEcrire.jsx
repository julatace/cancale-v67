// ── src/favorisPilote/FeuilleEcrire.jsx — « ÉCRIRE À N PERSONNES » (17 déc., lot favoris-app-17dec) ─────────────────────────────
// La feuille qui s'ouvre sur « Écrire » : à qui, le message, l'offre, le rythme et les plafonds DITS avant l'envoi. Son bouton
// « Envoyer à N » est SA confirmation (la commande part avec `confirme`, ADIST_CONFIRMER de l'extension). Rien ne change dans les
// plafonds, le rythme ou les gardes : on les LIT et on les dit (la cadence de SON compte, `vinted_cadence`).
//   · Message : « Mes messages » (ses modèles, tirés au hasard par l'extension) ou « Un message pour cet envoi » (le `texte` de la
//     commande, ≤ 2 000, variables {pseudo} {article} {prix} {a|b} — la règle de l'extension, `erreurVariablesFavori`).
//   · Offre : celle de SES réglages, ou un % choisi ici (le `taux` de la commande ; l'extension le range comme son réglage). Chaque
//     personne : le prix de l'offre, REMONTÉ au plancher s'il tombait dessous ; plancher ≥ prix ⇒ ni offre ni message pour elle
//     (la règle de l'extension, `offreDetail` dans ./centre.js). Jamais sous le plancher.
import React from 'react';
import { tr, nombre, localeCourante } from '../i18n/index.js';
import { Feuille, Groupe, Rangee, Vignette, Segmente, Bouton, Pourquoi } from '../natif/index.js';
import { composer, offreReglee, cadenceAffichee, dureeEnvoi, FC_MAX } from './centre.js';
import { erreurVariablesFavori, personnaliserMessageFavori } from '../favorisMessage.js';
import { erreurMessageAuto } from '../messageSur.js';
import { risqueDit } from './risqueDit.js';
import { raisonPorte } from './pilote.js';

const euros = (n) => (n == null ? '—' : `${Number(n).toLocaleString(localeCourante(), { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })} €`);
const TAUX = [5, 10, 15, 20];
const VARS = ['pseudo', 'article', 'prix'];

export default function FeuilleEcrire({ ouverte, onFermer, choisis = [], reglages = null, cadence = null, fiches = null, regle = null, porte = '', onEnvoyer, Icon }) {
  const reglees = offreReglee(reglages);
  const [mode, setMode] = React.useState('modeles');     // 'modeles' · 'texte'
  const [texte, setTexte] = React.useState('');
  const [offreChoix, setOffreChoix] = React.useState('reglage');   // 'reglage' · '5' · '10' · …
  const [envoi, setEnvoi] = React.useState(null);         // null · 'envoi' · { refus }
  const zone = React.useRef(null);
  React.useEffect(() => { if (ouverte) { setEnvoi(null); } }, [ouverte]);
  const taux = offreChoix === 'reglage' ? null : Number(offreChoix);
  const c = composer({ choisis, taux, reglees, fiches, regle });
  const cad = cadenceAffichee(cadence);
  const n = c.partent.length;
  const minutes = dureeEnvoi(n, cadence);
  const fauteTexte = mode === 'texte' ? (!texte.trim() ? 'vide' : texte.length > 2000 ? 'long' : erreurVariablesFavori(texte) ? 'variable' : erreurMessageAuto(texte) ? 'risque' : '') : '';
  const premier = choisis[0];
  const apercu = mode === 'texte' && premier && !fauteTexte ? personnaliserMessageFavori(texte, premier.pseudo, () => 0, { article: premier.titre, prix: (c.lignes[0] && c.lignes[0].offre) || premier.prix }) : '';
  const inserer = (v) => {
    const t = `{${v}}`; const el = zone.current;
    if (!el) { setTexte((x) => x + t); return; }
    const a = el.selectionStart || 0, b = el.selectionEnd || 0;
    const nv = texte.slice(0, a) + t + texte.slice(b);
    setTexte(nv);
    requestAnimationFrame(() => { try { el.focus(); el.setSelectionRange(a + t.length, a + t.length); } catch (_) {} });
  };
  const peut = !porte && n > 0 && !fauteTexte && envoi !== 'envoi';
  const envoyer = async () => {
    if (!peut) return;
    setEnvoi('envoi');
    const r = await onEnvoyer({ ids: c.partent, ...(mode === 'texte' ? { texte: texte.trim() } : {}), ...(taux != null ? { taux } : {}) });
    if (r && r.ok) onFermer(); else setEnvoi({ refus: (r && r.raison) || 'base', verdict: (r && r.verdict) || null });
  };
  const optionsOffre = [{ cle: 'reglage', libelle: reglees ? (reglees.mode === 'pct' ? tr('fc.e.offreReglagePct', { p: reglees.valeur }) : tr('fc.e.offreReglage')) : tr('fc.e.sansOffre'), attrs: { 'data-fc-offre': 'reglage' } },
    ...TAUX.map((t) => ({ cle: String(t), libelle: `−${t} %`, attrs: { 'data-fc-offre': String(t) } }))];
  return (
    <Feuille ouverte={ouverte} onFermer={onFermer} titre={tr('fc.e.titreSans')} detente="pleine" attrs={{ 'data-fc-feuille-ecrire': String(choisis.length) }}
      pied={<div className="vfc-e-pied">
        <Bouton variante="plein" large icone={<Icon name="send" size={18}/>} indisponible={!peut} chargement={envoi === 'envoi'} raison={porte ? tr('fp.raison.' + porte) : !n ? tr('fc.e.personne') : fauteTexte ? (fauteTexte === 'risque' ? risqueDit(texte) : tr('fc.e.faute.' + fauteTexte)) : ''}
          onClick={envoyer} attrs={{ 'data-fc-envoyer': String(n), 'data-fp-permis': peut ? 'oui' : 'non' }}>{tr('fc.e.envoyerN', { n })}</Bouton>
        {/* (29 déc., revue messages) la VRAIE raison du refus (la porte relue au geste) ; « Réessaie » seulement quand c'est la base */}
        {envoi && envoi.refus ? <p className="vfc-e-refus" role="alert" data-fc-refus={envoi.refus}>{envoi.verdict ? tr('fc.e.refusPorte', { r: tr('fp.raison.' + raisonPorte(envoi.verdict)) }) : envoi.refus === 'deja_attente' ? tr('fc.e.refusDeja') : tr('fc.e.refus')}</p> : null}
      </div>}>
      <div className="vfc-e" data-fc-e-corps="">
        <Groupe titre={tr('fc.e.a')}>
          <div className="vfc-e-qui" data-fc-e-qui={String(choisis.length)}>
            {choisis.slice(0, 8).map((x) => <span key={x.cle} className="vfc-e-pers"><Vignette src={x.photo} taille={44}/><span>{x.pseudo ? '@' + x.pseudo : '—'}</span></span>)}
            {choisis.length > 8 ? <span className="vfc-e-pers vfc-e-plus">+{choisis.length - 8}</span> : null}
          </div>
        </Groupe>
        <Groupe titre={tr('fc.e.message')} nu>
          <Segmente libelle={tr('fc.e.message')} valeur={mode} onChange={setMode}
            options={[{ cle: 'modeles', libelle: tr('fc.e.mesMessages'), attrs: { 'data-fc-mode': 'modeles' } }, { cle: 'texte', libelle: tr('fc.e.unMessage'), attrs: { 'data-fc-mode': 'texte' } }]}/>
          {mode === 'modeles' ? <p className="vfc-e-note" data-fc-e-note="modeles">{tr('fc.e.mesMessagesNote')}</p> : (
            <div className="vfc-e-texte">
              <textarea ref={zone} className="vfc-e-zone" rows={4} maxLength={2000} value={texte} onChange={(e) => setTexte(e.target.value)} placeholder={tr('fc.e.placeholder')} aria-label={tr('fc.e.unMessage')} data-fc-texte=""/>
              <div className="vfc-e-vars" role="group" aria-label={tr('fpm.inserer')}>
                {VARS.map((v) => <button key={v} type="button" className="sb-touche vfc-e-var" data-fc-var={v} onClick={() => inserer(v)}>{tr('fpm.v.' + v)}</button>)}
              </div>
              {fauteTexte && texte ? <p className="vfc-e-faute" data-fc-faute={fauteTexte}>{fauteTexte === 'risque' ? risqueDit(texte) : tr('fc.e.faute.' + fauteTexte)}</p> : null}
              {apercu ? <p className="vfc-e-apercu" data-fc-apercu=""><b>{tr('fc.e.apercu')}</b> {apercu}</p> : null}
            </div>
          )}
        </Groupe>
        <Groupe titre={tr('fc.e.offre')} nu>
          <Segmente libelle={tr('fc.e.offre')} valeur={offreChoix} onChange={setOffreChoix} forme="pilules" options={optionsOffre}/>
          {taux != null ? <p className="vfc-e-note">{tr('fc.e.offreDevient', { p: taux })}</p> : null}
        </Groupe>
        {c.avecOffre ? (
          <Groupe titre={tr('fc.e.parPersonne')} attrs={{ 'data-fc-e-offres': '' }}>
            {choisis.map((x, i) => { const l = c.lignes[i] || {};
              return <Rangee key={x.cle} titre={x.pseudo ? '@' + x.pseudo : '—'} sousTitre={x.titre || ''}
                valeur={l.part ? euros(l.offre) : tr('fc.e.nePartPas')} detailValeur={l.part ? (l.remontee ? tr('fc.e.remontee.' + (!l.de || l.de === 'mini' ? 'mini' : 'regle')) : tr('fc.e.surPrix', { prix: euros(x.prix) })) : tr('fc.e.raison.' + (l.raison || 'offre_sous_plancher'))}
                attrs={{ 'data-fc-e-ligne': x.cle, 'data-fc-e-part': l.part ? 'oui' : 'non', 'data-fc-e-offre': l.offre != null ? String(l.offre) : '', 'data-fc-e-remontee': l.remontee ? 'oui' : 'non' }}/>; })}
          </Groupe>
        ) : null}
        <Groupe titre={tr('fc.e.rythme')} attrs={{ 'data-fc-e-rythme': `${cad.pauseMin}-${cad.pauseMax}-${cad.parHeure}` }}>
          <Rangee titre={tr('fc.e.unToutes', { min: cad.pauseMin, max: cad.pauseMax })} icone={<Icon name="clock" size={18}/>} attrs={{ 'data-fc-e-r': 'pause' }}/>
          <Rangee titre={n ? tr('fc.e.duree', { n, min: minutes == null ? '—' : nombre(minutes) }) : tr('fc.e.personne')} icone={<Icon name="chrono" size={18}/>} attrs={{ 'data-fc-e-r': 'duree', 'data-fc-e-minutes': minutes == null ? '' : String(minutes) }}/>
          <Rangee titre={tr('fc.e.plafonds', { h: cad.parHeure, a: cad.actionsHeure })} sousTitre={cad.parJour ? tr('fc.e.parJour', { n: cad.parJour }) : tr('fc.e.parJourDiscretion')} icone={<Icon name="shield" size={18}/>} attrs={{ 'data-fc-e-r': 'plafonds' }}/>
        </Groupe>
        <Pourquoi attrs={{ 'data-fc-e-pourquoi': '' }}>
          <p>{tr('fc.e.pq.un', { max: FC_MAX })}</p>
          <p>{tr('fc.e.pq.deux')}</p>
          <p>{tr('fc.e.pq.trois')}</p>
          {c.sansPlancher ? <p data-fc-e-sans-plancher={String(c.sansPlancher)}>{tr('fc.e.pq.sansPlancher', { n: c.sansPlancher })}</p> : null}
        </Pourquoi>
      </div>
    </Feuille>
  );
}
