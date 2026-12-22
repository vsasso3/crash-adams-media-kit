import { useEffect, useRef, useState } from "react"
import { FiMaximize, FiMinimize, FiPause, FiPlay, FiVolume2, FiVolumeX } from "react-icons/fi"
import "./player.css"

const touchLayout = "(pointer: coarse), (max-width: 960px)"
const clock = seconds => Math.floor(seconds/60)+":"+String(Math.floor(seconds%60)).padStart(2,"0")

export default function InlineVideo({title, src, poster}){
  const media = useRef(null)
  const timeout = useRef(null)
  const dragging = useRef(false)
  const [custom,setCustom] = useState(()=>window.matchMedia(touchLayout).matches)
  const [visible,setVisible] = useState(true)
  const [playing,setPlaying] = useState(false)
  const [muted,setMuted] = useState(true)
  const [full,setFull] = useState(false)
  const [position,setPosition] = useState(0)
  const [duration,setDuration] = useState(0)

  function reveal(){
    clearTimeout(timeout.current)
    setVisible(true)
    if(!media.current?.paused && !dragging.current){
      timeout.current=setTimeout(()=>{
        if(media.current && !media.current.paused && !dragging.current)setVisible(false)
      },1600)
    }
  }
  useEffect(()=>{
    const layout=window.matchMedia(touchLayout)
    const resize=()=>{setCustom(layout.matches);reveal()}
    const fullscreen=()=>{setFull(!!document.fullscreenElement);reveal()}
    layout.addEventListener("change",resize)
    document.addEventListener("fullscreenchange",fullscreen)
    return ()=>{
      clearTimeout(timeout.current)
      layout.removeEventListener("change",resize)
      document.removeEventListener("fullscreenchange",fullscreen)
    }
  },[])

  function playback(){
    const video=media.current
    if(video.paused) video.play().catch(reveal)
    else video.pause()
  }
  async function expand(){
    const video=media.current
    try{
      if(document.fullscreenElement) await document.exitFullscreen()
      else if(video.webkitEnterFullscreen) video.webkitEnterFullscreen()
      else await video.parentElement.requestFullscreen()
    }catch{
      // Leave the native playback menu available on unsupported browsers.
      setCustom(false)
    }
  }
  return <div className="case-player" onKeyDown={reveal}>
    <video ref={media} aria-label={title} playsInline controls={!custom} autoPlay muted={muted}
      preload="metadata" poster={poster} src={src}
      onPlaying={()=>{setPlaying(true);reveal()}}
      onPause={()=>{setPlaying(false);reveal()}}
      onVolumeChange={e=>setMuted(e.currentTarget.muted)}
      onDurationChange={e=>setDuration(Number.isFinite(e.currentTarget.duration)?e.currentTarget.duration:0)}
      onTimeUpdate={e=>{if(custom)setPosition(e.currentTarget.currentTime)}}/>
    {custom && <>
      <button type="button" className="video-surface"
        aria-label={!playing?"Play video":visible?"Hide video controls":"Show video controls"}
        onClick={()=>{
          if(!playing) playback()
          else if(visible)setVisible(false)
          else reveal()
        }}/>
      <div className="video-tools" data-hidden={playing&&!visible}
        onClick={reveal} onFocus={reveal}>
        <button type="button" onClick={playback} aria-label={playing?"Pause":"Play"}>
          {playing?<FiPause/>:<FiPlay/>}
        </button>
        <button type="button" aria-label={muted?"Unmute":"Mute"}
          onClick={()=>{media.current.muted=!media.current.muted}}>
          {muted?<FiVolumeX/>:<FiVolume2/>}
        </button>
        <input type="range" aria-label="Video position" min="0" max={duration||0} step="0.1"
          value={Math.min(position,duration)} aria-valuetext={clock(position)+" of "+clock(duration)}
          onPointerDown={e=>{dragging.current=true;e.currentTarget.setPointerCapture(e.pointerId);reveal()}}
          onLostPointerCapture={()=>{dragging.current=false;reveal()}}
          onChange={e=>{const t=e.target.valueAsNumber;setPosition(t);media.current.currentTime=t;reveal()}}/>
        <span>{clock(Math.max(0,duration-position))}</span>
        <button type="button" onClick={expand} aria-label={full?"Exit full screen":"Full screen"}>
          {full?<FiMinimize/>:<FiMaximize/>}
        </button>
      </div>
    </>}
  </div>
}
