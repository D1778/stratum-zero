import {it,expect} from "vitest"
import {boards,spawn,step,up,ladders,column,row,tile,down,progress,type Game} from "../../src/lib/game/trap"
function run(g:Game,ticks:number,dir=0,jump=false,climb=0){
 for(let i=0;i<ticks;i++)step(g,{dir,jump:i===0&&jump,climb:i===0?climb:0})
}
it("keeps all ladder endpoints safe and reversible",()=>{
 for(const [i,b] of boards.entries()){
 for(const n of ladders(i)){
 const danger=[...b.spikes,...b.fragile,...b.pistons,...b.snakes]
 expect(danger).not.toContain(n)
 expect(danger).not.toContain(up(n))
 expect(down(up(n))).toBe(n)
 const g=spawn(i);g.x=column(n);g.r=row(n)
 run(g,70,0,false,1)
 expect(g.flag).toBe(up(n))
 run(g,70,0,false,-1)
 expect(tile(g.r,g.x)).toBe(n)
 }
 }
})
it("blocks the exit until both keys are collected",()=>{
 const g=spawn(0);g.r=4;g.x=7;run(g,2);expect(g.won).toBe(false)
 for(const n of [11,27,40]){g.r=row(n);g.x=column(n);run(g,1)}
 expect(spawn(0,progress(g)).won).toBe(true)
})
it("jumps spikes, drops through cracks and slides down snakes",()=>{
 const g=spawn(0);g.x=3;run(g,74,1,true);expect(g.deaths).toBe(0)
 g.r=2;g.x=2;run(g,90);expect(tile(g.r,g.x)).toBe(14)
 g.x=3;run(g,70);expect(tile(g.r,g.x)).toBe(4)
 g.x=4;run(g,70);expect(g.deaths).toBe(3);expect(g.x).toBe(0)
})
it("allows a no-fall route through every board with just the controls",()=>{
 const paths:number[][][]=[[[1,0,1],[2,0,1],[3,0,1],[4,0,2],[6,42,1],[7,0,1],[],[9,0,1],[10,0,1],[11,0,1],[12,0,2],[14,48,1],[15,0,1],[],[17,0,1],[18,0,2],[20,0,1],[21,0,2],[23,0,1],[],[25,0,1],[26,0,1],[27,0,1],[28,0,1],[29,0,2],[31,0,1],[],[33,0,1],[34,0,1],[35,0,2],[37,0,2],[39,0,1]],[[1,0,1],[2,0,2],[4,0,2],[6,0,1],[7,0,1],[],[9,0,2],[11,0,1],[12,0,1],[13,0,1],[14,102,1],[15,0,1],[],[17,0,1],[18,0,2],[20,0,1],[21,114,1],[22,0,1],[23,0,1],[],[25,0,2],[27,0,2],[29,66,1],[30,0,2],[],[33,0,1],[34,0,2],[36,126,1],[37,0,2],[39,0,1]],[[1,0,1],[2,0,2],[4,0,1],[5,0,2],[7,0,1],[],[9,0,1],[10,60,1],[11,0,2],[13,0,2],[15,0,1],[],[17,0,1],[18,60,1],[19,0,2],[21,42,2],[23,0,1],[],[25,0,1],[26,0,2],[28,0,1],[29,126,1],[30,0,2],[],[33,0,2],[35,0,2],[37,0,2],[39,0,1]]]
 paths.forEach((path,stage)=>{
 const g=spawn(stage)
 for(const move of path){
 if(!move.length){run(g,70,0,false,1);continue}
 const [n,wait,length]=move
 expect(tile(g.r,g.x)).toBe(n)
 run(g,wait)
 run(g,33*length,row(n)%2?-1:1,length===2)
 run(g,10)
 }
 expect(g.won).toBe(true)
 expect(g.deaths).toBe(0)
 })
})
