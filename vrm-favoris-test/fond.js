// VRM Favoris Test — le fond. Un clic sur l'icône ouvre le panneau dans un onglet. Il range aussi les événements du mode
// « Enregistrer mes gestes » (SEULEMENT pendant un enregistrement démarré par son clic). Rien ne part sur le réseau.
chrome.action.onClicked.addListener(() => { chrome.tabs.create({ url: chrome.runtime.getURL('panneau.html') }); });
let file = Promise.resolve();
chrome.runtime.onMessage.addListener((m) => {
  if (!m || m.vrmRec !== 'evenement' || !m.e) return;
  file = file.then(async () => {
    const { vrmRecActif, vrmRecJournal } = await chrome.storage.local.get(['vrmRecActif', 'vrmRecJournal']);
    if (!vrmRecActif) return;
    const j = Array.isArray(vrmRecJournal) ? vrmRecJournal : [];
    if (j.length >= 3000) return;
    j.push(m.e);
    await chrome.storage.local.set({ vrmRecJournal: j });
  }).catch(() => {});
});
