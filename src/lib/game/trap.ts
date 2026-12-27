// Board coordinates are in tiles. Odd rows run right to left.
export const boards=[
 {name:"Switchback",keys:[11,27],ladders:[3,20],spikes:[5,22,36],snakes:[13,30],fragile:[19,38],pistons:[7,15,34]},
 {name:"False summit",keys:[14,21],ladders:[6,12,20],spikes:[3,10,28,38],snakes:[19,35],fragile:[5,26,31],pistons:[15,22,30,37]},
 {name:"Last laugh",keys:[7,29],ladders:[4,9,17,26],spikes:[6,14,20,31,36],snakes:[12,22,34],fragile:[3,15,27,38],pistons:[11,19,23,30]}
]
export const row=(n:number)=>Math.floor((n-1)/8)
export function column(n:number){const i=(n-1)%8;return row(n)%2?7-i:i}
export function tile(r:number,x:number){return 8*r+1+(r%2?7-Math.round(x):Math.round(x))}
export const up=(n:number)=>tile(row(n)+1,column(n))
export const down=(n:number)=>tile(row(n)-1,column(n))
export const ladders=(stage:number)=>[8,16,24,32,...boards[stage].ladders]
export const raised=(n:number,time:number)=>(time+n*.17)%2.4<1
export type Ride={from:number,to:number,kind:"ladder"|"snake"|"drop"|"hit",elapsed:number}
export type Save={flag:number,keys:number[],deaths:number,seen:number[],won:boolean}
export function fresh():Save{return {flag:1,keys:[],deaths:0,seen:[],won:false}}
export function spawn(stage:number,save=fresh()){
 const n=save.won?40:save.flag
 return {...save,stage,r:row(n),x:column(n),height:0,velocity:0,face:row(n)%2?-1:1,age:0,
 ride:null as Ride|null,warning:0,message:save.won?"Exit reached!":"Find both keys and reach door 40.",moving:false}
}
export type Game=ReturnType<typeof spawn>
export type Input={dir:number,jump:boolean,climb:number}
export function progress(g:Game):Save{
 return {flag:g.flag,keys:g.keys,deaths:g.deaths,seen:g.seen,won:g.won}
}
export function travel(g:Game,to:number,kind:Ride["kind"],message:string){
 const from=tile(g.r,g.x)
 g.ride={from,to,kind,elapsed:0};g.message=message;g.moving=false
 g.height=0;g.velocity=0;g.warning=0
 if(kind!=="ladder")g.deaths++
}
// Fixed 1/120 second steps keep collisions identical across refresh rates.
export const dt=1/120
export function step(g:Game,input:Input){
 if(g.won)return
 g.age+=dt
 const b=boards[g.stage]
 if(g.ride){
 const ride=g.ride
 ride.elapsed+=dt
 if(ride.elapsed>=.52){
 g.x=column(ride.to);g.r=row(ride.to);g.ride=null
 if(ride.kind==="ladder"&&ride.to>ride.from&&ride.to>g.flag){
 g.flag=ride.to;g.message="Checkpoint saved · "+g.flag
 }
 }
 return
 }
 const here=tile(g.r,g.x)
 if(input.climb&&g.height===0){
 const ladder=ladders(g.stage).find(n=>input.climb>0?n===here:up(n)===here)
 if(ladder!==undefined){travel(g,input.climb>0?up(ladder):ladder,"ladder",input.climb>0?"Climbing…":"Going down…");return}
 g.message="Stand on a ladder to climb."
 }
 if(input.jump&&g.height===0)g.velocity=3.6
 g.height=Math.max(0,g.height+g.velocity*dt)
 g.velocity=g.height>0?g.velocity-12*dt:0
 g.moving=input.dir!==0
 if(input.dir)g.face=input.dir
 g.x=Math.max(0,Math.min(7,g.x+input.dir*dt*3.65))
 const n=tile(g.r,g.x)
 const distance=Math.abs(g.x-column(n))
 if(g.height>0||!b.fragile.includes(n))g.warning=0
 if(b.fragile.includes(n)&&g.height===0){
 g.warning+=dt
 if(!g.seen.includes(n))g.seen=[...g.seen,n]
 if(g.warning>.19){travel(g,g.r?down(n):g.flag,g.r?"drop":"hit","Floor collapsed! Jump over the cracks.");return}
 }
 if(distance>.32)return
 if(b.keys.includes(n)&&!g.keys.includes(n)){
 g.keys=[...g.keys,n];g.message=g.keys.length===2?"Both keys found. Head for door 40.":"Key collected! One more to go."
 }
 if(n===40&&g.height===0){
 g.won=g.keys.length===2
 g.message=g.won?"You escaped!":"Locked. Climb down to collect the missing keys."
 }
 if(b.snakes.includes(n)&&g.height===0){travel(g,down(n),"snake","Caught! The serpent dragged you down.");return}
 if(g.height<.22&&(b.spikes.includes(n)||(b.pistons.includes(n)&&raised(n,g.age)))){
 travel(g,g.flag,"hit","Spiked! Back to your checkpoint.")
 }
}