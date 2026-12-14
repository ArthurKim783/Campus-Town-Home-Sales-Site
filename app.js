const $=id=>document.getElementById(id),num=x=>x.toLocaleString('en-US'),usd=x=>'$'+num(Math.round(x)),pct=x=>x.toFixed(2)+'%',days=x=>x+' days',sum=a=>a.reduce((x,y)=>x+y,0)
function median(a){
 a=a.filter(Number.isFinite).sort((x,y)=>x-y)
 return a.length?(a[Math.floor(a.length/2)]+a[Math.floor((a.length-1)/2)])/2:null
}
const unique=a=>[...new Set(a)].sort(),values=(a,k)=>a.map(r=>r[k]),med=(a,k='price')=>median(values(a,k)),mean=a=>sum(values(a,'price'))/a.length
function groups(keys,a,k,fn){
 return keys.map(name=>{let b=a.filter(r=>r[k]===name);return {name,n:b.length,v:b.length?fn(b,name):null}})
}
const sort=(a,d=-1)=>a.sort((x,y)=> (x.v==null)-(y.v==null)||d*(x.v-y.v))
const winners=a=>a.filter(x=>x.v!=null&&x.v===a[0].v).map(x=>x.name).join(' and ')
function chart(a,title,fmt=usd,type='',extra=null,highlight=winners(a)){
 let max=Math.max(1,...a.flatMap(x=>[Math.abs(x.v),x.second||0]))
 return '<figure><figcaption>'+title+'</figcaption>'+a.map(x=>{
 let bar=v=>'<i style="width:'+Math.abs(v)*100/max+'%"></i>'
 return '<div class="row '+type+(highlight.split(' and ').includes(x.name)?' hot':'')+'"><span>'+x.name+'</span><div class="track">'+(x.v==null?'':bar(x.v)+(x.second!=null?bar(x.second):''))+'</div><b>'+(x.v==null?'—':fmt(x.v))+'</b>'+(extra?'<span>'+extra(x)+'</span>':'')+'</div>'
 }).join('')+'</figure>'
}
function section(id,title,controls=''){
 $('report').insertAdjacentHTML('beforeend','<section id="'+id+'"><small>'+id.toUpperCase()+'</small><h2>'+title+'</h2>'+controls+'<div id="'+id+'body"></div></section>')
}
function show(i,answer,plot){$('q'+i+'body').innerHTML='<p class="answer">'+answer+'</p>'+plot}
async function start(){
 const stream=new Blob([Uint8Array.from(atob(packed),c=>c.charCodeAt())]).stream().pipeThrough(new DecompressionStream('gzip'))
 const all=(await new Response(stream).json()).map(([c,s,u,p,b,date,l,t,tax,m,h,lat,lon])=>({city:c+', '+s,u,price:+p,b:+b,y:date.slice(0,4),month:+date.slice(5,7),dom:l&&t?(Date.parse(t)-Date.parse(l))/86400000:null,tax:+tax,m:+m,h:h===''?'Unknown':+h?'Yes':'No',lat:+lat,lon:+lon}))
 const valid=all.filter(r=>r.price>=10000&&r.price<=5000000),cities=unique(values(all,'city')),campuses=unique(values(all,'u')),years=unique(values(all,'y').filter(Boolean))
 $('intro').textContent=num(all.length)+' sales across '+cities.length+' cities and '+campuses.length+' campus areas. Compare prices, time to contract and the cost of living near campus.'
 const city=(a,f)=>groups(cities,a,'city',f),camp=(a,f)=>groups(campuses,a,'u',f)
 section('q1','Where is the typical sale most expensive?')
 const prices=sort(city(valid,a=>med(a)))
 show(1,winners(prices)+' leads with a median of '+usd(prices[0].v)+'.',chart(prices,'Median sale price · USD · valid prices'))
 section('q2','Where does the mean exceed the median most?')
 const gaps=sort(city(all,a=>100*(mean(a)-med(a))/med(a)))
 for(let x of gaps){let a=all.filter(r=>r.city===x.name);x.avg=mean(a);x.mid=med(a);x.top=Math.max(...values(a,'price'))}
 const g=gaps[0]
 show(2,g.name+' has a mean of '+usd(g.avg)+', '+pct(g.v)+' above its '+usd(g.mid)+' median. The '+usd(g.top)+' sale pulls up the mean, while the median depends only on the middle observations.',chart(gaps,'Mean above median (%) · mean / median in USD · all rows',pct,'more',x=>usd(x.avg)+' / '+usd(x.mid)))
 section('q3','Which cities change rank after screening prices?')
 const before=sort(city(all,mean)),after=sort(city(valid,mean))
 const ranks=before.map((x,i)=>({...x,from:i+1,to:after.findIndex(y=>y.name===x.name)+1}))
 const moved=ranks.filter(x=>x.to!==x.from)
 show(3,moved.map(x=>x.name+' '+(x.from>x.to?'rises ':'falls ')+Math.abs(x.from-x.to)+' ('+x.from+' to '+x.to+')').join('. ')+'. All others hold their rank.','<figure><figcaption>Mean price rank · all sales (left) to valid sales (right) · 1 is highest</figcaption><div class="slope"><div>'+[before,after].map(a=>a.map((x,i)=>'<div>'+ (i+1)+' '+x.name+'</div>').join('')).join('</div><svg viewBox="0 0 100 540" preserveAspectRatio="none">'+ranks.map(x=>'<line x1="0" x2="100" y1="'+(30*x.from-15)+'" y2="'+(30*x.to-15)+'" stroke="var(--'+(x.from===x.to?'soft':'accent')+')" stroke-width="2"/>').join('')+'</svg><div>')+'</div></div></figure>')
 const changes=sort(camp(valid,a=>{let year=y=>med(a.filter(r=>r.y===y));return 100*(year('2025')/year('2024')-1)}))
 section('q4','How did campus prices change from 2024 to 2025?')
 show(4,winners(changes)+' gained the most at '+pct(changes[0].v)+'. '+(changes.some(x=>x.v<0)?changes.filter(x=>x.v<0).map(x=>x.name+' fell '+pct(-x.v)).join(', '):'No area declined')+'.',chart(changes,'Change in median price (%) · bar length shows magnitude',pct,'dot'))
 function extremes(i,title,a,fmt,hi,lo){
 section('q'+i,title)
 sort(a)
 let low=[...a].reverse()
 show(i,hi+' — '+winners(a)+' at '+fmt(a[0].v)+'. '+lo+' — '+winners(low)+' at '+fmt(low[0].v)+'.',chart(a,title.replace('?','')+' · '+(i===5?'median days':'tax as % of sales'),fmt,'',null,winners(a)+' and '+winners(low)))
 }
 extremes(5,'Which campuses are slowest and fastest to contract?',camp(valid,a=>med(a,'dom')),days,'Slowest','Fastest')
 extremes(6,'Where is the annual property tax burden highest and lowest?',camp(valid.filter(r=>r.tax>0&&r.tax<r.price*.1),a=>100*sum(values(a,'tax'))/sum(values(a,'price'))),pct,'Highest','Lowest')
 const params=new URLSearchParams(location.search)
 function control(id,label,options,initial,attrs=''){
 let value=params.get(id)??String(initial)
 if(options&&!options.map(String).includes(value))value=String(initial)
 const field=options?'<select id="'+id+'">'+options.map(o=>'<option '+(String(o)===value?'selected':'')+'>'+o+'</option>').join('')+'</select>':'<input id="'+id+'" type="number" min="0" step="any" value="'+(Number.isFinite(+value)?+value:initial)+'" '+attrs+'>'
 return '<label>'+label+field+'</label>'
 }
 const val=id=>$(id).value,n=id=>+val(id),beds=unique(values(all,'b')).sort((a,b)=>a-b)
 const range=(id,min,max)=>control(id+'a','Minimum ($)',null,min)+control(id+'z','Maximum ($)',null,max)
 section('q7','Which city has the lowest median for this bedroom count?',control('beds','Exact bedrooms',beds,3))
 section('q8','Which city goes under contract fastest in this price range?',range('p',100000,400000))
 section('q9','When did the most sales close?',control('town','City',cities,'Champaign, IL')+control('year','Sale year',years,2025))
 section('q10','How close to campus can buyers live?',control('uni','Campus',campuses,'University of Illinois Urbana-Champaign')+control('budget','Maximum ($)',null,400000)+control('rooms','Minimum bedrooms',null,3))
 const empty='No matching sales. Try a wider selection.'
 function scenarios(){
 for(let i of [7,8]){
 let a=i===7?valid.filter(r=>r.b===n('beds')):valid.filter(r=>r.price>=n('pa')&&r.price<=n('pz')&&r.dom!=null)
 let rows=sort(city(a,b=>med(b,i===7?'price':'dom')),1),fmt=i===7?usd:days
 show(i,a.length?winners(rows)+' '+(i===7?'has the lowest median price':'is fastest to contract')+' at '+fmt(rows[0].v)+'. '+rows.filter(x=>x.v===rows[0].v).map(x=>x.name+' ('+num(x.n)+' sales)').join(', ')+'.':empty,chart(rows,(i===7?'Median price (USD)':'Median time to contract (days)')+' · sales used',fmt,'more',x=>num(x.n)+' sales'))
 }
 const months='January February March April May June July August September October November December'.split(' ')
 const counts=months.map((name,i)=>({name,v:all.filter(r=>r.city===val('town')&&r.y===val('year')&&r.month===i+1).length}))
 const peak=sort([...counts])
 show(9,peak[0].v?winners(peak)+' led with '+num(peak[0].v)+' sales in '+val('town')+' in '+val('year')+'.':empty,chart(counts,'Closed sales by month · all prices',num,'',null,winners(peak)))
 let a=valid.filter(r=>r.u===val('uni')&&r.b>=n('rooms')&&r.price<=n('budget')),m=med(a,'m')
 show(10,a.length?'The median distance is '+Number(m.toFixed(3))+' miles across '+num(a.length)+' qualifying sales.':empty,a.length?'<figure><figcaption>Distance to campus (miles) · '+num(a.length)+' sales · median '+Number(m.toFixed(3))+' mi</figcaption><div class="hist">'+Array.from({length:16},(_,i)=>a.filter(r=>Math.floor(r.m)===i).length).map((v,i,b)=>'<div><em>'+v+'</em><i style="height:'+130*v/Math.max(...b)+'px"></i>'+i+'</div>').join('')+'</div>Lower edge of each one-mile interval</figure>':'')
 }
 section('explore','Explore the market',control('place','City',['All cities',...cities],'All cities')+control('when','Year',['All years',...years],'All years')+control('bed','Bedrooms',['Any',...beds],'Any')+control('base','Basement',['Any','Yes','No','Unknown'],'Any')+range('f',10000,5000000)+'<div>'+control('near','Minimum miles',null,0,'max="15.1"')+control('far','Maximum miles',null,15.1,'max="15.1"')+'</div><div class="sliders">'+['near','far'].map(k=>'<input aria-label="'+k+' distance" type="range" min="0" max="15.1" step=".1" id="'+k+'Slider">').join('')+'</div><button id="reset">Reset explorer</button> <button id="share">Copy filter link</button>')
 section('compare','Compare two cities',control('left','First city',cities,'Champaign, IL')+control('right','Second city',cities,'Urbana, IL'))
 function compare(){
 $('comparebody').innerHTML='<p>All valid prices, independent of explorer filters.</p><div class="pair">'+['left','right'].map(k=>{let r=prices.find(x=>x.name===val(k));return '<figure>'+r.name+'<h3>'+usd(r.v)+'</h3>Median price<br>'+num(r.n)+' sales</figure>'}).join('')+'</div>'
 }
 let key='n',direction=-1
 function explore(){
 let a=valid.filter(r=>(val('place')==='All cities'||r.city===val('place'))&&(val('when')==='All years'||r.y===val('when'))&&(val('bed')==='Any'||r.b===n('bed'))&&(val('base')==='Any'||r.h===val('base'))&&r.price>=n('fa')&&r.price<=n('fz')&&r.m>=n('near')&&r.m<=n('far'))
 const rows=city(a,b=>med(b)).filter(x=>x.n).sort((x,y)=>direction*(key==='name'?x.name.localeCompare(y.name):x[key]-y[key]))
 $('explorebody').innerHTML='<h3 aria-live="polite">'+(a.length?num(a.length)+' sales · '+usd(med(a))+' median':empty)+'</h3><figure><figcaption>City map · select a point to filter, select again to clear</figcaption>'+map+'<div id="pins"></div></figure>'+(a.length?chart(rows,'Median price · USD',usd)+'<table><thead><tr>'+Object.entries({name:'City',n:'Sales',v:'Median'}).map(([k,t])=>'<th><button data-key="'+k+'">'+t+(key===k?direction===1?' ↑':' ↓':' ↕')+'</button></th>').join('')+'</tr></thead><tbody>'+rows.map(x=>'<tr><td>'+x.name+'</td><td>'+num(x.n)+'</td><td>'+usd(x.v)+'</td></tr>').join('')+'</tbody></table>':'')
 document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{direction=b.dataset.key===key?-direction:1;key=b.dataset.key;explore()})
 cities.forEach((name,i)=>{
 let p=$('pin'+i),active=val('place')===name
 p.classList.toggle('selected',active)
 let choose=()=>{$('place').value=active?'All cities':name;update()}
 p.onclick=choose;p.onkeydown=e=>{if(e.key==='Enter')choose()}
 let b=document.createElement('button');b.textContent=(i+1)+' '+name;b.onclick=choose;b.classList.toggle('selected',active);$('pins').append(b)
 })
 }
 function update(e){
 let id=e?.target.id||''
 for(let k of ['near','far']){
 if(id===k+'Slider')$(k).value=val(id)
 $(k+'Slider').value=val(k)
 }
 const q=new URLSearchParams()
 document.querySelectorAll('select,input[type=number]').forEach(el=>q.set(el.id,el.value))
 try{history.replaceState(null,'','?'+q+location.hash)}catch{}
 scenarios();explore();compare()
 }
 document.addEventListener('input',update)
 $('reset').onclick=()=>{Object.entries({place:'All cities',when:'All years',bed:'Any',base:'Any',fa:10000,fz:5000000,near:0,far:15.1}).forEach(([k,v])=>$(k).value=v);update()}
 $('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('share').textContent='Copied';setTimeout(()=>$('share').textContent='Copy filter link',1800)}catch{prompt('Copy this link',location.href)}}
 update()
}
start().catch(console.error)
function theme(dark){
 document.body.classList.toggle('dark',dark)
 $('theme').textContent=dark?'Light mode':'Dark mode'
 try{localStorage.dark=dark}catch{}
}
$('theme').onclick=()=>theme(!document.body.classList.contains('dark'))
try{theme(localStorage.dark==='true')}catch{}
