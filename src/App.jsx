// @ts-nocheck
"use client"

import { useEffect, useMemo, useState } from "react"
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, PieChart, Pie, Cell, Tooltip } from "recharts"
import { FaYoutube, FaTiktok, FaInstagram, FaSnapchatGhost, FaFacebook } from "react-icons/fa"
import { MdEmail } from "react-icons/md"
import { analyticsStatus, metadataFromRow, metricNumber } from "./analytics-status.js"

// =====================
// Dashboard Shell
// =====================
function DashboardShell({ children, isLoading = false }) {
  return (
    <div className="dashboard-backstage min-h-screen">
      <header className="dashboard-masthead">
        <div className="dashboard-mast-inner">
          <a href="#overview" className="dashboard-wordmark">Crash Adams</a>
          <span className="dashboard-edition">Partner media kit</span>
          <a className="dashboard-mast-cta" href="mailto:crashadamsmusic@crashadamsmusic.com">Contact</a>
        </div>
      </header>
      <main aria-busy={isLoading}>{children}</main>
    </div>
  )
}

// =====================
// Tiny UI primitives
// =====================
const Card = ({ className = "", style, children, ...props }) => (
  <div className={`rounded-2xl border ${className}`} style={style} {...props}>
    {children}
  </div>
)
const CardContent = ({ className = "", children }) => <div className={`p-6 ${className}`}>{children}</div>

// =====================
// Utils
// =====================
const fmtShort = (n) => {
  if (n === null || n === undefined || n === "") return "—"
  const num = Number(n)
  if (Number.isNaN(num)) return String(n)
  if (num >= 1_000_000_000) return (num / 1_000_000_000).toFixed(1) + "B"
  if (num >= 1_000_000) return (num / 1_000_000).toFixed(1) + "M"
  if (num >= 1_000) return (num / 1_000).toFixed(1) + "k"
  return num.toLocaleString()
}
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const safeNum = (v, fallback = 0) => {
  const n = typeof v === "string" && v.trim() === "" ? Number.NaN : Number(v)
  return Number.isFinite(n) ? n : fallback
}
const makeBg = (solid, grad) =>
  grad && grad.enabled && grad.from && grad.to
    ? `linear-gradient(${grad.angle || 0}deg, ${grad.from}, ${grad.to})`
    : solid

// =====================
// Theme / Constants
// =====================
const PLATFORM_ORDER = ["youtube", "tiktok", "tik_tok_backup", "facebook", "instagram", "snapchat"]

const PLATFORM_LABEL = {
  youtube: "YouTube",
  tiktok: "TikTok",
  tik_tok_backup: "TikTok network",
  facebook: "Facebook",
  instagram: "Instagram",
  snapchat: "Snapchat",
}

const PLATFORM_ICON = {
  youtube: <FaYoutube className="text-red-600 text-[24px]" />,
  tiktok: <FaTiktok className="text-black text-[24px]" />,
  tik_tok_backup: <img src="/favicon.png" alt="Tik Tok Backup Page" className="w-8 h-8" />,
  facebook: <FaFacebook className="text-blue-600 text-[24px]" />,
  instagram: <FaInstagram className="text-pink-500 text-[24px]" />,
  snapchat: <FaSnapchatGhost className="text-yellow-400 text-[24px]" />,
}

const PLATFORM_LINKS = {
  youtube: "https://www.youtube.com/channel/UCAxCk_CU0lnz6vJyslY9-Tw",
  tiktok: "https://www.tiktok.com/@crashadams?lang=en",
  tik_tok_backup: "https://www.tiktok.com/@crashadams?lang=en",
  instagram: "https://www.instagram.com/crashadams/",
  facebook: "https://www.facebook.com/crashadamsmusic/",
  snapchat: "https://www.snapchat.com/@crashadamsmusic?locale=en-US",
}

const SHEETDB_BASE = "https://sheetdb.io/api/v1/mmgeqfh42js03"

const VIEW_KEYS = ["overview", "analytics", "brands"]
const currentView = () => VIEW_KEYS.includes(window.location.hash.slice(1)) ? window.location.hash.slice(1) : "overview"

async function loadAllAnalytics() {
  const sheets = ["stats", "gender", "ages", "countries"]
  const [statsRes, genderRes, agesRes, countriesRes] = await Promise.all(sheets.map(async sheet => {
    const response = await fetch(`${SHEETDB_BASE}?sheet=${sheet}`, { cache: "no-store", signal: AbortSignal.timeout(12000) })
    if (!response.ok) throw new Error("Published analytics feed unavailable")
    const rows = await response.json()
    if (!Array.isArray(rows)) throw new Error("Published analytics feed returned an invalid snapshot")
    return rows
  }))
  if (!statsRes.some(row => PLATFORM_ORDER.includes(row.platform))) throw new Error("Published analytics snapshot is empty")
  const result = {}
  statsRes.forEach(row => {
    result[row.platform] = {
      username: "@crashadams", avatar: "",
      meta: metadataFromRow(row),
      stats: {
        followers: metricNumber(row.followers),
        engagementRate: metricNumber(row.engagementRate),
        totalImpressions: metricNumber(row.totalImpressions),
        shares: metricNumber(row.shares),
        views: metricNumber(row.views),
        likes: metricNumber(row.likes),
        comments: metricNumber(row.comments),
        averageStoryViews: metricNumber(row.averageStoryViews),
      },
      gender: null, ages: [], countries: [],
    }
  })
  genderRes.forEach(row => { if (result[row.platform] && metricNumber(row.male) != null && metricNumber(row.female) != null && metricNumber(row.male) + metricNumber(row.female) > 0) result[row.platform].gender = { male: Number(row.male), female: Number(row.female) } })
  agesRes.forEach(row => { if (result[row.platform] && metricNumber(row.value) != null) result[row.platform].ages.push({ range: row.range, value: metricNumber(row.value) }) })
  countriesRes.forEach(row => { if (result[row.platform] && metricNumber(row.value) != null) result[row.platform].countries.push({ name: row.name, value: metricNumber(row.value) }) })
  return result
}
// =====================
// Default Config
// =====================
const DEFAULT_CONFIG = {
  customColors: {
    primary: "#766022",
    secondary: "#b18a37",
    pageBg: "#f2f0ea",
    pageBgGradient: { enabled: false, from: "#151411", to: "#211f19", angle: 0 },
    cardBg: "#fcfaf4",
    cardBgGradient: { enabled: false, from: "#211f19", to: "#f3f4f6", angle: 0 },
    border: "#d9d3c5",
    text: "#1c1b17",
    muted: "#59554b",
    highlightIconBg: "#eee3c4",
  },
  profile: { displayName: "CRASH ADAMS", photo: "./ProfilePicture.jpeg" },
  platform: "youtube",
  labels: {
    heading: "Audience analytics",
    followers: "Followers",
    engagement: "Engagement",
    totalImpressions: "Total Impressions",
    shares: "Shares",
    views: "Views",
    likes: "Likes",
    comments: "Comments",
    averageStoryViews: "Average Story Views",
    gender: "Gender",
    ageGender: "Age and Gender",
    topCountries: "Top Countries",
  },
  tagVideos: {
    featured: [
      {
        title: "Lays",
        url: "https://www.instagram.com/reel/Cu2gKKProiB/?igsh=NTc4MTIwNjQ2YQ==",
        description: "",
        thumbnail: "./thumbnails/Lays.png",
      },
      {
        title: "Old Spice",
        url: "https://www.instagram.com/reel/CqtUyPWgJ0C/?igsh=NTc4MTIwNjQ2YQ==",
        description: "",
        thumbnail: "./thumbnails/OldSpice.jpg",
      },
      {
        title: "KFC",
        url: "https://drive.google.com/file/d/1-ncm5Rs9t86-6QWw06l3ERkRMl3NAsIo/view?usp=sharing",
        description: "",
      },
      {
        title: "Qatar Airlines",
        url: "https://www.instagram.com/reel/C-iJ8fmoeVn/?hl=en",
        description: "",
        thumbnail: "./thumbnails/Qatar.png",
      },
      {
        title: "Nissan",
        url: "https://www.instagram.com/reel/C48O17bLphn/?igsh=NTc4MTIwNjQ2YQ==",
        description: "",
        thumbnail: "./thumbnails/Nissan.png",
      },
      {
        title: "Dubai Tourism Board",
        url: "https://www.tiktok.com/@crashadamsbackup/video/7396452328678886702",
        description: "",
        thumbnail: "./thumbnails/DubaiToursim.png",
      },
      {
        title: "W Hotels",
        url: "https://www.instagram.com/reel/DFCxRSkxy4m/?igsh=NTc4MTIwNjQ2YQ==",
        description: "",
        thumbnail: "./thumbnails/W-hotels.png",
      },
      {
        title: "US Open",
        url: "https://www.instagram.com/reel/CwtYLy8vyi1/?igsh=NTc4MTIwNjQ2YQ==",
        description: "",
        thumbnail: "./thumbnails/US-Open.png",
      },
      {
        title: "RW & Co",
        url: "https://www.tiktok.com/@crashadams/video/7535688521193934136?lang=en",
        description: "",
        thumbnail: "./thumbnails/RW.png",
      },
      {
        title: "Chicago Cubs",
        url: "https://www.instagram.com/p/DK7s4UmyR20/?img_index=2&igsh=NTc4MTIwNjQ2YQ==",
        description: "",
        thumbnail: "./thumbnails/Chicago.png",
      },
      {
        title: "HSBC",
        url: "https://www.tiktok.com/t/ZP8SqQHou/",
        description: "",
        thumbnail: "./thumbnails/HSBC.jpg",
      },
      {
        title: "Vaughan Mills",
        url: "https://www.instagram.com/reel/DCBXgcixRMK/?igsh=NTc4MTIwNjQ2YQ==",
        description: "",
        thumbnail: "./thumbnails/VaughanMills.png",
      },
      {
        title: "Meta",
        url: "https://www.instagram.com/reel/C1_SSnuAOJH/?igsh=NTc4MTIwNjQ2YQ==",
        description: "",
        thumbnail: "./thumbnails/Meta.jpg",
      },
    ],
    moreFeatured: [
      {
        title: "New Year's Eve 2025 @ Hong Kong",
        url: "https://www.youtube.com/watch?v=NpDXBwPkr2w",
        description: "Headlined Hong Kong's official NYE celebration, reaching an estimated 39M TV viewers.",
      },
      { title: "NBC: America’s Got Talent", url: "https://www.youtube.com/watch?v=dngyZZkyOyU&t=5s", description: "" },

      {
        title: "Dubai Tourism Music Videos",
        url: "https://www.youtube.com/watch?v=PS2mxYk-Tfo",
        description: "Partnered with Dubai Tourism to create and film two music videos in Dubai.",
      },
      {
        title: "Google Store Pop-Up @ New York",
        url: "https://www.instagram.com/p/CqmGci-v_t8/?img_index=6&igsh=NTc4MTIwNjQ2YQ==",
        description: "Surprise pop-up at the Google Store Chelsea; reached venue capacity.",
        thumbnail: "./thumbnails/Google-Store.png",
      },
      {
        title: "AIA Carnival Secret Performance @ Hong Kong",
        url: "https://www.instagram.com/reel/DE1bR5Dg51c/?igsh=NTc4MTIwNjQ2YQ==",
        description: "Fan scavenger hunt ending in a surprise live performance.",
        thumbnail: "./thumbnails/AIA.png",
      },
      {
        title: "YouTube Music Nights @ Harbour City, Hong Kong",
        url: "https://www.youtube.com/watch?v=lWk_yYHbFBM&t=1495s",
        description: "Contest with a special 30-min set overlooking the marina.",
      },
      {
        title: "Qatar Airport Flash Mob",
        url: "https://www.tiktok.com/@emiliopiano/video/7401954904463412513",
        description: "Surprise performance with Qatar Airways and Emilio Piano at DOH.",
        thumbnail: "./thumbnails/Qatar2.png",
      },
      {
        title: "Canada Day Celebration @ Toronto",
        url: "https://www.instagram.com/reel/C9deomGPHmH/?igsh=NTc4MTIwNjQ2YQ==",
        description: "Headlined for 20k+ attendees.",
        thumbnail: "./thumbnails/Canda-day.png",
      },
      {
        title: "Lido Connect 'Secret Busking' @ Thailand",
        url: "https://www.youtube.com/watch?v=GOF3gb8Cl4Y",
        description: "Secret location busking-style pop-up in Bangkok.",
      },
      {
        title: "TikTok Canada & Toronto Maple Leafs Parking Lot Party",
        url: "",
        description: "Headlined pre-game parking lot party for Leafs playoff home opener.",
        allowPhoto: true,
      },
      {
        title: "San Jose Sharks Intermission Performance",
        url: "https://www.youtube.com/shorts/jRsVk7hMVGQ",
        description: "Intermission performance at Sharks home opener.",
      },
      {
        title: "Rixos Hotels - Hotel Party Music Video",
        url: "https://www.youtube.com/watch?v=ku1zZfNbTNk",
        description: "Partnered with Dubai Tourism to create and film two music videos in Dubai.",
      },
      {
        title: "New Years Eve 2024 @ Singapore",
        url: "https://www.youtube.com/watch?v=UstphUMqDoU",
        description: "Headlined Singapore's official NYE celebration, broadcast to an estimated 5M TV viewers.",
      },

    ],
  },
  bioText: `Crash Adams is a Toronto-based pop duo made up of childhood friends Rafaele "Crash"Massarelli and Vince "Adams" Sasso. They've built a dedicated fanbase and launched asuccessful music career by leveraging their ability to go insanely viral through fun and authenticcontent.Their music is an infectious blend of pop and pop-rock, defined by catchy hooks andfeel-good, cinematic storytelling. In 2025/26, they’ll expand their viral short-form series while taking fans on the road—sharingconcert footage, press moments, tour life, and the process of creating music and videos.Rafaele and Vince bring fans closer by showing both the highs of performing and thebehind-the-scenes of their journey`,
  highlights: [
    { emoji: "📱", bold: "Top 5", text: " Most Viewed Artist in Canada on TikTok" },
    { emoji: "🌟", bold: "Featured", text: " on America’s Got Talent" },
    { emoji: "🏆", bold: "2025 Juno Nominee", text: " for “Group Of The Year”" },
    {
      emoji: "🤝",
      bold: "Notable Content Collabs Include:",
      text: " Victoria Justice, JVKE, Emilio Piano, Huddy, America’s Got Talent",
    },
  ],
  brandCollabs: {
    title: "NOTABLE BRAND COLLABS:",
    logos: [
      { name: "Meta", img: "https://cdn.simpleicons.org/meta" },
      { name: "YouTube", img: "https://upload.wikimedia.org/wikipedia/commons/b/b8/YouTube_Logo_2017.svg" },
      { name: "Google", img: "https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" },
      {
        name: "Old Spice",
        img: "./Old_Spice_logo_OldSpice.png",
      },
      {
        name: "Qatar Airways",
        img: "./qatar-airways-logo.png",
      },
      {
        name: "Xbox",
        img: "./xbox-9-logo-png-transparent.png",
      },
      { name: "Snapchat", img: "https://upload.wikimedia.org/wikipedia/it/c/c4/Snapchat_logo.svg" },
      {
        name: "TikTok",
        img: "./tiktok.png",
      },
      {
        name: "KFC",
        img: "./KFC_logo.svg.png",
      },
      {
        name: "Dubai Travel Board",
        img: "https://i0.wp.com/www.matjoez.com/wp-content/uploads/2017/11/tourism-dubai-logo.png?fit=765%2C402&ssl=1",
      },
      {
        name: "Hong Kong Tourism Board",
        img: "https://upload.wikimedia.org/wikipedia/en/thumb/c/c0/HKTourismBoard.svg/250px-HKTourismBoard.svg.png",
      },
      {
        name: "HSBC",
        img: "./HSBC_Logo_2018.png",
      },
      {
        name: "TD Bank",
        img: "./td-canada.png",
      },
      { name: "Nissan", img: "https://upload.wikimedia.org/wikipedia/commons/2/23/Nissan_2020_logo.svg" },
      {
        name: "W Hotels",
        img: "./W-hotels.png",
      },
      { name: "The Standard Hotels", img: "./The_Standard_logo.webp" },
      {
        name: "Doc Martens",
        img: "./Dr.-Martens-logo.png",
      },
      {
        name: "Miller Genuine Draft",
        img: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcS9Y0YbpJOZBhgdJyJNwnXCMlk7JMVehGnQcw&s",
      },
      { name: "Harry Rosen", img: "./HareyRosen.png" },
      {
        name: "Fortnite",
        img: "./Fortnite.webp",
      },
      { name: "San Jose Sharks", img: "https://upload.wikimedia.org/wikipedia/en/3/37/SanJoseSharksLogo.svg" },
      { name: "NHL", img: "https://upload.wikimedia.org/wikipedia/en/3/3a/05_NHL_Shield.svg" },
      {
        name: "Chicago Cubs",
        img: "./Chicago_Cubs_logo.svg.png",
      },
      { name: "Rixos Hotels", img: "https://upload.wikimedia.org/wikipedia/fr/c/c3/RIXOS-HOTELS-Logo.jpg" },
      {
        name: "Fender",
        img: "./fender-red-large.jpg",
      },
    ],
  },
  press: {
    title: "NOTABLE PRESS:",
    articles: [
      {
        title: " NBC: America’s Got Talent",
        url: "https://www.nbc.com/nbc-insider/all-about-crash-adams-agt",
        img: "./NBC.jpg",
      },
      {
        title: "Rolling Stone",
        url: "https://www.rollingstone.com/music/music-features/shakira-olivia-rodrigo-future-metro-boomin-songs-you-need-to-know-1234992889/",
        img: "./ROLLING-STONE.jpeg",
      },
      { title: "Sirius XM Hits 1", url: "https://www.youtube.com/watch?v=U7aM5iBp5co", img: "./SIRIUS-XM.jpg" },
      {
        title: "Billboard",
        url: "https://ca.billboard.com/music/pop/new-and-upcoming-canadian-releases-crash-adams-sum-41-good-kid-more",
        img: "./BILLBOARD.webp",
      },
      { title: "The Zach Sang Show", url: "https://www.youtube.com/watch?v=fenyzc8axtc", img: "./ZACH-SANG.jpg" },
      {
        title: "TMRW MAG",
        url: "https://www.tmrwmagazine.com/en/news/crash-adams-looks-out-for-the-little-guy",
        img: "./TMRW-MAG.jpg",
      },
    ],
  },
}

// =====================
// Per-platform stats
// =====================
// =====================
// Shape guards & normalization
// =====================
const ensurePlatformShape = (p) => ({
  username: p?.username ?? "@crashadams",
  avatar: p?.avatar ?? "",
  meta: p?.meta ?? {},
  stats: Object.fromEntries(
    ["followers", "engagementRate", "totalImpressions", "shares", "views", "likes", "comments", "averageStoryViews"]
      .map(key => [key, metricNumber(p?.stats?.[key])])
  ),
  gender: p?.gender ? { male: clamp(p.gender.male, 0, 100), female: clamp(p.gender.female, 0, 100) } : null,
  ages: (p?.ages || []).map(r => ({ range: String(r.range), value: clamp(r.value, 0, 100) })),
  countries: (p?.countries || []).map(r => ({ name: String(r.name), value: clamp(r.value, 0, 100) })),
})

const ensurePlatformData = (pd) => {
  const base = pd || {}
  const next = {}
  PLATFORM_ORDER.forEach((k) => {
    next[k] = ensurePlatformShape(base[k])
  })
  return next
}

// =====================
// Video Helpers
// =====================
function toEmbed(url) {
  if (!url) return ""
  // YouTube shorts
  const ytShort = url.match(/youtube\.com\/shorts\/([A-Za-z0-9_-]{6,})/)
  if (ytShort) return `https://www.youtube.com/embed/${ytShort[1]}?modestbranding=1&rel=0&showinfo=0`
  // YouTube regular
  const yt = url.match(/(?:youtu\.be\/|v=)([A-Za-z0-9_-]{6,})/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}?modestbranding=1&rel=0&showinfo=0`
  // TikTok
  const tiktok = url.match(/tiktok\.com\/@[\w.-]+\/video\/(\d+)/)
  if (tiktok) return `https://www.tiktok.com/embed/v2/${tiktok[1]}?lang=en-US`
  // Instagram Reel
  const igReel = url.match(/instagram\.com\/reel\/([A-Za-z0-9_-]+)/)
  if (igReel)
    return `https://www.instagram.com/p/${igReel[1]}/embed/captioned/?cr=1&v=14&wp=1080&rd=https%3A%2F%2Fwww.instagram.com&rp=%2Fp%2F${igReel[1]}%2F#%7B%22ci%22%3A0%2C%22os%22%3A0%7D`
  // Instagram Post
  const igPost = url.match(/instagram\.com\/p\/([A-Za-z0-9_-]+)/)
  if (igPost)
    return `https://www.instagram.com/p/${igPost[1]}/embed/captioned/?cr=1&v=14&wp=1080&rd=https%3A%2F%2Fwww.instagram.com&rp=%2Fp%2F${igPost[1]}%2F#%7B%22ci%22%3A0%2C%22os%22%3A0%7D`

  return url
}
const getVideoDesc = (item) => item?.desc ?? item?.description ?? ""

// Updated VideoGallery function with thumbnail support for TikTok/Instagram
function VideoGallery({ links = [], colors, itemTitleBold = false, itemTitleColor }) {
  const c = {
    muted: DEFAULT_CONFIG.customColors.muted,
    border: DEFAULT_CONFIG.customColors.border,
    _cardBg: DEFAULT_CONFIG.customColors.cardBg,
    ...colors,
  }

  const isTikTokOrInstagram = (url) => {
    return url && (url.includes("tiktok.com") || url.includes("instagram.com"))
  }
  const isYouTube = (url) => {
    return url && (url.includes("youtube.com") || url.includes("youtu.be"))
  }
  const getThumbnailPath = (item) => {
    return item.thumbnail || "./thumbnails/default.jpg"
  }

  const videoOnlyLinks = links.filter((item) => {
    if (!item.url) return false
    return (
      item.url.includes("youtube.com") ||
      item.url.includes("youtu.be") ||
      item.url.includes("tiktok.com") ||
      item.url.includes("instagram.com")
    )
  })

  const tiktokIgVideos = videoOnlyLinks.filter(
    (item) => item.url && (item.url.includes("tiktok.com") || item.url.includes("instagram.com")),
  )
  const youtubeVideos = videoOnlyLinks.filter(
    (item) => item.url && (item.url.includes("youtube.com") || item.url.includes("youtu.be")),
  )
  const otherVideos = videoOnlyLinks.filter(
    (item) =>
      !item.url ||
      (!item.url.includes("tiktok.com") &&
        !item.url.includes("instagram.com") &&
        !item.url.includes("youtube.com") &&
        !item.url.includes("youtu.be")),
  )

  const renderVideoItem = (item, i, isVertical = false) => {
    const isTikTokIg = isTikTokOrInstagram(item.url)
    const isYT = isYouTube(item.url)
    const thumbnailPath = getThumbnailPath(item)

    return (
      <div key={i} className="flex flex-col gap-1">
        <div
          className={`text-[16px] line-clamp-1 ${itemTitleBold ? "font-semibold" : ""}`}
          style={{ color: itemTitleColor ?? c.muted }}
        >
          {item.title}

        </div>


        <div
          className={`w-full ${isVertical ? "h-80" : "h-40 md:h-60"} rounded-md overflow-hidden border flex items-center justify-center relative group cursor-pointer`}
          style={{ borderColor: c.border, background: c._cardBg }}
          onClick={() => {
            if (item.url) {
              window.open(item.url, "_blank", "noopener,noreferrer")
            }
          }}
        >
          {item.url ? (
            <>
              {isTikTokIg ? (
                <div className="relative w-full h-full">
                  <img
                    src={thumbnailPath || "/placeholder.svg"}
                    alt={item.title || "Video thumbnail"}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = "./thumbnails/default.jpg"
                    }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
                    <div className="w-12 h-12 bg-white/90 rounded-full flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                      <svg className="w-6 h-6 text-gray-800 ml-1" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  </div>
                  <div className="absolute top-2 right-2 px-2 py-1 bg-black/70 text-white text-xs rounded">
                    {item.url.includes("tiktok.com") ? "TikTok" : "Instagram"}
                  </div>
                </div>
              ) : isYT ? (
                <div className="relative w-full h-full">
                  <iframe
                    title={`video-${i}`}
                    src={toEmbed(item.url)}
                    className="w-full h-full"
                    sandbox="allow-scripts allow-same-origin allow-presentation"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    style={{ border: "none" }}
                  />

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="absolute inset-0 z-10"
                  >
                    <span className="sr-only">Watch on YouTube</span>
                  </a>
                </div>

              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs" style={{ color: c.muted }}>
                  Video not supported
                </div>
              )}
            </>
          ) : (
            <div className="w-full h-full flex items-center justify-center text-xs" style={{ color: c.muted }}>
              No video
            </div>
          )}
        </div>

        {getVideoDesc(item) && (
          <div className="text-xs leading-snug mt-1" style={{ color: c.muted }}>
            {getVideoDesc(item)}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* TikTok/Instagram Videos - Vertical Layout with Thumbnails */}
      {tiktokIgVideos.length > 0 && (
        <div>
          <div className="text-sm font-medium mb-3" style={{ color: c.muted }}>
            TikTok & Instagram
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-3">
            {tiktokIgVideos.map((item, i) => renderVideoItem(item, `tiktok-${i}`, true))}
          </div>
        </div>
      )}

      {/* Other Videos */}
      {otherVideos.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {otherVideos.map((item, i) => renderVideoItem(item, `other-${i}`))}
        </div>
      )}

      {/* YouTube Videos - Horizontal Layout with Embeds */}
      {youtubeVideos.length > 0 && (
        <div>
          <div className="text-sm font-medium mb-3" style={{ color: c.muted }}>
            YouTube
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {youtubeVideos.map((item, i) => renderVideoItem(item, `youtube-${i}`))}
          </div>
        </div>
      )}

      <div className="text-[11px]" style={{ color: c.muted }}>
        Note: YouTube videos are embedded. TikTok/Instagram show thumbnails - click to open original video.
      </div>
    </div>
  )
}

// =====================
// Stat & Info Sections
// =====================
function StatCard({ label, value, suffix, colors }) {
  return (
    <Card
      className="border shadow-md"
      style={{ background: colors._cardBg, borderColor: colors.border, color: colors.text }}
    >
      <CardContent>
        <div className="text-[10px] uppercase tracking-widest" style={{ color: colors.muted }}>
          {label}
        </div>
        <div className="mt-2 text-3xl font-semibold">
          {fmtShort(value)}
          {suffix || ""}
        </div>
      </CardContent>
    </Card>
  )
}

function HighlightsGrid({ items = [], colors = {} }) {
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {items.map((it, i) => (
        <div key={i} className="flex items-start gap-3">
          <div
            className="h-10 w-10 rounded-full flex items-center justify-center shrink-0 shadow-md"
            style={{ background: DEFAULT_CONFIG.customColors.highlightIconBg }}
          >
            <span className="text-lg">{it.emoji}</span>
          </div>
          <div className="text-sm leading-5" style={{ color: colors.text }}>
            <span className="font-semibold">{it.bold}</span>
            <span> {it.text}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function BrandCollabsSection({ cfg = DEFAULT_CONFIG.brandCollabs, colors }) {
  const border = { borderColor: colors.border }
  return (
    <Card className="shadow-md" style={{ background: colors._cardBg, ...border }}>
      <CardContent>
        <h2
          className="text-xl font-bold tracking-wide mb-4 border-b pb-2 uppercase"
          style={{ color: colors.text, borderColor: colors.border }}
        >
          {cfg.title}
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-6 items-center justify-items-center">
          {(cfg.logos || []).map((l, idx) => (
            <div key={idx} className="w-28 h-16 flex items-center justify-center">
              {l.img ? (
                <img
                  src={l.img || "/placeholder.svg"}
                  alt={l.name}
                  className="max-w-[100px] max-h-[40px] object-contain"
                />
              ) : (
                <div className="text-sm font-semibold text-center" style={{ color: colors.text }}>
                  {l.name}
                </div>
              )}
            </div>
          ))}
          {(!cfg.logos || cfg.logos.length === 0) && (
            <div className="text-sm" style={{ color: colors.muted }}>
              Logos coming soon.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function PressSection({ cfg = DEFAULT_CONFIG.press, colors }) {
  const border = { borderColor: colors.border }
  return (
    <Card className="shadow-md" style={{ background: colors._cardBg, ...border }}>
      <CardContent>
        <h2
          className="text-xl font-bold tracking-wide mb-4 border-b pb-2 uppercase"
          style={{ color: colors.text, borderColor: colors.border }}
        >
          {cfg.title}
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {(cfg.articles || []).map((a, idx) => (
            <a
              key={idx}
              href={a.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block border rounded-lg overflow-hidden hover:shadow-md transition"
              style={{ borderColor: colors.border }}
            >
              {a.img && (
                <div className="aspect-[16/9] w-full bg-white border-b" style={{ borderColor: colors.border }}>
                  <img src={a.img || "/placeholder.svg"} alt={a.title} className="w-full h-full object-center" />
                </div>
              )}
              <div className="p-4">
                <div className="font-semibold mb-2" style={{ color: colors.text }}>
                  {a.title}
                </div>
                <div className="text-sm break-all" style={{ color: colors.muted }}>
                  {a.url}
                </div>
              </div>
            </a>
          ))}
          {(!cfg.articles || cfg.articles.length === 0) && (
            <div className="text-sm" style={{ color: colors.muted }}>
              Press highlights coming soon.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// =====================
// Main Component
// =====================
function EditableAnalyticsDashboard({ onLoadingChange }) {
  const customColors = DEFAULT_CONFIG.customColors
  const profile = DEFAULT_CONFIG.profile
  const [platform, setPlatform] = useState(DEFAULT_CONFIG.platform)
  const [platformData, setPlatformData] = useState({})
  const [feedStatus, setFeedStatus] = useState("loading")
  const [labels] = useState(DEFAULT_CONFIG.labels)
  const tagVideos = DEFAULT_CONFIG.tagVideos
  const [view, setView] = useState(currentView)
  const selectView = next => {
    if (currentView() !== next) window.history.pushState(null, "", `#${next}`)
    setView(next)
  }
  useEffect(() => {
    const sync = () => setView(currentView())
    window.addEventListener("popstate", sync)
    window.addEventListener("hashchange", sync)
    return () => { window.removeEventListener("popstate", sync); window.removeEventListener("hashchange", sync) }
  }, [])
  const [imgOk, setImgOk] = useState(true)


  useEffect(() => {
    let cancelled = false
    const refresh = async () => {
      onLoadingChange(true)
      try {
        const snapshot = await loadAllAnalytics()
        if (!cancelled) { setPlatformData(snapshot); setFeedStatus("loaded") }
      } catch {
        if (!cancelled) { setPlatformData({}); setFeedStatus("unavailable") }
      } finally {
        if (!cancelled) onLoadingChange(false)
      }
    }
    refresh()
    return () => { cancelled = true }
  }, [onLoadingChange])

  const palette = useMemo(() => ["#b79768", "#f5d561", "#ad9457", "#746037", "#fff9e9"], [])
  const colors = useMemo(
    () => ({
      primary: customColors.primary || palette[1],
      secondary: customColors.secondary || palette[0],
      pageBg: customColors.pageBg || "#ffffff",
      cardBg: customColors.cardBg || "#f9fafb",
      border: customColors.border,
      text: customColors.text,
      muted: customColors.muted,
    }),
    [customColors, palette],
  )
  colors._pageBg = makeBg(colors.pageBg, DEFAULT_CONFIG.customColors.pageBgGradient)
  colors._cardBg = makeBg(colors.cardBg, DEFAULT_CONFIG.customColors.cardBgGradient || { enabled: false })

  const normalizedPlatformData = useMemo(() => ensurePlatformData(platformData), [platformData])
  const active = normalizedPlatformData[platform]
  const totalFollowers = useMemo(
    () => {
      const values = PLATFORM_ORDER.map(p => normalizedPlatformData[p]?.stats?.followers ?? null)
      return values.some(n => n == null) ? null : values.reduce((sum, n) => sum + n, 0)
    },
    [normalizedPlatformData],
  )

  const tooltipStyle = {
    background: colors._cardBg,
    border: `1px solid ${colors.border}`,
    borderRadius: 12,
    color: colors.text,
  }

  const pieData = [
    { name: "Male", value: clamp(safeNum(active?.gender?.male, 0), 0, 100) },
    { name: "Female", value: clamp(safeNum(active?.gender?.female, 0), 0, 100) },
  ]
  const status = analyticsStatus(feedStatus, active.meta)
  const barData = (active?.ages || []).map((r) => ({
    range: String(r.range || ""),
    value: clamp(safeNum(r.value, 0), 0, 100),
  }))

  return (
    <div
      className="dashboard-body min-h-screen"
      style={{
        background: colors._pageBg,
        color: colors.text,
        fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial",
      }}
    >
      <div className="dashboard-main mx-auto space-y-5">
        {/* Header */}
        <Card className="dashboard-hero overflow-hidden shadow-md" style={{ background: colors._cardBg, borderColor: colors.border }}>
          <CardContent>
            <div className="dashboard-hero-layout">
              {/* Avatar */}
              <div
                className="dashboard-portrait relative overflow-hidden shrink-0 flex items-center justify-center"
                style={{
                  background: colors.border,
                }}
              >
                {imgOk && profile.photo ? (
                  <img
                    src={profile.photo || "/placeholder.svg"}
                    alt="Crash Adams"
                    className="h-full w-full object-cover"
                    onError={() => setImgOk(false)}
                  />
                ) : (
                  <div
                    className="h-full w-full flex items-center justify-center text-xs"
                    style={{ color: colors.muted, background: "#fff" }}
                  >
                    Add
                  </div>
                )}
              </div>

              {/* Info section */}
              <div className="dashboard-hero-copy">
                <p className="dashboard-kicker">Official partner media kit</p>
                <h1 className="dashboard-title">{(profile.displayName || "Crash Adams").trim().split(/\s+/).map((word, i) => <span key={i}>{word}{i === 0 ? " " : ""}</span>)}</h1>
                <p className="dashboard-lede">Toronto-born, LA-based pop duo. Global music, street performances, and campaigns that feel like Crash Adams.</p>
                <div className="dashboard-hero-actions">
                  <a className="dashboard-primary" href="mailto:crashadamsmusic@crashadamsmusic.com">Brand inquiries <span aria-hidden="true">↗</span></a>
                </div>

              </div>
            </div>
          </CardContent>
        </Card>

                {/* Followers summary row */}
                <div className="dashboard-reach" aria-label="Audience reach">
                  {/* Followers + Views */}
                  <div className="dashboard-reach-metrics">
                    <div>
                      <div className="text-[9px] uppercase tracking-widest" style={{ color: colors.muted }}>
                        Combined account followers
                      </div>
                      <div className="dashboard-hero-number">{fmtShort(totalFollowers)}</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase tracking-widest" style={{ color: colors.muted }}>
                        Previously reported lifetime views
                      </div>
                      <div className="dashboard-hero-number">10.0B</div>
                    </div>
                  </div>

                  {/* Contact + Socials */}
                  <div className="flex flex-col sm:items-end gap-3">
                    <div className="sr-only">
                      <MdEmail className="text-[18px] shrink-0" />
                      <p className="text-xs sm:text-sm font-medium truncate">
                        Contact Us :{" "}
                        <a
                          href="mailto:crashadamsmusic@crashadamsmusic.com"
                          className="hover:underline break-all"
                        >
                          crashadamsmusic@crashadamsmusic.com
                        </a>
                      </p>
                    </div>


                    <div className="dashboard-reach-socials">
                      {PLATFORM_ORDER.filter((p) => p !== "tik_tok_backup").map((p) => (
                        <a
                          key={p}
                          href={PLATFORM_LINKS[p]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 hover:opacity-80 transition"
                        >
                          <div className="h-7 w-7 flex items-center justify-center">{PLATFORM_ICON[p]}</div>
                          <span className="text-[14px] sm:text-[16px]">
                            {fmtShort(normalizedPlatformData[p]?.stats?.followers)}
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                </div>

                {/* View Switcher */}
                <nav aria-label="Media kit pages" className="dashboard-view-nav">
                  {[
                    { id: "overview", label: "Overview" },
                    { id: "analytics", label: "Analytics" },
                    { id: "brands", label: "Brands/Performances" },
                  ].map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      role="button"
                      aria-pressed={view === b.id}
                      onClick={() => selectView(b.id)}
                      className={`px-6 py-2 cursor-pointer rounded-full border inline-flex items-center gap-1.5 ${view === b.id ? "opacity-100" : "opacity-80 hover:opacity-100"
                        }`}
                      style={{
                        borderColor: colors.border,
                        background: view === b.id ? colors.secondary : "transparent",
                        color: view === b.id ? "#0b0b0b" : colors.text,
                      }}
                    >
                      <span className="pointer-events-none">{b.label}</span>
                    </button>
                  ))}
                </nav>



        {/* Platform Switcher (Analytics only) */}
        {view === "analytics" && (
          <div className="relative" id="analytics">
            <div className="dashboard-platform-nav flex flex-wrap items-center gap-2 text-xs select-none">
              {PLATFORM_ORDER.map((p) => (
                <button
                  key={p}
                  type="button"
                  role="button"
                  aria-pressed={platform === p}
                  onClick={() => setPlatform(p)}
                  className={`px-2 md:px-4 py-1 md:py-2 cursor-pointer rounded-md border inline-flex items-center gap-1.5 ${platform === p ? "opacity-100" : "opacity-80 hover:opacity-100"
                    }`}
                  style={{
                    borderColor: colors.border,
                    background: platform === p ? colors.secondary : "transparent",
                    color: platform === p ? "#0b0b0b" : colors.text,
                  }}
                >
                  <span
                    className="h-4 w-4 rounded-sm overflow-hidden border inline-flex items-center justify-center pointer-events-none"
                    style={{ borderColor: colors.border, background: colors.border }}
                  >
                    <span className="text-[10px] leading-none pointer-events-none" style={{ color: colors.muted }}>
                      {PLATFORM_LABEL[p][0]}
                    </span>
                  </span>
                  <span className="pointer-events-none">{PLATFORM_LABEL[p]}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Heading (Analytics) */}
        {view === "analytics" && (
          <section aria-label="Analytics reporting status" className="dashboard-analytics-header">
            <div>
              <p className="dashboard-kicker">Audience proof / {PLATFORM_LABEL[platform]}</p>
              <h2 className="dashboard-section-title">{labels.heading}</h2>
            </div>
            {status.source && <p aria-live="polite" className="dashboard-data-status" data-status={status.state}>{status.period ? `${status.period} · ${status.source}` : status.source}</p>}
          </section>
        )}

        {/* Content routed by view */}
        {view === "brands" ? (
          <>
            {/* FEATURED VIDEOS */}
            <Card
              className="rounded-2xl shadow-md mt-0"
              id="brands"
              style={{ background: colors._cardBg, borderColor: colors.border }}
            >
              <CardContent>
                <div className="text-xl uppercase tracking-widest mb-3 font-bold" style={{ color: colors.text }}>
                  Notable Campaigns
                </div>
                <VideoGallery links={tagVideos.featured} colors={colors} itemTitleBold itemTitleColor={colors.text} />
              </CardContent>
            </Card>

            {/* LIVE MUSIC ACTIVATIONS */}
            <Card className="rounded-2xl shadow-md" style={{ background: colors._cardBg, borderColor: colors.border }}>
              <CardContent>
                <div className="text-xl uppercase tracking-widest mb-3 font-bold" style={{ color: colors.text }}>
                  LIVE MUSIC ACTIVATIONS
                </div>
                <VideoGallery
                  links={tagVideos.moreFeatured}
                  colors={colors}
                  itemTitleBold
                  itemTitleColor={colors.text}
                />
              </CardContent>
            </Card>
          </>
        ) : view === "analytics" ? (
          <>
            <div className="dashboard-metric-grid">
              <StatCard colors={colors} label={labels.followers} value={active.stats.followers} />
              <StatCard colors={colors} label={labels.views} value={active.stats.views} />
              <StatCard colors={colors} label={labels.totalImpressions} value={active.stats.totalImpressions} />
              <StatCard colors={colors} label={labels.engagement} value={active.stats.engagementRate} suffix={active.stats.engagementRate == null ? "" : "%"} />
              <StatCard colors={colors} label={labels.shares} value={active.stats.shares} />
              <StatCard colors={colors} label={labels.likes} value={active.stats.likes} />
              <StatCard colors={colors} label={labels.comments} value={active.stats.comments} />
              {platform === "instagram" && (
                <StatCard colors={colors} label={labels.averageStoryViews} value={active.stats.averageStoryViews} />
              )}
            </div>

              {/* Gender Pie */}
              <Card
                className="rounded-2xl shadow-md"
                style={{ background: colors._cardBg, borderColor: colors.border }}
              >
                <CardContent>
                  <div className="text-xs uppercase tracking-widest mb-2" style={{ color: colors.muted }}>
                    {labels.gender}
                  </div>
                  <div className="h-52">
                    {active.gender ? <ResponsiveContainer>
                      <PieChart>
                        <Tooltip contentStyle={tooltipStyle} />
                        <Pie dataKey="value" data={pieData} innerRadius={60} outerRadius={80} paddingAngle={2}>
                          <Cell fill={colors.primary} />
                          <Cell fill={colors.secondary} />
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer> : <p className="dashboard-meta">No published gender breakdown for this platform.</p>}
                  </div>
                  {active.gender && <div className="flex items-center gap-6 text-sm mt-2">
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ background: colors.primary }} /> Male{" "}
                      <span className="ml-1" style={{ color: colors.muted }}>
                        {pieData[0].value}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-full" style={{ background: colors.secondary }} /> Female{" "}
                      <span className="ml-1" style={{ color: colors.muted }}>
                        {pieData[1].value}%
                      </span>
                    </div>
                  </div>}
                </CardContent>
              </Card>

            {/* Ages */}
            <Card className="rounded-2xl shadow-md" style={{ background: colors._cardBg, borderColor: colors.border }}>
              <CardContent>
                <div className="text-xs uppercase tracking-widest mb-4" style={{ color: colors.muted }}>
                  {labels.ageGender}
                </div>
                <div className="h-64">
                  {barData.length ? <ResponsiveContainer>
                    <BarChart data={barData} layout="vertical" margin={{ left: 50 }}>
                      <XAxis type="number" hide domain={[0, 100]} />
                      <YAxis type="category" dataKey="range" tick={{ fill: colors.muted }} width={60} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(value) => `${value}%`} />
                      <Bar dataKey="value" radius={[0, 12, 12, 0]} fill={colors.primary} />
                    </BarChart>
                  </ResponsiveContainer> : <p className="dashboard-meta">No published age breakdown for this platform.</p>}
                </div>
              </CardContent>
            </Card>

            {/* Countries */}
            <Card className="rounded-2xl shadow-md" style={{ background: colors._cardBg, borderColor: colors.border }}>
              <CardContent>
                <div className="text-xs uppercase tracking-widest mb-4" style={{ color: colors.muted }}>
                  {labels.topCountries}
                </div>
                <div className="grid gap-3">
                  {!active.countries.length && <p className="dashboard-meta">No published country breakdown for this platform.</p>}
                  {(active.countries || []).map((c, i) => (
                    <div key={`${c.name}-${i}`} className="flex items-center gap-3">
                      <div className="w-36 text-sm">{c.name}</div>
                      <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ background: colors.border }}>
                        <div
                          className="h-full"
                          style={{ width: `${clamp(safeNum(c.value, 0), 0, 100)}%`, background: colors.primary }}
                        />
                      </div>
                      <div className="w-16 text-right text-sm" style={{ color: colors.muted }}>
                        {clamp(safeNum(c.value, 0), 0, 100)}%
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </>
        ) : (
          <>
            {/* WHO WE ARE */}
            <Card
              id="overview"
              className="shadow-md"
              style={{ background: colors._cardBg, borderColor: colors.border }}
            >
              <CardContent>
                <h2
                  className="text-xl font-bold tracking-wide mb-3 border-b pb-2 uppercase"
                  style={{ color: colors.text, borderColor: colors.border }}
                >
                  Mission:
                </h2>
                <p className="text-base leading-6" style={{ color: colors.text }}>
                  Crash Adams is a Toronto-born, LA-based duo made up of childhood friends Rafaele “Crash” Massarelli and Vince “Adams” Sasso. Their goal is simple: use music, content, and real connection to make people feel good. <br />
                  <br />
                  Combining feel-good pop rock with digital storytelling, Crash Adams has built a global audience by creating moments that make people smile and stay engaged. Their “Can You Rap?” series has grown from spontaneous street content into a multi-billion-view platform that highlights emerging artists and gives new talent real exposure. They have created a fan-driven ecosystem that fuels not just their growth, but the growth of their artist peers as well.
                  <br />
                  <br />
                  Alongside new music, Crash Adams brings fans behind the scenes of touring, live shows, and the creative process.

                </p>
                <br />
                {/* Partnership Opportunities */}
                <div className="mt-6 border-l-4 border-customYellow pl-4 rounded-md p-4">
                  <h2 className="text-xl font-extrabold text-customYellow mb-3 uppercase tracking-wider">
                    Partnership Opportunities
                  </h2>
                  <ul className="list-disc ml-6 space-y-2 text-base leading-relaxed font-medium">
                    <li>TikTok/IG Reels integrations</li>
                    <li>Facebook/Facebook Reels Integration</li>
                    <li>IG/FB Stories Integration</li>
                    <li>Snapchat integration</li>
                    <li>YouTube shorts/sponsored mentions</li>
                    <li>Tour sponsorships & live activations</li>
                    <li>Merch collaborations</li>
                    <li>Whitelisting/paid media amplification</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* HIGHLIGHTS */}
            <Card className="shadow-md" style={{ background: colors._cardBg, borderColor: colors.border }}>
              <CardContent>
                <h2
                  className="text-xl font-bold tracking-wide mb-4 border-b pb-2 uppercase"
                  style={{ color: colors.text, borderColor: colors.border }}
                >
                  HIGHLIGHTS:
                </h2>
                <HighlightsGrid items={DEFAULT_CONFIG.highlights} colors={colors} />
              </CardContent>
            </Card>

            {/* BRAND COLLABS */}
            <BrandCollabsSection colors={colors} />
            {/* PRESS */}
            <PressSection colors={colors} />
          </>
        )}
      </div>
    </div>
  )
}

export default function App() {
  const [loadingAnalytics, setLoadingAnalytics] = useState(true)

  return (
    <DashboardShell isLoading={loadingAnalytics}>
      <EditableAnalyticsDashboard onLoadingChange={setLoadingAnalytics} />
    </DashboardShell>
  )
}
