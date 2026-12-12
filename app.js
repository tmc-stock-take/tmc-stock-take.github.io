/* TMC Stock Take V1.3.56: cross-location tracker highlight matches ERP reconciliation selected row style. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const FIELDS = [
  ['part','料件編號 / Part No.',true], ['name','品名 / Description',true],
  ['spec','規格 / Specification',false], ['warehouse','倉庫編號 / Warehouse',true],
  ['location','儲位 / Location',true], ['lot','批號 / Lot No.',false],
  ['quantity','庫存數量 / Stock Quantity',true], ['unit','庫存單位 / Unit',false]
];
const ALIASES = {
 part:['料件編號','料件编号','物料編號','物料编号','料號','料号','料件號碼','partno','partnumber','materialno','materialnumber','itemno','itemnumber','sku'],
 name:['品名','物料名稱','物料名称','物品名稱','productname','description','materialdescription','itemdescription'],
 spec:['規格','规格','spec','specification','specifications'],
 warehouse:['倉庫編號','仓库编号','倉庫','仓库','warehouseno','warehousecode','warehouse','wh'],
 location:['儲位','储位','庫位','库位','location','storagelocation','binlocation','binno','bin'],
 lot:['批號','批号','批次','批次號','lotno','lotnumber','batch','batchno','batchnumber'],
 quantity:['庫存數量','库存数量','庫存數','庫存数','stockquantity','stockqty','quantity','qty','onhand','stockbalance','inventoryquantity','淨重','净重'],
 unit:['庫存單位','库存单位','單位','单位','unit','uom','baseunit']
};
const TOLERANCE=0.001;
let db=null, state={version:2,inventory:[],history:[],reportName:'',importedAt:'',nextId:1,activeLocation:null,pendingTracker:[],trackerHiddenKeys:[],trackerRecycleBin:[]};
let parsed=null, dataFile='', cameraStream=null, videoFrame=null, detector=null, lastScanText='', lastScanAt=0, scanLock=false, deferredInstall=null;
let invFilter='all';
let inventorySort={column:null,direction:1}, historySort={column:null,direction:1};
let selectedInventoryRowKey=null; // view-only: selected ERP row persists across render and sorting
let selectedHistoryRowKey=null; // view-only: selected scan persists across sorting and filtering
let selectedTrackerRowKey=null; // view-only: selected cross-location tracker row persists across filtering and rerendering
let pendingERPScan=null; // UI-only pending scan; not counted or sent to cloud until a row is selected
let loadPromise;
function normalizeHeader(s){return String(s??'').toLowerCase().normalize('NFKC').replace(/[\s\p{P}\p{S}_]/gu,'')}
function expandScientific(s){s=String(s??'').trim();let m=s.match(/^([+-]?)(\d+)(?:\.(\d+))?[eE]([+-]?\d+)$/);if(!m)return s;
  let sign=m[1],digits=m[2]+(m[3]||''),p=m[2].length+Number(m[4]);if(p>60||p< -20)return s;
  if(p<=0)return sign+'0.'+'0'.repeat(-p)+digits;
  if(p>=digits.length)return sign+digits+'0'.repeat(p-digits.length);
  return sign+digits.slice(0,p)+'.'+digits.slice(p);
}
function cleanCode(s){return expandScientific(String(s??'').trim().replace(/^="(\d+)"$/,'$1')).normalize('NFKC').trim().replace(/^['“”]+|['“”]+$/g,'').replace(/\s+/g,'').toUpperCase()}
function cleanLabel(s){return cleanCode(s).replace(/^(?:NO\.?|LABEL(?:NO\.?)?[:：]?)\s*/i,'').replace(/\D/g,'') || cleanCode(s)}
// A physical label may span several ACTUAL rack positions. Keep each distinct,
// use exact codes only (2A1 never implicitly matches 2A1-01), and never multiply its weight.
function parseActualLocations(raw){
 const src=Array.isArray(raw)?raw.join(','):String(raw??'');
 const chunks=src.split(/[,，;；\n\r]+/).map(cleanCode).filter(Boolean);
 const list=[...new Set(chunks)];
 if(list.length>20)throw Error('实际储位最多 20 个；如需更多，请分开记录并核对');
 if(list.some(x=>x.length>60||!/^[A-Z0-9_./-]+$/.test(x)))throw Error('实际储位格式不正确，请使用编号并以逗号或换行分隔');
 return list;
}
// A group can reference several actual warehouse codes; legacy single-code records remain readable.
function parseActualWarehouses(raw){
 const list=[...new Set((Array.isArray(raw)?raw.join(','):String(raw??'')).split(/[,，;；\n\r]+/).map(cleanCode).filter(Boolean))];
 if(list.length>20)throw Error('实际仓库最多 20 个');
 if(list.some(x=>x.length>60||!/^[A-Z0-9_./-]+$/.test(x)))throw Error('仓库编号格式不正确，请使用编号并以逗号或换行分隔');
 return list;
}
function savedWarehouses(pos){return parseActualWarehouses(pos?.warehouses?.length?pos.warehouses:pos?.warehouse||'')}
function warehouseText(whs){return whs.join(', ')}
function savedLocations(pos){return parseActualLocations(pos?.locations?.length?pos.locations:pos?.location||'')}
function locationText(locs){return locs.join(', ')}
// Optional manual shelf metadata, NOT an ERP warehouse/rack match key.
function manualNote(id){return String($(id)?.value??'').normalize('NFKC').trim().slice(0,60)}
function manualFields(){return {manualRacking:manualNote('manualRacking'),manualRow:manualNote('manualRow')}}
function savedManual(pos){return {manualRacking:String(pos?.manualRacking??''),manualRow:String(pos?.manualRow??'')}}
function sameManual(a,b){return a.manualRacking===b.manualRacking&&a.manualRow===b.manualRow}
function positionDescription(pos){return warehouseText(savedWarehouses(pos))+' / '+locationText(pos.locations)+(pos.manualRacking||pos.manualRow?' · Racking: '+(pos.manualRacking||'—')+' · Row: '+(pos.manualRow||'—')+' (备注)':'')}
function sameLocations(a,b){return a.length===b.length&&a.every(x=>b.includes(x))}

function cleanWeight(s){let n=Number(String(s??'').replace(/,/g,'').replace(/\s*kg\s*$/i,'').trim());return Number.isFinite(n)?Math.round(n*1000)/1000:NaN}
function round3(n){return Math.round((n+Number.EPSILON)*1000)/1000}
function keyOf(r){return [r.part,r.warehouse,r.location,r.lot].map(cleanCode).join('\u001f')}
function matches(a,b){return keyOf(a)===keyOf(b)}
function safe(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function displayNumber(n){return round3(n).toFixed(3)}
function now(){return new Date().toLocaleString('zh-MY',{hour12:false})}
function stamp(){const d=new Date();return d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'_'+String(d.getHours()).padStart(2,'0')+String(d.getMinutes()).padStart(2,'0')}
function msg(message){let el=$('toast');el.textContent=tr(message);el.style.display='block';clearTimeout(msg.t);msg.t=setTimeout(()=>el.style.display='none',3800)}
function notice(title,detail,level=''){const el=$('scanStatus');el.className='statusbox '+level;el.innerHTML='<strong>'+safe(tr(title))+'</strong>'+safe(tr(detail))}
function withConfirm(message){return window.confirm(tr(message))}
function tr(value){return window.StockTakeI18n?.translate(value)??String(value??'')}
async function openDb(){return new Promise(resolve=>{
 if(!('indexedDB'in window)){resolve(null);return}
 let request;try{request=indexedDB.open('tmc_stock_take_v1',1)}catch(e){resolve(null);return}
 request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('store'))request.result.createObjectStore('store')};
 request.onsuccess=()=>resolve(request.result);request.onerror=()=>resolve(null);
})}
async function readStore(){if(db)return new Promise(resolve=>{try{const req=db.transaction('store','readonly').objectStore('store').get('snapshot');req.onsuccess=()=>resolve(req.result??null);req.onerror=()=>resolve(null)}catch(e){resolve(null)}});
 try{return JSON.parse(localStorage.getItem('tmc_stock_take_snapshot'))}catch(e){return null}}
async function saveStore(){if(window.TMCCloud?.isActive()){window.TMCCloud.savePosition(state.activeLocation);return}
 let serialized=JSON.stringify(state);
 if(db){try{await new Promise((resolve,reject)=>{const tx=db.transaction('store','readwrite');tx.objectStore('store').put(state,'snapshot');tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error)});return}catch(e){msg('本机储存失败，请尽快导出 Excel / JSON 备份')}}
 try{localStorage.setItem('tmc_stock_take_snapshot',serialized)}catch(e){msg('浏览器容量不足，请导出数据备份')}
}
async function initialize(){db=await openDb();let restored=await readStore();if(restored&&Array.isArray(restored.inventory)&&Array.isArray(restored.history)){
 state={...state,...restored};state.nextId=Math.max(0,...state.history.map(x=>Number(x.id)||0))+1;
  if(!state.version||state.version<2){
   // V1.0 scans did not verify a physical location; preserve history but never misrepresent it as three-way MATCH.
   state.history=state.history.map(h=>h.status==='accepted'?{...h,status:'legacy',message:'V1.0 旧记录（没有实际位置），请到对应实际储位重新扫描；旧重量不计入 V1.1 三方已盘点数'}:h);
   state.version=2;state.activeLocation=null;await saveStore();
  }
 }state.trackerHiddenKeys=state.trackerHiddenKeys||trackerHiddenFromInventory(state.inventory);state.trackerRecycleBin=state.trackerRecycleBin||trackerRecycleFromInventory(state.inventory);restorePositionInputs();render();if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('./sw.js').catch(()=>{});
 await window.TMCCloud?.start();
}
function groupInventory(rows){let map=new Map(),count=0;
 for(const r of rows){let part=cleanCode(r.part),warehouse=cleanCode(r.warehouse),location=cleanCode(r.location),lot=cleanCode(r.lot);let qty=cleanWeight(r.quantity);
 if(!part||!String(r.name??'').trim()||!warehouse||!location||!Number.isFinite(qty)||qty<0)continue;
 const one={part,warehouse,location,lot,quantity:qty,name:String(r.name??'').trim(),spec:String(r.spec??'').trim(),unit:String(r.unit??'KG').trim()||'KG',lines:1};
 let k=keyOf(one);if(map.has(k)){let prev=map.get(k);prev.quantity=round3(prev.quantity+qty);prev.lines++;if(!prev.name)prev.name=one.name;if(!prev.spec)prev.spec=one.spec}else map.set(k,one);count++;
 }
 return {inventory:[...map.values()],importedLines:count};
}
function decodeCSV(content){let text=content.replace(/^\uFEFF/,'');let lines=[];let row=[],field='',quoted=false;for(let i=0;i<text.length;i++){
 let c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++}else quoted=!quoted}
 else if(!quoted&&(c===','||c==='\t'||c===';'||c==='\n'||c==='\r')){if(c===','||c==='\t'||c===';'){
  if(c!==decodeCSV.delimiter){field+=c;continue}
  row.push(field);field=''
 }else{row.push(field);field='';if(row.some(v=>String(v).trim()))lines.push(row);row=[];if(c==='\r'&&text[i+1]==='\n')i++}}
 else field+=c;
 }
 row.push(field);if(row.some(v=>String(v).trim()))lines.push(row);return lines;
}
function detectDelimiter(text){let first=text.split(/\r?\n/,5).slice(0,3);let score=d=>first.reduce((sum,s)=>sum+(s.match(new RegExp(d==='\t'?'\\t':d==='|'?'\\|':d===';'?';':',','g'))||[]).length,0);
 return [',','\t',';'].sort((a,b)=>score(b)-score(a))[0]}
async function readCsv(file){const buf=await file.arrayBuffer(),b=new Uint8Array(buf);let enc='utf-8';if(b[0]===0xff&&b[1]===0xfe)enc='utf-16le';else if(b[0]===0xfe&&b[1]===0xff)enc='utf-16be';
 let txt=new TextDecoder(enc).decode(b);if(enc==='utf-8'&&txt.includes('\uFFFD')){try{let alt=new TextDecoder('big5').decode(b);if((alt.match(/\uFFFD/g)||[]).length<(txt.match(/\uFFFD/g)||[]).length)txt=alt}catch(e){}}
 decodeCSV.delimiter=detectDelimiter(txt);return decodeCSV(txt);
}
async function readXlsx(file){if(!window.JSZip)throw Error('缺少 Excel 读取元件');const zip=await JSZip.loadAsync(await file.arrayBuffer());
 const getXml=async path=>{let entry=zip.file(path);if(!entry)throw Error('Excel 缺少 '+path);return new DOMParser().parseFromString(await entry.async('string'),'application/xml')};
 const byTag=(node,name)=>[...node.getElementsByTagName('*')].filter(n=>n.localName===name);
 const firstTag=(node,name)=>node.getElementsByTagNameNS('*',name)[0]||null;
 let wb=await getXml('xl/workbook.xml'),rels=await getXml('xl/_rels/workbook.xml.rels');
 let relMap=new Map(byTag(rels,'Relationship').map(e=>[e.getAttribute('Id'),e.getAttribute('Target')]));
 let shared=[];if(zip.file('xl/sharedStrings.xml')){let x=await getXml('xl/sharedStrings.xml');shared=byTag(x,'si').map(si=>byTag(si,'t').map(t=>t.textContent).join(''))}
 let sheetInfo=byTag(wb,'sheet').map(s=>({name:s.getAttribute('name'),target:relMap.get(s.getAttribute('r:id'))})).filter(s=>s.target);
 if(!sheetInfo.length)throw Error('找不到 Excel 工作表');
 let sheets=[];
 for(const s of sheetInfo){let target=s.target.replace(/^\//,'');let path=target.startsWith('xl/')?target:'xl/'+target.replace(/^(\.\.\/)+/,'');
  let xml=await getXml(path),rows=[];
  for(const r of byTag(xml,'row')){let one=[];
   for(const c of [...r.children].filter(n=>n.localName==='c')){let addr=c.getAttribute('r')||'',col=addr.match(/^[A-Za-z]+/),ix=0;
    if(!col)continue;for(const ch of col[0].toUpperCase())ix=ix*26+(ch.charCodeAt(0)-64);ix--;
    let type=c.getAttribute('t')||'',v=firstTag(c,'v'),val=v?v.textContent:'';
    if(type==='s')val=shared[Number(val)]??'';
    else if(type==='inlineStr'){let is=firstTag(c,'is');val=is?byTag(is,'t').map(t=>t.textContent).join(''):''}
    else if(type==='b')val=val==='1'?'TRUE':'FALSE';
    else if(type==='e')val='';
    one[ix]=String(val);
   }
   if(one.some(x=>x!=null&&String(x).trim()))rows.push(one.map(x=>x??''));
  }
  sheets.push({name:s.name,rows});
 }
 return sheets;
}
function headerQuality(row){let values=row.map(normalizeHeader),hits=0;for(let f of FIELDS){if(values.some(v=>(ALIASES[f[0]]||[]).some(a=>v===normalizeHeader(a))))hits++}return hits}
function candidateSheet(s){let best={score:-1,headerIndex:0};for(let i=0;i<Math.min(s.rows.length,50);i++){
 let score=headerQuality(s.rows[i]);if(score>best.score){best={score,headerIndex:i}}}
 return {...s,...best}
}
function autodetect(headers,field){let aliases=ALIASES[field]||[],h=headers.map(normalizeHeader),exact=h.findIndex(x=>aliases.some(a=>x===normalizeHeader(a)));if(exact>=0)return exact;
 let partial=h.findIndex(x=>x&&aliases.some(a=>x.startsWith(normalizeHeader(a))||normalizeHeader(a).startsWith(x)&&x.length>3));return partial;
}
function mappingHeaderDisplay(value){
 const raw=String(value??'').trim();
 if(!raw)return tr('(无标题)');
 const norm=normalizeHeader(raw);
 const englishByField={part:'Part No.',name:'Description',spec:'Specification',warehouse:'Warehouse',location:'Location',lot:'Lot No.',quantity:'Stock Quantity',unit:'Unit'};
 for(const [field] of FIELDS){
  const aliases=ALIASES[field]||[];
  if(aliases.some(a=>norm===normalizeHeader(a)))return englishByField[field]||raw;
 }
 return raw;
}
function mappingInfoText(s){
 const rows=Math.max(0,s.rows.length-s.headerIndex-1);
 return window.StockTakeI18n?.language==='en'
  ? `Sheet: ${s.name} · Header row ${s.headerIndex+1} · Total ${rows} data rows`
  : '工作表：'+s.name+' · 表头第 '+(s.headerIndex+1)+' 行 · 共 '+rows+' 行资料';
}
function mappingPreviewText(s){
 const preview=s.rows.slice(s.headerIndex+1,s.headerIndex+3).map(row=>row.slice(0,11).join(' | ')).join(' / ').slice(0,260);
 return (window.StockTakeI18n?.language==='en'?'Preview: ':'预览：')+preview;
}
function showMapping(){const s=parsed.current,headers=s.rows[s.headerIndex]||[],box=$('mappingFields');box.innerHTML='';
 for(let [key,title,required] of FIELDS){let wrap=document.createElement('div');wrap.className='map-row';let lab=document.createElement('label');lab.className='field-label';lab.textContent=title+(required?' *':'');let sel=document.createElement('select');sel.id='map_'+key;
 let defaultOpt=new Option(tr('— 不使用此栏 —'),'');sel.add(defaultOpt);
 headers.forEach((value,i)=>sel.add(new Option(String.fromCharCode(65+Math.min(25,i))+(i>25?'+'+i:'')+' · '+mappingHeaderDisplay(value),'c'+i)));
 let found=autodetect(headers,key);sel.value=found<0?'':'c'+found;wrap.append(lab,sel);box.append(wrap);
 }
 $('mappingInfo').textContent=mappingInfoText(s);
 $('mappingPreview').textContent=mappingPreviewText(s);
 $('mappingPanel').classList.add('show');
}
async function filePicked(file){if(!file)return;
 try{dataFile=file.name;let sheets;if(/\.xlsx$/i.test(file.name))sheets=await readXlsx(file);else if(/\.csv$/i.test(file.name)||/\.txt$/i.test(file.name))sheets=[{name:'CSV',rows:await readCsv(file)}];else throw Error(tr('请使用 .xlsx 或 .csv 文件'));
  let candidates=sheets.map(candidateSheet).sort((a,b)=>b.score-a.score||b.rows.length-a.rows.length);let found=candidates[0];
  if(!found||found.score<3)throw Error(tr('未辨识到 ERP 栏位。请检查报表标题是否包含料号、仓库、储位及库存数量'));
  parsed={sheets:candidates,current:found};showMapping();msg(tr('报表已读取，请确认栏位后导入'));
 }catch(e){console.error(e);msg(tr('读取失败：')+e.message);$('mappingPanel').classList.remove('show')}
}
async function confirmImport(){if(!parsed)return;
 let map={};for(let [key,title,required] of FIELDS){let v=$('map_'+key).value;if(required&&!v){msg('请指定必要栏位：'+title);return}map[key]=v?Number(v.slice(1)):-1}
 let source=parsed.current.rows.slice(parsed.current.headerIndex+1).map(row=>Object.fromEntries(FIELDS.map(([key])=>[key,map[key]>=0?row[map[key]]??'':''])));
 let result=groupInventory(source);
 if(!result.inventory.length){msg('未找到有效资料：请检查品名、料号、仓库、储位和数量。批号可以留空。');return}
 const ledger=resolvedTracker(),carry=ledger.length>0;
 let inventory=result.inventory;
 try{if(carry)inventory=carryInventoryIntoNewReport(inventory);if(carry||trackerHiddenKeys().length||trackerRecycleBin().length)inventory=inventoryWithTracker(inventory,ledger)}catch(e){msg(e.message);return}
 if(carry&&!withConfirm('新储位报表将与之前保留的未盘点库存合并；当前扫描记录将存入旧阶段（本机为备份历史，云端为旧批次）。请先导出 Excel／JSON 备份。确定继续？'))return;
 if(!carry&&state.inventory.length&&!window.TMCCloud?.isActive()&&!withConfirm('导入新 ERP 报表会清除目前盘点记录（'+state.history.length+' 笔）。建议先导出备份。是否继续？'))return;
 // Rows actually uploaded for the NEW area are counted in the five summary cards.
 // Previous pending rows stay available for cross-location matching, but only
 // appear in the separate PendingTracking summary.
 const prepared=(carry||trackerHiddenKeys().length||trackerRecycleBin().length)?inventoryWithTracker(inventory.map(r=>r.__currentStage===false?r:{...r,__currentStage:true}),ledger):inventory.map(r=>({...r,__currentStage:true}));
 if(window.TMCCloud?.isActive()){
  try{const ok=await window.TMCCloud.importInventory({inventory:prepared,reportName:dataFile,importedAt:now()});
   if(ok){parsed=null;$('mappingPanel').classList.remove('show');$('reportFile').value='';renderComparison(null);notice('云端 ERP 报表已导入','已同步到云端，可以从手机登录同一账号进行盘点。','good')}
  }catch(e){msg('云端导入失败：'+e.message)}return;
 }
 if(carry)state.archivedSessions=[...(state.archivedSessions||[]),{at:now(),reportName:state.reportName,inventory:state.inventory,history:state.history}];
 closeERPChoice();state.inventory=prepared;state.history=[];state.pendingTracker=carry?ledger:[];state.reportName=dataFile;state.importedAt=now();state.nextId=1;state.activeLocation=null;parsed=null;restorePositionInputs();renderComparison(null);
 $('mappingPanel').classList.remove('show');$('reportFile').value='';await saveStore();render();notice('成功导入 ERP 报表',`共读取 ${result.importedLines} 行，本阶段 ${result.inventory.length} 项库存；之前未盘点项目独立保留在跨储位追踪中。可以开始扫描标签。`,'good');
}
function parseScan(raw){let text=String(raw||'').trim();if(!text)throw Error('扫描内容为空');
 let items=text.split('|').map(x=>x.trim()).filter((x,i,a)=>!(i===a.length-1&&!x));
 if(items.length<6){let arr=text.split(/\r?\n|\t|;/).map(x=>x.trim()).filter(Boolean);if(arr.length>=6)items=arr}
 if(items.length<6){let obj={};const patterns={label:/(?:label|標籤號碼|标签号码|no\.?)[\s:：]*([0-9]{1,12})/i,warehouse:/(?:warehouse|倉庫|仓库)[\s:：]*([\w-]+)/i,location:/(?:location|儲位|储位)[\s:：]*([\w-]+)/i,lot:/(?:lot|批號|批号)[\s:：]*([\w-]+)/i,part:/(?:part|料件編號|料件编号|料號|料号)[\s:：]*([0-9A-Za-z.-]+)/i,weight:/(?:net|weight|淨重|净重)[\s:：]*([0-9,.]+)/i};
  for(let [k,rx] of Object.entries(patterns)){let m=text.match(rx);if(m)obj[k]=m[1]}
  if(Object.keys(obj).length>=5&&obj.part&&obj.lot&&obj.weight)return validated({...obj,raw:text});
  throw Error('无法识别 QR 格式：预期为 Label|Warehouse|Location|Lot|Part|Net 六段资料');
 }
 let [label,warehouse,location,lot,part,weight]=items;
 return validated({label,warehouse,location,lot,part,weight,raw:text});
}
function validated(obj){let data={...obj,label:cleanLabel(obj.label),warehouse:cleanCode(obj.warehouse),location:cleanCode(obj.location),lot:cleanCode(obj.lot),part:cleanCode(obj.part),weight:cleanWeight(obj.weight)};
 if(!data.label||!data.warehouse||!data.location||!data.part||!Number.isFinite(data.weight)||data.weight<=0)throw Error('QR 部分资料缺失，或净重不是有效正数');return data}
function physicalPosition(){
 const whs=parseActualWarehouses($('actualWarehouse').value), locs=parseActualLocations($('actualLocation').value),manual=manualFields();
 const saved=state.activeLocation;
 if(quickSwitchDirty())throw Error('Racking / Row 已修改但未确认。请先点击扫码页面的「确认切换」再扫描。');
 if(!whs.length||!locs.length)throw Error('请先填写实际仓库和至少一个实际储位，再点击确认位置');
 if(!saved||!sameLocations(savedWarehouses(saved),whs)||!sameLocations(savedLocations(saved),locs)||!sameManual(savedManual(saved),manual))throw Error('实际位置或 Racking / Row 备注尚未确认，请先点击确认当前盘点位置');
 return {warehouse:warehouseText(whs),warehouses:whs,location:locationText(locs),locations:locs,...savedManual(saved)};
}
// Quick switch only alters optional manual fields. Warehouse + ERP comparison
// locations remain exactly as confirmed in the import page.
function quickSwitchDirty(){
 const pos=state.activeLocation;
 if(!pos)return false;
 return manualNote('quickRacking')!==savedManual(pos).manualRacking || manualNote('quickRow')!==savedManual(pos).manualRow;
}
function quickSwitchUI(syncInputs=false){
 const pos=state.activeLocation;
 const rack=$('quickRacking'),row=$('quickRow'),btn=$('quickConfirmPosition');
 if(!rack||!row||!btn)return;
 if(syncInputs){rack.value=pos?.manualRacking||'';row.value=pos?.manualRow||''}
 const dirty=quickSwitchDirty(),available=!!pos;
 rack.disabled=!available;row.disabled=!available;btn.disabled=!available||!dirty;
 $('quickWarehouse').textContent=pos?.warehouse||'—';
 $('quickLocation').textContent=pos?locationText(savedLocations(pos)):'—';
 const badge=$('quickSwitchBadge');badge.className='pill '+(!available?'wait':dirty?'short':'ok');
 badge.textContent=!available?tr('位置未确认'):dirty?tr('待确认切换'):tr('当前位置已确认');
 const el=$('quickActivePosition');el.className='quick-active'+(!available?' wait':dirty?' warn':'');
 if(!available){el.textContent=tr('请先在 ERP 导入页面确认实际仓库和储位。');return}
 const old=positionDescription({...pos,locations:savedLocations(pos)});
 el.textContent=dirty?tr('⚠ 备注尚未确认，扫描已暂停。')+' '+tr('当前已确认位置：')+old:tr('✓ 当前扫描位置：')+old;
}
function quickSwitchChanged(){
 // Stop continuous camera scanning while an operator is changing rack/row.
 if(cameraStream)stopCamera();
 quickSwitchUI(false);
}
async function confirmQuickSwitch(){
 const pos=state.activeLocation;
 if(!pos){msg('请先在 ERP 导入页面确认实际仓库和储位');return}
 if(pendingERPScan){msg('请先完成或取消待选择的 ERP 库存项目，再更换 Racking / Row');return}
 // Import-page edits must never be silently confirmed through a quick switch.
 let whs,locs;try{whs=parseActualWarehouses($('actualWarehouse').value);locs=parseActualLocations($('actualLocation').value)}catch(e){msg(e.message);return}
 if(!sameLocations(whs,savedWarehouses(pos))||!sameLocations(locs,savedLocations(pos))){msg('实际仓库或储位尚未确认。请先到 ERP 导入页面确认位置');return}
 const manual={manualRacking:manualNote('quickRacking'),manualRow:manualNote('quickRow')};
 if(sameManual(manual,savedManual(pos))){quickSwitchUI(true);return}
 state.activeLocation={...pos,...manual};
 $('manualRacking').value=manual.manualRacking;$('manualRow').value=manual.manualRow;
 await saveStore();updatePositionUI();quickSwitchUI(true);
 notice(tr('✓ Racking / Row 切换成功'),tr('当前 ')+positionDescription({...state.activeLocation,locations:savedLocations(state.activeLocation)})+tr('。之后扫描使用新备注，之前记录不变。'),'good');
 msg('已切换 Racking '+(manual.manualRacking||'—')+' / Row '+(manual.manualRow||'—'));
 $('scanInput').focus();
}
// V1.3.61: Suggest (not confirm) actual positions from the NEW ERP import.
// The old pending-tracking inventory must never affect these suggestions.
function prefillPositionFromCurrentERP(force=false){
 const hint=$('erpPositionPrefillNote');
 if(state.activeLocation){if(hint)hint.textContent='';return}
 const current=currentStageInventory();
 if(!current.length){if(hint)hint.textContent='';return}
 const whs=[...new Set(current.map(r=>cleanCode(r.warehouse)).filter(Boolean))].sort();
 const locs=[...new Set(current.map(r=>cleanCode(r.location)).filter(Boolean))].sort();
 const whField=$('actualWarehouse'),locField=$('actualLocation');
 // Never overwrite manual edits unless the operator explicitly requests it.
 if(force||!whField.value.trim()){
  if(whs.length<=20)whField.value=warehouseText(whs);
 }
 if(force||!locField.value.trim()){
  if(locs.length<=20)locField.value=locationText(locs);
  else if(force)locField.value='';
 }
 if(hint){
  if(whs.length>20||locs.length>20){
   hint.textContent=tr('ERP 中有超过 20 个不同仓库或储位。为了避免遗漏，请手动填写本次实际盘点位置；系统不会自动确认。');
  }else{
   hint.textContent=tr('已根据当前 ERP 报表预填仓库和储位（仓库 ')+whs.length+tr(' 个，储位 ')+locs.length+tr(' 个）。请核对实物位置后点击确认当前盘点位置。');
  }
 }
 updatePositionUI();
}
function restorePositionInputs(){
 $('actualWarehouse').value=warehouseText(savedWarehouses(state.activeLocation));
 $('actualLocation').value=locationText(savedLocations(state.activeLocation));
 $('manualRacking').value=state.activeLocation?.manualRacking||'';
 $('manualRow').value=state.activeLocation?.manualRow||'';
 if(!state.activeLocation)prefillPositionFromCurrentERP();
 updatePositionUI();quickSwitchUI(true);
}
function updatePositionUI(){
 let whs=[],locs=[],invalid=false;try{whs=parseActualWarehouses($('actualWarehouse').value);locs=parseActualLocations($('actualLocation').value)}catch(e){invalid=true}
 const saved=state.activeLocation,manual=manualFields(),confirmed=!!(!invalid&&saved&&whs.length&&locs.length&&sameLocations(whs,savedWarehouses(saved))&&sameLocations(savedLocations(saved),locs)&&sameManual(savedManual(saved),manual));
 const badge=$('activePositionBadge'),note=$('positionNotice');
 badge.className='pill '+(confirmed?'ok':saved?'short':'wait');
 badge.textContent=confirmed?'已确认 '+warehouseText(whs)+' / '+locs.length+' 个储位':saved?'位置待重新确认':'尚未设置';
 note.className='position-notice '+(confirmed?'active':saved?'dirty':'');
 note.textContent=confirmed?tr('✓ 当前盘点位置：')+positionDescription({...saved,locations:locs})+tr('。Racking / Row 仅记录，不参与盘点核对或计重。'):saved?tr('⚠ 实际位置或手动 Racking / Row 已改变，请重新确认后扫描；历史记录不变。'):tr('请先填写实际仓库（Actual Warehouse）及实际储位（Actual Location）；Racking / Row 为选填。完成后点击「确认当前盘点位置」。');
}
async function confirmPhysicalPosition(){
 let whs,locs;const manual=manualFields();try{whs=parseActualWarehouses($('actualWarehouse').value);locs=parseActualLocations($('actualLocation').value)}catch(e){msg(e.message);return}
 if(!whs.length||!locs.length){msg('请输入实际仓库和至少一个实际储位');return}
 state.activeLocation={warehouse:warehouseText(whs),warehouses:whs,location:locationText(locs),locations:locs,...manual};
 $('actualWarehouse').value=warehouseText(whs);$('actualLocation').value=locationText(locs);
 updatePositionUI();quickSwitchUI(true);await saveStore();
 notice('✓ 实际位置已确认',positionDescription(state.activeLocation)+'（'+locs.length+' 个 ERP 比对储位）。手动 Racking / Row 不参与数量或位置核对。','good');
 $('scanInput').focus();
}
// V1.3.58: Explicit scan scope: this ERP import plus the previous PendingTracking
// ledger only. Old carried inventory that is not in either list must not count.
// Preserve such historical scan records for review; do not mutate/delete them.
function eligibleScanInventory(){
 const currentKeys=new Set(currentStageInventory().map(keyOf));
 const trackedKeys=new Set(trackerRows().map(trackerIdentity));
 return state.inventory.filter(r=>currentKeys.has(keyOf(r))||trackedKeys.has(keyOf(r)));
}
function outOfScopePriorScan(h){
 if(!COUNTABLE_STATUSES.has(h.status))return false;
 const original=state.inventory.find(r=>keyOf(r)===countedKey(h));
 return !!original&&!eligibleScanInventory().some(r=>keyOf(r)===keyOf(original));
}
// Printed QR warehouse and rack are historical references only.
// Identify material by Part No. + Lot No.; never select an ERP row by the QR location.
function erpCandidate(scan,actual,chosenKey=null){
 // Barcode supplies Part, Lot, Net KG but does not supply Description.
 // The product description is taken from the uploaded ERP row indexed by Part No.
 // Prefer an exact ERP lot match. Only when none exists may an ERP blank-lot
 // row serve as an explicit no-batch fallback for this same part number.
 // Never fall back to blank lot merely because a known-lot quantity differs.
 const allowed=eligibleScanInventory();
 const matchedLot=allowed.filter(r=>r.part===scan.part&&r.lot===scan.lot);
 const batch=matchedLot.length?matchedLot:allowed.filter(r=>r.part===scan.part&&!r.lot);
 if(!batch.length)return {row:null,status:'unmatched',reason:allowed.some(r=>r.part===scan.part)?
   'ERP 中有此料号，但无批号 '+scan.lot+'；本次未盘点。':'上传的 ERP 报表找不到料号 '+scan.part+' / 批号 '+scan.lot+'；本次未盘点。'};
 const exact=batch.filter(r=>Math.abs(round3(r.quantity-scan.weight))<=TOLERANCE);
 if(!exact.length){
  const detail=batch.map(r=>r.name+' / '+(r.lot||tr('无批号'))+' / '+r.warehouse+'/'+r.location+'：'+displayNumber(r.quantity)+' KG').join('；');
  return {row:null,status:'mismatch',quantityMismatch:true,candidates:batch,
   reason:'ERP 数量不一致 / QUANTITY MISMATCH：QR '+displayNumber(scan.weight)+' KG。ERP 对应品名、批号与单笔数量：'+detail+'。不能累计重量，也不能判定完成。'};
 }
 const valid=new Set(state.history.filter(isCounted).map(countedKey));
 const available=exact.filter(r=>!valid.has(keyOf(r)));
 if(chosenKey!==null){
  const selected=exact.find(r=>keyOf(r)===chosenKey);
  if(!selected)return {row:null,status:'unmatched',reason:'所选 ERP 记录的品名/批号/数量不符合标签，无法计入。'};
  if(valid.has(keyOf(selected)))return {row:null,status:'duplicate',reason:'这笔 ERP 库存项目已经完成盘点，不可用另一张标签再次计入。'};
  return {row:selected,assignment:'manual'};
 }
 if(!available.length)return {row:null,status:'duplicate',reason:'符合品名、批号和数量的 ERP 库存项目已经完成盘点。请检查是否重复扫描。'};
 if(available.length===1)return {row:available[0],assignment:'exact'};
 return {row:null,status:'ambiguous',candidates:available,reason:'有 '+available.length+' 笔相同料号、批号与单笔数量的 ERP 记录。为避免误分配，须选择正确 ERP 仓库和储位。'};
}
function closeERPChoice(){pendingERPScan=null;const el=$('erpChoicePanel');el.classList.add('hide');el.innerHTML='';}
function showERPChoice(raw,candidates){
 let scan;try{scan=parseScan(raw)}catch(e){notice('QR 资料错误',e.message,'bad');return}
 if(!Array.isArray(candidates)||!candidates.length){notice('无法找到对应 ERP 项目','本张标签尚未计入。','bad');return}
 pendingERPScan={raw,candidates:candidates.map(keyOf)};
 const rows=candidates.map((r,i)=>'<div class="choice-row"><div><strong>'+safe(r.name||r.part)+'</strong> <span class="choice-hint">品名/批号/净重符合 ERP</span><div class="muted">'+safe(r.part)+' · '+safe(r.lot||tr('无批号'))+' · ERP '+displayNumber(r.quantity)+' KG<br>'+safe(r.warehouse)+' / '+safe(r.location)+'</div></div><button type="button" class="btn primary" data-erp-choice="'+i+'">'+safe(tr('选择并计入 / Count here'))+'</button></div>').join('');
 const pane=$('erpChoicePanel');pane.classList.remove('hide');
 pane.innerHTML='<div class="choice-title">'+safe(tr('同样品名、批号、数量出现多个 ERP 项目'))+'</div><div class="muted">Label '+safe(scan.label)+' · '+safe(scan.part)+' / '+safe(scan.lot)+' · '+displayNumber(scan.weight)+' KG</div><p>'+safe(tr('选择实际对应的 ERP 库存行；不同标签重量不能累计。QR 仓库/储位不参与匹配。'))+'</p>'+rows+'<button type="button" class="btn" id="cancelErpChoice">'+safe(tr('取消 / Cancel'))+'</button>';
 notice('⚠ 请选择准确的 ERP 项目','本次尚未计入；需要人工确认同数量不同储位的 ERP 行。','warn');
 pane.scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
async function confirmERPChoice(index){
 if(!pendingERPScan)return;
 const pending=pendingERPScan,chosenKey=pending.candidates[index];
 if(!chosenKey)return;
 closeERPChoice();
 if(window.TMCCloud?.isActive()){
  try{await window.TMCCloud.insertScan(pending.raw,chosenKey)}catch(e){window.StockTakeSound?.play('error');notice('⚠ 云端保存失败',e.message+'；本次未计入，请重新扫描。','bad')}
 }else await performScan(pending.raw,chosenKey);
}

const COUNTABLE_STATUSES=new Set(['accepted','counted_variance','counted_multi']);
function countedKey(h){return keyOf({part:h.part,lot:h.erpLot!==undefined?h.erpLot:h.lot,warehouse:h.erpWarehouse||h.warehouse,location:h.erpLocation||h.location})}
let eligibilityCache={history:null,inventory:null,len:-1,last:null,set:new Set()};
function approvedScans(){
 const h=state.history,last=h[h.length-1],c=eligibilityCache;
 if(c.history===h&&c.inventory===state.inventory&&c.len===h.length&&c.last===last)return c.set;
 const inventory=new Map(eligibleScanInventory().map(r=>[keyOf(r),r]));
 const labels=new Set(),rows=new Set(),approved=new Set();
 for(const record of h){
  if(!COUNTABLE_STATUSES.has(record.status))continue;
  const row=inventory.get(countedKey(record));
  if(!row||cleanCode(record.part)!==row.part||(row.lot&&cleanCode(record.lot)!==row.lot)||Math.abs(round3(Number(record.weight)-row.quantity))>TOLERANCE)continue;
  if(rows.has(keyOf(row))||labels.has(record.label))continue;
  rows.add(keyOf(row));labels.add(record.label);approved.add(record);
 }
 eligibilityCache={history:h,inventory:state.inventory,len:h.length,last,set:approved};return approved;
}
function isCounted(record){
 if(!COUNTABLE_STATUSES.has(record.status))return false;
 const approved=approvedScans();
 if(approved.has(record))return true;
 // The cloud insert response is a fresh object, not the loaded row. Match only
 // when its label is already present in the newly reloaded approved history.
 if(state.history.includes(record))return false;
 return [...approved].some(h=>h.label===record.label&&countedKey(h)===countedKey(record)&&round3(h.weight)===round3(record.weight));
}
function recordStatus(h){
 if(outOfScopePriorScan(h))return [tr('旧 ERP 非追踪库存'), 'bad'];
 if(h.quantityMismatch||h.status==='mismatch'&&h.message?.includes('数量'))return ['数量不符','bad'];
 if(COUNTABLE_STATUSES.has(h.status)&&!isCounted(h))return ['旧记录需复核','bad'];
 return statusInfo(h.status);
}
function evaluateScan(scan,actual,chosenKey=null){
 const found=erpCandidate(scan,actual,chosenKey),row=found.row;
 if(!row)return {...found,details:[found.reason],positionChecks:null};
 const erpWarehouseMatch=actual.warehouses.includes(row.warehouse);
 const erpInActual=erpWarehouseMatch&&actual.locations.includes(row.location);
 const multiple=actual.locations.length>1||actual.warehouses.length>1;
 const extraLocations=actual.locations.filter(loc=>loc!==row.location);
 const details=[];
 if(!erpWarehouseMatch)details.push('ERP 仓库 '+row.warehouse+' 不在实际仓库清单 '+actual.warehouse+' 中');
 if(actual.warehouses.length>1)details.push('实际记录多个仓库：'+actual.warehouse+'；未指定唯一仓库，净重只计一次');
 if(!erpInActual)details.push('ERP 储位 '+row.location+' 与实际位置 '+locationText(actual.locations)+' 不一致');
 if(actual.locations.length>1)details.push('实际记录多个储位：'+locationText(actual.locations)+'；本张标签尚未指定唯一实际储位，重量只计一次');
 const status=multiple?'counted_multi':erpInActual?'accepted':'counted_variance';
 const reason=details.length?details.join('；'):'料号、批号符合 ERP，实物位置与 ERP 一致；QR 标签旧仓库/储位仅作记录';
 return {row,status,details,reason:(found.assignment==='manual'?'人工选择 ERP 项目；':'')+'ERP 品名 '+row.name+'、批号 '+(row.lot||tr('无批号'))+'、单笔数量 '+displayNumber(row.quantity)+' KG 符合 QR；'+reason,positionChecks:{erpInActual,erpWarehouseMatch,qrInActual:null,extraLocations,actualCount:actual.locations.length,actualWarehouseCount:actual.warehouses.length}};
}
function renderComparison(record){
 const el=$('scanComparison');if(!record){el.classList.add('hide');el.innerHTML='';return}
 const actualLocs=parseActualLocations(record.actualLocations?.length?record.actualLocations:record.actualLocation);
 const actualWhs=savedWarehouses({warehouses:record.actualWarehouses,warehouse:record.actualWarehouse});
 const erpW=record.erpWarehouse||'',qrW=record.warehouse||'',actualW=record.actualWarehouse||'';
 const erpL=record.erpLocation||'',qrL=record.location||'';
 const valid=!!erpL;
 const rows=[
 '<tr><td>'+safe(tr('仓库'))+'</td><td>'+safe(erpW||'—')+'</td><td class="qr-reference">'+safe(qrW||'—')+'</td><td class="'+(valid&&!actualWhs.includes(erpW)?'diff-cell':'')+'">'+safe(actualW||'—')+'</td></tr>',
 '<tr><td>'+safe(tr('储位 / Racking No.'))+'</td><td>'+safe(erpL||'—')+'</td><td class="qr-reference">'+safe(qrL||'—')+'</td><td class="'+(valid&&(actualLocs.length!==1||!actualLocs.includes(erpL)||!actualWhs.includes(erpW))?'diff-cell':'')+'">'+(actualLocs.map(loc=>'<span class="location-chip '+(loc===erpL&&actualWhs.includes(erpW)?'erp-chip':'extra-chip')+'">'+safe(loc)+'</span>').join(' ')||'—')+'</td></tr>'
 ].join('');
 let flags='';if(valid){const erpYes=actualWhs.includes(erpW)&&actualLocs.includes(erpL),extras=actualLocs.filter(loc=>loc!==erpL);
 flags='<div class="position-flags"><span class="'+(erpYes?'flag-yes':'flag-no')+'">'+safe(tr('ERP 储位在实际清单中'))+': '+safe(erpYes?tr('是'):tr('否'))+'</span><span class="flag-reference">'+safe(tr('QR 仓库和储位仅供记录，不参与比对'))+'</span>'+(extras.length?'<span class="flag-no">'+safe(tr('额外实际储位'))+': '+safe(locationText(extras))+'</span>':'')+'</div>';
 }
 const manualInfo=record.manualRacking||record.manualRow?'<div class="manual-reference">'+safe(tr('手动备注（不参与核对）：'))+' Racking: <b>'+safe(record.manualRacking||'—')+'</b> · Row: <b>'+safe(record.manualRow||'—')+'</b></div>':'';
 el.innerHTML='<div class="comparison-header"><div class="comparison-title">'+safe(tr('ERP × 实际位置（QR 仅供识别）'))+'</div><button class="btn small-btn comparison-hide-btn" id="hideComparisonBtn" type="button">'+safe(tr('隐藏'))+'</button></div><div class="scrolltable"><table class="data-table"><thead><tr><th>'+safe(tr('比对字段'))+'</th><th>'+safe(tr('ERP 系统'))+'</th><th>'+safe(tr('QR 标签（仅参考）'))+'</th><th>'+safe(tr('实际位置'))+'</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+flags+manualInfo+'<div class="comparison-detail">'+safe(tr(record.message||''))+' · Label '+safe(record.label||'—')+' · '+safe(record.part||'—')+' / '+safe(record.lot||'—')+'</div>';
 el.classList.remove('hide');
}
function scannedSum(){let map=new Map();for(const h of state.history){if(!isCounted(h))continue;const k=countedKey(h);if(map.has(k))continue;map.set(k,{sum:round3(h.weight),count:1})}return map}
function classify(row,counted){let diff=round3(counted-row.quantity);if(counted===0)return'pending';if(Math.abs(diff)<=TOLERANCE)return'done';if(diff<0)return'short';return'over'}
// ERP inventory quantity is the authority for completion. Scan *presence* is
// not the same as quantity MATCH: multiple labels may fill one ERP inventory row.
// Derive the running balance for every counted label, including old saved/cloud
// records. A later label can clear an earlier shortage; deleting a label updates
// the history and reconciliation together.
function historicalQuantityChecks(){
 const rows=new Map(state.inventory.map(r=>[keyOf(r),r]));
 return state.history.map(h=>{
  const row=rows.get(countedKey(h));
  if(!row)return {status:'unmatched',erp:null,scanned:0,diff:null};
  const valid=isCounted(h),actual=Number(h.weight)||0,diff=round3(actual-row.quantity);
  return {status:valid?'done':'mismatch',erp:row.quantity,scanned:valid?actual:0,diff,actual,valid};
 });
}
function scanQuantityPill(record,check){
 const [label,cl]=recordStatus(record);
 return '<span class="pill '+cl+'">'+safe(tr(label))+'</span>';
}
function countedQuantityNotice(record,row,counted){
 const posDiff=record.status!=='accepted';
 notice('✓ 完成 / MATCH · ERP 单笔数量符合',
  tr('品名：')+row.name+' · '+tr('批号：')+(row.lot||tr('无批号'))+' · ERP: '+displayNumber(row.quantity)+' KG · QR: '+displayNumber(record.weight)+' KG · Label '+record.label+(posDiff?'；ERP 与实际位置另行记录差异（不影响数量匹配）。':''),
  posDiff?'warn':'good');
 window.StockTakeSound?.play(posDiff?'warning':'success');navigator.vibrate?.(posDiff?[60,70,60]:75);
}
async function performScan(raw,chosenKey=null){
 if(window.TMCCloud?.isActive()){try{await window.TMCCloud.insertScan(raw,chosenKey)}catch(e){window.StockTakeSound?.play('error');notice('⚠ 云端扫描未保存',e.message+'。请检查网络并重新扫描，避免遗漏。','bad');msg('云端保存失败：'+e.message)}return}
 if(!state.inventory.length){window.StockTakeSound?.play('error');notice('请先导入 ERP 报表','尚未读取库存清单，无法比对扫描标签。','warn');return}
 let actual;try{actual=physicalPosition()}catch(e){window.StockTakeSound?.play('error');notice('请先确认实际盘点位置',e.message,'warn');msg(e.message);return}
 let record,scan;
 try{scan=parseScan(raw)}catch(e){
  record={id:state.nextId++,at:now(),status:'invalid',message:e.message,raw:String(raw).slice(0,500),actualWarehouse:actual.warehouse,actualWarehouses:actual.warehouses,actualLocation:actual.location,actualLocations:actual.locations,manualRacking:actual.manualRacking,manualRow:actual.manualRow};
  state.history.push(record);await saveStore();render();renderComparison(null);window.StockTakeSound?.play('error');notice('QR 资料格式错误',e.message,'bad');return;
 }
 // Duplicate labels must be detected BEFORE trying to allocate between ERP locations.
 if(state.history.some(h=>h.label===scan.label&&h.label&&isCounted(h))){
  closeERPChoice();
  const dup={...scan,id:state.nextId++,at:now(),status:'duplicate',message:'Label '+scan.label+' 已盘点，重量不会重复计入',actualWarehouse:actual.warehouse,actualWarehouses:actual.warehouses,actualLocation:actual.location,actualLocations:actual.locations,manualRacking:actual.manualRacking,manualRow:actual.manualRow};
  state.history.push(dup);await saveStore();render();renderComparison(dup);window.StockTakeSound?.play('duplicate');notice('重复标签 / DUPLICATE',dup.message,'warn');return;
 }
 const result=evaluateScan(scan,actual,chosenKey);
 if(result.status==='ambiguous'&&result.candidates?.length){showERPChoice(raw,result.candidates);window.StockTakeSound?.play('warning');return}
 closeERPChoice();
 record={...scan,id:state.nextId++,at:now(),actualWarehouse:actual.warehouse,actualWarehouses:actual.warehouses,actualLocation:actual.location,actualLocations:actual.locations,manualRacking:actual.manualRacking,manualRow:actual.manualRow,positionChecks:result.positionChecks||null,
         erpWarehouse:result.row?.warehouse||'',erpLocation:result.row?.location||'',erpLot:result.row?.lot??null,status:result.status,quantityMismatch:!!result.quantityMismatch,message:result.reason};
 if(state.history.some(h=>h.label===scan.label&&h.label&&isCounted(h))){
  record.status='duplicate';record.message='Label '+scan.label+' 已完成盘点，重量不会重复计算';
 }
 state.history.push(record);await saveStore();render();renderComparison(record);
 if(isCounted(record)){
  const row=result.row,c=scannedSum().get(keyOf(row))?.sum||0;
  countedQuantityNotice(record,row,c);
 }else if(record.status==='duplicate'){window.StockTakeSound?.play('duplicate');notice('重复标签 / DUPLICATE',record.message,'warn')}
 else if(record.status==='duplicate'){window.StockTakeSound?.play('duplicate');notice('重复盘点 / DUPLICATE',record.message,'warn')}
 else{window.StockTakeSound?.play('error');notice(record.quantityMismatch?'✗ ERP 数量不符 / QUANTITY MISMATCH':'⚠ ERP 核对未通过',record.message+'；本次未计入有效盘点。','bad')}

}
function statusInfo(k){let st={done:['完成','ok'],pending:['未盘点','wait'],short:['数量不足','short'],over:['超出','over'],accepted:['COUNTED','ok'],counted_variance:['已盘点·位置差异','short'],counted_multi:['已盘点·多储位','short'],duplicate:['重复','short'],unmatched:['ERP无记录','bad'],invalid:['QR错误','bad'],mismatch:['需复核','bad'],ambiguous:['ERP多位置','bad'],legacy:['旧版待复盘','wait']}[k]||['异常','bad'];return [tr(st[0]),st[1]]}
function pill(k){let [label,cl]=statusInfo(k);return '<span class="pill '+cl+'">'+label+'</span>'}
// V1.3.34: sortable column headers (view-only; never modifies stored scans).
const inventorySortFields=['status','part','name','spec','warehouse','location','lot','quantity','scanned','difference','count'];
const historySortFields=['at','scanStatus','label','part','name','spec','warehouse','location','actualWarehouse','actualLocation','manualRacking','manualRow','erpWarehouse','erpLocation','erpLot','weight',null];
const sortableNumeric=new Set(['quantity','scanned','difference','count','weight']);
const sortCollator=new Intl.Collator(undefined,{sensitivity:'base',numeric:true});
function sortByColumn(rows,sort,getValue){
 if(!sort.column)return rows;
 return rows.map((row,index)=>({row,index})).sort((a,b)=>{
  const va=getValue(a.row,sort.column),vb=getValue(b.row,sort.column);
  let n=0;
  if(sortableNumeric.has(sort.column)){
   const na=Number(va),nb=Number(vb);
   n=(Number.isFinite(na)?na:-Infinity)-(Number.isFinite(nb)?nb:-Infinity);
  }else n=sortCollator.compare(String(va??''),String(vb??''));
  return (n===0?a.index-b.index:(n<0?-1:1)*sort.direction);
 }).map(x=>x.row);
}
function updateSortHeaders(){
 for(const [tableId,fields,sort] of [['inventoryBody',inventorySortFields,inventorySort],['historyBody',historySortFields,historySort]]){
  const table=$(tableId).closest('table');
  for(const [i,th] of [...table.tHead.rows[0].cells].entries()){
   const key=fields[i];
   if(!key)continue;
   th.dataset.sortKey=key;th.tabIndex=0;th.setAttribute('role','button');
   th.setAttribute('aria-sort',sort.column===key?(sort.direction===1?'ascending':'descending'):'none');
   th.title=tr('点击按此栏排序，再点一次反向排序');
  }
 }
}
function attachSortHeader(tableId,fields,sort){
 const head=$(tableId).closest('table').tHead;
 function sortFrom(target){const th=target.closest('th[data-sort-key]');if(!th||!head.contains(th))return;
  const column=th.dataset.sortKey;
  sort.direction=sort.column===column?-sort.direction:1;
  sort.column=column;
  render();
 }
 head.addEventListener('click',e=>sortFrom(e.target));
 head.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();sortFrom(e.target)}});
 updateSortHeaders();
}
// Selections are UI-only keys; they never alter ERP inventory or counted scans.
const selectedTrackerKeys=new Set();
let trackerDeletionBusy=false;
function visibleTrackerRows(){
 const ledger=resolvedTracker(),filter=$('crossTrackerFilter').value;
 return ledger.filter(r=>filter==='all'||(filter==='found'?!!r.foundLabel:!r.foundLabel));
}
function updateTrackerSelectionUI(){
 const keys=visibleTrackerRows().map(trackerIdentity);
 const all=$('trackerSelectAll'),bulk=$('trackerBulkDelete'),clear=$('trackerClearSelection'),count=$('trackerSelectedCount');
 if(!all||!bulk||!clear||!count)return;
 const selectedVisible=keys.filter(k=>selectedTrackerKeys.has(k)).length;
 all.checked=keys.length>0&&selectedVisible===keys.length;
 all.indeterminate=selectedVisible>0&&selectedVisible<keys.length;
 all.disabled=trackerDeletionBusy||keys.length===0;
 bulk.disabled=trackerDeletionBusy||selectedTrackerKeys.size===0;
 clear.disabled=trackerDeletionBusy||selectedTrackerKeys.size===0;
 count.textContent=tr('已选择 ')+selectedTrackerKeys.size+tr(' 笔');
 $('crossTrackerBody').querySelectorAll('input[data-tracker-select]').forEach(c=>{
  const rowKey=decodeURIComponent(c.dataset.trackerSelect);
  const checked=selectedTrackerKeys.has(rowKey);
  c.checked=checked;c.disabled=trackerDeletionBusy;
  const row=c.closest('tr');
  row?.classList.toggle('tracker-selected',checked);
  row?.classList.toggle('tracker-active',selectedTrackerRowKey===rowKey);
  if(row)row.setAttribute('aria-selected',String(selectedTrackerRowKey===rowKey));
 });
}
function renderCrossTracker(){
 const ledger=resolvedTracker(),summary=$('crossTrackerSummary'),details=$('crossTrackerDetails');
 if(!summary||!details)return;
 const valid=new Set(ledger.map(trackerIdentity));
 for(const key of selectedTrackerKeys)if(!valid.has(key))selectedTrackerKeys.delete(key);
 const has=ledger.length>0||trackerRecycleBin().length>0;
 summary.hidden=!has;
 if(!has){details.hidden=true;const button=$('crossTrackerDetailsBtn');if(button)button.setAttribute('aria-expanded','false')}
 const found=ledger.filter(r=>!!r.foundLabel).length;
 $('crossTrackerOriginal').textContent=ledger.length;
 $('crossTrackerFound').textContent=found;
 $('crossTrackerMissing').textContent=ledger.length-found;
 const visible=visibleTrackerRows();
 $('crossTrackerBody').innerHTML=visible.map(r=>{
  const rowKey=trackerIdentity(r),key=encodeURIComponent(rowKey);
  const chosen=selectedTrackerKeys.has(rowKey);
  const active=selectedTrackerRowKey===rowKey;
  return '<tr class="tracker-selectable-row'+(chosen?' tracker-selected':'')+(active?' tracker-active':'')+'" tabindex="0" aria-selected="'+String(active)+'" data-tracker-row-id="'+key+'"><td><input class="tracker-row-check" type="checkbox" data-tracker-select="'+key+'" aria-label="'+safe(tr('选择追踪记录')+' '+r.part+' / '+r.location)+'"'+(chosen?' checked':'')+'></td><td>'+ 
   (r.foundLabel?(r.multipleLocations?tr('已找到·多储位待确认'):tr('已找到')):tr('未盘点'))+
   '</td><td>'+safe(r.part)+'</td><td class="namecol">'+safe(r.name)+'</td><td>'+safe(r.warehouse+' / '+r.location)+'</td><td>'+safe(r.lot||tr('无批号'))+
   '</td><td class="num">'+displayNumber(Number(r.quantity)||0)+'</td><td class="num">'+(r.foundLabel?(Number.isFinite(Number(r.foundWeight))&&r.foundWeight!==''&&r.foundWeight!=null?displayNumber(Number(r.foundWeight)):'—'):displayNumber(0))+
   '</td><td>'+safe(r.foundLabel?(r.foundWarehouse+' / '+r.foundLocation):'—')+
   '</td><td>'+safe(r.foundLabel||'—')+'</td><td>'+safe(r.foundAt||'—')+'</td></tr>';
 }).join('')||'<tr><td class="blank" colspan="11">'+tr('没有符合筛选的追踪项目')+'</td></tr>';
 $('crossTrackerDetailSummary').textContent=tr('显示追踪记录：')+visible.length+' / '+ledger.length;
 updateTrackerSelectionUI();
}
function currentStageInventory(){
 const rows=state.inventory;
 if(!rows.length)return [];
 // Legacy V1.3.47 persisted batches lack __currentStage. Infer the old
 // carried entries from the pending ledger. Explicit markers take priority.
 const tracked=new Set(trackerRows().map(trackerIdentity));
 return rows.filter(r=>r.__currentStage===true ||
   (r.__currentStage!==false && !(tracked.size&&tracked.has(keyOf(r)))));
}
function render(){const sums=scannedSum(),items=state.inventory.map(r=>{const s=sums.get(keyOf(r))||{sum:0,count:0};return {...r,scanned:s.sum,count:s.count,difference:round3(s.sum-r.quantity),status:classify(r,s.sum)}});
 // Only current imported ERP rows belong to this stage's reconciliation.
 // Carried pending rows remain in state.inventory solely for strict QR
 // matching and are displayed in the independent PendingTracking ledger.
 const stageKeys=new Set(currentStageInventory().map(keyOf));
 const stageItems=items.filter(r=>stageKeys.has(keyOf(r)));
 const stageTotal=stageItems.length, total=items.length;
 let done=stageItems.filter(x=>x.status==='done').length,
     over=stageItems.filter(x=>x.status==='over').length;
 const eligibleKeys=new Set(eligibleScanInventory().map(keyOf));
 const exceptions=state.history.filter(h=>{
  if(isCounted(h))return h.status!=='accepted'&&stageKeys.has(countedKey(h));
  const exact=state.inventory.find(r=>keyOf(r)===countedKey(h));
  return !exact||stageKeys.has(keyOf(exact))||!eligibleKeys.has(keyOf(exact));
 }).length;
 const handoffSummary=$('locationHandoffSummary');
 if(handoffSummary){
  const current=state.activeLocation;
  const locationLabels=current?savedLocations(current):[];
  const warehouseLabels=current?savedWarehouses(current):[];
  const currentScans=current?state.history.filter(h=>isCounted(h)&&
    savedWarehouses({warehouses:h.actualWarehouses,warehouse:h.actualWarehouse}).some(w=>warehouseLabels.includes(w))&&
    savedLocations({locations:h.actualLocations,location:h.actualLocation}).some(l=>locationLabels.includes(l))).length:0;
  handoffSummary.textContent=current?tr('当前盘点位置：')+positionDescription(current)+' · '+tr('本位置已计入标签：')+currentScans+' · '+tr('整体已完成：')+items.filter(x=>x.status==='done').length+' / '+total:
    tr('请先确认实际仓库及储位。');
  $('finishLocationBtn').disabled=!current||!state.inventory.length;
 }
 $('countTotal').textContent=stageTotal;$('countDone').textContent=done;$('countPending').textContent=stageItems.filter(x=>x.status==='pending'||x.status==='short').length;
 $('countIssues').textContent=over+exceptions;$('countScans').textContent=state.history.filter(h=>isCounted(h)&&stageKeys.has(countedKey(h))).length;
 renderCrossTracker();renderTrackerRecycleBin();
 $('progressFill').style.width=(stageTotal?done/stageTotal*100:0)+'%';$('progressLabel').textContent=tr('本阶段完成率 ')+(stageTotal?Math.round(done/stageTotal*100):0)+'%（'+done+' / '+stageTotal+' 项）';
 $('warehouseOptions').innerHTML=[...new Set(state.inventory.map(x=>x.warehouse))].sort().map(x=>'<option value="'+safe(x)+'"></option>').join('');
 $('reportInfo').innerHTML=state.reportName?'<span><strong>'+safe(state.reportName)+'</strong><br><span class="muted">'+safe(state.importedAt)+' · '+total+tr(' 个合并库存项目')+'</span></span><span class="pill ok">'+tr('报表已导入')+'</span>':'<span class="muted">'+tr('尚未导入报表')+'</span>';
 // Latest successfully counted ERP row goes first, then earlier completed rows.
 // Use the ordered scan history (cloud returns oldest-first) and the exact ERP
 // row key, not just part/lot. Do not sort or mutate the saved ERP/history data.
 const completionOrder=new Map();
 for(let i=0;i<state.history.length;i++){
  const h=state.history[i];
  if(isCounted(h))completionOrder.set(countedKey(h),i);
 }
 let q=cleanCode($('searchInventory').value||'');let filtered=stageItems.filter(r=>(invFilter==='all'||(invFilter==='issues'?r.status!=='done':r.status===invFilter))&&(!q||[r.part,r.name,r.spec,r.warehouse,r.location,r.lot].some(v=>cleanCode(v).includes(q))));
 filtered.sort((a,b)=>{
  const completed=Number(b.status==='done')-Number(a.status==='done');
  if(completed)return completed;
  if(a.status==='done'&&b.status==='done')return (completionOrder.get(keyOf(b))??-1)-(completionOrder.get(keyOf(a))??-1);
  return 0; // Preserve original ERP order for rows not completed.
 });
 if(inventorySort.column)filtered=sortByColumn(filtered,inventorySort,(r,k)=>k==='status'?statusInfo(r.status)[0]:r[k]);
 $('tableSummary').textContent=filtered.length+' / '+stageTotal+' 项记录';
 $('inventoryBody').innerHTML=filtered.length?filtered.slice(0,1500).map(r=>'<tr class="erp-selectable-row'+(selectedInventoryRowKey===keyOf(r)?' erp-row-selected':'')+'" tabindex="0" aria-selected="'+(selectedInventoryRowKey===keyOf(r))+'" data-erp-row-key="'+encodeURIComponent(keyOf(r))+'"><td>'+pill(r.status)+'</td><td>'+safe(r.part)+'</td><td class="namecol">'+safe(r.name)+'</td><td>'+safe(r.spec)+'</td><td>'+safe(r.warehouse)+'</td><td>'+safe(r.location)+'</td><td>'+safe(r.lot)+'</td><td class="num">'+displayNumber(r.quantity)+'</td><td class="num">'+displayNumber(r.scanned)+'</td><td class="num '+(r.difference<0?'amber-text':r.difference>0?'red-text':'green-text')+'">'+displayNumber(r.difference)+'</td><td>'+r.count+'</td></tr>').join(''):'<tr><td colspan="11" class="blank">'+tr(stageTotal?'目前筛选没有项目':total?'当前没有新导入的 ERP 库存；之前保留的未盘点项目请查看下方跨储位追踪明细。':'请先导入 ERP 报表')+'</td></tr>';
 if(filtered.length>1500)$('tableSummary').textContent+='（画面只显示前 1500 项，导出包含全部）';
 let histFilter=$('historyFilter').value;
 const isQuantityMismatch=h=>!!h.quantityMismatch||(h.status==='mismatch'&&/数量|quantity|weight|净重/i.test(h.message||''));
 let history=state.history.filter(h=>{
  if(histFilter==='all')return true;
  if(histFilter==='accepted')return isCounted(h);
  if(histFilter==='duplicate')return h.status==='duplicate';
  if(histFilter==='no_erp')return h.status==='unmatched'&&!isQuantityMismatch(h);
  if(histFilter==='quantity_mismatch')return isQuantityMismatch(h);
  return true;
 }).slice().reverse();
 const erpRecordByKey=new Map(state.inventory.map(r=>[keyOf(r),r]));
 const erpByPartLot=new Map();
 for(const row of state.inventory){const k=cleanCode(row.part)+'|'+cleanCode(row.lot);if(!erpByPartLot.has(k))erpByPartLot.set(k,[]);erpByPartLot.get(k).push(row)}
 function historyERPDetails(h){
  const exact=erpRecordByKey.get(countedKey(h));
  if(exact)return exact;
  // No guessing for ambiguous matches. Blank ERP lots may be mapped to a QR lot by a saved ERP row key.
  const candidates=erpByPartLot.get(cleanCode(h.part)+'|'+cleanCode(h.erpLot??h.lot))||[];
  return candidates.length===1?candidates[0]:null;
 }
 if(historySort.column)history=sortByColumn(history,historySort,(h,k)=>k==='scanStatus'?recordStatus(h)[0]:k==='erpLot'?(h.erpLot??h.lot):k==='name'||k==='spec'?(historyERPDetails(h)?.[k]||''):h[k]);
 const qtyChecks=historicalQuantityChecks(),historyCheckMap=new Map(state.history.map((r,i)=>[r.id,qtyChecks[i]]));
 $('historySummary').textContent=history.length+' 笔记录';
 $('historyBody').innerHTML=history.length?history.slice(0,500).map(h=>'<tr class="history-selectable-row'+(selectedHistoryRowKey===String(h.id)?' history-row-selected':'')+'" tabindex="0" aria-selected="'+(selectedHistoryRowKey===String(h.id))+'" data-history-row-id="'+encodeURIComponent(String(h.id))+'"><td>'+safe(h.at)+'</td><td>'+scanQuantityPill(h,historyCheckMap.get(h.id))+'</td><td>'+safe(h.label)+'</td><td>'+safe(h.part)+'</td><td class="namecol">'+safe(historyERPDetails(h)?.name||'—')+'</td><td class="namecol">'+safe(historyERPDetails(h)?.spec||'—')+'</td><td>'+safe(h.warehouse)+'</td><td>'+safe(h.location)+'</td><td>'+safe(h.actualWarehouse||'—')+'</td><td>'+safe(h.actualLocation||'—')+'</td><td>'+safe(h.manualRacking||'—')+'</td><td>'+safe(h.manualRow||'—')+'</td><td>'+safe(h.erpWarehouse||'—')+'</td><td>'+safe(h.erpLocation||'—')+'</td><td>'+safe(h.erpLot!==undefined&&h.erpLot!==null?(h.erpLot||tr('无批号')):h.lot)+'</td><td class="num">'+(Number.isFinite(h.weight)?displayNumber(h.weight):'—')+'</td><td><button class="btn small-btn danger" data-delete-id="'+h.id+'">'+tr('删除')+'</button></td></tr>').join(''):'<tr><td colspan="17" class="blank">'+tr('暂无扫描记录')+'</td></tr>';
 if(history.length>500)$('historySummary').textContent+='（仅显示最新 500 笔，导出包含全部）';
 $('toggleRecon').textContent=tr($('reconTableWrap').hidden?'显示':'隐藏');
 updateSortHeaders();
}
function revokeUrl(blob,name){let url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
// Pending-item cross-location tracker: a source ERP row stays identified by its
// full ERP key. A QR can resolve it only after a successful ONE-label ERP count.
// Legacy data without a tracker continues to work unchanged.
function trackerIdentity(row){return keyOf(row)}
function trackerEntry(row,source){return {
 part:row.part,name:row.name||'',spec:row.spec||'',warehouse:row.warehouse,location:row.location,
 lot:row.lot||'',quantity:Number(row.quantity)||0,unit:row.unit||'KG',
 sourceWarehouse:source?.warehouse||'',sourceLocation:source?.location||'',
 recordedAt:now(),foundAt:'',foundWarehouse:'',foundLocation:'',foundLabel:'',multipleLocations:false
}}
function trackerHiddenKeys(){return Array.isArray(state.trackerHiddenKeys)?state.trackerHiddenKeys:[]}
function trackerRecycleBin(){return Array.isArray(state.trackerRecycleBin)?state.trackerRecycleBin:[]}
function trackerRecycleFromInventory(inventory){return Array.isArray(inventory?.[0]?.__trackerRecycleBin)?inventory[0].__trackerRecycleBin:[]}
function trackerRows(){const hidden=new Set(trackerHiddenKeys());return (Array.isArray(state.pendingTracker)?state.pendingTracker:[]).filter(r=>!hidden.has(trackerIdentity(r)))}
// Persist manual removals separately so handoff and future exports cannot
// silently recreate a record removed from the pending-tracking register.
function persistTrackerMetadata(inventory,ledger=trackerRows(),hidden=trackerHiddenKeys(),bin=trackerRecycleBin()){
 return inventory.map((r,i)=>i===0?{...r,__pendingTracker:ledger,__trackerHiddenKeys:hidden,__trackerRecycleBin:bin}:({...r}));
}
function trackerHiddenFromInventory(inventory){const v=inventory?.[0]?.__trackerHiddenKeys;return Array.isArray(v)?v:[]}
// Soft-delete only the tracking register: a complete copy is retained for recovery.
async function saveTrackerChange(nextTracker,nextHidden,nextBin,restoreEntries=[]){
 if(window.TMCCloud?.isActive()){
  await window.TMCCloud.updateTrackerMetadata(nextTracker,nextHidden,nextBin,restoreEntries);
  return;
 }
 const previous={pendingTracker:state.pendingTracker,trackerHiddenKeys:state.trackerHiddenKeys,
  trackerRecycleBin:state.trackerRecycleBin,inventory:state.inventory};
 try{
  const inventory=state.inventory.slice(),existing=new Map(inventory.map(r=>[trackerIdentity(r),r]));
  for(const entry of restoreEntries){
   const key=trackerIdentity(entry);
   if(existing.has(key)){
    const old=existing.get(key);
    if(Math.abs(Number(old.quantity)-Number(entry.quantity))>TOLERANCE)throw Error('Existing ERP quantity differs from restored tracking row');
   }else{
    inventory.push({...entry,__currentStage:false});
    existing.set(key,entry);
   }
  }
  state.pendingTracker=nextTracker;state.trackerHiddenKeys=nextHidden;state.trackerRecycleBin=nextBin;
  state.inventory=persistTrackerMetadata(inventory,nextTracker,nextHidden,nextBin);
  await saveStore();
  const saved=await readStore();
  if(!saved||JSON.stringify(saved.trackerHiddenKeys)!==JSON.stringify(nextHidden)||
    JSON.stringify(saved.trackerRecycleBin)!==JSON.stringify(nextBin))throw Error('Tracking changes could not be verified in local storage');
 }catch(e){Object.assign(state,previous);throw e}
}
async function deleteSelectedTrackerEntries(){
 if(trackerDeletionBusy)return;
 const visible=new Map(trackerRows().map(r=>[trackerIdentity(r),r]));
 const entries=[...selectedTrackerKeys].filter(key=>visible.has(key)).map(key=>visible.get(key));
 if(!entries.length){selectedTrackerKeys.clear();updateTrackerSelectionUI();return}
 if(!window.confirm(tr('确认将选中的 ')+entries.length+tr(' 笔追踪记录移到回收站？不会删除 ERP 库存或扫描记录。')))return;
 const removed=new Set(entries.map(trackerIdentity));
 const nextHidden=[...new Set([...trackerHiddenKeys(),...removed])];
 const nextTracker=trackerRows().filter(r=>!removed.has(trackerIdentity(r)));
 const currentBin=trackerRecycleBin();
 const keys=new Set(currentBin.map(x=>trackerIdentity(x.entry)));
 const nextBin=currentBin.slice();
 for(const entry of entries)if(!keys.has(trackerIdentity(entry))){nextBin.push({entry:{...entry},deletedAt:now()});keys.add(trackerIdentity(entry))}
 trackerDeletionBusy=true;updateTrackerSelectionUI();
 try{
  await saveTrackerChange(nextTracker,nextHidden,nextBin);
  selectedTrackerKeys.clear();
  msg(tr('已移到回收站 ')+entries.length+tr(' 笔，可随时恢复。'));
 }catch(e){console.error(e);msg(tr('移到回收站失败：')+(e?.message||String(e)))}
 finally{trackerDeletionBusy=false;render();renderTrackerRecycleBin()}
}
const selectedRecycleKeys=new Set();
function renderTrackerRecycleBin(){
 const panel=$('trackerRecyclePanel');if(!panel)return;
 const items=trackerRecycleBin(),valid=new Set(items.map(x=>trackerIdentity(x.entry)));
 for(const key of selectedRecycleKeys)if(!valid.has(key))selectedRecycleKeys.delete(key);
 const body=$('trackerRecycleBody');
 body.innerHTML=items.map(x=>{
  const r=x.entry,key=trackerIdentity(r),enc=encodeURIComponent(key);
  return '<tr><td><input type="checkbox" data-recycle-key="'+enc+'" aria-label="'+safe(tr('选择恢复记录')+' '+r.part)+'"'+(selectedRecycleKeys.has(key)?' checked':'')+'></td><td>'+safe(r.part)+'</td><td class="namecol">'+safe(r.name||'')+'</td><td>'+safe(r.warehouse+' / '+r.location)+'</td><td>'+safe(r.lot||tr('无批号'))+'</td><td class="num">'+displayNumber(Number(r.quantity)||0)+'</td><td>'+safe(x.deletedAt||'')+'</td></tr>';
 }).join('')||'<tr><td class="blank" colspan="7">'+tr('回收站暂无已删除记录')+'</td></tr>';
 $('trackerRecycleCount').textContent=tr('回收站：')+items.length+tr(' 笔');
 $('trackerRecycleSelectAll').checked=items.length>0&&items.every(x=>selectedRecycleKeys.has(trackerIdentity(x.entry)));
 $('trackerRecycleSelectAll').indeterminate=selectedRecycleKeys.size>0&&selectedRecycleKeys.size<items.length;
 $('trackerRecycleSelectAll').disabled=trackerDeletionBusy||!items.length;
 $('trackerRecycleRestore').disabled=trackerDeletionBusy||selectedRecycleKeys.size===0;
 $('trackerRecyclePurge').disabled=trackerDeletionBusy||selectedRecycleKeys.size===0;
 $('trackerRecycleSelectedCount').textContent=tr('已选择 ')+selectedRecycleKeys.size+tr(' 笔');
 body.querySelectorAll('input[data-recycle-key]').forEach(el=>el.disabled=trackerDeletionBusy);
}
async function restoreTrackerFromRecycleBin(){
 if(trackerDeletionBusy)return;
 const entries=trackerRecycleBin().filter(x=>selectedRecycleKeys.has(trackerIdentity(x.entry)));
 if(!entries.length)return;
 if(!window.confirm(tr('确认恢复 ')+entries.length+tr(' 笔追踪记录？不会改变已有扫码记录。')))return;
 const live=trackerRows(),keys=new Set(live.map(trackerIdentity));
 const existing=new Map(state.inventory.map(r=>[trackerIdentity(r),r]));
 const conflicting=entries.filter(x=>{
  const old=existing.get(trackerIdentity(x.entry));
  return old && Math.abs(Number(old.quantity)-Number(x.entry.quantity))>TOLERANCE;
 });
 if(conflicting.length){msg(tr('恢复失败：发现 ERP 数量不同的同一库存项目，请核对资料。'));return}
 const restored=entries.filter(x=>!keys.has(trackerIdentity(x.entry))).map(x=>x.entry);
 const restoredKeys=new Set(entries.map(x=>trackerIdentity(x.entry)));
 const nextTracker=[...live,...restored];
 const nextHidden=trackerHiddenKeys().filter(k=>!restoredKeys.has(k));
 const nextBin=trackerRecycleBin().filter(x=>!restoredKeys.has(trackerIdentity(x.entry)));
 trackerDeletionBusy=true;renderTrackerRecycleBin();
 try{
  await saveTrackerChange(nextTracker,nextHidden,nextBin,restored);
  selectedRecycleKeys.clear();
  msg(tr('已从回收站恢复 ')+entries.length+tr(' 笔追踪记录。'));
 }catch(e){console.error(e);msg(tr('恢复失败：')+(e?.message||String(e)))}
 finally{trackerDeletionBusy=false;render();renderTrackerRecycleBin()}
}
async function purgeTrackerRecycleBin(){
 if(trackerDeletionBusy)return;
 const keys=new Set([...selectedRecycleKeys]);if(!keys.size)return;
 if(!window.confirm(tr('永久删除选中的 ')+keys.size+tr(' 笔回收站记录？此操作无法从回收站撤销。')))return;
 if(!window.confirm(tr('再次确认：永久删除后只能尝试从旧 JSON 备份恢复。确定继续？')))return;
 const nextBin=trackerRecycleBin().filter(x=>!keys.has(trackerIdentity(x.entry)));
 trackerDeletionBusy=true;renderTrackerRecycleBin();
 try{
  await saveTrackerChange(trackerRows(),trackerHiddenKeys(),nextBin);
  selectedRecycleKeys.clear();msg(tr('已永久清除 ')+keys.size+tr(' 笔回收站记录。'));
 }catch(e){console.error(e);msg(tr('永久删除失败：')+(e?.message||String(e)))}
 finally{trackerDeletionBusy=false;render();renderTrackerRecycleBin()}
}


// V1.3.60: Recover ONLY the two accidentally removed tracker items supplied by
// the warehouse operator. Require their original tombstones to be present.
// Nothing changes in current-stage ERP totals or scan history.
const ACCIDENTAL_TRACKER_RECOVERY=[
 {part:'5003252537009',name:'WS - Fiber Granule',spec:'Blank PCB Mix',warehouse:'A001',location:'2C2',lot:'VEL1902-1',quantity:160.710,unit:'KG'},
 {part:'5003492291009',name:'WS - Fiber Powder',spec:'Blank PCB Single Layer',warehouse:'A001',location:'2C2-01',lot:'50034-2204-01',quantity:172.000,unit:'KG'}
];
function accidentallyDeletedTrackerCandidates(){
 const hidden=new Set(trackerHiddenKeys());
 const live=new Set(trackerRows().map(trackerIdentity));
 return ACCIDENTAL_TRACKER_RECOVERY.filter(r=>hidden.has(trackerIdentity(r))&&!live.has(trackerIdentity(r)));
}
function sourceForDeletedTracker(target){
 const k=trackerIdentity(target);
 const archived=(state.archivedSessions||[]).slice().reverse();
 const sources=[
  ...(state.inventory||[]),
  ...(Array.isArray(state.pendingTracker)?state.pendingTracker:[]),
  ...archived.flatMap(s=>[...(s.inventory||[]),...(s.pendingTracker||[])]),
  ...(Array.isArray(state.inventory?.[0]?.__pendingTracker)?state.inventory[0].__pendingTracker:[])
 ];
 return sources.find(r=>trackerIdentity(r)===k&&Number.isFinite(Number(r.quantity))&&Math.abs(Number(r.quantity)-target.quantity)<=TOLERANCE)||null;
}
async function restoreAccidentallyDeletedTrackerEntries(){
 if(trackerDeletionBusy)return;
 if(window.TMCCloud?.isActive()){
  msg(tr('请先切换到本机模式再恢复误删追踪记录。'));return;
 }
 const targets=accidentallyDeletedTrackerCandidates();
 if(!targets.length){
  msg(tr('没有找到这两笔已删除记录的标记；数据未更改。请检查原始 JSON 备份。'));
  return;
 }
 // Do not revive a row if an ERP item with the same identity now carries
 // a different quantity; that would make one-label matching misleading.
 const mismatches=targets.filter(t=>(state.inventory||[]).some(r=>trackerIdentity(r)===trackerIdentity(t)&&Math.abs(Number(r.quantity)-t.quantity)>TOLERANCE));
 if(mismatches.length){
  msg(tr('同料号和批号的 ERP 数量已改变，请先核对原始备份；未恢复记录。'));
  return;
 }
 const summary=targets.map(r=>r.part+' / '+r.warehouse+' / '+r.location+' / '+r.lot+' / '+displayNumber(r.quantity)+' KG').join('\n');
 if(!window.confirm(tr('确认恢复以下误删的跨储位追踪记录？')+'\n\n'+summary+'\n\n'+tr('只恢复追踪资料，不改变当前 ERP 统计及扫描历史。')))return;
 const previous={pendingTracker:state.pendingTracker,trackerHiddenKeys:state.trackerHiddenKeys,trackerRecycleBin:state.trackerRecycleBin,inventory:state.inventory};
 const restored=targets.map(target=>{
  const source=sourceForDeletedTracker(target);
  const row=source||target; // Screenshot-grounded fallback only for a matching deletion tombstone.
  if(source&&Math.abs(Number(source.quantity)-target.quantity)>TOLERANCE)throw Error('ERP quantity does not match the deleted record');
  const entry={...trackerEntry(row,null),...('recordedAt' in row?row:{}),foundAt:'',foundWarehouse:'',foundLocation:'',foundLabel:'',multipleLocations:false};
  return {row:{...row,__currentStage:false},entry};
 });
 const keys=new Set(targets.map(trackerIdentity));
 const nextHidden=trackerHiddenKeys().filter(k=>!keys.has(k));
 const nextTracker=[...trackerRows(),...restored.map(x=>x.entry)];
 const existing=new Set((state.inventory||[]).map(keyOf));
 const nextInventory=(state.inventory||[]).slice();
 for(const x of restored){
  const k=keyOf(x.row);
  if(!existing.has(k)){nextInventory.push(x.row);existing.add(k)}
 }
 if(!nextInventory.length){msg(tr('找不到可恢复的 ERP 库存资料；未更改盘点数据。'));return}
 trackerDeletionBusy=true;
 try{
  state.pendingTracker=nextTracker;
  state.trackerHiddenKeys=nextHidden;
  state.trackerRecycleBin=trackerRecycleBin().filter(x=>!keys.has(trackerIdentity(x.entry)));
  state.inventory=persistTrackerMetadata(nextInventory,nextTracker,nextHidden,state.trackerRecycleBin);
  await saveStore();
  // Verify persistence before presenting success (IndexedDB / localStorage).
  const saved=await readStore();
  const savedKeys=new Set(saved?.pendingTracker?.map(trackerIdentity)||[]);
  if(!targets.every(r=>savedKeys.has(trackerIdentity(r))))throw Error('Restored entries were not saved to local storage');
  msg(tr('已恢复 ')+targets.length+tr(' 笔误删追踪记录，原 ERP 和扫码资料未改变。'));
 }catch(e){
  Object.assign(state,previous);
  console.error(e);
  msg(tr('恢复失败：')+(e?.message||String(e)));
 }finally{
  trackerDeletionBusy=false;
  selectedTrackerKeys.clear();
  render();
 }
}

function trackerMatchMap(ledger=trackerRows(),history=state.history){
 const found=new Map(),unresolved=ledger.filter(x=>!x.foundLabel);
 const byKey=new Map(unresolved.map(x=>[trackerIdentity(x),x]));
 for(const h of history){
  if(!isCounted(h))continue;
  let target=byKey.get(countedKey(h));
  if(!target){
   // The next ERP import can use a different ERP rack for a formerly pending
   // item. Only a UNIQUE part+lot+single-label weight candidate is safe.
   const candidate=unresolved.filter(x=>cleanCode(x.part)===cleanCode(h.part)&&
     (cleanCode(x.lot)===cleanCode(h.erpLot??h.lot)||(!x.lot&&cleanCode(x.part)===cleanCode(h.part)))&&
     Math.abs(round3(x.quantity-Number(h.weight)))<=TOLERANCE);
   if(candidate.length===1)target=candidate[0];
  }
  if(target&&!found.has(trackerIdentity(target)))found.set(trackerIdentity(target),{
   foundAt:h.at||'',foundWarehouse:h.actualWarehouse||'',foundLocation:h.actualLocation||'',
   foundLabel:h.label||'',foundWeight:Number(h.weight),multipleLocations:(h.actualLocations?.length||0)>1||(h.actualWarehouses?.length||0)>1
  });
 }
 return found;
}
function resolvedTracker(){
 const live=trackerMatchMap();
 return trackerRows().map(r=>{
  const merged={...r,...(r.foundLabel?{}:(live.get(trackerIdentity(r))||{}))};
  if(merged.foundLabel && (merged.foundWeight==null||merged.foundWeight==='')){
   const matched=state.history.find(h=>isCounted(h)&&h.label===merged.foundLabel&&cleanCode(h.part)===cleanCode(merged.part)
    &&Math.abs(round3(Number(h.weight)-Number(merged.quantity)))<=TOLERANCE);
   if(matched)merged.foundWeight=Number(matched.weight);
  }
  return merged;
 });
}
function pendingInventoryForHandoff(){
 const sums=scannedSum(),foundPreviouslyPending=trackerMatchMap();
 return state.inventory.filter(r=>{
  const k=keyOf(r);
  // A carried item found through a NEW ERP rack must not be carried again.
  if(foundPreviouslyPending.has(k))return false;
  return !(Math.abs(round3((sums.get(k)?.sum||0)-r.quantity))<=TOLERANCE&&sums.has(k));
 });
}
function buildTrackerForHandoff(){
 let ledger=resolvedTracker(),seen=new Set(ledger.map(trackerIdentity)),hidden=new Set(trackerHiddenKeys());
 for(const r of pendingInventoryForHandoff()){
  const k=trackerIdentity(r);
  if(!seen.has(k)&&!hidden.has(k)){ledger.push(trackerEntry(r,state.activeLocation));seen.add(k)}
 }
 return ledger;
}
function inventoryWithTracker(inventory,ledger){
 return persistTrackerMetadata(inventory,ledger,trackerHiddenKeys());
}
function trackerFromInventory(inventory){
 const v=inventory?.[0]?.__pendingTracker;
 return Array.isArray(v)?v:[];
}
function carryInventoryIntoNewReport(incoming){
 const existing=pendingInventoryForHandoff();
 const merged=incoming.map(r=>({...r,__currentStage:true})),map=new Map(merged.map((r,i)=>[keyOf(r),i]));
 for(const old of existing){
  const key=keyOf(old);
  if(map.has(key)){
   if(Math.abs(round3(merged[map.get(key)].quantity-old.quantity))>TOLERANCE)
    throw Error(tr('新报表与保留库存有相同料号、仓库、储位及批号，但数量不同。请核对后再导入。'));
  }else{map.set(key,merged.length);merged.push({...old,__currentStage:false})}
 }
 return merged;
}
// Exports and on-screen Reconciliation refer to the same CURRENT stage.
// Past pending rows are carried only for scan matching and PendingTracking.
function exportRows(){const sums=scannedSum();return currentStageInventory().map(r=>{let s=sums.get(keyOf(r))||{sum:0,count:0},diff=round3(s.sum-r.quantity);return {...r,scanned:s.sum,difference:diff,count:s.count,status:classify(r,s.sum)}})}
// Reconciliation Label No.: link only approved, counted QR scans to the
// exact ERP inventory row, including warehouse, location and ERP lot.
// Never infer from Part No. alone; pending or rejected scans have no label.
function reconciliationLabels(history){
 const byERP=new Map();
 for(const h of history){
  if(!isCounted(h)||!h.label)continue;
  const key=countedKey(h);
  if(!byERP.has(key))byERP.set(key,new Set());
  byERP.get(key).add(String(h.label));
 }
 return byERP;
}
function labelForERP(row,labelsByERP){return [...(labelsByERP.get(keyOf(row))||[])].join(', ')}
function csvCell(v){let s=String(v??'');if(!/^="\d{10,}"$/.test(s)&&(/^[=+@\t\r]/.test(s)||s.startsWith('-')&&!/^-\d+(?:\.\d+)?$/.test(s)))s="'"+s;return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
// Reconciliation is per ERP row. Only a SCANNED label whose actual warehouse
// AND one of its actual rack codes exactly match this ERP row may populate the
// matched-position field. Do not copy an entire multi-rack group into each row.
function matchedActualPosition(r,history){
 const wh=cleanCode(r.warehouse),loc=cleanCode(r.location);
 const matches=history.filter(h=>isCounted(h)&&cleanCode(h.part)===cleanCode(r.part)&&cleanCode(h.erpLot!==undefined&&h.erpLot!==null?h.erpLot:h.lot)===cleanCode(r.lot)
   &&cleanCode(h.erpWarehouse)===wh&&cleanCode(h.erpLocation)===loc&&savedWarehouses({warehouses:h.actualWarehouses,warehouse:h.actualWarehouse}).includes(wh)
   &&parseActualLocations(h.actualLocations?.length?h.actualLocations:h.actualLocation||'').includes(loc));
 return matches.length?wh+'/'+loc:'';
}
function matchedManualValue(r,history,field){
 const found=history.find(h=>isCounted(h)&&cleanCode(h.part)===cleanCode(r.part)&&cleanCode(h.erpLot!==undefined&&h.erpLot!==null?h.erpLot:h.lot)===cleanCode(r.lot)&&cleanCode(h.erpWarehouse)===cleanCode(r.warehouse)&&cleanCode(h.erpLocation)===cleanCode(r.location));
 return found?String(found[field]||''):'';
}
function locationExceptionCount(r,history){
 return history.filter(h=>isCounted(h)&&cleanCode(h.part)===cleanCode(r.part)&&cleanCode(h.erpLot!==undefined&&h.erpLot!==null?h.erpLot:h.lot)===cleanCode(r.lot)
   &&cleanCode(h.erpWarehouse)===cleanCode(r.warehouse)&&cleanCode(h.erpLocation)===cleanCode(r.location)
   &&['counted_variance','counted_multi','mismatch'].includes(h.status)).length;
}
// Excel automatically turns long all-numeric CSV fields into scientific
// notation. The formula contains ONLY validated digits and evaluates to text
// when opening the CSV directly in Excel; true XLSX exports use text cells.
function csvTextId(value){const s=String(value??'');return /^\d{10,}$/.test(s)?'="'+s+'"':s}
// V1.3.31: build operational reports in the currently selected UI language.
// ERP-owned product descriptions, specs, numbers and scanned QR values are never translated.
function reportEnglish(){return window.StockTakeI18n?.language==='en'}
function reportLabel(zh,en){return reportEnglish()?en:zh}
function reportState(key){
 const states={
  done:['完成','Complete'],pending:['未盘点','Not Counted'],short:['数量不足','Short Quantity'],over:['数量超出','Excess Quantity'],
  accepted:['已盘点','Counted'],counted_variance:['已盘点·位置差异','Counted - Location Variance'],counted_multi:['已盘点·多储位','Counted - Multiple Locations'],
  duplicate:['重复扫描','Duplicate Scan'],unmatched:['未找到对应库存','No ERP Match'],invalid:['二维码错误','Invalid QR'],
  mismatch:['数量不符','Quantity Mismatch'],ambiguous:['库存项目待选择','ERP Row Selection Required'],legacy:['旧记录需复核','Legacy Record - Review Required']
 };
 return reportLabel(...(states[key]||['异常','Exception']));
}
function reportScanState(h){
 if(outOfScopePriorScan(h))return reportLabel('旧 ERP 非追踪库存','Previous ERP - Not Tracked');
 if(h.quantityMismatch||(h.status==='mismatch'&&/数量|quantity|weight|净重/i.test(h.message||'')))return reportLabel('数量不符','Quantity Mismatch');
 if(COUNTABLE_STATUSES.has(h.status)&&!isCounted(h))return reportLabel('旧记录需复核','Legacy Record - Review Required');
 return reportState(h.status);
}
function reportERPNoLot(h){return h.erpLot!==undefined&&h.erpLot!==null?(h.erpLot||reportLabel('无批号','No Lot No.')):(h.lot||'')}
function reportExceptionNote(h){
 const original=String(h.message||'');
 if(!reportEnglish())return original;
 const translated=tr(original);
 if(!/[\u3400-\u9fff]/.test(translated))return translated;
 // Legacy and less-common diagnostics can contain untranslated dynamic fragments.
 // Keep the original in saved records, but present an English-only diagnostic in the export.
 const labels={unmatched:'No matching ERP inventory row for the scanned part/lot/weight.',duplicate:'Duplicate label; quantity was not counted again.',
  invalid:'The scanned QR data are invalid.',mismatch:'Scanned quantity does not match a single ERP inventory row.',
  counted_variance:'Counted; actual warehouse or location differs from ERP.',
  counted_multi:'Counted once; multiple actual locations require manual verification.',
  ambiguous:'Several ERP rows match; manual selection is required.',legacy:'Legacy scan requires verification.'};
 return labels[h.status]||'Please review this scan and its ERP/location details.';
}
function reportHeaders(){
 const L=reportLabel;
 return {
  reconciliation:[L('状态','Status'),L('料件编号','Part No.'),L('标签编号','Label No.'),L('品名','Description'),L('规格','Specification'),L('仓库','Warehouse'),L('储位','Location'),L('批号','Lot No.'),L('ERP库存数量（千克）','ERP Quantity (KG)'),L('已扫描数量（千克）','Scanned Quantity (KG)'),L('数量差异（千克）','Variance (KG)'),L('已扫描标签数','Scanned Labels'),L('储位异常标签数','Location Exception Labels'),L('实际仓库及储位（异常）','Actual Warehouse / Location (Exceptions)'),L('手动货架（仅供参考）','Manual Racking (Reference Only)'),L('手动排位（仅供参考）','Manual Row (Reference Only)'),L('备注','Remark')],
  scan:[L('扫描时间','Scanned At'),L('扫描状态','Status'),L('标签编号','Label No.'),L('料件编号','Part No.'),L('品名','Description'),L('规格','Specification'),L('ERP批号','ERP Lot No.'),L('二维码批号（参考）','QR Lot No. (Reference)'),L('二维码仓库（参考）','QR Warehouse (Reference)'),L('二维码储位（参考）','QR Location (Reference)'),L('ERP仓库','ERP Warehouse'),L('ERP储位','ERP Location'),L('ERP储位在实际清单中','ERP Location in Actual List'),L('净重（千克）','Net Weight (KG)'),L('ERP数量（千克）','ERP Quantity (KG)'),L('匹配单张标签重量（千克）','Matched Single Label Qty (KG)'),L('二维码与ERP数量差异（千克）','QR Minus ERP (KG)'),L('单张数量核对结果','Exact Quantity Result'),L('备注','Remark')]
 };
}
function exportCsv(){if(!state.inventory.length){msg('请先导入 ERP 报表');return}
 let head=reportHeaders().reconciliation;
 let history=state.history,labelsByERP=reconciliationLabels(history);
 let rows=exportRows().map(r=>[
  reportState(r.status),csvTextId(r.part),csvTextId(labelForERP(r,labelsByERP)),r.name,r.spec,r.warehouse,r.location,r.lot,
  displayNumber(r.quantity),displayNumber(r.scanned),displayNumber(r.difference),r.count,
  locationExceptionCount(r,history),matchedActualPosition(r,history),matchedManualValue(r,history,'manualRacking'),matchedManualValue(r,history,'manualRow'),''
 ]);
 let content='\uFEFF'+[head,...rows].map(r=>r.map(csvCell).join(',')).join('\r\n');
 revokeUrl(new Blob([content],{type:'text/csv;charset=utf-8'}),'TMC_Stock_Take_'+stamp()+'.csv');
 msg(reportLabel('已导出 CSV：料号保留完整数字。','CSV exported; full part numbers are preserved.'));
}
function xesc(v){return String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')}
function excelCol(i){let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s}
// XLSX styles: 0 normal, 1 header, 2 numeric, 3 plain-text ID,
// 4 completed/green, 5 over/red, 6 short/amber, 7 not-counted/gray.
function sheetXML(data,widths,opts={}){
 let cols=widths.map((w,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('');
 const textCols=new Set(opts.textColumns||[]);
 const statusStyles={done:4,over:5,short:6,pending:7};
 let rows=data.map((row,ri)=>'<row r="'+(ri+1)+'"'+(ri===0?' ht="28" customHeight="1"':'')+'>'+row.map((v,ci)=>{
  let ref=excelCol(ci)+(ri+1);
  let style=ri===0?1:(ci===0&&opts.statusKeys?statusStyles[opts.statusKeys[ri-1]]??0:textCols.has(ci)?3:0);
  // V1.3.37: write styled cells even when blank, so every exported grid cell
  // (including empty Remark cells) keeps its four visible borders.
  if(v===null||v===undefined||v==='')return '<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t></t></is></c>';
  if(ri>0&&typeof v==='number'&&Number.isFinite(v)&&!textCols.has(ci))return '<c r="'+ref+'" s="2"><v>'+v+'</v></c>';
  return '<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+xesc(v)+'</t></is></c>';
 }).join('')+'</row>').join('');
 let filter=data.length>1?'<autoFilter ref="A1:'+excelCol(data[0].length-1)+data.length+'"/>':'';
 return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="16"/><cols>'+cols+'</cols><sheetData>'+rows+'</sheetData>'+filter+'</worksheet>';
}
// Resolve Description and Specification for scan exports from the imported ERP.
// Prefer the ERP row stored with the scan; use unique part/lot details as fallback.
// Never guess if the part/lot resolves to conflicting product descriptions.
function exportScanProduct(h,inventory){
 const part=cleanCode(h.part||''),lot=cleanCode(h.erpLot!==undefined&&h.erpLot!==null?h.erpLot:h.lot||'');
 if(!part)return {name:'',spec:''};
 let candidates=inventory.filter(r=>cleanCode(r.part)===part&&cleanCode(r.lot)===lot);
 if(!candidates.length)return {name:'',spec:''};
 const warehouse=cleanCode(h.erpWarehouse||''),location=cleanCode(h.erpLocation||'');
 const match=candidates.filter(r=>(!warehouse||cleanCode(r.warehouse)===warehouse)&&(!location||cleanCode(r.location)===location));
 if(match.length)candidates=match;
 // If there are multiple candidates, include a description/spec only if unambiguous.
 const productKeys=new Set(candidates.map(r=>JSON.stringify([r.name||'',r.spec||''])));
 if(productKeys.size!==1)return {name:'',spec:''};
 const r=candidates[0];return {name:r.name||'',spec:r.spec||''};
}
async function exportExcel(){if(!state.inventory.length){msg('请先导入 ERP 报表');return}
 try{
 const rows=exportRows(),history=state.history,qtyChecks=historicalQuantityChecks();
 const counts={done:rows.filter(r=>r.status==='done').length,pending:rows.filter(r=>r.status==='pending').length,short:rows.filter(r=>r.status==='short').length,over:rows.filter(r=>r.status==='over').length};
 const L=reportLabel,headers=reportHeaders(),labelsByERP=reconciliationLabels(history);
 const summary=[
  [L('盘点汇总','Stock Take Summary'),L('数值','Value'),L('备注','Remark')],
  [L('ERP报表文件','ERP File'),state.reportName],
  [L('导入时间','Import Time'),state.importedAt],
  [L('导出时间','Export Time'),now()],
  [L('ERP库存项目数','ERP Inventory Lines'),rows.length],
  [L('已完成项目数','Completed'),counts.done],
  [L('尚未盘点项目数','Not Yet Counted'),counts.pending],
  [L('单张数量不符记录数','Single-Label Quantity Mismatches'),history.filter(h=>h.quantityMismatch||(h.status==='mismatch'&&/数量|quantity|weight|净重/i.test(h.message||''))).length],
  [L('数量超出项目数','Over Quantity'),counts.over],
  [L('有效扫描数（含储位差异）','Counted Scans (Incl. Location Variances)'),history.filter(isCounted).length],
  [L('需要复核记录数','Records Requiring Review'),history.filter(h=>!isCounted(h)||h.status!=='accepted').length],
  [L('已计入的储位差异记录数','Counted Location Variances'),history.filter(h=>isCounted(h)&&h.status==='counted_variance').length],
  [L('已计入的多储位记录数','Counted Multi-Location Groups'),history.filter(h=>isCounted(h)&&h.status==='counted_multi').length],
  [L('无法唯一分配的ERP项目数','Ambiguous ERP Rows'),history.filter(h=>h.status==='ambiguous').length],
  [L('需重新核对的旧扫描数','Legacy Scans Requiring Review'),history.filter(h=>COUNTABLE_STATUSES.has(h.status)&&!isCounted(h)).length],
  [L('数量允许误差（千克）','Quantity Tolerance (KG)'),TOLERANCE],
  [L('数据来源','Data Source'),window.TMCCloud?.isActive()?L('云端数据库','Supabase Cloud'):L('本机浏览器数据','Local Browser Data')],
  [L('多实际储位扫描组数','Multiple Actual Location Groups'),history.filter(h=>h.actualLocations?.length>1&&h.status!=='duplicate').length],
  [L('多实际仓库扫描组数','Multiple Actual Warehouse Groups'),history.filter(h=>savedWarehouses({warehouses:h.actualWarehouses,warehouse:h.actualWarehouse}).length>1&&h.status!=='duplicate').length],
  [L('盘点规则说明','Stock Take Rules'),L('一笔ERP库存只对应一张标签；严格核对料号、批号及单张净重，不累计不同标签的重量。无ERP批号时按无批号规则核对。','ONE ERP inventory row matches ONE QR label. Check part number, lot (when present) and single-label net weight. Never combine weights from different labels. Blank ERP lots use the no-lot matching rule.')]
 ];
 const rec=[headers.reconciliation,...rows.map(r=>[reportState(r.status),r.part,labelForERP(r,labelsByERP),r.name,r.spec,r.warehouse,r.location,r.lot,r.quantity,r.scanned,r.difference,r.count,locationExceptionCount(r,history),matchedActualPosition(r,history),matchedManualValue(r,history,'manualRacking'),matchedManualValue(r,history,'manualRow'),''])];
 const scan=[headers.scan,...history.map((h,i)=>{const product=exportScanProduct(h,state.inventory);return [h.at,reportScanState(h),h.label||'',h.part||'',product.name,product.spec,reportERPNoLot(h),h.lot||'',h.warehouse||'',h.location||'',h.erpWarehouse||'',h.erpLocation||'',h.positionChecks?(h.positionChecks.erpInActual?L('是','Yes'):L('否','No')):'',Number.isFinite(h.weight)?h.weight:'',qtyChecks[i]?.erp??'',qtyChecks[i]?.scanned??'',qtyChecks[i]?.diff??'',qtyChecks[i]?(qtyChecks[i].valid?L('符合','Match'):L('不符合','Not Matched')):'','']})];

 const trackingBase=resolvedTracker(),trackSeen=new Set(trackingBase.map(trackerIdentity)),hiddenTracker=new Set(trackerHiddenKeys());
 // Before the first handoff, provide a useful pending snapshot. Once a
 // tracking ledger exists, keep it exclusive to PREVIOUSLY retained items:
 // new-stage pending rows belong to Reconciliation, not PendingTracking.
 if(!trackingBase.length&&!state.inventory.some(r=>r.__currentStage===false)){
  for(const r of rows.filter(r=>r.status!=='done')){
   if(!trackSeen.has(trackerIdentity(r))&&!hiddenTracker.has(trackerIdentity(r))){trackingBase.push(trackerEntry(r,state.activeLocation));trackSeen.add(trackerIdentity(r));}
  }
 }
 const pendingSheet=[
  [L('追踪状态','Tracking Status'),L('料件编号','Part No.'),L('品名','Description'),L('规格','Specification'),L('原ERP仓库','Original ERP Warehouse'),L('原ERP储位','Original ERP Location'),L('批号','Lot No.'),L('ERP数量（千克）','ERP Qty (KG)'),L('原盘点仓库','Previous Stock Take Warehouse'),L('原盘点储位','Previous Stock Take Location'),L('发现的仓库','Found Warehouse'),L('发现的储位','Found Location'),L('标签编号','Label No.'),L('找到时间','Found At'),L('备注','Remark')],
  ...trackingBase.map(r=>[r.foundLabel?(r.multipleLocations?L('已找到·多储位待确认','Found - Multiple Locations to Verify'):L('已找到','Found')):L('未盘点','Not Counted'),r.part,r.name,r.spec,r.warehouse,r.location,r.lot,r.quantity,r.sourceWarehouse,r.sourceLocation,r.foundWarehouse||'',r.foundLocation||'',r.foundLabel||'',r.foundAt||'',''])
 ];
 const sheets=[
  [L('汇总','Summary'),summary.map(row=>row.length===2?[...row,'']:row),[29,53,36]],
  [L('库存核对','Reconciliation'),rec,[17,23,18,43,40,16,18,22,18,20,20,16,20,38,22,22,36],{textColumns:[1,2,7],statusKeys:rows.map(r=>r.status)}],
  [L('扫描记录','ScanHistory'),scan,[23,17,17,21,43,40,20,20,16,18,18,18,17,19,23,25,25,22,36],{textColumns:[2,3,6,7,8]}],
  [L('未盘点追踪','PendingTracking'),pendingSheet,[27,23,44,38,21,22,22,20,22,25,23,30,18,23,36],{textColumns:[1,4,5,6,8,9,10,11,12],statusKeys:trackingBase.map(r=>r.foundLabel?'done':'pending')}]
 ];
 const zip=new JSZip();
 zip.file('[Content_Types].xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>');
 zip.file('_rels/.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
 zip.file('xl/workbook.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView/></bookViews><sheets>'+sheets.map(([name],i)=>'<sheet name="'+xesc(name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>');
 zip.file('xl/_rels/workbook.xml.rels','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rId'+(sheets.length+1)+'" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
 zip.file('xl/styles.xml','<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="6"><font><sz val="11"/><name val="Aptos"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Aptos"/></font><font><b/><sz val="11"/><color rgb="FF076B4C"/><name val="Aptos"/></font><font><b/><sz val="11"/><color rgb="FFAE1B35"/><name val="Aptos"/></font><font><b/><sz val="11"/><color rgb="FF8B590C"/><name val="Aptos"/></font><font><sz val="11"/><color rgb="FF64748B"/><name val="Aptos"/></font></fonts><fills count="7"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF123454"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFE2E5"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF0C9"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF0F3F8"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD2DCE7"/></left><right style="thin"><color rgb="FFD2DCE7"/></right><top style="thin"><color rgb="FFD2DCE7"/></top><bottom style="thin"><color rgb="FFD2DCE7"/></bottom><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8"><xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="2" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="3" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="4" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="5" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
 sheets.forEach(([,data,widths,opts],i)=>zip.file('xl/worksheets/sheet'+(i+1)+'.xml',sheetXML(data,widths,opts)));
 // A genuine Office Open XML spreadsheet is a ZIP *container* internally.  Wrap
 // it with the XLSX media type, rather than JSZip's default application/zip.
 // This downloads ONE workbook (four tabs), never separate sheet files.
 const bytes=await zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:6}});
 if(bytes.length<4||bytes[0]!==0x50||bytes[1]!==0x4b||bytes[2]!==0x03||bytes[3]!==0x04)throw Error('Excel 工作簿格式验证失败');
 const xlsxType='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
 const workbook=new Blob([bytes],{type:xlsxType});
 revokeUrl(workbook,'TMC_Stock_Take_'+stamp()+'.xlsx');
 msg(reportLabel('已下载 Excel 文件，内含四个工作表（含未盘点追踪）。请直接用表格软件打开，不要解压。','Excel (.xlsx) downloaded with 4 worksheets, including PendingTracking. Open it in Microsoft Excel or Excel Online; do not unzip.'));
 return true;
 }catch(e){console.error(e);msg('Excel 导出失败：'+e.message);return false}
}
// End only the current physical location session. Never delete scans or ERP rows.
// The workbook is a cumulative snapshot; the next location continues the same ERP task.
async function finishLocationAndMoveNext(){
 const btn=$('finishLocationBtn');
 if(!state.inventory.length||!state.activeLocation){msg('请先导入 ERP 并确认当前盘点位置');return}
 if(pendingERPScan){msg('请先完成或取消待选择的 ERP 库存项目');return}
 const pending=pendingInventoryForHandoff();
 if(!pending.length){msg('所有 ERP 项目已盘点，没有可转到下一储位的未盘点记录。');return}
 if(!withConfirm('将导出四份工作表的 Excel，并建立只保留未盘点库存的新盘点阶段。原阶段的已完成记录保存在本次 Excel 中，云端旧阶段也保留在历史任务里。请确保备份成功后再继续。'))return;
 btn.disabled=true;
 try{
  const ok=await exportExcel();
  if(!ok){msg('Excel 导出失败；原盘点资料未清空。');return}
  const ledger=buildTrackerForHandoff();
  const incoming=inventoryWithTracker(pending.map(r=>({...r,__currentStage:false})),ledger);
  await stopCamera();closeERPChoice();
  if(window.TMCCloud?.isActive()){
   // Cloud creates a new batch, preserving the previous scans in the former
   // batch. No database table migrations are needed.
   const saved=await window.TMCCloud.importInventory({inventory:incoming,reportName:'Pending from '+(state.reportName||'ERP'),importedAt:now()});
   if(!saved){msg('交接已取消，原盘点任务没有更动。');return}
   state.pendingTracker=ledger;
  }else{
   state.archivedSessions=[...(state.archivedSessions||[]),{at:now(),reportName:state.reportName,inventory:state.inventory,history:state.history}];
   state.pendingTracker=ledger;
   state.inventory=incoming;state.history=[];state.nextId=1;state.reportName='Pending from '+(state.reportName||'ERP');state.importedAt=now();
  }
  state.activeLocation=null;
  await saveStore();
  for(const id of ['actualWarehouse','actualLocation','manualRacking','manualRow','quickRacking','quickRow'])$(id).value='';
  updatePositionUI();quickSwitchUI(true);render();renderComparison(null);
  window.TMCPageNav?.activate('import');$('actualWarehouse').focus({preventScroll:true});
  msg('交接完成：只保留未盘点库存。可设置下一储位或上传下一份 ERP 报表；未盘点追踪表会记录找到的实际位置。');
 }catch(e){console.error(e);msg('交接失败，原数据未主动清除：'+e.message)}
 finally{btn.disabled=!state.activeLocation||!state.inventory.length}
}
function exportJson(){revokeUrl(new Blob([JSON.stringify({version:2,exportedAt:now(),state},null,2)],{type:'application/json'}),'TMC_StockTake_Backup_'+stamp()+'.json');msg('JSON 备份已下载')}
async function importJson(file){if(window.TMCCloud?.isActive()){msg('云端模式不直接恢复 JSON，请先退出云端并在本机模式恢复。');$('backupInput').value='';return}
 try{let obj=JSON.parse(await file.text());let incoming=obj.state||obj;if(!Array.isArray(incoming.inventory)||!Array.isArray(incoming.history))throw Error('备份格式不正确');
 if(!withConfirm('恢复 JSON 备份会覆盖目前报表与盘点记录。确定继续？'))return;
 state={version:2,inventory:incoming.inventory,history:incoming.history.map(h=>(!incoming.version||incoming.version<2)&&h.status==='accepted'?{...h,status:'legacy',message:'旧版未验证实际位置；需重新盘点'}:h),reportName:incoming.reportName||'',importedAt:incoming.importedAt||'',nextId:incoming.nextId||1,activeLocation:incoming.version>=2?incoming.activeLocation||null:null,pendingTracker:incoming.pendingTracker||trackerFromInventory(incoming.inventory),trackerHiddenKeys:incoming.trackerHiddenKeys||trackerHiddenFromInventory(incoming.inventory),trackerRecycleBin:incoming.trackerRecycleBin||trackerRecycleFromInventory(incoming.inventory),archivedSessions:incoming.archivedSessions||[]};
  state.nextId=Math.max(0,...state.history.map(x=>Number(x.id)||0))+1;
  await saveStore();restorePositionInputs();render();msg('成功恢复 '+state.inventory.length+' 项库存和 '+state.history.length+' 笔扫描记录');
 }catch(e){msg('备份恢复失败：'+e.message)}finally{$('backupInput').value=''}}
async function deleteHistory(id){const found=state.history.find(h=>h.id===id);if(!found||!withConfirm('删除这笔 '+(found.label||'异常')+' 扫描记录？有效记录的重量会重新计算。'))return;
 if(window.TMCCloud?.isActive()){try{await window.TMCCloud.deleteScan(found.cloudId);notice('云端记录已删除','已同步盘点重量。','warn')}catch(e){msg('删除失败：'+e.message)}return}
 state.history=state.history.filter(h=>h.id!==id);await saveStore();render();notice('记录已删除','盘点重量已经重新计算。','warn')}
async function undo(){if(!state.history.length){msg('暂无扫描记录可以撤销');return}let last=state.history[state.history.length-1];if(!withConfirm('撤销最后扫描记录 Label '+(last.label||'(无效QR)')+'？'))return;
 if(window.TMCCloud?.isActive()){try{await window.TMCCloud.deleteScan(last.cloudId);notice('云端扫描已撤销','已同步到所有设备。','warn')}catch(e){msg('撤销失败：'+e.message)}return}
 state.history.pop();await saveStore();render();notice('已撤销扫描','最近一笔扫描记录已经移除。','warn')}
async function clearScans(){if(!state.history.length){msg('没有需要清空的扫描记录');return}if(!withConfirm('清空 '+state.history.length+' 笔扫描记录？ERP 报表将保留，无法撤销。'))return;
 if(window.TMCCloud?.isActive()){try{await window.TMCCloud.clearScans();notice('已清空云端扫描','此操作已同步到其他设备。','warn')}catch(e){msg('清空失败：'+e.message)}return}
 state.history=[];await saveStore();render();notice('已清空扫描','ERP 库存资料保留，可以重新盘点。','warn')}
async function clearAll(){if(!state.inventory.length&&!state.history.length){msg('目前没有盘点资料');return}if(!withConfirm('确定删除本机 ERP 报表以及所有扫描记录？建议先导出 Excel/JSON 备份。'))return;
 if(window.TMCCloud?.isActive()){if(!withConfirm('云端模式：此操作将删除当前账号的所有盘点任务及扫描记录，所有设备都会受到影响。确定永久删除？'))return;try{await window.TMCCloud.clearAll();notice('已清空云端盘点','所有设备上的云端盘点任务已删除。','warn')}catch(e){msg('清空云端失败：'+e.message)}return}
 await stopCamera();closeERPChoice();state={version:2,inventory:[],history:[],reportName:'',importedAt:'',nextId:1,activeLocation:null,pendingTracker:[],trackerHiddenKeys:[],trackerRecycleBin:[]};await saveStore();restorePositionInputs();render();notice('盘点资料已清空','请重新导入 ERP 库存报表。','warn')}
function photoError(){msg('本浏览器未提供照片 QR 识别功能。请改用 Chrome Android 相机或 2D 扫描枪。')}
async function detectPhoto(file){if(!file)return;
 try{if(!('BarcodeDetector'in window))return photoError();const bmp=await createImageBitmap(file);let dec=new BarcodeDetector({formats:['qr_code']});let found=await dec.detect(bmp);bmp.close?.();if(!found.length)throw Error('照片内未侦测到清晰的 QR Code');await performScan(found[0].rawValue)}catch(e){msg('照片读取失败：'+e.message)}finally{$('photoInput').value=''}
}
async function stopCamera(){if(videoFrame)cancelAnimationFrame(videoFrame);videoFrame=null;if(cameraStream){for(const t of cameraStream.getTracks())t.stop();cameraStream=null}
 $('scannerPanel').classList.remove('active');$('cameraBtn').textContent='开启相机扫描';$('cameraVideo').srcObject=null;}
async function scanFrames(){if(!cameraStream)return;
 try{let video=$('cameraVideo');if(video.readyState>=2&&!scanLock&&!pendingERPScan){let rs=await detector.detect(video);if(rs.length){let value=rs[0].rawValue,t=Date.now();if(value&&(value!==lastScanText||t-lastScanAt>12000)){
 lastScanText=value;lastScanAt=t;scanLock=true;await performScan(value);scanLock=false;
 }}}
 }catch(e){console.warn('Camera QR detection:',e)}
 if(cameraStream)videoFrame=requestAnimationFrame(scanFrames)
}
async function toggleCamera(){if(cameraStream){await stopCamera();return}
 if(!state.inventory.length){msg('请先导入 ERP 库存报表');return}
 try{physicalPosition()}catch(e){msg(e.message);return}
 if(!window.isSecureContext){msg('相机需要 HTTPS；请部署至 GitHub Pages，再用手机打开');return}
 if(!('BarcodeDetector'in window)){msg('此浏览器不支持内建 QR 识别。请使用新版 Android Chrome 或扫描枪。');return}
 if(!navigator.mediaDevices?.getUserMedia){msg('无法使用相机，请检查浏览器权限');return}
 try{detector=new BarcodeDetector({formats:['qr_code']});cameraStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1280},height:{ideal:720}},audio:false});
 $('cameraVideo').srcObject=cameraStream;await $('cameraVideo').play();$('scannerPanel').classList.add('active');$('cameraBtn').textContent='关闭相机';scanFrames();
 }catch(e){await stopCamera();msg('相机无法启动：'+(e.name==='NotAllowedError'?'请允许浏览器使用相机':e.message))}
}
function addBackupButtons(){let buttons=document.querySelector('#page-management .headrow>.buttons');let btn=document.createElement('button');btn.className='btn';btn.textContent=tr('↓ JSON 备份');btn.id='backupBtn';
 let trigger=document.createElement('label');trigger.className='btn';trigger.textContent=tr('↑ 恢复 JSON');trigger.htmlFor='backupInput';
 let input=document.createElement('input');input.type='file';input.accept='.json,application/json';input.id='backupInput';input.hidden=true;buttons.insertBefore(btn,$('resetAll'));buttons.insertBefore(trigger,$('resetAll'));buttons.append(input);
 btn.addEventListener('click',exportJson);input.addEventListener('change',()=>importJson(input.files[0]));
}
function hookEvents(){addBackupButtons();$('reportFile').addEventListener('change',e=>filePicked(e.target.files[0]));$('confirmImport').addEventListener('click',confirmImport);
 $('cancelImport').addEventListener('click',()=>{parsed=null;$('mappingPanel').classList.remove('show')});
 $('demoBtn').addEventListener('click',async()=>{dataFile='Sample_ERP_Report.csv';parsed={current:candidateSheet({name:'Demo',rows:[['料件編號','品名','規格','倉庫編號','儲位','批號','庫存數量','庫存單位'],['5899951013108','Sweep keep Sample (-35 mesh)-Slag TRC-Mixed','Mixed','L002','3A1-113','20260617','190.300','KG']]})};showMapping();msg(tr('示例报表已读取，请确认导入'))});
 $('actualWarehouse').addEventListener('input',updatePositionUI);$('actualLocation').addEventListener('input',updatePositionUI);$('manualRacking').addEventListener('input',updatePositionUI);$('manualRow').addEventListener('input',updatePositionUI);
 $('confirmPosition').addEventListener('click',confirmPhysicalPosition);
 $('erpPositionPrefillBtn').addEventListener('click',()=>prefillPositionFromCurrentERP(true));
 $('finishLocationBtn').addEventListener('click',()=>{void finishLocationAndMoveNext()});
 $('quickRacking').addEventListener('input',quickSwitchChanged);$('quickRow').addEventListener('input',quickSwitchChanged);
 $('quickConfirmPosition').addEventListener('click',confirmQuickSwitch);
 for(const id of ['quickRacking','quickRow'])$(id).addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('quickConfirmPosition').click()}});
 $('actualWarehouse').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('confirmPosition').click()}});
 $('actualLocation').addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();$('confirmPosition').click()}});
 // A keyboard-wedge scanner may transmit a net weight with 3 or 6 decimal places.
 // The exact-length rule prevents a 6-decimal QR from being saved after only 3 digits.
 // No debounce/timer is used. A terminator Enter remains an immediate fallback.
 const scanInput=$('scanInput');
 const scannerMode=$('scannerContinuousMode');
 const scannerFocusStatus=$('scannerFocusStatus');
 const scannerModeKey='tmc-scanner-continuous-mode-v1349';
 try{scannerMode.checked=localStorage.getItem(scannerModeKey)!=='off'}catch(_){}
 const scanPageActive=()=>!$('page-scan').hidden;
 const refreshScannerMode=()=>{
   const enabled=scannerMode.checked;
   // inputmode=none suppresses Android soft keyboard without blocking most hardware HID scanners.
   // Turn continuous mode off to type using the tablet's on-screen keyboard.
   scanInput.setAttribute('inputmode',enabled?'none':'text');
   scanInput.classList.toggle('scanner-focus-active',enabled);
   scannerFocusStatus.textContent=tr(enabled?'扫描输入已就绪':'手动输入模式');
   scannerFocusStatus.classList.toggle('off',!enabled);
 };
 const focusScanner=()=>{
   if(!scannerMode.checked||!scanPageActive()||pendingERPScan||document.hidden)return;
   // Do not steal focus while an operator is typing into another field.
   const active=document.activeElement;
   if(active&&active!==scanInput&&/^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)&&active!==scannerMode)return;
   try{scanInput.focus({preventScroll:true})}catch(_){scanInput.focus()}
 };
 refreshScannerMode();
 scannerMode.addEventListener('change',()=>{
   try{localStorage.setItem(scannerModeKey,scannerMode.checked?'on':'off')}catch(_){}
   refreshScannerMode();if(scannerMode.checked)focusScanner();else scanInput.blur();
 });
 document.addEventListener('tmc:pagechange',e=>{if(e.detail?.page==='scan')focusScanner()});
 window.addEventListener('focus',focusScanner);
 // Some tablet browsers release the input when scrolling or tapping outside controls.
 // Restore it only for non-interactive taps inside the scanning panel.
 $('scanInput').closest('.card')?.addEventListener('pointerup',e=>{
   if(!scannerMode.checked||e.target.closest('button,a,label,input,textarea,select,[role=button]'))return;
   focusScanner();
 });
 const precisionSelect=$('scannerWeightPrecision');
 const precisionStorageKey='tmc-scanner-weight-precision-v1328';
 try{const saved=localStorage.getItem(precisionStorageKey);if(['auto','3','6'].includes(saved))precisionSelect.value=saved}catch(_){}
 precisionSelect.addEventListener('change',()=>{try{localStorage.setItem(precisionStorageKey,precisionSelect.value)}catch(_){};scanInput.focus({preventScroll:true})});
 let scannerSubmitting=false;
 const completeScannerQR=value=>{
   const parts=String(value).trim().split('|').map(x=>x.trim());
   if(parts.length!==6||parts.some(x=>!x))return false;
   const weight=parts[5];
   let digits=precisionSelect.value;
   if(digits==='auto'){
     // Lightweight labels such as .169456 or 0.169456 normally carry 6 decimals.
     // Other legacy labels such as 190.300 normally carry 3 decimals.
     digits=/^(?:0)?\./.test(weight)?'6':'3';
   }
   if(digits==='6'?!/^(?:\d+)?\.\d{6}$/.test(weight):!/^(?:\d+)?\.\d{3}$/.test(weight))return false;
   try{parseScan(value);return true}catch(_){return false}
 };
 const submitScannerInput=async(force=false)=>{
   if(scannerSubmitting)return;
   if(pendingERPScan){if(force)msg('请先选择上一笔扫描对应的 ERP 库存项目');return}
   const value=scanInput.value.trim();
   if(!value){if(force)msg('请输入 QR 标签内容');return}
   if(!force&&!completeScannerQR(value))return;
   scannerSubmitting=true;
   scanInput.value='';
   window.StockTakeSound?.unlock();
   try{await performScan(value)}
   finally{
     scannerSubmitting=false;
     if(!pendingERPScan){
       if(scannerMode.checked)focusScanner();
       // A second scanner can type while the previous scan is being saved.
       // Preserve that text and process it if it is already complete.
       if(completeScannerQR(scanInput.value))void submitScannerInput(false);
     }
   }
 };
 $('cameraBtn').addEventListener('click',()=>{window.StockTakeSound?.unlock();toggleCamera()});
 $('scanBtn').addEventListener('click',()=>{void submitScannerInput(true)});
 scanInput.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();void submitScannerInput(true)}});
 scanInput.addEventListener('input',()=>{
   if(!scannerSubmitting&&!pendingERPScan&&completeScannerQR(scanInput.value))void submitScannerInput(false);
 });
 $('erpChoicePanel').addEventListener('click',e=>{let b=e.target.closest('[data-erp-choice]');if(b){void confirmERPChoice(Number(b.dataset.erpChoice)).finally(()=>focusScanner());return}if(e.target.closest('#cancelErpChoice')){closeERPChoice();focusScanner()}});
 $('photoInput').addEventListener('change',e=>detectPhoto(e.target.files[0]));
 $('demoScanBtn').addEventListener('click',()=>performScan('NO.009998|L002|3A1-113|20260617|5899951013108|190.300'));
 $('undoBtn').addEventListener('click',undo);$('resetAll').addEventListener('click',clearAll);$('clearScans').addEventListener('click',clearScans);
 $('exportCsv').addEventListener('click',exportCsv);$('exportExcel').addEventListener('click',exportExcel);
 $('searchInventory').addEventListener('input',render);$('statusFilter').addEventListener('change',e=>{invFilter=e.target.value;render()});
 $('historyFilter').addEventListener('change',render);
 $('crossTrackerFilter').addEventListener('change',renderCrossTracker);
 $('crossTrackerBody').addEventListener('change',e=>{
  const el=e.target.closest('input[data-tracker-select]');if(!el||trackerDeletionBusy)return;
  const key=decodeURIComponent(el.dataset.trackerSelect);
  selectedTrackerRowKey=key;
  if(el.checked)selectedTrackerKeys.add(key);else selectedTrackerKeys.delete(key);
  updateTrackerSelectionUI();
 });
 function chooseTrackerRow(target){
  const row=target.closest('tr[data-tracker-row-id]');
  if(!row||!$('crossTrackerBody').contains(row))return;
  selectedTrackerRowKey=decodeURIComponent(row.dataset.trackerRowId);
  for(const item of $('crossTrackerBody').querySelectorAll('tr[data-tracker-row-id]')){
   const active=item===row;
   item.classList.toggle('tracker-active',active);
   item.setAttribute('aria-selected',String(active));
  }
 }
 $('crossTrackerBody').addEventListener('click',e=>{
  const row=e.target.closest('tr[data-tracker-row-id]');
  if(row)chooseTrackerRow(row);
 });
 $('crossTrackerBody').addEventListener('keydown',e=>{
  if(e.key==='Enter'||e.key===' '){
   const row=e.target.closest('tr[data-tracker-row-id]');
   if(row){e.preventDefault();chooseTrackerRow(row)}
  }
 });
 $('trackerSelectAll').addEventListener('change',e=>{
  if(trackerDeletionBusy)return;
  const keys=visibleTrackerRows().map(trackerIdentity);
  for(const key of keys){if(e.target.checked)selectedTrackerKeys.add(key);else selectedTrackerKeys.delete(key)}
  updateTrackerSelectionUI();
 });
 $('trackerClearSelection').addEventListener('click',()=>{selectedTrackerKeys.clear();updateTrackerSelectionUI()});
 $('trackerBulkDelete').addEventListener('click',()=>{void deleteSelectedTrackerEntries()});
 $('trackerRestoreAccidental').addEventListener('click',()=>{void restoreAccidentallyDeletedTrackerEntries()});
 $('trackerRecycleToggle').addEventListener('click',()=>{
  const panel=$('trackerRecyclePanel');panel.hidden=!panel.hidden;
  $('trackerRecycleToggle').setAttribute('aria-expanded',String(!panel.hidden));
  renderTrackerRecycleBin();
 });
 $('trackerRecycleBody').addEventListener('change',e=>{
  const el=e.target.closest('input[data-recycle-key]');if(!el||trackerDeletionBusy)return;
  const key=decodeURIComponent(el.dataset.recycleKey);
  if(el.checked)selectedRecycleKeys.add(key);else selectedRecycleKeys.delete(key);
  renderTrackerRecycleBin();
 });
 $('trackerRecycleSelectAll').addEventListener('change',e=>{
  if(trackerDeletionBusy)return;
  for(const x of trackerRecycleBin()){
   const k=trackerIdentity(x.entry);
   if(e.target.checked)selectedRecycleKeys.add(k);else selectedRecycleKeys.delete(k);
  }
  renderTrackerRecycleBin();
 });
 $('trackerRecycleRestore').addEventListener('click',()=>{void restoreTrackerFromRecycleBin()});
 $('trackerRecyclePurge').addEventListener('click',()=>{void purgeTrackerRecycleBin()});
 $('crossTrackerDetailsBtn').addEventListener('click',()=>{
  const panel=$('crossTrackerDetails'),next=panel.hidden;
  panel.hidden=!next;
  $('crossTrackerDetailsBtn').setAttribute('aria-expanded',String(next));
  $('crossTrackerDetailsBtn').textContent=tr(next?'收起追踪明细':'查看追踪明细');
  if(next){renderCrossTracker();panel.scrollIntoView({behavior:'smooth',block:'start'})}
 });
 attachSortHeader('inventoryBody',inventorySortFields,inventorySort);
 attachSortHeader('historyBody',historySortFields,historySort);
 $('showDiscrepancy').addEventListener('click',()=>{invFilter='issues';$('statusFilter').value='all';render()});
 $('showAllRows').addEventListener('click',()=>{invFilter='all';$('statusFilter').value='all';$('searchInventory').value='';render()});
 $('toggleRecon').addEventListener('click',()=>{const wrap=$('reconTableWrap');const hidden=!wrap.hidden;wrap.hidden=hidden;$('toggleRecon').textContent=tr(hidden?'显示':'隐藏')});
 $('scanComparison').addEventListener('click',e=>{if(e.target.closest('#hideComparisonBtn'))renderComparison(null)});
 // Clicking/tapping a reconciliation row only selects it visually; it never scans or changes ERP quantities.
 function chooseInventoryRow(target){
  const row=target.closest('tr[data-erp-row-key]');
  if(!row||!$('inventoryBody').contains(row))return;
  selectedInventoryRowKey=decodeURIComponent(row.dataset.erpRowKey);
  for(const item of $('inventoryBody').querySelectorAll('tr[data-erp-row-key]')){
   const selected=item===row;
   item.classList.toggle('erp-row-selected',selected);
   item.setAttribute('aria-selected',String(selected));
  }
 }
 $('inventoryBody').addEventListener('click',e=>chooseInventoryRow(e.target));
 $('inventoryBody').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();chooseInventoryRow(e.target)}});
 // Select the scan record without altering its data. Delete remains a separate action.
 function chooseHistoryRow(target){
  const row=target.closest('tr[data-history-row-id]');
  if(!row||!$('historyBody').contains(row))return;
  selectedHistoryRowKey=decodeURIComponent(row.dataset.historyRowId);
  for(const item of $('historyBody').querySelectorAll('tr[data-history-row-id]')){
   const selected=item===row;
   item.classList.toggle('history-row-selected',selected);
   item.setAttribute('aria-selected',String(selected));
  }
 }
 $('historyBody').addEventListener('click',e=>{
  const btn=e.target.closest('button[data-delete-id]');
  if(btn){deleteHistory(Number(btn.dataset.deleteId));return}
  chooseHistoryRow(e.target);
 });
 $('historyBody').addEventListener('keydown',e=>{
  if((e.key==='Enter'||e.key===' ')&&!e.target.closest('button')){
   const row=e.target.closest('tr[data-history-row-id]');
   if(row){e.preventDefault();chooseHistoryRow(row)}
  }
 });
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;$('installBtn').hidden=false});
 $('installBtn').addEventListener('click',async()=>{if(!deferredInstall)return;deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$('installBtn').hidden=true});
 window.addEventListener('pagehide',stopCamera);
}

// V1.3 Cloud bridge. Local state is isolated from server-side stock-take batches.
// Cloud writes go to Supabase first; only committed server records are counted.
window.StockTakeCore={
  getState:()=>state,
  applyRemote:remote=>{
    const previousImport=state.reportName+'|'+state.importedAt;
    const changedImport=previousImport!==remote.reportName+'|'+remote.importedAt;
    // A different cloud ERP report must never inherit confirmation of an older physical area.
    const position=changedImport?null:state.activeLocation;
    state={...state,...remote,pendingTracker:trackerFromInventory(remote.inventory),trackerHiddenKeys:trackerHiddenFromInventory(remote.inventory),trackerRecycleBin:trackerRecycleFromInventory(remote.inventory),activeLocation:position};
    if(changedImport)restorePositionInputs();
    else quickSwitchUI(false);
    render();renderComparison(null);
  },
  setPosition:position=>{state.activeLocation=position;restorePositionInputs()},
  restoreLocal:async()=>{
    const restored=await readStore();
    state=restored&&Array.isArray(restored.inventory)&&Array.isArray(restored.history)?{...state,...restored}:{version:2,inventory:[],history:[],reportName:'',importedAt:'',nextId:1,activeLocation:null,pendingTracker:[],trackerHiddenKeys:[],trackerRecycleBin:[]};
    state.trackerHiddenKeys=state.trackerHiddenKeys||trackerHiddenFromInventory(state.inventory);
    state.trackerRecycleBin=state.trackerRecycleBin||trackerRecycleFromInventory(state.inventory);
    state.nextId=Math.max(0,...state.history.map(h=>Number(h.id)||0))+1;
    restorePositionInputs();render();renderComparison(null);
  },
  showChoice:(raw,candidates)=>showERPChoice(raw,candidates),
  prepareScan:(raw,chosenKey=null)=>{
    if(!state.inventory.length)throw Error('云端尚未导入 ERP 报表');
    const actual=physicalPosition();let scan,record;
    try{scan=parseScan(raw)}catch(e){return {id:0,at:now(),status:'invalid',label:'',message:e.message,raw:String(raw).slice(0,500),actualWarehouse:actual.warehouse,actualWarehouses:actual.warehouses,actualLocation:actual.location,actualLocations:actual.locations,manualRacking:actual.manualRacking,manualRow:actual.manualRow}}
    const already=state.history.some(h=>h.label===scan.label&&h.label&&isCounted(h));
    const result=already?{row:null,status:'duplicate',reason:'Label '+scan.label+' 已有盘点记录，重量不会重复计算'}:evaluateScan(scan,actual,chosenKey);
    if(result.status==='ambiguous'&&result.candidates?.length)return {requiresSelection:true,candidates:result.candidates};
    record={...scan,id:0,at:now(),actualWarehouse:actual.warehouse,actualWarehouses:actual.warehouses,actualLocation:actual.location,actualLocations:actual.locations,manualRacking:actual.manualRacking,manualRow:actual.manualRow,positionChecks:result.positionChecks||null,erpWarehouse:result.row?.warehouse||'',erpLocation:result.row?.location||'',erpLot:result.row?.lot??null,status:result.status,quantityMismatch:!!result.quantityMismatch,message:result.reason};
    if(state.history.some(h=>h.label===scan.label&&h.label&&isCounted(h))){
      record.status='duplicate';record.message='Label '+scan.label+' 已有盘点记录，重量不会重复计算';
    }
    return record;
  },
  showCloudScan:record=>{
    renderComparison(record);
    if(isCounted(record)){
      const sums=scannedSum(),row=state.inventory.find(r=>keyOf(r)===countedKey(record));
      const counted=sums.get(countedKey(record))?.sum||0;
      const stat=row?classify(row,counted):'';
      if(row)countedQuantityNotice(record,row,counted);
      else{notice('⚠ ERP 匹配需复查','云端已保存标签，但当前 ERP 无对应库存项目，请核查。','bad');window.StockTakeSound?.play('error')}
    }else if(record.status==='duplicate'){window.StockTakeSound?.play('duplicate');notice('重复标签 / DUPLICATE',record.message,'warn')}
    else{window.StockTakeSound?.play('error');notice(record.quantityMismatch?'✗ ERP 数量不符 / QUANTITY MISMATCH':'⚠ 扫描待核对 / SCAN EXCEPTION',record.message||record.status,'bad')}
  }
};
window.StockTakeRender=()=>{render();updatePositionUI();window.StockTakeI18n?.apply()};
hookEvents();loadPromise=initialize();
})();
