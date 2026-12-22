const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('webkit',{messageHandlers:{app:{
 postMessage:({cmd,value})=>ipcRenderer.send('panel',cmd,value)
}}})
