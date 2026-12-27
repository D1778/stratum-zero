"use client"
import {useEffect,useRef,useState} from "react"
import {ArrowLeft,ArrowRight,ArrowUp,ArrowDown,ChevronsUp,Pause,Play,RotateCcw} from "lucide-react"
import {boards,spawn,step,progress,tile,dt,ladders,up,type Game} from "@/lib/game/trap"
import {Vault} from "./vault"

const codes:Record<string,string>={ArrowLeft:"left",KeyA:"left",ArrowRight:"right",KeyD:"right",ArrowUp:"up",KeyW:"up",ArrowDown:"down",KeyS:"down",Space:"jump"}
const buttons=[["left","Left",ArrowLeft],["right","Right",ArrowRight],["down","Down",ArrowDown],["up","Climb",ArrowUp],["jump","Jump",ChevronsUp]] as const
export default function Room({scope}:{scope:string}){
 const [stage,select]=useState(0)
 return <section className="switchback">
 <div className="sb-tabs">{boards.map((board,i)=><button key={board.name} aria-pressed={stage===i} onClick={e=>{e.currentTarget.blur();select(i)}}>0{i+1} · {board.name}</button>)}</div>
 <Board stage={stage} key={stage} saveKey={"sz:trap:v2:"+scope+":"+stage}/>
 </section>
}
function Board({stage,saveKey}:{stage:number,saveKey:string}){
 const [frame,paint]=useState(()=>spawn(stage))
 const [paused,pause]=useState(true)
 const [storageError,fail]=useState(false)
 const game=useRef<Game>(frame)
 const keys=useRef(new Set<string>())
 const minimum=useRef({left:0,right:0})
 const taps=useRef(new Set<string>())
 const reset=useRef<HTMLDialogElement>(null)
 const b=boards[stage]
 function clear(){minimum.current={left:0,right:0};keys.current.clear();taps.current.clear()}
 function press(key:string){
 if(game.current.won||reset.current?.open)return
 pause(false)
 if(key==="left"||key==="right")minimum.current[key]=12
 keys.current.add(key);taps.current.add(key)
 }
 useEffect(()=>{
 let live=true
 const start=spawn(stage)
 try{
 const data=JSON.parse(localStorage.getItem(saveKey)||"null")
 if(data&&[1,...ladders(stage).map(up)].includes(data.flag)&&Array.isArray(data.keys)&&Array.isArray(data.seen)&&Number.isSafeInteger(data.deaths)&&typeof data.won==="boolean"){
 Object.assign(start,spawn(stage,{flag:data.flag,keys:b.keys.filter(n=>data.keys.includes(n)),seen:b.fragile.filter(n=>data.seen.includes(n)),deaths:data.deaths,won:data.won}))
 }
 }catch{queueMicrotask(()=>{if(live)fail(true)})}
 game.current=start
 queueMicrotask(()=>{if(live)paint({...start})})
 const stop=()=>{clear();pause(true)}
 const down=(e:KeyboardEvent)=>{
 if(e.ctrlKey||e.metaKey||e.altKey||reset.current?.open)return
 if(e.code==="Escape"){stop();return}
 const k=codes[e.code];if(!k)return
 if(e.code==="Space"&&e.target instanceof HTMLButtonElement&&!e.target.closest(".sb-pad"))return
 e.preventDefault();if(!e.repeat)press(k)
 }
 const release=(e:KeyboardEvent)=>keys.current.delete(codes[e.code])
 window.addEventListener("keydown",down)
 window.addEventListener("keyup",release)
 window.addEventListener("blur",stop)
 return ()=>{live=false;clear();window.removeEventListener("keydown",down);window.removeEventListener("keyup",release);window.removeEventListener("blur",stop)}
 },[saveKey,stage,b])
 useEffect(()=>{
 if(paused)return
 let last=performance.now(),acc=0,id=0
 const g=game.current
 let saved=JSON.stringify(progress(g))
 function tick(now:number){
 acc+=Math.min(.08,(now-last)/1000);last=now
 const held=(key:string)=>keys.current.has(key)||taps.current.has(key)
 while(acc>=dt){
 step(g,{dir:Number(held("right")||minimum.current.right>0)-Number(held("left")||minimum.current.left>0),jump:taps.current.has("jump"),climb:Number(taps.current.has("up"))-Number(taps.current.has("down"))})
 minimum.current.left=Math.max(0,minimum.current.left-1);minimum.current.right=Math.max(0,minimum.current.right-1);taps.current.clear()
 acc-=dt
 }
 const next=JSON.stringify(progress(g))
 if(next!==saved){try{localStorage.setItem(saveKey,next)}catch{fail(true)}saved=next}
 paint({...g})
 if(g.won){clear();pause(true);return}
 id=requestAnimationFrame(tick)
 }
 id=requestAnimationFrame(tick)
 return ()=>cancelAnimationFrame(id)
 },[paused,saveKey])
 function restart(){
 clear();reset.current?.close()
 const g=spawn(stage);game.current=g;paint({...g})
 try{localStorage.removeItem(saveKey)}catch{fail(true)}
 pause(false)
 }
 const n=tile(frame.r,frame.x)
 return <>
 <div className="sb-hud"><b>Tile {n} / 40</b><span>⚑ {frame.flag}</span><span>Keys {frame.keys.length}/2</span><span>Falls {frame.deaths}</span>
 <button aria-label={paused?"Play":"Pause"} disabled={frame.won} onClick={e=>{e.currentTarget.blur();clear();pause(!paused)}}>{paused?<Play/>:<Pause/>}</button>
 <button aria-label="Restart board" onClick={()=>{clear();pause(true);reset.current?.showModal()}}><RotateCcw/></button></div>
 <div className="sb-field"><Vault game={frame}/>
 {frame.won?<div className="sb-overlay"><strong>You escaped!</strong><span>{frame.deaths} falls · Both keys recovered</span><button onClick={restart}>Play again</button></div>:paused?<button className="sb-play" onClick={e=>{e.currentTarget.blur();pause(false)}}>▶ Play · {b.name}</button>:null}
 </div>
 <div role="status" className="sb-status">{storageError?"Browser saves unavailable. ":null}{frame.message}</div>
 <div className="sb-pad">{buttons.map(([key,label,Icon])=><button key={key} onContextMenu={e=>e.preventDefault()} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);press(key)}} onLostPointerCapture={()=>keys.current.delete(key)} onPointerUp={()=>keys.current.delete(key)} onPointerCancel={()=>keys.current.delete(key)} onClick={e=>{if(!e.detail){press(key);keys.current.delete(key)}}}><Icon size={20}/>{label}</button>)}</div>
 <p>Hold ← → or A / D to run. Press Space to jump. Use ↑ ↓ or W / S on gold ladders. Esc pauses.</p>
 <p>Jump over pink snakes, spikes and cracked tiles. Red dots mark pop-up spikes. Grab both gold keys before tile 40. Flags save on this browser.</p>
 <dialog ref={reset}><h2>Restart {b.name}?</h2><p>This clears this board’s keys and checkpoint.</p><button onClick={()=>reset.current?.close()}>Cancel</button><button onClick={restart}>Restart</button></dialog>
 </>
}