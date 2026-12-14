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
 const all=(await new Response(stream).json()).map(([c,s,u,p,b,date,l,t,tax,m,h,lat,lon])=>({city:c+', '+s,u,price:+p,b:+b,date,y:date.slice(0,4),month:+date.slice(5,7),dom:l&&t?(Date.parse(t)-Date.parse(l))/86400000:null,tax:+tax,m:+m,h:h===''?'Unknown':+h?'Yes':'No',lat:+lat,lon:+lon}))
 const valid=all.filter(r=>r.price>=10000&&r.price<=5000000),cities=unique(values(all,'city')),campuses=unique(values(all,'u')),years=unique(values(all,'y').filter(Boolean))
 $('intro').textContent=num(all.length)+' sales across '+cities.length+' cities and '+campuses.length+' campus areas. Compare prices, time to contract and the cost of living near campus.'
 const city=(a,f)=>groups(cities,a,'city',f),camp=(a,f)=>groups(campuses,a,'u',f)
 section('q1','Where is the typical sale most expensive?')
 const prices=sort(city(valid,a=>med(a)))
 const [leader, runnerUp] = prices
 const gap = ((leader.v - runnerUp.v) / runnerUp.v * 100).toFixed(1) + '%'
 const tied = leader.v === runnerUp.v
 const answer = tied
   ? winners(prices) + ' share the highest median sale price of ' + usd(leader.v) + '.'
   : leader.name + ' leads all ' + prices.length + ' cities with a median sale price of ' +
     usd(leader.v) + ' across ' + num(leader.n) + ' qualifying sales. Its median is approximately ' +
     gap + ' higher than that of ' + runnerUp.name + ', the second-highest market.'
 const summary = tied ? '' : `<dl class="price-summary">
   <div><dt>Highest median</dt><dd>${usd(leader.v)}</dd></div>
   <div><dt>Qualifying sales in ${leader.name}</dt><dd>${num(leader.n)}</dd></div>
   <div><dt>Above second place</dt><dd>+${gap}</dd></div>
 </dl>`
 show(1, answer, summary + chart(prices,'Median sale price · USD · valid prices'))
 section('q2','Where does the mean exceed the median most?')
 const gaps = sort(cities.map(name => {
   const sales = all.filter(r => r.city === name)
   const avg = mean(sales), mid = med(sales)
   return {name, avg, mid, v: 100 * (avg - mid) / mid}
 }))
 const g = gaps[0]
 // Remove one observation only for the explanatory comparison.
 const comparison = all.filter(r => r.city === g.name).sort((a,b) => a.price - b.price)
 const largest = comparison.pop().price
 const revisedMean = mean(comparison), revisedMedian = med(comparison)
 const revisedGap = 100 * (revisedMean - revisedMedian) / revisedMedian
 const medianEffect = revisedMedian === g.mid ? 'leaving the median unchanged' : 'changing the median to ' + usd(revisedMedian)
 const explanation = `${g.name} leads all ${cities.length} cities with a mean sale price of ${usd(g.avg)}, exceeding its ${usd(g.mid)} median by ${pct(g.v)}. Excluding just the ${usd(largest)} sale would reduce the mean to ${usd(revisedMean)} and narrow the gap to ${pct(revisedGap)}, while ${medianEffect}.`
 const gapSummary = `<dl class="price-summary">
   <div><dt>Mean sale price</dt><dd>${usd(g.avg)}</dd></div>
   <div><dt>Median sale price</dt><dd>${usd(g.mid)}</dd></div>
   <div><dt>Mean above median</dt><dd>+${pct(g.v)}</dd></div>
 </dl>`
 show(2, explanation, gapSummary + dumbbells(gaps))

 function dumbbells(rows) {
   const ceiling = Math.ceil(Math.max(...rows.map(r => r.v)) / 10) * 10
   const ticks = [0, .25, .5, .75, 1].map(f => '<span>' + f * ceiling + '%</span>').join('')
   return `<figure class="dumbbells">
     <figcaption>Mean sale price above median by city · All ${num(all.length)} sales</figcaption>
     <p>Each open circle marks the city’s median at 0%. The filled circle shows how far its mean rises above that baseline.</p>
     <div class="db-head"><span>City</span><div class="db-axis">${ticks}</div>
       <span class="db-med">Median</span><span class="db-avg">Mean</span><span>Gap</span>
     </div>
     ${rows.map(r => `<div class="db-row ${r.v === rows[0].v ? 'db-best' : ''}">
       <span>${r.name}</span>
       <div class="db-plot" aria-hidden="true">
         <svg width="100%" height="24">
           <line x1="0%" x2="${100 * r.v / ceiling}%" y1="12" y2="12" stroke="currentColor" stroke-width="2"/>
           <circle cx="0%" cy="12" r="4" stroke="var(--soft)" stroke-width="2" fill="var(--median-center, var(--card))"/>
           <circle cx="${100 * r.v / ceiling}%" cy="12" r="4.5" fill="var(--ink)"/>
         </svg>
       </div>
       <span class="db-med">${usd(r.mid)}</span><span class="db-avg">${usd(r.avg)}</span>
       <b>${pct(r.v)}</b>
     </div>`).join('')}
   </figure>`
 }
 section('q3','Which cities change rank after screening prices?')
 const before=sort(city(all,mean)),after=sort(city(valid,mean))
 const ranks = before.map((x,i) => {
   const j = after.findIndex(y => y.name === x.name)
   return {...x, from:i+1, to:j+1, delta:i-j, filtered:after[j].v, excluded:x.n-after[j].n}
 })
 const moved = ranks.filter(x => x.delta)
 const biggest = moved.reduce((a,b) => Math.abs(a.delta) >= Math.abs(b.delta) ? a : b)
 const arrow = x => x.delta ? (x.delta > 0 ? '↑ ' : '↓ ') + Math.abs(x.delta) : ''
 const describe = x => {
   const change = x.filtered - x.v
   const reason = !change ? ' despite an unchanged mean' :
     x === biggest ? ` as excluding ${x.excluded} sales ${change < 0 ? 'lowers' : 'raises'} its mean by ${usd(Math.abs(change))}` : ''
   return `${x.name} ${x.delta > 0 ? 'rises' : 'falls'} from #${x.from} to #${x.to}${reason}`
 }
 const rankAnswer = `Only ${moved.length} of ${ranks.length} cities change rank after applying the price filter. ${moved.map(describe).join('. ')}.`
 show(3, rankAnswer, `<dl class="price-summary">
   <div><dt>Cities changing rank</dt><dd>${moved.length} of ${ranks.length}</dd></div>
   <div><dt>Cities unchanged</dt><dd>${ranks.length-moved.length}</dd></div>
   <div><dt>Largest movement</dt><dd>${biggest.name.split(',')[0]} ${arrow(biggest)}</dd></div>
 </dl>
 <figure>
   <figcaption class="rank-title">Mean sale price by city · #1 is highest
     <button id="rank-toggle" aria-controls="rank-chart" type="button"></button>
   </figcaption>
   <div class="rank-head"><span>All sales</span><span>Valid prices<br>$10,000–$5,000,000</span></div>
   <div id="rank-chart"></div>
 </figure>`)

 function drawRanks(expanded) {
   const rows = expanded ? ranks : moved
   const toggle = $('rank-toggle')
   toggle.setAttribute('aria-expanded', String(expanded))
   toggle.textContent = expanded ? 'Show changes only' : `Show all ${ranks.length} cities`
   // Compact only the row positions. Labels always use the full city rankings.
   const destination = [...rows].sort((a,b) => a.to-b.to)
   $('rank-chart').innerHTML = rows.map((x,i) => {
     const j = destination.indexOf(x)
     const up = j < i
     const start = Math.min(i,j)+1
     const span = Math.abs(i-j)+1
     const inset = 50/span
     return `<div class="rank-pair ${x.delta ? up ? 'rise' : 'fall' : ''}">
       <div tabindex="0" class="rank-left" style="grid-row:${i+1}" aria-label="${x.name}, all sales rank ${x.from}, ${usd(x.v)}, valid prices rank ${x.to}, ${usd(x.filtered)}">
         <b>#${x.from} ${x.name}</b><br>${usd(x.v)}
       </div>
       <svg aria-hidden="true" style="grid-row:${start} / span ${span}">
         <line x1="2%" x2="98%" y1="${up ? 100-inset : inset}%" y2="${up ? inset : 100-inset}%" stroke="currentColor"/>
       </svg>
       <div class="rank-right" style="grid-row:${j+1}">
         <b>#${x.to} ${x.name}</b><br>${usd(x.filtered)} <b>${arrow(x)}</b>
       </div>
     </div>`
   }).join('')
 }
 $('rank-toggle').onclick = () => drawRanks($('rank-toggle').getAttribute('aria-expanded') !== 'true')
 drawRanks(false)
 section('q4','How did campus prices change from 2024 to 2025?')
 const changes = sort(campuses.map(name => {
   const sales = valid.filter(r => r.u === name)
   const base = med(sales.filter(r => r.y === '2024'))
   const current = med(sales.filter(r => r.y === '2025'))
   return {name, base, current, v:100 * (current - base) / base}
 }))
 const highest = changes[0], lowest = changes.at(-1)
 const rising = changes.filter(x => x.v > 0).length
 const campusLabel = name => ({
   'University of California, Davis':'UC Davis',
   'The University of North Carolina at Chapel Hill':'UNC Chapel Hill',
   'University of Illinois Urbana-Champaign':'Illinois Urbana-Champaign'
 })[name] || name
 const declines = changes.filter(x => x.v < 0).map(x =>
   x === lowest ? `${campusLabel(x.name)} experienced the largest decrease at ${pct(-x.v)}`
                : `${campusLabel(x.name)} declined by ${pct(-x.v)}`)
 const annualAnswer = `Median sale prices increased across ${rising} of ${changes.length} campus areas between 2024 and 2025. The ${highest.name} led with a ${pct(highest.v)} increase, rising from ${usd(highest.base)} to ${usd(highest.current)}. ${declines.join(', while ')}.`
 const signedPct = v => (v < 0 ? '−' : v > 0 ? '+' : '') + pct(Math.abs(v))
 // Each half of the axis covers the same percentage range.
 const limit = Math.ceil(Math.max(...changes.map(x => Math.abs(x.v))))
 show(4, annualAnswer, `<dl class="price-summary">
   <div><dt>Largest increase<small>${campusLabel(highest.name)}</small></dt><dd>${signedPct(highest.v)}</dd></div>
   <div><dt>Campus areas increasing<small>2024–2025</small></dt><dd>${rising} of ${changes.length}</dd></div>
   <div><dt>Largest decrease<small>${campusLabel(lowest.name)}</small></dt><dd>${signedPct(lowest.v)}</dd></div>
 </dl>
 <figure>
   <figcaption>Change in median sale price · 2024 to 2025</figcaption>
   <div class="annual annual-head"><span>Campus area</span><span>2024</span><span>2025</span>
     <div class="annual-axis"><span>−${limit}%</span><span>0%</span><span>+${limit}%</span></div><span>Change</span>
   </div>
   ${changes.map(x => `<div class="annual annual-row ${x.v < 0 ? 'decrease' : ''}">
     <span>${x.name}</span><span>${usd(x.base)}</span><span>${usd(x.current)}</span>
     <div class="annual-track" aria-hidden="true"><i style="width:${50 * Math.abs(x.v) / limit}%"></i></div>
     <b>${signedPct(x.v)}</b>
   </div>`).join('')}
 </figure>`)
 section('q5','Which campuses are fastest and slowest to contract?')
 // Keep documented same-day contracts and exclude missing dates before counting.
 const complete = valid.filter(r => r.dom != null)
 const timing = sort(camp(complete, sales => med(sales,'dom')), 1)
 const fastest = timing[0].v, slowest = timing.at(-1).v
 const fastAreas = timing.filter(x => x.v === fastest)
 const slowAreas = timing.filter(x => x.v === slowest)
 const shortNames = rows => new Intl.ListFormat('en-GB').format(
   rows.map(x => campusLabel(x.name).replace(/^University of /, '')))
 const multiple = slowest / fastest
 const timeComparison = multiple < 4 && multiple >= 3.8 ? 'nearly four' : multiple.toFixed(1)
 const timingAnswer = `Across ${num(complete.length)} qualifying sales with complete listing and contract dates, ${shortNames(fastAreas)} tied for the fastest median time to contract at ${days(fastest)}. ${shortNames(slowAreas)} recorded the slowest median at ${days(slowest)}, ${timeComparison} times as long as the fastest markets.`
 const axisEnd = Math.ceil(slowest / 5) * 5
 show(5, timingAnswer, `<dl class="price-summary">
   <div><dt>Fastest median · ${fastAreas.length} areas</dt><dd>${days(fastest)}</dd></div>
   <div><dt>Slowest median · ${shortNames(slowAreas)}</dt><dd>${days(slowest)}</dd></div>
   <div><dt>Difference</dt><dd>${days(slowest-fastest)}</dd></div>
 </dl>
 <figure>
   <figcaption>Median days from listing to contract by campus area</figcaption>
   <div class="timing-grid timing-head"><span>Campus area</span>
     <div class="timing-scale">${Array.from({length:axisEnd/5+1},(_,i)=>`<span>${i*5}</span>`).join('')}</div>
     <span>Days</span>
   </div>
   ${timing.map(x => {
     const label = x.v === fastest ? 'Fastest' : x.v === slowest ? 'Slowest' : ''
     return `<div class="timing-grid timing-row ${label.toLowerCase()}">
       <div><b>${x.name}</b><div class="timing-count">${num(x.n)} sales${label ? ' · '+label : ''}</div></div>
       <div class="timing-track" aria-hidden="true"><div style="width:${100*x.v/axisEnd}%"></div></div>
       <b>${days(x.v)}</b>
     </div>`
   }).join('')}
   <p class="timing-note">Sales missing either date are excluded. Same-day contracts count as zero days.</p>
 </figure>`)
 section('q6','Where is the annual property tax burden highest and lowest?')
 // Both totals must come from the same qualifying sales.
 const taxable = valid.filter(r => r.tax > 0 && r.tax * 10 < r.price)
 const burdens = sort(campuses.map(name => {
   const sales = taxable.filter(r => r.u === name)
   const taxes = sum(values(sales,'tax'))
   const prices = sum(values(sales,'price'))
   return {name, n:sales.length, taxes, prices, v:100 * taxes / prices}
 }))
 const highTax = burdens[0], lowTax = burdens.at(-1)
 const examplePrice = 300000
 const exampleTax = area => usd(examplePrice * area.taxes / area.prices)
 const taxName = area => campusLabel(area.name).replace(/ University$/, '')
 const taxAnswer = `Across ${num(taxable.length)} qualifying sales, ${taxName(highTax)} recorded the highest annual property tax burden at ${pct(highTax.v)}, compared with ${taxName(lowTax)}’s lowest burden of ${pct(lowTax.v)}. Applied to a hypothetical ${usd(examplePrice)} home, these aggregate rates represent approximately ${exampleTax(highTax)} and ${exampleTax(lowTax)} in annual property taxes, respectively.`
 const taxMax = Math.ceil(highTax.v)
 show(6, taxAnswer, `<dl class="price-summary">
   <div><dt>Highest burden · ${taxName(highTax)}</dt><dd>${pct(highTax.v)}</dd></div>
   <div><dt>Lowest burden · ${taxName(lowTax)}</dt><dd>${pct(lowTax.v)}</dd></div>
   <div><dt>Difference in percentage points</dt><dd>${(highTax.v-lowTax.v).toFixed(2)}</dd></div>
 </dl>
 <figure>
   <figcaption>Annual property taxes as a percentage of total sale prices</figcaption>
   <div class="timing-grid timing-head"><span>Campus area</span>
     <div class="timing-scale">${[0,.25,.5,.75,1].map(f=>`<span>${taxMax*f}%</span>`).join('')}</div>
     <span>Burden</span>
   </div>
   ${burdens.map(x => {
     const label = x.v === highTax.v ? 'Highest' : x.v === lowTax.v ? 'Lowest' : ''
     return `<div class="timing-grid timing-row ${label.toLowerCase()}">
       <div><b>${x.name}</b><div class="timing-count">${num(x.n)} sales${label ? ' · '+label : ''}</div></div>
       <div class="timing-track" aria-hidden="true"><div style="width:${100*x.v/taxMax}%"></div></div>
       <b>${pct(x.v)}</b>
     </div>`
   }).join('')}
   <details class="tax-details">
     <summary>View calculation details</summary>
     <p>For each campus area, divide total annual property taxes by total sale prices and multiply by 100. Both totals include only sales from $10,000 through $5,000,000 with recorded annual taxes above zero and below 10% of the sale price.</p>
     <p>The ${usd(examplePrice)} example uses unrounded rates. An individual home’s tax bill may differ.</p>
     <table aria-label="Property tax calculations by campus area">
       <thead><tr><th scope="col">Campus area</th><th scope="col">Qualifying sales</th><th scope="col">Annual taxes</th><th scope="col">Total sale prices</th><th scope="col">Burden</th></tr></thead>
       <tbody>${burdens.map(x => `<tr><th scope="row">${x.name}</th><td data-label="Qualifying sales">${num(x.n)}</td><td data-label="Annual taxes">${usd(x.taxes)}</td><td data-label="Total sale prices">${usd(x.prices)}</td><td data-label="Burden">${pct(x.v)}</td></tr>`).join('')}</tbody>
     </table>
   </details>
 </figure>`)
 const params=new URLSearchParams(location.search)
 function control(id,label,options,initial,attrs=''){
 let value=params.get(id)??String(initial)
 if(options&&!options.map(String).includes(value))value=String(initial)
 const field=options?'<select id="'+id+'">'+options.map(o=>'<option '+(String(o)===value?'selected':'')+'>'+o+'</option>').join('')+'</select>':'<input id="'+id+'" type="number" min="0" step="any" value="'+(Number.isFinite(+value)?+value:initial)+'" '+attrs+'>'
 return '<label>'+label+field+'</label>'
 }
 const val=id=>$(id).value,n=id=>+val(id),beds=unique(values(all,'b')).sort((a,b)=>a-b)
 const range=(id,min,max)=>control(id+'a','Minimum ($)',null,min)+control(id+'z','Maximum ($)',null,max)
 section('q7','Which city has the lowest median for this bedroom count?',control('beds','Exact bedrooms',beds,3) + '<output id="bed-feedback" for="beds"></output>')
 for (const option of $('beds').options) {
   option.value = option.textContent
   option.textContent += option.value === '1' ? ' bedroom' : ' bedrooms'
 }
 const defaultBudget = [100000,400000]
 const presets = [
   ['$10K–$250K',10000,250000],
   ['$250K–$500K',250000,500000],
   ['$500K–$1M',500000,1000000],
   ['Reset range',...defaultBudget]
 ]
 section('q8','Which city goes under contract fastest in this price range?',
   `<p id="budget-guide">Enter any price range. Only sales from $10,000 through $5,000,000 count. Both endpoints are included. Enter the same price twice for an exact match.</p>
    ${range('p',...defaultBudget)}
    <div class="budget-presets">${presets.map(([label]) => `<button type="button">${label}</button>`).join('')}</div>
    <div id="budget-message" role="status"></div>`)
 const budgetInputs = [$('pa'),$('pz')]
 budgetInputs.forEach(input => {
   input.required = true
   input.setAttribute('aria-describedby','budget-guide budget-message')
 })
 document.querySelectorAll('.budget-presets button').forEach((button,i) => {
   button.onclick = () => {
     budgetInputs.forEach((input,j) => input.value = presets[i][j+1])
     update()
   }
 })
 section('q9','When did the most sales close?',
   control('town','City',cities,'Champaign, IL')+
   '<div hidden>'+control('year','Sale year',years,2025)+'</div>'+
   `<div role="group" aria-label="Sale year" class="sale-years">${years.map(y=>`<button type="button" value="${y}">${y}</button>`).join('')}</div>
    <p id="coverage" role="status"></p>`)
 const yearButtons = document.querySelectorAll('.sale-years button')
 yearButtons.forEach(b=>b.onclick=()=>{ $('year').value=b.value; update() })
 const defaultCampus = 'University of Illinois Urbana-Champaign'
 const minimums = Array.from({length:Math.max(...beds)+1},(_,i)=>i)
 section('q10','How close to campus can buyers live?',
   control('uni','Campus',campuses,defaultCampus)+
   control('budget','Maximum budget ($)',null,400000)+
   control('rooms','Minimum bedrooms',minimums,3)+
   `<p id="limit10">Enter any budget. Sales must be at or below your budget and between $10,000 and $5,000,000, inclusive.</p>
    <div class="budget-presets">${[200,300,400,500,750].map(k=>`<button type="button" value="${k*1000}">$${k}K</button>`).join('')}
    <button type="button" id="reset10">Reset search</button></div>
    <div id="error10" role="status"></div>`)
 const budgetField = $('budget')
 budgetField.required=true
 budgetField.setAttribute('aria-describedby','limit10 error10')
 document.querySelectorAll('#q10 button').forEach(button=>button.onclick=()=>{
   if(button.id==='reset10'){
     $('uni').value=defaultCampus
     $('rooms').value=3
   }
   budgetField.value=button.value || 400000
   update()
 })
 const empty='No matching sales. Try a wider selection.'
 function bedroomPrices() {
   const count = n('beds')
   const matches = valid.filter(r => r.b === count)
   const rows = sort(city(matches, sales => med(sales)), 1)
   const eligible = rows.filter(x => x.n)
   const cityCount = eligible.length + (eligible.length === 1 ? ' city' : ' cities')
   const salesCount = k => num(k) + (k === 1 ? ' sale' : ' sales')
   $('bed-feedback').textContent = num(matches.length) + ' qualifying ' +
     (matches.length === 1 ? 'sale' : 'sales') + ' across ' + cityCount
   if (!matches.length) return show(7, empty, '')

   const [first, second] = eligible
   const leaders = eligible.filter(x => x.v === first.v)
   const names = new Intl.ListFormat('en-US').format(leaders.map(x => x.name))
   let result
   if (eligible.length === 1) {
     result = first.n === 1
       ? `${first.name} recorded the only qualifying ${count}-bedroom sale at ${usd(first.v)}. This result represents a single transaction.`
       : `${first.name} was the only city with qualifying ${count}-bedroom sales. Its median was ${usd(first.v)} across ${salesCount(first.n)}.`
   } else if (leaders.length > 1) {
     result = `${names} tied for the lowest ${count}-bedroom median at ${usd(first.v)}.`
   } else {
     const discount = (100 * (second.v - first.v) / second.v).toFixed(1)
     result = `Across ${num(matches.length)} qualifying ${count}-bedroom sales in ${cityCount}, ${first.name} recorded the lowest median sale price at ${usd(first.v)}, based on ${salesCount(first.n)}. Its median was approximately ${discount}% lower than the next lowest median of ${usd(second.v)} in ${second.name}.`
   }
   const small = rows.some(x => x.n > 0 && x.n < 5)
   const maxPrice = eligible.at(-1).v
   show(7, result, `<dl class="price-summary">
     <div><dt>${eligible.length === 1 ? 'Median sale price' : 'Lowest median price'}</dt><dd>${usd(first.v)}</dd></div>
     <div><dt>${leaders.length > 1 ? 'Cities tied for lowest' : 'Sales in ' + first.name}</dt><dd>${leaders.length > 1 ? leaders.length : num(first.n)}</dd></div>
     <div><dt>Cities with matches</dt><dd>${eligible.length} of ${cities.length}</dd></div>
   </dl>
   <figure>
     <figcaption>Median sale price by city (USD) · Exactly ${count} ${count === 1 ? 'bedroom' : 'bedrooms'}</figcaption>
     ${small ? '<p class="sample-note">Small sample means fewer than five sales. These medians can vary widely with a single sale.</p>' : ''}
     ${rows.map(x => `<div class="timing-grid timing-row ${x.v === first.v ? 'bed-low' : ''}">
       <div><b>${x.name}</b><div class="timing-count">${salesCount(x.n)}${x.n > 0 && x.n < 5 ? ' · <span class="sample-flag">Small sample</span>' : ''}</div></div>
       ${x.n ? `<div class="timing-track" aria-hidden="true"><div style="width:${100*x.v/maxPrice}%"></div></div><b>${usd(x.v)}</b>` : '<span class="bed-none">No matching sales</span>'}
     </div>`).join('')}
   </figure>`)
 }
 function contractTimes() {
   const [min,max] = budgetInputs.map(input => input.valueAsNumber)
   const reversed = min > max
   const invalid = budgetInputs.find(input => !input.validity.valid)
   budgetInputs.forEach(input => input.setAttribute('aria-invalid', String(!input.validity.valid || (!invalid && reversed))))
   const message = $('budget-message')
   if (invalid || reversed) {
     message.textContent = !invalid ? 'The minimum price cannot exceed the maximum price.'
       : !invalid.value ? 'Enter both a minimum and a maximum price.'
       : 'Enter prices of $0 or more.'
     $('q8body').replaceChildren()
     return
   }
   const matches = complete.filter(r => r.price >= min && r.price <= max)
   if (!matches.length) {
     message.textContent = '0 qualifying sales. Try a range that includes sales from $10,000 through $5,000,000 with complete dates.'
     $('q8body').replaceChildren()
     return
   }
   message.textContent = ''
   const rows = sort(city(matches, sales => med(sales,'dom')),1)
   const eligible = rows.filter(x => x.n)
   const best = eligible[0].v
   const leaders = eligible.filter(x => x.v === best)
   const list = new Intl.ListFormat('en-US')
   const names = list.format(leaders.map(x => x.name))
   const salesLabel = k => num(k) + (k === 1 ? ' sale' : ' sales')
   const duration = d => d === 1 ? '1 day' : days(d)
   const dollars = v => '$' + v.toLocaleString('en-US',{maximumFractionDigits:10})
   const scope = min === max ? 'at ' + dollars(min) : 'from ' + dollars(Math.max(min,10000)) + ' to ' + dollars(Math.min(max,5000000))
   let result
   if (eligible.length === 1) {
     result = `${names} was the only city with qualifying sales ${scope}. Its median time to contract was ${duration(best)}, based on ${salesLabel(matches.length)}.`
   } else {
     const tied = leaders.length > 1
     const basis = tied ? list.format(leaders.map(x => salesLabel(x.n))) + ', respectively' : salesLabel(leaders[0].n)
     result = `Across ${num(matches.length)} qualifying sales in ${eligible.length} cities ${scope}, ${names} ${tied ? 'tied for' : 'recorded'} the fastest median time to contract at ${duration(best)}. ${tied ? 'These medians were' : 'This median was'} based on ${basis}.`
   }
   const scale = Math.max(1,eligible.at(-1).v)
   show(8,result,`<dl class="price-summary">
     <div><dt>Fastest median</dt><dd>${duration(best)}</dd></div>
     <div><dt>${leaders.length > 1 ? 'Cities tied for fastest' : 'Fastest city'}</dt><dd>${leaders.length > 1 ? leaders.length : names}</dd></div>
     <div><dt>Qualifying sales</dt><dd>${num(matches.length)}</dd></div>
   </dl>
   <figure>
     <figcaption>Median days from listing to contract · Sales ${scope}</figcaption>
     ${eligible.some(x=>x.n<5) ? '<p class="sample-note">Small sample means fewer than five sales. A single transaction can strongly affect the median.</p>' : ''}
     ${rows.map(x => `<div class="timing-grid timing-row ${x.v === best ? 'fastest' : ''}">
       <div><b>${x.name}</b><div class="timing-count">${salesLabel(x.n)}${x.v === best ? ' · Fastest' : ''}${x.n && x.n < 5 ? ' · <span class="sample-flag">Small sample</span>' : ''}</div></div>
       ${x.n ? `<div class="timing-track" aria-hidden="true"><div style="width:${100*x.v/scale}%"></div></div><b>${duration(x.v)}</b>` : '<span class="bed-none">No matching sales</span>'}
     </div>`).join('')}
     <p class="timing-note">Only sales with both listing and contract dates count. Zero days means a same-day contract.</p>
   </figure>`)
 }
 const dates = all.map(r=>r.date).filter(Boolean).sort()
 const first = dates[0], last = dates.at(-1)
 const months = 'January February March April May June July August September October November December'.split(' ')
 function monthlySales(){
   const town = val('town'), year = val('year')
   yearButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.value===year)))
   const start = first.startsWith(year) ? first : year+'-01-01'
   const end = last.startsWith(year) ? last : year+'-12-31'
   const partial = !start.endsWith('01-01') || !end.endsWith('12-31')
   const label = d=>months[+d.slice(5,7)-1]+' '+Number(d.slice(8))
   $('coverage').textContent = partial
     ? 'Partial year · '+label(start)+' through '+label(end)+', '+year+'. March is incomplete. A dash marks months outside the dataset.'
     : 'Full year · January through December '+year
   const sales = all.filter(r=>r.city===town && r.y===year)
   const counts = months.map((name,i)=>{
     const month = i+1
     const covered = month>=+start.slice(5,7) && month<=+end.slice(5,7)
     return {name,v:covered ? sales.filter(r=>r.month===month).length : null}
   })
   const values = counts.map(x=>x.v).filter(v=>v!==null)
   const high = Math.max(...values), low = Math.min(...values)
   const names = n=>counts.filter(x=>x.v===n).map(x=>x.name)
   const peaks = names(high), lows = names(low)
   const list = a=>new Intl.ListFormat('en-US').format(a)
   const each = peaks.length>1
   const share = (100*high/sales.length).toFixed(1)+'%'
   const units = n=>n===1?'1 sale':num(n)+' sales'
   let answer = town+' recorded '+num(sales.length)+' home sales '+(partial?'during the covered portion of ':'in ')+year+'. '
   answer += list(peaks)+(each?' tied for the lead with ':' led with ')+units(high)+(each?' each':'')+', accounting for '+share+' of the recorded total'+(each?' per month':'')+'.'
   if(!partial && high>low) answer += ' That was '+units(high-low)+' more than '+list(lows)+', which recorded '+units(low)+(lows.length>1?' each':'')+'.'
   show(9,answer,`<dl class="price-summary">
     <div><dt>Total sales</dt><dd>${num(sales.length)}</dd></div>
     <div><dt>Peak month${each?'s':''}</dt><dd>${each?peaks.map(m=>m.slice(0,3)).join(', '):peaks[0]}</dd></div>
     <div><dt>Peak share${each?' per month':''}</dt><dd>${share}</dd></div>
   </dl>
   <figure>
     <figcaption>Home sales by month · ${town} · ${year}</figcaption>
     <div class="monthly">${counts.map(({name,v})=>`
       <div class="${v===high?'peak':''}">
         <b>${v??'—'}</b><i style="height:${100*v/high}%"></i>
         <span title="${name}">${name.slice(0,3)}</span>
       </div>`).join('')}</div>
     <p class="timing-note">The highlight marks the busiest ${each?'months':'month'}. Counts include all sale prices and use the closing date.</p>
   </figure>`)
 }
 function scenarios(){
 bedroomPrices()
 contractTimes()
 monthlySales()
 campusDistance()
 }
 function campusDistance(){
   const budget=budgetField.valueAsNumber, rooms=n('rooms'), campus=val('uni')
   const invalid=!budgetField.validity.valid
   budgetField.setAttribute('aria-invalid',String(invalid))
   $('error10').textContent=invalid?'Enter a maximum budget of $0 or more.':''
   if(invalid){
     $('q10body').replaceChildren()
     return
   }
   const sales=valid.filter(r=>r.u===campus && r.b>=rooms && r.price<=budget)
   const total=sales.length
   if(!total){
     show(10,'No sales match these criteria. With 0 qualifying sales, there is no median distance. Try a higher budget or fewer bedrooms.','')
     return
   }
   const distance=Number(med(sales,'m').toFixed(3))
   const nearby=sales.filter(r=>r.m<=2).length
   const share=(100*nearby/total).toFixed(1)+'%'
   const amount=budget.toLocaleString('en-US',{maximumFractionDigits:10})
   const bedroomText=rooms?`at least ${rooms} bedroom${rooms===1?'':'s'}`:'no bedroom minimum'
   const answer=`With a budget of up to $${amount} and ${bedroomText}, ${num(total)} home ${total===1?'sale':'sales'} near ${campus.startsWith('University of ')?'the ':''}${campus} met the selected criteria. The median distance to campus was ${distance} ${distance===1?'mile':'miles'}. Homes within two miles of campus accounted for ${num(nearby)} of the ${num(total)} qualifying ${total===1?'sale':'sales'} (${share}).`
   const bins=Array(16).fill(0)
   for(const sale of sales) bins[Math.floor(sale.m)]++
   const peak=Math.max(...bins)
   show(10,answer,`<dl class="price-summary">
     <div><dt>Median distance</dt><dd>${distance} mi</dd></div>
     <div><dt>Qualifying sales</dt><dd>${num(total)}</dd></div>
     <div><dt>Within 2 miles</dt><dd>${share}</dd></div>
   </dl>
   <figure>
     <figcaption>Home sales by distance to campus · Straight-line miles</figcaption>
     <div class="distance-chart" style="--position:${100*distance/bins.length}%;--offset:${-100*distance/bins.length}%">
       ${bins.map((count,i)=>`<div class="mile" style="--size:${100*count/peak}%">
         <span>${i}–${i+1}</span><i></i><b>${num(count)}</b></div>`).join('')}
       <div class="median-line"><strong>Median ${distance} mi</strong></div>
     </div>
     <p class="timing-note">Each bar includes its lower limit and excludes its upper limit. A home exactly 2 miles away falls in the 2–3 mile bar and counts toward the two-mile share.</p>
   </figure>`)
 }
 const defaults={place:'All cities',when:'All years',bed:'Any',base:'Any',fa:10000,fz:5000000,near:0,far:15.1}
 section('explore','Explore the market',`
   <p>Compare home sales across college towns. These filters apply only to the explorer.</p>
   <div class="market-panel">
    <fieldset><legend>Location and timing</legend>
      ${control('place','City',[defaults.place,...cities],defaults.place)}
      ${control('when','Sale year',[defaults.when,...years],defaults.when)}
    </fieldset>
    <fieldset><legend>Home features</legend>
      ${control('bed','Exact bedrooms',['Any',...beds],'Any')}
      ${control('base','Basement',['Any','Yes','No','Unknown'],'Any')}
    </fieldset>
    <fieldset><legend>Sale price</legend>${range('f',defaults.fa,defaults.fz)}
      <div id="priceHelp">From $10,000 to $5,000,000, inclusive.</div>
    </fieldset>
    <fieldset><legend>Distance to campus</legend>
      ${control('near','Minimum miles',null,defaults.near)}${control('far','Maximum miles',null,defaults.far)}
      <div id="distanceTrack">
        ${['near','far'].map((k,i)=>`<input type="range" min="0" max="${defaults.far}" step="any" id="${k}Slider" aria-label="${i?'Maximum':'Minimum'} miles slider" aria-describedby="mileHelp">`).join('')}
      </div>
      <div id="mileHelp">0 to 15.1 straight-line miles. Both limits count.</div>
      <div id="milePresets">${[1,2,5,defaults.far].map(v=>`<button type="button" value="${v}">${v===defaults.far?'Any distance':'Within '+v+(v===1?' mile':' miles')}</button>`).join('')}</div>
    </fieldset>
    <div class="market-actions"><button id="reset">Reset explorer</button><button id="share">Copy filter link</button></div>
   </div>
   <div id="activeFilters"></div>
   <p class="answer" id="marketStatus" role="status"></p>
   <div id="marketMetrics"></div>`)
 const bounds=[['fa','fz','priceHelp','price'],['near','far','mileHelp','distance']]
 for(const [lo,hi,help] of bounds){
   for(const id of [lo,hi]){
     Object.assign($(id),{min:defaults[lo],max:defaults[hi],required:true})
     $(id).setAttribute('aria-describedby',help+' marketStatus')
   }
 }
 function checkFilters(){
   const errors=[]
   for(const [lo,hi,help,label] of bounds){
     const invalid=[lo,hi].filter(id=>!$(id).validity.valid)
     const reversed=!invalid.length && n(lo)>n(hi)
     for(const id of [lo,hi]) $(id).setAttribute('aria-invalid',String(reversed||invalid.includes(id)))
     if(invalid.length && lo==='near') errors.push(invalid.some(id=>!val(id))?'Enter both distance limits.':'Distance must be between 0 and 15.1 miles.')
     else if(invalid.length) errors.push('Enter both '+label+' limits. '+$(help).textContent)
     if(reversed) errors.push('Minimum '+label+' cannot exceed maximum '+label+'.')
   }
   const tags=$('activeFilters')
   tags.replaceChildren()
   const labels={place:val('place'),when:val('when'),bed:val('bed')+(n('bed')===1?' bedroom':' bedrooms'),base:'Basement · '+val('base'),
     fa:'From $'+num(n('fa')),fz:'Up to $'+num(n('fz')),near:'From '+val('near')+' mi',far:'Up to '+val('far')+' mi'}
   for(const [id,label] of Object.entries(labels)){
     if(val(id)===String(defaults[id]) || !$(id).validity.valid) continue
     const button=document.createElement('button')
     button.textContent=label+' ×'
     button.setAttribute('aria-label','Remove '+label)
     button.onclick=()=>{ $(id).value=defaults[id];update({target:$(id)});$(id).focus({preventScroll:true}) }
     tags.append(button)
   }
   $('share').disabled=!!errors.length
   $('marketStatus').textContent=errors.join(' ')
   $('marketMetrics').replaceChildren()
   return !errors.length
 }
 function marketSummary(sales){
   const count=sales.length
   if(!count){
     $('marketStatus').textContent='No sales match these filters. Remove a filter or widen the price or distance range.'
     return
   }
   const price=usd(med(sales)), timing=med(sales,'dom')
   const dated=sales.filter(r=>r.dom!==null).length
   $('marketStatus').textContent=`Showing ${num(count)} qualifying ${count===1?'sale':'sales'} with a median sale price of ${price}.`
   $('marketMetrics').innerHTML=`<dl class="price-summary">
     <div><dt>Qualifying sales</dt><dd>${num(count)}</dd></div>
     <div><dt>Median sale price</dt><dd>${price}</dd></div>
     <div><dt>Median days on market</dt><dd>${timing===null?'—':timing===1?'1 day':days(timing)}</dd></div>
     <div><dt>Median campus distance</dt><dd>${num(med(sales,'m'))} mi</dd></div>
   </dl><p class="timing-note">${dated?'Days on market uses '+num(dated)+(dated===1?' sale':' sales')+' with both listing and contract dates.':'No matching sales have both listing and contract dates.'}</p>`
 }
 section('compare','Compare two cities',control('left','First city',cities,'Champaign, IL')+control('right','Second city',cities,'Urbana, IL'))
 function compare(){
 $('comparebody').innerHTML='<p>All valid prices, independent of explorer filters.</p><div class="pair">'+['left','right'].map(k=>{let r=prices.find(x=>x.name===val(k));return '<figure>'+r.name+'<h3>'+usd(r.v)+'</h3>Median price<br>'+num(r.n)+' sales</figure>'}).join('')+'</div>'
 }
 // Keep the map mounted so filters and table sorting preserve its viewport.
 $('explorebody').insertAdjacentHTML('beforebegin',`
   <figure id="atlas">
     <figcaption>Explore by city</figcaption>
     <p>Choose a pin or city to filter. Select it again to clear. Numbers group nearby cities. Select a group to zoom in.</p>
     <div class="atlas-grid">
       <div>
         <div class="map-tools">
           <button id="zoomOut" aria-label="Zoom out">−</button>
           <button id="zoomIn" aria-label="Zoom in">+</button>
           <button id="homeMap">Fit map</button>
           <button id="clearCity">All cities</button>
         </div>
         <div id="viewport" tabindex="0" aria-label="City map. Drag or use arrow keys to pan when zoomed.">
           ${map}<div id="markers"></div><div id="mapTip" hidden></div>
         </div>
         <div id="cityInfo" role="status"></div>
       </div>
       <div class="directory">
         <div><strong>City</strong><strong>Sales</strong><strong>Median price</strong></div>
         <div id="cityList"></div>
       </div>
     </div>
     <p class="timing-note">The directory applies all filters except city so you can compare locations. A dash means no matching sales.</p>
   </figure>`)
 const viewport=$('viewport'), land=viewport.querySelector('svg')
 land.setAttribute('aria-hidden','true')
 // Use the same projection as scripts/map.py without rounding nearby cities together.
 const points=cities.map((name,i)=>{
   const records=all.filter(r=>r.city===name)
   return {name,i,x:(med(records,'lon')+126)*14,y:(51-med(records,'lat'))*19}
 })
 let scale=1,cx=425,cy=262.5,selected=null,drag=null
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
 const unit=()=>Math.min(viewport.clientWidth/850,viewport.clientHeight/525)
 function describeCity(p){
   return p.name+' · '+num(p.n)+(p.n===1?' sale':' sales')+(p.n?' · '+usd(p.price)+' median':'')
 }
 function info(p=selected){
   $('cityInfo').textContent=p?describeCity(p):'Select a city to see its sales and median price.'
 }
 function selectCity(p){
   $('place').value=p===selected?defaults.place:p.name
   update({target:$('place')})
 }
 $('clearCity').onclick=()=>selectCity(selected)
 for(const p of points){
   const b=document.createElement('button')
   b.onclick=()=>selectCity(p)
   $('cityList').append(b)
   p.button=b
 }
 function drawMap(){
   const w=viewport.clientWidth,h=viewport.clientHeight,s=unit()*scale
   if(!s)return
   const dx=Math.max(0,425-w/(2*s)),dy=Math.max(0,262.5-h/(2*s))
   cx=clamp(cx,425-dx,425+dx)
   cy=clamp(cy,262.5-dy,262.5+dy)
   land.setAttribute('viewBox',[cx-w/(2*s),cy-h/(2*s),w/s,h/s].join(' '))
   $('zoomOut').disabled=scale===1
   $('zoomIn').disabled=scale>=2048
   viewport.classList.toggle('zoomed',scale>1)
   // Merge the closest pair until every visible target has room.
   const groups=points.map(p=>({x:p.x,y:p.y,members:[p]}))
   while(true){
     let nearest=44,pair
     groups.forEach((a,i)=>groups.slice(i+1).forEach((b,j)=>{
       const gap=s*Math.hypot(a.x-b.x,a.y-b.y)
       if(gap<nearest){ nearest=gap;pair=[i,i+j+1] }
     }))
     if(!pair)break
     const [i,j]=pair, members=groups[i].members.concat(groups[j].members)
     groups[i]={members,x:sum(values(members,'x'))/members.length,y:sum(values(members,'y'))/members.length}
     groups.splice(j,1)
   }
   $('mapTip').hidden=true
   $('markers').replaceChildren()
   for(const {x,y,members} of groups){
     const left=w/2+(x-cx)*s,top=h/2+(y-cy)*s
     if(left<0||left>w||top<0||top>h)continue
     const p=members[0],cluster=members.length>1,b=document.createElement('button')
     b.className=cluster?'cluster':'city-pin'
     b.style.left=clamp(left,21,w-21)+'px'
     b.style.top=clamp(top,21,h-21)+'px'
     b.classList.toggle('current',members.includes(selected))
     const label=cluster?'Zoom to '+members.map(m=>m.name).join(' · '):describeCity(p)
     b.setAttribute('aria-label',label)
     b.innerHTML=cluster?`<span>${members.length}</span>`:'<span></span>'
     if(!cluster)b.setAttribute('aria-pressed',String(p===selected))
     b.onmouseenter=b.onfocus=()=>{
       const tip=$('mapTip')
       tip.textContent=cluster?members.length+' cities · Zoom in':label
       tip.hidden=false
       tip.style.left=clamp(left-tip.offsetWidth/2,5,w-tip.offsetWidth-5)+'px'
       tip.style.top=(top>h/2?top-tip.offsetHeight-24:top+24)+'px'
     }
     b.onmouseleave=b.onblur=()=>{ $('mapTip').hidden=true }
     b.onclick=()=>{
       if(cluster){
         const spread=Math.max(...members.map(m=>Math.hypot(m.x-x,m.y-y)))
         zoom(Math.max(scale*2,Math.min(w,h)*.38/(spread*unit())),x,y)
         viewport.focus({preventScroll:true})
       }else{
         selectCity(p)
         $('markers').querySelector('.current')?.focus({preventScroll:true})
       }
     }
     $('markers').append(b)
   }
   info()
 }
 function zoom(next,x=cx,y=cy){
   scale=clamp(next,1,2048);cx=x;cy=y;drawMap()
 }
 $('zoomIn').onclick=()=>zoom(scale*2)
 $('zoomOut').onclick=()=>zoom(scale/2)
 $('homeMap').onclick=()=>zoom(1)
 viewport.onpointerdown=e=>{
   if(scale===1||e.target.closest('button'))return
   drag={x:e.clientX,y:e.clientY,cx,cy}
   viewport.setPointerCapture(e.pointerId)
 }
 viewport.onlostpointercapture=()=>{drag=null}
 viewport.onpointermove=e=>{
   if(!drag)return
   const s=unit()*scale
   zoom(scale,drag.cx-(e.clientX-drag.x)/s,drag.cy-(e.clientY-drag.y)/s)
 }
 viewport.onkeydown=e=>{
   const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
   if(e.key==='Escape') $('mapTip').hidden=true
   if(!dir||scale===1)return
   e.preventDefault()
   viewport.focus({preventScroll:true})
   zoom(scale,cx+dir[0]*70/(unit()*scale),cy+dir[1]*70/(unit()*scale))
 }
 new ResizeObserver(drawMap).observe(viewport)
 function refreshMap(pool){
   $('atlas').hidden=false
   const previous=selected
   selected=points.find(p=>p.name===val('place'))
   $('clearCity').disabled=!selected
   for(const p of points){
     const matches=pool.filter(r=>r.city===p.name)
     p.n=matches.length;p.price=med(matches)
     p.button.setAttribute('aria-pressed',String(p===selected))
     p.button.innerHTML=`<span>${p.name}</span><span>${num(p.n)}</span><span>${p.n?usd(p.price):'—'}</span>`
   }
   if(selected && previous!==selected){
     const b=selected.button,list=$('cityList')
     list.scrollTop=Math.max(0,b.offsetTop-2*b.offsetHeight)
     if(scale>1){cx=selected.x;cy=selected.y}
   }
   if(!selected && previous){scale=1;$('cityList').scrollTop=0}
   drawMap()
 }
 let key='n',direction=-1
 function explore(){
 if(!checkFilters()){
   $('atlas').hidden=true
   $('explorebody').replaceChildren()
   return
 }
 const pool=valid.filter(r=>(val('when')==='All years'||r.y===val('when'))&&(val('bed')==='Any'||r.b===n('bed'))&&(val('base')==='Any'||r.h===val('base'))&&r.price>=n('fa')&&r.price<=n('fz')&&r.m>=n('near')&&r.m<=n('far'))
 refreshMap(pool)
 const a=selected?pool.filter(r=>r.city===selected.name):pool
 const rows=city(a,b=>med(b)).filter(x=>x.n).sort((x,y)=>direction*(key==='name'?x.name.localeCompare(y.name):x[key]-y[key]))
 marketSummary(a)
 $('explorebody').innerHTML=(a.length?chart(rows,'Median price · USD',usd)+'<table><thead><tr>'+Object.entries({name:'City',n:'Sales',v:'Median'}).map(([k,t])=>'<th><button data-key="'+k+'">'+t+(key===k?direction===1?' ↑':' ↓':' ↕')+'</button></th>').join('')+'</tr></thead><tbody>'+rows.map(x=>'<tr><td>'+x.name+'</td><td>'+num(x.n)+'</td><td>'+usd(x.v)+'</td></tr>').join('')+'</tbody></table>':'')
 document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{direction=b.dataset.key===key?-direction:1;key=b.dataset.key;explore()})
 }
 const track=$('distanceTrack')
 const presetsMiles=document.querySelectorAll('#milePresets button')
 for(const button of presetsMiles) button.onclick=()=>{
   $('near').value=0
   $('far').value=button.value
   update({target:button})
 }
 function setMiles(key,value){
   const other=key==='near'?'far':'near'
   if($(other).validity.valid){
     value=key==='near'?Math.min(value,n(other)):Math.max(value,n(other))
   }
   $(key).value=clamp(value,0,defaults.far)
   update({target:$(key)})
 }
 // Pick the nearest handle. When they coincide, drag direction selects the endpoint.
 let moving=null
 function pointerMiles(e){
   const rect=track.getBoundingClientRect()
   return clamp((e.clientX-rect.left-12)/(rect.width-24),0,1)*defaults.far
 }
 function moveHandle(e){
   if(!track.hasPointerCapture(e.pointerId))return
   const v=pointerMiles(e)
   if(!moving){
     if(Math.abs(e.clientX-startX)<2)return
     moving=e.clientX<startX?'near':'far'
     $(moving+'Slider').focus({preventScroll:true})
   }
   setMiles(moving,Math.round(v*10)/10)
 }
 let startX
 track.onpointerdown=e=>{
   if(!e.isPrimary || e.button!==0)return
   e.preventDefault()
   track.setPointerCapture(e.pointerId)
   startX=e.clientX
   const v=pointerMiles(e),lo=n('nearSlider'),hi=n('farSlider')
   const gap=Math.abs(v-lo)*((track.clientWidth-24)/defaults.far)
   moving=lo===hi && gap<12?null:Math.abs(v-lo)<Math.abs(v-hi)?'near':'far'
   if(moving){
     $(moving+'Slider').focus({preventScroll:true})
     if(Math.abs(v-n(moving+'Slider'))*(track.clientWidth-24)>12*defaults.far) moveHandle(e)
   }
 }
 track.onpointermove=moveHandle
 for(const key of ['near','far']){
   const slider=$(key+'Slider')
   slider.onkeydown=e=>{
     const delta={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key]
     if(!delta)return
     e.preventDefault()
     setMiles(key,Number((n(slider.id)+delta/10).toFixed(12)))
   }
 }
 function syncDistance(){
   for(const key of ['near','far']){
     const slider=$(key+'Slider')
     slider.value=val(key)||defaults[key]
     slider.setAttribute('aria-valuetext',slider.value+' miles')
     track.style.setProperty('--'+key,100*Number(slider.value)/defaults.far+'%')
   }
   track.classList.toggle('invalid',!$('near').validity.valid||!$('far').validity.valid||n('near')>n('far'))
   for(const button of presetsMiles){
     button.setAttribute('aria-pressed',String($('near').validity.valid && n('near')===0 && n('far')===Number(button.value)))
   }
 }
 function update(e){
 const id=e?.target.id
 if(id==='nearSlider'||id==='farSlider')return setMiles(id.slice(0,-6),n(id))
 syncDistance()
 const q=new URLSearchParams()
 document.querySelectorAll('select,input[type=number]').forEach(el=>q.set(el.id,el.value))
 try{history.replaceState(null,'','?'+q+location.hash)}catch{}
 if(!e || !e.target.closest('#explore')){scenarios();compare()}
 explore()
 }
 document.addEventListener('input',update)
 $('reset').onclick=()=>{scale=1;Object.entries(defaults).forEach(([k,v])=>$(k).value=v);update({target:$('reset')})}
 $('share').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);$('share').textContent='Copied';setTimeout(()=>$('share').textContent='Copy filter link',1800)}catch{prompt('Copy this link',location.href)}}
 update()
 const real=med(complete,'dom'),wrong=median(valid.map(r=>r.dom??0))
 const missingDates=valid.length-complete.length
 const sameDay=complete.filter(r=>r.dom===0).length
 section('insights','Insights')
 $('insights').querySelector('small').textContent='Part 2'
 $('insightsbody').innerHTML=`<h3>P1 · What a missing date costs</h3>
 <p>How long should a seller expect to wait for an offer that goes under contract? A small decision about blank dates changes the answer by ${real-wrong} days. Of the ${num(valid.length)} sales within the valid price range, ${num(missingDates)} (${(100*missingDates/valid.length).toFixed(1)}%) were missing a listing date, a contract date or both. If I assign those sales zero days on market, the median drops from ${real} days to ${wrong}. That would give a seller a much more optimistic timeline.</p>
 <table>
   <caption>How missing dates affect median days on market</caption>
   <thead><tr><th scope="col">Treatment of missing dates</th><th scope="col">Sales used</th><th scope="col">Median</th></tr></thead>
   <tbody>
     <tr><th scope="row">Assign zero days</th><td>${num(valid.length)}</td><td>${wrong} days</td></tr>
     <tr><th scope="row">Use only complete dates (Q5)</th><td>${num(complete.length)}</td><td>${real} days</td></tr>
   </tbody>
 </table>
 <p>I kept ${num(sameDay)} genuine same-day contracts because both dates confirmed that these homes went under contract on the day they were listed. A missing listing date tells a different story. A builder may have sold a house directly, leaving no public listing to start the clock. The data description sheet reports that recently built homes are more common among sales without a listing date. Excluding incomplete records therefore changes the mix of homes we measure. The resulting median describes sales with a recorded listing and contract. I would use it to plan a listed sale and be cautious about applying it to a new development sold directly by a builder.</p>
 <h3>P2 · Working with a coding agent</h3>
 <p>I prefer working with a coding agent because it makes my workflow easier to manage. I can focus on one question at a time while the agent handles the work of connecting the calculations to the website. Take the campus distance question. In a notebook, I could change the budget and bedroom count in a pandas filter and rerun the analysis. On the website, a visitor can change either value and immediately see an updated distance, sales count and chart. Having the agent connect those pieces saves me time.</p>
 <p>When I reviewed the dumbbell chart in Q2, I noticed that the legend showed the median as a hollow circle while the chart used a filled circle. I asked the agent to make the median markers hollow so readers could distinguish them from the mean. That experience reminded me to check how the chart communicates the numbers as carefully as I check the calculations.</p>
 <p>What I enjoy most is checking that the right data goes into each calculation. For example, the first two questions both compare prices across cities, but they need different inputs. Applying the first question’s price limit to the second would remove the unusually large Athens sale that helps explain the gap between the mean and median. That’s where a separate SQL query comes in handy. I can see which rows qualify and compare the result with what the website displays. Working with an agent gives me more time for that part of the process.</p>`
 section('methods','Data and methods')
 $('methodsbody').innerHTML=`<p>Each listing ID counts once, including sales sharing an address. City includes state. Campus area follows the university field. Map pins use each city’s median sale latitude and longitude. Nearby pins group together at wider zoom levels. State boundaries come from PublicaMundi’s US states GeoJSON.</p><p>Prices include $10,000 through $5,000,000. Q2 and the first Q3 ranking use all prices. Q9 includes every price with a sale date. Calendar periods use closing dates. The first and last years may have partial coverage. Q4 measures change relative to the 2024 median.</p><p>Days on market run from listing to contract. Missing dates exclude a sale from that metric only. Q6 divides total annual tax by total price for sales with tax strictly between zero and 10% of price. Missing basement information stays unknown. A dash means no eligible observations. Rankings use unrounded values. Filters include both endpoints.</p><p>College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Collected March 2026. <a href="https://github.com/uidfc-business-emerging-technologies/campustown-home-sales-starter/blob/main/docs/data_description_sheet.md">Read the data description sheet</a>.</p>`
}
start().catch(e=>{$('intro').textContent='Unable to load sales. Refresh in a current browser.';console.error(e)})
function theme(dark){
 document.body.classList.toggle('dark',dark)
 $('theme').textContent=dark?'Light mode':'Dark mode'
 try{localStorage.dark=dark}catch{}
}
$('theme').onclick=()=>theme(!document.body.classList.contains('dark'))
try{theme(localStorage.dark==='true')}catch{}
