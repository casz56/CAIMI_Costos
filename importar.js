/* La selección es provisional. Solo ctx.commit guarda la base tras la confirmación. */
(()=>{
'use strict';
const fields={
 month:['Período','periodo|periodo contable|periodo mes|ano mes|mes ano|fecha|fecha de registro|fecha de movimiento|mes|month'],
 year:['Año separado','ano|vigencia|year'],
 code:['Código de centro','codigo|codigo de centro|codigo centro|codigo centro costo|codigo centro de costo|codigo de centro de costo|cod centro|cod centro costo|centro codigo|code|cod|ceco'],
 name:['Centro de costo','centro|nombre|nombre centro|nombre de centro|centro costo|centro de costo|centro de costos|nombre centro de costos|nombre centro de costo|name'],
 site:['Sede','sede|punto de atencion|centro de atencion|unidad hospitalaria|nombre sede|site'],
 type:['Tipo de centro','tipo|tipo de centro|tipo centro|clase centro|type|grupo'],
 category:['Concepto','tipo de detalle|tipo detalle|concepto|categoria|componente|detalle|rubro|grupo de costo|tipo de costo|category'],
 amount:['Valor en COP','valor|valor cop|valor total|valor neto|importe|total|costo|costo total|monto|costo cop|valor pesos|amount|total previo reparto|total cop'],
 account:['Cuenta contable','cuenta contable numero|codigo cuenta contable|cuenta contable|cuenta|numero cuenta|codigo cuenta|account'],
 detail:['Detalle de cuenta','cuenta contable nombre|detalle cuenta|nombre cuenta|descripcion cuenta|nombre cuenta contable|detail'],
 service:['Servicio','servicio|nombre servicio|cups|codigo cups|unidad funcional|service'],
 units:['Unidades producidas','unidades|unidades producidas|produccion|volumen|cantidad producida|units'],
 labor:['Mano de Obra','mano de obra|mano obra|personal'],
 general:['Gastos Generales','gastos generales'],
 supplies:['Consumo','consumo|consumos'],
 assets:['Activos Fijos','activos fijos|depreciacion'],
 pharmacy:['Dispensación','dispensacion']
};
const wide=['labor','general','supplies','assets','pharmacy'];
const names=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const block=/(^| )(nit|terceros?|cedula|nombres? del? (empleado|usuario|paciente)|afiliado|telefono|direccion|movil|paciente|persona|documento|identificacion|correo|empleado|proveedor|contratista|apellido|historia clinica|usuario|email|celular|dni|salario)( |$)/;
const annual=/(^| )(ano|anual|acumulados?|ytd|consolidado anual|resumen anual)( |$)/;
const clean=v=>String(v??'').trim().replace(/[\s\u0000-\u001f]+/g,' ');
const norm=v=>clean(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const number=n=>n.toLocaleString('es-CO',{maximumFractionDigits:2}),money=v=>'$'+v.toLocaleString('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2});
const lookup=new Map();
for(const [key,[,aliases]] of Object.entries(fields))for(const a of aliases.split('|'))lookup.set(a,key);
const keyFor=v=>lookup.get(norm(v))||'';
function fieldMap(labels){
 const map={};
 labels.forEach((t,i)=>{let k=keyFor(t);if(k && map[k]==null)map[k]=i});
 return map;
}
// Automático sigue la convención COP ante un único separador y tres dígitos finales.
function currency(v,mode){
 if(typeof v==='number')return Number.isFinite(v)&&Number.isSafeInteger(Math.round(v*100))?Math.round(v*100):null;
 let s=clean(v).replace(/\u2212/g,'-').replace(/^COP\s*/i,'').replace(/\s*COP$/i,'').replace(/^([+\-(]?)\s*[$]\s*/,'$1');
 if(/^\(.+\)$/.test(s))s='-'+s.slice(1,-1);
 if(/^[+\-]?\d{1,3}(?: \d{3})+(?:[.,]\d{1,2})?$/.test(s))s=s.replace(/ /g,'');
 if(!/^[-+]?\d+(?:[,.]\d+)*$/.test(s))return null;
 let neg=s.startsWith('-');s=s.replace(/^[+-]/,'');
 let pos=Math.max(s.lastIndexOf('.'),s.lastIndexOf(',')),sep=mode==='co'?',':mode==='us'?'.':pos>=0&&s.length-pos<=3?s[pos]:'';
 let [integer,frac='',extra]=sep?s.split(sep):[s];
 if(extra!=null||frac.length>2)return null;
 let group=sep===','?'.':sep==='.'?',':s[pos];
 if(group&&integer.includes(group)){
  const parts=integer.split(group);
  if(parts[0].length>3||parts.slice(1).some(s=>s.length!==3))return null;
  integer=parts.join('');
 }
 if(!/^\d+$/.test(integer)||!/^\d*$/.test(frac))return null;
 const cents=Number(integer+frac.padEnd(2,'0'));
 return Number.isSafeInteger(cents)?(neg?-cents:cents):null;
}
function period(candidate,isFile=false,yr=''){
 if(typeof candidate==='number'&&!yr&&candidate>=20000&&candidate<73050){
  const d=window.XLSX.SSF.parse_date_code(candidate);
  candidate=d?d.y+'-'+d.m:'';
 }
 const v=norm(candidate).replace(/\bfebrere\b/g,'febrero').replace(/\bsetiembre\b/g,'septiembre').replace(/\bde\b/g,'').replace(/  +/g,' ');
 // Nunca asignar a un solo mes un nombre que describe varios cortes.
 const t=v.split(' '), named=names.filter(m=>t.includes(m)||t.includes(m.slice(0,3)));
 const dated=t.filter(part=>/^(?:19|20)\d{2}(?:(?:0[1-9]|1[0-2])(?:\d{2})?)?$/.test(part));
 const range=isFile&&!named.length&&t.filter(x=>/^(0?[1-9]|1[0-2])$/.test(x)).length>1;
 if(range||named.length>1||dated.length>1||dated.length&&yr&&dated[0].slice(0,4)!==clean(yr))return '';
 const ymd=v.match(/^((?:19|20)\d{2})(0[1-9]|1[0-2])(\d{2})$/);
 if(ymd)return +ymd[3]>0&&+ymd[3]<=new Date(+ymd[1],+ymd[2],0).getDate()?ymd[1]+'-'+ymd[2]:'';
 const compact=v.match(/\b((?:19|20)\d{2})(0[1-9]|1[0-2])\b/);
 if(compact)return compact[1]+'-'+compact[2];
 const idx=t.findIndex(s=>/^(19|20)\d{2}$/.test(s)),year=idx>=0?t[idx]:clean(yr);
 if(!/^(19|20)\d{2}$/.test(year)||idx>=0&&yr&&year!==clean(yr))return '';
 let month=names.findIndex(m=>t.includes(m)||t.includes(m.slice(0,3)))+1;
 if(!month){
  const x=idx===0?t[1]:idx===-1?t[0]:isFile&&t[idx+1]&&/^\d{1,2}$/.test(t[idx+1])?t[idx+1]:t[idx-1];
  if(!/^\d{1,2}$/.test(x))return '';
  month=+x;
  if(!isFile&&idx===2&&/^\d+$/.test(t[0])&&(+t[0]<1||+t[0]>new Date(+year,month,0).getDate()))return '';
  if(!isFile&&idx===0&&t.length>2&&/^\d+$/.test(t[2])&&(+t[2]<1||+t[2]>new Date(+year,month,0).getDate()))return '';
 }
 return month>=1&&month<=12?year+'-'+String(month).padStart(2,'0'):'';
}
function decode(bytes){
 const view=new Uint8Array(bytes,0,Math.min(2,bytes.byteLength));
 const enc=view[0]===255&&view[1]===254?'utf-16le':view[0]===254&&view[1]===255?'utf-16be':'utf-8';
 try{return new TextDecoder(enc,{fatal:true}).decode(bytes)}
 catch{return new TextDecoder('windows-1252').decode(bytes)}
}
function splitText(raw){
 const source=raw.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n'),prefix=/^sep=([,;|\t])\n/i.exec(source);
 const s=prefix?source.slice(prefix[0].length):source;
 let sep=prefix?.[1],best=0;
 if(!sep)for(let char of [';','\t','|',',']){
  const score=s.slice(0,8000).split('\n').slice(0,18).reduce((a,row)=>{
   const cols=row.split(char);return Math.max(a,cols.length+(cols.reduce((n,x)=>n+!!keyFor(x),0))*20)
  },0);
  if(score>best){sep=char;best=score}
 }
 const data=[];let row=[],value='',quote=false;
 for(let i=0;i<s.length;i++){
  const c=s[i];
  if(c==='"'&&(quote||!value)){
   if(quote&&s[i+1]==='"'){value+='"';i++}else quote=!quote;
  }else if(!quote&&(c===sep||c==='\n')){
   row.push(value);value='';
   if(row.length>256)throw Error('El archivo excede las 256 columnas. Revise el separador.');
   if(c==='\n'){data.push(row);row=[]}
  }else value+=c;
 }
 if(quote)throw Error('Hay una comilla sin cerrar en el archivo plano.');
 if(value||row.length)data.push([...row,value]);
 return data;
}
function makeSheet(file,sheet,data,selected){
 let header=-1,score=-1;
 data.slice(0,25).forEach((row,i)=>{
  if(row.filter(x=>clean(x)).length<2)return;
  const m=fieldMap(row),n=Object.keys(m).length+(m.amount!=null?4:0);
  if(n>score){header=i;score=n}
 });
 if(header<0||data.length<=header+1)throw Error('Sin encabezado o sin registros. Revise las columnas y el separador.');
 if(data.length>150001)throw Error('Divida esta hoja en archivos de hasta 150.000 filas.');
 const labels=data[header].map(x=>clean(x).slice(0,100));
 const omitted=labels.map(x=>!x||block.test(norm(x)));
 const map=fieldMap(labels.map((x,i)=>omitted[i]?'':x));
 const format=wide.some(k=>map[k]!=null)?'wide':'long';
 const used=labels.map((x,i)=>omitted[i]?'':x);
 const rows=[];
 for(let i=header+1;i<data.length;i++){
  const r=data[i];if(r.some(x=>clean(x))){
   const values=used.map((x,j)=>x?r[j]??'':'');
   rows.push([i+1,values,r.length>labels.length&&r.slice(labels.length).some(v=>clean(v))]);
  }
 }
 const stem=file.replace(/\.[^.]+$/,'');
 const annualFlag=annual.test(norm(stem))||annual.test(norm(sheet));
 const fileYears=[...new Set(norm(stem).match(/\b(?:19|20)\d{2}\b/g))];
 const fileYear=fileYears.length===1?fileYears[0]:'';
 const sheetMonth=period(sheet,true,fileYear||''),ym=sheetMonth||period(sheet,true)||period(stem,true);
 return {file,sheet,labels:used,rows,map,format,ym,header:header+1,mode:'auto',omitted:omitted.filter(Boolean).length,annual:annualFlag&&(!sheetMonth&&map.month==null||annual.test(norm(sheet))||/\b(acumulados?|anual|ytd)\b/.test(norm(stem))),error:'',enabled:selected};
}
async function readSource(file){
 const ext=file.name.split('.').pop().toLowerCase();
 if(!['xlsx','xls','csv','txt','tsv'].includes(ext))throw Error('Use Excel, CSV, TSV o TXT. Extraiga antes los archivos comprimidos.');
 if(file.size>40*1024*1024)throw Error('Divida este archivo en partes menores de 40 MB.');
 if(!file.size)throw Error('El archivo está vacío.');
 const data=await file.arrayBuffer();
 if(!['xls','xlsx'].includes(ext)){const item=makeSheet(file.name,'',splitText(decode(data)),true);if(item.annual)item.enabled=false;return [item]}
 if(!window.XLSX)throw Error('No se pudo iniciar el lector de Excel. Recargue la aplicación.');
 let book;
 try{book=XLSX.read(data,{dense:true,type:'array',cellText:false,cellFormula:true,cellHTML:false,cellStyles:false,raw:true})}
 catch{throw Error('No se pudo leer el libro. Verifique que sea Excel y que no tenga contraseña.')}
 if(!book.SheetNames.length)throw Error('No se encontraron hojas.');
 return book.SheetNames.map((name,i)=>{
  const sheet=book.Sheets[name],enabled=!book.Workbook?.Sheets?.[i]?.Hidden;
  try{
   if(!sheet?.['!ref'])throw Error('Hoja vacía.');
   const r=XLSX.utils.decode_range(sheet['!ref']);
   if(r.e.r>150000||r.e.c>255)throw Error('Exporte una hoja de hasta 150.000 filas y 256 columnas.');
   const data=XLSX.utils.sheet_to_json(sheet,{header:1,defval:'',raw:true,range:0,blankrows:true});
   for(let y=0;y<data.length;y++){
    const cols=sheet['!data']?.[y]||[];
    for(let j=0;j<cols.length;j++){
     const cell=cols[j];
     if(cell&&(cell.t==='e'||(cell.f&&cell.v==null)))data[y][j]='#ERROR';
    }
   }
   const item=makeSheet(file.name,name,data,enabled);
   const exported=book.SheetNames.includes('Registro')&&book.SheetNames.includes('Serie mensual')&&book.SheetNames.includes('Alcance');
   if(item.annual||(exported&&name!=='Registro')||book.SheetNames.length>1&&((item.map.amount==null&&item.format!=='wide')||(item.map.code==null&&item.map.name==null)))item.enabled=false;
   return item;
  }catch(e){return {file:file.name,sheet:name,enabled:false,error:e.message}}
 });
}
const idxKey=r=>JSON.stringify([r.month,norm(r.code||r.name),norm(r.site),norm(r.category),norm(r.service),norm(r.account)]);
const mapType=v=>/^operativ[oa]$/.test(norm(v))?'Operativo':/^administrativ[oa]$/.test(norm(v))?'Administrativo':'Sin clasificar';
function analyze(item,siteFor){
 const {map,format,ym,mode}=item;
 const wideMode=format==='wide',cols=wide.filter(x=>map[x]!=null);
 const messages=[],rows=[],months=new Set(),seen=new Set(),groups=new Map(),unitsSeen=new Set(),totals=new Set(),details=new Set();
 let accepted=0,rejected=0,repeated=0,negative=0,cents=0,unitConflict=0;
 const fail=reason=>({reason,rows:[],messages:[],accepted:0,rejected:0});
 if(map.code==null&&map.name==null)return fail('Asigne el código o el nombre del centro de costo.');
 if(wideMode?!cols.length:map.amount==null)return fail(wideMode?'Seleccione al menos un componente de costo.':'Seleccione la columna de valor.');
 if(map.month==null&&!period(ym))return fail('Indique el mes de este archivo o asigne la columna de período.');
 const active=Object.keys(map).filter(k=>map[k]!=null&&(wideMode?!['category','amount'].includes(k):!wide.includes(k)));
 if(new Set(active.map(k=>map[k])).size!==active.length)return fail('Una columna está asignada dos veces. Revise la correspondencia.');
 for(const [line,r,excess] of item.rows){
  const at=k=>r[map[k]]??'',name=clean(at('name')),code=clean(at('code')).toUpperCase();
  const reject=why=>{rejected++;messages.push('Fila '+line+' · '+why)};
  if(excess){reject('Sobran columnas. Revise el separador y encierre los importes con comas entre comillas.');continue}
  if(active.some(k=>at(k)==='#ERROR')){reject('Celda de Excel con error o fórmula sin resultado.');continue}
  if(!code&&!name){reject('Centro de costo vacío.');continue}
  if([name,code,at('category')].some(x=>/^(?:sub ?total|total(?:es)?|gran total|acumulados?)(?: |$)/.test(norm(x)))){reject('Total o subtotal excluido para evitar doble conteo.');continue}
  const month=map.month==null?period(ym):period(at('month'),false,at('year'));
  if(!month){reject('Período no válido. Use AAAA-MM.');continue}
  const service=clean(at('service')),site=clean(at('site'))||siteFor(code,name)||'Sin sede';
  if([code,name,service,site,clean(at('category'))].some(s=>s.length>160)){reject('Etiqueta demasiado extensa. Revise las columnas.');continue}
  const base={month,code:code||name,name:name||code,site,type:mapType(at('type'))};
  if(service)base.service=service;
  if(clean(at('account')))base.account=clean(at('account')).slice(0,100);
  if(clean(at('detail')))base.detail=clean(at('detail')).slice(0,160);
  const cat=clean(at('category'));
  const values=wideMode?cols.filter(k=>clean(at(k))).map(k=>[fields[k][0],currency(at(k),mode)]):[[fields[keyFor(cat)]&&wide.includes(keyFor(cat))?fields[keyFor(cat)][0]:cat||'Sin desagregar',currency(at('amount'),mode)]];
  if(!values.length||values.some(([,c])=>c==null)){reject('Valor inválido o vacío. Revise separadores.');continue}
  if(wideMode&&map.amount!=null&&clean(at('amount'))&&currency(at('amount'),mode)!==values.reduce((v,[,c])=>v+c,0)){
   reject('El total difiere de la suma de componentes.');continue
  }
  const unitkey=JSON.stringify([month,norm(base.code),norm(site),norm(service)]);
  if(clean(at('units'))){
   const u=currency(at('units'),mode);
   if(u==null||u<=0||u%100){reject('Las unidades deben ser enteras positivas o estar vacías.');continue}
   if(unitsSeen.has(unitkey))unitConflict++;
   unitsSeen.add(unitkey);base.units=u/100;
  }
  const signature=JSON.stringify([unitkey,values,base.units,base.type,base.account]);
  if(seen.has(signature))repeated++;
  seen.add(signature);
  accepted++;months.add(month);
  values.forEach(([category,amt],i)=>{
   const row={...base,category,amount:amt/100};if(i)delete row.units;
   if(category==='Sin desagregar')totals.add(unitkey);else details.add(unitkey);
   const key=idxKey(row),group=groups.get(key);
   if(group&&!base.units&&!group.row.units&&group.row.type===row.type&&group.row.name===row.name&&group.row.detail===row.detail){group.amt+=amt;group.row.amount=group.amt/100}
   else{groups.set(key,{row,amt});rows.push(row)}
   if(amt<0)negative++;cents+=amt;
  });
 }
 const mixed=[...totals].some(k=>details.has(k));
 let reason=unitConflict?'La producción se repite por centro, mes y servicio. Registre las unidades una sola vez.':mixed?'Se mezclan totales y conceptos para el mismo centro, mes y servicio.':!Number.isSafeInteger(cents)?'El total excede el rango numérico.':!accepted?'Sin filas válidas. Ajuste la correspondencia o corrija el archivo.':'';
 return {accepted,rejected,negative,cents,repeated,reason,months:[...months].sort(),messages,rows};
}

const templates=[
 ['Mes','Código centro','Centro','Sede','Grupo','Tipo de costo','Valor','Cuenta','Detalle cuenta','Servicio','Unidades'],
 ['2026-01','C001','Centro de ejemplo','Sede ejemplo','Operativo','Mano de Obra',1500000,'5101','Personal','Consulta',250],
 ['2026-01','C001','Centro de ejemplo','Sede ejemplo','Operativo','Gastos Generales',325000,'5111','Gasto general','Consulta',''],
 ['2026-01','C001','Centro de ejemplo','Sede ejemplo','Operativo','Consumo',195000,'5112','Materiales','Consulta','']
];
function template(format){
 let blob;
 if(format==='xlsx'){
  if(!window.XLSX)throw Error('No fue posible abrir el módulo Excel. Utilice la plantilla CSV.');
  const book=XLSX.utils.book_new(),ws=XLSX.utils.aoa_to_sheet(templates);
  ws['!cols']=templates[0].map((v,i)=>({wch:Math.max(...templates.map(row=>String(row[i]).length))+4}));
  ws['!autofilter']={ref:'A1:K4'};
  XLSX.utils.book_append_sheet(book,ws,'Costos');
  blob=new Blob([XLSX.write(book,{type:'array',bookType:'xlsx',compression:true})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 }else blob=new Blob(['\ufeff'+templates.map(r=>r.join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'});
 const a=document.createElement('a'),url=URL.createObjectURL(blob);
 a.href=url;a.download='ESE-CEO-Plantilla_costos_ejemplo.'+format;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
}
const opts=(a,v)=>a.map(([k,t])=>'<option value="'+esc(k)+'"'+(String(k)===String(v)?' selected':'')+'>'+esc(t)+'</option>').join('');
const caption=item=>esc(item.file)+(item.sheet?' · '+esc(item.sheet):'');
const describeMonth=m=>names[Number(m.slice(5))-1].slice(0,3)+' '+m.slice(0,4);
const countMonths=n=>number(n)+(n===1?' mes':' meses');
const countRows=n=>number(n)+(n===1?' fila':' filas');
function monthly(rows){
 const index=new Map();
 let cents=0;
 for(const r of rows){
  const value=Math.round(r.amount*100);
  if(!index.has(r.month))index.set(r.month,{count:0,cents:0,centers:new Set()});
  const m=index.get(r.month);
  m.centers.add(norm(r.code||r.name));
  m.count++;m.cents+=value;cents+=value;
 }
 return {index,cents,months:[...index.keys()].sort(),count:rows.length};
}
function coverage(current,icon){
 const ms=current.months;
 const label=ms.length===0?'Sin registros':ms.length===1?describeMonth(ms[0]):describeMonth(ms[0])+' – '+describeMonth(ms.at(-1));
 return '<section class="panel imp-current"><div class="imp-head">'+
  '<h2>'+icon('calendar-days')+' Base activa</h2><span>'+countMonths(ms.length)+' · '+label+'</span></div>'+
  '<p>Cargue solo los meses nuevos. Los períodos que ya figuran en la base se conservan, salvo que elija corregirlos o reemplazar la base.</p>'+
  (ms.length?'<details><summary>Ver meses disponibles</summary><div class="imp-months">'+ms.map(m=>'<span>'+describeMonth(m)+'</span>').join('')+'</div></details>':'')+
  '</section>';
}
function render(container,ctx){
 const items=[];
 const currentBase=monthly(ctx.rows),selectedMonths=new Set();
 let loading=false,saving=false,selection=0,operation='append',batchId=0,approved=null;
 const icon=n=>ctx.icon(n);
 container.innerHTML='<div class="imp-root"></div>';
 const root=container.querySelector('.imp-root'),find=s=>root.querySelector(s);
 root.innerHTML=[
  coverage(currentBase,icon),
  '<div class="imp-loader"><section class="panel imp-drop" aria-label="Seleccionar archivos locales">',
  '<div class="imp-symbol">'+icon('file-spreadsheet')+'</div>',
  '<h2>Arrastre sus archivos aquí</h2><p>Excel (.xlsx, .xls) y planos (.csv, .txt, .tsv)</p>',
  '<button type="button" class="btn primary" data-imp="browse">'+icon('folder-open')+' Seleccionar archivos</button>',
  '<input type="file" multiple hidden accept=".xlsx,.xls,.csv,.txt,.tsv" aria-label="Seleccionar archivos de costos">',
  '<small>Puede seleccionar varios meses a la vez. Extraiga los archivos ZIP o RAR antes de cargarlos.</small>',
  '</section><section class="panel imp-help"><h2>Plantillas de costos de la E.S.E.</h2>',
  '<p>Use los libros mensuales de Índigo o descargue el formato y reemplace los datos de ejemplo.</p>',
  '<div class="imp-buttons"><button class="btn" data-imp="xlsx">'+icon('download')+' Excel</button><button class="btn" data-imp="csv">'+icon('download')+' CSV</button></div>',
  '<details><summary>Ver columnas y formatos</summary><p>Se necesitan el mes, el centro y el valor en pesos. También se admite una columna por componente del costo. El mes se puede indicar en cada fila, en el nombre del archivo u hoja, o durante la revisión.</p>',
  '<p>Incluya todas las sedes y áreas de cada mes. Si corrige un período, se sustituye todo ese mes de la entidad.</p><p>Use AAAA-MM, fechas de Excel o mes y año separados. En planos se reconocen punto y coma, coma, barra vertical o tabulación. Se admiten importes negativos. Registre las unidades producidas una sola vez por mes, sede, centro y servicio.</p>',
  '<p>Use etiquetas de costos. No incluya totales, subtotales ni acumulados en las filas mensuales. En Excel guarde los resultados de las fórmulas antes de cargar el archivo.</p></details>',
  '<div class="imp-privacy">'+icon('shield-check')+'<span><b>Se guarda en este perfil del navegador</b><br>Al confirmar se guardan los registros agrupados. Los archivos se leen en su dispositivo. Evite cargar datos personales o reservados.</span></div></section></div>',
  '<div class="imp-status" role="status"></div><div class="imp-review"></div>'
 ].join('');
 const input=find('input[type=file]'),drop=find('.imp-drop'),review=find('.imp-review'),status=find('.imp-status');
 const updateChoice=(key,label,options,value)=>'<label>'+label+'<select data-choice="'+key+'">'+opts(options,value)+'</select></label>';
 function config(item){
  const long=item.format==='long';
  const mapKeys=['month','year','code','name','site','type',...(long?['category','amount']:[...wide,'amount']),'account','detail','service','units'];
  const options=[['','Omitir'],...item.labels.map((t,i)=>[i,String(i+1)+' · '+t]).filter(([i])=>item.labels[i])];
  const hasMonth=item.map.month!=null;
  return '<div class="imp-config"><div class="imp-grid">'+
   updateChoice('format','Estructura',[['long','Concepto y valor por fila'],['wide','Una columna por componente']],item.format)+
   updateChoice('mode','Separadores en texto',[['auto','Automático · 1.000 = mil'],['co','Colombia · 1.234,56'],['us','Internacional · 1,234.56']],item.mode)+
   (hasMonth?'<div><span>Período</span><p>Tomado de la columna '+esc(item.labels[item.map.month])+'.</p></div>':'<label>Mes del archivo<input type="month" min="1900-01" max="2099-12" value="'+esc(item.ym)+'" data-choice="ym"></label>')+
   '</div><details class="imp-columns"'+(item.result?.reason?' open':'')+'><summary>Asignar columnas · Encabezado en fila '+item.header+'</summary>'+
   '<div class="imp-grid">'+mapKeys.map(key=>updateChoice(key,key==='amount'&&!long?'Total de control (opcional)':fields[key][0],options,item.map[key]??'')).join('')+'</div>'+
   '<p>Las columnas sin asignar se descartan.'+(item.omitted?' Se excluyeron '+item.omitted+' columnas sin título o protegidas.':'')+' Para fijar el mes manualmente, omita la columna de período.</p></details></div>';
 }
 const recalc=item=>{if(!item.error&&!item.annual)item.result=analyze(item,ctx.siteFor)};
 async function load(files){
  if(!files.length||loading||saving)return;
  const currentId=++batchId;
  selectedMonths.clear();operation='append';
  loading=true;approved=null;
  review.innerHTML='<button class="btn" data-imp="cancel">Cancelar lectura</button>';
  find('[data-imp="browse"]').disabled=true;
  const start=items.length;
  for(let i=0;i<files.length;i++){
   const file=files[i];
   status.textContent='Leyendo '+(i+1)+' de '+files.length+' · '+file.name;
   await new Promise(res=>setTimeout(res,12));
   if(currentId!==batchId||!root.isConnected)return;
   try{
    const parts=await readSource(file);
    if(currentId!==batchId||!root.isConnected)return;
    parts.forEach(item=>{recalc(item);items.push(item)});
   }catch(e){items.push({file:file.name,error:e.message,enabled:false})}
  }
  loading=false;find('[data-imp="browse"]').disabled=false;
  status.textContent='';
  selection=items.findIndex((s,i)=>i>=start&&s.enabled);
  if(selection<0)selection=start;
  redraw();
  if(review.offsetHeight)review.scrollIntoView({block:'start'});
 }
 function summary(){
  const active=items.filter(s=>s.enabled),known=currentBase.index,fingerprints=new Set();
  const totals=new Set(),details=new Set(),production=new Set();
  let repeatedUnits=false;
  let accepted=0,rejected=0,negative=0,repeated=0,overlap=false,invalid=false;
  const rows=[],all=[];
  const affects=month=>operation==='replace'||(operation==='append'?!known.has(month):known.has(month)&&selectedMonths.has(month));
  for(const item of active){
   const a=item.result;
   if(a.reason)invalid=true;
   accepted+=a.accepted;rejected+=a.rejected;negative+=a.negative||0;repeated+=a.repeated||0;
   const keys=new Set();
   for(const r of a.rows){
    all.push(r);
    if(!affects(r.month))continue;
    const k=idxKey(r);
    const key=JSON.stringify([r.month,r.code,r.site,r.service]);
    if(r.units){if(production.has(key))repeatedUnits=true;production.add(key)}
    if(r.category==='Sin desagregar')totals.add(key);else details.add(key);
    if(fingerprints.has(k))overlap=true;
    keys.add(k);rows.push(r);
   }
   keys.forEach(k=>fingerprints.add(k));
  }
  const input=monthly(all);
  const months=input.months.filter(affects),existing=input.months.filter(m=>known.has(m));
  const skipped=input.months.filter(m=>!affects(m));
  const removed=operation==='replace'?currentBase.months.filter(m=>!input.index.has(m)):[];
  const periods=[...input.months,...removed].sort();
  const reduced=[];
  let projected=currentBase.cents,projectedCount=currentBase.count;
  for(const id of periods){
   if(!affects(id))continue;
   const old=known.get(id),next=input.index.get(id);
   projected+=(next?.cents||0)-(old?.cents||0);
   projectedCount+=(next?.count||0)-(old?.count||0);
   if(old&&next){
    const missing=[...old.centers].filter(c=>!next.centers.has(c)).length;
    if(missing)reduced.push(id+' · Centros de costo '+number(old.centers.size)+' → '+number(next.centers.size)+' ('+number(missing)+(missing===1?' ausente)':' ausentes)'));
   }
  }
  const reason=invalid?'Hay hojas con errores. Corríjalas o quite su selección.':
   !all.length?'Seleccione al menos una hoja válida.':
   operation==='append'&&!months.length?'Todos los meses de la selección ya están en la base. Para sustituir alguno, elija Corregir meses.':
   operation==='update'&&!existing.length?'Ningún mes de la selección está en la base. Elija Agregar meses nuevos.':
   operation==='update'&&!months.length?'Marque los meses completos que desea corregir en la tabla.':
   overlap?'Hay meses, centros, conceptos y cuentas repetidos entre archivos. Desmarque la copia o consolide las filas en una sola hoja.':
   repeatedUnits?'Las unidades producidas se repiten en varias hojas. Indique el volumen una sola vez por mes, sede, centro y servicio.':
   [...totals].some(k=>details.has(k))?'Se detectó una hoja de totales y otra de detalle para el mismo período y servicio. Cargue una sola fuente.':
   !Number.isSafeInteger(projected)||!Number.isSafeInteger(input.cents)?'El total supera el rango numérico.':'';
  return {rows,months,input,periods,reduced,removed,skipped,projected,projectedCount,reason,accepted,rejected,negative,repeated,active};
 }
 function changes(s){
  if(!s.input.months.length)return '';
  const altered=new Set(s.months),selectable=operation==='update';
  const value=m=>m?'<strong>'+money(m.cents/100)+'</strong><small>'+countRows(m.count)+' · '+number(m.centers.size)+(m.centers.size===1?' centro':' centros')+'</small>':'—';
  const rows=s.periods.map(id=>{
   const old=currentBase.index.get(id),next=s.input.index.get(id),used=altered.has(id);
   const action=!next?'Se retira':!used?'Se omite':old?'Se sustituye':'Se agrega';
   const month=selectable&&old?'<label><input type="checkbox" data-month="'+id+'" '+(used?'checked':'')+'><span>'+id+'</span></label>':id;
   const status=!next||used&&old?'warn':used?'new':'skip';
   return '<tr><th scope="row">'+month+'</th><td><span class="imp-action '+status+'">'+action+'</span></td><td data-label="Base actual">'+value(old)+'</td><td data-label="Selección">'+value(next)+'</td><td data-label="Al guardar">'+value(used||!next?next:old)+'</td></tr>';
  }).join('');
  const note=operation==='append'?'Se incorporan solo los meses que aún no están en la base.':
   selectable?'Marque cada mes que desea sustituir. Se reemplazarán todas sus sedes y centros. Los meses nuevos se omiten en esta operación.':
   'Esta opción sustituye toda la base por los datos seleccionados. Los meses que no aparezcan en la carga se retirarán.';
  return '<h3>Revisión por mes</h3><p class="'+(operation==='append'?'imp-info':'imp-alert')+'">'+note+'</p>'+
   '<div class="imp-table imp-plan" tabindex="0" role="region" aria-label="Comparación mensual"><table>'+
   '<caption>Importes en COP y filas agrupadas por mes</caption><thead><tr><th>Mes</th><th>Acción</th><th>Base actual</th><th>Selección</th><th>Al guardar</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
   (s.skipped.length?'<p><b>Meses omitidos</b> · '+s.skipped.join(', ')+'.</p>':'')+
   (s.removed.length?'<p class="imp-alert"><b>Meses que se retirarán</b> · '+s.removed.join(', ')+'.</p>':'')+
   (s.reduced.length?'<p class="imp-alert"><b>Revisar cobertura.</b> Faltan centros de la base actual. Verifique que tenga el mes completo y que el archivo no sea una exportación filtrada.<br>'+s.reduced.join('<br>')+'</p>':'')+
   (!s.reason?'<div class="imp-projection"><div>Base actual<b>'+money(currentBase.cents/100)+'</b>'+countRows(currentBase.count)+'</div>'+
   '<div>Variación neta<b>'+money((s.projected-currentBase.cents)/100)+'</b>'+countMonths(s.months.length)+' en la carga aplicada</div>'+
   '<div>Total al guardar<b data-result>'+money(s.projected/100)+'</b>'+countRows(s.projectedCount)+'</div></div>':'');
 }
 function itemStatus(item){
  const a=item.result;
  if(item.error||item.annual)return item.annual?'Acumulado excluido':'No disponible';
  return a.reason?'Revisar':number(a.accepted)+' válidas'+(a.rejected?' · '+number(a.rejected)+' omitidas':'');
 }
 function preview(item){
  if(item.error||item.annual)return '<p class="imp-alert">'+esc(item.error||'El título corresponde a un acumulado anual. Cargue solamente los meses de detalle para evitar duplicar costos.')+'</p>';
  const a=item.result;
  const top=a.reason?'<p class="imp-alert" role="alert">'+esc(a.reason)+'</p>':'';
  return config(item)+top+
   (a.messages.length?'<div class="imp-alert"><b>'+number(a.rejected)+(a.rejected===1?' fila omitida':' filas omitidas')+'</b> · '+(a.messages.length>6?'Primeras incidencias':'Incidencias')+'<br>'+a.messages.slice(0,6).map(esc).join('<br>')+'<br><button class="btn" data-imp="errors">Descargar incidencias de esta hoja</button></div>':'')+
   (a.rows.length?'<div class="imp-table" role="region" aria-label="Vista previa desplazable" tabindex="0"><table><caption>Vista previa · '+Math.min(a.rows.length,5)+' de '+number(a.rows.length)+(a.rows.length===1?' registro agrupado':' registros agrupados')+'</caption>'+
    '<thead><tr><th>Mes</th><th>Centro</th><th>Sede</th><th>Concepto</th><th>Cuenta</th><th>Valor COP</th></tr></thead><tbody>'+
    a.rows.slice(0,5).map(r=>'<tr><td>'+esc(r.month)+'</td><td>'+esc(r.code)+' · '+esc(r.name)+'</td><td>'+esc(r.site)+'</td><td>'+esc(r.category)+'</td><td>'+esc(r.account||'—')+'</td><td>'+money(r.amount)+'</td></tr>').join('')+
    '</tbody></table></div>':'');
 }
 function redraw(){
  approved=null;
  if(!items.length){review.innerHTML='';return}
  selection=Math.max(0,Math.min(selection,items.length-1));
  const current=items[selection],s=summary(),ignored=items.filter(item=>item.error||item.annual).length;
  const checked=find('.imp-columns')?.open;
  const prevScroll=find('.imp-list')?.scrollTop;
  const oldPlan=find('.imp-plan'),planTop=oldPlan?.scrollTop,planLeft=oldPlan?.scrollLeft;
  const alert=s.reason?'<p class="imp-alert" role="alert">'+esc(s.reason)+'</p>':'';
  review.innerHTML=[
   '<section class="panel imp-sources"><div class="imp-head"><h2>Revisar archivos y hojas</h2><button class="btn" data-imp="cancel">Cancelar carga</button></div>',
   '<p>Hojas seleccionadas · '+s.active.length+' de '+items.length+(ignored?' · Excluidas por acumulado o error · '+ignored:'')+'. Seleccione el nombre para revisar una hoja.</p>',
   '<div class="imp-list">'+items.map((item,i)=>'<div class="imp-entry '+(i===selection?'active':'')+'"><input type="checkbox" data-toggle="'+i+'" aria-label="Incluir '+caption(item)+'"'+(item.enabled?' checked':'')+(item.error||item.annual?' disabled':'')+'>'+
    '<button data-open="'+i+'" aria-pressed="'+(i===selection)+'"><strong>'+caption(item)+'</strong><span>'+itemStatus(item)+'</span></button><button class="imp-rm" data-remove="'+i+'" aria-label="Quitar '+caption(item)+'">×</button></div>').join('')+'</div>',
   '<h3>'+caption(current)+'</h3>',preview(current),'</section>',
   '<section class="panel imp-confirm"><h2>Aplicar al BI de costos</h2>',
   '<p>Resumen de las hojas seleccionadas antes de excluir períodos.</p>',
   '<div class="imp-metrics">'+[['Filas válidas',number(s.accepted)],['Meses',s.input.months.length],['Ajustes negativos',number(s.negative)],['Total de la selección en COP',money(s.input.cents/100)]].map(([name,value])=>'<div>'+name+'<b>'+value+'</b></div>').join('')+'</div>',
   '<div class="imp-options" role="radiogroup" aria-label="Operación mensual">'+[
     ['append','Agregar meses nuevos','Omitir los meses ya cargados y conservar el histórico.'],
     ['update','Corregir meses','Elegir períodos existentes y sustituir su detalle completo.'],
     ['replace','Reemplazar toda la base','Solo para iniciar otra serie con los archivos seleccionados.']
    ].map(([k,label,note])=>'<label><input type="radio" name="imp-op" value="'+k+'"'+(operation===k?' checked':'')+'><span><b>'+label+'</b>'+note+'</span></label>').join('')+'</div>',
   changes(s),
   alert,
   s.repeated?'<p class="imp-info">'+number(s.repeated)+(s.repeated===1?' coincidencia':' coincidencias')+' en los campos de la selección. Verifique que los movimientos sean legítimos. Se conservarán todas las filas válidas de los meses a incorporar.</p>':'',
   s.rejected?'<p class="imp-alert">'+number(s.rejected)+(s.rejected===1?' fila con incidencias quedará':' filas con incidencias quedarán')+' fuera de la carga. Revise los avisos de cada hoja antes de continuar.</p>':'',
   '<p>Los movimientos se agrupan por mes, sede, centro, servicio, tipo, concepto y cuenta. No se modifican los archivos de origen.</p>',
   operation==='replace'?'<label class="imp-ack imp-alert"><input type="checkbox" data-replace-ack '+(s.reason?'disabled':'')+'><span>Entiendo que reemplazaré todo el histórico de esta base, incluidos los períodos anteriores que no figuran en estos archivos.</span></label>':'',
   '<label class="imp-ack"><input type="checkbox" data-ack '+(s.reason?'disabled':'')+'><span>Revisé los importes y confirmo '+(operation==='append'?'la incorporación de meses nuevos':operation==='update'?'la sustitución completa de los meses marcados':'el reemplazo de la base activa')+(s.rejected?' y la exclusión de las filas con errores':'')+'.</span></label>',
   '<div class="imp-buttons"><button class="btn primary" data-imp="apply" disabled>Guardar cambios '+icon('arrow-right')+'</button></div><div class="imp-response" role="status"></div></section>'
  ].join('');
  if(checked&&find('.imp-columns'))find('.imp-columns').open=true;
  if(prevScroll)find('.imp-list').scrollTop=prevScroll;
  if(oldPlan)find('.imp-plan')?.scrollTo(planLeft,planTop);
  if(!s.reason)approved=s;
 }
 function cancel(){
  batchId++;loading=false;items.length=0;approved=null;selection=0;
  selectedMonths.clear();operation='append';
  status.textContent='Carga cancelada. La base activa se conserva.';
  find('[data-imp="browse"]').disabled=false;
  redraw();find('[data-imp="browse"]').focus();
 }
 function confirmed(){
  return approved&&find('[data-ack]')?.checked&&(operation!=='replace'||find('[data-replace-ack]')?.checked);
 }
 async function apply(){
  if(loading||saving||!confirmed())return;
  saving=true;
  const {rows,months}=approved;
  const changed=new Set(months);
  const next=operation==='replace'?rows:operation==='append'?[...ctx.rows,...rows]:[...ctx.rows.filter(r=>!changed.has(r.month)),...rows];
  const source=operation==='replace'?'Carga local':'Base con carga local';
  const controls=root.querySelectorAll('input:enabled,select:enabled,button:enabled');
  controls.forEach(el=>el.disabled=true);
  const notice=find('.imp-response');
  notice.textContent='Guardando cambios…';
  notice.classList.remove('imp-alert');
  let done=false;
  try{
   done=await ctx.commit(next,source,{operation,months});
  }catch{
   // El controlador informa el motivo. La selección se conserva para volver a intentarlo.
  }finally{
   controls.forEach(el=>el.disabled=false);
   saving=false;
  }
  if(!done){
   notice.classList.add('imp-alert');
   notice.textContent='No se pudo guardar. La selección sigue disponible. Revise el estado del almacenamiento antes de volver a intentarlo.';
   return;
  }
  approved=null;items.length=0;review.innerHTML='';status.textContent='Cambios guardados en este navegador.';
 }
 root.addEventListener('click',e=>{
  if(saving)return;
  const btn=e.target.closest('button');if(!btn||btn.disabled)return;
  const d=btn.dataset;
  if(d.open!=null||d.remove!=null){
   if(d.remove!=null){selectedMonths.clear();items.splice(+d.remove,1);if(+d.remove<selection)selection--}
   else selection=+d.open;
   redraw();find('[data-open="'+selection+'"]')?.focus({preventScroll:true});
   return;
  }
  switch(d.imp){
   case 'browse':input.click();break;
   case 'cancel':cancel();break;
   case 'xlsx':case 'csv':try{template(d.imp)}catch(err){status.textContent=err.message}break;
   case 'errors':{
    const text=items[selection].result.messages.join('\r\n');
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob(['\ufeff'+text],{type:'text/plain;charset=utf-8'}));
    a.href=url;a.download='ESE-CEO-Incidencias_hoja_'+(selection+1)+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);break;
   }
   case 'apply':apply();break;
  }
 });
 root.addEventListener('change',e=>{
  if(saving)return;
  const el=e.target,d=el.dataset;
  if(el===input){load([...input.files]);input.value='';return}
  if(d.ack!=null||d.replaceAck!=null){find('[data-imp="apply"]').disabled=!confirmed();return}
  let selector='';
  if(!d.month)selectedMonths.clear();
  if(d.month){
   if(el.checked)selectedMonths.add(d.month);else selectedMonths.delete(d.month);
   selector='[data-month="'+d.month+'"]';
  }
  else if(d.toggle!=null){items[+d.toggle].enabled=el.checked;selector='[data-toggle="'+d.toggle+'"]'}
  else if(el.name==='imp-op'){operation=el.value;selector='[value="'+operation+'"]'}
  else if(d.choice){
   const item=items[selection],key=d.choice;
   if(['ym','mode','format'].includes(key))item[key]=el.value;
   else item.map[key]=el.value===''?null:+el.value;
   recalc(item);selector='[data-choice="'+key+'"]';
  }else return;
  redraw();find(selector)?.focus({preventScroll:true});
 });
 drop.addEventListener('dragover',e=>{e.preventDefault();drop.classList.add('over')});
 drop.addEventListener('dragleave',e=>{if(!drop.contains(e.relatedTarget))drop.classList.remove('over')});
 drop.addEventListener('drop',e=>{e.preventDefault();drop.classList.remove('over');load([...e.dataTransfer.files])});
}
window.Importar={render};
})();
