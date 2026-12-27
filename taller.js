(()=>{
'use strict';
const N='ese.ceo.costos.sim.2.', names={protocolos:'Protocolo',inductores:'Prorrateo'}, drafts={},e=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const stamp=t=>new Date(t).toLocaleString('es-CO',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit'});
const clean=s=>String(s||'Costos').replace(/[^\w.áéíóúñÁÉÍÓÚÑ -]/g,'-').slice(0,92).replace(/\.(xlsx|pdf)$/i,'');
const sourceName=(source,months)=>source+' · '+months[0]+' a '+months.at(-1);
let pending=null,actions={},busy=false,dbError='';
const copy=o=>JSON.parse(JSON.stringify(o));
function history(kind){
 try{
 const l=[];for(let k=0;k<localStorage.length;k++){
 const key=localStorage.key(k);if(!key?.startsWith(N+'v.'))continue;
 const o=JSON.parse(localStorage.getItem(key));if(o&&o.id&&o.state&&Object.hasOwn(names,o.kind)&&(!kind||o.kind===kind))l.push(o);
 }dbError='';return l.sort((a,b)=>b.at.localeCompare(a.at)||b.version-a.version);
 }catch(_){dbError='No se pudo leer el archivo local de simulaciones. Revisa el permiso y el espacio disponible en el navegador.';return []}
}
function record(kind,source,o,toast){
 try{
 if(!o.state||!String(o.identity||'').trim()||!o.title)throw Error('Falta identificar el cálculo.');
 const all=history(kind);if(dbError)throw Error(dbError);
 const identity=String(o.identity).trim(),same=all.filter(x=>x.identity===identity);
 if(same[0]&&JSON.stringify(same[0].state)===JSON.stringify(o.state)&&same[0].source===source){toast('Ya guardaste esta versión. No se duplicó.');return same[0]}
 const id=crypto.randomUUID(),at=new Date().toISOString(),version=Math.max(0,...same.map(s=>s.version||0))+1;
 const saved={id,kind,at,identity,title:String(o.title),summary:String(o.summary||''),state:copy(o.state),source,version};
 const val=JSON.stringify(saved);localStorage.setItem(N+'v.'+id,val);
 if(localStorage.getItem(N+'v.'+id)!==val)throw Error('Verifica el almacenamiento.');
 return saved;
 }catch(_){toast('No se guardó. Revisa los campos, permisos y espacio del navegador. Exporta el cálculo antes de salir.');return null}
}
const support=[['Fuente','Criterio de uso'],['Base activa','Los saldos importados conservan su período. La distribución es una simulación independiente del registro contable.'],['Costeo por absorción','Identificar consumos directos y asignar solo costos compartidos pendientes con una base medible. No volver a cargar lo ya absorbido.'],['Validación','Conciliar con el auxiliar y la producción. Requiere soporte, revisión de Costos y, para protocolos, aprobación del área asistencial.'],['MinSalud · Sistema de costeo para IPS','Propuesta metodológica, secciones de asignación base y distribución. Consultar las fuentes en el aplicativo.'],['MinSalud · Nota técnica','Recursos, costos, frecuencias y supuestos del acuerdo. Una simulación no acredita habilitación ni tarifa aceptada.']];
const fm=(x,d=2)=>x.toLocaleString('es-CO',{minimumFractionDigits:d,maximumFractionDigits:d});
function report(name,sheets,asPDF,source,toast){
 if(!Array.isArray(sheets)||!sheets.length||busy)return;
 busy=true;
 try{
 const when=stamp(new Date()),title=clean(name),data=[...sheets,{name:'Referencia del cálculo',rows:[support[0],['Aplicativo','E.S.E. Carmen Emilia Ospina · Costos 2.0'],['Exportación',when],['Origen al exportar',source],...support.slice(1)],widths:[35,93]}];
 if(!asPDF){
 const wb=XLSX.utils.book_new();wb.Props={Title:title,Author:'E.S.E. Carmen Emilia Ospina · Costos'};
 for(const s of data){
 const label=String(s.name).replace(/[:\\/?*\[\]]/g,' ').slice(0,31);
 let key=label,i=1;while(wb.SheetNames.includes(key))key=label.slice(0,27)+' '+(++i);
 const rows=s.rows.map(row=>row.map(x=>x==null?'':typeof x==='number'&&Number.isFinite(x)?x:String(x)));
 const cols=Math.max(...rows.map(r=>r.length)),widths=Array.from({length:cols},(_,j)=>Math.max(14,s.widths?.[j]||Math.min(52,Math.max(...rows.map(row=>String(row[j]??'').length))+4)));
 const ws=XLSX.utils.aoa_to_sheet(rows);
 ws['!cols']=widths.map(w=>({wch:Math.min(w,105)}));ws['!rows']=[{hpt:23}];
 for(let i=1;i<rows.length;i++)for(let j=0;j<rows[i].length;j++){
 const cell=ws[XLSX.utils.encode_cell({r:i,c:j})];if(cell?.t==='n'&&s.money?.includes(j))cell.z='"$"#,##0.00;[Red]("$"#,##0.00);"$"0.00';
 }
 if(rows.length>2&&cols===rows[0].length)ws['!autofilter']={ref:ws['!ref']};
 XLSX.utils.book_append_sheet(wb,ws,key);
 }
 XLSX.writeFile(wb,title+'.xlsx',{compression:true});return;
 }
 const doc=new window.jspdf.jsPDF({orientation:'landscape',unit:'pt',format:'a4',compress:true});
 doc.setProperties({title,author:'E.S.E. Carmen Emilia Ospina · Costos'});
 const W=doc.internal.pageSize.width,H=doc.internal.pageSize.height;
 const safe=t=>String(t??'').replace(/[→↗]/g,'>').replace(/[−–‑]/g,'-').replace(/\u202f/g,' ').replace(/[^\x20-\xff\n]/g,' ');
 let first=true;
 for(const s of data){
 if(!s.rows.length)continue;
 const width=s.rows[0].length,weights=s.rows[0].map((v,j)=>Math.min(65,Math.max(s.money?.includes(j)?18:12,s.widths?.[j]||Math.min(38,Math.max(...s.rows.map(t=>String(t[j]??'').length))+2))));
 const w=weights.reduce((a,b)=>a+b,0),styles={};
 weights.forEach((v,j)=>{styles[j]={cellWidth:(W-72)*v/w,halign:s.money?.includes(j)?'right':'left'}});
 const rows=s.rows.map((row,k)=>row.map((x,j)=>safe(typeof x==='number'&&s.money?.includes(j)&&k?'$ '+fm(x):x)));
 let start=first?85:doc.lastAutoTable.finalY+38;
 if(start>H-133||(!first&&s.rows.length<8&&start+24*s.rows.length>H-48)){doc.addPage();start=85}
 first=false;
 doc.autoTable({head:[rows[0]],body:rows.slice(1),startY:start,margin:{top:85,left:36,right:36,bottom:44},theme:'plain',rowPageBreak:'avoid',styles:{font:'helvetica',fontSize:width>7?8:9.5,textColor:'#163459',cellPadding:5.4,overflow:'linebreak',valign:'middle'},headStyles:{fillColor:'#14365e',textColor:'#ffffff',fontStyle:'bold'},alternateRowStyles:{fillColor:'#eff5fc'},columnStyles:styles,
 willDrawPage:d=>{doc.setFont('helvetica','bold');doc.setTextColor('#006f63');doc.setFontSize(12);doc.text(safe(s.name),36,(d.pageNumber===1?start:85)-9)}});
 }
 const total=doc.getNumberOfPages();
 for(let k=1;k<=total;k++){
 doc.setPage(k);doc.setFillColor('#144fbd');doc.rect(0,0,W,4,'F');doc.setTextColor('#122f52');doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text(safe(title.replaceAll('_',' ')).slice(0,77),36,28);
 doc.setFontSize(9);doc.setTextColor('#006f63');doc.text('E.S.E. CARMEN EMILIA OSPINA    /    COSTOS 2.0',W-36,28,{align:'right'});
 doc.setFont('helvetica','normal');doc.setTextColor('#455f79');doc.text(safe('Simulación en COP   /   '+source+'   /   '+when).slice(0,148),36,46);
 doc.setDrawColor('#c8d6e9');doc.line(36,H-34,W-36,H-34);doc.setFontSize(9);doc.text('Uso interno   /   Validar soportes y responsables antes de aplicar el resultado.',36,H-17);doc.text(k+' / '+total,W-36,H-17,{align:'right'});
 }
 doc.save(title+'.pdf');
 }catch(err){console.error(err);toast('No se pudo generar el archivo. Comprueba la información de las filas y el permiso de descarga.')}finally{busy=false}
}

function ledger(root,ctx){
 const all=history(),list=all.map(r=>[names[r.kind],r.title,r.version,stamp(r.at),r.summary,r.source,r.id]);
 const sheets=[{name:'Historial',rows:[['Módulo','Documento','Versión','Guardado','Resultado','Origen','Identificador'],...list],widths:[17,38,12,23,46,35,27]}];
 actions={xlsx:()=>ctx.exportBook('Historial de simulaciones',sheets),pdf:()=>ctx.print('Historial de simulaciones',sheets)};
 const n=all.filter(r=>r.kind==='protocolos').length;
 root.innerHTML=`<div class="tl-main"><div class="tl-tools"><div><b>${n} versiones de protocolos · ${all.length-n} de prorrateos</b><p>Las versiones permanecen en este perfil del navegador. Al reabrir, verifica que los soportes coincidan con el período activo. Guarda una copia antes de cambiar de equipo.</p></div><button type="button" class="btn" data-tl-copy ${all.length?'':'disabled'}>Respaldar JSON</button><button type="button" class="btn" data-tl-open>Recuperar JSON</button><input type="file" accept=".json" hidden data-tl-file></div>
 <div class="tl-note" role="status">${e(dbError||'El respaldo contiene solo las simulaciones guardadas. Exporta la base mensual por separado en Control de datos. Conserva las copias en un lugar autorizado.')}</div>
 <div class="tl-tools"><label>Buscar soporte o servicio<input type="search" data-tl-q placeholder="Documento, sede, CUPS o fecha"></label><label>Tipo de cálculo<select data-tl-kind><option value="">Todos</option><option value="protocolos">Protocolos</option><option value="inductores">Prorrateos</option></select></label><a class="btn" href="#protocolos">Costear protocolo</a><a class="btn" href="#inductores">Prorratear factura</a></div>
 <div data-tl-list></div></div>`;
 const q=s=>root.querySelector(s);
 function draw(){
 const k=q('[data-tl-kind]').value,term=q('[data-tl-q]').value.toLowerCase().trim();
 q('[data-tl-list]').innerHTML=all.map((r,i)=>k&&r.kind!==k||!list[i].join(' ').toLowerCase().includes(term)?'':`<article class="tl-record"><div><small>${names[r.kind]} · V${e(r.version)} · ${stamp(r.at)}</small><h3>${e(r.title)}</h3><p>${e(r.summary)}</p><small>${e(r.source)} · ${e(r.id.slice(0,8))}</small></div><button type="button" class="btn" data-tl-load="${i}">Reabrir →</button></article>`).join('')||'<div class="tl-record">Sin versiones para esta consulta. Usa Guardar en el simulador para conservar un cálculo.</div>';
 }
 draw();q('[data-tl-kind]').onchange=draw;q('[data-tl-q]').oninput=draw;
 q('[data-tl-list]').onclick=ev=>{
 const b=ev.target.closest('[data-tl-load]');if(!b)return;
 const r=all[+b.dataset.tlLoad];
 if(drafts[r.kind]&&JSON.stringify(drafts[r.kind])!==JSON.stringify(r.state)&&!confirm('Al reabrir se cambia el borrador del simulador. Las versiones guardadas se conservan. ¿Continuar?'))return;
 pending={kind:r.kind,state:copy(r.state),source:r.source};location.hash=r.kind;
 };
 q('[data-tl-copy]').onclick=()=>{
 const blob=new Blob([JSON.stringify({schema:'ESE-CEO-simulaciones-2',at:new Date().toISOString(),records:all})],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='Simulaciones-ESE-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500)
 };
 q('[data-tl-open]').onclick=()=>q('[data-tl-file]').click();
 q('[data-tl-file]').onchange=async ev=>{
 const f=ev.target.files[0];if(!f)return;ev.target.value='';
 let msg=q('.tl-note'),created=[];
 try{
 if(f.size>8*1024*1024)throw Error();
 const b=JSON.parse(await f.text(),(key,v)=>{if(['__proto__','prototype','constructor'].includes(key))throw Error();return v});
 if(b.schema!=='ESE-CEO-simulaciones-2'||!Array.isArray(b.records)||!b.records.length)throw Error();
 const unique=new Map();
 for(const x of b.records){
 if(!x||!Object.hasOwn(names,x.kind)||!Number.isSafeInteger(x.version)||x.version<1||!x.state||typeof x.state!=='object'||!['title','identity','source','summary','id','at'].every(k=>typeof x[k]==='string')||!/^[a-f0-9-]{36}$/i.test(x.id)||!Number.isFinite(Date.parse(x.at)))throw Error();
 const key=N+'v.'+x.id,val=JSON.stringify(x),pre=localStorage.getItem(key)||unique.get(key);
 if(pre&&pre!==val)throw Error();if(!pre)unique.set(key,val);
 }
 if(!unique.size){msg.textContent='Todas las versiones ya estaban guardadas. No se agregó ninguna copia.';return}
 if(!confirm('Se agregarán '+unique.size+' versiones sin sustituir las existentes. Usa únicamente respaldos propios. ¿Continuar?'))return;
 for(let [key,val] of unique){if(localStorage.getItem(key)!==null)throw Error();localStorage.setItem(key,val);created.push(key)}
 ledger(root,ctx);q('.tl-note').textContent='Restauración completada. Versiones agregadas · '+created.length;
 }catch(_){for(let key of created)localStorage.removeItem(key);msg.textContent='El archivo presenta diferencias o falta espacio disponible. No se agregaron versiones.'}
 };
}
function mount(root,kind,data,months,source,toast,icon){
 const map=new Map();for(const {site,code,name,type} of data){map.set(JSON.stringify([site,code]),{site,code,name,type})}
 const centers=[...map.values()].sort((a,b)=>String(a.site).localeCompare(String(b.site),'es')||String(a.code).localeCompare(String(b.code),'es',{numeric:true}));
 const label=sourceName(source,months);
 const take=pending?.kind===kind?pending:null;pending=null;actions={};
 const context={data,months,source,toast,icon,centers,sites:Array.from(new Set(centers.map(x=>x.site))),initial:copy(take?.state||drafts[kind]||null),fromAllocation:take?.allocation||null,
 register(v){actions=v},save(o){const r=record(kind,label,o,toast);if(r)drafts[kind]=copy(o.state);return r},history:()=>history(kind),draft(o){drafts[kind]=copy(o)},
 exportBook:(name,sheets)=>report(name,sheets,false,label,toast),print:(name,sheets)=>report(name,sheets,true,label,toast),
 transfer(allocation){pending={kind:'protocolos',allocation:copy(allocation)};location.hash='protocolos'}};
 if(kind==='historial'){ledger(root,context);return}
 const target=document.createElement('div');root.append(target);
 if(take?.source&&take.source!==label){const alert=document.createElement('p');alert.className='tl-note';alert.textContent='El origen de la versión guardada era '+take.source+'. Revisa los importes antes de actualizar.';root.prepend(alert)}
 (kind==='protocolos'?window.ProtocolosCEO:window.InductoresCEO).mount(target,context);
 root.insertAdjacentHTML('beforeend','<div class="tl-method"><a href="#historial">Mis versiones y respaldo</a><a href="guia-costos.pdf" target="_blank" rel="noopener">Manual de Costos ↗</a><a href="#control">Trazabilidad de la base</a></div>');
}
window.TallerCEO={mount,export:(type)=>actions[type]?.(),history};
})();
