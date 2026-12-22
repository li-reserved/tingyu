// Publisher only. Never bundle the private key or copy it to the repository.
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto')
const dir=path.join(require('node:os').homedir(),'Library','Application Support','TingyuRelease')
const file=path.join(dir,'update-ed25519.pem')
if(process.argv[2]==='--init'){
 fs.mkdirSync(dir,{recursive:true,mode:0o700})
 const {privateKey}=crypto.generateKeyPairSync('ed25519')
 fs.writeFileSync(file,privateKey.export({type:'pkcs8',format:'pem'}),{flag:'wx',mode:0o600})
}
if(fs.statSync(file).mode&0o077)throw Error('Private key must be readable only by its owner')
const key=crypto.createPrivateKey(fs.readFileSync(file))
const pub=crypto.createPublicKey(key).export({type:'spki',format:'der'}).subarray(-32).toString('base64')
if(process.argv[2]==='--init'){console.log(pub);process.exit(0)}
if(pub!==require('./updates.cjs').updateKey)throw Error('Unexpected release key')
const v=require('./package.json').version
for(const suffix of ['macOS-Universal.dmg','Windows-x64-Setup.exe']){
 const name='Tingyu-'+v+'-'+suffix
 const bytes=fs.readFileSync(name)
 const digest=crypto.createHash('sha256').update(bytes).digest('hex')
 const text=['tingyu-update-v1',name,bytes.length,digest].join('\n')
 const sig=crypto.sign(null,Buffer.from(text),key).toString('base64')
 console.log('<!-- tingyu-ed25519:'+name+':'+sig+' -->')
}
