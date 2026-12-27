(()=>{
'use strict';
// Una factura, un mes, una población receptora. Todo el cálculo monetario se efectúa en centavos.
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const text=s=>String(s??'').trim();
const norm=s=>text(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
const idOf=o=>JSON.stringify([norm(o.site),norm(o.code)]);
const cop=v=>'$'+((v||0)/100).toLocaleString('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt=(n,d=2)=>n.toLocaleString('es-CO',{maximumFractionDigits:d});
const monthOk=s=>/^(19|20|21)\d\d-(0[1-9]|1[012])$/.test(s);
const types=['Energía eléctrica','Acueducto y alcantarillado','Gas','Aseo y desinfección','Vigilancia','Gestión de residuos','Lavandería','Alimentación','Arrendamiento','Mantenimiento','Telefonía e internet','Transporte','Servicios profesionales','Otro costo o gasto'];
const measures=['kWh','m³','m² atendidos','Horas de cobertura','kg','Raciones','Minutos','Horas de equipo','Personas','Puntos activos','Kilómetros','Atenciones','Días de estancia','Partes iguales','Otra unidad'];
const defaults=[0,1,1,2,3,4,4,5,2,7,9,10,6,11];
const docs=['Factura','Nota crédito','Comprobante interno'];
const nats=['Costo de prestación','Gasto administrativo','Otro gasto'];
const pick=(items,x)=>items.includes(x)?x:items[0];
// La entrada normal usa coma o punto decimal sin agrupar. Se permite la agrupación colombiana cuando no es ambigua.
function decimal(v,d=2){
 let s=text(v).replace(/^\$\s*/,'').replace(/[\u00a0 ]/g,'');
 if(/^\d{1,3}(\.\d{3})+,\d+$/.test(s)||d===2&&/^\d{1,3}(\.\d{3}){2,}$/.test(s))s=s.replaceAll('.','');
 else if(/^\d{1,3}(,\d{3})+\.\d+$/.test(s))s=s.replaceAll(',','');
 s=s.replace(',','.');
 if(!/^\d+(\.\d+)?$/.test(s))return null;
 const [i,r='']=s.split('.');
 if(r.length>d)return null;
 const x=Number(i+r.padEnd(d,'0'));
 return Number.isSafeInteger(x)&&x<=999999999999999?x:null;
}
const sum=xs=>xs.reduce((a,b)=>a+b,0);
const shares=(amount,weights,keys)=>{
 if(!amount)return weights.map(()=>0);
 const den=weights.reduce((a,n)=>a+BigInt(n),0n);
 if(!den)throw Error('El saldo común necesita al menos una medida positiva por inductor.');
 const parts=weights.map((n,i)=>{const value=BigInt(n)*BigInt(amount);return {i,v:Number(value/den),r:value%den,key:keys[i]}});
 const extra=amount-sum(parts.map(p=>p.v));
 const ranked=[...parts].sort((a,b)=>a.r===b.r?(a.key<b.key?-1:1):a.r>b.r?-1:1);
 for(let i=0;i<extra;i++)ranked[i].v++;
 return parts.map(p=>p.v);
};
function calculate(s){
 const gross=decimal(s.gross),out=decimal(s.out||0);
 if(!gross)throw Error('Indica el valor positivo del documento en COP, con máximo dos decimales.');
 if(out===null||out>=gross)throw Error('El importe excluido debe ser menor al valor del documento.');
 if(!s.rows.length)throw Error('Agrega un centro de costo o importa las medidas desde un archivo.');
 if(s.rows.length>2000)throw Error('El escenario admite hasta 2.000 centros receptores por documento.');
 const keys=s.rows.map(idOf);
 if(new Set(keys).size!==keys.length)throw Error('Hay un centro de costo repetido en la misma sede.');
 const ds=s.rows.map(r=>decimal(r.direct||0));
 if(ds.some(v=>v===null))throw Error('Revisa los importes directos. Usa valores positivos o cero, hasta dos decimales.');
 const net=gross-out,direct=sum(ds),pool=net-direct;
 if(pool<0)throw Error('Los directos exceden el valor a repartir en '+cop(-pool)+'. Ajusta el importe o las asignaciones.');
 const percent=s.dual&&pool?decimal(s.mix):0;
 if(s.dual&&pool&&(percent===null||percent===0||percent>=10000))throw Error('El peso de la segunda base debe estar entre 0,01 y 99,99 %.');
 if(s.dual&&pool&&norm(unit(s,1))===norm(unit(s,2)))throw Error('Elige dos inductores diferentes o desactiva la segunda base.');
 const get=(r,i)=>s['unit'+i]==='Partes iguales'?1:decimal(r['w'+i]||0,4);
 const w=s.rows.map(r=>get(r,1)),u=s.rows.map(r=>s.dual?get(r,2):0);
 if([...w,...u].some(v=>v===null)||!Number.isSafeInteger(sum(w))||!Number.isSafeInteger(sum(u)))throw Error('Revisa las medidas. Usa números sin signo con hasta cuatro decimales y totales inferiores a 900 mil millones.');
 if(pool>0&&(!sum(w)||(s.dual&&!sum(u))))throw Error('Registra al menos una medida positiva para cada base de reparto activa.');
 const pool2=Number((BigInt(pool)*BigInt(percent)+5000n)/10000n),pool1=pool-pool2;
 const a=shares(pool1,w,keys),b=shares(pool2,u,keys);
 const values=s.rows.map((r,i)=>({...r,d:ds[i],a:a[i],b:b[i],ind:a[i]+b[i],total:ds[i]+a[i]+b[i],base1:w[i]/(s.unit1==='Partes iguales'?1:10000),base2:u[i]/(s.unit2==='Partes iguales'?1:10000)}));
 const allocated=sum(values.map(t=>t.total)),gap=gross-out-allocated;
 if(gap!==0)throw Error('El reparto requiere revisión de redondeo.');
 return {gross,out,net,direct,pool,pool1,pool2,percent,allocated,gap,values,sign:s.type===docs[1]?-1:1};
}
const unit=(s,i)=>s['unit'+i]==='Otra unidad'?text(s['custom'+i]):s['unit'+i];
const label=s=>s.service===types.at(-1)?text(s.other):s.service;
const fieldNames=['site','code','direct','w1','w2','memo','month','unit1','unit2'];
const headers=['Sede','Código centro','Directo COP','Base 1','Base 2','Soporte','Mes','Unidad 1','Unidad 2'];
const aliases=[['ambito','sede o ambito'],['centro de costo','centro','codigo','cod centro','codigo centro de costo','centro costo'],['directo','importe directo','costo directo','valor directo'],['medida','base','inductor','inductor 1','medida 1'],['inductor 2','medida 2'],['referencia','nota','fuente'],['periodo'],[],[]];
const canon=x=>norm(x).replace(/[^a-z0-9]/g,'');
function matrixToRows(rows,s,centers){
 const start=rows.slice(0,25).findIndex(r=>r.some(x=>[headers[0],...aliases[0]].map(canon).includes(canon(x))));
 if(start===-1)throw Error('No se encontró la columna Sede. Usa la plantilla de inductores.');
 const head=rows[start].map(canon);
 const ix=fieldNames.map((k,j)=>{
  const match=head.map((n,i)=>[headers[j],...aliases[j]].map(canon).includes(n)?i:-1).filter(i=>i>=0);
  if(match.length>1)throw Error('Columna duplicada · '+headers[j]+'.');
  return match[0]??-1;
 });
 if(ix[1]<0||ix[2]<0&&ix[3]<0)throw Error('Incluye Código centro y al menos una columna de importe directo o Base 1.');
 const lookup=new Map(centers.map(t=>[idOf(t),t])),seen=new Set(),dest=[];
 for(let k=start+1;k<rows.length;k++){
  const row=rows[k];
  if(!row.some(x=>text(x)))continue;
  const x=Object.fromEntries(fieldNames.map((f,i)=>[f,text(row[ix[i]])]));
  const fail=m=>{throw Error('Fila '+(k+1)+' · '+m)};
  const key=idOf(x),center=lookup.get(key);
  if(!center)fail('No coincide la combinación sede y código con el catálogo activo.');
  if(seen.has(key))fail('Centro repetido en la misma sede. Consolida sus medidas en una fila.');
  if(x.month&&x.month!==s.month)fail('El período difiere del seleccionado. Usa AAAA-MM.');
  if(x.unit1&&norm(x.unit1)!==norm(unit(s,1))||x.unit2&&(!s.dual||norm(x.unit2)!==norm(unit(s,2))))fail('Las unidades no corresponden al escenario activo.');
  if(x.memo.length>180)fail('El soporte del centro supera los 180 caracteres.');
  if([x.direct,x.w1,x.w2].some((v,i)=>v!==''&&decimal(v,i?4:2)===null))fail('Revisa el importe y los valores de las bases. Usa dos decimales para COP y cuatro para las medidas.');
  if(!s.dual&&decimal(x.w2||0,4)>0)fail('Activa la segunda base antes de cargar sus medidas.');
  if([1,2].some(i=>s['unit'+i]==='Partes iguales'&&(i===1||s.dual)&&x['w'+i]!==''&&decimal(x['w'+i],4)!==10000))fail('En partes iguales, deja la medida vacía o escribe 1.');
  seen.add(key);dest.push({site:center.site,code:center.code,name:center.name,direct:x.direct,w1:x.w1,w2:x.w2,memo:x.memo});
 }
 if(!dest.length)throw Error('El archivo no contiene receptores.');
 return dest;
}
function parseText(s){
 const lines=s.replace(/^\ufeff/,'').split(/\r\n?|\n/);
 const first=lines.find(l=>l.trim())||'';
 const sep=[';','\t','|',','].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
 return lines.map((l,i)=>{
  const r=[];let field='',quoted=false;
  for(let j=0;j<l.length;j++){
   if(l[j]==='"'){if(quoted&&l[j+1]==='"'){field+='"';j++}else quoted=!quoted}
   else if(l[j]===sep&&!quoted){r.push(field);field=''}else field+=l[j];
  }
  if(quoted)throw Error('Revisa las comillas de la fila '+(i+1)+'.');
  return r.concat(field);
 });
}
async function readImport(f){
 if(!f.size||f.size>8*1024*1024)throw Error('Selecciona un archivo con datos, de máximo 8 MB.');
 const raw=await f.arrayBuffer();
 if(/\.(csv|tsv|txt)$/i.test(f.name)){
  let t=new TextDecoder().decode(raw);
  if(t.includes('\ufffd'))t=new TextDecoder('windows-1252').decode(raw);
  return parseText(t);
 }
 if(!/\.xlsx?$/i.test(f.name))throw Error('Usa Excel, CSV, TSV o TXT.');
 const book=XLSX.read(raw,{type:'array',cellFormula:true,dense:false,sheetRows:2002});
 const title=book.SheetNames.find(n=>norm(n)==='inductores')||book.SheetNames[0],ws=book.Sheets[title];
 if(!ws?.['!ref'])throw Error('No hay medidas en la hoja de inductores.');
 const range=XLSX.utils.decode_range(ws['!fullref']||ws['!ref']);
 if(range.e.r>2000||range.e.c>50)throw Error('Usa una hoja de máximo 2.001 filas y 51 columnas.');
 for(const [key,cell] of Object.entries(ws))if(cell.f||cell.t==='e')throw Error('Celda '+key+' · Pega valores calculados sin fórmulas ni errores.');
 return XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:'',range:0,blankrows:true});
}


const clone=o=>JSON.parse(JSON.stringify(o));
const field=(k,t,v,extra='')=>`<label>${esc(t)}<input data-in-key="${k}" value="${esc(v)}" ${extra}></label>`;
const options=(items,selected)=>items.map(t=>`<option value="${esc(t)}"${t===selected?' selected':''}>${esc(t)}</option>`).join('');
const select=(k,t,v,l)=>`<label>${esc(t)}<select data-in-key="${k}">${options(l,v)}</select></label>`;
const button=(a,t,style='',extra='')=>`<button type="button" data-in-do="${a}" class="btn ${style}" ${extra}>${t}</button>`;
const inputNum='type="text" inputmode="decimal" maxlength="22" placeholder="0"';
const getUnit=(s,j)=>s['unit'+j]===measures.at(-1)?field('custom'+j,'Unidad específica '+j,s['custom'+j],'maxlength="32"'):'';
function fresh(ctx,demo){
 const findCodes=['MISAM84','MISUAU81','MIADLB81'];
 const c=ctx.centers;
 let dest=findCodes.map(k=>c.find(x=>x.site==='CAIMI'&&x.code===k)).filter(Boolean);
 if(dest.length!==3)dest=c.slice(0,3);
 const month=ctx.months.at(-1)||new Date().toISOString().slice(0,7);
 return {kind:'inductores',month,demo,service:types[0],other:'',type:docs[0],nature:nats[0],gross:demo?'1000000':'',out:'',exclude:'',document:demo?'EJEMPLO-001':'',account:'',vendor:demo?'Proveedor de ejemplo':'',source:demo?'Ejercicio ilustrativo con mediciones supuestas':'',unit1:measures[0],unit2:measures[2],custom1:'',custom2:'',dual:false,mix:'30',origin:null,importTag:'',
  rows:demo?dest.map(({site,code,name},i)=>({site,code,name,direct:i?'':'100000',w1:String([400,350,250][i]),w2:'',memo:'Ejemplo de lectura '+(i+1)})):[]};
}
function restore(ctx){
 let o=ctx.initial;
 if(!o||o.kind!=='inductores'||!Array.isArray(o.rows)||o.rows.length>2000)return fresh(ctx,true);
 const s=fresh(ctx,false);
 for(const k of Object.keys(s))if(typeof s[k]==='string')s[k]=String(o[k]??s[k]).slice(0,500);
 s.demo=!!o.demo;s.dual=!!o.dual;s.type=pick(docs,s.type);s.nature=pick(nats,s.nature);s.service=pick(types,s.service);
 s.unit1=pick(measures,s.unit1);s.unit2=pick(measures,s.unit2);
 s.rows=o.rows.map(r=>Object.fromEntries(['site','code','name','direct','w1','w2','memo'].map(k=>[k,text(r?.[k]).slice(0,220)])));
 s.origin=o.origin&&typeof o.origin==='object'?Object.fromEntries(['month','site','code','name','category','account','detail','base','gross'].map(k=>[k,text(o.origin[k]).slice(0,400)])):null;
 return s;
}
function identity(s){return (s.demo?'demo-':'')+JSON.stringify([s.type,norm(s.vendor),norm(s.document)])}
function validate(s,ctx,o){
 if(!monthOk(s.month))return 'Indica el mes de causación.';
 if(!text(s.document)||!text(s.vendor))return 'Completa el documento y el proveedor o área de origen.';
 if(!label(s))return 'Identifica el servicio que se va a distribuir.';
 if(!text(s.source))return 'Registra la referencia del soporte y el criterio de la medición.';
 if(o.out>0&&!text(s.exclude))return 'Documenta el motivo de exclusión del importe.';
 if(o.pool&&(!unit(s,1)||s.dual&&!unit(s,2)))return 'Registra una unidad para cada inductor activo.';
 const ids=new Set(ctx.centers.map(idOf));
 if(s.rows.some(x=>!ids.has(idOf(x))))return 'Hay centros ausentes en la base activa. Valida sede y código antes de reutilizar.';
 if(s.origin&&(s.month!==s.origin.month||s.type!==docs[2]||s.account!==s.origin.account||decimal(s.gross)!==decimal(s.origin.gross)))return 'Cambió el período, la cuenta o el importe. Vuelve a tomar la referencia del BI o desvincúlala.';
 return '';
}
function sheetIn(s,rows){
 return {name:'Inductores',rows:[headers,...rows.map(r=>[r.site,String(r.code),decimal(r.direct||0)/100,s.unit1==='Partes iguales'?1:decimal(r.w1||0,4)/10000,!s.dual?'':s.unit2==='Partes iguales'?1:decimal(r.w2||0,4)/10000,r.memo,s.month,unit(s,1),s.dual?unit(s,2):''])],money:[2],widths:[22,19,18,15,15,32,13,18,18]};
}
function originText(s){
 const t=s.origin;
 return t?[t.base,t.month,t.site,t.code,t.name,t.category,t.account,t.detail].filter(Boolean).join(' · '):'Documento informado por el usuario';
}
function sheets(s,o,src,status){
 const sign=o.sign;
 const rows=[['Campo','Referencia'],['Estado',s.demo?'Ejemplo con cifras ficticias':'Simulación de costos'],['Control',status],['Período',s.month],['Tipo',s.type],['Referencia',s.document],['Emisor',s.vendor],['Servicio',label(s)],['Naturaleza',s.nature],['Cuenta',s.account||'Por verificar'],['Soporte de mediciones',s.source],['Catálogo del BI',src],['Origen',originText(s)],['Medidas importadas',s.importTag||'Registro manual'],['Motivo de exclusión',s.exclude||'No aplica'],['Alcance','Escenario separado del registro de ejecución. Validar las bases y evitar doble imputación antes de contabilizar.']];
 const money=[['Concepto','Valor COP'],['Documento',sign*o.gross/100],['Valor excluido',sign*o.out/100],['Neto a distribuir',sign*o.net/100],['Cargo directo',sign*o.direct/100],['Saldo indirecto',sign*o.pool/100],['Base 1 · '+unit(s,1),sign*o.pool1/100],...(s.dual?[['Base 2 · '+unit(s,2),sign*o.pool2/100]]:[]),['Asignado',sign*o.allocated/100],['Diferencia de control',o.gap/100]];
 const who=[['Sede','Centro','Nombre del centro','Directo COP','Indirecto COP','Total COP','% neto'],...o.values.map(r=>[r.site,r.code,r.name,sign*r.d/100,sign*r.ind/100,sign*r.total/100,+((100*r.total/o.net).toFixed(6))])];
 const bases=[['Sede','Centro',unit(s,1)||'Base 1','Cargo 1 COP',...(s.dual?[unit(s,2)||'Base 2','Cargo 2 COP']:[]),'Soporte'],...o.values.map(r=>[r.site,r.code,r.base1,sign*r.a/100,...(s.dual?[r.base2,sign*r.b/100]:[]),r.memo||s.source])];
 const notes=[['Control','Criterio'],['Medida 1',fmt(sum(o.values.map(r=>r.base1)),4)+' '+unit(s,1)+' · '+(o.pool?fmt(100-o.percent/100)+' % del saldo':'Sin saldo común')],...(s.dual?[['Medida 2',fmt(sum(o.values.map(r=>r.base2)),4)+' '+unit(s,2)+' · '+(o.pool?fmt(o.percent/100)+' % del saldo':'Sin saldo común')]]:[]),['Secuencia','Documento menos exclusiones y cargos directos. Distribuir el remanente en proporción a las medidas residuales.'],['Centavos','La segunda fracción se redondea al centavo y la primera recibe la diferencia. Los mayores residuos decimales reciben los centavos pendientes, con desempate por sede y código.'],['Uso','La carga es una simulación mensual. Verificar facturas repetidas y directos ya incluidos. Las notas crédito se muestran con signo negativo.']];
 return [{name:'Ficha',rows,widths:[24,84]},{name:'Conciliación',rows:money,money:[1],widths:[44,26]},{name:'Reparto',rows:who,money:[3,4,5],widths:[18,14,30,18,18,18,11]},{name:'Mediciones',rows:bases,money:s.dual?[3,5]:[3],widths:[19,14,14,18,...(s.dual?[14,18]:[]),30]},{name:'Método',rows:notes,widths:[23,86]}];
}
function mount(holder,ctx){
 const root=document.createElement('section');root.className='inc';holder.replaceChildren(root);
 let s=restore(ctx),site=ctx.sites.includes('CAIMI')?'CAIMI':ctx.sites[0],preview=null,op=0,origins=[],saved='',cached=null;
 const q=x=>root.querySelector(x),qa=x=>[...root.querySelectorAll(x)];
 const savedText=entry=>'Versión '+entry.version+' · '+new Date(entry.at).toLocaleString('es-CO')+' · '+entry.id.slice(0,8);
 const loaded=ctx.initial&&ctx.history().find(v=>v.identity===identity(s)&&JSON.stringify(v.state)===JSON.stringify(ctx.initial));
 if(loaded)saved=savedText(loaded);
 function dirty(){saved='';preview=null;op++;ctx.draft(clone(s))}
 const setHint=(t,bad=false)=>{const n=q('.inc-hint');n.textContent=t;n.classList.toggle('inc-bad',bad);n.hidden=!t};
 function doc(){
 return `<div class="inc-fields">
 ${select('service','Servicio',s.service,types)}${s.service===types.at(-1)?field('other','Nombre del servicio',s.other,'maxlength="80"'):''}
 ${select('nature','Tratamiento',s.nature,nats)}${field('month','Mes de causación',s.month,'type="month" min="1900-01" max="2199-12"')}
 ${select('type','Clase de documento',s.type,docs)}${field('document','Número o referencia',s.document,'placeholder="Ej. FE-123" maxlength="64"')}
 ${field('vendor','Proveedor o área',s.vendor,'maxlength="90"')}${field('account','Cuenta contable',s.account,'maxlength="36" placeholder="Si está disponible"')}
 ${field('gross','Valor del documento · COP',s.gross,inputNum)}${field('out','Valor excluido · COP',s.out,inputNum)}${field('exclude','Motivo de exclusión',s.exclude,'placeholder="Si corresponde" maxlength="140"')}
 </div>
 <div class="inc-help">Registra importes sin separador de miles. Las notas crédito se ingresan en positivo y reducen el saldo. Excluye partidas ajenas a este mes o ya reconocidas en otro documento.</div>
 ${s.origin?`<div class="inc-note"><b>Referencia del BI</b> · ${esc(originText(s))} · ${cop(decimal(s.origin.gross))} ${button('unlink','Desvincular')}</div>`:''}
 <details class="inc-bi"><summary>Tomar un valor mensual del BI de costos</summary><p>Elige una línea agregada del mes de causación. Reemplaza el valor, la cuenta y la referencia del documento. El BI conserva su importe original, por lo que el reparto requiere una reclasificación antes de sumarlo a cualquier consolidado.</p>
 <div class="inc-toolbar"><label>Buscar en el período<input data-in-find type="search" placeholder="Sede, cuenta, código o concepto"></label><label class="inc-wide">Registro de origen<select data-in-src></select></label>${button('origin','Tomar referencia')}</div><small data-in-note></small></details>`;
 }
 function bases(){
 return `<div class="inc-fields">
 ${select('unit1','Base de distribución',s.unit1,measures)}${getUnit(s,1)}
 ${s.dual?select('unit2','Segunda base',s.unit2,measures)+getUnit(s,2)+field('mix','Peso de la segunda base (%)',s.mix,inputNum):''}
 <label class="inc-switch"><input type="checkbox" data-in-key="dual"${s.dual?' checked':''}>Usar dos bases</label></div>
 <label class="inc-source">Soporte de las medidas y criterio de reparto<input data-in-key="source" value="${esc(s.source)}" maxlength="300" placeholder="Ej. Lecturas de medidores del mes y plano de áreas de apoyo"></label>
 <div class="inc-help">Registra en cada centro lo que se le carga directamente, en pesos. Para distribuir el saldo, usa medidas que excluyan lo ya imputado. Con medida cero, el centro queda fuera de esa base. En partes iguales, todos reciben la misma proporción.</div>`;
 }
 function line(r,i){
 const t=esc(r.site+' · '+r.code),amount=(k,caption,v,readonly=false)=>`<label><span>${esc(caption)}</span><input data-in-row="${i}" data-in-col="${k}" ${readonly?'readonly':''} value="${esc(v)}" aria-label="${esc(caption)} · ${t}" ${k==='memo'?'maxlength="180" placeholder="Soporte específico"':inputNum}></label>`;
 return `<div class="inc-line"><div class="inc-who"><strong>${esc(r.name)}</strong><span>${t}</span>${amount('memo','Soporte',r.memo)}</div>
 ${amount('direct','Directo COP',r.direct)}
 ${[1,...(s.dual?[2]:[])].map(j=>amount('w'+j,unit(s,j)||'Medida '+j,s['unit'+j]==='Partes iguales'?'1':r['w'+j],s['unit'+j]==='Partes iguales')).join('')}
 <div class="inc-result" data-in-result="${i}"></div>${button('delete','×','inc-remove',`data-ix="${i}" aria-label="Quitar ${t}"`)}</div>`;
 }
 function render(){
  root.innerHTML=`<header class="panel inc-top"><div><strong data-in-status></strong><small data-in-saved></small></div>
 <div class="inc-buttons">${button('new','Nuevo')+button('copy','Reutilizar centros')+button('demo','Ejemplo')+button('xlsx','Excel')+button('pdf','PDF')+button('save','Guardar versión','primary')}<a href="#historial">Historial →</a></div></header>
 <div class="inc-hint" role="status" hidden></div><div data-in-kpis aria-live="polite"></div>
 <article class="panel inc-doc"><div class="inc-title"><h2><em>1</em>Documento de origen</h2><small>Causación mensual · COP</small></div>${doc()}</article>
 <article class="panel"><div class="inc-title"><h2><em>2</em>Inductores y centros receptores</h2><small>Hasta dos bases simultáneas</small></div>
 ${bases()}
 <div class="inc-toolbar"><label>Sede o ámbito<select data-in-location>${options(ctx.sites,site)}</select></label>
 <label class="inc-wide">Centro de costo<select data-in-center></select></label>
 ${button('add','Agregar centro')+button('all','Toda la sede')}</div>
 <div class="inc-buttons inc-files">${button('template','Plantilla Excel')+button('load','Cargar medidas')}<input type="file" accept=".xlsx,.xls,.csv,.tsv,.txt" data-in-file hidden><small>Excel o plano · Hasta 8 MB</small>${s.rows.length?button('clear','Vaciar centros','inc-plain'):''}</div>
 <div data-in-preview></div><small class="inc-tag" data-in-import></small>
 <div class="inc-data${s.dual?' inc-dual':''}"><div class="inc-line inc-head"><span>Centro receptor · ${s.rows.length}</span><span>Directo COP</span><span>${esc(unit(s,1)||'Base 1')}</span>${s.dual?'<span>'+esc(unit(s,2)||'Base 2')+'</span>':''}<span>Asignación COP</span><span></span></div>
 ${s.rows.length?s.rows.map(line).join(''):'<p class="inc-empty">Agrega centros desde el catálogo o selecciona toda la sede para completar las medidas.</p>'}</div></article>
 <article class="panel"><div class="inc-title"><h2><em>3</em>Conciliación y uso por protocolo</h2><small>Los escenarios permanecen separados de la ejecución</small></div><div data-in-audit></div></article>`;
  renderCenters();refresh();
 }


 function renderCenters(){
  const used=new Set(s.rows.map(idOf));
  const active=ctx.centers.map((t,i)=>[t,i]).filter(([t])=>t.site===site&&!used.has(idOf(t)));
  q('[data-in-center]').innerHTML=active.map(([t,i])=>`<option value="${i}">${esc(t.code+' · '+t.name)}</option>`).join('')||'<option value="">Sin centros pendientes</option>';
  q('[data-in-do="add"]').disabled=q('[data-in-do="all"]').disabled=!active.length;
 }
 function renderOrigins(){
  const term=norm(q('[data-in-find]').value);
  const matches=ctx.data.filter(t=>t.month===s.month&&t.amount>0&&norm([t.site,t.code,t.name,t.category,t.account,t.detail].join(' ')).includes(term));
  origins=matches.slice(0,250);
  q('[data-in-src]').innerHTML=origins.map((t,i)=>`<option value="${i}">${esc([t.site,t.code,t.account,t.detail||t.category,cop(Math.round(t.amount*100))].filter(Boolean).join(' · '))}</option>`).join('')||'<option>Sin registros positivos</option>';
  q('[data-in-do="origin"]').disabled=!origins.length;
  q('[data-in-note]').textContent=origins.length+' de '+matches.length+' líneas positivas visibles · '+s.month+'. Ajusta la búsqueda para reducir la lista.';
 }
 function refresh(){
  cached=null;
  q('[data-in-status]').textContent=s.demo?'Ejemplo con valores supuestos':'Simulación mensual · '+s.month;
  q('[data-in-saved]').textContent=saved||(s.demo?'Usa Nuevo para registrar una factura.':'Borrador de la pestaña · Guarda una versión para conservarlo.');
  q('[data-in-import]').textContent=s.importTag?'Medidas de '+s.importTag+'. El reparto incorpora los ajustes realizados en pantalla.':'';
  if(!preview)q('[data-in-preview]').replaceChildren();
  const k=q('[data-in-kpis]'),audit=q('[data-in-audit]'),results=qa('[data-in-result]');
  let o;
  try{o=calculate(s)}catch(e){
   k.innerHTML=`<div class="inc-note inc-bad">${esc(e.message)}</div>`;
   audit.textContent=e.message;results.forEach(el=>el.textContent='—');return;
  }
  const signed=v=>cop(v*o.sign),pending=validate(s,ctx,o);
  const prior=ctx.history().filter(x=>x.identity===identity(s)).length;
  cached={o,pending};
  k.innerHTML=`<div class="inc-kpi">${[['Neto a distribuir',signed(o.net),signed(o.out)+' excluido'],['Directo',signed(o.direct),fmt(100*o.direct/o.net)+' % del neto'],['Indirecto',signed(o.pool),fmt(100*o.pool/o.net)+' % del neto'],['Diferencia',signed(o.gap),'Reparto conciliado']].map(([a,b,c])=>`<div><small>${a}</small><strong>${b}</strong><small>${c}</small></div>`).join('')}</div>`;
  results.forEach((el,i)=>{
   const t=o.values[i];
   el.innerHTML=`<b>${signed(t.total)}</b><span>Indirecto ${signed(t.ind)}</span>${s.dual?`<span>B1 ${signed(t.a)} · B2 ${signed(t.b)}</span>`:''}`;
  });
  const pivot=[...o.values].sort((x,y)=>y.total-x.total);
  const top=pivot[0],fraction=j=>signed(o['pool'+j])+' × '+fmt(top['base'+j],4)+' / '+fmt(sum(o.values.map(r=>r['base'+j])),4);
  const explanation=esc(top.site+' · '+top.code)+' recibe '+signed(top.total)+'. El directo es '+signed(top.d)+(o.pool?' y el indirecto es '+signed(top.ind)+'. La base 1 aporta '+fraction(1)+(s.dual?' y la base 2 aporta '+fraction(2):'')+' antes del ajuste de centavos.':'. Se asignó todo el valor directamente.');
  const basis=j=>`<div><b>${signed(o['pool'+j])}</b><small>Base ${j} · ${fmt(sum(o.values.map(r=>r['base'+j])),4)} ${esc(unit(s,j))}${s.dual&&o.pool?' · '+fmt(j===2?o.percent/100:100-o.percent/100)+' %':''}</small></div>`;
  audit.innerHTML=`<div class="inc-recap"><div><b>${signed(o.allocated)}</b><small>Asignado a ${s.rows.length} centros</small></div>${o.pool?basis(1)+(s.dual?basis(2):''):'<div><b>100 % directo</b><small>Sin saldo común</small></div>'}</div>
  <div class="inc-legend"><i></i>Directo <i></i>Indirecto <span>% del valor neto</span></div>
  ${pivot.slice(0,8).map(t=>`<div class="inc-bar"><span>${esc(t.site+' · '+t.code)}</span><div><i style="width:${100*t.d/o.net}%"></i><i style="width:${100*t.ind/o.net}%"></i></div><b>${fmt(t.total/o.net*100)} %</b></div>`).join('')}
  <p class="inc-help">${pivot.length>8?'Se muestran los ocho centros de mayor asignación. ':''}Del valor del documento se restan las exclusiones y los directos. El saldo se reparte según cada medida. Los centavos pendientes se asignan a los mayores residuos, con desempate por sede y código.</p>
  <details class="inc-bi"><summary>Cómo se calculó la mayor asignación</summary><p>${explanation}</p></details>
  ${pending?`<div class="inc-note inc-bad">${esc(pending)}</div>`:''}
  ${prior?`<div class="inc-note">Hay ${prior} versiones de la misma referencia y emisor. La siguiente versión conserva las anteriores. Usa una sola para el cierre.</div>`:''}
  ${o.sign>0&&s.nature===nats[0]?`<div class="inc-toolbar"><label class="inc-wide">Costo mensual para el simulador de protocolos<select data-in-transfer>${o.values.map((v,i)=>v.total?`<option value="${i}">${esc([v.site,v.code,v.name,signed(v.total)].join(' · '))}</option>`:'').join('')}</select></label>${button('transfer','Llevar a protocolos','',pending?'disabled':'')}</div><p class="inc-help">Usa el total asignado como costo mensual del centro. Si ya incluye un cargo directo registrado en el protocolo, depúralo antes de transferir. No se modifica el BI.</p>`:'<div class="inc-note">Los gastos y las notas crédito se documentan por separado y no se trasladan al costo de un protocolo.</div>'}
  <div class="inc-buttons inc-end">${button('save','Guardar versión','primary')+button('xlsx','Exportar Excel')+button('pdf','Guardar PDF')}<a href="#historial">Ver historial →</a></div>`;
 }
 function ready(){
  if(!cached||cached.pending){const msg=cached?.pending||q('[data-in-audit]').textContent;ctx.toast(msg);return null}
  return cached.o;
 }
 function out(kind){
  const o=ready();if(!o)return;
  const title='Reparto-'+s.month+'-'+s.document.replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,36);
  const sh=sheets(s,o,ctx.source,saved||'Borrador sin número de versión');
  if(kind==='pdf')ctx.print(title,sh);else ctx.exportBook(title,[...sh,sheetIn(s,s.rows)]);
 }
 function template(){
  const rows=s.rows.length?s.rows:ctx.centers.filter(t=>t.site===site).map(t=>({...t,direct:'',w1:'',w2:'',memo:''}));
  if(!rows.length)return ctx.toast('Selecciona una sede con centros activos.');
  if(rows.some(r=>decimal(r.direct||0)===null||decimal(r.w1||0,4)===null||decimal(r.w2||0,4)===null))return ctx.toast('Corrige los números antes de exportar la plantilla.');
  const list=[['Sede','Código centro','Nombre'],...ctx.centers.map(r=>[r.site,String(r.code),r.name])];
  const help=[['Columna','Instrucción'],['Inductores','Conserva la primera fila. La hoja incluye las medidas en pantalla. Revisa las de ejemplo antes de trabajar.'],['Sede y código','Usa pares del catálogo, uno por fila. Quita los centros ajenos a la factura.'],['Directo COP','Valor que corresponde íntegramente al centro. Ingresa dos decimales como máximo.'],['Base 1 y Base 2','Medidas del saldo común, positivas o cero y hasta cuatro decimales. Mantén las unidades elegidas. La segunda base es opcional.'],['Soporte','Referencia de la medición, sin datos personales.'],['Mes','Texto AAAA-MM. Todas las filas del documento pertenecen al mismo período.'],['Carga','Usa valores sin fórmulas. Selecciona el mismo mes y bases al importar. Solo se leen los receptores y las medidas.']];
  ctx.exportBook('Plantilla-inductores-'+s.month,[sheetIn(s,rows),{name:'Catálogo',rows:list,widths:[24,18,52]},{name:'Guía',rows:help,widths:[25,84]}]);
 }
 async function importFile(f){
  if(!f)return;
  const v=++op;preview=null;
  q('[data-in-preview]').innerHTML='<div class="inc-note">Revisando medidas…</div>';
  try{
   const table=await readImport(f);
   if(!root.isConnected||v!==op)return;
   if(table.length>2001)throw Error('Usa un archivo con máximo 2.001 filas.');
   const rows=matrixToRows(table,s,ctx.centers);
   const direct=sum(rows.map(r=>decimal(r.direct||0)));
   if(!Number.isSafeInteger(direct))throw Error('La suma de los directos supera el límite de precisión.');
   const net=decimal(s.gross||0)-(decimal(s.out||0)||0);
   if(net>0&&direct>net)throw Error('El total directo supera el neto disponible. Revisa primero el documento.');
   preview={rows,tag:f.name+' · '+rows.length+' centros · '+new Date().toISOString().slice(0,10)};
   q('[data-in-preview]').innerHTML=`<div class="inc-note"><b>${esc(f.name)}</b> · ${rows.length} centros · ${cop(direct)} en directos. Se reemplazarán las filas actuales al confirmar y se conservará la información del documento.<div class="inc-buttons">${button('apply','Aplicar medidas','primary')+button('cancel','Cancelar')}</div></div>`;
  }catch(e){if(v===op&&root.isConnected)q('[data-in-preview]').innerHTML=`<div class="inc-note inc-bad" role="alert">${esc(e.message)} No se modificó el escenario.</div>`}
 }
 const confirmChange=()=>s.demo||window.confirm('Se reemplazará el borrador actual. Si quieres conservarlo, cancela y guarda una versión antes de continuar.');
 function act(b){
  const a=b.dataset.inDo;
  if(!a)return;
  if(a==='load')return q('[data-in-file]').click();
  if(a==='template')return template();
  if(['pdf','xlsx'].includes(a))return out(a);
  if(a==='save'){
   const o=ready();if(!o)return;
   const entry=ctx.save({title:(s.demo?'Ejemplo · ':'')+label(s)+' · '+s.document+' · '+s.month,summary:s.nature+' · '+cop(o.sign*o.allocated)+' · '+s.rows.length+' centros · diferencia $0,00',identity:identity(s),state:clone(s)});
   if(entry){
    const previous=saved;
    saved=savedText(entry);refresh();
    if(saved!==previous)ctx.toast('Reparto guardado en el historial.');
   }
   return;
  }
  if(a==='transfer'){
   const o=ready();if(!o)return;
   const r=o.values[Number(q('[data-in-transfer]').value)];
   if(!r||!r.total||o.sign<0||s.nature!==nats[0])return;
   const reference=[s.demo?'EJEMPLO':'Reparto',s.type,s.document,s.vendor,s.month,r.site,r.code,label(s),s.account,s.source,r.memo,saved||'Borrador'].filter(Boolean).join(' · ');
   ctx.draft(clone(s));ctx.transfer({site:r.site,code:r.code,name:r.name,month:s.month,amount:r.total/100,reference,identity:identity(s)});return;
  }
  if(a==='new'||a==='demo'||a==='copy'){
   if(!confirmChange())return;
   const old=s;s=fresh(ctx,a==='demo');
   if(a==='copy'){
    for(const k of ['nature','service','other','unit1','unit2','custom1','custom2','dual','mix','account'])s[k]=old[k];
    s.rows=old.rows.map(({site,code,name})=>({site,code,name,direct:'',w1:'',w2:'',memo:''}));
   }
  }else if(a==='delete')s.rows.splice(+b.dataset.ix,1);
  else if(a==='clear'){
   if(!window.confirm('¿Quitar todas las filas de este borrador?'))return;s.rows=[];s.importTag='';
  }else if(a==='add'||a==='all'){
   const select=q('[data-in-center]'),indexes=a==='all'?[...select.options].map(o=>o.value):[select.value];
   if(indexes.some(v=>v===''))return;
   for(const j of indexes){const {site,code,name}=ctx.centers[+j];s.rows.push({site,code,name,direct:'',w1:'',w2:'',memo:''})}
  }else if(a==='origin'){
   const r=origins[+q('[data-in-src]').value];if(!r)return;
   const {site,code,name,category,month}=r,account=text(r.account),detail=text(r.detail),gross=r.amount.toFixed(2);
   s.origin={site,code,name,category,account,detail,month,base:ctx.source,gross};
   s.type=docs[2];s.vendor='BI · '+site+' · '+code;s.document='BI-'+month+'-'+code+'-'+(account||category)+'-'+detail;s.gross=gross;s.account=account;
   s.nature=String(r.type).startsWith('Admin')?nats[1]:nats[0];
   s.service=types.at(-1);s.other=detail||category;
   if(/energia/.test(norm(detail)))s.service=types[0];else if(/acueducto/.test(norm(detail)))s.service=types[1];
  }else if(a==='unlink')s.origin=null;
  else if(a==='apply'&&preview){s.rows=preview.rows;s.importTag=preview.tag}
  else if(a==='cancel'){preview=null;q('[data-in-preview]').replaceChildren();return}
  else return;
  dirty();render();
  if(a==='add'||a==='all')qa('[data-in-col="direct"]').at(a==='all'?0:-1)?.focus({preventScroll:true});
 }
 root.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled)act(b)});
 root.addEventListener('toggle',e=>{if(e.target.matches('.inc-bi')&&e.target.open)renderOrigins()},true);
 root.addEventListener('input',e=>{
  const t=e.target,k=t.dataset.inKey;
  if(t.hasAttribute('data-in-find')){renderOrigins();return}
  if(t.tagName!=='INPUT'||['checkbox','file'].includes(t.type))return;
  if(t.dataset.inCol)s.rows[+t.dataset.inRow][t.dataset.inCol]=t.value;
  else if(k)s[k]=t.value;else return;
  if(k==='month'&&q('.inc-bi').open)renderOrigins();
  setHint('');dirty();refresh();
 });
 root.addEventListener('change',e=>{
  const t=e.target,k=t.dataset.inKey;
  if(t.hasAttribute('data-in-file')){const f=t.files[0];t.value='';void importFile(f);return}
  if(t.hasAttribute('data-in-location')){site=t.value;renderCenters();return}
  if(k&&(t.tagName==='SELECT'||t.type==='checkbox')){
   const next=t.type==='checkbox'?t.checked:t.value;
   const j=k==='unit2'?2:1;
   const changeUnit=k==='unit1'||k==='unit2'||k==='service'&&measures[defaults[types.indexOf(next)]]!==s.unit1;
   if(changeUnit&&s.rows.some(r=>Number(r['w'+j])!==0)&&!window.confirm('Cambiar de unidad borrará las medidas de esta base. Los cargos directos se conservan. ¿Continuar?')){t.value=s[k];return}
   s[k]=next;
   if(k==='service')s.unit1=measures[defaults[types.indexOf(next)]];
   if(changeUnit){s.rows.forEach(r=>r['w'+j]='');s['custom'+j]=''}
   if(k==='dual'&&s.dual&&s.unit2===s.unit1)s.unit2=s.unit1===measures[2]?measures[0]:measures[2];
   dirty();render();q('[data-in-key="'+k+'"]')?.focus({preventScroll:true});
  }else if(k==='custom1'||k==='custom2'){
   const j=Number(k.slice(-1)),caption=unit(s,j)||'Base '+j;
   q('.inc-head span:nth-child('+(2+j)+')').textContent=caption;
   qa('[data-in-col="w'+j+'"]').forEach(el=>{el.previousElementSibling.textContent=caption;const r=s.rows[+el.dataset.inRow];el.setAttribute('aria-label',caption+' · '+r.site+' · '+r.code)});
  }
 });
 ctx.register({xlsx:()=>out('xlsx'),pdf:()=>out('pdf')});render();
}
window.InductoresCEO={mount};
})();

