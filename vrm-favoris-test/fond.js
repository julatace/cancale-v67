// Un clic sur l'icône ouvre le panneau dans un ONGLET (un popup se ferme dès qu'on clique ailleurs et couperait un envoi).
chrome.action.onClicked.addListener(() => { chrome.tabs.create({ url: chrome.runtime.getURL('panneau.html') }); });
