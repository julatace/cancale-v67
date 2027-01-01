// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LE TABLEAU DE BORD DE L'AFFILIATION (23 déc. 2026) — Julien (Administration → Affiliation) et son DÉLÉGUÉ « Gestion du
// parrainage » (Parrainage → Gestion du parrainage). Tout vient de `mode=affiliation` (api/_lib/affiliation-route.js) :
// le serveur décide qui voit quoi (liste blanche) ; l'écran ne cache rien que le serveur rendrait.
// Totaux · par mois · recherche (nom, pseudo, e-mail, code) · liste triable et filtrée · fiche · candidatures · lien
// créateur. Julien seul : virements du mois (IBAN masqué, « Copier » à la demande, « Payé »), relevé CSV, classement,
// délégués et journal, « Choisir mon code » ouvert aux utilisateurs. « Pas su » = « — », jamais 0.
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr, nombre, monnaie, date as dateLoc } from '../i18n/index.js';
import { confirmer } from '../confirmer.js';   // (31 déc.) la feuille de VRM, jamais la boîte du navigateur
import { useLangue } from '../i18n/react.js';
import { Groupe, Rangee, Segmente, Vide, Bouton, Pourquoi, Feuille, ChampRecherche, Champ } from '../natif/index.js';
import './affiliation.css';
import { moisParis, moisDecale } from '../dateParis.js';

const ROUTE = '/api/compte?mode=affiliation';
const euros = (c) => (c == null || !Number.isFinite(Number(c)) ? '—' : monnaie(Number(c) / 100, 'EUR'));
const nb = (v) => (v == null || !Number.isFinite(Number(v)) ? '—' : nombre(Number(v)));
const moisLib = (m) => { try { return dateLoc(m + '-15T12:00:00Z', { month: 'long', year: 'numeric' }); } catch (_) { return m; } };

async function lireJson(fetcher, url, entetes, o = {}) {
  try {
    const r = await fetcher(url, { ...o, headers: { ...(o.headers || {}), ...entetes() }, cache: 'no-store' });
    const j = await r.json().catch(() => null);
    return { status: r.status, j };
  } catch (_) { return { status: 0, j: null }; }
}
async function telecharger(fetcher, url, entetes, nom) {
  try {
    const r = await fetcher(url, { headers: entetes(), cache: 'no-store' });
    if (!r.ok) return false;
    const b = await r.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = nom; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return true;
  } catch (_) { return false; }
}
const copier = async (t) => { try { await navigator.clipboard.writeText(t); return true; } catch (_) { return false; } };

function Tuile({ libelle, valeur, pourquoi, cle }) {
  return (
    <div className="vrm-aff-tuile" data-aff-tuile={cle}>
      <strong>{valeur}</strong>
      <span>{libelle}</span>
      {pourquoi ? <Pourquoi libelle={tr('affa.pourquoi')}>{pourquoi}</Pourquoi> : null}
    </div>
  );
}

function Fiche({ cible, fetcher, entetes, role, onFermer, onChange }) {
  const [f, setF] = React.useState(undefined);
  const [taux, setTaux] = React.useState('');
  const [msg, setMsg] = React.useState('');
  React.useEffect(() => {
    let vivant = true;
    lireJson(fetcher, `${ROUTE}&quoi=fiche&sorte=${cible.sorte === 'parrain' ? 'parrain' : 'partenaire'}&id=${encodeURIComponent(cible.id)}`, entetes)
      .then(({ status, j }) => { if (vivant) setF(status === 200 && j && j.fiche ? j.fiche : null); });
    return () => { vivant = false; };
  }, [cible.id]);   // eslint-disable-line react-hooks/exhaustive-deps
  const l = f && f.ligne;
  const agir = async (corps) => {
    const { status, j } = await lireJson(fetcher, ROUTE, entetes, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
    setMsg(status === 200 ? tr('affa.fait') : tr('affa.refus', { raison: (j && j.raison) || status }));
    if (status === 200 && onChange) onChange();
  };
  return (
    <Feuille ouverte onFermer={onFermer} titre={l ? (l.nom || l.code) : tr('affa.fiche')} detente="pleine" attrs={{ 'data-aff-fiche': cible.id }}>
      {f === undefined ? <Vide phrase={tr('affa.lecture')}/> : null}
      {f === null ? <Vide phrase={tr('affa.pasSu')}/> : null}
      {l ? (<>
        <Groupe titre={tr('affa.f.lien')}>
          <Rangee titre={l.lien || '—'} sousTitre={tr('affa.f.code', { code: l.code || '—' })} fin={null}
            actions={l.lien ? <Bouton variante="lien" onClick={() => copier(l.lien)}>{tr('affa.copier')}</Bouton> : null} attrs={{ 'data-aff-fiche-lien': '' }}/>
          {(f.codes || []).map((c) => (
            <Rangee key={c.code} titre={c.code} sousTitre={c.canal ? tr('affa.f.canal', { canal: c.canal }) : c.principal ? tr('affa.f.principal') : tr('affa.f.alias')}
              valeur={tr('affa.f.clicsInscrits', { c: nb(c.clics), i: nb(c.inscrits) })} attrs={{ 'data-aff-fiche-code': c.code }}/>
          ))}
        </Groupe>
        <div className="vrm-aff-tuiles">
          <Tuile cle="inscrits" libelle={tr('affa.t.inscrits')} valeur={nb(l.inscrits)}/>
          <Tuile cle="payants" libelle={tr('affa.t.payants')} valeur={nb(l.payants)}/>
          <Tuile cle="acquis" libelle={tr('affa.t.acquis')} valeur={euros(l.acquisCentimes)}/>
          <Tuile cle="verse" libelle={tr('affa.t.verse')} valeur={euros(l.verseCentimes)}/>
        </div>
        <Groupe titre={tr('affa.f.mois')}>
          {f.mois.length ? f.mois.map((m) => (
            <Rangee key={m.mois} titre={moisLib(m.mois)} sousTitre={tr('affa.f.moisDetail', { i: nb(m.inscrits), p: nb(m.payants), a: nb(m.annulees) })} valeur={euros(m.commissionsCentimes)}/>
          )) : <Vide phrase={tr('affa.f.aucunMois')}/>}
        </Groupe>
        {l.sorte !== 'parrain' ? (
          <Groupe titre={tr('affa.f.reglages')}>
            <Rangee titre={tr('affa.f.connect')} valeur={tr('affa.connect.' + (l.connect || 'aucun'))}/>
            {role === 'proprietaire' ? (
              <div className="vrm-aff-ligne">
                <Champ libelle={tr('affa.f.taux')} valeur={taux} onChange={setTaux} inputMode="numeric" suffixe="%" placeholder={l.taux == null ? '20' : String(l.taux)}/>
                <Bouton variante="teinte" onClick={() => agir({ action: 'taux-lien', id: l.id, pourcentage: taux })} attrs={{ 'data-aff-taux': '' }}>{tr('affa.f.poser')}</Bouton>
              </div>
            ) : null}
            <Bouton variante="lien" onClick={() => agir({ action: 'pause', id: l.id, pause: l.actif })} attrs={{ 'data-aff-pause': '' }}>{l.actif ? tr('affa.f.desactiver') : tr('affa.f.reactiver')}</Bouton>
          </Groupe>
        ) : null}
        {msg ? <p className="vrm-aff-msg" role="status">{msg}</p> : null}
        <Pourquoi>{tr('affa.f.pourquoi')}</Pourquoi>
      </>) : null}
    </Feuille>
  );
}

function Virements({ fetcher, entetes }) {
  const [v, setV] = React.useState(undefined);
  const [msg, setMsg] = React.useState('');
  const lire = React.useCallback(() => lireJson(fetcher, `${ROUTE}&quoi=virements`, entetes).then(({ status, j }) => setV(status === 200 ? j : null)), [fetcher, entetes]);
  React.useEffect(() => { lire(); }, [lire]);
  const copierIban = async (b) => {
    const { status, j } = await lireJson(fetcher, ROUTE, entetes, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'iban-voir', beneficiaire: b }) });
    setMsg(status === 200 && j && j.iban && (await copier(j.iban)) ? tr('affa.v.ibanCopie', { titulaire: j.titulaire }) : tr('affa.v.ibanPasSu'));
  };
  const paye = async (l) => {
    if (!(await confirmer(tr('affa.v.confirmer', { nom: l.nom || l.code || '', montant: euros(l.centimes) }), { ok: tr('conf.oui') }))) return;
    const { status, j } = await lireJson(fetcher, ROUTE, entetes, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'virement-paye', sorte: l.sorte, id: l.id, centimes: l.centimes }) });
    setMsg(status === 200 ? (j.mailEnvoye ? tr('affa.v.payeMail') : tr('affa.v.paye')) : tr('affa.refus', { raison: (j && j.raison) || status }));
    lire();
  };
  return (
    <Groupe titre={tr('affa.v.titre')} attrs={{ 'data-aff-virements': v === undefined ? 'lecture' : v ? 'lu' : 'pas-su' }}
      action={v ? <Bouton variante="lien" onClick={() => telecharger(fetcher, `${ROUTE}&quoi=virements&csv=1`, entetes, `vrm-virements-${v.mois}.csv`)}>{tr('affa.csv')}</Bouton> : null}>
      {v === undefined ? <Vide phrase={tr('affa.lecture')}/> : null}
      {v === null ? <Vide phrase={tr('affa.pasSu')}/> : null}
      {v ? (<>
        <p className="vrm-aff-phrase" data-aff-v-total="">{v.aPayer.length ? tr('affa.v.resume', { n: nb(v.aPayer.length), total: euros(v.totalCentimes), seuil: euros(v.seuilCentimes) }) : tr('affa.v.rien', { seuil: euros(v.seuilCentimes) })}</p>
        {!v.ibanOuvert ? <p className="vrm-aff-phrase">{tr('affa.v.sansCle')}</p> : null}
        {v.aPayer.map((l) => (
          <Rangee key={l.beneficiaire} titre={l.nom || l.code || '—'} sousTitre={`${l.reference || ''} · ${l.iban ? l.iban.masque : tr('affa.v.sansIban')}`} valeur={euros(l.centimes)} valeurForte
            attrs={{ 'data-aff-v-ligne': l.beneficiaire }}
            actions={<>
              {l.iban ? <Bouton variante="lien" onClick={() => copierIban(l.beneficiaire)} attrs={{ 'data-aff-v-iban': '' }}>{tr('affa.v.copierIban')}</Bouton> : null}
              {l.reference ? <Bouton variante="lien" onClick={() => copier(l.reference)}>{tr('affa.v.copierRef')}</Bouton> : null}
              <Bouton variante="teinte" onClick={() => paye(l)} attrs={{ 'data-aff-v-paye': '' }}>{tr('affa.v.payer')}</Bouton>
            </>}/>
        ))}
        {v.sousSeuil.length ? <p className="vrm-aff-phrase">{tr('affa.v.sousSeuil', { n: nb(v.sousSeuil.length) })}</p> : null}
        {v.aReprendre.length ? <p className="vrm-aff-phrase">{tr('affa.v.aReprendre', { n: nb(v.aReprendre.length) })}</p> : null}
        {msg ? <p className="vrm-aff-msg" role="status">{msg}</p> : null}
        <Pourquoi>{tr('affa.v.pourquoi')}</Pourquoi>
      </>) : null}
    </Groupe>
  );
}

function Candidatures({ fetcher, entetes, onChange }) {
  const [c, setC] = React.useState(undefined);
  const [msg, setMsg] = React.useState('');
  const lire = React.useCallback(() => lireJson(fetcher, `${ROUTE}&quoi=candidatures`, entetes).then(({ status, j }) => setC(status === 200 ? j.candidatures : null)), [fetcher, entetes]);
  React.useEffect(() => { lire(); }, [lire]);
  const traiter = async (id, action) => {
    const { status, j } = await lireJson(fetcher, ROUTE, entetes, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, id }) });
    setMsg(status === 200 ? (action === 'candidature-accepter' ? tr(j.mailEnvoye ? 'affa.c.accepteeMail' : 'affa.c.acceptee', { lien: j.lienPrive || '' }) : tr('affa.c.refusee')) : tr('affa.refus', { raison: (j && j.raison) || status }));
    lire(); if (onChange) onChange();
  };
  const nouvelles = Array.isArray(c) ? c.filter((x) => x.etat === 'nouvelle') : [];
  return (
    <Groupe titre={tr('affa.c.titre')} attrs={{ 'data-aff-candidatures': String(nouvelles.length) }}>
      {c === undefined ? <Vide phrase={tr('affa.lecture')}/> : null}
      {c === null ? <Vide phrase={tr('affa.pasSu')}/> : null}
      {Array.isArray(c) && !nouvelles.length ? <Vide phrase={tr('affa.c.vide')} detail={tr('affa.c.videDetail')}/> : null}
      {nouvelles.map((x) => (
        <Rangee key={x.id} titre={x.nom} sousTitre={`${x.reseaux} · ${x.audience || '—'} · ${String(x.langue || '').toUpperCase()}`} lignes={2}
          actions={<>
            <Bouton variante="teinte" onClick={() => traiter(x.id, 'candidature-accepter')} attrs={{ 'data-aff-c-accepter': x.id }}>{tr('affa.c.accepter')}</Bouton>
            <Bouton variante="lien" onClick={() => traiter(x.id, 'candidature-refuser')}>{tr('affa.c.refuser')}</Bouton>
          </>}/>
      ))}
      {msg ? <p className="vrm-aff-msg" role="status">{msg}</p> : null}
    </Groupe>
  );
}

function Delegues({ fetcher, entetes }) {
  const [d, setD] = React.useState(undefined);
  const [email, setEmail] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const lire = React.useCallback(() => lireJson(fetcher, `${ROUTE}&quoi=journal`, entetes).then(({ status, j }) => setD(status === 200 ? j : null)), [fetcher, entetes]);
  React.useEffect(() => { lire(); }, [lire]);
  const poster = async (corps) => {
    const { status, j } = await lireJson(fetcher, ROUTE, entetes, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corps) });
    setMsg(status === 200 ? tr('affa.fait') : status === 404 ? tr('affa.d.inconnu') : tr('affa.refus', { raison: (j && j.raison) || status }));
    lire();
  };
  const actifs = d && Array.isArray(d.delegues) ? d.delegues.filter((x) => !x.revoque_le) : [];
  return (
    <Groupe titre={tr('affa.d.titre')} attrs={{ 'data-aff-delegues': String(actifs.length) }}>
      <p className="vrm-aff-phrase">{tr('affa.d.explique')}</p>
      <div className="vrm-aff-ligne">
        <Champ libelle={tr('affa.d.email')} valeur={email} onChange={setEmail} inputMode="email" placeholder={tr("affa.ex.email")}/>
        <Bouton variante="teinte" onClick={() => poster({ action: 'delegue-inviter', email })} attrs={{ 'data-aff-d-inviter': '' }}>{tr('affa.d.inviter')}</Bouton>
      </div>
      {actifs.map((x) => (
        <Rangee key={x.owner} titre={tr('affa.d.depuis', { date: dateLoc(x.ajoute_le, { day: 'numeric', month: 'short' }) })} sousTitre={x.owner.slice(0, 8)}
          actions={<Bouton variante="lien" onClick={() => poster({ action: 'delegue-revoquer', owner: x.owner })} attrs={{ 'data-aff-d-revoquer': '' }}>{tr('affa.d.revoquer')}</Bouton>}/>
      ))}
      {d && Array.isArray(d.journal) && d.journal.length ? (
        <details className="vrm-aff-journal"><summary>{tr('affa.d.journal', { n: nb(d.journal.length) })}</summary>
          <ul>{d.journal.slice(0, 50).map((x) => <li key={`${x.le}-${x.role}-${x.action}-${x.cible || ''}`}>{dateLoc(x.le, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · {tr('affa.role.' + x.role)} · {x.action}{x.cible ? ' · ' + x.cible.slice(0, 24) : ''}</li>)}</ul>
        </details>
      ) : null}
      {msg ? <p className="vrm-aff-msg" role="status">{msg}</p> : null}
    </Groupe>
  );
}

export default function TableauAffiliation({ entetes = () => ({}), fetcher = (u, o) => fetch(u, o) }) {
  useLangue();
  const [q, setQ] = React.useState('');
  const [sorte, setSorte] = React.useState('tous');
  const [tri, setTri] = React.useState('genere');
  const [t, setT] = React.useState(undefined);
  const [fiche, setFiche] = React.useState(null);
  const [nom, setNom] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const [n, relire] = React.useReducer((x) => x + 1, 0);
  React.useEffect(() => {
    let vivant = true;
    const h = setTimeout(() => {
      lireJson(fetcher, `${ROUTE}&quoi=tableau&q=${encodeURIComponent(q)}&tri=${tri}&sorte=${sorte}`, entetes)
        .then(({ status, j }) => { if (vivant) setT(status === 200 && j ? j : status === 403 ? false : null); });
    }, q ? 250 : 0);
    return () => { vivant = false; clearTimeout(h); };
  }, [q, sorte, tri, n]);   // eslint-disable-line react-hooks/exhaustive-deps
  const proprio = t && t.role === 'proprietaire';
  const creer = async () => {
    const { status, j } = await lireJson(fetcher, ROUTE, entetes, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'creer-createur', nom }) });
    setMsg(status === 200 ? tr('affa.cr.fait', { lien: j.lien, prive: j.lienPrive }) : tr('affa.refus', { raison: (j && j.raison) || status }));
    if (status === 200) { setNom(''); relire(); }
  };
  if (t === false) return <Vide phrase={tr('affa.reserve')}/>;
  const to = t && t.totaux;
  return (
    <div className="vrm-aff" data-aff-tableau={t === undefined ? 'lecture' : t ? 'lu' : 'pas-su'} data-aff-role={t ? t.role : ''}>
      {t === null ? <Vide phrase={tr('affa.pasSu')} action={<Bouton variante="teinte" onClick={relire}>{tr('affa.reessayer')}</Bouton>}/> : null}
      <div className="vrm-aff-tuiles" data-aff-totaux="">
        <Tuile cle="inscrits" libelle={tr('affa.t.inscrits')} valeur={to ? nb(to.inscrits) : '—'} pourquoi={tr('affa.t.inscrits.p')}/>
        <Tuile cle="actifs" libelle={tr('affa.t.actifs')} valeur={to ? nb(to.actifs) : '—'} pourquoi={tr('affa.t.actifs.p')}/>
        <Tuile cle="genere" libelle={tr('affa.t.genere')} valeur={to ? euros(to.genereCentimes) : '—'} pourquoi={tr('affa.t.genere.p')}/>
        <Tuile cle="acquis" libelle={tr('affa.t.acquis')} valeur={to ? euros(to.acquisCentimes) : '—'} pourquoi={tr('affa.t.acquis.p')}/>
        <Tuile cle="attente" libelle={tr('affa.t.attente')} valeur={to ? euros(to.attenteCentimes) : '—'} pourquoi={tr('affa.t.attente.p')}/>
        <Tuile cle="verse" libelle={tr('affa.t.verse')} valeur={to ? euros(to.verseCentimes) : '—'} pourquoi={tr('affa.t.verse.p')}/>
      </div>
      {t && t.installe && t.installe.v072 === false ? <p className="vrm-aff-phrase" data-aff-sans072="">{tr('affa.sans072')}</p> : null}
      {t && t.mois && t.mois.length ? (
        <Groupe titre={tr('affa.m.titre')} attrs={{ 'data-aff-mois': String(t.mois.length) }}>
          {t.mois.slice(0, 6).map((m) => <Rangee key={m.mois} titre={moisLib(m.mois)} sousTitre={tr('affa.m.detail', { i: nb(m.inscrits), p: nb(m.payants), g: euros(m.genereCentimes) })} valeur={euros(m.commissionsCentimes)}/>)}
        </Groupe>
      ) : null}
      <Groupe titre={tr('affa.l.titre')} attrs={{ 'data-aff-liste': t ? String(t.lignes.length) : '' }}>
        <ChampRecherche valeur={q} onChange={setQ} placeholder={tr('affa.l.chercher')} libelle={tr('affa.l.chercher')} micro={false} attrs={{ 'data-aff-recherche': '' }}/>
        <Segmente forme="pilules" libelle={tr('affa.l.filtre')} valeur={sorte} onChange={setSorte}
          options={['tous', 'createur', 'parrain'].map((k) => ({ cle: k, libelle: tr('affa.l.s.' + k), attrs: { 'data-aff-sorte': k } }))}/>
        <Segmente forme="capsule" libelle={tr('affa.l.tri')} valeur={tri} onChange={setTri}
          options={['genere', 'inscrits', 'acquis', 'nom'].map((k) => ({ cle: k, libelle: tr('affa.l.t.' + k), attrs: { 'data-aff-tri': k } }))}/>
        {t && !t.lignes.length ? <Vide phrase={q ? tr('affa.l.rienTrouve') : tr('affa.l.vide')} detail={q ? '' : tr('affa.l.videDetail')}/> : null}
        {t ? t.lignes.slice(0, 200).map((l) => (
          <Rangee key={l.sorte + l.id} titre={l.nom || l.email || l.code} sousTitre={`${tr('affa.l.s.' + (l.sorte === 'interne' ? 'createur' : l.sorte))} · ${l.code || ''} · ${tr('affa.l.ligne', { i: nb(l.inscrits), p: nb(l.payants) })}${l.actif ? '' : ' · ' + tr('affa.l.desactive')}`}
            valeur={euros(l.genereCentimes)} detailValeur={tr('affa.l.acquis', { v: euros(l.acquisCentimes) })} fin="chevron" onClick={() => setFiche(l)} attrs={{ 'data-aff-ligne': l.code || l.id }}/>
        )) : null}
      </Groupe>
      <Groupe titre={tr('affa.cr.titre')}>
        <div className="vrm-aff-ligne">
          <Champ libelle={tr('affa.cr.nom')} valeur={nom} onChange={setNom} placeholder={tr("affa.ex.nom")}/>
          <Bouton variante="teinte" indisponible={nom.trim().length < 2} onClick={creer} attrs={{ 'data-aff-creer': '' }}>{tr('affa.cr.creer')}</Bouton>
        </div>
        {msg ? <p className="vrm-aff-msg" role="status">{msg}</p> : null}
      </Groupe>
      {t ? <Candidatures fetcher={fetcher} entetes={entetes} onChange={relire}/> : null}
      {proprio ? <Virements fetcher={fetcher} entetes={entetes}/> : null}
      {proprio && t.classement && t.classement.length ? (
        <Groupe titre={tr('affa.k.titre')} pied={tr('affa.k.pied')} attrs={{ 'data-aff-classement': '' }}>
          {t.classement.map((k) => <Rangee key={k.sorte + k.id} titre={`${k.rang}. ${k.nom || k.code}`} sousTitre={tr('affa.l.ligne', { i: '—', p: nb(k.payants) })} valeur={euros(k.genereCentimes)}/>)}
        </Groupe>
      ) : null}
      {proprio ? (
        <Groupe titre={tr('affa.r.titre')}>
          <Rangee titre={tr('affa.r.releve')} sousTitre={tr('affa.r.releveSous')} fin="chevron" attrs={{ 'data-aff-releve': '' }}
            onClick={() => { const m = moisDecale(moisParis(), -1);   /* (23 déc., chasse-bugs) le mois d'avant À PARIS : `setMonth(-1)` un 31 retombait sur le mois en cours */ telecharger(fetcher, `${ROUTE}&quoi=releve&mois=${m}`, entetes, `vrm-releve-createurs-${m}.csv`); }}/>
          <Rangee titre={tr('affa.r.codePerso')} sousTitre={tr('affa.r.codePersoSous')} fin="chevron"
            onClick={async () => { const { status, j } = await lireJson(fetcher, ROUTE, entetes, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'code-perso-utilisateurs', valeur: await confirmer(tr('affa.r.codePersoQ'), { ok: tr('conf.oui') }) ? '1' : '0' }) }); setMsg(status === 200 ? tr(j.ouvert ? 'affa.r.ouvert' : 'affa.r.ferme') : tr('affa.pasSu')); }}/>
        </Groupe>
      ) : null}
      {proprio ? <Delegues fetcher={fetcher} entetes={entetes}/> : null}
      <Groupe titre={tr('affa.g.titre')} attrs={{ 'data-aff-glossaire': '' }}>
        {['lien', 'inscrit', 'payant', 'acquis', 'attente', 'verse', 'seuil', 'verifier'].map((g) => <Rangee key={g} titre={tr('affa.g.' + g)} sousTitre={tr('affa.g.' + g + '.d')} sousLignes={3}/>)}
      </Groupe>
      {fiche ? <Fiche cible={fiche} fetcher={fetcher} entetes={entetes} role={t && t.role} onFermer={() => setFiche(null)} onChange={relire}/> : null}
    </div>
  );
}
