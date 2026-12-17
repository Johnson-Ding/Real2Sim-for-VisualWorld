import { useState, useRef, useEffect } from "react";
import {NewLens} from "./NewLens";
import { Shuffle,ListFilter, Cuboid, MapPin } from "lucide-react";
import { startTrip } from "./Travel";
import { feed as worlds, photo } from "./discovery/catalog";

import { Play, ShoppingBag, MessageCircle } from "lucide-react";
import { offers } from "./activities";
function Clip({ world, theme, playing, nearby, register, onFail }) {
  const ref = useRef();
  const file = world.id + "-" + theme + ".mp4";
  const [src, source] = useState();
  // Decode adjacent angles only. Blobs also work on servers without HTTP Range.
  useEffect(() => {
    if (!nearby || src) return;
    const abort = new AbortController();
    const load = async () => {
      const embedded = document.getElementById("clip-" + file);
      if (embedded) {
        const base64 = embedded.textContent;
        const parts = [];
        for (let i = 0; i < base64.length; i += 262144) {
          const s = atob(base64.slice(i, i + 262144));
          const bytes = new Uint8Array(s.length);
          for (let k = 0; k < s.length; k++) bytes[k] = s.charCodeAt(k);
          parts.push(bytes);
        }
        return new Blob(parts, { type: "video/mp4" });
      }
      const response = await fetch("./video/" + file, { signal: abort.signal });
      if (!response.ok) throw Error(file);
      return response.blob();
    };
    const timer = setTimeout(
      () =>
        load()
          .then((blob) => {
            if (!abort.signal.aborted) source(URL.createObjectURL(blob));
          })
          .catch(() => {
            if (!abort.signal.aborted && playing) onFail();
          }),
      playing ? 0 : 80,
    );
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [file, nearby, playing, src]);
  useEffect(
    () => () => {
      if (src) URL.revokeObjectURL(src);
    },
    [src],
  );
  useEffect(() => {
    const v = ref.current;
    if (!src) return;
    v.muted = true;
    if (playing)
      v.play().catch((e) => {
        if (e.name !== "AbortError") onFail();
      });
    else v.pause();
  }, [playing, src]);
  return (
    <video
      ref={(el) => {
        ref.current = el;
        register(el);
      }}
      muted
      playsInline
      loop
      preload={nearby ? "auto" : "none"}
      poster={world.illustrated ? photo(world.tracks[theme].poster) :
        window.__voyageImages?.[world.id] || "./images/" + world.id + ".jpg"
      }
      data-file={file}
      src={src}
    />
  );
}
export function Deck({
  index,
  setIndex,
  leave,
  enter,
  shop,
  comment,
  count,
  blocked,
  launch,
  angle,
  setAngle,
}) {
  const [lens,openLens]=useState(false);
  useEffect(()=>{if(blocked)openLens(false)},[blocked]);
  const videos = useRef({}),
    [paused, pause] = useState(false);
  useEffect(() => { if (launch) pause(false); }, [launch]);
  const video = (city = index, theme = angle) =>
    videos.current[city + "-" + theme];
  const sync = (step) => {
    const target = (angle+step+3)%3;
    if (target !== angle) {
      const time = video()?.currentTime || 0;
      video(index, target).currentTime = time;
      el.current.dataset.sync = time;
    }
    return target;
  };
  const horizontal = (step) => setAngle(sync(step));
  const burst = useRef({ when: 0, total: 0, locked: false });
  const el = useRef(),
    pointer = useRef(),
    suppress = useRef(false);
  const [drag, translate] = useState(null),
    [side, slide] = useState(null);
  const last = worlds.length - 1;
  const turn = (direction) =>
    {setIndex((index+direction+last+1)%(last+1));setAngle(Math.floor(Math.random()*3));pause(false)};
  useEffect(() => {
    if (blocked || lens) return;
    const wheelState = burst.current;
    function wheel(e) {
      if (e.ctrlKey) return;
      e.preventDefault();
      const now = performance.now();
      const side = Math.abs(e.deltaX) > Math.abs(e.deltaY);
      if (now - wheelState.when > 175 || wheelState.side !== side)
        Object.assign(wheelState, { total: 0, locked: false, side });
      wheelState.when = now;
      if (wheelState.locked || pointer.current) return;
      wheelState.total +=
        (side ? e.deltaX : e.deltaY) *
        (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 500 : 1);
      if (Math.abs(wheelState.total) > 32) {
        (side ? horizontal : turn)(Math.sign(wheelState.total));
        wheelState.locked = true;
      }
    }
    function key(e) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight")
        horizontal(e.key === "ArrowRight" ? 1 : -1);
      if (e.key === "Escape") leave(index);
      if (["ArrowUp", "ArrowDown", "PageDown", "PageUp"].includes(e.key)) {
        e.preventDefault();
        turn(e.key.endsWith("Up") ? -1 : 1);
      }
    }
    const node = el.current;
    node.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    return () => {
      node.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
    };
  }, [blocked, index, angle,lens]);
  function down(e) {
    if (!e.isPrimary || e.button !== 0) return;
    const target = e.target.closest("button") || e.currentTarget;
    target.setPointerCapture(e.pointerId);
    pointer.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    suppress.current = false;
  }
  function move(e) {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    const dy = e.clientY - p.y;
    if (Math.hypot(e.clientX - p.x, dy) > 7) suppress.current = true;
    if (!p.axis && Math.max(Math.abs(dy), Math.abs(e.clientX - p.x)) > 9)
      p.axis = Math.abs(dy) > Math.abs(e.clientX - p.x) ? "y" : "x";
    if (p.axis === "x") {
      const dx = e.clientX - p.x;
      if (p.dir !== Math.sign(dx)) {
        p.dir = Math.sign(dx);
        sync(-p.dir);
      }
      slide((!angle && dx > 0) || (angle === 2 && dx < 0) ? dx * 0.14 : dx);
    }
    if (p.axis === "y")
      translate(
        (!index && dy > 0) || (index === last && dy < 0) ? dy * 0.15 : dy,
      );
  }
  function end(e) {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId) return;
    const dy = e.clientY - p.y;
    if (
      e.type === "pointerup" &&
      p.axis === "x" &&
      Math.abs(e.clientX - p.x) > 34
    )
      horizontal(-Math.sign(e.clientX - p.x));
    if (e.type === "pointerup" && p.axis === "y" && Math.abs(dy) > 38) {
      suppress.current = true;
      turn(-Math.sign(dy));
    }
    pointer.current = null;
    translate(null);
    slide(null);
  }

  return (
    <section
      ref={el}
      className="deck"
      data-index={index}
      data-angle={angle}
      aria-label="竖滑浏览"
      inert={blocked}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onClickCapture={(e) => {
        if (e.detail && suppress.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
    >
      <div
        className="slides"
        style={{
          transform:
            "translateY(calc(" + -index * 100 + "% + " + (drag || 0) + "px))",
          transition: drag === null ? undefined : "none",
        }}
      >
        {worlds.map((w, city) => {
          const theme = angle,
            track = w.tracks[theme],
            [region, name] = w.name.split(" · ");

          return (
            <article key={city} inert={index !== city}>
              <button
                className="full-photo"
                aria-label={paused ? "播放视频" : "暂停视频"}
                onClick={() => pause(!paused)}
              >
                <div
                  className="views"
                  style={{
                    transform:
                      "translateX(calc(" +
                      -angle * 100 +
                      "% + " +
                      (side || 0) +
                      "px))",
                    transition: side === null ? undefined : "none",
                  }}
                >
                  {w.tracks.map((t, i) => (
                    <Clip
                      key={i}
                      world={w}
                      theme={i}
                      register={(el) => (videos.current[city + "-" + i] = el)}
                      nearby={Math.abs(city - index) + Math.abs(i - angle) <= 1}
                      playing={
                        index === city && angle === i && !blocked && !paused && !lens
                      }
                      onFail={() => pause(true)}
                    />
                  ))}
                </div>
                {paused && <Play size={48} fill="white" />}
              </button>
              <div className="caption">
                <span>
                  <MapPin size={15} />
                  {region}　·　{w.illustrated ? name : track.steps[0].label}
                </span>
                <div className="lineup">
                  <h2>{w.illustrated ? track.steps[0].label : name}</h2>
                </div>
                <p>
                  {w.illustrated
                    ? "AI 插画示意视频 · " + (theme + 1) + " / 3"
                    : "3D 示意 · " + offers(w.id)}
                </p>
              </div>
            </article>
          );
        })}
      </div>
      {lens && <NewLens world={worlds[index]} angle={angle} close={()=>openLens(false)}/>}
      <div className="rail">
        {!worlds[index].illustrated && (<>
        <button
          aria-label="进入 3D"
          onClick={() => {
            const clip = video();
            clip.pause();
            enter({
              ...startTrip(index, angle),
              t: clip.currentTime,
              fromFeed: true,
            });
          }}
        >
          <Cuboid size={25} />
          <span>3D</span>
        </button>
        <button aria-label="生成新视角" onClick={()=>openLens(true)}><Shuffle size={23}/><span>生成</span></button>
        <button aria-label="评论" onClick={() => comment(index)}>
          <MessageCircle size={25} />
          <span>{count}</span>
        </button>
        <button aria-label="商品列表" onClick={() => shop(index)}>
          <ShoppingBag size={25} />
        </button>
        </>)}
        <button aria-label="搜索攻略" onClick={() => leave(index)}>
          <ListFilter size={25} /><span>攻略</span>
        </button>
      </div>
    </section>
  );
}
