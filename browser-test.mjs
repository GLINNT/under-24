// Clicks through the real page like a person. node browser-test.mjs <empty folder>
import {spawn} from "node:child_process";import fs from "node:fs";import http from "node:http";import assert from "node:assert";
const T=process.argv[2],R=new URL(".",import.meta.url).pathname,M={html:"text/html",css:"text/css",js:"text/javascript",json:"application/json",ttf:"font/ttf",png:"image/png"};
const srv=http.createServer((q,r)=>{const p=q.url.split("?")[0],f=R+(p=="/"?"index.html":p.slice(1));if(p.includes("..")||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{"content-type":M[f.split(".").pop()]||"text/plain"});r.end(fs.readFileSync(f))}).listen(0,"127.0.0.1");await new Promise(r=>srv.once("listening",r));
const c=spawn(process.env.HOME+"/.local/opt/chrome-testing/chrome",["--headless=new","--remote-debugging-port=9391","--user-data-dir="+T+"/prof","about:blank"],{stdio:"ignore",env:{...process.env,TZ:"America/Toronto"}});
const sl=m=>new Promise(r=>setTimeout(r,m));let ws;for(let i=0;i<50&&!ws;i++){await sl(200);try{ws=(await(await fetch("http://127.0.0.1:9391/json")).json()).find(x=>x.type=="page")?.webSocketDebuggerUrl}catch{}}
const s=new WebSocket(ws);await new Promise(r=>s.onopen=r);let id=0;const w={},errs=[];s.onmessage=e=>{const m=JSON.parse(e.data);if(m.method=="Runtime.exceptionThrown")errs.push(m.params.exceptionDetails.exception?.description);if(m.method=="Page.javascriptDialogOpening")q("Page.handleJavaScriptDialog",{accept:true});w[m.id]?.(m.result)};
const q=(method,params={})=>new Promise(r=>{w[++id]=r;s.send(JSON.stringify({id,method,params}))}),ev=async x=>{const r=await q("Runtime.evaluate",{expression:x,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||x);return r.result.value};
const shot=async(n,full)=>{const r=await q("Page.captureScreenshot",{format:"png",captureBeyondViewport:!!full});fs.writeFileSync(`${T}/${n}.png`,Buffer.from(r.data,"base64"))};
await q("Page.enable");await q("Runtime.enable");await q("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
const open=async()=>{await q("Page.navigate",{url:`http://127.0.0.1:${srv.address().port}/`});await sl(700)};let n=0;const ok=(a,b,m)=>{assert.deepStrictEqual(a,b,m);n++};
try{
 await open();const t=i=>ev(`document.getElementById("${i}").textContent`),set=(i,v)=>ev(`{const e=document.getElementById("${i}");e.value=${JSON.stringify(v)};e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}))}`),send=f=>ev(`document.getElementById("${f}").requestSubmit()`);
 const shift=async(d,a,b,u=0,job)=>{if(job)await ev(`{const e=document.getElementById("job");e.value=[...e.options].find(o=>o.textContent=="${job}").value}`);await set("date",d);await set("start",a);await set("end",b);await set("unpaid",u)};
 ok(await t("big"),"24 h left","empty start");await shot("1-empty",true);
 await set("jobName","Shop & <b>Co</b>");await send("addJob");ok(await ev(`document.querySelector("#jobs b")===null`),true,"names can't add page code");
 await set("jobName","Campus library");await set("jobKind","on");await send("addJob");
 await shift("2027-01-11","09:00","17:30",30,"Shop & <b>Co</b>");ok(await t("preview"),"8 h. You'd have 16 h left that week.");await send("add");ok([await t("big"),await t("preview"),await ev(`document.getElementById("date").value`)],["16 h left","Saved Mon, Jan 11.","2027-01-12"]);
 await shift("2027-01-12","09:00","17:00",0,"Campus library");await send("add");ok(await t("big"),"16 h left","on campus doesn't count");
 await shift("2027-01-13","17:00","23:30",0,"Shop & <b>Co</b>");await send("add");ok(await t("big"),"9 h 30 min left");await sl(500);await ev("scrollTo(0,0)");await shot("2-week",true);
 await shift("2027-01-13","20:00","23:00");ok(await t("preview"),"3 h. This overlaps a shift you already saved.");await send("add");ok(await t("big"),"9 h 30 min left","overlap not saved");
 await shift("2027-01-16","22:00","08:00");ok(await t("preview"),"10 h, ending the next day. This puts you 30 min over that week.");await shot("3-warning");await send("add");ok(await t("big"),"30 min over");await sl(500);await shot("4-over");
 await open();ok(await ev(`JSON.parse(localStorage.under24).shifts.length`),4,"still there after closing");
 await ev(`{data.shifts=data.shifts.filter(s=>s.date!="2027-01-16");from="2027-01-11";store()}`);await ev(`document.getElementById("next").click()`);ok(await ev(`document.getElementById("copy").hidden`),false);await ev(`document.getElementById("copy").click()`);ok(await t("big"),"9 h 30 min left","copied week");
 await set("bf","2027-01-24");await set("bt","2027-01-18");await send("addBreak");ok([await t("big"),await t("note")],["No limit","School break all week."],"break, dates given backwards");
 await ev(`document.getElementById("jobs").querySelector("button").click()`);ok(await ev(`data.shifts.length`),2,"removing a job removes its shifts");
 for(const x of [390,320,1280]){await q("Emulation.setDeviceMetricsOverride",{width:x,height:844,deviceScaleFactor:1,mobile:x<500});ok(await ev("document.documentElement.scrollWidth<=innerWidth"),true,"no sideways scroll at "+x)}
 await ev("scrollTo(0,0)");await shot("5-desktop");
 const axe=process.env.HOME+"/accessibility-report/axe.min.js";if(fs.existsSync(axe)){await ev(fs.readFileSync(axe,"utf8")+";0");const v=await ev(`axe.run().then(r=>r.violations.map(v=>v.id+": "+v.nodes.map(n=>n.target).join(" ")))`);ok(v,[],"accessibility")}
 await ev(`{localStorage.clear();data=blank();data.jobs=[{id:"p",name:"Co-op",kind:"placement"}];data.shifts=[{id:"q",date:"2027-01-11",start:"09:00",end:"17:00",unpaid:0,job:"p"}];from="2027-01-11";store()}`);await open();
 ok([await ev(`data.shifts.length`),await ev(`from="2027-01-11",draw(),document.getElementById("big").textContent`)],[1,"24 h left"],"placement is kept and not counted");
 await ev(`{localStorage.clear();data=blank();data.jobs=[{id:"a",name:"Shop",kind:"off"}];data.breaks=[{from:"2026-12-23",to:"2027-01-03"}];data.shifts=[["2027-01-06","17:00","22:00"],["2027-01-07","17:00","22:00"],["2027-01-09","09:00","15:00"],["2027-01-10","09:00","15:00"]].map((x,i)=>({id:"s"+i,job:"a",date:x[0],start:x[1],end:x[2],unpaid:0}));from="2027-01-04";store()}`);
 await shift("2027-01-02","09:00","17:00");ok([await t("preview"),await ev(`document.getElementById("preview").className`)],["8 h. It's in a school break, so it isn't counted.","full"],"break shift");
 await shift("2027-01-03","22:00","06:00");ok([await t("preview"),await ev(`document.getElementById("preview").className`)],["8 h, ending the next day. This puts you 4 h over the next week, from Mon, Jan 4.","full bad"],"warns about the week after");await ev(`document.getElementById("preview").scrollIntoView({block:"center"})`);await shot("7-next-week");
 await ev(`data.shifts=data.shifts.slice(0,2);draw()`);await shift("2027-01-10","22:00","06:00");ok(await t("preview"),"8 h, ending the next day. You'd have 12 h left that week, and 18 h the week after.","both weeks shown");await send("add");
 await ev(`document.getElementById("next").click()`);ok(await ev(`document.getElementById("copy").hidden`),false,"a Sunday night shift doesn't hide the copy button");await ev(`document.getElementById("copy").click()`);ok(await ev(`data.shifts.length`),6,"copied all three");
 const hid=()=>ev(`document.getElementById("iphone").hidden`);ok(await hid(),true,"no iPhone notice elsewhere");
 await q("Emulation.setUserAgentOverride",{userAgent:"Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 Version/18.5 Mobile/15E148 Safari/604.1",platform:"iPhone"});await q("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});await open();
 ok([await hid(),await ev(`document.getElementById("moved").hidden`)],[false,false],"iPhone notice, with the move tip once there are shifts");await shot("6-iphone");
 await q("Page.addScriptToEvaluateOnNewDocument",{source:"Object.defineProperty(navigator,'standalone',{value:true})"});await open();ok(await hid(),true,"gone on the Home Screen");
 ok(errs,[],"no errors");console.log(n,"browser checks passed");
}catch(e){console.log("FAILED after",n,e.message.slice(0,600));process.exitCode=1}finally{c.kill();srv.close();s.close()}
