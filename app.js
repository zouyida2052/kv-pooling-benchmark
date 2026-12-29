const $ = id => document.getElementById(id);
const esc = x => String(x ?? '—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const unique = xs => [...new Set(xs)];
const tps = r => r?.cards > 0 && r.input > 0 ? r.input/r.cards : null;
const fmt = n => n == null ? '—' : n.toLocaleString('en-US',{maximumFractionDigits:0});
const names = {A:'无缓存',B:'单前缀池化',C:'单前缀 HBM',D:'多前缀 DRAM',E:'多前缀 DRAM+SSD'};
const specs = [
 ['池化收益','≥ 8×','Input TPS 提升','单前缀池化 90% 对比无缓存 0%','AB','M3 18L10 11L14 15L22 5M14 5H22V13'],
 ['二级池化','≤ 5%','Input TPS 劣化','多前缀 DRAM 对比单前缀 HBM · SSD 关闭','CD','M2 8L12 3L22 8L12 13ZM2 13L12 18L22 13'],
 ['三级池化','≤ 15%','Input TPS 劣化','多前缀混合命中对比单前缀 HBM · SSD ≤ 20%','CE','M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17']
];
let active=-1, bestOnly=false, csv=[];
const fields = {model:'模型',device:'产品形态',network:'组网',length:'输入/输出',backend:'后端',concurrency:'并发',chunk:'Chunk'};
for(const [k,label] of Object.entries(fields)){
 const vals=unique(records.map(r=>r[k])).filter(v=>v!='*');
 const select=document.createElement('select');
 select.id=k;
 select.add(new Option('全部',''));
 vals.forEach(v=>select.add(new Option(v,v)));
 if(k==='device' && vals.includes('A5 Pod')) select.value='A5 Pod';
 else if(vals.length===1) select.selectedIndex=1;
 const wrap=document.createElement('label');
 wrap.append(label,select);
 $('filters').append(wrap);
 select.onchange=()=>{if(k==='device') for(const j of ['network','chunk','concurrency']) $(j).value=''; render()};
}
function groupRows(rows){
 const map=new Map();
 for(const r of rows){
  const key=JSON.stringify([r.model,r.device,r.network,r.length,r.parallel,r.concurrency,r.chunk,r.round??1,r.batch??'']);
  if(!map.has(key)) map.set(key,new Map());
  const variants=map.get(key);
  if(!variants.has(r.backend)) variants.set(r.backend,{});
  const g=variants.get(r.backend);
  if(g[r.case]) throw Error('同组场景重复，请设置独立 round 或 batch');
  g[r.case]=r;
 }
 const result=[];
 for(const variants of map.values()){
  const shared=variants.get('*')||{};
  const keys=[...variants.keys()].filter(x=>x!=='*');
  for(const backend of keys.length?keys:['*']){
   const cases={...shared,...variants.get(backend)};
   const r=Object.values(cases)[0];
   result.push({backend,r,cases,values:specs.map((s,i)=>{
    const [a,b]=[...s[4]].map(c=>cases[c]);
    if(!tps(a)||!tps(b)) return null;
    const ratio=tps(b)/tps(a), n=i?100*(1-ratio):ratio;
    const pending=[a,b].some(x=>x.dataset!==4*x.concurrency || !x.cardsVerified ||
     x.prefixes!==('DE'.includes(x.case)?x.concurrency:1) || x.rate!==(x.case==='A'?0:0.9) || !/^128k/i.test(x.length));
    const valid=i!==2 || (b.ssd>0 && b.ssd<=.2);
    const pass=i===0?n>=8:ratio>=(i===1?.95:.85);
    return {n,valid,pass,pending,txt:n.toFixed(2)+(i?'%':'×')+(pending?'*':'')};
   })});
  }
 }
 return result.sort((a,b)=>a.backend.localeCompare(b.backend)||a.r.concurrency-b.r.concurrency||parseInt(a.r.chunk)-parseInt(b.r.chunk));
}
function table(id,head,body,metrics=[]){
 const line=(row,tag)=>'<tr>'+row.map((x,i)=>'<'+tag+' class="'+(metrics.includes(i)?'metric':'')+'">'+esc(x)+'</'+tag+'>').join('')+'</tr>';
 $(id).innerHTML='<table><thead>'+line(head,'th')+'</thead><tbody>'+body.map(row=>line(row,'td')).join('')+
 (!body.length?'<tr><td class="empty" colspan="'+head.length+'">暂无匹配数据</td></tr>':'')+'</tbody></table>';
}
function render(){
 const rows=records.filter(r=>Object.keys(fields).every(k=>!$(k).value||r[k]==='*'||String(r[k])===$(k).value));
 const groups=groupRows(rows);
 const winners=specs.map((_,i)=>groups.filter(g=>g.values[i]?.valid).sort((a,b)=>(i?1:-1)*(a.values[i].n-b.values[i].n))[0]);
 $('cards').innerHTML=specs.map(([name,target,label,desc,,path],i)=>{
  const win=winners[i],v=win?.values[i];
  const status=v?'最优实测 '+v.txt+' · '+win.backend+' / '+win.r.concurrency+' 并发 / '+win.r.chunk:
   groups.some(g=>g.values[i])?'SSD 占比待核实或超限':'暂无配对数据';
  return '<button aria-pressed="'+(active===i)+'" class="'+(active===i?'on':'')+'"><b>'+name+'</b><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="'+path+'"/></svg><strong>'+target+'<small>'+label+'</small></strong><small>'+desc+'</small><span>'+esc(status)+'</span></button>';
 }).join('');
 [...$('cards').children].forEach((el,i)=>el.onclick=()=>{active=active===i?-1:i;render()});
 const ids=active<0?[0,1,2]:[active];
 const cases=active<0?Object.keys(names):[...specs[active][4]];
 const shown=groups.filter(g=>(!bestOnly||ids.some(i=>winners[i]===g))&&(active<0||g.cases[cases[1]]));
 const extra=unique(rows.map(r=>r.model)).length>1;
 const base=['产品形态','后端','并发','Chunk'];
 if(extra) base.unshift('模型');
 const rounds=rows.some(r=>r.round!=null||r.batch!=null);
 if(rounds) base.push('批次 / 轮次');
 const head=[...base,...ids.map(i=>['收益 ↑','二级劣化 ↓','三级劣化 ↓'][i]),...(ids.includes(2)?['SSD 占比']:[]),...cases.map(c=>names[c])];
 const body=shown.map(({r,backend,values,cases:g})=>[
  ...(extra?[r.model]:[]),r.device,backend,r.concurrency,r.chunk,...(rounds?[(r.batch||'')+' / '+(r.round??1)]:[]),
  ...ids.map(i=>values[i]?.txt??'—'),...(ids.includes(2)?[g.E?.ssd==null?'—':(100*g.E.ssd).toFixed(2)+'%']:[]),
  ...cases.map(c=>fmt(tps(g[c])))]);
 const indices=ids.map((_,j)=>base.length+j);
 table('grid',head,body,indices);
 shown.forEach((g,k)=>ids.forEach((i,j)=>{
  const v=g.values[i]; if(!v)return;
  const cell=$('grid').querySelector('tbody').rows[k].cells[indices[j]];
  const label=v.valid?(v.pass?'数值达标':'数值未达标'):'SSD 占比待核实或超限';
  cell.innerHTML='<span class="'+(!v.valid?'':v.pass?'pass':'fail')+'" title="'+label+'">'+v.txt+'</span>';
  cell.setAttribute('aria-label',v.txt+' '+label);
 }));
 csv=[head,...body];
 $('heading').textContent=active<0?'性能汇总':specs[active][0];
 $('all').className=active<0?'on':'';
 $('best').className=bestOnly?'on':'';
 $('export').disabled=!shown.length;
 $('note').textContent=shown.length+' 组配置 · 单卡 Input TPS（tokens/s/P卡） · 绿色为数值达标，红色为未达标。* 表示卡数或场景条件待核实。原表 A5 按 8 张、A3 按 16 张 P 卡估算，未单列数据集条数。';
 const raw=rows.filter(r=>cases.includes(r.case));
 const keys=unique(raw.flatMap(r=>Object.keys(r.details||{})));
 $('rawTitle').textContent='原始测试数据 · '+raw.length+' 条';
 table('raw',['测试场景',...Object.values(fields),'批次','轮次','并行策略','P 卡数','Input TPS','单卡 TPS','前缀数','目标命中率','数据集条数','总请求数','SSD 占比',...keys],
 raw.map(r=>[names[r.case],...Object.keys(fields).map(k=>r[k]==='*'?'共享基线':r[k]),r.batch,r.round??1,r.parallel,r.cards,r.input,fmt(tps(r)),r.prefixes,r.rate,r.dataset,r.requests,r.ssd,...keys.map(k=>r.details?.[k])]));
}
$('all').onclick=()=>{active=-1;bestOnly=false;render()};
$('best').onclick=()=>{bestOnly=!bestOnly;render()};
$('export').onclick=()=>{
 const quote=x=>'"'+String(x).replaceAll('"','""')+'"';
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\ufeff'+csv.map(row=>row.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 a.download='kv-pooling.csv';a.click();
};
render();
