import {useEffect, useRef, useState} from "react"
import {FiArrowLeft, FiArrowRight, FiArrowUpRight, FiX} from "react-icons/fi"
import {FaPlay} from "react-icons/fa"
import {campaignCases, performanceCases} from "./case-data"
import "./cases.css"
import InlineVideo from "./InlineVideo"

function Mark({item}) {
  return <span className="case-logo" aria-hidden="true">
    {item.wordmark ? <em>{item.wordmark}</em> : <img src={item.logo} alt=""/>}
  </span>
}

function Player({item}) {
  if(item.photo) return <div className="case-player case-photo">
    <img src={item.poster} alt={item.headline}/>
  </div>
  if(!item.file) return <div className="live-mark"><Mark item={item}/></div>
  const src = item.start ? item.file+"#t="+item.start : item.file
  return <InlineVideo title={item.headline} src={src} poster={item.poster}/>
}

function Results({item}) {
  const labels={views:"Views",reach:"People reached",likes:"Likes",comments:"Comments",shares:"Shares"}
  const postLabel=item.postLabel || item.platform+(item.carousel?" carousel":" post")
  const results = Object.entries(item.stats||{}).filter(([,value])=>value!=null)
  return <>
    {item.impact && <p className="impact"><strong>{item.impact}</strong> {item.impactLabel}</p>}
    {results.length>0 && <div className="post-results">
      <p>{postLabel} · {item.resultsPeriod || "Checked Dec 22, 2026"}</p>
      <dl>{results.map(([metric,value])=>
        <div key={metric}><dt>{labels[metric]}</dt><dd>{value.toLocaleString("en-US")}</dd></div>
      )}</dl>
    </div>}
  </>
}

export function CaseDialog({selection,select}) {
  const ref = useRef(null)
  const {group,index} = selection
  const item=group[index]
  const kind = item.channel ? "video" : "case study"
  const step = delta=>select({group,index:(index+delta+group.length)%group.length})
  useEffect(()=>{
    const el=ref.current
    const focus=document.activeElement
    const overflow=document.body.style.overflow
    document.body.style.overflow="hidden"
    el.showModal()
    return ()=>{
      el.close()
      document.body.style.overflow=overflow
      focus?.focus({preventScroll:true})
    }
  },[])
  useEffect(()=>{
    ref.current.scrollTop=0
    ref.current.querySelector(".case-info").scrollTop=0
  },[index])
  const dismiss=()=>select(null)
  return <dialog className={"case-modal"+(item.wide?" landscape":"")} ref={ref}
    aria-labelledby="case-heading" onCancel={dismiss}
    onClick={e=>{if(e.target===e.currentTarget)dismiss()}}
    onKeyDown={e=>{
      if(e.target.closest(".case-player")) return
      if(e.key==="ArrowRight")step(1)
      if(e.key==="ArrowLeft")step(-1)
    }}>
    <div className="case-body">
      <button type="button" className="close-case" onClick={dismiss} aria-label={"Close "+kind}><FiX/></button>
      <Player item={item} key={item.id}/>
      <div className="case-info">
        <div className="case-text" aria-live="polite">
          <p className="eyebrow">{item.name}</p>
          <h2 id="case-heading">{item.headline}</h2>
          {item.channel ? <>
            <p>{item.channel} · {item.platform}</p>
            {item.views && <p className="impact"><strong>{item.views}</strong> views</p>}
          </> : <>
            <p>{item.blurb}</p>
            <Results item={item}/>
          </>}
          {item.url && <a className="more" href={item.url} target="_blank" rel="noopener noreferrer">
            Open on {item.platform} <FiArrowUpRight/></a>}
        </div>
        <div className="case-controls">
          <button type="button" onClick={()=>step(-1)} aria-label={"Previous "+kind}><FiArrowLeft/></button>
          <span>{index+1} / {group.length}</span>
          <button type="button" onClick={()=>step(1)} aria-label={"Next "+kind}><FiArrowRight/></button>
        </div>
      </div>
    </div>
  </dialog>
}

function CaseGrid({heading,subhead,group,select}){
  return <section className="case-grid" aria-label={heading}>
    <div className="case-heading"><h2>{heading}</h2><p>{subhead}</p></div>
    {group.map((item,index)=>
      <button className="case-tile" key={item.id} type="button" aria-haspopup="dialog"
        aria-label={item.name+" case study"} onClick={()=>select({group,index})}>
        <Mark item={item}/>
        <span className="case-foot">{item.name}
          <span>{item.file?<FaPlay/>:<FiArrowRight/>}</span>
        </span>
      </button>
    )}
  </section>
}

export default function Brands(){
  const [selection,select]=useState(null)
  return <>
    <h1 className="page-title">Brands <em>&amp; Performances</em></h1>
    <CaseGrid heading="Campaign case studies" subhead="Choose a brand to watch the campaign and see its results."
      group={campaignCases} select={select}/>
    <CaseGrid heading="Live music activations" subhead="Explore the shows, pop-ups and surprise performances."
      group={performanceCases} select={select}/>
    {selection && <CaseDialog selection={selection} select={select}/>}
  </>
}
