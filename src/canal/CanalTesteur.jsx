// ═══════════════════════════════════════════════════════════════════════════
// LE CANAL TEST VU D'UN TESTEUR (22 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// `CanalTesteur` : Réglages → « Canal test », montré aux TESTEURS seuls (le serveur l'a dit pour CETTE session :
// src/canal/etat.js). C'est le SEUL endroit qui propose le paquet de l'extension en test (public/VRM-extension-test.zip,
// version X.Y.(900+Z)) ; un non-testeur, ou « pas su », ne le voit jamais.
// `EssaiCanal` : la première nouveauté en test (`essai-canal`, src/canal/enTest.js) — un encadré qui prouve que la porte
// marche. Derrière `enTest` comme toute nouveauté ; à RETIRER dans Administration une fois vu.
// ═══════════════════════════════════════════════════════════════════════════
import React from 'react';
import { tr } from '../i18n/index.js';
import { useLangue } from '../i18n/react.js';
import { useCanal } from './etat.js';
import { enTest, EN_TEST, canalDeVersion } from './enTest.js';

export const LIEN_ZIP_TEST = '/VRM-extension-test.zip';
// La version du paquet test servi : X.Y.(900+Z) de la version publique (scripts/zip-extension.cjs `versionTest`).
export const versionTestDe = (v) => { const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v || '')); return m && Number(m[3]) < 900 ? `${m[1]}.${m[2]}.${900 + Number(m[3])}` : ''; };

export function CanalTesteur({ entetes, versionPublique = '', versionInstallee = '' }) {
  useLangue();
  const compte = useCanal(entetes);
  if (!compte || compte.testeur !== true) return null;   // non-testeur ou pas su : rien (le comportement public)
  const actives = EN_TEST.filter((n) => enTest(n.id, compte));
  const vT = versionTestDe(versionPublique);
  const canal = canalDeVersion(versionInstallee);
  return (
    <div style={{ padding: '8px 16px 12px', display: 'grid', gap: 10 }} data-canal-testeur-panneau="" data-canal-actives={actives.length}>
      <p style={{ margin: 0, fontSize: 14, color: 'var(--vrm-ink)' }}>{tr('canal.t.phrase', { n: actives.length })}</p>
      {actives.length ? (
        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 4 }}>
          {actives.map((n) => <li key={n.id} style={{ fontSize: 13, color: 'var(--vrm-muted)', overflowWrap: 'anywhere' }} data-canal-active={n.id}>· {(() => { const k = 'canal.nv.' + n.id; const t = tr(k); return t && t !== k ? t : n.description; })()}</li>)}
        </ul>
      ) : null}
      <p style={{ margin: 0, fontSize: 13, color: 'var(--vrm-muted)' }} data-canal-ext-installee={canal || ''}>{canal === 'test' ? tr('canal.t.extTest') : canal === 'public' ? tr('canal.t.extPublique') : tr('canal.t.extPasSu')}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <a className="vrm-b vrm-b-secondaire" href={`${LIEN_ZIP_TEST}?v=${vT}`} download data-canal-zip-test="" style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>{tr('canal.t.zip', { v: vT || '—' })}</a>
        <a className="vrm-b vrm-b-discret" href={`/VRM-extension.zip?v=${versionPublique}`} download data-canal-zip-public="" style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>{tr('canal.t.zipPublic', { v: versionPublique || '—' })}</a>
      </div>
      <p style={{ margin: 0, fontSize: 12, color: 'var(--vrm-muted)', lineHeight: 1.45 }}>{tr('canal.t.consigne')}</p>
    </div>
  );
}

export function EssaiCanal({ entetes }) {
  useLangue();
  const compte = useCanal(entetes);
  if (!enTest('essai-canal', compte)) return null;
  return (
    <div role="status" data-essai-canal="" style={{ margin: '8px 16px', padding: '10px 14px', borderRadius: 12, background: 'var(--vrm-surface)', boxShadow: '0 0 0 .5px var(--vrm-line)', fontSize: 14, color: 'var(--vrm-ink)', lineHeight: 1.4 }}>
      <b>{tr('canal.essai.titre')}</b> {tr('canal.essai.texte')}
    </div>
  );
}
