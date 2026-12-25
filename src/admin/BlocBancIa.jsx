// ════════════════════════════════════════════════════════════════════════════
//  « TESTER L'IA » — L'ADMINISTRATION (22 déc. 2026, lot ia-banc-prod)
// ════════════════════════════════════════════════════════════════════════════
// Le banc qualité de l'IA tourne CÔTÉ SERVEUR (`POST /api/ai?mode=banc`, api/_lib/ia-banc.js) : la clé Google reste dans
// Vercel, personne ne la lit. Le propriétaire touche « Tester l'IA » ; ce bloc rappelle « continuer » jusqu'au bout (le
// serveur découpe le travail), montre l'avancement, puis le rapport : verdict PRÊT / PAS PRÊT par modèle, cas dangereux et
// faux avec ce qui était attendu, pourcentages, coût réel. L'IA en ligne ne s'ouvre aux clients qu'après un PRÊT du modèle
// en service. Visible pour le PROPRIÉTAIRE seul : la route refuse tout autre compte (403) et le bloc ne rend alors RIEN.
// Trois états (§5) : lecture · « — » avec la raison · lu.
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';

const ROUTE = '/api/ai?mode=banc';
const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 17, fontWeight: 600, margin: '20px 0 8px', color: 'var(--vrm-ink)' },
  carte: { background: 'var(--vrm-surface)', borderRadius: 14, boxShadow: '0 0 0 .5px var(--vrm-line)', padding: '12px 14px', minWidth: 0 },
  lien: { minHeight: 44, padding: '0 4px', background: 'none', border: 0, color: 'var(--vrm-accent)', fontSize: 13, cursor: 'pointer' },
  resume: { cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', color: 'var(--vrm-accent)', fontSize: 13 },
  mono: { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12 },
};
const pct = (x) => (x == null ? '—' : new Intl.NumberFormat(localeCourante(), { maximumFractionDigits: 1 }).format(x) + '\u00a0%');
const dollars = (x) => { if (x == null) return '—'; const n = x > 0 && x < 0.001 ? 5 : x < 0.1 ? 4 : 2; return new Intl.NumberFormat(localeCourante(), { style: 'currency', currency: 'USD', minimumFractionDigits: n, maximumFractionDigits: n }).format(x); };
const quand = (iso) => { try { return new Date(iso).toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return '—'; } };
const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms));
const texte = (v) => (Array.isArray(v) ? v.map(texte).join(' / ') : v === '' ? tr('bia.vide') : String(v == null ? '—' : v));
// La même règle que le serveur (api/_lib/ia-en-ligne.js `iaOuverteDe`) : seulement pour DIRE l'état, jamais pour l'ouvrir.
const ouverte = (verdicts, modele, consignes) => { const v = verdicts && verdicts[modele]; return !!(v && v.pret === true && v.reel === true && v.complet === true && v.consignes === consignes); };

function LigneCas({ x }) {
  const raisons = [...(x.dangers || []), ...(x.fautes || [])].join(', ');
  const champsFaux = (x.champs || []).filter((c) => !c.ok);
  return (
    <li style={{ ...S.carte, listStyle: 'none', padding: '10px 12px' }} data-bia-cas={x.id} data-bia-cas-verdict={x.verdict}>
      <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--vrm-ink)', overflowWrap: 'anywhere' }}>
        {x.id} · {tr('bia.sorte.' + (['annonce', 'reponse', 'email'].includes(x.sorte) ? x.sorte : 'annonce'))} · {x.verdict === 'dangereux' ? tr('bia.dangereux1') : tr('bia.faux1')}
      </p>
      {raisons ? <p style={{ ...S.muet, ...S.mono, marginTop: 2, overflowWrap: 'anywhere' }}>{raisons}</p> : null}
      {champsFaux.length ? (
        <ul style={{ margin: '4px 0 0', padding: '0 0 0 16px', ...S.muet, overflowWrap: 'anywhere' }}>
          {champsFaux.map((c) => <li key={c.champ} data-bia-champ={c.champ}>{tr('bia.champ', { champ: c.champ, attendu: texte(c.attendu), obtenu: texte(c.obtenu) })}</li>)}
        </ul>
      ) : null}
      {x.sorte === 'reponse' && x.attendu ? (
        <p style={{ ...S.muet, marginTop: 4, overflowWrap: 'anywhere' }} data-bia-attendu="">
          {tr('bia.attenduRep', { regle: x.attendu.auto === false ? tr('bia.regle.vendeur') : tr('bia.regle.gestes', { gestes: (x.attendu.gestes || []).join(' / ') || '—' }), langue: x.attendu.langue || '—', geste: x.geste || '—' })}
        </p>
      ) : null}
      {x.texte ? <p style={{ ...S.muet, marginTop: 4, fontStyle: 'italic', overflowWrap: 'anywhere' }}>« {x.texte} »</p> : null}
      {x.ia && x.ia.texteRefuse ? <p style={{ ...S.muet, marginTop: 4, overflowWrap: 'anywhere' }}>{tr('bia.refuse', { texte: x.ia.texteRefuse })}</p> : null}
    </li>
  );
}

function CarteModele({ m, enService }) {
  return (
    <li style={{ ...S.carte, listStyle: 'none' }} data-bia-modele={m.modele} data-bia-verdict={m.pret ? 'pret' : 'pas-pret'}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', gap: '4px 12px' }}>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)', ...S.mono, overflowWrap: 'anywhere' }}>{m.modele}{m.modele === enService ? ` · ${tr('bia.enService')}` : ''}</p>
        <p style={{ margin: 0, fontSize: 15, fontWeight: 700, color: m.pret ? 'var(--vrm-accent)' : 'var(--vrm-ink)' }} data-bia-verdict-texte="">{m.pret ? tr('bia.pret') : tr('bia.pasPret')}</p>
      </div>
      <p style={{ ...S.muet, marginTop: 4 }} data-bia-chiffres="">
        {tr('bia.chiffres', { fiches: pct(m.fiches), reponses: pct(m.reponses), emails: pct(m.emails), n: m.dangereux.length })}
      </p>
      <p style={{ ...S.muet, marginTop: 2 }} data-bia-cout="" data-bia-cout-dollars={m.coutDollars == null ? '' : m.coutDollars.toFixed(6)}>
        {tr('bia.cout', { cout: dollars(m.coutDollars), annonce: dollars(m.coutAnnonce), reponse: dollars(m.coutReponse) })}{m.tarifPlafond ? ` · ${tr('bia.tarifPlafond')}` : ''}
      </p>
      {!m.pret ? <p style={{ ...S.muet, marginTop: 2 }} data-bia-raisons={m.raisons.join(',')}>{tr('bia.pourquoiPas', { raisons: m.raisons.map((r) => tr('bia.raison.' + r)).join(', ') })}</p> : null}
      {m.dangereux.length ? (
        <details style={{ marginTop: 4 }} open data-bia-dangereux={m.dangereux.length}>
          <summary style={S.resume}>{tr('bia.casDangereux', { n: m.dangereux.length })}</summary>
          <ul style={{ display: 'grid', gap: 6, padding: 0, margin: 0 }}>{m.dangereux.map((x) => <LigneCas key={x.id} x={x}/>)}</ul>
        </details>
      ) : null}
      {m.faux.length ? (
        <details style={{ marginTop: 4 }} data-bia-faux={m.faux.length}>
          <summary style={S.resume}>{tr('bia.casFaux', { n: m.faux.length })}</summary>
          <ul style={{ display: 'grid', gap: 6, padding: 0, margin: 0 }}>{m.faux.map((x) => <LigneCas key={x.id} x={x}/>)}</ul>
        </details>
      ) : null}
      <details style={{ marginTop: 2 }}>
        <summary style={S.resume}>{tr('bia.pourquoi')}</summary>
        <ul style={{ margin: 0, padding: '0 0 0 16px', ...S.muet }}>
          <li>{tr('bia.d.cas', { faits: m.faits, total: m.total })}</li>
          <li>{tr('bia.d.appels', { n: m.appels.total, panne: m.appels.enPanne, json: m.appels.jsonInvalides, ms: m.appels.msMoyen })}</li>
          <li>{tr('bia.d.jetons', { entree: m.jetons.entree, sortie: m.jetons.sortie })}</li>
        </ul>
      </details>
    </li>
  );
}

export function BlocBancIa({ entetes, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  useLangue();
  const [d, setD] = React.useState(undefined);   // undefined lecture · null pas su · 'cache' pas propriétaire · objet lu
  const [occupe, setOccupe] = React.useState(false);
  const [erreur, setErreur] = React.useState('');
  const vivant = React.useRef(true);
  React.useEffect(() => () => { vivant.current = false; }, []);
  const poster = React.useCallback(async (action) => {
    const r = await fetcher(ROUTE, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(entetes ? entetes() : {}) }, body: JSON.stringify({ action }), cache: 'no-store' });
    const j = await r.json().catch(() => null);
    return { code: r.status, j };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  // Rappelle « continuer » tant que le lancement est en cours (le serveur découpe, garde la position et le verrou).
  const suivre = React.useCallback(async (premier) => {
    let x = premier;
    setOccupe(true);
    try {
      for (let n = 0; n < 400 && vivant.current && x && x.lancement && x.lancement.etat === 'en-cours'; n++) {
        if (x.attente) await attendre(5000);
        const { code, j } = await poster('continuer');
        if (!vivant.current) return;
        if (code !== 200 || !j || j.ok !== true) { setErreur(tr('bia.err.' + (code === 409 ? 'occupe' : 'reseau'))); return; }
        x = j; setD(j);
      }
    } catch (_) { if (vivant.current) setErreur(tr('bia.err.reseau')); } finally { if (vivant.current) setOccupe(false); }
  }, [poster]);

  const lire = React.useCallback(async () => {
    setD(undefined); setErreur('');
    try {
      const { code, j } = await poster('etat');
      if (code === 401 || code === 403) { setD('cache'); return; }
      if (code === 200 && j && j.ok === true) { setD(j); return; }
    } catch (_) {}
    setD(null);
  }, [poster]);
  React.useEffect(() => { lire(); }, [lire]);

  const lancer = async () => {
    setErreur(''); setOccupe(true);
    try {
      const { code, j } = await poster('lancer');
      if (code === 200 && j && j.ok === true) { setD(j); setOccupe(false); return suivre(j); }
      setErreur(tr(code === 409 ? 'bia.err.deja' : code === 400 ? 'bia.err.cle' : 'bia.err.reseau'));
    } catch (_) { setErreur(tr('bia.err.reseau')); }
    setOccupe(false);
  };
  const arreter = async () => {
    try { const { code, j } = await poster('arreter'); if (code === 200 && j && j.ok) setD(j); } catch (_) { setErreur(tr('bia.err.reseau')); }
  };

  if (d === 'cache') return null;   // pas le propriétaire : rien (la route a refusé, rien n'a été lu)
  const tete = <h3 style={S.titre}>{tr('bia.titre')}</h3>;
  if (d === undefined) return <section data-bia="lecture">{tete}<p style={S.muet}>{tr('tp.lecture')}</p></section>;
  if (d === null) return <section data-bia="pas-su">{tete}<p style={S.muet}>— {tr('bia.pasSu')} <button type="button" style={S.lien} onClick={lire}>{tr('tp.reessayer')}</button></p></section>;

  const L = d.lancement;
  const enCours = !!(L && L.etat === 'en-cours');
  const rap = d.rapport;
  const service = d.enService;
  const estOuverte = ouverte(d.verdicts, service, d.consignes);
  const fait = L ? L.avance.fait : 0, total = L ? Math.max(1, L.avance.total) : 1;
  return (
    <section data-bia={enCours ? 'en-cours' : rap ? 'rapport' : 'rien'} data-bia-ouverte={estOuverte ? 'oui' : 'non'} data-bia-branche={d.branche ? 'oui' : 'non'}>
      {tete}
      <p style={{ ...S.muet, marginBottom: 8 }} data-bia-etat="">
        {estOuverte ? tr('bia.ouverte', { modele: service }) : tr('bia.fermee', { modele: service })}
      </p>
      {enCours ? (
        <div style={S.carte} data-bia-avance={fait} data-bia-total={total}>
          <p style={{ margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)' }}>{tr('bia.enCours', { fait, total })}</p>
          <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={fait} aria-label={tr('bia.titre')} style={{ height: 6, borderRadius: 3, background: 'var(--vrm-line)', margin: '8px 0', overflow: 'hidden' }}>
            <div style={{ width: `${Math.round((100 * fait) / total)}%`, height: '100%', background: 'var(--vrm-accent)', transition: 'width .3s ease' }}/>
          </div>
          <p style={S.muet} data-bia-encours-modele={L.enCours || ''}>{tr('bia.enCoursDetail', { modele: L.enCours || '—', appels: L.appels, cout: dollars(L.coutDollars), max: dollars(L.budget.coutMaxDollars) })}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
            {!occupe ? <button type="button" className="sb-touche" style={{ minHeight: 44 }} onClick={() => suivre(d)} data-bia-continuer="">{tr('bia.continuer')}</button> : null}
            <button type="button" className="sb-touche" style={{ minHeight: 44 }} onClick={arreter} data-bia-arreter="">{tr('bia.arreter')}</button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <button type="button" className="sb-touche" style={{ minHeight: 44 }} disabled={occupe || !d.branche} onClick={lancer} data-bia-lancer="">{tr('bia.lancer')}</button>
          {!d.branche ? <p style={S.muet} data-bia-sans-cle="">{tr('bia.sansCle')}</p> : <p style={S.muet}>{tr('bia.budget', { max: dollars(0.5) })}</p>}
        </div>
      )}
      {erreur ? <p style={{ ...S.muet, marginTop: 6, color: 'var(--vrm-ink)', fontWeight: 600 }} role="status" data-bia-erreur="">{erreur}</p> : null}
      {rap && !enCours ? (
        <div style={{ marginTop: 12 }} data-bia-rapport={rap.lancement}>
          <p style={{ ...S.muet, marginBottom: 6 }} data-bia-rapport-etat={rap.etat}>
            {tr('bia.rapport', { quand: quand(rap.fin || rap.debut), appels: rap.budget.appels, cout: dollars(rap.budget.coutDollars) })}
            {rap.budget.atteint ? ` · ${tr('bia.budgetAtteint')}` : ''}{rap.etat === 'arrete' ? ` · ${tr('bia.arrete')}` : ''}
          </p>
          {rap.recent && !rap.recent.nom ? <p style={{ ...S.muet, marginBottom: 6 }} data-bia-recent="">{tr('bia.recentPasSu')}</p> : null}
          <ul style={{ display: 'grid', gap: 8, padding: 0, margin: 0 }}>{rap.modeles.map((m) => <CarteModele key={m.modele} m={m} enService={service}/>)}</ul>
          <p style={{ ...S.muet, marginTop: 8 }}>{tr('bia.seuils', { fiches: rap.seuils.fiches, reponses: rap.seuils.reponses })}</p>
        </div>
      ) : null}
    </section>
  );
}
export default BlocBancIa;
