import {memo} from "react"
import {boards,column,ladders,row,up,down,raised,type Game} from "@/lib/game/trap"
const X=(n:number)=>65+column(n)*90
const Y=(n:number)=>565-row(n)*116
const gold="#ffcb59"
const mint="#69ffe1"
const coral="#ff5373"
const Static=memo(function Scenery({stage}:{stage:number}){
return <>
<defs>
 <linearGradient id="night" x2="0" y2="1"><stop stopColor="#0c1130"/><stop offset=".6" stopColor="#21205b"/><stop offset="1" stopColor="#773467"/></linearGradient>
 <pattern id="brick" width="28" height="16" patternUnits="userSpaceOnUse"><path d="M0 0H28M0 8H28M7 0V8M21 8V16" stroke="#9384f6" opacity=".2"/></pattern>
 <pattern id="windows" width="15" height="23" patternUnits="userSpaceOnUse"><path d="M5 5h4v7H5z" fill="#6276d5" opacity=".26"/></pattern>
</defs>
<rect width="760" height="610" fill="url(#night)"/>
<circle cx="586" cy="72" r="54" fill="#9d9bff" opacity=".16"/>
<circle cx="586" cy="72" r="43" fill="#bdb7ff" opacity=".19"/>
{Array.from({length:84},(_,i)=><rect key={i} x={i*133.7%760} y={i*i*31%430} width={i%3+1} height={i%3+1} fill="#dbdfff" opacity=".5"/>)}
{Array.from({length:20},(_,i)=>{const h=90+(i*139%285);return <g key={i} transform={`translate(${i*41-14} ${610-h})`}><rect width="40" height={h} fill="#0e1232"/><rect width="40" height={h} fill="url(#windows)"/><path d="M12 0v-24h2V0" fill="#181c40"/><rect x="11" y="-26" width="4" height="4" fill={coral}/></g>})}
{ladders(stage).map(n=><g key={n} transform={`translate(${X(n)} ${Y(up(n))})`} stroke={gold} strokeWidth="5">
<path d="M-17 -9V116M17 -9V116"/>{Array.from({length:8},(_,i)=><path key={i} d={`M-17 ${i*15+6}h34`}/>)}</g>)}
{boards[stage].snakes.map(n=><g key={n} transform={`translate(${X(n)} ${Y(n)-8})`}>
<path d="M0 0C-80 49 74 66 0 116" fill="none" stroke="#941654" strokeWidth="17"/>
<path d="M0 0C-80 49 74 66 0 116" fill="none" stroke="#ff678a" strokeWidth="11" strokeDasharray="15 6"/>
<rect x="-20" y="-22" width="40" height="25" rx="9" fill={coral}/><path d="M-14 -15l10 3M14 -15l-10 3" stroke="#270927" strokeWidth="5"/><path d="M0 0v8l-5 5m5-5 5 5" stroke={coral} strokeWidth="3" fill="none"/></g>)}
{Array.from({length:40},(_,i)=>i+1).map(n=><g key={n} transform={`translate(${X(n)} ${Y(n)})`}>
<rect x="-44" width="88" height="34" rx="3" fill="#0b1130"/><rect x="-44" width="88" height="30" rx="3" fill="url(#brick)"/>
<path d="M-44 2H44" stroke={ladders(stage).includes(n)?gold:"#70d7ed"} strokeWidth="5"/>
<text y="24" fontSize="17" fontWeight="bold" fontFamily="monospace" fill="#dadffe" textAnchor="middle">{n}</text>
{[1,9,17,25,33].includes(n)&&<path d="M-15 0L0 -9 15 0" transform={`translate(0 -64) rotate(${row(n)%2?-90:90})`} fill="none" stroke={mint} strokeWidth="4"/>}
</g>)}
</>
})
export function Vault({game:g}:{game:Game}){
const b=boards[g.stage]
let x=65+g.x*90,y=565-g.r*116-g.height*116
if(g.ride){
 const {from,to,elapsed,kind}=g.ride
 const u=elapsed/.52,t=u*u*(3-2*u)
 x=X(from)+(X(to)-X(from))*t+(kind==="snake"?-22*Math.sin(2*Math.PI*t):0)
 y=Y(from)+(Y(to)-Y(from))*t
}
const stride=g.moving&&g.height===0?Math.sin(g.age*24)*6:0
return <svg className="trap-map" viewBox="0 0 760 610" role="img" aria-label="Five rows of numbered platforms. Gold ladders go up. Pink serpents drag you down.">
<Static stage={g.stage}/>
<g transform={`translate(695 101)`}><rect x="-28" y="-70" width="56" height="70" rx="7" fill={g.keys.length===2?mint:"#16182d"} stroke={g.keys.length===2?mint:coral} strokeWidth="4"/><text y="-40" textAnchor="middle" fontSize="17" fontWeight="bold" fill={g.keys.length===2?"#092438":"#fff"}>EXIT</text><circle cx="16" cy="-20" r="4" fill={gold}/></g>
{b.keys.filter(n=>!g.keys.includes(n)).map(n=><g key={n} stroke={gold} strokeWidth="6" fill="none" transform={`translate(${X(n)} ${Y(n)-44+4*Math.sin(g.age*4)}) rotate(-30)`}><circle cx="-12" r="10"/><path d="M-3 0H23v10M13 0v7"/></g>)}
{[...b.spikes,...b.pistons].map(n=><g key={n} transform={`translate(${X(n)} ${Y(n)})`}><path d="M-30 0l10 -26 10 26 10 -26 10 26 10 -26 10 26Z" fill={coral} stroke="#ffafbd" strokeWidth="2" transform={raised(n,g.age)||b.spikes.includes(n)?"":"scale(1 .12)"}/>{b.pistons.includes(n)&&<circle cx="28" cy="16" r="5" fill={coral}/>}</g>)}
{b.fragile.map(n=><g key={n} transform={`translate(${X(n)} ${Y(n)})`}>
<path d="M-21 0l10 10 -7 6 14 13 M21 0l-9 8 8 5" stroke={g.seen.includes(n)?coral:"#8796c0"} strokeWidth="4" fill="none"/>
{g.ride?.from===n&&<rect x="-43" width="86" height="34" fill="#070b1c"/>}</g>)}
<path transform={`translate(${X(g.flag)-37} ${Y(g.flag)})`} d="M0 0V-60h23l-7 9 7 9H0" stroke={mint} fill={mint} strokeWidth="3"/>
<g opacity={g.ride?.kind==="hit" ? .4 : 1} transform={`translate(${x} ${y}) scale(${g.face} 1)`}>
<path d="M-9 -25l-27 -4 7 8 -8 6 29 -4" fill="#fc7357"/>
<rect x="-14" y="-29" width="28" height="19" rx="5" fill="#3386ae" stroke="#07162f" strokeWidth="3"/>
{[-1,1].map(i=><rect key={i} x={i*(8+stride)-6} y="-12" width="14" height="12" rx="3" fill={mint} stroke="#111b39" strokeWidth="2"/>)}
<rect x="-19" y="-57" width="39" height="32" rx="9" fill={mint} stroke="#091931" strokeWidth="3"/>
<rect x="-10" y="-50" width="30" height="18" rx="6" fill="#08142a"/>
<path d="M0 -46v9M12 -46v9" stroke="#ebffff" strokeWidth="4"/>
</g></svg>
}