(function(root){
'use strict';
const MIN=60000, DAY=86400000, OFFSET=8*60*MIN;
const DAILY_PASS_SEN=400;
// Monthly rates
const MONTHLY_PASS_SEN=Object.freeze({'ipoh':8500,'taiping':6000,'manjung':6000,'teluk-intan':6300,'kuala-kangsar':9000,'kampar':4800,'gerik':6000,'kerian':6000,'batu-gajah':6000,'perak-tengah':6000,'tanjong-malim':6000,'tapah':6000,'selama':4500,'pengkalan-hulu':3000,'lenggong':3500});
const now=()=>typeof root.DemoClock?.now==='function'?root.DemoClock.now():Date.now();
const names=[
 'Majlis Bandaraya Ipoh','Majlis Perbandaran Taiping','Majlis Perbandaran Manjung',
 'Majlis Perbandaran Teluk Intan','Majlis Perbandaran Kuala Kangsar','Majlis Daerah Kampar',
 'Majlis Daerah Gerik','Majlis Daerah Kerian','Majlis Daerah Batu Gajah',
 'Majlis Daerah Perak Tengah','Majlis Daerah Tanjong Malim','Majlis Daerah Tapah',
 'Majlis Daerah Selama','Majlis Daerah Pengkalan Hulu','Majlis Daerah Lenggong'];
const codes=['MBI','MPT','MPM','MPTI','MPKK','MDKampar','MDGerik','MDKerian','MDBG','MDPT','MDTM','MDTapah','MDSelama','MDPH','MDLenggong'];
const ids=['ipoh','taiping','manjung','teluk-intan','kuala-kangsar','kampar','gerik','kerian','batu-gajah','perak-tengah','tanjong-malim','tapah','selama','pengkalan-hulu','lenggong'];
const schedule=(wd,sat,sun,ph)=>({weekday:wd,saturday:sat,sunday:sun,holiday:ph});
const hours=(a,b)=>[a*60,b*60];
const std=schedule(hours(8,18),hours(8,18),null,null);
const demo={schedule:std,halfHourSen:30,dailySen:DAILY_PASS_SEN};
const councils=names.map((name,i)=>({id:ids[i],name,code:codes[i],zones:[]}));
function add(id,z){councils.find(c=>c.id===id).zones.push(z);}
const zone=(id,name,status,source,sched,halfHourSen,dailySen,monthlySen,extra={})=>({id,name,status,source,schedule:sched,halfHourSen,dailySen:DAILY_PASS_SEN,monthlySen,...extra});
add('ipoh',zone('general','General street parking','researched','Prior research: MBI parking FAQ and general operating hours; confirm posted signs.',std,30,400,null));
add('kerian',zone('parit-buntar','Parit Buntar','researched','Prior research: Majlis Daerah Kerian parking information.',std,30,400,6000));
add('kerian',zone('medan-pasar','Medan Pasar Pusat Bandar','partial','Prior research: Kerian council schedule; exact zone tariff/pass eligibility not confirmed.',schedule(hours(7,17),hours(7,17),null,null),null,null,null));
add('kerian',zone('ban-pecah','Ban Pecah, Kuala Kurau','notice','User-provided Park@Perak parking notice, effective 1 August 2026.',schedule(hours(8,19),hours(8,19),hours(8,19),hours(8,19)),30,400,null,{effectiveFrom:'2026-08-01'}));
add('kuala-kangsar',zone('chandan','Designated Chandan locations','partial','Prior research: council notice for three designated locations, effective 1 August 2026; RM0.60/hour and RM90/month. Half-hour charging not confirmed.',schedule(hours(8,18),hours(8,12),hours(8,12),hours(8,12)),null,null,9000,{hourlySen:60,effectiveFrom:'2026-08-01'}));
add('teluk-intan',zone('general','General street parking','secondary','Prior research: Setel published parking rules; not directly confirmed by MPTI.',schedule(hours(8,17),hours(8,13),null,null),30,400,null));
add('manjung',zone('note-a','Note A designated bays','historical','Prior research: 2019 amended parking order; verify current bay designation and notices.',schedule(hours(8,18),hours(8,18),hours(8,18),hours(8,18)),30,400,null));
add('manjung',zone('note-b','Note B designated bays','historical','Prior research: 2019 amended parking order; verify current bay designation and notices.',std,30,400,null));
for(const c of councils){
 if(!c.zones.length)c.zones.push(zone('demo','Demonstration zone','demo','No complete current council schedule verified.',null,null,null,null));
 else if(['kerian','manjung','kuala-kangsar'].includes(c.id))c.zones.push(zone('other','Other / unverified parking zone','demo','Other zones are not assumed to use the published zone rules.',null,null,null,null));
}
for(const c of councils)for(const z of c.zones)z.monthlySen=MONTHLY_PASS_SEN[c.id];
// Public holidays 2026
// https://mdbg.gov.my/index.php/en/informasi/hari-kelepasan-am-negeri-perak
// P.U. (B) 111/2026
const holidays2026={
 '01-01':"New Year's Day",'02-01':'Thaipusam','02-17':'Chinese New Year','02-18':'Chinese New Year (day 2)',
 '03-07':'Nuzul Al-Quran','03-20':'Additional Hari Raya holiday','03-21':'Hari Raya Aidilfitri','03-22':'Hari Raya Aidilfitri (day 2)',
 '05-01':'Labour Day','05-27':'Hari Raya Aidiladha','05-31':'Wesak Day','06-01':"Agong's Birthday",'06-17':'Awal Muharram',
 '08-25':'Maulidur Rasul','08-31':'National Day','09-16':'Malaysia Day','11-06':"Sultan of Perak's Birthday",'11-08':'Deepavali','12-25':'Christmas'};
const pad=n=>String(n).padStart(2,'0');
function localParts(t=now()){
 if(!Number.isFinite(t))throw new TypeError('Expected epoch milliseconds');
 const d=new Date(t+OFFSET);if(!Number.isFinite(d.getTime()))throw new RangeError('Invalid timestamp');
 const year=d.getUTCFullYear(),month=d.getUTCMonth()+1,day=d.getUTCDate();
 return {year,month,day,weekday:d.getUTCDay(),date:`${year}-${pad(month)}-${pad(day)}`,minute:d.getUTCHours()*60+d.getUTCMinutes()+d.getUTCSeconds()/60+d.getUTCMilliseconds()/MIN,midnight:Date.UTC(year,month-1,day)-OFFSET};
}
function at(date,minute=0){
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(minute)||minute<0||minute>1440)throw new RangeError('Invalid local date or minute');
 const t=Date.parse(date+'T00:00:00+08:00');if(!Number.isFinite(t)||localParts(t).date!==date)throw new RangeError('Invalid local date');return t+minute*MIN;
}
const holidayMap=Object.fromEntries(Object.entries(holidays2026).map(([k,v])=>['2026-'+k,v]));
for(const [date,name] of Object.entries(holidayMap)){
 let t=at(date);if(localParts(t).weekday!==0)continue;
 do{t+=DAY;}while(holidayMap[localParts(t).date]||localParts(t).weekday===0);
 holidayMap[localParts(t).date]='Replacement: '+name;
}
function holiday(t=now()){
 const p=localParts(t);return {date:p.date,known:p.year===2026,isHoliday:p.year===2026?Object.hasOwn(holidayMap,p.date):null,name:holidayMap[p.date]||null};
}
const norm=s=>String(s||'').trim().toLowerCase().replace(/\s*\([^)]*\)\s*$/,'');
function getCouncil(input){return councils.find(c=>[c.id,c.name,c.code].some(v=>norm(v)===norm(input)))||null;}
function getZone(council,zoneId){const c=getCouncil(council);if(!c)return null;return zoneId?c.zones.find(z=>z.id===zoneId||norm(z.name)===norm(zoneId))||null:c.zones.length===1?c.zones[0]:null;}
function getRules(council,zoneId,options={}){
 const c=getCouncil(council),z=getZone(council,zoneId),allowDemo=options.allowDemo===true;
 if(!c||!z)return {ok:false,reason:c?'select-zone':'unknown-council'};
 const isDemo=z.status==='demo',canUse=allowDemo||['researched','notice','partial'].includes(z.status);
 if(!canUse)return {ok:false,reason:'unverified-rules',council:c.name,zone:z.id,status:z.status,source:z.source};
 const useDemo=(v,fallback)=>v==null&&allowDemo?fallback:v;
 const r={ok:true,council:c.name,councilId:c.id,zone:z.id,zoneName:z.name,status:z.status,source:z.source,effectiveFrom:z.effectiveFrom||null,schedule:useDemo(z.schedule,demo.schedule),halfHourSen:useDemo(z.halfHourSen,demo.halfHourSen),dailySen:DAILY_PASS_SEN,monthlySen:MONTHLY_PASS_SEN[c.id],hourlySen:z.hourlySen??null};
 r.demoFields=['schedule','halfHourSen','dailySen','monthlySen'].filter(k=>z[k]==null&&r[k]!=null);
 r.fieldIsDemo=Object.fromEntries(['schedule','halfHourSen','dailySen','monthlySen'].map(k=>[k,!['dailySen','monthlySen'].includes(k)&&(r.demoFields.includes(k)||['demo','secondary','historical'].includes(z.status))]));
 r.dailyRateSource='User-reported Park@Perak app rate';
 r.monthlyRateSource='User-reported Park@Perak app rate';
 r.isDemo=isDemo||r.demoFields.length>0||['secondary','historical'].includes(z.status);
 r.warning=r.isDemo?'Prototype / unverified data. Confirm actual posted council rules; illustrative values are not official.':'Research-based prototype data. Confirm current signs and pass conditions.';
 return r;
}
function windowFor(council,zoneId,t=now(),options={}){
 const r=getRules(council,zoneId,options),p=localParts(t),h=holiday(t);
 if(!r.ok)return {...r,date:p.date};
 if(r.effectiveFrom&&p.date<r.effectiveFrom)return {...r,ok:false,reason:'before-effective-date',date:p.date};
 if(!r.schedule)return {...r,ok:false,reason:'unknown-schedule',date:p.date};
 const regular=p.weekday===0?'sunday':p.weekday===6?'saturday':'weekday';
 const same=JSON.stringify(r.schedule[regular])===JSON.stringify(r.schedule.holiday);
 if(!h.known&&!same&&options.allowDemo!==true)return {...r,ok:false,reason:'holiday-calendar-unavailable',date:p.date};
 const assumedHoliday=!h.known&&!same;
 const kind=h.isHoliday?'holiday':regular,slot=r.schedule[kind];
 const result={...r,date:p.date,dayType:kind,holiday:h,calendarAssumed:assumedHoliday};
 if(assumedHoliday){result.isDemo=true;result.warning='Holiday calendar unavailable for this year. Prototype assumes an ordinary day; verify before paying.';}
 if(slot===null)return {...result,freeDay:true,open:null,close:null,openMinute:null,closeMinute:null};
 return {...result,freeDay:false,open:p.midnight+slot[0]*MIN,close:p.midnight+slot[1]*MIN,openMinute:slot[0],closeMinute:slot[1]};
}
// Duration
function availability(council,zoneId,t=now(),options={}){
 const w=windowFor(council,zoneId,t,options);if(!w.ok)return {...w,canPay:false,allowedMinutes:[]};
 if(w.freeDay||t>=w.close)return {...w,canPay:false,reason:w.freeDay?'free-day':'after-hours',maxMinutes:0,allowedMinutes:[]};
 if(t<w.open)return {...w,canPay:false,reason:'before-hours',nextChargeableAt:w.open,maxMinutes:0,allowedMinutes:[]};
 if(w.halfHourSen==null)return {...w,canPay:false,reason:'unknown-billing-increment',allowedMinutes:[]};
 const remaining=(w.close-t)/MIN,allowedMinutes=[];
 for(let m=30;m<=remaining;m+=30)allowedMinutes.push(m);
 if(remaining>0&&remaining%30!==0)allowedMinutes.push(remaining);
 return {...w,canPay:true,maxMinutes:remaining,allowedMinutes};
}
function quote(council,zoneId,start=now(),minutes,options={}){
 if(!Number.isFinite(minutes)||minutes<=0)throw new RangeError('Duration must be positive minutes');
 const a=availability(council,zoneId,start,options);
 if(!a.ok)return {...a,amount:null};
 if(!a.canPay)return {...a,amount:['free-day','after-hours','before-hours'].includes(a.reason)?0:null,chargedMinutes:0};
 const end=Math.min(a.close,start+minutes*MIN),chargedMinutes=(end-start)/MIN;
 // Half-hour blocks
 const blocks=Math.ceil(chargedMinutes/30-1e-9),amountSen=blocks*a.halfHourSen;
 const saving=a.dailySen!=null?amountSen-a.dailySen:0;
 return {...a,start,end,requestedMinutes:minutes,chargedMinutes,excludedMinutes:Math.max(0,minutes-chargedMinutes),blocks,amountSen,amount:amountSen/100,rate:a.halfHourSen*2/100,rounding:'prototype: started 30-minute block',recommendDaily:saving>0,dailySavings:Math.max(0,saving)/100};
}
function quoteNow(council,zoneId,minutes,options={}){return quote(council,zoneId,now(),minutes,options);}
function extensionQuote(session,minutes,options={}){
 if(!session||!Number.isFinite(session.end)||session.end<=(options.now??now()))return {ok:false,canPay:false,reason:'expired-session',amount:null};
 // Closing time
 if(!Number.isFinite(session.start))return {ok:false,canPay:false,reason:'missing-session-start',amount:null};
 const w=windowFor(session.council,session.zone,session.start,options);
 if(!w.ok)return {...w,canPay:false,amount:null};
 if(w.freeDay||session.end>=w.close)return {...w,canPay:false,reason:'closing-limit',amount:0,allowedMinutes:[],maxMinutes:0};
 return quote(session.council,session.zone,session.end,minutes,options);
}
function coveringPass(passes,{vehicle,council,zone,start=now(),end=start+1}={}){
 const c=getCouncil(council),z=getZone(council,zone);if(!c||!z||!vehicle)return null;
 const plate=v=>String(v||'').toUpperCase().replace(/\s+/g,'');
 return (Array.isArray(passes)?passes:[]).find(p=>p&&['daily','monthly'].includes(p.type)&&p.status==='Successful'&&plate(p.vehicle)===plate(vehicle)&&getCouncil(p.council)?.id===c.id&&getZone(p.council,p.zone)?.id===z.id&&Number.isFinite(p.start)&&Number.isFinite(p.end)&&p.start<=start&&p.end>=end)||null;
}
function passPrice(council,zoneId,type,options={}){
 if(type==='monthly'){
  const c=getCouncil(council),z=getZone(council,zoneId)||(!zoneId?c?.zones[0]:null);
  if(!c||!z)return {ok:false,reason:c?'unknown-zone':'unknown-council',amount:null};
  const sen=MONTHLY_PASS_SEN[c.id];
  return {ok:true,type,council:c.name,councilId:c.id,zone:z.id,zoneName:z.name,monthlySen:sen,amountSen:sen,amount:sen/100,fieldIsDemo:{monthlySen:false},monthlyRateSource:'User-reported Park@Perak app rate'};
 }
 const r=getRules(council,zoneId,options);if(!r.ok)return r;
 if(!['daily','monthly'].includes(type))return {...r,ok:false,reason:'invalid-pass-type'};
 if(r.effectiveFrom&&localParts(options.now??now()).date<r.effectiveFrom)return {...r,ok:false,reason:'before-effective-date',amount:null};
 const sen=type==='daily'?r.dailySen:r.monthlySen;
 return {...r,ok:sen!=null,reason:sen==null?'unverified-pass-price':null,type,amount:sen==null?null:sen/100,amountSen:sen};
}
// Sessions
const plateKey=v=>String(v||'').toUpperCase().replace(/\s+/g,'');
const samePlate=(a,b)=>!!plateKey(a)&&plateKey(a)===plateKey(b);
function sessions(state){return Array.isArray(state.activeSessions)?state.activeSessions:state.active?[state.active]:[];}
function liveSessions(state,t=now()){return sessions(state).filter(a=>a&&a.start<=t&&a.end>t);}
function sessionFor(state,vehicle,t=now()){return liveSessions(state,t).find(a=>samePlate(a.vehicle,vehicle))||null;}
function sessionById(state,id){return id?sessions(state).find(a=>a.id===id)||null:null;}
function selectedSession(state,t=now()){const id=state.extensionDraft?.sessionId;return id?sessionById(state,id):liveSessions(state,t).length===1?liveSessions(state,t)[0]:null;}
function addSession(state,session){state.activeSessions=sessions(state).filter(a=>a.id!==session.id);state.activeSessions.unshift(session);delete state.active;return session;}
function overlapSession(state,vehicle,council,start,end,t=now()){const c=getCouncil(council);return sessions(state).find(a=>samePlate(a.vehicle,vehicle)&&getCouncil(a.councilId||a.council)?.id===c?.id&&a.start<end&&a.end>Math.max(t,start))||null;}
function pendingFor(state,vehicle){return (state.transactions||[]).find(t=>t.status==='Pending'&&samePlate(t.vehicle,vehicle))||null;}
function selectPending(state,vehicle){const t=vehicle?pendingFor(state,vehicle):(state.transactions||[]).find(t=>t.status==='Pending');if(t)state.paymentTransactionId=t.id;return t;}
function deepFreeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(deepFreeze);Object.freeze(o);}return o;}
const api=Object.freeze({version:'2.0.2',dailyPassSen:DAILY_PASS_SEN,timezone:'Asia/Kuala_Lumpur',councils:deepFreeze(councils),holidays:deepFreeze(holidayMap),calendarYears:Object.freeze([2026]),now,localParts,at,holiday,getCouncil,getZone,getRules,windowFor,availability,quote,quoteNow,extensionQuote,coveringPass,passPrice,sessions,liveSessions,sessionFor,sessionById,selectedSession,addSession,overlapSession,pendingFor,selectPending,samePlate});
if(typeof module==='object'&&module.exports)module.exports=api;
root.ParkingRules=api;
})(typeof globalThis!=='undefined'?globalThis:this);
