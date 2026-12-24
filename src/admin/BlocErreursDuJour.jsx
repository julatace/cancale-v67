// ════════════════════════════════════════════════════════════════════════════
//  « ERREURS DU JOUR » — EN TÊTE DE L'ADMINISTRATION (24 déc. 2026, propositions 49 et 50)
// ════════════════════════════════════════════════════════════════════════════
// Lit `/api/compte?mode=pilotage&quoi=erreurs-jour` (api/_lib/erreurs-du-jour.js, propriétaire seul, 403 sinon) : les
// erreurs des clients des dernières 24 h regroupées par CAUSE (plantages de l'app, pannes de l'extension, lectures
// ratées de l'autodiagnostic, demandes « Écrire à VRM »), le nombre de vendeurs touchés, la première et la dernière
// fois, le geste suggéré ; et les e-mails du jour face au plafond Brevo (300). Un vendeur n'est qu'un identifiant court
// (`#a1b2c3`, son empreinte) : aucune donnée personnelle. Trois états (§5) : lecture · « — » avec la raison · lu.
// Le même résumé part chaque matin en notification (le passage du matin, api/ship-reminders.js).
import React from 'react';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 17, fontWeight: 600, margin: '20px 0 8px', color: 'var(--vrm-ink)' },
  carte: { background: 'var(--vrm-surface)', borderRadius: 14, boxShadow: '0 0 0 .5px var(--vrm-line)', padding: '12px 14px', minWidth: 0 },
  fort: { margin: 0, fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)', overflowWrap: 'anywhere' },
  pourquoi: { color: 'var(--vrm-accent)', fontSize: 13, cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' },
};
// Chaque texte fabriqué passe par une table de clés ÉCRITES (audit-traduction C1 les vérifie une à une).
const SOURCE = { app: () => tr('edj.src.app'), ext: () => tr('edj.src.ext'), lecture: () => tr('edj.src.lecture'), demandes: () => tr('edj.src.demandes') };
const SOURCES = Object.keys(SOURCE);
const GESTE_TXT = {
  ouverture: () => tr('edj.g.ouverture'), ecran: () => tr('edj.g.ecran'), siteChange: () => tr('edj.g.siteChange'), refus: () => tr('edj.g.refus'),
  lenteur: () => tr('edj.g.lenteur'), extBug: () => tr('edj.g.extBug'), lecture: () => tr('edj.g.lecture'), session: () => tr('edj.g.session'),
  rythme: () => tr('edj.g.rythme'), repondre: () => tr('edj.g.repondre'), regarder: () => tr('edj.g.regarder'),
};
const RAISON_TXT = { base: () => tr('edj.r.base'), 'migration-070': () => tr('edj.r.migration-070') };
const RAISON_MAIL_TXT = { base: () => tr('edj.emails.r.base'), jamais: () => tr('edj.emails.r.jamais'), pasEncore: () => tr('edj.emails.r.pasEncore') };
const texteDe = (table, k, defaut) => (Object.prototype.hasOwnProperty.call(table, k) ? table[k] : table[defaut])();
const quand = (iso) => { try { const d = new Date(iso); if (!Number.isFinite(d.getTime())) return '—'; return d.toLocaleString(localeCourante(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (_) { return '—'; } };
const liste = (v) => (Array.isArray(v) && v.length ? v.join(', ') : '—');

function Cause({ c }) {
  const src = SOURCES.includes(c.source) ? c.source : 'app';
  const titre = src === 'demandes' ? tr('edj.demandes.titre', { n: c.fois }) : (c.titre || '—');
  const d = c.details || {};
  const reste = Math.max(0, (Number(c.vendeurs) || 0) - (c.ids || []).length);
  return (
    <li style={{ ...S.carte, listStyle: 'none' }} data-edj-cause={c.cle} data-edj-source={src} data-edj-vendeurs={c.vendeurs} data-edj-fois={c.fois} data-edj-nouveau={c.nouveau ? '1' : '0'} data-edj-geste={c.geste}>
      <p style={{ ...S.muet, fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.02em' }}>
        {texteDe(SOURCE, src, 'app')}{c.nouveau ? <> · <span style={{ color: 'var(--vrm-ink)' }} data-edj-badge-nouveau="">{tr('edj.nouveau')}</span></> : null}
      </p>
      <p style={{ ...S.fort, marginTop: 2, fontFamily: src === 'demandes' ? undefined : 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: src === 'demandes' ? 15 : 13.5 }} data-edj-titre="">{titre}</p>
      <p style={{ ...S.muet, marginTop: 4 }}>
        {tr('edj.vendeurs', { n: c.vendeurs })} · {tr('edj.fois', { n: c.fois })} · {tr('edj.premier', { quand: quand(c.premier) })} · {tr('edj.dernier', { quand: quand(c.dernier) })}
      </p>
      {src === 'app' && c.bloque > 0 ? <p style={{ ...S.muet, marginTop: 2, color: 'var(--vrm-ink)' }} data-edj-bloque={c.bloque}>{tr('edj.bloque')}</p> : null}
      <p style={{ margin: '6px 0 0', fontSize: 14, fontWeight: 600, color: 'var(--vrm-ink)' }} data-edj-geste-texte="">{texteDe(GESTE_TXT, c.geste, 'regarder')}</p>
      <details style={{ marginTop: 2 }}>
        <summary style={S.pourquoi}>{tr('edj.pourquoi')}</summary>
        <ul style={{ margin: '0 0 4px', padding: '0 0 0 18px', ...S.muet, overflowWrap: 'anywhere' }} data-edj-detail="">
          <li data-edj-ids="">{tr('edj.d.ids', { ids: (c.ids || []).map((x) => '#' + x).join(', ') || '—' })}{reste ? ' ' + tr('edj.d.idsPlus', { n: reste }) : ''}</li>
          {d.ecrans ? <li>{tr('edj.d.ecrans', { v: liste(d.ecrans) })}</li> : null}
          {d.appareils ? <li>{tr('edj.d.appareils', { v: liste(d.appareils) })}</li> : null}
          {d.fonction ? <li>{tr('edj.d.fonction', { v: d.fonction })}</li> : null}
          {c.type ? <li>{tr('edj.d.type', { v: c.type })}</li> : null}
          {d.champ ? <li>{tr('edj.d.champ', { v: d.champ })}</li> : null}
          {d.chemin ? <li>{tr('edj.d.chemin', { v: d.chemin })}</li> : null}
          {c.code ? <li>{tr('edj.d.code', { v: c.code })}</li> : null}
          {d.versions ? <li>{tr('edj.d.versions', { v: liste(d.versions) })}</li> : null}
          {Number.isFinite(d.attente) ? <li>{tr('edj.d.attente', { n: d.attente })}</li> : null}
        </ul>
      </details>
    </li>
  );
}

function Emails({ e }) {
  const lu = e && e.etat === 'lu';
  const plafond = Number(e && e.plafond) || 300;
  const pres = lu && e.n >= 0.8 * plafond;
  return (
    <div style={{ ...S.carte, marginTop: 8 }} data-edj-emails={lu ? 'lu' : 'pas-su'} data-edj-emails-n={lu ? e.n : ''} data-edj-emails-plafond={plafond}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <p style={S.fort}>{tr('edj.emails.titre')}</p>
        <p style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--vrm-ink)', fontVariantNumeric: 'tabular-nums' }} data-edj-emails-valeur="">
          {lu ? tr('edj.emails.n', { n: e.n, plafond }) : '—'}
        </p>
      </div>
      <p style={{ ...S.muet, marginTop: 2 }}>
        {lu ? tr('edj.emails.sous') : texteDe(RAISON_MAIL_TXT, e && e.raison, 'base')}
      </p>
      {pres ? <p style={{ ...S.muet, marginTop: 2, color: 'var(--vrm-ink)', fontWeight: 600 }} data-edj-emails-alerte="">{tr('edj.emails.alerte')}</p> : null}
      <details>
        <summary style={S.pourquoi}>{tr('edj.pourquoi')}</summary>
        <p style={{ ...S.muet, marginBottom: 4 }}>{tr('edj.emails.manque', { plafond })}</p>
      </details>
    </div>
  );
}

export function BlocErreursDuJour({ entetes, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  useLangue();
  const [d, setD] = React.useState(undefined);
  const lire = React.useCallback(async (frais = false) => {
    setD(undefined);
    try {
      const r = await fetcher('/api/compte?mode=pilotage&quoi=erreurs-jour' + (frais ? '&frais=1' : ''), { headers: entetes ? entetes() : {}, cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true && j.erreurs && Array.isArray(j.erreurs.causes)) { setD(j.erreurs); return; }
    } catch (_) {}
    setD(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { lire(); }, [lire]);
  const relire = <button type="button" onClick={() => lire(true)} data-edj-relire="" style={{ minHeight: 44, padding: '0 4px', background: 'none', border: 0, color: 'var(--vrm-accent)', fontSize: 13, cursor: 'pointer' }}>{tr('edj.relire')}</button>;
  const tete = <h3 style={{ ...S.titre, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}><span>{tr('edj.titre')}</span>{d === undefined ? null : relire}</h3>;
  if (d === undefined) return <section data-edj="lecture">{tete}<p style={S.muet}>{tr('tp.lecture')}</p></section>;
  if (d === null) return <section data-edj="pas-su">{tete}<p style={S.muet}>— {tr('edj.pasSu')}</p></section>;
  const R = d.resume || {};
  const sourcesPasLues = SOURCES.filter((k) => d.sources && d.sources[k] && d.sources[k].etat !== 'lu');
  const erreurs = d.causes.filter((c) => c.source !== 'demandes');
  return (
    <section data-edj={d.causes.length ? 'causes' : 'rien'} data-edj-causes={R.causes} data-edj-vendeurs-total={R.vendeurs} data-edj-complet={R.complet ? '1' : '0'}>
      {tete}
      <div style={S.carte} data-edj-resume="">
        {erreurs.length ? (
          <>
            <p style={{ ...S.fort, fontSize: 17 }}>{tr('edj.causes', { n: R.causes })} · {R.complet ? '' : tr('edj.auMoins') + ' '}{tr('edj.vendeurs', { n: R.vendeurs })}</p>
            {R.nouvelles ? <p style={{ ...S.muet, marginTop: 2 }}>{tr('edj.nouvelles', { n: R.nouvelles })}</p> : null}
          </>
        ) : (
          <>
            <p style={{ ...S.fort, fontSize: 17 }}>{R.complet ? tr('edj.rien') : tr('edj.rienLu')}</p>
            <p style={{ ...S.muet, marginTop: 2 }}>{tr('edj.depuis', { quand: quand(d.depuis) })}</p>
          </>
        )}
        {sourcesPasLues.length ? (
          <ul style={{ margin: '6px 0 0', padding: 0, listStyle: 'none' }} data-edj-pas-lues={sourcesPasLues.join(',')}>
            {sourcesPasLues.map((k) => <li key={k} style={S.muet}>{tr('edj.srcPasSu', { source: texteDe(SOURCE, k, 'app'), raison: texteDe(RAISON_TXT, d.sources[k].raison, 'base') })}</li>)}
          </ul>
        ) : null}
      </div>
      <Emails e={d.emails}/>
      {d.causes.length ? <ul style={{ display: 'grid', gap: 8, padding: 0, margin: '8px 0 0' }}>{d.causes.map((c) => <Cause key={c.cle} c={c}/>)}</ul> : null}
      <details style={{ marginTop: 4 }}>
        <summary style={S.pourquoi}>{tr('edj.pourquoi')}</summary>
        <p style={{ ...S.muet, marginBottom: 4 }}>{tr('edj.regle')}</p>
      </details>
    </section>
  );
}
export default BlocErreursDuJour;
