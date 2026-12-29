// a única ponte entre a página e o app: cifrar e decifrar a chave da sincronização com o cofre do Windows
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('cofre', {
  cifrar: texto => ipcRenderer.invoke('cofre:cifrar', texto),
  decifrar: cifrado => ipcRenderer.invoke('cofre:decifrar', cifrado),
});
