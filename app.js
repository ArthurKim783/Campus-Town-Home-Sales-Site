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
}
start().catch(e=>{$('intro').textContent='Could not load the report. Refresh in a current browser.';console.error(e)})
