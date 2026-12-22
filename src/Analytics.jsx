import { FiArrowUpRight } from "react-icons/fi"

const labels = {
  followers:"Followers", views:"Views", viewers:"Viewers", threeSecondViews:"3-second views",
  oneMinuteViews:"1-minute views", totalEngagement:"Total engagement", totalImpressions:"Total impressions",
  engagementRate:"Engagement rate", shares:"Shares", likes:"Likes", reactions:"Reactions", comments:"Comments",
  averageStoryViews:"Average story views", commentsAdded:"Comments added", reposts:"Reposts",
  male:"Male", female:"Female", other:"Other", userSpecified:"Self-specified"
}
const fmt = value => value.toLocaleString("en-US")
const days = (from,to) => (Date.parse(to)-Date.parse(from))/86400000+1
const palette = ["#cb432a","#f4b769","#542c2a"]

function Metrics({title,period,stats}){
  return <table>
    <caption>{title}<span>{period} days</span></caption>
    <tbody>{Object.entries(stats).map(([key,value])=>
      <tr key={key}><th scope="row">{labels[key]}</th><td>{fmt(value)}{key==="engagementRate"?"%":""}</td></tr>
    )}</tbody>
  </table>
}

function Distribution({title,rows,children}){
  const max=Math.max(...rows.map(row=>row.value)) || 100
  return <section className="distribution">
    <h3>{title}</h3>
    {children}
    {rows.map(({name,range,value})=>
      <div key={name||range} title={(name||range)+" · "+value+"%"}>
        <span>{name||range}</span>
        <i><b style={{width:100*value/max+"%"}}/></i>
        <strong>{value}%</strong>
      </div>)}
  </section>
}

function Gender({data}){
  const entries=Object.entries(data)
  const sum=Object.values(data).reduce((a,b)=>a+b,0)
  let stop=0
  const sectors=entries.map(([,val],i)=>{
    const start=stop
    stop+=100*val/sum
    return palette[i]+" "+start+"% "+stop+"%"
  })
  return <section className="gender">
    <h3>Gender</h3>
    <div className="ring" aria-hidden="true" style={{background:"conic-gradient("+sectors.join(",")+")"}}/>
    {entries.map(([key,value],i)=>
      <div className="legend" key={key}><i style={{background:palette[i]}}/>{labels[key]}<strong>{value}%</strong></div>)}
  </section>
}

export default function Analytics({accounts,platform,select}){
  const {meta,stats,gender,ages,countries,interactions,reelsEngagement,label,url}=accounts.find(a=>a.key===platform)
  const {followers,...performance}=stats
  // Feature the US first on Facebook without changing the snapshot or bar scale.
  const facebook = platform==="facebook"
  const countryRows = facebook && countries
    ? [...countries].sort((a,b)=>Number(b.name==="United States")-Number(a.name==="United States"))
    : countries
  const period=meta.windowDays ?? days(meta.from,meta.to)
  return <>
    <h1 className="page-title">Audience <em>analytics</em></h1>
    <div className="accounts" role="group" aria-label="Choose account">
      {accounts.map(account=>{
        const {key,network,label,handle,Icon}=account
        return <button key={key} aria-pressed={platform===key} aria-label={label} onClick={()=>select(key)}>
          <b><Icon/>{network}</b><small>{handle}</small>
        </button>})}
    </div>
    <section className="report" aria-live="polite">
      <div className="summary">
        <a href={url} target="_blank" rel="noopener noreferrer">{label} <FiArrowUpRight/></a>
        <h2 aria-label={fmt(followers)+(platform==="youtube"?" subscribers":" followers")}>{fmt(followers)}</h2>
      </div>
      <Metrics title="Performance" stats={performance} period={period}/>
      {interactions && <Metrics title="YouTube interactions" period={interactions.windowDays} stats={interactions.stats}/>}
      {reelsEngagement && <Metrics title="Reels engagement" period={reelsEngagement.windowDays} stats={reelsEngagement.stats}/>}
    </section>
    <section className="demographics">
      <h2>Audience breakdown</h2>
      <p>{meta.audience}{meta.audienceFrom && " · "+days(meta.audienceFrom,meta.audienceTo)+" days"}</p>
      <div className="charts">
        {gender && <Gender data={gender}/>}
        {ages && <Distribution title="Age" rows={ages}/>}
        {countryRows && (facebook
          ? <Distribution title="Audience by country" rows={countryRows}/>
          : <Distribution title="Top countries" rows={countryRows}/>)}
      </div>
    </section>
  </>
}
