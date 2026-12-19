// VRM Apprentie — le panneau. Trois écrans : au repos (un gros bouton par site, les gestes appris), pendant
// (« Enregistrement en cours », le nombre de gestes qui monte, Arrêter), après (« C'est appris ✓ »).
// Le panneau ne fait qu'envoyer SES touchers au fond ; il ne touche à aucune page.
(() => {
  const $ = (id) => document.getElementById(id);
  const envoyer = (msg) => new Promise((res) => { try { chrome.runtime.sendMessage(msg, (r) => { void chrome.runtime.lastError; res(r || null); }); } catch (_) { res(null); } });
  const lire = async (k) => { try { return (await chrome.storage.local.get(k))[k] || null; } catch (_) { return null; } };
  const NOMS = { leboncoin: 'Leboncoin', vestiaire: 'Vestiaire' };
  const LOGO = { leboncoin: ['lbc', 'lbc'], vestiaire: ['vc', 'VC'] };
  const gestes = (n) => n + (n > 1 ? ' gestes' : ' geste');
  const date = (iso) => { const d = new Date(iso); if (isNaN(d)) return ''; return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ', ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
  const nbGestes = (f) => f.etapes.filter((e) => e.action !== 'page').length;
  function logo(site, taille) { const s = document.createElement('span'); s.className = 'site ' + LOGO[site][0] + (taille ? ' ' + taille : ''); s.setAttribute('aria-hidden', 'true'); s.textContent = LOGO[site][1]; return s; }
  function telecharger(f) {
    const blob = new Blob([JSON.stringify(f, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'geste-' + f.site + '-' + String(f.appris || '').slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  const ICONE_TELECHARGER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"/></svg>';
  const ICONE_OUBLIER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  function montrer(id) { for (const x of ['repos', 'encours', 'fin']) $(x).hidden = x !== id; }

  let nVu = -1;
  async function rendre() {
    const d = await lire('apprentieDrapeau');
    const liste = (await lire('apprentieGestes')) || [];
    if (d && d.actif) {
      montrer('encours');
      const s = $('enc-site'); s.className = 'site grand ' + LOGO[d.site][0]; s.textContent = LOGO[d.site][1];
      const n = Number(d.n) || 0;
      const el = $('enc-n');
      if (n !== nVu) { el.textContent = String(n); if (nVu >= 0) { el.classList.remove('bouge'); void el.offsetWidth; el.classList.add('bouge'); } nVu = n; }
      $('enc-n-libelle').textContent = (n > 1 ? 'gestes appris' : 'geste appris') + ' sur ' + NOMS[d.site];
      $('enc-dernier').textContent = d.dernier ? 'Dernier : ' + d.dernier : 'Publie ton annonce comme d’habitude.';
      $('enc-consigne').textContent = d.envoye ? 'Publication vue. Touche Arrêter quand la confirmation s’affiche.' : 'Va jusqu’à l’écran de confirmation, puis touche Arrêter.';
      return;
    }
    if (d && !d.actif && d.fini) {
      const g = liste.find((x) => x.fiche.id === d.fini);
      if (g) {
        montrer('fin');
        $('fin-quoi').textContent = 'Publier sur ' + NOMS[g.fiche.site] + ' · ' + gestes(nbGestes(g.fiche));
        $('fin-incomplet').hidden = !!g.fiche.resume.complet;
        const v = $('fin-vrm');
        v.className = 'etat-vrm ' + (g.envoye ? 'ok' : 'afaire');
        v.textContent = g.envoye ? 'Rangé dans ton compte VRM ✓' : 'Pas encore dans ton compte VRM';
        $('fin-ouvrir').hidden = !!g.envoye;
        return;
      }
    }
    montrer('repos');
    const ul = $('liste'); ul.textContent = '';
    for (const g of liste) {
      const f = g.fiche, row = document.createElement('div');
      row.className = 'geste';
      row.appendChild(logo(f.site, 'petit'));
      const t = document.createElement('div'); t.className = 'geste-texte';
      const a = document.createElement('div'); a.className = 'geste-titre';
      const nom = document.createElement('span'); nom.textContent = NOMS[f.site];
      const e = document.createElement('span'); e.className = 'etiquette ' + (g.envoye ? 'ok' : 'afaire'); e.textContent = g.envoye ? 'Dans VRM' : 'À ranger';
      a.append(nom, e);
      const b = document.createElement('div'); b.className = 'geste-sous'; b.textContent = gestes(nbGestes(f)) + ' · ' + date(f.appris);
      t.append(a, b); row.appendChild(t);
      const dl = document.createElement('button'); dl.type = 'button'; dl.className = 'icone'; dl.title = 'Télécharger'; dl.setAttribute('aria-label', 'Télécharger ce geste'); dl.innerHTML = ICONE_TELECHARGER;
      dl.addEventListener('click', () => telecharger(f));
      const ou = document.createElement('button'); ou.type = 'button'; ou.className = 'icone'; ou.title = 'Oublier'; ou.setAttribute('aria-label', 'Oublier ce geste'); ou.innerHTML = ICONE_OUBLIER;
      ou.addEventListener('click', async () => { if (confirm('Oublier ce geste appris ? (S’il est déjà dans VRM, il y reste.)')) { await envoyer({ type: 'supprimer', id: f.id }); rendre(); } });
      row.append(dl, ou);
      ul.appendChild(row);
    }
    ul.hidden = !liste.length;
    $('vide').hidden = !!liste.length;
    $('ranger').hidden = !liste.some((g) => !g.envoye);
  }

  for (const b of document.querySelectorAll('[data-site]')) b.addEventListener('click', async () => {
    const r = await envoyer({ type: 'commencer', site: b.getAttribute('data-site') });
    if (r && r.ok) window.close(); else rendre();
  });
  $('arreter').addEventListener('click', async () => { await envoyer({ type: 'arreter' }); rendre(); });
  $('termine').addEventListener('click', async () => { await envoyer({ type: 'oublierFin' }); rendre(); });
  $('ranger').addEventListener('click', () => envoyer({ type: 'envoyerVrm' }));
  $('fin-ouvrir').addEventListener('click', () => envoyer({ type: 'envoyerVrm' }));
  try { chrome.storage.onChanged.addListener((ch, z) => { if (z === 'local' && (ch.apprentieDrapeau || ch.apprentieGestes)) rendre(); }); } catch (_) {}
  rendre();
})();
