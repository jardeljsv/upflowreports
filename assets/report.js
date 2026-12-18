(() => {
'use strict';
const levels=['Crítica','Alta','Média','Baixa','Reabertura','Satisfação'];
const pct=(a,b)=>b?(100*a/b).toFixed(2).replace('.',',')+'%':'—';
function calculate(month,end,rows,review={}) {
 const ins=levels.map(()=>[0,0]), starts=levels.slice(0,4).map(()=>[0,0,0]);
 const details=[], cases=[], seen=new Set();
 const inside=d=>d && d.slice(0,7)===month && d<end;
 let unknown=0,missing=0,pause=0,pending=0,low=0;
 for(const r of rows){
  if(seen.has(r.id)||r.opened>=end)continue;
  seen.add(r.id);
  const i=5-Number(r.priority),valid=!!starts[i];
  const solved=r.solved && r.solved<end?r.solved:null;
  const event=[solved,r.due].filter(Boolean).sort()[0];
  const answer=inside(r.answered)&&[1,2,3,4,5].includes(+r.score);
  const open=inside(r.opened),done=inside(solved),due=inside(event);
  const overdueMissing=!r.due&&!solved;
  if(!(open||done||due||answer||overdueMissing))continue;
  let start='',result='',decision='',note='';
  if(!valid&&(open||due))unknown++;
  if(!r.due&&(done||overdueMissing))missing++;
  if(+r.paused||+r.status===4)pause++;
  if(open){
   const taken=r.started&&r.started<end;
   const k=!r.own?2:taken?(r.started<=r.own?0:1):r.own<end?1:2;
   start=!r.own?'Sem prazo':['No prazo','Fora do prazo','Em curso'][k];
   if(valid)starts[i][k]++;
  }
  if(due){
   const ok=solved&&solved<=r.due;
   result=!valid?'Rever severidade':!r.due?'Sem prazo':ok?'No prazo':solved?'Atraso':'Vencido em aberto';
   if(valid&&r.due){ins[i][1]++;if(ok)ins[i][0]++;}
  }
  if(done){
   ins[4][1]++;
   if(r.reopened||+r.refused){
    cases.push(r);
    const d=review[r.id]||{};
    note=(d.note||'').trim();
    if(!note||!['sim','nao'].includes(d.reason)){pending++;decision='Pendente';}
    else if(d.reason==='sim'){decision='Atribuível';ins[4][0]++;}
    else decision='Exclusão reconhecida';
   }else decision='Sem reabertura';
  }
  if(answer){ins[5][1]++;if(+r.score>=4)ins[5][0]++;else low++;}
  details.push([r.id,r.category,valid?levels[i]:'Rever '+r.priority,r.opened,r.own,r.started<end?r.started:'',start,r.due,solved,result,r.reopened,+r.paused,decision,answer?+r.score:'',answer?r.answered:'',answer&&+r.score<4?'Analisar causa':'',note, +r.status===4?'Pendente no GLPI':'']);
 }
 const metrics=ins.map(([a,b],i)=>{
  const goal=[90,90,90,90,5,80][i],pass=i===4?100*a<=goal*b:100*a>=goal*b;
  const blocked=i===4&&pending;
  return ['INS-0'+(i+1),levels[i],(i===4?'≤ ':'≥ ')+goal+'%',blocked?'—':a,b,blocked?'—':pct(a,b),
   blocked?'Em revisão':!b?'Sem base':i<4&&(unknown||missing)?'Conferir base':pass?'Atingida':'Não atingida'];
 });
 const alert='Sem severidade mapeada: '+unknown+'. Sem prazo de solução: '+missing+'. Com espera ou pendência a conferir: '+pause+'. Reaberturas em revisão: '+pending+'.';
 const revision='Chamados com indício de reabertura: '+cases.length+'. Classificações pendentes: '+pending+'. Avaliações com nota de 1 a 3: '+low+'.';
 return {metrics,details,cases,starts,alert,revision,source:new Map(rows.map(r=>[r.id,r]))};
}
const enc=new TextEncoder(),dec=new TextDecoder();
const xml=x=>String(x??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
// ZIP STORE, UTF-8. The template entries are bundled locally.
function pack(files){
 const chunks=[],index=[];
 let offset=0,size=0;
 const table=Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?(n>>>1)^0xedb88320:n>>>1;return n;});
 const le=(...fields)=>new Uint8Array(fields.flatMap(n=>[n&255,(n>>>8)&255]));
 const u=n=>[n&65535,n>>>16];
 for(const [path,data] of Object.entries(files)){
  const name=enc.encode(path);
  let crc=-1;for(const b of data)crc=table[(crc^b)&255]^(crc>>>8);
  const core=[20,2048,0,0,33,...u(~crc),...u(data.length),...u(data.length),name.length,0];
  const local=le(0x4b50,0x0403,...core),central=le(0x4b50,0x0201,20,...core,0,0,0,0,0,...u(offset));
  chunks.push(local,name,data);index.push(central,name);
  offset+=local.length+name.length+data.length;size+=central.length+name.length;
 }
 const n=index.length/2;
 return new Blob([...chunks,...index,le(0x4b50,0x0605,0,0,n,n,...u(size),...u(offset),0)]);
}
// Native DrawingML charts with embedded values. No external links or remote assets.
function chartXml(labels,series,horizontal=false,percentage=false){
 const points=vals=>'<c:ptCount val="'+vals.length+'"/>'+vals.map((v,i)=>v==null?'':'<c:pt idx="'+i+'"><c:v>'+xml(v)+'</c:v></c:pt>').join('');
 const fmt=percentage?'0%':'0';
 const bars=series.map(([label,color,vals],i)=>
  '<c:ser><c:idx val="'+i+'"/><c:order val="'+i+'"/><c:tx><c:v>'+xml(label)+'</c:v></c:tx>'+
  '<c:spPr><a:solidFill><a:srgbClr val="'+color+'"/></a:solidFill><a:ln><a:noFill/></a:ln></c:spPr>'+
  '<c:cat><c:strLit>'+points(labels)+'</c:strLit></c:cat><c:val><c:numLit><c:formatCode>'+fmt+'</c:formatCode>'+points(vals)+'</c:numLit></c:val></c:ser>').join('');
 const values=series.flatMap(s=>s[2]).filter(x=>x!=null);
 const max=percentage?1:Math.max(2,Math.ceil(Math.max(0,...values)*1.25));
 const ticks='<c:majorTickMark val="none"/><c:minorTickMark val="none"/><c:tickLblPos val="nextTo"/>';
 return '<?xml version="1.0" encoding="UTF-8"?><c:chartSpace xmlns:c="http://schemas.openxmlformats.org/drawingml/2006/chart" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">'+
 '<c:lang val="pt-BR"/><c:chart><c:autoTitleDeleted val="1"/><c:plotArea><c:layout/><c:barChart><c:barDir val="'+(horizontal?'bar':'col')+'"/><c:grouping val="clustered"/><c:varyColors val="0"/>'+bars+
 (percentage?'':'<c:dLbls><c:dLblPos val="outEnd"/><c:showLegendKey val="0"/><c:showVal val="1"/><c:showCatName val="0"/><c:showSerName val="0"/></c:dLbls>')+
 '<c:gapWidth val="65"/><c:axId val="10"/><c:axId val="20"/></c:barChart>'+
 '<c:catAx><c:axId val="10"/><c:scaling><c:orientation val="minMax"/></c:scaling><c:delete val="0"/><c:axPos val="'+(horizontal?'l':'b')+'"/>'+ticks+'<c:crossAx val="20"/><c:crosses val="autoZero"/><c:tickLblSkip val="1"/></c:catAx>'+
 '<c:valAx><c:axId val="20"/><c:scaling><c:orientation val="minMax"/><c:max val="'+max+'"/><c:min val="0"/></c:scaling><c:delete val="0"/><c:axPos val="'+(horizontal?'b':'l')+'"/><c:majorGridlines><c:spPr><a:ln><a:solidFill><a:srgbClr val="E1E7F2"/></a:solidFill></a:ln></c:spPr></c:majorGridlines><c:numFmt formatCode="'+fmt+'" sourceLinked="0"/>'+ticks+
 '<c:crossAx val="10"/><c:crosses val="autoZero"/><c:crossBetween val="between"/><c:majorUnit val="'+(percentage?0.2:Math.ceil(max/5))+'"/></c:valAx></c:plotArea>'+
 (series.length>1?'<c:legend><c:legendPos val="b"/><c:layout/></c:legend>':'')+
 '<c:plotVisOnly val="1"/><c:dispBlanksAs val="gap"/></c:chart><c:spPr><a:ln><a:noFill/></a:ln></c:spPr></c:chartSpace>';
}
function duration(sec){
 if(sec==null||sec===''||!Number.isFinite(+sec)||+sec<0)return '—';
 return [Math.floor(sec/3600),Math.floor(sec/60)%60,Math.floor(sec%60)].map(v=>String(v).padStart(2,'0')).join(':');
}
function systemOf(x){
 const path=String(x[1]||'').split(/\s*>\s*/).filter(Boolean);
 return path.at(-2)||path[0]||'Sem categoria';
}
function analytics(m,tags,files,excel,date,end){
 const data=m.details,source=m.source||new Map(),get=x=>source.get(x[0])||{};
 const systems=new Map(),times=[];
 const cut=new Date(Date.parse(end.replace(' ','T')+'Z')-1000).toISOString().slice(0,19).replace('T',' ');
 for(const x of data){
  const r=get(x),name=systemOf(x);
  if(!systems.has(name))systems.set(name,[name,0,0,0,0,0,0,0]);
  const v=systems.get(name);
  if(x[6])v[1]++;
  if(x[12])v[2]++;
  if(x[9]==='No prazo')v[3]++;
  if(x[9]==='Atraso')v[4]++;
  if(x[9]==='Vencido em aberto')v[5]++;
  if(x[13])v[6]++;
  if(x[13]>=4)v[7]++;
  times.push([x[0],r.title||'—',name,r.technicians||'—',r.teams||'—',duration(x[5]?r.start_sec:null),
   duration(x[8]&&x[8]===r.last_solution?r.solve_sec:null),duration(x[9]==='No prazo'?0:['Atraso','Vencido em aberto'].includes(x[9])?r.late_sec:null)]);
 }
 const stats=[...systems.values()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'pt-BR'));
 const ranking=stats.filter(x=>x[1]>0);
 const late=data.filter(x=>['Atraso','Vencido em aberto'].includes(x[9])).sort((a,b)=>a[7].localeCompare(b[7])||a[0]-b[0]);
 const pending=late.filter(x=>!x[8]),delayed=late.filter(x=>x[8]);
 const evidence=x=>[x[0],systemOf(x),x[2],date(x[3]),date(x[7]),date(x[8]||cut),duration(get(x).late_sec),get(x).teams||'—'];
 const tto=data.filter(x=>x[6]==='Fora do prazo').length;
 tags.SISTEMAS=tags.AB?'Aberturas no período: '+tags.AB+'. Sistemas ou categorias com abertura: '+ranking.length+'. '+(ranking.length>1&&ranking[0][1]===ranking.at(-1)[1]?'Todos registraram o mesmo volume de chamados.':'Maior volume: '+ranking.filter(x=>x[1]===ranking[0][1]).slice(0,3).map(x=>x[0]).join(', ')+' ('+ranking[0][1]+').'):'Nenhum chamado foi aberto na competência.';
 tags.ATRASOS='Chamados fora do prazo na base dos INS-01 a 04: '+late.length+'. Destes, '+pending.length+' estavam abertos no corte e '+delayed.length+' receberam solução após o vencimento.';
 tags.MOSTRA=late.length?'Exibindo '+Math.min(12,late.length)+' de '+late.length+' registros. A relação completa está no Excel.':'Nenhum atraso identificado na base de solução.';
 const flagged=m.metrics.filter(x=>x[6]==='Não atingida').map(x=>x[0]+' ('+x[5]+')');
 const reached=m.metrics.filter(x=>x[6]==='Atingida').length;
 const measured=reached+flagged.length;
 const inProgress=data.filter(x=>x[6]&&!x[8]&&x[7]&&x[7]>=end).length;
 const outcome=measured?reached+' de '+measured+' indicadores com resultado conclusivo atingiram a meta. ':'Nenhum indicador teve resultado conclusivo. ';
 const service=tags.AB+' aberturas e '+tags.SOL+' primeiras soluções no período. Inícios fora do prazo: '+tto+'. ';
 tags.CONCLUSAO=outcome+(flagged.length?'Fora da meta: '+flagged.join(', ')+'. ':'')+service+
 'No corte, '+pending.length+' chamados da base de solução estavam vencidos e abertos. Entre as aberturas do mês, '+inProgress+' ainda aguardavam solução dentro do prazo.'+
 (delayed.length?' Soluções em atraso: '+delayed.length+'.':'')+(!tags.RESP?' Sem respostas válidas, o INS-06 ficou sem base.':'');
 const counts=levels.slice(0,4).map(l=>[l,pending.filter(x=>x[2]===l).length]).sort((a,b)=>b[1]-a[1]);
 tags.RECOMENDA=pending.length?'Priorizar a análise dos vencimentos em aberto. '+counts.filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join(' • ')+'.':
 tto||delayed.length?'Revisar o fluxo de atribuição e os prazos dos chamados em atraso.':!data.length?'Confirmar a competência e a disponibilidade dos dados antes da avaliação.':'Conferir as exceções e as evidências antes do fechamento.';
 if(!excel){
  const sev=levels.slice(0,4);
  sev.forEach((l,j)=>{
   const a=late.filter(x=>x[2]===l);
   tags['SL'+(j+1)]=a.filter(x=>x[8]).length;tags['VA'+(j+1)]=a.filter(x=>!x[8]).length;tags['AT'+(j+1)]=a.length;
  });
  for(let i=1;i<=12;i++){
   const x=late[i-1],name=x?systemOf(x):'';
   const vals=x?[x[0],name.length>17?name.slice(0,16)+'…':name,x[2],date(x[7]).slice(0,16),x[8]?'Solucionado':'Em aberto']:['—','—','—','—','—'];
   ['ID','SYS','LV','DUE','ST'].forEach((k,j)=>tags[k+i]=vals[j]);
  }
  const top=ranking.slice(0,18).reverse();
  if(!top.length)top.push(['Sem aberturas',0]);
  files['word/charts/chart1.xml']=enc.encode(chartXml(sev,[['Aberturas','162BC7',sev.map((_,i)=>tags['N'+(i+1)])]]));
  files['word/charts/chart2.xml']=enc.encode(chartXml(sev,[['Apurado','162BC7',m.metrics.slice(0,4).map(x=>x[4]?x[3]/x[4]:null)],['Meta','9CADF2',sev.map(()=>0.9)]],false,true));
  files['word/charts/chart3.xml']=enc.encode(chartXml(top.map(x=>x[0].slice(0,36)),[['Aberturas','162BC7',top.map(x=>x[1])]],true));
 }
 return [pending.map(evidence),stats,delayed.map(evidence),times];
}

function generate(model,m,month,end,excel){
 const files=Object.fromEntries(Object.entries(model).map(([k,v])=>[k,Uint8Array.from(atob(v),c=>c.charCodeAt(0))]));
 const [yr,mm]=month.split('-'), date=v=>v?String(v).slice(0,10).split('-').reverse().join('/')+' '+v.slice(11):'';
 const data=m.details,opened=data.filter(r=>r[6]),sol=data.filter(r=>r[12]),responses=data.filter(r=>r[13]),fail=m.metrics.filter(r=>r[6]==='Não atingida'),met=m.metrics.filter(r=>r[6]==='Atingida');
 const tags={LONGO:'Janeiro Fevereiro Março Abril Maio Junho Julho Agosto Setembro Outubro Novembro Dezembro'.split(' ')[+mm-1]+' de '+yr,
 MES:mm+'/'+yr,TIPO:m.hml?'TESTE HML87 • Sem validade contratual':m.demo?'Simulação com dados fictícios':'Medição preliminar',PERIODO:'01/'+mm+'/'+yr+' a '+date(new Date(Date.parse(end.replace(' ','T')+'Z')-1000).toISOString().slice(0,19).replace('T',' ')),AB:opened.length,SOL:sol.length,VENC:data.filter(r=>r[9]==='Vencido em aberto').length,RESP:responses.length,ALERTAS:m.alert,
 BALANCO:met.length+' de 6 indicadores atingiram a meta. Fora da meta: '+fail.length+'. Sem resultado conclusivo: '+(6-met.length-fail.length)+'.',
 FOCO:fail.length?'Indicadores fora da meta: '+fail.map(r=>r[0]+' ('+r[5]+')').join(', ')+'.':'Nenhum indicador com apuração concluída descumpriu a meta. Conferir eventuais pendências antes do fechamento.',
 REAB:'Chamados com indício de reabertura: '+m.cases.length+'. Decisões pendentes: '+sol.filter(r=>r[12]==='Pendente').length+'.',
 BAIXAS:'Avaliações com notas de 1 a 3 para análise de causa: '+responses.filter(r=>r[13]<=3).length+'.',
 SEM:opened.filter(r=>!levels.includes(r[2])).length};
 const tabs=[];
 for(let i=1;i<=5;i++)tags['NOTA'+i]=responses.filter(r=>r[13]===i).length;
 m.metrics.forEach((r,j)=>{
  const i=j+1,a=r[3],b=r[4],v=b&&typeof a==='number'?a/b:'—',goal=[.9,.9,.9,.9,.05,.8][j];
  const vals={Q:a,T:b,P:excel?v:r[5],G:goal,S:r[6],DIF:v==='—'?'—':(v-goal)*(i===5?-100:100),F:a+'/'+b,R:b-a};
  if(i<=4){
   const group=opened.filter(x=>x[2]===r[1]),[A,B,C]=m.starts[j],D=group.filter(x=>x[6]==='Sem prazo').length,N=group.length;
   Object.assign(vals,{A,B,C:C-D,D,N,TX:A+B?A/(A+B):'—',BAR:'█'.repeat(Math.round(24*N/(opened.length||1))),SH:pct(N,opened.length)});
   tabs.push(data.filter(x=>x[2]===r[1]&&['No prazo','Atraso','Vencido em aberto'].includes(x[9])).map(x=>[...x.slice(0,3),date(x[3]),date(x[7]),date(x[8]),x[9],+(x[9]==='No prazo')]));
  }
  for(const [k,x] of Object.entries(vals))tags[k+i]=x;
 });
 const audit=[];
 for(const x of data){
  const issues=[x[2].startsWith('Rever')?'Severidade':'',!x[7]?'Sem prazo TTR':'',x[6]==='Sem prazo'?'Sem prazo TTO':'',x[11]||x[17]?'Suspensão':'',x[12]&&x[12]!=='Sem reabertura'?'Reabertura':'',x[15]?'Nota de 1 a 3':''].filter(Boolean);
  if(issues.length)audit.push([...x.slice(0,3),issues.join(' • '),date(x[8]),x[11],x[12],x[16]]);
 }
 tabs.push(sol.map(x=>[...x.slice(0,3),date(x[8]),date(x[10]),x[12],x[12]==='Pendente'?'':+(x[12]==='Atribuível'),x[16]]),
 responses.map(x=>[...x.slice(0,3),date(x[3]),date(x[14]),x[13],+(x[13]>=4),x[15]]),
 opened.map(x=>[...x.slice(0,3),date(x[3]),date(x[4]),date(x[5]),x[6],x[11]]),
 data.map(x=>x.map((v,j)=>[3,4,5,7,8,10,14].includes(j)?date(v):v)),audit);
 tabs.push(null,...analytics(m,tags,files,excel,date,end));
 const fill=s=>s.replace(/{{(\w+)}}/g,(_,k)=>xml(tags[k]));
 if(!excel){
  let body=dec.decode(files['word/document.xml']);
  body=body.replace(/<w:tc>.*?<\/w:tc>/gs,cell=>{
   const match=cell.match(/{{S([1-6])}}/);
   if(!match)return cell;
   const status=tags['S'+match[1]];
   const [bg,fg]=status==='Atingida'?['E0F4ED','12604A']:status==='Não atingida'?['FFE7E3','A92726']:['EEF1F8','44546C'];
   return cell.replace(/w:fill="[A-F0-9]+"/,'w:fill="'+bg+'"').replace(/w:color w:val="[A-F0-9]+"/,'w:color w:val="'+fg+'"');
  });
  body=body.replace(/<w:tr>.*?<\/w:tr>/gs,row=>{
   const k=row.match(/{{(ID\d+)}}/);return k&&tags[k[1]]==='—'?'':row;
  });
  files['word/document.xml']=enc.encode(fill(body));return pack(files);
 }
 for(let i=0;i<=14;i++){
  const key='xl/worksheets/sheet'+(i+1)+'.xml';
  let s=dec.decode(files[key]);
  if(i===10)s=s.replace(/<row r="1[67]".*?<\/row>/g,'');
  const rows=tabs[i-1],head=i<=6?11:i===7?13:6,last=head+Math.max(1,rows?.length||0);
  s=s.replace(/<c r="([A-Z])(\d+)" s="(\d+)" t="inlineStr"><is><t>{{(\w+)}}<\/t><\/is><\/c>/g,(orig,col,row,style,k)=>{
   const v=tags[k];let f='';
   if(!i&&+row>=7&&+row<=12)f="'INS-0"+(+row-6)+"'!"+col+'8';
   if(i>=1&&i<=6&&+row===8){
    const range=(i<5?'H12:H':'G12:G')+last;
    f=({C:i===5?'IF(COUNTIF(F12:F'+last+',"Pendente")>0,"—",SUM('+range+'))':'SUM('+range+')',D:'COUNTA(A12:A'+last+')',E:'IF(OR(D8=0,ISTEXT(C8)),"—",C8/D8)',G:v==='Conferir base'?'':'IF(ISTEXT(C8),"Em revisão",IF(D8=0,"Sem base",IF(E8'+(i===5?'<=':'>=')+'F8,"Atingida","Não atingida")))',H:'IF(ISNUMBER(E8),ROUND((E8-F8)*'+(i===5?-100:100)+',8),"—")'})[col]||'';
   }
   if(i===7&&col==='H')f='IF(D'+row+'+E'+row+'=0,"—",D'+row+'/(D'+row+'+E'+row+'))';
   if(!f&&typeof v!=='number')return orig;
   return '<c r="'+col+row+'" s="'+style+'" t="'+(typeof v==='number'?'n':'str')+'">'+(f?'<f>'+xml(f)+'</f>':'')+'<v>'+xml(v)+'</v></c>';
  });
  s=fill(s);
  if(rows){
   const tail=(i===8?'R':'H')+last;
   const out=rows.map((r,j)=>{
    const n=head+j+1;
    const h=Math.min(405,Math.max(28,...r.map((v,c)=>{
     const width=c===1?(i===14?34:i===7?20:26):i===8&&c===16?32:i===12&&c===0?26:18;
     return 15*String(v??'').split(/\r?\n/).reduce((a,t)=>a+Math.max(1,Math.ceil(t.length/width)),0);
    })));
    return '<row r="'+n+'" ht="'+h+'" customHeight="1">'+r.map((v,c)=>{
     if(v===null||v===undefined||v==='')return '';
     const style=37+3*(j%2)+(typeof v==='number'?2:c===1||String(v).length>21?0:1);
     return '<c r="'+String.fromCharCode(65+c)+n+'" s="'+style+'" '+(typeof v==='number'?'t="n"><v>'+v+'</v>':'t="inlineStr"><is><t>'+xml(v)+'</t></is>')+'</c>';
    }).join('')+'</row>';
   }).join('');
   s=s.replace(/<dimension[^>]*\/>/,'<dimension ref="A1:'+tail+'"/>').replace('</sheetData>',()=>out+'</sheetData><autoFilter ref="A'+head+':'+tail+'"/>');
  }
  files[key]=enc.encode(s);
 }
 return pack(files);
}
if(typeof module!=='undefined'&&module.exports){module.exports={calculate,generate};return;}
const root=document.getElementById('ufreport');
const [month,end,rows,hml=false]=JSON.parse(dec.decode(Uint8Array.from(atob(root.dataset.payload),c=>c.charCodeAt(0))));
const review={};
root.replaceChildren();
function add(parent,tag,text='',cls=''){
 const el=document.createElement(tag);el.className=cls;el.textContent=text;parent.append(el);return el;
}
const summary=add(root,'div');
function refresh(){
 const m=calculate(month,end,rows,review); m.hml=hml;
 summary.replaceChildren();
 add(summary,'h2','Competência '+month+' · Prévia');
 const t=add(summary,'table','','table table-striped');
 for(const row of [['INS','Critério','Meta','Numerador¹','Base','Apurado','Situação'],...m.metrics]){
  const tr=add(t,'tr');row.forEach(x=>add(tr,'td',x));
 }
 add(summary,'p','¹ No INS-05, o numerador conta falhas atribuíveis à contratada.');
 add(summary,'p',m.alert);
 add(summary,'p','Os arquivos incluem títulos e atribuições de chamados. Compartilhe apenas com a equipe autorizada.');
 for(const [i,label] of ['Word','Excel'].entries()){
  const btn=add(summary,'button','Baixar '+label,'btn btn-primary me-2 mb-3');
  btn.onclick=()=>{
   const a=document.createElement('a');a.href=URL.createObjectURL(generate(window.ufModels[i],m,month,end,i));
   a.download=(m.hml?'TESTE_HML87_UPFLOW_':'UPFLOW_')+month+(i?'.xlsx':'.docx');a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  };
 }
 return m;
}
for(const r of refresh().cases){
 const line=add(root,'div','','mb-2');add(line,'strong','Chamado #'+r.id+' · '+(r.reopened||'Solução recusada'));
 const sel=add(line,'select','','form-select');
 for(const [k,v] of [['','Revisar motivo'],['sim','Falha atribuível à contratada'],['nao','Exclusão reconhecida pela fiscalização']])add(sel,'option',v).value=k;
 const note=add(line,'input','','form-control');note.placeholder='Justificativa e referência da evidência no GLPI';note.maxLength=500;
 sel.onchange=note.oninput=()=>{review[r.id]={reason:sel.value,note:note.value};refresh();};
}
})();
