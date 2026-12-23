import kit from "./media-kit.json" with { type: "json" }

// Public post snapshots, Dec 22, 2026. Each result belongs to one linked
// post. Instagram carousel engagement belongs to the entire carousel.
// Display Instagram's rounded like counts as reported. Omit missing data.
const base = "./case-studies/"
const marks = Object.fromEntries(kit.logos.map(item=>[item.name,item.img]))
const video = file => base + file + ".mp4"
const ig = (file,views,likes,comments) => ({
  file:file ? video(file) : null, stats:{views,likes,comments}
})
const tt = (file,views,likes,comments,shares) => ({file:video(file),stats:{views,likes,comments,shares}})
const yt = (views,likes,comments) => ({stats:{views,likes,comments},wide:true})

const campaigns = {
  "Lay’s":{...ig("ig0",51248,3309,41), headline:"Take On Me", blurb:"Crash Adams reimagined a-ha’s hit for Lay’s Canada, giving White Cheddar its own pop soundtrack."},
  "Old Spice":{...ig("ig1",88320,6651,116), headline:"In the studio", blurb:"A recording session takes a turn when an artist arrives with the Old Spice Gentleman’s Collection."},
  // TikTok post analytics, Aug 16–22, 2022. The player uses the campaign export.
  KFC:{file:video("kfc-spot"),poster:base+"kfc.jpg",headline:"Crash Adams × KFC",blurb:"A short comedy spot for KFC.",
    postLabel:"TikTok",resultsPeriod:"Aug 16–22, 2022",stats:{views:"2.3M",reach:1880181,likes:"26.3K"}},
  "Qatar Airlines":{...ig("ig3",12383054,"807K",2285),name:"Qatar Airways",headline:"Destination in Doha",blurb:"A flight attendant asks Emilio Piano to play “Destination” at Hamad International Airport. Crash Adams join him for a surprise performance."},
  Nissan:{...ig("ig4",13850,267,3),headline:"The JUNO Awards",blurb:"Nissan Canada brought Crash Adams to the 2024 JUNO Awards red carpet."},
  "Dubai Tourism Board":{...tt("dubai",10800000,919000,2167,4790),logo:marks["Dubai Travel Board"],headline:"Right Foot First",blurb:"Sandra Sahi joins Crash Adams for a freestyle on the streets of Dubai."},
  "W Hotels":{...ig("ig6",131431,9213,69),headline:"Above Hong Kong",blurb:"Crash Adams show how a rooftop pool performance at W Hong Kong looks on set and through the camera."},
  // The original Reel cannot be embedded. Use the band's stage camera
  // for playback and keep the figures attributed to the linked Reel.
  "US Open":{...ig("us-open",138426,5973,51),logo:base+"us-open.svg",headline:"Live at the US Open",blurb:"A view from the stage as Crash Adams perform at the US Open.",postLabel:"Original Instagram Reel"},
  "RW & Co":{...tt("rw",12700000,629800,6562,20500),name:"RW&CO.",logo:base+"rwco.svg",headline:"New Heart",blurb:"Crash Adams take the stage in RW&CO. suits for a live performance of “New Heart.”"},
  "Chicago Cubs":{file:video("ig9"),headline:"First pitch",blurb:"We were the special guests for the first pitch at the Chicago Cubs game."},
  // The old TikTok share URL redirects to the homepage. Use the band's
  // campaign export for playback and the official YouTube post for metrics.
  HSBC:{...yt(1329890,40385,297),file:video("hsbc"),wide:false,headline:"Guess our song",blurb:"Can a stranger pick the Crash Adams song and win a cash prize?",
    url:"https://www.youtube.com/watch?v=yU87LL9GJLU",poster:base+"hsbc-cover.jpg"},
  "Vaughan Mills":{...ig("ig11",5667795,"665K",714),logo:base+"vaughan.jpg",headline:"Optimist",blurb:"Crash Adams bring “Optimist” to Vaughan Mills."},
  Meta:{...ig("ig12",301144,"14K",159),headline:"Good Side",blurb:"Crash Adams teamed up with Meta for the release of “Good Side.”"}
}

const performances = {
  "NpDXBwPkr2w":{...yt(313285,1435),postLabel:"Full YouTube broadcast",name:"Hong Kong NYE",logo:marks["Hong Kong Tourism Board"],blurb:"Crash Adams headlined Hong Kong’s official New Year’s Eve celebration.",impact:"39M",impactLabel:"Estimated TV viewers"},
  "dngyZZkyOyU":{...yt(954315,12354),name:"America’s Got Talent",blurb:"Crash Adams perform an original song on NBC’s America’s Got Talent.",logo:base+"agt.png"},
  "PS2mxYk-Tfo":{...yt(3583968,28482),name:"Dubai Tourism",logo:marks["Dubai Travel Board"]},
  "CqmGci-v_t8":{...ig(null,null,8286,92),photo:true,name:"Google Store",logo:marks.Google,carousel:true},
  "DE1bR5Dg51c":{...ig("ig17",54986,4161,74),name:"AIA Carnival",logo:base+"aia.svg"},
  "lWk_yYHbFBM":{...yt(226893,6816),name:"YouTube Music Nights",logo:marks.YouTube},
  "7401954904463412513":{...tt("ig3",17200000,978900,6592,8846),name:"Qatar Airways",logo:marks["Qatar Airways"]},
  "C9deomGPHmH":{...ig("ig20",45014,4213,266),name:"Canada Day",wordmark:"Toronto",blurb:"Crash Adams headlined the Canada Day celebrations in Toronto.",impact:"20K+",impactLabel:"Live attendees"},
  "GOF3gb8Cl4Y":{...yt(27039,393),name:"Lido Connect",logo:base+"lido.png"},
  "7095894769997516037":{name:"Toronto Maple Leafs",logo:base+"leafs.svg",
    file:video("leafs"),stats:{views:100800,likes:2673}},
  "jRsVk7hMVGQ":{...yt(19795917,678364,1940),wide:false,name:"San Jose Sharks",logo:marks["San Jose Sharks"]},
  "ku1zZfNbTNk":{...yt(5712280,33250),name:"Rixos Hotels",logo:marks["Rixos Hotels"]},
  "UstphUMqDoU":{...yt(1365,29),name:"Singapore NYE",wordmark:"Singapore",blurb:"Crash Adams headlined Singapore’s official New Year’s Eve celebration.",impact:"5M",impactLabel:"Estimated TV viewers"}
}

function postId(url){
  const u = new URL(url)
  return u.searchParams.get("v") || u.pathname.split("/").filter(Boolean).at(-1)
}
function study(item, details){
  const url = details.url || item.url
  const id = postId(url)
  const name = details.name || item.title
  const platform = url.includes("youtube.com") ? "YouTube" :
    url.includes("tiktok.com") ? "TikTok" : url.includes("instagram.com") ? "Instagram" : "Google Drive"
  const start = platform==="YouTube" ? parseInt(new URL(url).searchParams.get("t"),10) || 0 : 0
  const file = details.file || (platform==="YouTube" ? video(id) : null)
  const poster = item.thumbnail?.replace(/^\.\/thumbnails\/(Canda-day|AIA)\.png$/, "./responsive/$1.jpg")
  return {name,logo:marks[name],headline:item.title,blurb:item.description,poster,
    ...details,id,platform,url,file,start}
}

export const campaignCases = kit.campaigns.map(item=>study(item,campaigns[item.title]))
export const performanceCases = kit.shows.map(item=>study(item,performances[postId(item.url)]))

// Keep audience figures and outbound links tied to the original post,
// even when the local player uses a matching cut from another platform.
const performanceVideo = id => "./performances/"+id+".mp4"
export const formats = kit.formats.map(format=>({
  ...format,
  clips:format.clips.map(clip=>({
    ...clip, headline:clip.title, name:format.title, platform:clip.network,
    file:performanceVideo(clip.id)
  }))
}))

export const featured = formats.map(({title,exampleId,exampleTitle,clips}) =>
  clips.find(clip=>clip.id===exampleId) || {
    id:exampleId, headline:exampleTitle.replace(/^Watch /,""), name:title,
    channel:"Crash Adams", platform:"YouTube", file:performanceVideo(exampleId),
    url:"https://www.youtube.com/shorts/"+exampleId
  }
)

export const pressVideos = kit.press.filter(item=>item.url.includes("youtube.com")).map(item=>{
  const id=postId(item.url)
  return {
    id, file:video(id), url:item.url, poster:item.img, wide:true,
    name:"In the press", headline:item.title, channel:"Crash Adams", platform:"YouTube"
  }
})
