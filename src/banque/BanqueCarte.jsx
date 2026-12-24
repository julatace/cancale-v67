// ── ARGENT → FACTURES : LE RELEVÉ BANCAIRE ET SON RAPPROCHEMENT (28 nov., lot banque-factures) ──
// Les règles vivent dans ./releve.js (lecture, doublons) et ./rapprochement.js (propositions,
// clic) — ici : la feuille d'aperçu, le rangement en comparer-et-échanger, les rangées.
// Rien de payant, aucune connexion bancaire (§2.9) : le fichier est lu dans le navigateur.
// Trois états partout : `undefined` en cours · `null` pas su · valeur lue (§5).
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Bouton, Feuille, Faits, Fait, Vide } from '../natif/index.js';
import { CLE_BANQUE, lireReleve, fusionnerReleve, retirerReleve } from './releve.js';
import { rapprocher, appliquerGeste, versementsVintedDe } from './rapprochement.js';
import { modifierLigneCas } from '../ligneCas.js';

const eurC = (c) => (c == null ? '—' : `${c < 0 ? '−' : ''}${(Math.abs(c) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} €`);
const jourFr = (j) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(j || '')); return m ? `${m[3]}/${m[2]}/${m[1]}` : '—'; };
const ACCEPT = '.csv,.txt,.ofx,.qif,.xml,.sta,text/csv,application/xml,text/xml';

// `deps` : { base, entetes, estampille, lireTout } · `versementsAutres`, `achats` : 3 états.
export default function BanqueCarte({ deps, versementsAutres, achats, icone = null }) {
  useLangue();
  const [releve, setReleve] = React.useState(undefined);         // la ligne `vrm_banque_releve`
  const [vinted, setVinted] = React.useState(undefined);         // retraits du porte-monnaie
  const [apercu, setApercu] = React.useState(null);              // sortie de lireReleve
  const [message, setMessage] = React.useState('');
  const [ouvert, setOuvert] = React.useState('');                // ligne « plusieurs » dépliée
  const [voirRelies, setVoirRelies] = React.useState(false);
  const entree = React.useRef(null);

  const lire = React.useCallback(async () => {
    setReleve(undefined);
    try {
      const r = await fetch(`${deps.base}/rest/v1/app_data?id=eq.${CLE_BANQUE}&select=data`, { headers: deps.entetes(), cache: 'no-store' });
      if (!r.ok) { setReleve(null); return; }
      const j = await r.json();
      setReleve(Array.isArray(j) ? (j[0] && j[0].data) || { lignes: [], releves: [], liens: {} } : null);
    } catch (_) { setReleve(null); }
  }, [deps]);
  React.useEffect(() => { lire(); }, [lire]);
  React.useEffect(() => {
    let mort = false;
    Promise.all([
      deps.lireTout('id=like.harvest_%25_billing&select=id,il:data->payload->invoice_lines').catch(() => null),
      deps.lireTout('id=like.harvest_%25_releve_%25&select=id,l:data->lignes', { memo: true }).catch(() => null),
    ]).then(([billing, releves]) => { if (!mort) setVinted(versementsVintedDe({ billing, releves })); }).catch(() => { if (!mort) setVinted(null); });
    return () => { mort = true; };
  }, [deps]);

  // Lire-fusionner-réécrire : la modification s'applique sur la ligne RELUE ; une lecture ratée n'écrit rien.
  const ecrire = async (modifier) => {
    const res = await modifierLigneCas({ base: deps.base, id: CLE_BANQUE, entetes: (x) => ({ ...deps.entetes(), ...(x || {}) }), estampille: deps.estampille, modifier });
    if (res && res.ok) { if (!res.inchange) setReleve(res.data); return res; }
    return null;
  };

  const choisir = () => { setMessage(''); if (entree.current) { entree.current.value = ''; entree.current.click(); } };
  const fichierChoisi = async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try { const oct = new Uint8Array(await f.arrayBuffer()); setApercu(lireReleve(oct, f.name)); } catch (_) { setApercu({ ok: false, raison: tr('banque.illisible') }); }
  };
  const ranger = async () => {
    const lu = apercu; let refus = null, bilan = null;
    const res = await ecrire((actuel) => { const r = fusionnerReleve(actuel, lu); if (r.refus) { refus = r; return undefined; } bilan = r; return r.data; });
    if (refus && refus.refus === 'deja') setMessage(tr('banque.deja', { le: jourFr(refus.le) }));
    else if (!res) setMessage(tr('banque.ecritureKo'));
    else if (bilan) setMessage(tr('banque.range', { n: bilan.ajoutees, d: bilan.dejaLa }));
    setApercu(null);
  };
  const geste = async (g) => { const r = await ecrire((actuel) => appliquerGeste(actuel, g)); if (!r) setMessage(tr('banque.ecritureKo')); };
  const retirer = async (emp) => { const r = await ecrire((actuel) => retirerReleve(actuel, emp)); if (!r) setMessage(tr('banque.ecritureKo')); };

  const versements = React.useMemo(() => {
    if (vinted === undefined || versementsAutres === undefined) return undefined;
    if (vinted === null && versementsAutres === null) return null;
    return [...(vinted || []), ...(versementsAutres || [])];
  }, [vinted, versementsAutres]);
  const r = React.useMemo(() => (releve && versements !== undefined && achats !== undefined ? rapprocher({ releve, versements, achats }) : null), [releve, versements, achats]);

  const releves = (releve && Array.isArray(releve.releves)) ? releve.releves : [];
  const input = <input ref={entree} type="file" accept={ACCEPT} hidden onChange={fichierChoisi} data-banque-fichier=""/>;

  // (2 déc., lot argent-v2 — « je ne veux plus de texte ») Rien de rangé : UNE tuile icône + verbe (« Importer un relevé »),
  // le même geste (`choisir`) ; en lecture : la tuile attend ; pas lu : « — » et la tuile relit. Un relevé rangé ⇒ la liste.
  const tuile = !message && (releve === undefined || releve === null || !releves.length);
  if (tuile) return (
    <div data-banque="" data-banque-releves={releve ? '0' : ''} className="ars-tuile-place">
      {input}
      <button type="button" className="ars-tuile" data-banque-deposer={releve ? '' : undefined} data-banque-paslu={releve === null ? '' : undefined}
        aria-busy={releve === undefined ? 'true' : undefined} disabled={releve === undefined} onClick={releve === null ? lire : choisir}>
        <span className="ars-tuile-ic" aria-hidden="true">{icone}</span>
        <span className="ars-tuile-verbe">{tr('ars.tu.releve')}</span>
        {releve === null ? <span className="ars-tuile-etat">—</span> : null}
      </button>
      <Feuille ouverte={!!apercu} onFermer={() => setApercu(null)} titre={apercu && apercu.ok ? tr('banque.apercu') : tr('banque.illisible')} attrs={{ 'data-banque-apercu': apercu ? (apercu.ok ? 'ok' : 'refus') : '' }}
        pied={apercu && apercu.ok ? <Bouton variante="plein" onClick={ranger} attrs={{ 'data-banque-ranger': '' }}>{tr('banque.ranger', { n: apercu.lignes.length })}</Bouton> : null}>
        {apercu && !apercu.ok ? <Vide phrase={apercu.raison}/> : null}
        {apercu && apercu.ok ? <Apercu a={apercu}/> : null}
      </Feuille>
    </div>
  );
  return (
    <div data-banque="" className="ars-plein" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {input}
      <Groupe titre={tr('banque.titre')} pied={message || ''} attrs={{ 'data-banque-releves': String(releves.length) }}>
        {releve === undefined ? <Rangee titre={tr('banque.lecture')} indisponible/> : null}
        {releve === null ? <Rangee titre={tr('banque.pasLu')} sousLignes={2} fin="chevron" onClick={lire} attrs={{ 'data-banque-paslu': '' }}/> : null}
        {releve ? releves.map((x) => (
          <Rangee key={x.empreinte} titre={x.banque || x.nom || tr('banque.inconnue')} sousTitre={tr('banque.releveSous', { du: jourFr(x.du), au: jourFr(x.au), n: x.n })}
            attrs={{ 'data-banque-releve': x.empreinte }}
            pied={<Bouton variante="destructif" taille="compact" confirmation={tr('banque.retirer') + ' ?'} onClick={() => retirer(x.empreinte)}>{tr('banque.retirer')}</Bouton>}/>
        )) : null}
        {releve ? <Rangee titre={releves.length ? tr('banque.ajouter') : tr('banque.deposer')} sousTitre={tr('banque.deposerSous')} sousLignes={2} fin="chevron" onClick={choisir} attrs={{ 'data-banque-deposer': '' }}/> : null}
      </Groupe>

      {releve && releves.length ? <Rapprochement r={r} versements={versements} achats={achats} geste={geste} ouvert={ouvert} setOuvert={setOuvert} voirRelies={voirRelies} setVoirRelies={setVoirRelies}/> : null}

      <Feuille ouverte={!!apercu} onFermer={() => setApercu(null)} titre={apercu && apercu.ok ? tr('banque.apercu') : tr('banque.illisible')} attrs={{ 'data-banque-apercu': apercu ? (apercu.ok ? 'ok' : 'refus') : '' }}
        pied={apercu && apercu.ok ? <Bouton variante="plein" onClick={ranger} attrs={{ 'data-banque-ranger': '' }}>{tr('banque.ranger', { n: apercu.lignes.length })}</Bouton> : null}>
        {apercu && !apercu.ok ? <Vide phrase={apercu.raison}/> : null}
        {apercu && apercu.ok ? <Apercu a={apercu}/> : null}
      </Feuille>
    </div>
  );
}

function Apercu({ a }) {
  const sep = a.separateur === '\t' ? 'tabulation' : a.separateur;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <Faits colonnes={2}>
        <Fait libelle={tr('banque.format')} valeur={a.format.toUpperCase()}/>
        <Fait libelle={tr('banque.banque')} valeur={a.banque || tr('banque.inconnue')}/>
        <Fait libelle={tr('banque.encodage')} valeur={a.encodage}/>
        <Fait libelle={tr('banque.separateur')} valeur={sep || null}/>
        <Fait libelle={tr('banque.periode')} valeur={`${jourFr(a.du)} → ${jourFr(a.au)}`}/>
        <Fait libelle={tr('banque.ecartees')} valeur={String(a.ignorees.length)} ton={a.ignorees.length ? 'ambre' : 'neutre'}/>
        <Fait libelle={tr('banque.credits')} valeur={`${a.nCredits} · ${eurC(a.totalCredits)}`}/>
        <Fait libelle={tr('banque.debits')} valeur={`${a.nDebits} · ${eurC(a.totalDebits)}`}/>
      </Faits>
      {a.ordreDatesSuppose || a.sansEntete ? <p data-banque-avertir="" style={{ margin: 0, fontSize: 13, color: 'var(--n-ambre-texte, var(--n-texte-2))' }}>{a.ordreDatesSuppose ? tr('banque.datesSupposees') : tr('banque.sansEntete')}</p> : null}
      {a.ignorees.length ? <Groupe titre={tr('banque.ecartees')}>{a.ignorees.slice(0, 6).map((x) => <Rangee key={x.n} titre={`#${x.n}`} sousTitre={x.raison}/>)}</Groupe> : null}
      <Groupe titre={tr('banque.premieres')}>
        {a.lignes.slice(0, 8).map((l) => <Rangee key={l.id} titre={l.libelle} sousTitre={jourFr(l.date)} valeur={eurC(l.centimes)} valeurForte={l.centimes > 0}/>)}
      </Groupe>
    </div>
  );
}

function Rapprochement({ r, versements, achats, geste, ouvert, setOuvert, voirRelies, setVoirRelies }) {
  if (!r) return <Groupe titre={tr('banque.virements')}><Rangee titre={tr('banque.lectureVersements')} indisponible/></Groupe>;
  const R = r.recettes, D = r.depenses;
  const nVerif = R.sansVersement.length + R.versementsSansVirement.length + R.liensOrphelins.length + D.sansAchat.length + D.liensOrphelins.length;
  const ligneTitre = (l) => `${eurC(l.centimes)} · ${jourFr(l.date)}`;
  return (
    <>
      <Groupe titre={tr('banque.virements')} pied={tr('banque.virementsPied')} attrs={{ 'data-banque-proposes': String(R.proposes.length), 'data-banque-plusieurs': String(R.plusieurs.length), 'data-banque-relies': String(R.relies.length) }}>
        {versements === null ? <Rangee titre={tr('banque.versementsPasLus')} sousLignes={2} indisponible/> : null}
        {R.proposes.map(({ ligne, versement }) => (
          <Rangee key={ligne.id} titre={ligneTitre(ligne)} sousTitre={ligne.libelle} note={tr('banque.propose', { plateforme: versement.plateforme, jour: jourFr(versement.jour) })}
            attrs={{ 'data-banque-propose': ligne.id }}
            pied={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Bouton taille="compact" onClick={() => geste({ relier: ligne.id, versement: versement.id })} attrs={{ 'data-banque-relier': versement.id }}>{tr('banque.relier')}</Bouton>
              <Bouton variante="texte" taille="compact" onClick={() => geste({ ignorer: ligne.id })}>{tr('banque.pasCa')}</Bouton>
            </div>}/>
        ))}
        {R.plusieurs.map(({ ligne, candidats, n }) => (
          <Rangee key={ligne.id} titre={ligneTitre(ligne)} sousTitre={ligne.libelle} attrs={{ 'data-banque-plusieurs-ligne': ligne.id }}
            pied={ouvert === ligne.id ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {candidats.map((v) => <Bouton key={v.id} taille="compact" onClick={() => geste({ relier: ligne.id, versement: v.id })}>{tr('banque.relierA', { jour: jourFr(v.jour) })}{v.compte ? ` · ${v.compte}` : ''}</Bouton>)}
              <Bouton variante="texte" taille="compact" onClick={() => geste({ ignorer: ligne.id })}>{tr('banque.pasCa')}</Bouton>
            </div> : <Bouton variante="texte" taille="compact" onClick={() => setOuvert(ligne.id)}>{tr('banque.plusieurs', { n })}</Bouton>}/>
        ))}
        {R.relies.length ? <Rangee titre={`${tr('banque.relies')} · ${R.relies.length}`} fin="chevron" onClick={() => setVoirRelies(!voirRelies)}/> : null}
        {voirRelies ? R.relies.map(({ ligne, versement }) => (
          <Rangee key={ligne.id} titre={ligneTitre(ligne)} sousTitre={tr('banque.encaisse', { date: jourFr(ligne.date), jour: jourFr(versement.jour) })} note={versement.plateforme} attrs={{ 'data-banque-relie': versement.id, 'data-banque-encaisse': ligne.date }}
            pied={<Bouton variante="texte" ton="ambre" taille="compact" onClick={() => geste({ delier: ligne.id })}>{tr('banque.delier')}</Bouton>}/>
        )) : null}
        {!R.proposes.length && !R.plusieurs.length && !R.relies.length && versements !== null ? <Rangee titre={tr('banque.rien')} indisponible/> : null}
        {R.nonReconnus.length ? <Rangee lignes={2} titre={tr('banque.nonReconnus', { n: R.nonReconnus.length })} sousLignes={2} indisponible/> : null}
      </Groupe>

      {nVerif ? (
        <Groupe titre={tr('banque.aVerifier')} attrs={{ 'data-banque-averifier': String(nVerif) }}>
          {R.sansVersement.map(({ ligne, plateforme }) => <Rangee key={ligne.id} ton="ambre" titre={ligneTitre(ligne)} sousTitre={tr('banque.sansVersement', { plateforme })} note={ligne.libelle}/>)}
          {R.versementsSansVirement.map(({ versement }) => <Rangee key={versement.id} titre={eurC(versement.centimes)} sousTitre={tr('banque.versementSansVirement', { plateforme: versement.plateforme, jour: jourFr(versement.jour) })}/>)}
          {[...R.liensOrphelins, ...D.liensOrphelins].map(({ ligne }) => <Rangee key={ligne.id} ton="ambre" titre={ligneTitre(ligne)} sousTitre={tr('banque.lienOrphelin')} pied={<Bouton variante="texte" ton="ambre" taille="compact" onClick={() => geste({ delier: ligne.id })}>{tr('banque.delier')}</Bouton>}/>)}
          {D.sansAchat.map(({ ligne, plateforme }) => <Rangee key={ligne.id} titre={ligneTitre(ligne)} sousTitre={tr('banque.depenseSansAchat', { plateforme })} note={ligne.libelle}/>)}
        </Groupe>
      ) : null}

      <Groupe titre={tr('banque.depenses')} attrs={{ 'data-banque-dep-proposes': String(D.proposes.length), 'data-banque-dep-plusieurs': String(D.plusieurs.length) }}>
        {achats === null ? <Rangee titre={tr('banque.achatsPasLus')} indisponible/> : null}
        {Array.isArray(D.horsBanque) && D.horsBanque.length ? <Rangee titre={tr('cj2.banque.horsBanque', { n: D.horsBanque.length })} attrs={{ 'data-banque-hors-banque': String(D.horsBanque.length) }}/> : null}
        {D.proposes.map(({ ligne, achat }) => (
          <Rangee key={ligne.id} titre={ligneTitre(ligne)} sousTitre={ligne.libelle} note={tr('banque.achatPropose', { fournisseur: achat.fournisseur || achat.plateforme || '', jour: jourFr(achat.jour) })}
            pied={<div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Bouton taille="compact" onClick={() => geste({ relier: ligne.id, achat: achat.id })}>{tr('banque.relier')}</Bouton>
              <Bouton variante="texte" taille="compact" onClick={() => geste({ ignorer: ligne.id })}>{tr('banque.pasCa')}</Bouton>
            </div>}/>
        ))}
        {D.plusieurs.map(({ ligne, candidats, n }) => (
          <Rangee key={ligne.id} titre={ligneTitre(ligne)} sousTitre={ligne.libelle}
            pied={ouvert === ligne.id ? <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {candidats.map((a) => <Bouton key={a.id} taille="compact" onClick={() => geste({ relier: ligne.id, achat: a.id })}>{tr('banque.relierAchat', { jour: jourFr(a.jour) })}{a.titre ? ` · ${a.titre.slice(0, 24)}` : ''}</Bouton>)}
            </div> : <Bouton variante="texte" taille="compact" onClick={() => setOuvert(ligne.id)}>{tr('banque.achatsPlusieurs', { n })}</Bouton>}/>
        ))}
        {D.relies.map(({ ligne, achat }) => <Rangee key={ligne.id} titre={ligneTitre(ligne)} sousTitre={tr('banque.achatRelie', { jour: jourFr(achat.jour) })} note={achat.titre || achat.fournisseur}
          pied={<Bouton variante="texte" ton="ambre" taille="compact" onClick={() => geste({ delier: ligne.id })}>{tr('banque.delier')}</Bouton>}/>)}
        {!D.proposes.length && !D.plusieurs.length && !D.relies.length && achats !== null ? <Rangee titre={tr('banque.rien')} indisponible/> : null}
      </Groupe>
    </>
  );
}
