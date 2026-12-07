// Clock
(function(root){
'use strict';
const MIN=60000, OFFSET=8*60*MIN, KEY='demoClock';
const realNow=()=>Date.now();
const pad=n=>String(n).padStart(2,'0');
const valid=t=>Number.isFinite(t)&&Number.isFinite(new Date(t).getTime());
const blocked=new Set(['__proto__','constructor','prototype']);
const presets=Object.freeze([
 ['Weekday','2026-12-09','08:00'],['Saturday','2026-12-12','10:00'],
 ['Sunday','2026-12-13','10:00'],['Public holiday','2026-12-25','10:00'],
 ['Near closing','2026-12-09','17:30'],['After closing','2026-12-09','19:00']
].map(Object.freeze));
function parts(t){
 if(!valid(t)||!valid(t+OFFSET))throw new RangeError('Invalid timestamp');
 const d=new Date(t+OFFSET),date=`${String(d.getUTCFullYear()).padStart(4,'0')}-${pad(d.getUTCMonth()+1)}-${pad(d.getUTCDate())}`;
 return {date,time:`${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,seconds:d.getUTCSeconds(),weekday:d.getUTCDay()};
}
function parse(date,time){
 if(typeof date!=='string'||typeof time!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!/^\d{2}:\d{2}$/.test(time))throw new RangeError('Select a valid date and time.');
 const t=Date.parse(`${date}T${time}:00+08:00`);
 if(!valid(t)||parts(t).date!==date||parts(t).time!==time)throw new RangeError('Select a valid date and time.');
 return t;
}
function clean(c){
 return c&&c.mode==='demo'&&valid(c.anchor)&&valid(c.realAnchor)?{mode:'demo',anchor:c.anchor,realAnchor:c.realAnchor,running:c.running===true}:{mode:'live'};
}
function defaultState(){return {balance:15,activeSessions:[],transactions:[],passes:[],vehicles:['ABC 1234','DEF 5678'],profile:{name:'Demo user'},notifications:[]};}
function read(hash){
 try{const s=JSON.parse(decodeURIComponent(String(hash||'').replace(/^#/,'')));if(!s||typeof s!=='object'||Array.isArray(s))return {};return Object.fromEntries(Object.entries(s).filter(([k])=>!blocked.has(k)));}catch{return {};}
}
function create({state={},wallNow=realNow,onChange=()=>{}}={}){
 if(!state||typeof state!=='object'||Array.isArray(state))throw new TypeError('Expected shared state object');
 const get=()=>clean(state[KEY]);
 state[KEY]=get();
 function now(){const c=get();return c.mode==='live'?wallNow():c.anchor+(c.running?Math.max(0,wallNow()-c.realAnchor):0);}
 function write(c,reason){state[KEY]=clean(c);onChange(reason);return now();}
 function setTime(date,time,{running=false}={}){return write({mode:'demo',anchor:parse(date,time),realAnchor:wallNow(),running},'set-time');}
 function enable(){if(get().mode==='demo')return now();return write({mode:'demo',anchor:wallNow(),realAnchor:wallNow(),running:false},'enable');}
 function freeze(){if(get().mode!=='demo')return now();return write({mode:'demo',anchor:now(),realAnchor:wallNow(),running:false},'freeze');}
 function resume(){if(get().mode!=='demo')return now();return write({mode:'demo',anchor:now(),realAnchor:wallNow(),running:true},'resume');}
 function advance(minutes){if(get().mode!=='demo')throw new Error('Enable Presentation Mode first.');if(!Number.isFinite(minutes)||!valid(now()+minutes*MIN))throw new RangeError('Invalid time adjustment.');return write({mode:'demo',anchor:now()+minutes*MIN,realAnchor:wallNow(),running:get().running},'advance');}
 function live(){return write({mode:'live'},'live');}
 function resetData(){if(get().mode!=='demo')throw new Error('Enable Presentation Mode first.');const c=get();for(const k of Object.keys(state))delete state[k];Object.assign(state,defaultState(),{[KEY]:c});onChange('reset-data');return state;}
 function snapshot(){return {...get(),now:now()};}
 return Object.freeze({now,setTime,enable,freeze,resume,advance,live,resetData,snapshot,parts:()=>parts(now()),state});
}
function loadState(){const raw=read(root.location?.hash),s=Object.assign(defaultState(),raw);if(!Array.isArray(raw.activeSessions))s.activeSessions=raw.active?[raw.active]:[];delete s.active;return s;}
let bound=loadState();
let callback=()=>{};let panelRefresh=()=>{};
function save(){if(root.history&&root.location){const hash='#'+encodeURIComponent(JSON.stringify(bound));root.history.replaceState(null,'',hash);}return bound;}
function changed(reason){save();panelRefresh(true);callback(reason,bound);}
let controller=create({state:bound,onChange:changed});
function bind(state,{onChange=()=>{}}={}){
 // State
 if(!Object.hasOwn(state,KEY))state[KEY]=clean(read(root.location?.hash)[KEY]);
 bound=state;callback=onChange;controller=create({state:bound,onChange:changed});panelRefresh(true);return api;
}
function go(page,{replace=false}={}){
 if(typeof page!=='string'||!/^[-\w]+\.html$/.test(page))throw new Error('Expected a local HTML page');
 const url=page+'#'+encodeURIComponent(JSON.stringify(bound));
 if(root.location){if(replace)root.location.replace(url);else root.location.href=url;}return url;
}
function format(t=controller.now(),options={}){return new Intl.DateTimeFormat('en-MY',{dateStyle:'medium',timeStyle:'short',...options,timeZone:'Asia/Kuala_Lumpur'}).format(t);}
function mountPanel(){
 const doc=root.document;if(!doc?.body)throw new Error('Mount the controller after document.body is ready.');
 if(doc.getElementById('pp-demo-controller'))return;
 // Desktop controls
 const nav=root.navigator||{};
 const mobile=nav.userAgentData?.mobile===true||/Android|iPhone|iPad|iPod|Mobile|IEMobile|Opera Mini/i.test(nav.userAgent||'')||(/Mac/i.test(nav.platform||'')&&nav.maxTouchPoints>1);
 if(mobile)return;
 const compact=root.matchMedia?.('(max-width: 960px), (hover: none) and (pointer: coarse)');
 const host=doc.createElement('aside');host.id='pp-demo-controller';host.setAttribute('aria-label','Presentation controls outside app');
 const shadow=host.attachShadow({mode:'open'});
 shadow.innerHTML=`<style>
 :host{position:fixed;z-index:9999;top:16px;right:16px;width:252px;font:13px/1.45 system-ui,sans-serif;color:#171717;box-sizing:border-box;text-align:left;max-height:calc(100dvh - 32px);overflow:auto;box-shadow:0 5px 28px #0002;border-radius:12px;background:white;border:1px solid #ddd}
 :host([data-closed]){width:auto;overflow:visible}*{box-sizing:border-box}button,input{font:inherit}button{cursor:pointer;color:#171717;background:#fff;border:1px solid #ccc;border-radius:7px;padding:7px 8px;min-height:34px}button:hover{background:#fff6d6}button:focus-visible,input:focus-visible{outline:2px solid #946800;outline-offset:2px}button.primary{background:#ffce32;border-color:#c9a01c;font-weight:700}button.danger{color:#b42318;border-color:#e8b9b9}.header{display:flex;align-items:center;justify-content:space-between;gap:9px;padding:10px 12px}.header button{border:0;padding:4px;min-height:24px;background:transparent;font-weight:700}.body{padding:0 12px 12px}.badge{display:inline-block;border-radius:5px;padding:4px 7px;background:#eee;font-weight:700;font-size:11px}.badge.demo{background:#fff1b3;color:#705200}.time{background:#f5f5f5;border-radius:8px;padding:9px;margin:9px 0;font-weight:700;font-size:14px}.time small{display:block;color:#555;font-weight:400;font-size:11px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:6px 0}.three{grid-template-columns:repeat(3,1fr)}label{display:block;font-weight:600;margin:8px 0 3px}input{width:100%;padding:7px;border:1px solid #bbb;border-radius:6px;background:#fff;color:#171717}p{margin:7px 0;color:#555;font-size:11px}.full{width:100%;margin-top:6px}.error{color:#b42318}[hidden]{display:none!important}
 @media(max-width:960px), (hover:none) and (pointer:coarse){:host{display:none!important}}
 </style><div class="header"><strong>Presentation controls</strong><button id="toggle" aria-expanded="false" aria-controls="controls">Show</button></div><div id="controls" class="body" hidden><span id="mode" class="badge"></span><div class="time" id="display"></div><button id="enable" class="full primary">Enable Presentation Mode</button><div id="demo" hidden><form id="set"><label for="date">Malaysia date</label><input id="date" type="date" required><label for="time">Malaysia time</label><input id="time" type="time" required><button class="full primary" type="submit">Apply date and time</button></form><button id="run" class="full"></button><div class="grid three"><button data-add="15">+15 min</button><button data-add="30">+30 min</button><button data-add="60">+1 hr</button></div><label>Quick scenarios</label><div class="grid" id="presets"></div><button id="reset" class="full danger">Reset demo data</button><button id="live" class="full">Return to live time</button></div><p id="error" class="error" role="alert"></p></div>`;
 const $=id=>shadow.getElementById(id);host.setAttribute('data-closed','');
 function fit(){host.style.setProperty('display',compact?.matches?'none':'block','important');}
 fit();compact?.addEventListener?.('change',fit);doc.body.append(host);
 function refresh(sync=false){const s=controller.snapshot(),p=parts(s.now),demo=s.mode==='demo';$('mode').textContent=demo?'PRESENTATION MODE':'LIVE MODE';$('mode').classList.toggle('demo',demo);$('display').replaceChildren(doc.createTextNode(format(s.now)),Object.assign(doc.createElement('small'),{textContent:demo?(s.running?'Simulated clock running':'Simulated clock frozen'):'Actual Malaysian time'}));$('enable').hidden=demo;$('demo').hidden=!demo;$('run').textContent=s.running?'Freeze time':'Resume time';if(sync){$('date').value=p.date;$('time').value=p.time;}}
 function act(fn){try{$('error').textContent='';fn();}catch(e){$('error').textContent=e.message;}}
 $('toggle').onclick=()=>{const open=$('controls').hidden;$('controls').hidden=!open;host.toggleAttribute('data-closed',!open);$('toggle').textContent=open?'Hide':'Show';$('toggle').setAttribute('aria-expanded',String(open));if(open)refresh(true);};
 $('enable').onclick=()=>act(()=>controller.enable());$('run').onclick=()=>act(()=>controller.snapshot().running?controller.freeze():controller.resume());$('live').onclick=()=>act(()=>controller.live());
 $('set').onsubmit=e=>{e.preventDefault();act(()=>controller.setTime($('date').value,$('time').value));};
 shadow.querySelectorAll('[data-add]').forEach(b=>b.onclick=()=>act(()=>controller.advance(Number(b.dataset.add))));
 presets.forEach(([name,date,time])=>{const b=doc.createElement('button');b.textContent=name;b.onclick=()=>act(()=>controller.setTime(date,time));$('presets').append(b);});
 $('reset').onclick=()=>act(()=>{if(root.confirm('Reset all demo transactions, passes, active parking, wallet and profile? The simulated time will be kept.'))controller.resetData();});
 panelRefresh=refresh;refresh(true);root.setInterval(()=>refresh(false),1000);
}
const api=Object.freeze({version:'2.0.2',timezone:'Asia/Kuala_Lumpur',presets,create,parse,parts,format,defaultState,loadState,bind,save,go,mountPanel,now:()=>controller.now(),snapshot:()=>controller.snapshot(),enable:()=>controller.enable(),setTime:(...a)=>controller.setTime(...a),freeze:()=>controller.freeze(),resume:()=>controller.resume(),advance:m=>controller.advance(m),live:()=>controller.live(),resetData:()=>controller.resetData()});
root.DemoClock=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
