// ═══════════════════════════════════════════════════════════════════════════
//  LE PAYS DU VENDEUR À L'ÉCRAN (22 déc. 2026, international-22dec) — la règle est src/pays.js
// ═══════════════════════════════════════════════════════════════════════════
//   · `ChoixPays`       : la liste des pays (inscription, Ma configuration, Paramètres) — les cinq pays de Julien en tête ;
//   · `DeclarerPays`    : « Déclarer » hors de France — le statut du pays « Bientôt », ce que VRM fait déjà (vendu, reçu,
//                         DAC7), l'explication du pays sous « Pourquoi ? », les pages officielles. AUCUN montant calculé.
//   · `FicheEntreprisePays` : « Mon entreprise » hors de France, dans LA fiche unique (`vrm_pro_facture`, Ma facture) —
//                         les numéros du pays à la place du SIRET, les mentions de facture du pays, et pourquoi VRM
//                         n'émet pas encore la facture (décision du 11 nov. ; SdI en Italie ; Verifactu en Espagne).
// Les noms des pays viennent d'Intl (dans la langue affichée) : aucun nom de pays à traduire à la main.
import React from 'react';
import { tr, localeCourante, monnaie } from './i18n/index.js';
import { Pourquoi } from './natif/index.js';
import { paysOrdonnes, nomPays, champsEntreprise, verifierChamp, manquantsPays, facturePays, declarerPays, sourceDac7, sousDac7, valeurPays, paysADemander } from './pays.js';
import './pays-moment.css';
import { jaugesPays, fiscalitePays, pasTrouve } from './fiscalitePays.js';   // (23 déc.) les seuils vérifiés du pays
import { totauxParDevise, manquesParDevise } from './ebay/argentDevise.js';   // (23 déc.) un total par devise, jamais mélangés
import { caAnnee } from './microEntreprise.js';
import { dac7ParPlateforme } from './seuilsAnnee.js';

export { paysOrdonnes };

export function ChoixPays({ valeur, onChange, id, disabled = false, style, className = '' }) {
  const loc = localeCourante();
  return (
    <select id={id} className={className} value={valeur || ''} disabled={disabled} onChange={(e) => onChange && onChange(e.target.value)}
      aria-label={tr('pays.lib')} data-choix-pays={valeur || ''} style={{ minHeight: 44, ...(style || {}) }}>
      {paysOrdonnes(loc).map((p) => <option key={p} value={p}>{nomPays(p, loc)}</option>)}
    </select>
  );
}

const lien = { color: 'var(--n-accent-texte, inherit)', fontWeight: 600, textDecoration: 'none' };

export function SourcesPays({ sources }) {
  if (!Array.isArray(sources) || !sources.length) return null;
  return (
    <div data-pays-sources="" style={{ marginTop: 10 }}>
      <div style={{ fontSize: 13, fontWeight: 600 }}>{tr('pays.sources')}</div>
      <ul style={{ margin: '4px 0 0', paddingLeft: 18, fontSize: 13, lineHeight: 1.5 }}>
        {sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" style={lien}>{s.nom}</a></li>)}
      </ul>
      <small style={{ display: 'block', marginTop: 4, opacity: 0.75 }}>{tr('pays.lu')}</small>
    </div>
  );
}

// « Déclarer » hors de France. `pays` : le code (jamais 'FR' ici).
// (23 déc., international-ebay) + « Cette année » (`ChiffresPays`) : le reçu en euros et dans chaque devise de compte eBay,
// les seuils VÉRIFIÉS du pays (src/fiscalitePays.js) avec leur lien, DAC7 par plateforme, « VRM n'est pas un conseiller
// fiscal ». Entrées LUES par l'appelant : `ligne` (la publication `vinted_urssaf_mois`), `horsEuro` (`ventesEbayHorsEuro`).
export function DeclarerPays({ pays, className = 'vrm-compta-carte', ligne, horsEuro, now }) {
  const loc = localeCourante();
  const d = declarerPays(pays);
  const nom = nomPays(pays, loc);
  const sources = [...((d && d.sources) || []), sourceDac7(pays)];
  return (
    <div className={className} data-declarer-pays={pays} data-urssaf-cache="">
      <h3 className="vrm-titre-compta" style={{ margin: '0 0 2px', fontSize: 17, fontWeight: 700 }}>{tr('pays.declarer.titre', { pays: nom })}</h3>
      <p className="vrm-aide" style={{ margin: '0 0 10px', fontSize: 13, opacity: 0.8 }}>{tr('pays.declarer.sous')}</p>
      {d && d.statut ? (
        <div data-pays-statut={pays} style={{ fontSize: 15, marginBottom: 6 }}>
          {tr('pays.declarer.statut', { statut: tr(d.statut) })} · <b data-pays-bientot="">{tr('pays.bientot')}</b>
        </div>
      ) : null}
      {ligne !== undefined || horsEuro !== undefined ? <ChiffresPays pays={pays} ligne={ligne} horsEuro={horsEuro} now={now}/> : <div data-pays-deja="" style={{ fontSize: 15, marginBottom: 6 }}>{tr('pays.declarer.dejaFait')}</div>}
      {pays === 'GB' ? <div data-pays-devise="GBP" style={{ fontSize: 13, marginBottom: 6 }}>{tr('fisc.vintedGbp')}</div> : null}
      <Pourquoi label={tr('natif.pourquoi')}>
        <div data-pays-explication="">
          {((d && d.texte) || []).map((k) => <p key={k} style={{ margin: '0 0 6px' }}>{tr(k)}</p>)}
          {sousDac7(pays) ? <p style={{ margin: '0 0 6px' }} data-pays-dac7="">{tr('pays.declarer.dac7')}</p> : null}
          <SourcesPays sources={sources}/>
        </div>
      </Pourquoi>
    </div>
  );
}

// ── « CETTE ANNÉE » : les chiffres du pays ─────────────────────────────────────
// Aucun calcul ici : `caAnnee` (src/microEntreprise.js), `dac7ParPlateforme` (src/seuilsAnnee.js), `jaugesPays`
// (src/fiscalitePays.js), `totauxParDevise` (src/ebay/argentDevise.js). Trois états partout : `undefined` en lecture
// (rien), `null` pas su (« — »), valeur lue. Un total ne mélange jamais deux devises.
const ETATS_JAUGE = { atteint: 'fisc.etat.atteint', auMoins: 'fisc.etat.auMoins', passu: 'fisc.etat.passu', devise: 'fisc.etat.devise', sous: 'fisc.etat.sous' };
// (23 déc.) « £ », « $ » (symbole court) : en français, Intl écrit « £GB » et « $US ».
const argentPays = (x, dev = 'EUR', o) => monnaie(x, dev, { currencyDisplay: 'narrowSymbol', ...o });
export function ChiffresPays({ pays, ligne, horsEuro, now }) {
  const t = now || Date.now();
  const annee = new Date(t).getUTCFullYear();
  const eurAnnee = ligne ? caAnnee(ligne, annee) : null;
  const eurAnneePrec = ligne ? caAnnee(ligne, annee - 1) : null;
  const lignesHE = horsEuro && Array.isArray(horsEuro.lignes) ? horsEuro.lignes : (horsEuro === null ? null : undefined);
  const jauges = jaugesPays(pays, { eurAnnee, eurAnneePrec, horsEuro: lignesHE || null, horsEuroManques: horsEuro && horsEuro.nonComptees, now: t });
  const b = { debut: Date.UTC(annee, 0, 1), fin: Date.UTC(annee + 1, 0, 1) };
  const parDevise = Array.isArray(lignesHE) ? totauxParDevise(lignesHE, b.debut, b.fin) : {};
  const manques = horsEuro && Array.isArray(horsEuro.nonComptees) ? manquesParDevise(horsEuro.nonComptees, b.debut, b.fin) : {};
  // (23 déc., décision de Julien) Leboncoin et Vestiaire Collective sont FERMÉS aux clients (« Arrive bientôt ») : hors de France,
  // DAC7 ne montre que les plateformes ouvertes (Vinted, eBay) — la règle `dac7ParPlateforme` est la même, seule la liste est filtrée.
  const PLATEFORMES_OUVERTES = ['Vinted', 'eBay'];
  const dac7Brut = sousDac7(pays) && ligne ? dac7ParPlateforme({ ligne, annee }) : null;
  const dac7 = dac7Brut ? { ...dac7Brut, plateformes: dac7Brut.plateformes.filter((p) => PLATEFORMES_OUVERTES.includes(p.plateforme)) } : null;
  const pt = pasTrouve(pays);
  const f = fiscalitePays(pays);
  const ligneChiffre = (k, libelle, valeur, attrs) => (
    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 15, padding: '6px 0', borderBottom: '1px solid var(--n-separateur, rgba(127,127,127,.2))' }} {...attrs}>
      <span>{libelle}</span><b style={{ whiteSpace: 'nowrap' }}>{valeur}</b>
    </div>
  );
  const seuilTexte = (j) => (j.seuil != null ? argentPays(j.seuil, j.devise, { maximumFractionDigits: 0 }) : '');
  return (
    <div data-pays-chiffres={pays} style={{ margin: '4px 0 8px' }}>
      <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.8, margin: '2px 0 2px' }}>{tr('fisc.titre', { annee: String(annee) })}</div>
      {ligneChiffre('eur', tr('fisc.recuEur'), ligne === undefined ? '…' : !eurAnnee ? '—' : (eurAnnee.partiel ? tr('fisc.auMoins', { m: argentPays(eurAnnee.ca) }) : argentPays(eurAnnee.ca)),
        { 'data-fisc-recu': 'EUR', 'data-n': eurAnnee ? eurAnnee.ca : 'pas-su', 'data-partiel': eurAnnee && eurAnnee.partiel ? '1' : '0' })}
      {Object.entries(parDevise).map(([dev, x]) => ligneChiffre(dev, tr('fisc.recuDevise', { devise: dev }), manques[dev] ? tr('fisc.auMoins', { m: argentPays(x.montant, dev) }) : argentPays(x.montant, dev),
        { 'data-fisc-recu': dev, 'data-n': x.montant, 'data-partiel': manques[dev] ? '1' : '0' }))}
      {Object.entries(manques).filter(([dev]) => !parDevise[dev]).map(([dev, n]) => ligneChiffre('m' + dev, tr('fisc.recuDevise', { devise: dev }), '—', { 'data-fisc-recu': dev, 'data-n': 'pas-su', 'data-manque': n }))}
      {jauges.length ? <div data-fisc-jauges={jauges.length} style={{ marginTop: 8 }}>
        {jauges.map((j) => (
          <div key={j.id} data-fisc-jauge={j.id} data-etat={j.etat} data-valeur={j.valeur == null ? 'pas-su' : j.valeur} style={{ padding: '6px 0', fontSize: 14 }}>
            <div>{tr(j.cle, { seuil: seuilTexte(j), periode: j.periode && j.periode.anneeFiscale ? j.periode.anneeFiscale : '' })}</div>
            {j.etat !== 'info' ? <small style={{ display: 'block', opacity: 0.8 }}>
              <b>{tr(ETATS_JAUGE[j.etat] || 'fisc.etat.passu', { m: j.valeur == null ? '—' : argentPays(j.valeur, j.deviseVentes || j.devise), seuil: seuilTexte(j), n: j.n == null ? '—' : j.n })}</b>
            </small> : null}
            <small style={{ display: 'block' }}><a href={j.source.url} target="_blank" rel="noopener noreferrer" style={lien}>{j.source.nom}</a></small>
          </div>
        ))}
      </div> : null}
      {pt ? <div data-fisc-pas-trouve={pays} style={{ marginTop: 8, fontSize: 14 }}>
        <b>{tr('fisc.pasTrouve')}</b>
        <small style={{ display: 'block', opacity: 0.8 }}>{tr('fisc.pasTrouve.aide')}</small>
        <small style={{ display: 'block' }}><a href={pt.lien.url} target="_blank" rel="noopener noreferrer" style={lien}>{pt.lien.nom}</a></small>
      </div> : null}
      {dac7 && dac7.plateformes.length ? <div data-fisc-dac7={dac7.plateformes.length} style={{ marginTop: 8 }}>
        <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.8 }}>{tr('fisc.dac7.titre')}</div>
        {dac7.plateformes.map((p) => ligneChiffre(p.plateforme, p.plateforme,
          p.etat === 'passu' ? '—' : p.verdict === 'atteint' ? tr('fisc.dac7.atteint') : tr(p.verdict === 'sous' ? 'fisc.dac7.sous' : 'fisc.dac7.auMoins', { n: p.n, m: argentPays(p.centimes / 100) }),
          { 'data-fisc-dac7-plateforme': p.plateforme, 'data-verdict': p.verdict || 'aumoins' }))}
      </div> : null}
      {f && f.declarer ? <div style={{ marginTop: 8, fontSize: 14 }} data-fisc-declarer="">{tr('fisc.ouDeclarer')} <a href={f.declarer.url} target="_blank" rel="noopener noreferrer" style={lien}>{f.declarer.nom}</a></div> : null}
      <Pourquoi label={tr('natif.pourquoi')}><p style={{ margin: 0 }}>{tr('fisc.pourquoi')}</p><small style={{ display: 'block', marginTop: 4, opacity: 0.75 }}>{tr('fisc.lu')}</small></Pourquoi>
      <small data-fisc-conseiller="" style={{ display: 'block', marginTop: 6, opacity: 0.75 }}>{tr('fisc.pasConseiller')}</small>
    </div>
  );
}

// Les mentions de facture du pays et pourquoi VRM ne l'émet pas encore.
export function MentionsFacturePays({ pays }) {
  const f = facturePays(pays);
  if (!f || f.emission) return null;
  return (
    <section className="vrm-fp-section" data-pays-mentions={pays}>
      <h3>{tr('pays.mentions.titre')}</h3>
      {Array.isArray(f.mentions)
        ? <ul style={{ margin: '0 0 8px', paddingLeft: 18, lineHeight: 1.55 }}>{f.mentions.map((k) => <li key={k}>{tr(k)}</li>)}</ul>
        : <p className="vrm-fp-muet">{tr('pays.mentions.pasEtudie')}</p>}
      <p data-pays-facture-pas-emise="" style={{ margin: '0 0 4px', fontWeight: 600 }}>{tr('pays.facture.pasEmise')}</p>
      <p className="vrm-fp-muet" style={{ margin: 0 }}>{tr(f.raison)}</p>
      {f.source ? <SourcesPays sources={[f.source]}/> : null}
    </section>
  );
}

// « Mon entreprise » hors de France, dans la fiche unique. `cfg` = la fiche lue ; `upd(k, v)` = l'écriture de la fiche
// (src/FacturePro.jsx : relue, fusionnée, comparer-et-échanger, gardée en attente hors réseau).
export function FicheEntreprisePays({ pays, cfg, upd }) {
  const c = cfg && typeof cfg === 'object' ? cfg : {};
  const manque = manquantsPays(pays, c);
  const champManque = new Set(manque.map((m) => m.champ));
  const champ = (k, label, aide, extra = {}) => (
    <label key={k} className={`vrm-fp-champ${extra.large ? ' is-large' : ''}`} data-fp-champ={k} data-fp-manque={champManque.has(k) ? '1' : undefined}>
      <span>{label}</span>
      <input type={extra.type || 'text'} value={c[k] || ''} autoComplete={extra.auto || 'off'} inputMode={extra.mode} onChange={(e) => upd(k, extra.majuscules ? e.target.value.toUpperCase() : e.target.value)}/>
      {aide ? <small>{aide}</small> : null}
    </label>
  );
  return (
    <div className="vrm-fp-ma-facture" data-fp-fiche={manque.length ? 'incomplete' : 'prete'} data-fiche-pays={pays}>
      <div className="vrm-fp-fiche">
        <div className={`vrm-fp-etat${manque.length ? ' is-manque' : ''}`} data-fp-etat={manque.length} role="status">
          {manque.length
            ? <><b>{tr('pays.fiche.manque', { n: manque.length })}</b><span>{manque.map((m) => tr(m.cle)).join(' · ')}</span></>
            : <b>{tr('pays.fiche.complete')}</b>}
        </div>
        <section className="vrm-fp-section">
          <h3>{tr('pays.fiche.titre')}</h3>
          <p className="vrm-fp-muet" style={{ marginTop: 0 }}>{tr('pays.fiche.sous')}</p>
          {champsEntreprise(pays).map((ch) => {
            const e = verifierChamp(ch, c[ch.k]);
            return (
              <label key={ch.k} className="vrm-fp-champ" data-fp-champ={ch.k} data-champ-pays={ch.k} data-champ-etat={e} data-fp-manque={champManque.has(ch.k) ? '1' : undefined}>
                <span>{tr(ch.cle)}</span>
                <input type="text" value={c[ch.k] || ''} autoComplete="off" onChange={(ev) => upd(ch.k, ev.target.value.toUpperCase())}/>
                <small>{e === 'invalide' ? tr(ch.cle + '.l') : tr(ch.cle + '.aide')}</small>
              </label>
            );
          })}
          {champ('nom', tr('pays.champ.nom'), null, { auto: 'organization' })}
          {champ('adresse', tr('pays.champ.adresse'), null, { auto: 'street-address', large: true })}
          {champ('email', tr('pays.champ.email'), null, { type: 'email', auto: 'email', mode: 'email', large: true })}
        </section>
        <MentionsFacturePays pays={pays}/>
      </div>
    </div>
  );
}

// (1er janv. 2027) Argent, au premier passage d'un compte neuf : « Où déclares-tu ? », une fois. Se retire dès SA réponse (`paysADemander`).
export function PaysAuBonMoment({ range, meta, creeLe, poser, devine = null }) {
  const [repondu, setRepondu] = React.useState(false);
  if (repondu || !paysADemander({ range, meta, creeLe })) return null;
  return (
    <section className="vrm-pays-moment" data-pays-demande="" aria-labelledby="vrm-pays-moment-t">
      <h2 id="vrm-pays-moment-t">{tr('pays.moment.titre')}</h2>
      <p>{tr('pays.moment.ligne')}</p>
      <PaysSetting range={null} actuel={null} devine={devine} source="argent" poser={poser} onFait={() => setRepondu(true)}/>
    </section>
  );
}

// Paramètres → Pays (et Ma configuration) : la liste, puis « Confirmer » — rien n'est écrit sans SON toucher.
// `actuel` = le pays effectif ; `poser(valeur)` = l'écriture synchronisée (`save(CLE_PAYS, …)`) ; `devine` = la devinette
// du navigateur, montrée comme telle quand rien n'est encore rangé.
export function PaysSetting({ actuel, range, poser, devine = null, source = 'parametres', onFait = null }) {
  const depart = range || devine || actuel || 'FR';
  const [choix, setChoix] = React.useState(depart);
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => { setChoix(range || devine || actuel || 'FR'); }, [range, actuel, devine]);
  const aConfirmer = !range || choix !== range;
  const confirmer = () => {
    let ok = false;
    try { ok = poser(valeurPays(choix, source)) !== false; } catch (_) { ok = false; }
    setMsg(ok ? tr('pays.enregistre', { pays: nomPays(choix, localeCourante()) }) : tr('pays.pasEnregistre'));
    if (ok && onFait) onFait(choix);
  };
  return (
    <div className="vrm-pays-reglage" data-reglage-pays-choix={range || ''} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '4px 0' }}>
      <ChoixPays valeur={choix} onChange={(p) => { setChoix(p); setMsg(''); }} style={{ fontSize: 16, padding: '8px 10px', borderRadius: 12 }}/>
      {!range && devine ? <small data-pays-devine="">{tr('pays.devine')}</small> : null}
      {aConfirmer ? <button type="button" className="sb-btn-plein" data-pays-confirmer="" onClick={confirmer} style={{ minHeight: 44, alignSelf: 'flex-start' }}>{tr('pays.confirmer')}</button> : null}
      {msg ? <small role="status" data-pays-msg="">{msg}</small> : null}
      <Pourquoi label={tr('natif.pourquoi')}><p style={{ margin: 0 }}>{tr('pays.pourquoi')}</p></Pourquoi>
    </div>
  );
}
