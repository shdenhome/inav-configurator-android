const fs=require('node:fs'),cp=require('node:child_process');
const mac='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const exists=fs.existsSync;fs.existsSync=p=>p===mac||exists(p);
const spawn=cp.spawnSync;cp.spawnSync=(file,args=[],options)=>{
 if(file===mac||file==='/usr/bin/chromium'||file===process.env.CHROME_BIN)return spawn(process.execPath,[require('node:path').join(__dirname,'browser-fork-worker.cjs'),JSON.stringify(args)],{...options,env:{...process.env,NODE_OPTIONS:''}});
 return spawn(file,args,options);
};
require('node:module').syncBuiltinESMExports();
