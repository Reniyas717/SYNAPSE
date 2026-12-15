import React,{useEffect,useRef,useState} from 'react'
import {Terminal as XTerm} from '@xterm/xterm'
import {FitAddon} from '@xterm/addon-fit'
import {Eraser,RotateCw,SquareTerminal,X} from 'lucide-react'
import '@xterm/xterm/css/xterm.css'

export default function Terminal({visible,hide}){
 const node=useRef(null),shell=useRef(null)
 const [error,setError]=useState(''),[generation,reboot]=useState(0)
 useEffect(()=>{
  const term=new XTerm({
    fontFamily:'"Geist Mono Variable", Consolas, monospace',fontSize:13,cursorBlink:true,
    lineHeight:1.16,scrollback:5000,allowProposedApi:false
  })
  shell.current=term
  const fit=new FitAddon()
  term.loadAddon(fit)
  term.open(node.current)
  const sync=()=>{
   const css=getComputedStyle(document.documentElement)
   term.options.theme={
    foreground:css.getPropertyValue('--text').trim(),
    background:css.getPropertyValue('--bg').trim(),
    cursor:css.getPropertyValue('--accent').trim()
   }
  }
  sync()
  const observer=new MutationObserver(sync)
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']})
  const size=new ResizeObserver(()=>{
   if(node.current?.clientWidth)fit.fit()
  })
  size.observe(node.current)
  fit.fit()
  let disposed=false
  const fail=err=>{if(!disposed)setError(String(err.message||err))}
  const off=window.studio.onTerminal(data=>term.write(data))
  const write=term.onData(data=>Promise.resolve(window.studio.terminalWrite(data)).catch(fail))
  const resize=term.onResize(({cols,rows})=>Promise.resolve(window.studio.terminalResize(cols,rows)).catch(fail))
  setError('')
  Promise.resolve(window.studio.terminalStart(term.cols,term.rows)).then(()=>{
    if(!disposed)term.focus()
  }).catch(fail)
  return ()=>{
   disposed=true
   off(); size.disconnect(); observer.disconnect()
   write.dispose();resize.dispose();term.dispose()
   shell.current=null
   Promise.resolve(window.studio.terminalStop()).catch(()=>{})
  }
 },[generation])
 useEffect(()=>{if(visible)shell.current?.focus()},[visible])
 return <section className="se-shell" hidden={!visible}>
  <header className="se-row"><SquareTerminal size={15}/> Terminal
   <span className="se-spacer"/>
   <button onClick={()=>shell.current?.clear()} title="Clear scrollback" aria-label="Clear scrollback"><Eraser/></button>
   <button onClick={()=>{if(confirm('Stop the current shell and start a new one?'))reboot(n=>n+1)}} title="Restart shell" aria-label="Restart shell"><RotateCw/></button>
   <button onClick={hide} title="Hide terminal" aria-label="Hide terminal"><X/></button>
  </header>
  {error&&<div role="alert" className="se-error">{error}</div>}
  <div className="se-term" ref={node}/>
 </section>
}