import Brands, { CaseDialog } from "./Brands"
import { formats, featured, pressVideos } from "./case-data"
import { useEffect, useState } from "react"
import { FaYoutube, FaTiktok, FaInstagram, FaFacebook, FaPlay } from "react-icons/fa"
import { FiArrowUpRight, FiArrowRight, FiArrowUp } from "react-icons/fi"
import { completeFollowerTotal } from "./analytics-schema"
import snapshot from "./analytics-snapshot.json"
import kit from "./media-kit.json" with { type: "json" }
import Analytics from "./Analytics"

const pages = { overview:"Overview", analytics:"Analytics", brands:"Brands/Performances", "signature-formats":"Signature Formats" }
const email = "crashadamsmusic@crashadamsmusic.com"
const icons = { YouTube:FaYoutube, Instagram:FaInstagram, TikTok:FaTiktok, Facebook:FaFacebook }
const accounts = kit.socials.map(account => {
  const [network,handle] = account.label.split(" (")
  return { ...account, ...snapshot.platforms[account.key], network, Icon:icons[network],
    handle:handle?.slice(0,-1) || (network === "YouTube" ? "Crash Adams" : "@crashadamsmusic") }
})
const total = completeFollowerTotal(snapshot.platforms)
const compact = new Intl.NumberFormat("en-US",{ notation:"compact", maximumFractionDigits:1 })
const current = () => Object.hasOwn(pages,location.hash.slice(1)) ? location.hash.slice(1) : "overview"
const outbound = { target:"_blank", rel:"noopener noreferrer" }

function Masthead({page}) {
  return <header className="mast">
    <div className="wrap mast-inner">
      <a className="wordmark" href="#overview" aria-label="Crash Adams overview" onClick={()=>window.scrollTo(0,0)}>
        <svg width="38" height="26" viewBox="0 0 40 27" aria-hidden="true" fill="currentColor">
          <path d="M6 9V6Q6 1 11 1H29Q34 1 34 6V9Q30 9 30 13V15H10V13Q10 9 6 9Z"/>
          <path d="M1 14Q1 10.5 4.8 10.5T8.5 14V17H31.5V14Q31.5 10.5 35.2 10.5T39 14V21Q39 23 37 23H35V26H31V23H9V26H5V23H3Q1 23 1 21Z"/>
        </svg>
        Crash Adams
      </a>
      <nav aria-label="Media kit pages">
        {Object.entries(pages).map(([key,label])=><a key={key} href={"#"+key} aria-label={label} aria-current={page===key?"page":undefined}
          onClick={()=>window.scrollTo(0,0)}><span>{key==="brands"?<>Brands/<wbr/>Performances</>:label}</span></a>)}
      </nav>
      <a href={"mailto:"+email} className="button contact">Contact us <FiArrowUpRight/></a>
    </div>
  </header>
}

function Reach(){
  return <section aria-label="Audience reach" className="reach">
    <div className="numbers">
      <div title={total?.toLocaleString("en-US")}><b>{total===null?"—":compact.format(total)}</b>Combined followers</div>
      <div><b>10.0B</b>Lifetime views</div>
      <div><b>450M+</b>Total streams</div>
    </div>
    <div className="socials">
      {accounts.map(account=>{
        const {key,label,url,Icon,stats}=account
        return <a key={key} {...outbound} href={url}
        aria-label={label+" · "+stats.followers.toLocaleString("en-US")}>
        <Icon/>{compact.format(stats.followers)}<FiArrowUpRight/>
      </a>})}
    </div>
  </section>
}

function photoSet(src){
  if(src===kit.profile.photo || src==="./ROLLING-STONE.jpeg"){
    return "./responsive/"+src.slice(2)+" 960w, "+src+(src===kit.profile.photo?" 5464w":" 6857w")
  }
}

function Overview(){
  const [selection,select]=useState(null)
  return <>
    <section className="hero">
      <div className="cover-copy">
        <p className="eyebrow">Official partner media kit</p>
        <h1>Crash <em>Adams</em></h1>
        <div className="actions">
          <a href="#signature-formats" className="button"><FaPlay/>Signature formats</a>
          <a className="more" href="#analytics">View analytics <FiArrowRight/></a>
        </div>
      </div>
      <figure className="cover">
        <img src={kit.profile.photo} srcSet={photoSet(kit.profile.photo)} sizes="(max-width: 760px) 90vw, 49vw" alt="Crash Adams in orange and yellow suits" fetchPriority="high"/>
      </figure>
    </section>
    <Reach/>
    <section className="chapter mission">
      <div>
        <p className="eyebrow">Our mission</p>
        <h2>Make people <em>feel good.</em></h2>
      </div>
      <div>{kit.mission.map(text=><p key={text}>{text}</p>)}</div>
    </section>
    <section className="chapter">
      <div className="heading"><h2>Notable brand <em>collabs</em></h2><a className="more" href="#brands">View campaigns <FiArrowRight/></a></div>
      <div className="logos">{kit.logos.map(({name,img})=><div key={name} title={name}><img src={img} alt={name} loading="lazy"/></div>)}</div>
    </section>
    <section className="chapter partnerships">
      <h2>Partnership <em>opportunities</em></h2>
      <div className="opportunities">
        <div><h3>Social &amp; Digital</h3>
          <ul><li>TikTok/IG Reels integrations</li><li>Facebook/Facebook Reels integration</li>
          <li>IG/FB Stories integration</li><li>YouTube Shorts/sponsored mentions</li></ul>
        </div>
        <div><h3>Live &amp; Commerce</h3><ul><li>Tour sponsorships &amp; live activations</li>
          <li>Merch collaborations</li><li>Whitelisting/paid media amplification</li></ul>
        </div>
        <img src="./ROLLING-STONE.jpeg" srcSet={photoSet("./ROLLING-STONE.jpeg")} sizes="(max-width: 950px) 92vw, 29vw" alt="Crash Adams with their red couch" loading="lazy"/>
      </div>
    </section>
    <section className="chapter">
      <h2>In the <em>press</em></h2>
      <div className="press">{kit.press.map(({img,title,url})=>{
        const index=pressVideos.findIndex(video=>video.url===url)
        const image=<div className="media"><img src={img} srcSet={photoSet(img)} sizes="(max-width: 560px) 90vw, (max-width: 760px) 44vw, 30vw" alt="" loading="lazy"/></div>
        return index<0 ? <a key={url} href={url} {...outbound}>
          {image}<h3>{title}<FiArrowUpRight/></h3>
        </a> : <button type="button" key={url} aria-label={"Watch "+title} aria-haspopup="dialog"
          onClick={()=>select({group:pressVideos,index})}>
          {image}<h3>{title}<FaPlay/></h3>
        </button>
      })}</div>
    </section>
    {selection && <CaseDialog selection={selection} select={select}/>}
  </>
}

function Poster({src,network}){
  const Icon=icons[network]
  return <span className="media">
    <img src={src} alt="" loading="lazy"/>
    {Icon&&<span className="network"><Icon aria-label={network}/></span>}
    <span className="play"><FaPlay/></span>
  </span>
}

function Formats(){
  const [selection,select]=useState(null)
  return <>
    <h1 className="page-title formats-title">Signature <em>Formats</em></h1>
    {formats.map(({title,description,clips,exampleImage,exampleTitle},i)=>
      <section className="format" aria-label={title} key={title}>
        <div className="intro">
          <button type="button" className={"example example-"+i} aria-label={exampleTitle}
            aria-haspopup="dialog" onClick={()=>select({group:featured,index:i})}>
            <Poster src={exampleImage}/>
          </button>
          <div><h2>{title}</h2><p>{description}</p></div>
        </div>
        <div className="clips">
          {clips.map(({id,title,poster,channel,network,views},index)=>
            <button key={id} type="button" aria-haspopup="dialog" onClick={()=>select({group:clips,index})}
              aria-label={["Watch "+title,views+" views",channel,network].join(" · ")}>
              <Poster src={poster} network={network}/>
              <span className="clip-count"><strong>{views}</strong> views</span>
              <span className="clip-title">{title}</span>
              <small>{channel}</small>
            </button>)}
        </div>
      </section>)}
    {selection && <CaseDialog selection={selection} select={select}/>}
  </>
}

export default function App() {
  const [page, setPage] = useState(current)
  const [platform, setPlatform] = useState("youtube")
  useEffect(()=>{
    function navigate() {
      setPage(current())
      window.scrollTo(0,0)
    }
    window.addEventListener("hashchange",navigate)
    return ()=>window.removeEventListener("hashchange",navigate)
  },[])
  return <>
    <Masthead page={page}/>
    <main className="wrap" key={page}>
      {page==="overview" && <Overview/>}
      {page==="analytics" && <Analytics accounts={accounts} platform={platform} select={setPlatform}/>}
      {page==="brands" && <Brands/>}
      {page==="signature-formats" && <Formats/>}
    </main>
    <footer><div className="wrap">
      <a href={"mailto:"+email}>{email} <FiArrowUpRight/></a>
      <button onClick={()=>window.scrollTo(0,0)}>Back to top <FiArrowUp/></button>
    </div></footer>
  </>
}
