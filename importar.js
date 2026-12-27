/* La selección es provisional. Solo ctx.commit guarda la base tras la confirmación. */
(()=>{
'use strict';
const fields={
 month:['Período','periodo|periodo contable|periodo mes|periodo de costeo|fecha contabilizacion|fecha de contabilizacion|mes costo|ano mes|mes ano|fecha|fecha de registro|fecha de movimiento|mes|month'],
 year:['Año separado','ano|vigencia|year'],
 code:['Código de centro','codigo|codigo de centro|codigo centro|codigo centro costo|codigo centro de costo|codigo de centro de costo|codigo de centro de costos|codigo centro de costos|codigo centro costos|centrocosto codigo|centro costo codigo|centro de costo codigo|centro de costos codigo|cod centro de costo|cod centro de costos|cod centro|cod centro costo|centro codigo|code|cod|ceco'],
 name:['Centro de costo','centro|nombre|nombre centro|nombre de centro|centro costo|centro de costo|centro de costos|nombre centro de costos|nombre centro de costo|centro costo nombre|centro de costo nombre|centro de costos nombre|name'],
 site:['Sede','sede|punto de atencion|centro de atencion|unidad hospitalaria|nombre sede|site'],
 type:['Tipo de centro','tipo|tipo de centro|tipo centro|tipo centro de costo|tipo centro de costos|tipo de centro de costo|tipo de centro de costos|clase centro|type|grupo'],
 category:['Concepto','tipo de detalle|tipo detalle del costo|tipo detalle|tipo detalle costo|concepto|categoria|componente|detalle|rubro|grupo de costo|tipo de costo|category'],
 amount:['Valor en COP','valor|valor cop|valor movimiento|valor costo|valor del costo|valor total cop|valor total|valor neto|importe|total|costo|costo total|monto|costo cop|valor pesos|amount|total previo reparto|total cop'],
 account:['Cuenta contable','cuenta contable numero|numero de cuenta contable|codigo cuenta contable|cuenta contable codigo|cuenta contable|cuenta|numero cuenta|codigo cuenta|account'],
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
const annual=/(^| )(ano|anual|anuales|acumulados?|acumuladas?|ytd|consolidado anual|resumen anual|trimestr(?:e|al)|semestr(?:e|al)|bimestr(?:e|al)|q[1-4])( |$)/;
const seedDigests={"2024-01":"26cbfca371f015e0369ba6ca571581cd547def4ebb9c61bc6cccd02276235a9f","2024-02":"17ae7a6637f8d84b6f14e189c0c62e7601c99d73521314b72cfa4d33748d73f4","2024-03":"ef13d97362c1d30184627bf1199af89dd2666c0e5739eb4e81e338778aac317b","2024-04":"83eb594921b2156c0ed31fc36edb57ad22caa9ea15fd1544d2ccd4386f6445fa","2024-05":"9bbdd494d82f06a0642b1f76072eea33fd14c091976347eeec3f11d5d9dc9cb0","2024-06":"489d064625151440be23081ce706635ae3cbaee512c0aa54febef71a34599636","2024-07":"bf713cbec9bf136f1723e0f901867b051eb60d7b79ff78c1952d387222504be9","2024-08":"2d3ff716db6061538e84c82f19fb9f20c5ef79c29da26545b579c13634ea685d","2024-09":"c7aa4ae8aad14c55df3a043185e306b3f8285f228eb50a58b692826e8fb27f3d","2024-10":"bc91b631400b27831c8f85c180388cd1a78392bdbf0bcbbd00f5f39bb572fcbc","2024-11":"c8aeb16d10ca6aa0634b22e6b2a010b30ac37a8b22a041706ab76c686f6809a7","2024-12":"737fc85e23df89c0e494fb029c471c00b28e262a288ef67d1b257a9ab3729f14","2024-acumulado":"751830c55d87103d5f95516f5506dacd579c3e0b2e5f02f110d8940a733c6612","2025-01":"4350170b1b4fcaae24a8e32f44af68dd641b85a84a0765d69730546448df85df","2025-02":"6cbb11e2a34f5d8c97acc3d89490a2db80d35bf21df29c54c9ec3f3bfb05908e","2025-03":"2abd0131800f682f52ecad9e8d3946e82db6589de71ad500614f8d466d12e1a9","2025-04":"7ae486868e9e0313b6f9385a086316ea783e7b7997e3772fa1aee6695beb13a6","2025-05":"8cde18a7d3386cc8cedfec9276285ece2640ca7fa968541c18d6572ad60b729b","2025-06":"182c7d951237758d7d46206a1e3024ac0d8a650415682040394edb45c0cdf607","2025-07":"419cdc193e0bebed7610a2cb0331c1707c474e1e0bba2feba56c1065c88554c9","2025-08":"588e004796542039d734404036ed5af1b66875a4cb9dc6985e559fe50c40b042","2025-09":"9dc310d4186d8de1ea5d0381ffc793fdacf784f96b51a96350fcf10f3f3cf9c9","2025-10":"f703786f7f773cafe58bedcbf5fd98d94726ce68445b9b2d34b3137e0f5c1547","2025-11":"59edc9620425ee74c811b0346b258828e47e5f9eac15b6ce9405e8e3f505c9e4","2025-12":"948525e469f737dfe379dbd4b4cee67cc36ca8b006e38e2579b5cf487560cc39","2025-acumulado":"519a478fce70440247caa6cb95f806135b4f4f3e4d883cfa3203b8423d2fa918","2026-01":"982db7dc2de4086cac5ba3a7c8ffb80641c3ab29fe32868d0f0a0800b8469872","2026-02":"6293f4a197221185a740af7c1a32ca13e73509e62eb9a7c9cde97c0acc049d3c","2026-03":"de92f8bd740c5d4065e9eae3f03fc8f25e27bdc77d9bfa0b457b9f22afec00d2","2026-04":"dff32dde630a11e249eff53c0989871ea591aabe023ca757ea43bd2ae26d66d5","2026-05":"4c951190d1ca9f5033657a378836ad3ff14bd5aad539937bb77eaaa9f4c20ed7","2026-06":"abb7e510137047a182935c4faec07b1d263dda53af7cd02eec49740d0f9eb3ae","2026-07":"713f79fc966d1ab60c6223671390d35a7d66e12d4343709e4306b71403279526","2026-08":"62827327b5292d010e3c53d17830f7824d45353bb5db290620a5659c953f2334","2026-09":"25ca038c65a056e2a0580cd376012c9eb2fae3a6f2a7d78dea19ff6d71c76a77","2026-acumulado":"f9ff68b7416b3264b4bf8cd2ec350f29623c6f47242893c625f23fbacc30894c"};
const matchDigest=hash=>hash?Object.keys(seedDigests).find(k=>seedDigests[k]===hash):null;
const hash=async bytes=>globalThis.crypto?.subtle?Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join(''):'';
const image=s=>s?esc(s.slice(0,16))+'…':'Sin huella';
const audit=()=>typeof BASE!=='undefined'?BASE.control:[];
const seedCatalog=new Map((typeof BASE!=='undefined'?BASE.data:[]).map(r=>[r[1],{site:r[0],name:r[2],group:r[3]}]));
const fmtDate=t=>t?new Date(t).toLocaleString('es-CO',{hourCycle:'h23'}):'Serie de origen';
const clean=v=>String(v??'').trim().replace(/[\s\u0000-\u001f]+/g,' ');
const norm=v=>clean(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const esc=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
const number=n=>n.toLocaleString('es-CO',{maximumFractionDigits:2}),money=v=>'$'+v.toLocaleString('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2});
const lookup=new Map();
for(const [key,[,aliases]] of Object.entries(fields))for(const a of aliases.split('|'))lookup.set(a,key);
const keyFor=v=>{const n=norm(v);return lookup.get(n)||lookup.get(n.replace(/\b(nro|no|numero)\b/g,'numero'))||''};
function fieldMap(labels){
 const map={};
 labels.forEach((t,i)=>{let k=keyFor(t);if(k && map[k]==null)map[k]=i});
 return map;
}
// Automático sigue la convención COP ante un único separador y tres dígitos finales.
function currency(v,mode){
 if(typeof v==='number'){
  const n=Math.abs(v),u=Math.round(Number(n+'e2')||n*100);
  return Number.isSafeInteger(u)?Math.sign(v)*u:null
 }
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
 if(typeof candidate==='number'&&candidate>=20000&&candidate<73050){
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
 const keys=labels.map(norm),pos=n=>keys.indexOf(n);
 const positions=['distribucion primaria','distribucion secundaria','costo total','facturado'].map(pos);
 if(positions.every(n=>n>=0)){
  const lines=[],seenCodes=new Set();let invalid=0;
  for(const [idx,raw] of rows){
   const type=mapType(raw[map.type]),code=clean(raw[map.code]),name=clean(raw[map.name]);
   if(type==='Sin clasificar')continue;
   const a=positions.map(j=>currency(raw[j],'auto'));
   if(!code||!name||a.slice(0,3).some(v=>v==null)||(a[3]==null&&clean(raw[positions[3]]))||seenCodes.has(code)){invalid++;continue}
   seenCodes.add(code);
   const [primary,secondary,total,bill]=a;
   lines.push([idx,code,name,type,primary,secondary,total,bill,total-primary-secondary]);
  }
  return {file,sheet,header:header+1,control:{lines,invalid},enabled:false}
 }
 if((pos('sede')>=0&&pos('nombre entidad')>=0&&pos('valortotal')>=0)||pos('total factura')>=0||pos('ventas netas reconocidas cop')>=0){
  throw Error('La hoja contiene facturación o ventas. Solo se admiten costos mensuales en esta sección. Las ventas reconocidas se cargan por separado en Ventas y resultados.')
 }
 const stem=file.replace(/\.[^.]+$/,'');
 const annualFlag=annual.test(norm(stem))||annual.test(norm(sheet));
 const fileYears=[...new Set(norm(stem).match(/\b(?:19|20)\d{2}\b/g))];
 const fileYear=fileYears.length===1?fileYears[0]:'';
 const native=['code','name','type','category','account','detail','amount'].every(k=>map[k]!=null)&&norm(used[map.category]).includes('detalle');
 const sheetMonth=period(sheet,true,fileYear||''),ym=sheetMonth||period(sheet,true)||period(stem,true);
 const periodLabel=norm(sheet)||'',stemLabel=norm(stem);
 const cumulative=x=>annual.test(x.replace(/\bano\b/g,''));
 const multiPeriod=annualFlag&&(cumulative(periodLabel)||cumulative(stemLabel)&&!sheetMonth||!ym&&map.month==null);
 return {file,sheet,native,labels:used,rows,map,format,ym,header:header+1,mode:'auto',omitted:omitted.filter(Boolean).length,annual:multiPeriod,error:'',enabled:selected};
}
async function readSource(file){
 const ext=file.name.split('.').pop().toLowerCase();
 if(!['xlsx','xls','csv','txt','tsv'].includes(ext))throw Error('Use Excel, CSV, TSV o TXT. Extraiga antes los archivos comprimidos.');
 if(file.size>40*1024*1024)throw Error('Divida este archivo en partes menores de 40 MB.');
 if(!file.size)throw Error('El archivo está vacío.');
 const data=await file.arrayBuffer(),digest=await hash(data),sourceMonth=matchDigest(digest);
 const decorate=(item,ordinal=1)=>{
  Object.assign(item,{digest,ordinal,ext});
  if(sourceMonth?.endsWith('acumulado')){item.annual=true;item.enabled=false}
  if(sourceMonth&&!item.annual){item.ym=sourceMonth;item.sourceMonth=sourceMonth}
  return item
 };
 if(!['xls','xlsx'].includes(ext)){const item=makeSheet(file.name,'',splitText(decode(data)),true);if(item.annual||item.control)item.enabled=false;return [decorate(item)]}
 if(!window.XLSX)throw Error('No se pudo iniciar el lector de Excel. Recargue la aplicación.');
 const sig=new Uint8Array(data,0,Math.min(data.byteLength,8));
 if(ext==='xlsx'&&!(sig[0]===80&&sig[1]===75&&sig[2]===3&&sig[3]===4))throw Error('La extensión XLSX no coincide con el contenido. Descargue otra vez el libro o seleccione el plano con su extensión correcta.');
 if(ext==='xls'&&!(sig[0]===208&&sig[1]===207&&sig[2]===17&&sig[3]===224)&&!/^\s*<(?:html|table|\?xml|!doctype)/i.test(decode(data.slice(0,250))))throw Error('El archivo XLS no es un libro legible. Revise su formato antes de cargarlo.');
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
   decorate(item,i+1);
   const exported=book.SheetNames.includes('Registro')&&book.SheetNames.includes('Serie mensual')&&book.SheetNames.includes('Alcance');
   if(item.control||item.annual||(exported&&name!=='Registro')||book.SheetNames.length>1&&((item.map.amount==null&&item.format!=='wide')||(item.map.code==null&&item.map.name==null)))item.enabled=false;
   return item;
  }catch(e){return {file:file.name,sheet:name,enabled:false,error:e.message}}
 });
}
const idxKey=r=>JSON.stringify([r.month,norm(r.code||r.name),norm(r.site),norm(r.category),norm(r.service),norm(r.account)]);
const mapType=v=>/^operativ[oa]$/.test(norm(v))?'Operativo':/^administrativ[oa]$/.test(norm(v))?'Administrativo':'Sin clasificar';
// Nombres usados por las series históricas y por la plantilla institucional.
const canonicalSites=new Map();
for(const [alias,name] of [['granjas','Las Granjas'],['palmas','Las Palmas'],['caguan','El Caguán']])canonicalSites.set(alias,name);
function analyze(item,siteFor){
 for(const x of window.CoberturaG14||[])canonicalSites.set(norm(x.site),x.site);
 const {map,format,ym,mode}=item;
 const trace=new Map(),unknown=new Map(),mismatch=new Set();
 const wideMode=format==='wide',cols=wide.filter(x=>map[x]!=null);
 const messages=[],rows=[],months=new Set(),seen=new Set(),groups=new Map(),unitsSeen=new Set(),totals=new Set(),details=new Set();
 let accepted=0,rejected=0,repeated=0,negative=0,cents=0,unitConflict=0;
 const fail=reason=>({reason,rows:[],messages:[],accepted:0,rejected:0});
 if(item.sourceMonth&&(ym!==item.sourceMonth||map.month!=null))return fail('La huella corresponde a '+item.sourceMonth+' de la serie institucional. Conserve ese período para evitar duplicar el mes bajo otro nombre.');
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
  const service=clean(at('service')),site=canonicalSites.get(norm(at('site')))||clean(at('site'))||item.homologations?.get(code||name)||siteFor(code,name)||'Sin sede';
  if([code,name,service,site,clean(at('category'))].some(s=>s.length>160)){reject('Etiqueta demasiado extensa. Revise las columnas.');continue}
  const ref=seedCatalog.get(code);
  const base={month,code:code||name,name:name||code,site,type:mapType(at('type'))};
  if(ref&&map.type==null)base.type=ref.group;
  if(ref&&((name&&norm(ref.name)!==norm(name))||norm(site)!==norm(ref.site)||ref.group!==base.type))mismatch.add(code);
  if(site==='Sin sede')unknown.set(base.code,base.name);
  if([code,name,site,service,at('category'),at('account'),at('detail')].some(v=>/^[=+@]/.test(clean(v)))){reject('La etiqueta comienza con un carácter de fórmula. Use texto simple.');continue}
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
  const t=trace.get(month)||{from:line,to:line,accepted:0,negative:0,repeated:0,cents:0};
  t.to=line;t.accepted++;t.cents+=values.reduce((a,[,c])=>a+c,0);
  t.negative+=values.filter(([,c])=>c<0).length;
  if(seen.has(signature))t.repeated++;trace.set(month,t);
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
 if(!reason&&item.sourceMonth){
   const expected=audit().find(c=>c[0]===item.sourceMonth);
   if(expected&&(cents!==expected[2]||accepted!==expected[1]))reason='El total o las filas no coinciden con el libro institucional de '+item.sourceMonth+'. Revise el mapa de columnas.'
  }
 return {accepted,rejected,negative,cents,repeated,reason,months:[...months].sort(),messages,rows,trace,unknown,mismatch};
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
 const items=[],homologations=new Map();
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
  '<p>Abra el detalle mensual de Índigo sin cambiar sus columnas. También puede sustituir los datos de ejemplo de una plantilla.</p><details><summary>Qué exportar desde Índigo</summary><p>El detalle de costos identifica el código y nombre del centro, tipo de centro y de detalle, número y nombre de cuenta y valor. Las dos columnas de tercero se omiten. Si el reporte no trae el período, use el nombre del mes y año del archivo o asigne el mes en la vista previa.</p><p>El informe con distribución primaria, secundaria, costo total y facturado se puede contrastar y exportar por hoja. Se mantiene fuera de los movimientos mensuales y de las ventas netas. Conserve el original para cotejar su huella en Control de datos.</p></details>',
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
 const recalc=item=>{if(!item.error&&!item.annual&&!item.control)item.result=analyze(item,ctx.siteFor)};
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
    parts.forEach(item=>{item.homologations=homologations;recalc(item);items.push(item)});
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
    const key=JSON.stringify([r.month,norm(r.code),norm(r.site),norm(r.service)]);
    if(r.units){if(production.has(key))repeatedUnits=true;production.add(key)}
    if(r.category==='Sin desagregar')totals.add(key);else details.add(key);
    if(fingerprints.has(k))overlap=true;
    keys.add(k);rows.push(r);
   }
   keys.forEach(k=>fingerprints.add(k));
  }
  const input=monthly(all);
  const sourceFiles=new Map();
  let reclassified=false;
  for(const item of active){
    if(!item.digest||!item.result?.months?.length||item.map.month!=null)continue;
    const key=item.digest+'|'+item.ordinal;
    if(sourceFiles.has(key)&&sourceFiles.get(key)!==item.result.months[0])reclassified=true;
    sourceFiles.set(key,item.result.months[0]);
    for(const old of window.CaimiStore?.traces?.()||[]){
     if(operation==='replace'||old.month===item.result.months[0])continue;
     if((old.trace||[]).some(t=>t.digest===item.digest&&t.ordinal===item.ordinal&&t.fixed))reclassified=true
    }
  }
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
   reclassified?'La misma hoja figura con dos meses distintos. Revise el archivo original y los períodos antes de confirmar.':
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
  if(item.control)return 'Distribución · Solo contraste';
  if(item.error||item.annual)return item.annual?'Acumulado excluido':'No disponible';
  return a.reason?'Revisar':number(a.accepted)+' válidas'+(a.rejected?' · '+number(a.rejected)+' omitidas':'');
 }
 function homologate(a){
  if(!a.unknown?.size&&!homologations.size)return '';
  const codes=[...new Set([...a.unknown.keys(),...homologations.keys()])].sort();
  const labels=[...new Set([...seedCatalog.values()].map(c=>c.site).concat(ctx.rows.map(r=>r.site)))].filter(s=>s!=='Sin sede').sort((a,b)=>a.localeCompare(b,'es'));
  return '<details class="imp-map"><summary>Asignar centros sin sede · '+a.unknown.size+' pendientes</summary><p>La asignación se aplica al mismo código en todas las hojas de esta carga que no tengan una sede explícita. Confirme la equivalencia con el maestro de centros antes de guardar. Se conservará en los movimientos guardados.</p><div class="imp-grid">'+codes.slice(0,250).map(c=>'<label>'+esc(c)+' '+esc(a.unknown.get(c)||'')+'<select data-mapcode="'+esc(c)+'">'+opts([['','Sin sede'],...labels.map(l=>[l,l])],homologations.get(c))+'</select></label>').join('')+'</div>'+(codes.length>250?'<p>Para más de 250 códigos, use una columna Sede en el archivo.</p>':'')+'</details>';
 }
 function preview(item){
  if(item.control)return controlReview(item);
  if(item.error||item.annual)return '<p class="imp-alert">'+esc(item.error||'El título corresponde a un acumulado anual. Cargue solamente los meses de detalle para evitar duplicar costos.')+'</p>';
  const a=item.result;
  const top=a.reason?'<p class="imp-alert" role="alert">'+esc(a.reason)+'</p>':'';
  return sourceCard(item)+homologate(a)+config(item)+top+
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
  const current=items[selection],s=summary(),ignored=items.filter(item=>item.error||item.annual||item.control).length;
  const checked=find('.imp-columns')?.open;
  const prevScroll=find('.imp-list')?.scrollTop;
  const oldPlan=find('.imp-plan'),planTop=oldPlan?.scrollTop,planLeft=oldPlan?.scrollLeft;
  const alert=s.reason?'<p class="imp-alert" role="alert">'+esc(s.reason)+'</p>':'';
  review.innerHTML=[
   '<section class="panel imp-sources"><div class="imp-head"><h2>Revisar archivos y hojas</h2><button class="btn" data-imp="cancel">Cancelar carga</button></div>',
   '<p>Hojas seleccionadas · '+s.active.length+' de '+items.length+(ignored?' · Solo contraste, acumulados o errores · '+ignored:'')+'. Seleccione el nombre para revisar una hoja.</p>',
   '<div class="imp-list">'+items.map((item,i)=>'<div class="imp-entry '+(i===selection?'active':'')+'"><input type="checkbox" data-toggle="'+i+'" aria-label="Incluir '+caption(item)+'"'+(item.enabled?' checked':'')+(item.error||item.annual||item.control?' disabled':'')+'>'+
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
  batchId++;loading=false;homologations.clear();items.length=0;approved=null;selection=0;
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
   const traces=Object.fromEntries(months.map(m=>[m,approved.active.flatMap(t=>t.result.trace.has(m)?[traceFor(t,m)]:[])]));
   done=await ctx.commit(next,source,{operation,months,traces});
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
   case 'control-xlsx':try{downloadControl(items[selection])}catch{status.textContent='No se pudo generar el contraste de la hoja.'}break;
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
  if(d.mapcode!=null){
   if(el.value)homologations.set(d.mapcode,el.value);else homologations.delete(d.mapcode);
   items.forEach(recalc);redraw();const box=find('.imp-map');if(box){box.open=true;[...box.querySelectorAll('select')].find(t=>t.dataset.mapcode===d.mapcode)?.focus({preventScroll:true})}return;
  }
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
function traceFor(item,m){
 const a=item.result,s=a.trace.get(m),w=item.format==='wide';
 const keys=Object.keys(item.map).filter(k=>item.map[k]!=null&&(w?k!=='category':!wide.includes(k)));
 const columns=keys.map(k=>fields[k][0]+' '+(item.map[k]+1)).join(' · ');
 return {...s,scheme:item.native?'Índigo · Detalle':w?'Componentes':'Movimientos',ext:item.ext.toUpperCase(),fixed:item.map.month==null,mode:item.mode,header:item.header,ordinal:item.ordinal,digest:item.digest,columns,omitted:item.omitted,rejected:a.rejected,unmapped:a.unknown.size,review:a.mismatch.size}
}
function saveAudit(name,parts){
 if(!window.XLSX)throw Error('No se pudo abrir el lector de Excel.');
 const wb=XLSX.utils.book_new();
 for(const [title,data,amounts=[]] of parts){
  const sheet=XLSX.utils.aoa_to_sheet(data);
  sheet['!cols']=data[0].map((h,i)=>({wch:Math.min(76,Math.max(amounts.includes(i)?23:12,...data.slice(0,350).map(row=>String(row[i]??'').length))+3)}));
  for(let i=1;i<data.length;i++)for(const j of amounts){
   const c=sheet[XLSX.utils.encode_cell({r:i,c:j})];if(c?.t==='n')c.z='#,##0.00;[Red](#,##0.00);0.00'
  }
  if(data.length>1)sheet['!autofilter']={ref:sheet['!ref']};
  XLSX.utils.book_append_sheet(wb,sheet,title)
 }
 XLSX.writeFile(wb,'ESE-CEO-'+name+'.xlsx',{compression:true})
}
function controlReview(t){
 const {lines,invalid}=t.control;
 const sums=[4,5,6,7,8].map(j=>lines.reduce((s,a)=>s+a[j],0));
 const bad=lines.some(r=>r[8]!==0);
 return `<div class="imp-trace"><b>Índigo · Costos distribuidos por centro</b><p>Esta hoja se revisa aparte porque incorpora distribución secundaria. La columna Facturado es un dato de gestión pendiente de conciliación. No alimenta ventas reconocidas ni sustituye los movimientos mensuales. Verifique el período del informe original.</p>
 <div class="imp-metrics">${[['Centros',lines.length],['Primaria',money(sums[0]/100)],['Secundaria',money(sums[1]/100)],['Costo registrado',money(sums[2]/100)]].map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')}</div>
 <p class="${invalid||bad?'imp-alert':'imp-info'}">${invalid?invalid+' filas con centro repetido, sin código o con importes inválidos. Revisión parcial. ':''}${lines.filter(r=>r[8]!==0).length} centros con diferencia entre el costo informado y la suma de distribuciones. Diferencia neta de ${money(sums[4]/100)}. ${lines.filter(r=>r[7]===null).length} sin dato de facturado. Las celdas vacías se conservan. Solo se cuentan filas de tipo operativo o administrativo.</p>
 <p>Hoja ${t.ordinal} · ${image(t.digest)} · <a href="#resultados">Abrir ventas y resultados</a></p>
 <button class="btn" data-imp="control-xlsx" ${lines.length?'':'disabled'}>Exportar contraste de esta hoja</button></div>`
}
function downloadControl(t){
 const hdr=['Fila','Código','Centro','Tipo','Primaria COP','Secundaria COP','Costo total COP','Facturado por validar COP','Diferencia de costos COP'];
 saveAudit('Distribucion-hoja-'+t.ordinal,[['Control', [
 ['Campo','Referencia'],['Hoja',t.ordinal],['Huella SHA-256',t.digest||'No disponible'],['Período','Confirmar corte, período y alcance con el informe de origen.'],['Alcance','Centro de costo operativo o administrativo. Las filas de totales se excluyen.'],['Incidencias excluidas',t.control.invalid],['Interpretación','El dato Facturado del módulo de costos requiere cotejo. No representa venta neta reconocida, recaudo ni utilidad contable.'],['Diferencia','Costo total informado menos primaria y secundaria.'] ]],['Centros',[hdr,...t.control.lines.map(row=>row.map((v,j)=>j<4||v==null?v:v/100))],[4,5,6,7,8]]])
}
function sourceCard(item){
 const a=item.result,ref=item.sourceMonth?audit().find(c=>c[0]===item.sourceMonth):null;
 const group=ref?'Índigo · Libro institucional identificado':item.native?'Índigo · Detalle de costos':'Importación de costos';
 const unknown=a.unknown?.size||0,review=a.mismatch?.size||0;
 return `<div class="imp-trace"><b>${group}</b><p>Hoja ${item.ordinal} · Encabezado en fila ${item.header} · ${number(item.omitted)} columnas sin título o protegidas. ${a.rows.length?'Total de filas válidas '+money(a.cents/100)+'.':''}</p>
 ${ref?`<p>Período de origen ${item.sourceMonth} · ${number(ref[1])} movimientos · Control ${money(ref[2]/100)}.</p>`:''}
 ${unknown||review?`<details><summary>Revisar equivalencias · ${unknown} centros sin sede y ${review} con nombre, ámbito o clase diferente</summary><p>${[...new Set([...a.unknown.keys(),...a.mismatch])].slice(0,30).map(esc).join(' · ')}. Los códigos sin sede se conservan como «Sin sede» hasta su homologación. Use la columna Sede o la equivalencia de esta carga.</p></details>`:''}
 <details><summary>Verificar el archivo de origen</summary><p>Huella SHA-256 · ${esc(item.digest||'No disponible en este navegador')}</p><p>El original y su nombre permanecen fuera del registro. Al guardar, consulte la evidencia por mes en <a href="#control">Control de datos</a>.</p></details>
 </div>`
}
let evidence=null;
function traza(s){
 if(!s?.rows?.length)return '';
 const byMonth=monthly(s.rows),rows=[],summaries=[],heads=['Período','Origen','Guardado del lote','Tipo de hoja','Formato','Hoja n.º','Encabezado','Fila inicial','Fila final','Movimientos fuente','Ajustes negativos','Repeticiones aparentes','Aporte COP','Incidencias de la hoja','Columnas protegidas o vacías','Centros sin sede en hoja','Centros a revisar en hoja','Período fijo','Modo de importes','Mapa de columnas','Huella SHA-256'];
 for(const m of byMonth.months.slice().reverse()){
  const b=s.pack.get(m),ref=audit().find(c=>c[0]===m),x=byMonth.index.get(m);
  const src=b?'Carga local':'Serie ESE',date=fmtDate(b?.stamp);
  const docs=b?b.trace:ref?[{scheme:'Índigo · Detalle',ext:'XLSX',ordinal:1,header:1,from:2,to:ref[1]+1,accepted:ref[1],negative:ref[7],cents:ref[2],digest:seedDigests[m],columns:'Código 1 · Nombre 2 · Tipo 3 · Componente 4 · Cuenta 5 · Detalle 6 · Valor 9',fixed:true,mode:'auto',omitted:2,rejected:0}]:null;
  const sums=docs?.reduce((a,t)=>a+t.cents,0);
  const ok=sums===x.cents;
  const movements=docs?.reduce((a,t)=>a+t.accepted,0),cnt=docs?.filter(t=>t.digest).length||0;
  summaries.push([m,src,date,x.centers.size,x.count,x.cents/100,movements??'ND',sums==null?'ND':sums/100,sums==null?'Sin soporte previo':ok?'Coincide':'Revisar',cnt]);
  for(const t of docs||[])rows.push([m,src,date,t.scheme,t.ext,t.ordinal,t.header,t.from,t.to,t.accepted,t.negative,t.repeated??'ND',t.cents/100,t.rejected,t.omitted,t.unmapped??'ND',t.review??'ND',t.fixed?'Sí':'No',t.mode,t.columns,t.digest||'No disponible'])
 }
 const hist=s.meta.log.map(x=>[fmtDate(x.stamp),({append:'Agregar',update:'Corregir',replace:'Reemplazar',undo:'Deshacer'})[x.op],x.months.join(', '),x.before/100,x.after/100,(x.after-x.before)/100]);
 evidence=[['Resumen',[['Mes','Origen','Fecha de guardado','Centros','Filas agrupadas','Costo activo COP','Movimientos fuente','Soporte COP','Cotejo','Hojas con huella'],...summaries],[5,7]],['Soportes',[heads,...rows],[12]],['Cambios',[['Fecha','Operación','Meses afectados','Base anterior COP','Base posterior COP','Variación COP'],...hist],[3,4,5]],['Lectura',[['Control','Criterio'],['Alcance','Base completa, sin filtros. Una fila por mes y hoja de origen en Soportes.'],['Huella','SHA-256 del archivo completo. Compare con el original intacto. La huella no certifica el contenido.'],['Centros y filas','Se informa el rango de filas con movimientos aceptados, que puede incluir filas intermedias omitidas o de otros meses.'],['Controles por hoja','Las incidencias, columnas protegidas y revisión de equivalencias son de la hoja completa. No las sume entre períodos.'],['Importes','Los costos se agrupan en centavos. El cuadro Cambios conserva hasta 12 operaciones anteriores.'],['Histórico','Las cargas de versiones anteriores sin trazabilidad no se atribuyen a un archivo. ND indica dato no disponible.'],['Repeticiones','Señalan coincidencias en campos analíticos que requieren revisión. No implican duplicación del movimiento de origen.'],['Respaldo','Este control acompaña la copia completa CSV. Para migrar datos, importe esa copia, conserve los originales y archive este libro por separado.']]]];
 const support=summaries.filter(x=>x[8]==='Coincide').length;
 return `<section class="panel imp-audit"><div class="imp-head"><h2>Trazabilidad de Índigo</h2><button type="button" class="btn" data-imp-proof>Descargar control en Excel</button></div>
 <p>${support} de ${summaries.length} meses con importes iguales a la suma de sus soportes. Los períodos cargados con versiones anteriores pueden carecer de huella.</p>
 <details><summary>Revisar archivos por período</summary><p>La huella SHA-256 identifica el archivo exacto. Consérvelo junto con el Excel de control y el CSV de respaldo. El nombre del archivo y los datos de terceros no se guardan.</p>
 <div class="tbl5" tabindex="0" role="region" aria-label="Soportes por mes"><table><thead><tr><th>Mes</th><th>Origen</th><th>Hoja</th><th>Movimientos</th><th>Aporte COP</th><th>SHA-256</th></tr></thead><tbody>
 ${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td><td>${esc(r[5])}</td><td>${number(r[9])}</td><td>${money(r[12])}</td><td><details><summary>${image(r[20])}</summary><code>${esc(r[20])}</code></details></td></tr>`).join('')}</tbody></table></div></details><div role="status"></div></section>`
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('[data-imp-proof]');if(!btn||!evidence)return;
 try{saveAudit('Trazabilidad-costos',evidence)}
 catch{btn.closest('.imp-audit').querySelector('[role=status]').textContent='No se pudo exportar el control a Excel. Vuelva a abrir la sección y reintente.'}
});
window.Importar={render,traza};
})();

