const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('cancelDownload',()=>ipcRenderer.send('cancel-update'))
ipcRenderer.on('update-progress',(_,n,total)=>{
 const bar=document.querySelector('progress')
 bar.value=n/total
 document.querySelector('p').textContent=n===total?'正在校验安装包…':Math.floor(100*n/total)+'%　'+(n/1e6).toFixed(1)+' / '+(total/1e6).toFixed(1)+' MB'
})
