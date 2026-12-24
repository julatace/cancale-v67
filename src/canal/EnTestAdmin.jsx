// ═══════════════════════════════════════════════════════════════════════════
// ADMINISTRATION → « EN TEST » (22 déc. 2026, canal test) — le propriétaire SEUL
// ═══════════════════════════════════════════════════════════════════════════
// Les nouveautés en test (src/canal/enTest.js), leur date et leur état ; les testeurs ; « Valider pour tous »
// (tout le monde la voit, sans déploiement), « Retirer » (coupée pour tous), « Remettre en test ».
// Tout passe par /api/compte?mode=canal (api/_lib/canal-test.js) : le serveur vérifie le propriétaire (403 sinon) et
// écrit avec SA clé ; l'écran ne garde rien et ne dit « fait » que sur la réponse du serveur.
// Mode d'emploi pour Julien : docs/passation/2026-12-22-canal-test.md.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { BoutonBase } from '../composants/Bouton.jsx';
import { tr, localeCourante } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { URL_CANAL, lireCanal } from './etat.js';
import { EN_TEST } from './enTest.js';

const S = {
  muet: { color: 'var(--vrm-muted)', fontSize: 13, lineHeight: 1.45, margin: 0 },
  titre: { fontSize: 15, fontWeight: 700, margin: '20px 0 8px', color: 'var(--vrm-ink)' },
  carte: { background: 'var(--vrm-surface)', borderRadius: 12, boxShadow: '0 0 0 .5px var(--vrm-line)', padding: '12px 14px', minWidth: 0, listStyle: 'none' },
  grille: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 10, padding: 0, margin: 0 },
  nom: { fontSize: 15, fontWeight: 600, color: 'var(--vrm-ink)', margin: 0, overflowWrap: 'anywhere' },
  ligne: { fontSize: 13, color: 'var(--vrm-muted)', margin: '4px 0 0', lineHeight: 1.4, overflowWrap: 'anywhere' },
  actions: { display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 },
};
const NOM_ZIP_TEST = 'VRM-extension-test.zip';   // un nom de fichier ne se traduit pas
const jour = (j) => { try { return new Date(String(j).slice(0, 10) + 'T12:00:00Z').toLocaleDateString(localeCourante(), { day: 'numeric', month: 'long', year: 'numeric' }); } catch (_) { return String(j || '—'); } };
const texteNouveaute = (id) => { const k = 'canal.nv.' + id; const t = tr(k); if (t && t !== k) return t; const n = EN_TEST.find((x) => x.id === id); return n ? n.description : id; };

export function EnTestAdmin({ entetes = () => ({}), Bouton = BoutonBase, confirmer = null, fetcher = (typeof fetch === 'function' ? fetch : null) }) {
  useLangue();
  const [d, setD] = React.useState(undefined);   // undefined · null (pas su) · lu
  const [raison, setRaison] = React.useState('');
  const [occupe, setOccupe] = React.useState('');
  const [msg, setMsg] = React.useState('');
  const [email, setEmail] = React.useState('');

  const relire = React.useCallback(async () => {
    setD(undefined);
    try {
      const r = await fetcher(URL_CANAL + '&quoi=admin', { headers: entetes(), cache: 'no-store' });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.ok === true) { setD(j); return; }
      setRaison(tr(r.status === 403 ? 'canal.adm.refusProprio' : 'canal.adm.serveurMuet'));
    } catch (_) { setRaison(tr('canal.adm.reseau')); }
    setD(null);
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  React.useEffect(() => { relire(); }, [relire]);

  const agir = async (corps, cle, fait) => {
    setOccupe(cle); setMsg('');
    try {
      const r = await fetcher(URL_CANAL, { method: 'POST', headers: { 'Content-Type': 'application/json', ...entetes() }, body: JSON.stringify(corps) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || j.ok !== true) {
        const rs = (j && j.raison) || String(r.status);
        setMsg(tr(rs === 'compte-inconnu' ? 'canal.adm.compteInconnu' : rs === 'conflit' ? 'canal.adm.conflit' : 'canal.adm.refus', { raison: rs }));
        if (rs === 'conflit') relire();
        return false;
      }
      setD(j); setMsg(fait);
      lireCanal({ entetes, forcer: true });   // l'app de Julien suit tout de suite
      return true;
    } catch (_) { setMsg(tr('canal.adm.reseau')); return false; }
    finally { setOccupe(''); }
  };
  const valider = async (id) => {
    if (confirmer && !(await confirmer({ title: tr('canal.adm.validerQ'), desc: tr('canal.adm.validerD'), ok: tr('canal.adm.valider'), cancel: tr('canal.adm.annuler') }))) return;
    agir({ action: 'valider', id }, 'valider:' + id, tr('canal.adm.valide'));
  };

  const tete = (
    <header>
      <p style={S.muet}>{tr('canal.adm.phrase')}</p>
    </header>
  );
  if (d === undefined) return <div data-canal-admin="lecture">{tete}<p style={{ ...S.muet, marginTop: 10 }}>{tr('canal.adm.lecture')}</p></div>;
  if (d === null) return <div data-canal-admin="pas-su">{tete}<p style={{ ...S.muet, marginTop: 10 }}>{'— '}{raison} <Bouton variante="discret" taille="petit" onClick={relire} data-canal-relire="">{tr('canal.adm.reessayer')}</Bouton></p></div>;

  const nouveautes = Array.isArray(d.nouveautes) ? d.nouveautes : [];
  const testeurs = Array.isArray(d.testeurs) ? d.testeurs : [];
  const emailPropre = email.trim();
  return (
    <div data-canal-admin="lu" data-canal-version={d.versionCanal == null ? '' : d.versionCanal}>
      {tete}
      <h3 style={S.titre}>{tr('canal.adm.nouveautes', { n: nouveautes.length })}</h3>
      {nouveautes.length ? (
        <ul style={S.grille}>
          {nouveautes.map((n) => (
            <li key={n.id} style={S.carte} data-canal-nouveaute={n.id} data-canal-etat={n.etat}>
              <p style={S.nom}>{texteNouveaute(n.id)}</p>
              <p style={S.ligne}>{tr('canal.adm.depuis', { jour: jour(n.date) })}{n.extension ? ' · ' + tr('canal.adm.aussiExtension') : ''}</p>
              <p style={{ ...S.ligne, color: 'var(--vrm-ink)', fontWeight: 600 }} data-canal-etat-texte="">{tr('canal.etat.' + n.etat)}{n.le ? ' · ' + jour(n.le) : ''}</p>
              <div style={S.actions}>
                {n.etat !== 'tous' ? <Bouton variante="secondaire" taille="petit" disabled={!!occupe} onClick={() => valider(n.id)} data-canal-valider={n.id}>{occupe === 'valider:' + n.id ? tr('canal.adm.instant') : tr('canal.adm.valider')}</Bouton> : null}
                {n.etat !== 'retire' ? <Bouton variante="secondaire" taille="petit" disabled={!!occupe} onClick={() => agir({ action: 'retirer', id: n.id }, 'retirer:' + n.id, tr('canal.adm.retiree'))} data-canal-retirer={n.id}>{occupe === 'retirer:' + n.id ? tr('canal.adm.instant') : tr('canal.adm.retirer')}</Bouton> : null}
                {n.etat !== 'test' ? <Bouton variante="discret" taille="petit" disabled={!!occupe} onClick={() => agir({ action: 'remettre', id: n.id }, 'remettre:' + n.id, tr('canal.adm.remise'))} data-canal-remettre={n.id}>{tr('canal.adm.remettre')}</Bouton> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : <p style={S.muet} data-canal-aucune="">{tr('canal.adm.aucune')}</p>}

      <h3 style={S.titre}>{tr('canal.adm.testeurs', { n: testeurs.length })}</h3>
      <ul style={{ ...S.carte, padding: '4px 14px' }} data-canal-testeurs={testeurs.length}>
        {testeurs.map((t, k) => (
          <li key={t.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 48, borderTop: k ? '.5px solid var(--vrm-line)' : 0, listStyle: 'none' }} data-canal-testeur={t.id}>
            <span style={{ fontSize: 15, color: 'var(--vrm-ink)', overflowWrap: 'anywhere', minWidth: 0 }}>{t.email || (d.emailsLus ? tr('canal.adm.sansEmail') : '—')}{t.proprietaire ? <span style={{ color: 'var(--vrm-muted)' }}> · {tr('canal.adm.toi')}</span> : null}</span>
            {t.proprietaire ? null : <Bouton variante="discret" taille="petit" disabled={!!occupe} onClick={() => agir({ action: 'retirer-testeur', uid: t.id }, 'rt:' + t.id, tr('canal.adm.testeurRetire'))} data-canal-retirer-testeur={t.id}>{tr('canal.adm.retirer')}</Bouton>}
          </li>
        ))}
      </ul>
      <form style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }} onSubmit={async (e) => { e.preventDefault(); if (!emailPropre || occupe) return; if (await agir({ action: 'ajouter-testeur', email: emailPropre }, 'ajouter', tr('canal.adm.testeurAjoute'))) setEmail(''); }}>
        <label style={{ flex: '1 1 220px', minWidth: 0 }}>
          <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{tr('canal.adm.emailLib')}</span>
          <input type="email" inputMode="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={tr('canal.adm.emailExemple')} data-canal-email=""
            style={{ width: '100%', boxSizing: 'border-box', font: 'inherit', fontSize: 16, minHeight: 44, padding: '0 12px', borderRadius: 8, border: '1px solid var(--vrm-line)', background: 'var(--vrm-surface)', color: 'var(--vrm-ink)' }}/>
        </label>
        <Bouton type="submit" variante="secondaire" disabled={!emailPropre || !!occupe} data-canal-ajouter="">{occupe === 'ajouter' ? tr('canal.adm.instant') : tr('canal.adm.ajouter')}</Bouton>
      </form>
      {msg ? <p role="status" style={{ ...S.muet, color: 'var(--vrm-ink)', marginTop: 10 }} data-canal-msg="">{msg}</p> : null}
      <p style={{ ...S.muet, marginTop: 14 }}>{tr('canal.adm.zip')} <a href="/VRM-extension-test.zip" download data-canal-zip-admin="" style={{ color: 'var(--vrm-ink)', fontWeight: 600 }}>{NOM_ZIP_TEST}</a></p>
    </div>
  );
}
export default EnTestAdmin;
