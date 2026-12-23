(function (global) {
  'use strict';
  // Red CEO, 2026. Referencia consolidada de modelo.json, en centavos.
  const base = { primeras:20, costo:373698310, venta:429753060, controles95:20, costo95:422061020 };
  const lineas = [
    {id:'gineco', nombre:'Ginecobstetricia', inicial:'890250', seguimiento:'890350', indices:663, retornos:216, citas:1553, cumplidas:1295},
    {id:'pediatria', nombre:'Pediatría', inicial:'890283', seguimiento:'890383', indices:134, retornos:41, citas:259, cumplidas:220}
  ];
  const fmt = [0,1,2].map(d=>new Intl.NumberFormat('es-CO',{minimumFractionDigits:d, maximumFractionDigits:d}));
  const n=(v,d=0)=>fmt[d].format(v);
  const cop=c=>c==null?'Pendiente':(c<0?'−':'')+'$'+n(Math.abs(c)/100,2);
  const tasa=p=>p==null?'Sin base':n(p*100,2)+' %';
  const pct=(num,den)=>den>0?(100*num/den).toFixed(4)+'%':'0%';
  const sum=(arr,key)=>arr.reduce((t,r)=>t+r[key],0);
  const input=(id,label,val,kind='decimal',tip='')=>'<label class="sred-field"><span>'+label+'</span><input data-sred="'+id+'" name="sred-'+id+'" autocorrect="off" autocomplete="off" spellcheck="false" inputmode="'+kind+'" value="'+(val==null?'':String(val).replace('.',','))+'" placeholder="'+(tip||'Ingresar')+'" /></label>';
  const number=x=>{
    let t=x.trim().replace(/[$\s]/g,'');
    if(!t)return null;
    if(/^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(t))t=t.replace(/\./g,'');
    if(!/^\d+(?:[.,]\d{1,2})?$/.test(t))return null;
    const v=Number(t.replace(',','.'));
    return Number.isFinite(v)?v:null;
  };
  const renderMetric=(label,value,small='',type='')=>'<div class="sred-n '+type+'"><span>'+label+'</span><strong>'+value+'</strong><small>'+small+'</small></div>';
  const sub=(title,desc='')=>'<div class="sred-sub"><h4>'+title+'</h4>'+(desc?'<p>'+desc+'</p>':'')+'</div>';
  const genRow=(title,val,hint='')=>'<div class="sred-pair"><span>'+title+(hint?'<small>'+hint+'</small>':'')+'</span><b>'+val+'</b></div>';
  const moneyClass=val=>val<0?'sred-loss':val>0?'sred-plus':'';
  function mount(element,bi,interno) {
    if(!element)return;
    const localData=Boolean(interno);
    let local=localData;
    const fieldValue=(k,code,field)=>{
      const v=interno?.[k]?.cups?.[code]?.[field];
      return typeof v==='number'&&Number.isFinite(v)&&v>0?v.toFixed(2):null;
    };
    element.innerHTML='<div class="sred"></div>';
    const root=element.firstElementChild;
    const f=id=>root.querySelector('[data-sred="'+id+'"]');
    const refNote='La ESE ya ofrece ambas especialidades. El ejercicio estima primeras consultas adicionales de un mes y sus controles en 90 días. Deben validarse las remisiones, los turnos y la cobertura antes de comprometer cupos.';
    function controls(){
      if(!bi)return '';
      let html='<div class="sred-controls"><div class="sred-line"><h4>Supuestos de agenda y pago</h4><button type="button" class="sred-reset" data-sred-action="reset">Restablecer</button></div>';
      if(!localData)html+='<div class="sred-tabs" role="group" aria-label="Base económica">'+
        '<button type="button" data-sred-action="ref" aria-pressed="'+!local+'">Mezcla 1 a 1</button>'+
        '<button type="button" data-sred-action="local" aria-pressed="'+local+'">Mis costos y precios</button></div>';
      html+='<p>'+(local?(localData?'El costo y el precio parten de la propuesta Comercial G14. Ajuste las cifras con el contrato de la EPS.':'Ingrese sus costos y precios en COP para variar cada especialidad. Puede modelar una sola si deja la otra en cero.'):'Ambas especialidades reciben el mismo número de primeras consultas. El valor agregado se escala en la misma proporción.')+'</p>';
      html+='<div class="sred-fields">'+(local?lineas.map(x=>input('n'+x.id,'Primeras de '+x.nombre.toLowerCase(),20,'numeric')).join(''):input('mezcla','Primeras por especialidad',20,'numeric'))+
        input('evento','Fuera de cápita (%)',100)+input('tiempo','Minutos por cupo',20,'numeric')+
        input('recorte','Menor reconocimiento (%)',5)+input('sobrecosto','Aumento del costo (%)',10)+input('fijo','Otros gastos fijos (COP)',0)+'</div>';
      if(local){
        html+='<div class="sred-unit">'+lineas.map(x=>'<div class="sred-unitbox"><strong>'+x.nombre+'</strong>'+
          [x.inicial,x.seguimiento].map((c,j)=>'<div class="sred-ur"><span>'+(j?'Control':'Primera')+'<small>'+c+'</small></span>'+
            input('c'+c,'Costo en COP',fieldValue(x.id,c,'costo'))+input('p'+c,'Precio en COP',fieldValue(x.id,c,'precio'))+'</div>').join('')+'</div>').join('')+'</div>';
      }
      html+='<details class="sred-extra"><summary>Traslados y contrarreferencias a cargo de la ESE</summary><p>Ingrese las cantidades nuevas de la cohorte completa y su costo neto. No repita conceptos ya incluidos en la consulta o cubiertos por la EPS.</p><div class="sred-fields">'+input('traslados','Traslados adicionales',0,'numeric')+input('costoTraslado','Costo neto por traslado',null)+input('retornos','Contrarreferencias nuevas',0,'numeric')+input('costoRetorno','Costo neto por gestión',null)+'</div></details>';
      html+='<p class="sred-fine">Incluya solo el gasto adicional que aún no cubre el costo unitario. El porcentaje fuera de cápita afecta el valor por evento y conserva íntegro el costo de atención.</p>'+
        '<p class="sred-fine">Los cambios se mantienen solo en esta vista. Al restablecer o cambiar de modalidad se borran los valores ingresados.</p></div>';
      return html;
    }
    function render(){
      root.innerHTML='<div class="sred-intro">'+sub('Acceso materno-perinatal y continuidad pediátrica',refNote)+'</div>'+controls()+
        '<div class="sred-status" role="status" aria-live="polite" aria-atomic="true"></div><div class="sred-result"></div>'+
        '<div class="sred-foot">'+sub('Riesgo de mayor demanda','Referencia fija de 20 primeras por especialidad, sin traslados ni gastos adicionales. Se combinaron las frecuencias observadas de control bajo el supuesto de índices independientes.')+
        '<div class="sred-risk">'+renderMetric('Controles esperados',n(20*(216/663+41/134),2),'Promedio de las dos líneas juntas')+
        renderMetric('Controles al percentil 95',n(base.controles95),'60 consultas efectivas en total')+
        renderMetric('Costo al percentil 95',cop(base.costo95),'Consultas sin apoyos adicionales')+'</div>'+
        '<p>El percentil 95 ayuda a prever una mayor carga de seguimiento. Cada variable tiene su propia distribución. La referencia permanece fija aunque cambie la agenda.</p>'+
        '<p class="sred-fine">Fuentes de la ESE. RIPS de enero a septiembre de 2026, agenda del primer semestre y propuesta Comercial G14 para 2027. La muestra pediátrica de primeras consultas con seguimiento completo corresponde a mayo y junio.</p></div>';
      update();
    }
    function update(){
      const invalid=[];
      const read=(id,def,min,max,integer=false)=>{
        if(!bi)return def;
        const el=f(id),v=number(el.value);
        const ok=v!==null&&v>=min&&v<=max&&(!integer||Number.isInteger(v));
        el.setAttribute('aria-invalid',String(!ok));
        if(!ok){invalid.push(id);return null;}
        return v;
      };
      const q=local?null:read('mezcla',20,0,100000,true);
      const fuera=read('evento',100,0,100)/100;
      const minutos=read('tiempo',20,1,1440,true);
      const recorte=read('recorte',5,0,100)/100;
      const sube=read('sobrecosto',10,0,100)/100;
      const costoExtra=(q,c)=>{
        const cant=read(q,0,0,100000,true);
        if(!cant){if(bi)f(c).removeAttribute('aria-invalid');return 0;}
        return cant*Math.round(read(c,0,0,100000000)*100);
      };
      const traslado=costoExtra('traslados','costoTraslado'),retorno=costoExtra('retornos','costoRetorno');
      const fijo=Math.round(read('fijo',0,0,1000000000)*100)+traslado+retorno;
      const rows=lineas.map(x=>{
        const primeras=local?read('n'+x.id,20,0,100000,true):q;
        const controles=primeras*x.retornos/x.indices;
        const actos=primeras+controles,cupos=Math.ceil(actos*x.citas/x.cumplidas);
        const r={...x,primeras,controles,actos,cupos};
        if(local){
          const unit=(c,field)=>{
            const v=fieldValue(x.id,c,field);
            const id=(field==='costo'?'c':'p')+c;
            if(!primeras){if(bi)f(id).removeAttribute('aria-invalid');return 0;}
            if(!bi&&!v)invalid.push(id);
            return Math.round(100*read(id,Number(v),.01,100000000));
          };
          r.unit=[x.inicial,x.seguimiento].map(code=>({code,c:unit(code,'costo'),p:unit(code,'precio')}));
          r.costo=Math.round(primeras*r.unit[0].c+controles*r.unit[1].c);
          r.venta=Math.round(primeras*r.unit[0].p+controles*r.unit[1].p);
          r.elegible=Math.round(r.venta*fuera);
        }
        return r;
      });
      const count=sum(rows,'primeras'),actos=sum(rows,'actos'),cupos=sum(rows,'cupos'),horas=cupos*minutos/60;
      const cost=local?sum(rows,'costo'):Math.round(base.costo*q/base.primeras);
      const sale=local?sum(rows,'venta'):Math.round(base.venta*q/base.primeras);
      const value=local?sum(rows,'elegible'):Math.round(sale*fuera);
      const net=value-cost-fijo,horas30=cupos*.5;
      const lower=Math.round(value*(1-recorte));
      const higher=Math.round(cost*(1+sube))+fijo;
      const output=root.querySelector('.sred-result'),status=root.querySelector('.sred-status');
      const invRates=invalid.some(id=>/^[cp]\d/.test(id));
      const invOther=invalid.some(id=>!/^[cp]\d/.test(id));
      const badExtra=invalid.some(id=>['traslados','retornos','costoTraslado','costoRetorno'].includes(id));
      const message=badExtra?'Verifique traslados y contrarreferencias. Cada cantidad positiva requiere un costo neto, incluso si es cero.':invOther?'Revise las entradas. Use porcentajes entre 0 y 100, primeras enteras de 0 a 100.000, duración de 1 a 1.440 minutos y gasto no negativo.':
        !count?'Indique al menos una primera consulta para calcular la agenda.':
        invRates?'Complete costos y precios positivos para las especialidades activas. La valoración quedará pendiente hasta completar los cuatro valores por línea.':'';
      if(status.textContent!==message)status.textContent=message;
      if(invOther||!count){output.innerHTML='';return;}
      const agenda='<div class="sred-block">'+sub('Cupos a reservar para '+n(count)+' primeras efectivas','El número de cupos incluye el efecto de la inasistencia y se redondea hacia arriba en cada especialidad.')+
        '<div class="sred-agenda">'+rows.map(r=>'<div class="sred-care"><div class="sred-line"><h5>'+r.nombre+'</h5><strong>'+n(r.cupos)+' cupos</strong></div>'+
          '<div class="sred-bar" aria-hidden="true"><i style="width:'+pct(r.primeras,r.cupos)+'"></i><i style="width:'+pct(r.controles,r.cupos)+'"></i></div>'+
          '<div class="sred-keys"><span>'+n(r.primeras)+' primeras</span><span>'+n(r.controles,2)+' controles</span><span>'+n(r.cupos-r.actos,2)+' de reserva</span></div>'+
          '<p>'+n(r.retornos)+' controles en '+n(r.indices)+' primeras. Asistencia de '+tasa(r.cumplidas/r.citas)+' ('+n(r.cumplidas)+' de '+n(r.citas)+' citas).</p></div>').join('')+'</div>'+
        '<div class="sred-totals">'+renderMetric('Consultas efectivas',n(actos,2),'Primeras y controles')+renderMetric('Cupos previstos',n(cupos),'Entre las dos agendas')+renderMetric('Horas requeridas',n(horas,2),n(minutos)+' minutos por cupo')+'</div></div>';
      if(invRates){output.innerHTML=agenda;return;}

      const extra=(traslado||retorno)?'<div class="sred-details">'+genRow('Traslados de la cohorte',cop(traslado),'Ya incluidos en el costo')+genRow('Contrarreferencias',cop(retorno),'Ya incluidas en el costo')+'</div>':'';
      const headline='<div class="sred-econ">'+sub('Prefactibilidad del pago por evento','Valores estimados de la cohorte en pesos colombianos. La diferencia es previa a los ajustes que se evalúan abajo.')+
        '<div class="sred-totals">'+renderMetric('Costo estimado',cop(cost+fijo),fijo?'Incluye '+cop(fijo)+' adicionales':'Consultas y controles')+
        renderMetric('Valor por evento',cop(value),tasa(fuera)+' fuera de cápita')+
        renderMetric('Diferencia estimada',cop(net),'Antes de otros gastos',moneyClass(net))+'</div>'+extra+
        '<p class="sred-fine">El cobro requiere verificar con cada EPS la cobertura, la autorización y la exclusión de cápita. Los valores estimados no acreditan venta contratada, recaudo ni utilidad neta.</p></div>';
      const localDetail=local?'<div class="sred-block">'+sub('Composición del costo y del precio',localData?'La propuesta G14 contempla capitación y evento. El precio por actividad exige revisar el acuerdo con cada pagador.':'Cálculo con sus datos locales. El valor por índice combina una primera consulta y el promedio de controles observados.')+
        '<div class="sred-agenda">'+rows.filter(r=>r.primeras).map(r=>{
          const fr=r.retornos/r.indices;
          return '<div class="sred-care"><h5>'+r.nombre+'</h5>'+
            '<table class="sred-table"><thead><tr><th scope="col">Actividad</th><th scope="col">Costo</th><th scope="col">Precio</th></tr></thead><tbody>'+
            r.unit.map((x,j)=>'<tr><th scope="row">'+(j?'Control':'Primera')+'<small>'+x.code+'</small></th><td>'+cop(x.c)+'</td><td>'+cop(x.p)+'</td></tr>').join('')+
            '<tr><th scope="row">Por índice</th><td>'+cop(Math.round(r.unit[0].c+fr*r.unit[1].c))+'</td><td>'+cop(Math.round(r.unit[0].p+fr*r.unit[1].p))+'</td></tr>'+
            '<tr><th scope="row">Cohorte</th><td>'+cop(r.costo)+'</td><td>'+cop(r.venta)+'</td></tr></tbody></table></div>';
        }).join('')+'</div><p class="sred-fine">Precios brutos antes de retirar la cápita. El costo por especialidad excluye gastos adicionales compartidos. Para totalizar se redondea a centavos por especialidad.</p></div>':'';
      const sensitivities=[['Escenario de partida',cost+fijo,value],['Menor reconocimiento del '+tasa(recorte),cost+fijo,lower],['Costo de consultas un '+tasa(sube)+' mayor',higher,value],['Ambos cambios',higher,lower]];
      const sensitivity='<div class="sred-block">'+sub('Cuánto puede variar la diferencia','Se mantiene la misma agenda y se modifica el reconocimiento del precio, el costo de las consultas o ambos.')+
        '<div class="sred-responsive"><table class="sred-table sred-sens"><thead><tr><th scope="col">Condición</th><th scope="col">Costo</th><th scope="col">Valor por evento</th><th scope="col">Diferencia</th></tr></thead><tbody>'+
        sensitivities.map(([name,c,v])=>'<tr><th scope="row">'+name+'</th><td data-label="Costo">'+cop(c)+'</td><td data-label="Valor por evento">'+cop(v)+'</td><td class="'+moneyClass(v-c)+'" data-label="Diferencia">'+cop(v-c)+'</td></tr>').join('')+'</tbody></table></div></div>';
      const equilibrium=value>0?1-(cost+fijo)/value:null;
      const threshold='<div class="sred-block">'+sub('Límite de negociación y costo adicional','La diferencia por hora indica cuánto gasto nuevo cabría en la agenda antes de llegar al equilibrio.')+
        '<div class="sred-details">'+
        genRow(equilibrium<0?'Aumento requerido para cubrir costos':'Descuento hasta el equilibrio',tasa(equilibrium===null?null:Math.abs(equilibrium)),value?'Sobre el valor elegible por evento':'Sin valor elegible no hay descuento calculable')+
        genRow('Elegibilidad mínima para el equilibrio',tasa(sale?(cost+fijo)/sale:null),'Porción mínima del valor bruto fuera de cápita')+
        genRow('Diferencia por hora a '+n(minutos)+' minutos',cop(Math.round(net/horas)),n(horas,2)+' horas de agenda')+
        (minutos===30?'':genRow('Diferencia por hora a 30 minutos',cop(Math.round(net/horas30)),n(horas30,2)+' horas de agenda'))+'</div>'+
        '<p>Un valor negativo señala costos sin cubrir. Para fijar honorarios por hora, primero separe el componente profesional que ya contiene el costo unitario. Confirme la modalidad de contratación y los turnos disponibles.</p></div>';
      const scope='<aside class="sred-route"><strong>Alcance del portafolio de 2026</strong><p>El CAIMI declara consulta externa de lunes a viernes de 7 a. m. a 7 p. m. No se presume esa disponibilidad para cada especialista. El electrocardiograma ambulatorio se programa en Canaima con orden y cita. El piloto no contabiliza una venta por ECG, imágenes o traslados.</p></aside>';
      output.innerHTML=headline+agenda+scope+localDetail+sensitivity+threshold;
    }
    if(bi){
      root.addEventListener('input',ev=>{if(ev.target.matches('input[data-sred]'))update();});
      root.addEventListener('click',ev=>{
        const action=ev.target.closest('[data-sred-action]')?.dataset.sredAction;
        if(!action||action==='local'&&local||action==='ref'&&!local)return;
        if(action!=='reset')local=action==='local';
        render();
        root.querySelector('[data-sred-action="'+action+'"]')?.focus({preventScroll:true});
      });
    }
    render();
  }
  global.EscenarioRed={mount};
})(window);

