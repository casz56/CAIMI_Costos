// Cada período tiene una sola entrada activa. La serie publicada se conserva por referencia.
(()=>{
 'use strict';
 const DB='caimi-costos-mensual', META='control', DATA='periodos', UNDO='recuperacion';
 const validMonth=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
 const failure=code=>Object.assign(new Error(code),{codeName:code});
 const assert=(ok,code='integrity')=>{if(!ok)throw failure(code)};
 const fields=['code','name','site','type','category','account','detail','service'];
 const fresh=()=>({rev:'',seed:BASE.months.slice(),local:[],log:[],undo:false});
 let db,channel,currentTrace=[];
 function remember(s){currentTrace=Array.from(s.pack.values(),b=>({month:b.month,trace:b.trace||[]}));return s}
 function connect(){
  if(db)return Promise.resolve(db);
  return new Promise((done,fail)=>{
   const q=indexedDB.open(DB,1);
   let blocked=false;
   q.onupgradeneeded=()=>{for(const name of [META,DATA,UNDO])if(!q.result.objectStoreNames.contains(name))q.result.createObjectStore(name)};
   q.onerror=()=>fail(q.error);
   q.onblocked=()=>{blocked=true;fail(failure('blocked'))};
   q.onsuccess=()=>{
    if(blocked){q.result.close();return}
    const conn=db=q.result;
    conn.onversionchange=()=>{conn.close();if(db===conn)db=null};
    conn.onclose=()=>{if(db===conn)db=null};
    done(conn)
   }
  })
 }
 // Solo se retienen las columnas analíticas. Nunca se archiva el libro ni el nombre de archivo.
 function normalize(row){
  assert(row&&validMonth(row.month)&&Number.isFinite(row.amount)&&Number.isSafeInteger(Math.round(row.amount*100)));
  const r={month:row.month,amount:Math.round(row.amount*100)/100};
  for(const field of fields){
   const val=row[field];if(field==='account'||field==='detail'||field==='service'){if(val==null||val==='')continue}
   assert(typeof val==='string'&&val.trim()&&val.length<=160);
   r[field]=val
  }
  if(row.units!=null){assert(Number.isSafeInteger(row.units)&&row.units>0);r.units=row.units}
  return r
 }
 const token=()=>[...crypto.getRandomValues(new Uint32Array(4))].join('-');
 function sum(rows){
  let t=0;for(const r of rows){t+=Math.round(r.amount*100);assert(Number.isSafeInteger(t),'overflow')}return t
 }
 function assemble(meta,pack,seed){
  assert(meta&&Array.isArray(meta.seed)&&Array.isArray(meta.local)&&Array.isArray(meta.log)&&typeof meta.rev==='string');
  assert(typeof meta.undo==='boolean'&&meta.log.length<=12);
  for(const item of meta.log)assert(item&&['append','update','replace','undo'].includes(item.op)&&Array.isArray(item.months)&&item.months.length&&item.months.every(validMonth)&&Number.isSafeInteger(item.before)&&Number.isSafeInteger(item.after)&&Number.isFinite(item.stamp));
  const all=new Set([...meta.seed,...meta.local]);
  assert(all.size>0&&all.size===meta.seed.length+meta.local.length&&pack.size===meta.local.length);
  const published=new Set(meta.seed);
  for(const m of meta.seed)assert(BASE.months.includes(m));
  let rows=seed;
  if(pack.size||meta.seed.length!==BASE.months.length){
   rows=seed.filter(r=>published.has(r.month));
   for(const m of meta.local){
    const block=pack.get(m);
    assert(validMonth(m)&&block&&block.month===m&&block.rows?.length>0&&sum(block.rows)===block.cents&&block.rows.length===block.count&&Number.isFinite(block.stamp));
    if(block.trace!=null){
     assert(Array.isArray(block.trace)&&block.trace.length>0);
     let cents=0;
     for(const t of block.trace){
      assert(typeof t.digest==='string'&&(!t.digest||/^[0-9a-f]{64}$/.test(t.digest))&&Number.isSafeInteger(t.ordinal)&&t.ordinal>0&&Number.isSafeInteger(t.cents)&&Number.isSafeInteger(t.accepted)&&t.accepted>0);
      cents+=t.cents;assert(Number.isSafeInteger(cents))
     }
     assert(cents===block.cents)
    }
    for(const r of block.rows){assert(r.month===m);rows.push(normalize(r))}
   }
  }
  assert(rows.length);sum(rows);
  return {meta,pack,rows}
 }
 async function read(seed){
  const conn=await connect();
  return new Promise((done,fail)=>{
   const tx=conn.transaction([META,DATA],'readonly'),head=tx.objectStore(META).get('active'),records=tx.objectStore(DATA).getAll();
   tx.onabort=()=>fail(tx.error||failure('read'));
   tx.oncomplete=()=>{try{
    const pack=new Map(records.result.map(b=>[b.month,b]));
    assert(pack.size===records.result.length);
    if(pack.size)assert(head.result?.log?.length);
    done(remember(assemble(head.result||fresh(),pack,seed)))
   }catch(e){fail(e)}}
  })
 }
 async function version(){
  const conn=await connect();
  return new Promise((done,fail)=>{
   const q=conn.transaction(META,'readonly').objectStore(META).get('active');
   q.onsuccess=()=>done(q.result?.rev||'');q.onerror=()=>fail(q.error)
  })
 }
 // Comprobar la revisión y escribir dentro de la misma transacción evita pisar otra pestaña.
 async function save(current,seed,rows,info){
  const {operation:op,months=[]}=info;
  const rev=token(),stamp=Date.now(),old=current.meta,changed=new Set(months);
  const prior=new Set([...old.local,...old.seed]);
  const reset=op==='reset',undo=op==='undo',replace=op==='replace';
  const parts=new Map();
  if(!reset&&!undo){
   assert(['replace','update','append'].includes(op)&&changed.size>0&&changed.size===months.length);
   for(const m of changed){
    assert(validMonth(m));if(!replace)assert(prior.has(m)===(op==='update'),'collision');
    parts.set(m,[])
   }
   for(const row of rows){
    if(changed.has(row.month))parts.get(row.month).push(normalize(row));
    else assert(!replace&&prior.has(row.month))
   }
   for(const a of parts.values())assert(a.length);
   if(replace)for(const m of prior)changed.add(m)
  }
  const conn=await connect();
  return new Promise((done,fail)=>{
   let tx,result,reason;
   try{tx=conn.transaction([META,DATA,UNDO],'readwrite',{durability:'strict'})}
   catch{tx=conn.transaction([META,DATA,UNDO],'readwrite')}
   const md=tx.objectStore(META),periods=tx.objectStore(DATA),recovery=tx.objectStore(UNDO);
   const q=md.get('active'),u=undo?recovery.get('last'):null;
   tx.onabort=()=>fail(reason||tx.error||failure('aborted'));
   tx.oncomplete=()=>{
    try{channel?.postMessage({rev})}catch{}
    done(remember(result))
   };
   (u||q).onsuccess=()=>{
    try{
     assert((q.result?.rev||'')===old.rev,'conflict');
     if(reset){
      periods.clear();recovery.clear();
      const meta={...fresh(),rev};md.put(meta,'active');result=assemble(meta,new Map(),seed);return
     }
     const pack=new Map(current.pack);let activeSeed,touched;
     if(undo){
      const last=u.result;
      assert(old.undo&&last?.rev===old.rev);
      activeSeed=last.seed;touched=new Set(last.changed);
      for(const m of touched)pack.delete(m);
      for(const b of last.blocks)pack.set(b.month,b);
      recovery.clear()
     }else{
      activeSeed=replace?[]:old.seed.filter(m=>!changed.has(m));touched=changed;
      const blocks=[];
      for(const m of changed)if(pack.has(m)){blocks.push(pack.get(m));pack.delete(m)}
      for(const [month,a] of parts)pack.set(month,{month,rows:a,count:a.length,cents:sum(a),stamp,...(info.traces?.[month]?{trace:info.traces[month]}:{})});
      recovery.put({rev,changed:[...changed],seed:old.seed,blocks},'last')
     }
     const meta={rev,seed:activeSeed,local:[...pack.keys()].sort(),undo:!undo,log:[]};
     result=assemble(meta,pack,seed);
     if(!undo)assert(result.rows.length===rows.length&&sum(result.rows)===sum(rows));
     const log={op,stamp,months:[...touched].sort(),before:sum(current.rows),after:sum(result.rows)};
     meta.log=[log,...old.log.slice(0,11)];
     for(const m of touched){if(pack.has(m))periods.put(pack.get(m),m);else periods.delete(m)}
     md.put(meta,'active')
    }catch(e){reason=e;tx.abort()}
   }
  })
 }
 function watch(onChange){
  try{channel=new BroadcastChannel(DB);channel.onmessage=()=>onChange()}catch{}
 }
 window.CaimiStore={read,save,version,watch,normalize,traces:()=>currentTrace}
})();
