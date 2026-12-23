import {useState,useEffect,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {Leaf,Check,Info,Search,ArrowRight,MapPin,ArrowDown,SlidersHorizontal,X} from 'lucide-react'
import '@fontsource-variable/manrope'
import './style.css'

type City={name:string,sample:boolean}
type Period={start:number,end:number,season:string}
type Result=City & Period & {key?:string,error?:string}
const requests=new Map<string,Promise<string>>()
const years=Array.from({length:new Date().getFullYear()-1989},(_,i)=>1990+i)
const normalize=(s:string)=>s.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase()

function load(data:Result){
  const body=JSON.stringify(data)
  const existing=requests.get(body)
  if(existing)return existing
  const promise=fetch('/api/compare',{method:'POST',headers:{'Content-Type':'application/json'},body})
    .then(async r=>{
      if(!r.ok)throw Error(await r.text())
      return (await r.json()).key as string
    }).finally(()=>requests.delete(body))
  requests.set(body,promise)
  return promise
}

function Results({r,retry}:{r:Result,retry:()=>void}){
  const ref=useRef<HTMLElement>(null)
  const [seconds,tick]=useState(0)
  useEffect(()=>{
    if(r.key||r.error)return
    const timer=setInterval(()=>tick(s=>s+1),1000)
    return ()=>clearInterval(timer)
  },[r.key,r.error])
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){entry.target.classList.add('visible');observer.disconnect()}
    })
    observer.observe(ref.current!)
    return ()=>observer.disconnect()
  },[])
  function map(layer:string,label:string){
    const url='/api/maps/'+r.key+'/'+layer
    return <figure><figcaption>{label}</figcaption>{r.key?<a href={url} target="_blank" rel="noreferrer"><img src={url} alt={r.name+' '+label}/></a>:<div className="pending">{r.error?'Unavailable':'Preparing map…'}</div>}</figure>
  }
  return <section className="report">
    <h2>{r.name}</h2><p className="intro">{r.sample?'Approx. 24 × 24 km center sample':'Configured study area'} · {r.season} · {r.start} — {r.end}</p>
    <div role="status">{r.error?<>{r.error} <button onClick={retry}>Retry</button></>:r.key?'Saved locally · Darker green indicates higher NDVI. Select a map to open it at full size.':'Processing Landsat scenes · '+seconds+'s elapsed · You can explore other cities while this finishes.'}</div>
    <div className="pair">{map('before',String(r.start))}{map('after',String(r.end))}</div>
    <button className="down" onClick={()=>ref.current?.scrollIntoView()}>See the change <ArrowDown size={17}/></button>
    <section ref={ref} className="change"><h2>What changed?</h2><p>Red marks lower greenness, yellow little change and green higher greenness. Blank pixels have no usable comparison.</p>
    {map('change','NDVI change · '+r.start+' → '+r.end)}<div className="legend">−0.4 <i/> +0.4</div></section>
  </section>
}

function ThemeToggle(){
  const [night,setNight]=useState(()=>document.documentElement.dataset.theme==='dark')
  const label=night?'Switch to light mode':'Switch to dark mode'
  function switchTheme(){
    const theme=night?'light':'dark'
    document.documentElement.dataset.theme=theme
    setNight(!night)
    try{localStorage.setItem('greencheck-theme',theme)}catch{/* Session only */}
  }
  return <button className="sky-toggle" aria-label={label} title={label} onClick={switchTheme}>
    <svg viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">
      {night?<path d="M51 46A26 26 0 0 1 24 5a27 27 0 1 0 27 41Z"/>:<circle cx="32" cy="32" r="26"/>}
    </svg>
  </button>
}

function App(){
  const [cities,setCities]=useState<City[]>([])
  const [query,type]=useState(''),[open,toggle]=useState(false),[index,highlight]=useState(0)
  const [period,update]=useState<Period>({start:2000,end:2020,season:'spring'})
  const [report,display]=useState<Result>(),[failed,fail]=useState(false)
  const id=useRef(0), input=useRef<HTMLInputElement>(null), info=useRef<HTMLDialogElement>(null)
  const [bank,setBank]=useState<Record<string,string>>({})
  const prefix=new URLSearchParams({start:String(period.start),end:String(period.end),season:period.season}).toString()+'|'
  useEffect(()=>{fetch('/api/cities').then(r=>r.json()).then(setCities).catch(()=>fail(true))},[])
  useEffect(()=>{
    const refresh=()=>fetch('/api/bank?'+prefix.slice(0,-1)).then(r=>r.json()).then(saved=>{
      const entries=Object.entries(saved).map(([name,key])=>[prefix+name,String(key)])
      setBank(prev=>({...Object.fromEntries(Object.entries(prev).filter(([k])=>!k.startsWith(prefix))),...Object.fromEntries(entries)}))
    }).catch(()=>{})
    refresh()
    window.addEventListener('focus',refresh)
    return ()=>window.removeEventListener('focus',refresh)
  },[prefix])
  const q=normalize(query)
  const matches=cities.filter(c=>normalize(c.name).includes(q)).sort((a,b)=>Number(normalize(b.name).startsWith(q))-Number(normalize(a.name).startsWith(q)))
  const saved=cities.filter(c=>bank[prefix+c.name])
  async function select(city:City){
    const current=++id.current
    const next={name:city.name,sample:city.sample,...period}
    const cached=bank[prefix+city.name]
    toggle(false);type('');input.current?.blur();display({...next,key:cached})
    window.scrollTo(0,0)
    if(cached)return
    try{
      const key=await load(next)
      setBank(prev=>({...prev,[prefix+city.name]:key}))
      if(current===id.current)display({...next,key})
    }catch(e){if(current===id.current)display({...next,error:(e as Error).message})}
  }
  return <div className={report?'selected':''}>
    <div className="land"/>{!report&&<ThemeToggle/>}<header><button className="brand" onClick={()=>{id.current++;display(undefined);type('');toggle(false)}}><b><Leaf/><Check/></b>GreenCheck</button><button onClick={()=>info.current?.showModal()}><Info size={17}/> About</button></header>
    <main>{!report&&<><h1>How green is<br/><em>your city?</em></h1><p>Explore vegetation change through Landsat imagery.</p></>}
    <div className="bank" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))toggle(false)}}>
      <div className="search"><Search/><input ref={input} placeholder="Search for a city" aria-label="Search for a city" role="combobox" aria-expanded={open} aria-controls="cities" aria-activedescendant={open&&matches.length?'opt'+index:undefined} value={query}
        onFocus={()=>{toggle(true);highlight(0)}} onChange={e=>{type(e.target.value);highlight(0);toggle(true)}}
        onKeyDown={e=>{
          if(e.key==='Escape')toggle(false)
          if(e.key==='Enter'&&matches[index])select(matches[index])
          if(e.key==='ArrowDown'||e.key==='ArrowUp'){
            e.preventDefault();toggle(true)
            const i=Math.max(0,Math.min(matches.length-1,index+(e.key==='ArrowDown'?1:-1)))
            highlight(i);requestAnimationFrame(()=>document.getElementById('opt'+i)?.scrollIntoView({block:'nearest'}))
          }
        }}/>
        <button aria-label="Search" onClick={()=>query&&matches[index]?select(matches[index]):input.current?.focus()}><ArrowRight/></button></div>
      {open&&<div id="cities" role="listbox">{matches.map((c,i)=><button id={'opt'+i} key={c.name} role="option" aria-selected={index===i} tabIndex={-1} onMouseDown={e=>e.preventDefault()} onClick={()=>select(c)}><MapPin size={17}/>{c.name}<small>{bank[prefix+c.name]?'✓ Ready':c.sample?'Center sample':'Study area'}</small></button>)}
      {!matches.length&&<p>{failed?'City bank unavailable. Reload to retry.':cities.length?'No matching cities':'Loading cities…'}</p>}</div>}
    </div>
    {saved.length>0&&<div className="quick" style={{flexWrap:'wrap',maxHeight:115,overflow:'auto'}}><strong>Saved maps</strong>{saved.map(c=><button key={c.name} onClick={()=>select(c)}>{c.name}</button>)}</div>}
    {!report&&<div className="quick">{['Vancouver','Tokyo','London'].filter(name=>!bank[prefix+name]).map(name=><button key={name} onClick={()=>select({name,sample:false})}>{name}</button>)}</div>}
    <details><summary><SlidersHorizontal size={15}/> {period.start} – {period.end} · {period.season}</summary>
    <div className="settings">{(['start','end'] as const).map(k=><select key={k} aria-label={k} value={period[k]} onChange={e=>update({...period,[k]:Number(e.target.value)})}>{years.map(y=><option key={y} disabled={k==='start'?y>=period.end:y<=period.start}>{y}</option>)}</select>)}
    <select aria-label="Season" value={period.season} onChange={e=>update({...period,season:e.target.value})}>{['spring','summer','autumn','winter'].map(s=><option key={s}>{s}</option>)}</select>{report&&<button onClick={()=>select(report)}>Apply</button>}</div></details>
    {report&&<Results key={id.current} r={report} retry={()=>select(report)}/>}</main>
    <dialog ref={info}><button aria-label="Close" onClick={()=>info.current?.close()}><X/></button><h2>About GreenCheck</h2><p>Compare seasonal greenness using NDVI. Each year combines five Landsat scenes. Clouds and snow can affect results.</p><p>Study areas are rectangles. Center samples cover roughly 24 km per side around GeoNames coordinates. Neither represents an official city boundary. Seasons follow Northern Hemisphere months.</p></dialog>
  </div>
}
createRoot(document.getElementById('root')!).render(<App/>)
