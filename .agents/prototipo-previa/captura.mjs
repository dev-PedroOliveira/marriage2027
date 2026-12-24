import {spawn} from "node:child_process";import fs from "node:fs";
const S=process.argv[2],[name,w,h,port]=[process.argv[3],+process.argv[4],+process.argv[5],process.argv[6]];
const p=spawn("C:/Program Files/Google/Chrome/Application/chrome.exe",["--headless=new","--remote-debugging-port="+port,"--user-data-dir="+S+"/prof-"+name,"--no-first-run","about:blank"],{stdio:"ignore"});
const sleep=t=>new Promise(r=>setTimeout(r,t));
setTimeout(()=>{console.log("timeout");p.kill();process.exit(1)},55000);
let t;for(let i=0;i<40&&!t;i++){await sleep(250);try{t=(await(await fetch(`http://127.0.0.1:${port}/json`)).json()).find(x=>x.type==="page")}catch{}}
const ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0;const pend={},errs=[];
ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.id)pend[m.id]?.(m.result??m.error);
if(m.method==="Runtime.exceptionThrown")errs.push(m.params.exceptionDetails.text);
if(m.method==="Runtime.consoleAPICalled"&&m.params.type==="error")errs.push(JSON.stringify(m.params.args.map(a=>a.value??a.description)).slice(0,300));
if(m.method==="Network.responseReceived"&&m.params.response.status>=400)errs.push(m.params.response.status+" "+m.params.response.url)};
const c=(method,params={})=>new Promise(r=>{pend[++id]=r;ws.send(JSON.stringify({id,method,params}))});
const ev=async x=>(await c("Runtime.evaluate",{expression:x,awaitPromise:true,returnByValue:true})).result?.value;
const shot=async n=>fs.writeFileSync(`${S}/${name}-${n}.png`,Buffer.from((await c("Page.captureScreenshot",{format:"png"})).data,"base64"));
await c("Page.enable");await c("Runtime.enable");await c("Network.enable");

const H=+h;await c("Emulation.setDeviceMetricsOverride",{width:1200,height:H,deviceScaleFactor:2,mobile:false});
await c("Page.addScriptToEvaluateOnNewDocument",{source:"localStorage.setItem('noiva2026-unlocked-v1','true')"});
await c("Page.navigate",{url:process.argv[7]});await sleep(1500);
await ev(`(()=>{const s=document.createElement('style');s.textContent="header,[class*=ceu],[class*=dissolve],[class*=seta],[class*=petals]{visibility:hidden!important} #og{position:fixed;z-index:99;left:0;top:0;width:1200px;height:630px;overflow:hidden} ::-webkit-scrollbar{display:none}";document.head.append(s)})()`);
await sleep(5500);await ev(fs.readFileSync(S+"/og/pagina.js","utf8"));
const F={a:{src:"/media/galeria/foto-007.webp",x:.725,y:.36,r:.29},b:{src:"/media/galeria/foto-021.webp",x:.575,y:.475,r:.335},c:{src:"/media/galeria/foto-024.webp",x:.467,y:.335,r:.42},d:{src:"/media/galeria/foto-071.webp",x:.53,y:.385,r:.19}};
for(const [q,f] of [["foto","b"],["campo",""],["carta",""]]){const r=await c("Runtime.evaluate",{expression:"montar('"+q+"',"+JSON.stringify(F[f]??null)+")",awaitPromise:true,returnByValue:true});if(r.exceptionDetails)console.log(q,JSON.stringify(r.exceptionDetails).slice(0,300));
fs.writeFileSync(S+"/og/"+q+f+".png",Buffer.from((await c("Page.captureScreenshot",{format:"png",clip:{x:0,y:0,width:1200,height:630,scale:1}})).data,"base64"))}
console.log("erros",errs);await c("Browser.close");await sleep(300);process.exit(0);
