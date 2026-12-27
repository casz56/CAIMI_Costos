// Ventas netas de gestión. Captura local e independiente del almacén de costos.
(()=>{
'use strict';
const DB='ese-ceo-ventas-reconocidas',STORE='ventas',HEAD=['Mes','Sede','Ventas netas reconocidas COP'];
const PAGE=10, MAX=12000;
const norm=x=>String(x??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/\s+/g,' ').toLowerCase();
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const key=r=>r.mes+'|'+norm(r.sede);
const money=c=>c==null?'Sin registro':(c/100).toLocaleString('es-CO',{style:'currency',currency:'COP',minimumFractionDigits:2,maximumFractionDigits:2});
const validMonth=v=>typeof v==='string'&&/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(v);
const safeSite=s=>typeof s==='string'&&s.length>0&&s.length<=160&&s.trim()===s&&!/^[=+@-]|[\u0000-\u001F\u007f]/.test(s);
const byPeriod=(a,b)=>a.mes.localeCompare(b.mes)||a.sede.localeCompare(b.sede,'es');
const warn=(msg)=>Object.assign(new Error(msg),{sales:true});
const inform=e=>e?.sales?e.message:'No se completó la operación. Revisa el archivo o los permisos de almacenamiento del navegador.';
function verify(rows){
 if(!Array.isArray(rows))throw warn('No se pudo validar la base de ventas guardada.');
 const seen=new Set();let total=0;
 for(const r of rows){
  if(!validMonth(r?.mes)||!safeSite(r.sede)||!Number.isSafeInteger(r.c)||seen.has(key(r)))throw warn('La base de ventas contiene un dato inconsistente. Se bloqueó el guardado.');
  total+=Math.abs(r.c);
  if(!Number.isSafeInteger(total))throw warn('Las cifras exceden el límite de cálculo exacto a centavos.');
  seen.add(key(r))
 }
 return rows
}
function verified(x){
 if(x===undefined)return {rev:0,rows:[],undo:null};
 if(!Number.isSafeInteger(x?.rev)||x.rev<0)throw warn('No fue posible validar el guardado de ventas.');
 verify(x.rows);if(x.undo!==null)verify(x.undo);
 return x
}
let connection,channel,notice='';
function openDB(){
 if(connection)return connection;
 connection=new Promise((ok,fail)=>{
  const req=indexedDB.open(DB,1);
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE);
  req.onsuccess=()=>{
   const db=req.result;
   db.onversionchange=()=>{db.close();connection=null};
   db.onclose=()=>{connection=null};
   ok(db)
  };
  req.onerror=()=>fail(req.error);
  req.onblocked=()=>fail(warn('Cierra las otras pestañas del aplicativo y vuelve a abrir esta vista.'))
 });
 connection.catch(()=>{connection=null});
 return connection
}
async function state(){
 const db=await openDB();
 return new Promise((ok,fail)=>{
  const t=db.transaction(STORE,'readonly'),r=t.objectStore(STORE).get('activa');
  t.oncomplete=()=>{try{ok(verified(r.result))}catch(e){fail(e)}};
  t.onabort=()=>fail(t.error)
 })
}
async function leer(){
 return (await state()).rows.map(({mes,sede,c})=>({mes,sede,ventas:c/100}))
}
function changed(){window.dispatchEvent(new Event('ventasactualizadas'))}
try{
 channel=new BroadcastChannel(DB);
 channel.onmessage=()=>{notice='Ventas actualizadas en otra pestaña. Vuelve a previsualizar el archivo si estabas trabajando con él.';changed()}
}catch{}
async function write(rev,rows,op){
 const db=await openDB();
 return new Promise((ok,fail)=>{
  const t=db.transaction(STORE,'readwrite'),store=t.objectStore(STORE),req=store.get('activa');
  let reason;
  t.onabort=()=>fail(reason||t.error);
  t.oncomplete=()=>{try{channel?.postMessage('actualizado')}catch{}ok()};
  req.onsuccess=()=>{
   try{
    const old=verified(req.result);
    if(old.rev!==rev)throw warn('Las ventas cambiaron en otra pestaña. Vuelve a abrir esta vista y revisa la nueva base antes de importar.');
    if(op==='undo'&&!old.undo)throw warn('No hay una carga de ventas para revertir.');
    const updated=op==='undo'?old.undo:op==='clear'?[]:rows;
    store.put({rev:rev+1,rows:verify(updated),undo:op==='save'?old.rows:null},'activa')
   }catch(e){reason=e;t.abort()}
  }
 })
}
function catalog(){
 const refs=window.CostosESE.costosPorSede(),keys=new Set(),sites=new Map();
 for(const r of refs){
  if(!safeSite(r.sede)||norm(r.sede)==='sin sede')continue;
  keys.add(key(r));const n=norm(r.sede);
  if(!sites.has(n))sites.set(n,r.sede);
  else if(sites.get(n)!==r.sede)sites.set(n,null)
 }
 return {keys,sites,names:[...sites.values()].filter(Boolean).sort((a,b)=>a.localeCompare(b,'es'))}
}
function asCents(value){
 if(typeof value==='number'){
  const c=Math.round(value*100);
  if(!Number.isSafeInteger(c)||Math.abs(value-c/100)>Number.EPSILON*Math.max(1,Math.abs(value))||Math.round(c/100*100)!==c)return null;
  return c
 }
 if(typeof value!=='string'||!/^[-+]?\d+(?:[.,]\d{1,2})?$/.test(value.trim()))return null;
 const [units,frac='']=value.trim().replace(/^[-+]/,'').split(/[.,]/);
 const c=Number(units+frac.padEnd(2,'0'))*(value.trim().startsWith('-')?-1:1);
 return Number.isSafeInteger(c)&&Math.round(c/100*100)===c?c:null
}
function line(s,sep,i){
 const result=[];let buf='',quoted=false,closed=false;
 for(let p=0;p<s.length;p++){
  const ch=s[p];
  if(quoted){
   if(ch!=='"')buf+=ch;
   else if(s[p+1]==='"'){p++;buf+='"'}
   else{closed=true;quoted=false}
  }else if(ch===sep){result.push(buf.trim());buf='';closed=false}
  else if(ch==='"'&&!buf&&!closed)quoted=true;
  else if(ch==='"'||(closed&&ch.trim()))throw warn('Fila '+i+'. Revisa las comillas y el separador.');
  else buf+=ch
 }
 if(quoted)throw warn('Fila '+i+'. Hay una comilla sin cerrar.');
 result.push(buf.trim());return result
}
const isHeader=a=>a.length===3&&HEAD.every((h,i)=>norm(h)===norm(a[i]));
function plain(bytes){
 let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{text=new TextDecoder('windows-1252').decode(bytes)}
 const list=text.replace(/^\uFEFF/,'').split(/\r\n|\r|\n/);
 const header=list.find(t=>t.trim());
 if(!header)throw warn('El archivo está vacío.');
 const sep=[';',',','\t','|'].find(s=>{try{return isHeader(line(header,s,1))}catch{return false}});
 if(!sep)throw warn('Se requieren únicamente los tres encabezados de la plantilla en el orden indicado.');
 return list.map((t,j)=>[j+1,line(t,sep,j+1)])
}
function excel(bytes){
 const sig=new Uint8Array(bytes);
 if(!((sig[0]===80&&sig[1]===75)||(sig[0]===208&&sig[1]===207)))throw warn('El libro no corresponde a un Excel XLS o XLSX. Para texto usa CSV, TSV o TXT.');
 const book=XLSX.read(bytes,{type:'array',cellFormula:true,cellDates:true,sheetRows:MAX+2});
 if(book.SheetNames.length!==1)throw warn('Usa una sola hoja con los tres campos de ventas.');
 const sh=book.Sheets[book.SheetNames[0]];
 if(!sh?.['!ref'])throw warn('La hoja está vacía.');
 const range=XLSX.utils.decode_range(sh['!fullref']||sh['!ref']);
 if(range.e.r>MAX||range.e.c>2||range.s.c!==0||(sh['!merges']||[]).length)throw warn('Usa la plantilla sin combinar celdas, con las columnas A a C y hasta 12.000 filas de datos.');
 const records=[];
 for(let i=0;i<=range.e.r;i++){
  const cells=[];
  for(let j=0;j<3;j++){
   const c=sh[XLSX.utils.encode_cell({r:i,c:j})];
   if(c?.f!=null||c?.F!=null||c?.t==='e'||c?.l)throw warn('Fila '+(i+1)+'. Pega valores simples, sin fórmulas, errores ni enlaces.');
   cells.push(c?.v??'')
  }
  records.push([i+1,cells])
 }
 return records
}
async function parse(file){
 if(!file||!file.size||file.size>5*1024*1024)throw warn('Elige un archivo con datos de hasta 5 MB.');
 const ext=file.name.split('.').pop().toLowerCase();
 if(!['xlsx','xls','csv','txt','tsv'].includes(ext))throw warn('Usa Excel, CSV, TSV o TXT.');
 const bytes=await file.arrayBuffer();
 const digest=globalThis.crypto?.subtle?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join(''):'';
 let pairs;
 try{pairs=(['xlsx','xls'].includes(ext)?excel(bytes):plain(bytes)).filter(([,r])=>r.some(v=>String(v).trim()))}
 catch(e){throw e?.sales?e:warn('No se pudo abrir el archivo. Revisa el formato o usa la plantilla CSV.')}
 if(!pairs.length||!isHeader(pairs[0][1]))throw warn('La primera fila debe contener los tres encabezados de la plantilla.');
 if(pairs.length<2||pairs.length>MAX+1)throw warn('Se admiten de 1 a 12.000 filas de datos.');
 const seen=new Map(),ref=catalog(),rows=[];
 for(const [i,r] of pairs.slice(1)){
  const fail=t=>{throw warn('Fila '+i+'. '+t+' El archivo no se guardó.')};
  if(r.length!==3)fail('Se necesitan tres columnas. Revisa el separador de los importes.');
  const mes=String(r[0]).trim(),sede=ref.sites.get(norm(r[1])),c=asCents(r[2]);
  if(!validMonth(mes))fail('El mes debe ser texto en formato AAAA-MM.');
  if(!sede)fail('La sede falta, es ambigua o no aparece en la lista de costos de la entidad.');
  if(c===null)fail('Escribe un importe en pesos sin separadores de miles y con máximo dos decimales. Usa cero solo si está confirmado.');
  const item={mes,sede,c,digest,row:i,format:ext.toUpperCase()},k=key(item);
  if(seen.has(k))fail('La combinación de mes y sede se repite en la fila '+seen.get(k)+'. Consolida los ajustes en una sola fila.');
  seen.set(k,i);rows.push(item)
 }
 return verify(rows.sort(byPeriod))
}
function download(rows,isExcel,isBackup=false){
 let blob;
 if(isExcel){
  const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([HEAD]);
  ws['!cols']=[{wch:16},{wch:33},{wch:36}];
  for(let i=2;i<=301;i++)ws['A'+i]={t:'s',v:'',z:'@'};
  ws['!ref']='A1:C301';
  XLSX.utils.book_append_sheet(wb,ws,'Ventas netas');
  blob=new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx',compression:true})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
 }else{
  const quote=v=>'"'+String(v).replaceAll('"','""')+'"';
  const lines=[HEAD.map(quote).join(';'),...rows.map(r=>[quote(r.mes),quote(r.sede),(r.c/100).toFixed(2).replace('.',',')].join(';'))];
  blob=new Blob(['\uFEFF',lines.join('\r\n'),'\r\n'],{type:'text/csv;charset=utf-8'})
 }
 const link=document.createElement('a'),url=URL.createObjectURL(blob);
 link.href=url;link.download='ESE-CEO-ventas-'+(isBackup?'copia-completa':'plantilla')+(isExcel?'.xlsx':'.csv');
 document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),3500)
}
function evidence(rows){
 const header=[...HEAD,'Cotejo de costos','Guardado local','Formato','Fila de origen','SHA-256 del archivo de origen'];
 const {keys}=catalog();
 const data=rows.map(r=>[r.mes,r.sede,r.c/100,keys.has(key(r))?'Con costo registrado':'Sin costo coincidente',r.stamp?new Date(r.stamp).toLocaleString('es-CO'):'Sin dato',r.format||'Sin dato',r.row||'Sin dato',r.digest||'Sin huella']);
 const wb=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet([header,...data]);
 ws['!cols']=[14,32,34,31,30,16,18,70].map(wch=>({wch}));ws['!autofilter']={ref:ws['!ref']};
 for(let i=2;i<=rows.length+1;i++)ws['C'+i].z='#,##0.00;[Red](#,##0.00);0.00';
 XLSX.utils.book_append_sheet(wb,ws,'Ventas reconocidas');
 XLSX.writeFile(wb,'ESE-CEO-Trazabilidad-ventas.xlsx',{compression:true})
}
function render(){
 return `<section class="panel vese" aria-label="Ventas reconocidas por mes y sede" data-vese>
  <div class="vese-top"><div><h2>Cargar ventas reconocidas</h2><p>Una cifra neta validada por sede y mes, en pesos colombianos.</p></div><span class="vese-local">Guardado local</span></div>
  <div data-v-body aria-busy="true"><p>Consultando el registro de ventas…</p></div>
  <div class="vese-note" role="status" aria-live="polite"></div>
 </section>`
}
function bind(container){
 const root=container.matches?.('[data-vese]')?container:container.querySelector('[data-vese]');
 if(!root||root.dataset.ready)return;
 root.dataset.ready='true';
 const box=root.querySelector('[data-v-body]'),status=root.querySelector('.vese-note');
 let current,busy=false,preview=null,view='',page=0;
 function message(t,error=false){status.textContent=t;status.classList.toggle('vese-error',error)}
 function lock(b){busy=b;box.setAttribute('aria-busy',String(b));box.inert=b}
 const btn=(op,text,primary=false,disabled=false)=>`<button class="btn ${primary?'primary':''}" data-v-op="${op}" type="button" ${disabled?'disabled':''}>${text}</button>`;
 function refresh(){
  const ref=catalog(),stored=current.rows,unmatched=stored.filter(r=>!ref.keys.has(key(r))).length;
  box.innerHTML=`<div class="vese-tools"><div class="fit">
  <input type="file" data-v-input hidden aria-label="Archivo de ventas mensuales" accept=".xlsx,.xls,.csv,.tsv,.txt">
  ${btn('file','Seleccionar archivo',true)}${btn('xlsx','Plantilla Excel')}${btn('csv','Plantilla CSV')}</div>
  <details><summary>Formato y lista de sedes</summary><p>Tres columnas en el orden de la plantilla. Usa un archivo XLSX o XLS de una hoja, o un plano CSV, TSV o TXT separado por punto y coma, coma, tabulación o barra vertical. Máximo 5 MB y 12.000 filas.</p>
  <ol><li><b>Mes.</b> Texto AAAA-MM, sin acumulados.</li><li><b>Sede.</b> Usa un nombre de la lista de la base activa.</li><li><b>Ventas netas reconocidas COP.</b> Importe sin separadores de miles, con hasta dos decimales. Se admiten cero explícito y ajustes negativos. Utiliza valores simples, sin fórmulas.</li></ol>
  <p>Omite la fila si no hay un valor validado. Conserva la copia de ventas por separado de la de costos. El archivo de origen no se guarda.</p>
  <h3>Sedes y ámbitos disponibles</h3><div class="vese-list">${ref.names.map(s=>`<span>${esc(s)}</span>`).join('')}</div>
  </details></div>
  <p class="vese-rule">Carga solo ventas reconocidas de gestión. Excluye facturación bruta, recaudos y datos individuales. No repartas la cápita entre sedes sin soporte.</p>
  <div class="vese-manage"><div><strong>${stored.length} ${stored.length===1?'registro guardado':'registros guardados'}</strong><p>${stored.length?'Meses · '+new Set(stored.map(r=>r.mes)).size+'  /  Sedes y ámbitos · '+new Set(stored.map(r=>r.sede)).size+'  /  Sin costo del mismo mes · '+unmatched:'La información se mantiene en este perfil del navegador.'}</p></div>
  ${stored.length?`<div class="fit">${btn('backup','Copia de ventas CSV')}${btn('proof','Trazabilidad Excel')}${current.undo?btn('undo','Deshacer carga'):''}${btn('clear','Borrar ventas')}</div>`:''}</div>
  <div data-v-plan></div>`;
  plan();
 }
 function plan(){
  const target=box.querySelector('[data-v-plan]');
  if(!target)return;
  if(!view){target.replaceChildren();return}
  const submit=btn('apply',view==='clear'?'Confirmar borrado':view==='undo'?'Deshacer última carga':'Guardar ventas',true,true);
  const actions=`<div class="fit vese-end">${btn('cancel','Cancelar')}${submit}</div>`;
  if(view!=='preview'){
   const label=view==='clear'?'Borrar todos los registros de ventas y su recuperación. Esta acción no se puede deshacer.':'Recuperar el estado de ventas anterior al último guardado. Se revierten también los reemplazos de esa carga.';
   target.innerHTML=`<h3>${view==='clear'?'Borrado de ventas':'Deshacer el último guardado de ventas'}</h3><p>Se conservan intactos los costos. Descarga una copia de ventas antes de continuar.</p><label class="vese-ack"><input type="checkbox" data-v-ack>${label}</label>${actions}`;return
  }
  const {input,adds,edits,same,missing,before}=preview;
  target.innerHTML=`<h3>Vista previa de ventas</h3><p>El Excel de trazabilidad conservará el formato, la fila y la huella del origen de cada importe que cambie. La copia CSV sirve para recuperar los valores.</p><p>Filas revisadas · ${input.length}  /  Nuevas · ${adds}  /  Con cambio · ${edits}  /  Idénticas · ${same}</p>
  ${missing?`<p class="vese-alert">${missing} sin costo en la misma sede y mes. El costo ausente queda pendiente de validar.</p>`:''}
  <div data-v-table></div>
  ${!edits&&!adds?`<p>Estos importes ya están guardados. No hay cambios que aplicar.</p><div class="fit">${btn('cancel','Cerrar vista previa')}</div>`:`
  ${edits?`<label class="vese-ack"><input type="checkbox" data-v-ack>Autorizo sustituir ${edits===1?'el importe que cambió':'los '+edits+' importes que cambiaron'} para el mismo mes y sede. Los demás registros se conservan.</label>`:''}
  <label class="vese-ack"><input type="checkbox" data-v-ack>Confirmo que son ventas netas reconocidas y validadas por mes y sede, sin acumulados ni duplicados.</label>${actions}`}`;
  table()
 }
 function table(){
  const {input,before,keys}=preview;
  const pages=Math.ceil(input.length/PAGE);
  const entries=input.slice(page*PAGE,(page+1)*PAGE).map(r=>{
   const prior=before.get(key(r))?.c,label=prior==null?'Nuevo':r.c===prior?'Sin cambio':'Sustituir';
   return `<tr><td>${esc(r.mes)}</td><td class="left">${esc(r.sede)}</td><td>${money(prior)}</td><td>${money(r.c)}</td><td>${label}</td><td>${keys.has(key(r))?'Registrado':'Pendiente'}</td></tr>`
  }).join('');
  box.querySelector('[data-v-table]').innerHTML=`<div class="tbl5" role="region" aria-label="Comparación de ventas actuales e importadas" tabindex="0"><table>
   <thead><tr>${['Mes','Sede','Guardado','Archivo','Acción','Costo del mes'].map((t,j)=>`<th scope="col" class="${j===1?'left':''}">${t}</th>`).join('')}</tr></thead>
   <tbody>${entries}</tbody></table></div>${pages>1?`<div class="fit vese-end">${btn('prev','Anterior',false,page===0)}<span>Página ${page+1} de ${pages}</span>${btn('next','Siguiente',false,page===pages-1)}</div>`:''}`
 }
 async function setup(){
  lock(true);
  try{
   current=await state();preview=null;view='';page=0;refresh();
   if(notice){message(notice);notice=''}
  }catch(e){box.innerHTML=`<p>Las ventas guardadas no están disponibles. Se bloqueó la carga para proteger los datos anteriores.</p>${btn('retry','Volver a consultar')}`;message(inform(e),true)}
  finally{lock(false)}
 }
 async function inspect(file){
  if(busy||!file)return;
  view='';preview=null;plan();lock(true);message('Validando ventas…');
  try{
   const input=await parse(file);
   current=await state();const before=new Map(current.rows.map(r=>[key(r),r])),updated=new Map(before);
   const {keys}=catalog();let adds=0,edits=0,same=0,missing=0;
   for(const r of input){
    const k=key(r),prev=before.get(k);
    if(!keys.has(k))missing++;
    if(!prev)adds++;else if(prev.c!==r.c)edits++;else same++;
    if(!prev||prev.c!==r.c)updated.set(k,r)
   }
   preview={input,before,keys,adds,edits,same,missing,rows:verify([...updated.values()].sort(byPeriod))};
   page=0;view='preview';refresh();message('');
  }catch(e){message(inform(e),true)}
  finally{lock(false)}
 }
 async function commit(){
  if(busy||!view||!box.querySelector('[data-v-ack]')||box.querySelector('[data-v-ack]:not(:checked)'))return;
  lock(true);message('Guardando…');
  try{
   const op=view==='preview'?'save':view;
   if(op==='save'){
    if(!preview||!preview.adds&&!preview.edits)return;
    const {sites}=catalog();
    if(preview.input.some(r=>sites.get(norm(r.sede))!==r.sede))throw warn('La lista de sedes cambió. Revisa el archivo y vuelve a cargarlo.')
   }
   const stamp=Date.now();
   const rows=preview?.rows.map(r=>preview.before.get(key(r))===r?r:{...r,stamp});
   await write(current.rev,rows,op);
   notice=op==='save'?'Se guardaron las ventas revisadas.':op==='undo'?'Se revirtió la última carga de ventas.':'Se borraron los registros de ventas.';
   message(notice);changed();
   if(root.isConnected)await setup()
  }catch(e){message(inform(e),true)}
  finally{lock(false)}
 }
 root.addEventListener('change',e=>{
  if(e.target.matches('[data-v-input]')){
   const file=e.target.files[0];e.target.value='';inspect(file)
  }
  if(e.target.matches('[data-v-ack]'))box.querySelector('[data-v-op="apply"]').disabled=!!box.querySelector('[data-v-ack]:not(:checked)')
 });
 root.addEventListener('click',e=>{
  const b=e.target.closest('[data-v-op]');if(!b||busy||b.disabled)return;
  const op=b.dataset.vOp;
  try{
   if(op==='retry')return void setup();
   if(op==='file')return box.querySelector('[data-v-input]').click();
   if(op==='xlsx'||op==='csv')return download([],op==='xlsx');
   if(op==='backup')return download(current.rows,false,true);
   if(op==='proof')return evidence(current.rows);
   if(op==='prev'||op==='next'){page+=op==='prev'?-1:1;table();box.querySelector('[data-v-table] [tabindex]').focus({preventScroll:true});return}
   if(op==='apply')return void commit();
   if(['clear','undo','cancel'].includes(op)){
    message('');preview=null;view=op==='cancel'?'':op;plan()
   }
  }catch(e){message(inform(e),true)}
 });
 setup()
}
window.VentasESE=Object.freeze({render,bind,leer});
})();
