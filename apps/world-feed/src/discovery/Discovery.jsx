import { useState, useRef, useMemo } from "react";
import {
  Search,
  MapPin,
  Pause,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
  Play,
  Clapperboard,
  X,
  Heart,
  Trash2,
  RefreshCw,
  MoveUp,
  Cuboid,
} from "lucide-react";
import { feed, photo, search, locate } from "./catalog";
import worlds from "../routes.json";
import { imageUrl, read, write } from "../data";
import "./discovery.css";

export const views = worlds.flatMap((w, i) =>
  w.tracks.map((t, j) => ({
    id: w.id + "-" + j,
    city: w.name.split(" · ")[0],
    name: w.name.split(" · ")[1],
    label: t.steps[0].label,
    img: imageUrl("space" + i),
  })),
);
export function getReel() {
  const value = read("reel", null);
  if (
    value &&
    Array.isArray(value.ids) &&
    value.ids.length >= 2 &&
    value.ids.length <= 3 &&
    value.ids.every((id) => views.some((v) => v.id === id))
  )
    return value;
  return null;
}
export const shots = (ids) => ids.map((id) => views.find((v) => v.id === id));
export function Reel({ close, saved, save, city }) {
  const [ids, set] = useState(saved?.ids || []),
    [at, select] = useState(0),
    [edit, change] = useState(null);
  const [area, choose] = useState(
    ids.length ? shots(ids)[0].city : city === "伦敦" ? city : "杭州",
  );
  const [notice, say] = useState("");
  const [playing, playingNow] = useState(true);
  const player = useRef(null);
  const list = shots(ids),
    current = list[at];
  // Accept either supported offline pack or the HTTP media directory.
  const src = useMemo(() => {
    if (!current) return;
    const file = current.id + ".mp4";
    const embedded = document.getElementById("clip-" + file);
    return embedded
      ? "data:video/mp4;base64," + embedded.textContent
      : window.__videos?.[file] || "./video/" + file;
  }, [current]);
  const update = (next, start = 0) => {
    set(next);
    select(start);
    change(null);
    say("");
  };
  function store() {
    try {
      const data = ids.length ? { ids, at: Date.now() } : null;
      write("reel", data);
      save(data);
      say(data ? "已保存至记录 · 行程" : "已清除本机预演");
    } catch {
      say("本机空间不足，未保存");
    }
  }
  return (
    <section className="gd gd-reel" role="dialog" aria-label="路线预演">
      <div className="gd-bar">
        <button aria-label="关闭预演" onClick={close}>
          <ChevronLeft />
        </button>
        <b>路线预演</b>
        <button
          className="gd-cta"
          onClick={store}
          disabled={ids.length < 2 && !(saved && !ids.length)}
        >
          {!ids.length && saved ? "删除已存" : "保存"}
        </button>
      </div>
      <div className="gd-scroll">
        <small role="status">
          {notice ||
            "收藏同城 2–3 个机位，按顺序循环。仅展示 3D 站点，省略途中路程。保存会替换本机上次预演。"}
        </small>
        {current && (
          <div
            className="gd-screen"
            style={{ "--shot": "url(" + imageUrl("shot-" + current.id) + ")" }}
          >
            <button
              aria-label={playing ? "暂停预演" : "继续预演"}
              onClick={() => {
                const node = player.current;
                if (node.paused) node.play().catch(() => playingNow(false));
                else node.pause();
              }}
            >
              <video
                data-clip={current.id}
                key={ids.join() + at}
                playsInline
                muted
                autoPlay
                ref={player}
                onPlay={() => playingNow(true)}
                onPause={() => playingNow(false)}
                src={src}
                onEnded={() => select((at + 1) % ids.length)}
                loop={ids.length === 1}
              />
              <span>
                {at + 1} / {ids.length}　{current.label}
              </span>
              <i>{playing ? <Pause size={17} /> : <Play size={17} />}</i>
            </button>
          </div>
        )}
        {list.map((v, i) => (
          <div key={v.id} className="gd-row">
            <button
              className="gd-segment"
              aria-pressed={at === i}
              onClick={() => {
                select(i);
                change(
                  (ids.length === 3 && area === "杭州") || edit === i
                    ? null
                    : i,
                );
              }}
            >
              <b>0{i + 1}</b>
              {v.name} · {v.label}
              {ids.length === 3 && area === "杭州" ? (
                <Play size={14} />
              ) : (
                <>
                  <RefreshCw size={15} />换
                </>
              )}
            </button>
            {i > 0 && (
              <button
                aria-label={"上移" + v.label}
                onClick={() => {
                  const n = [...ids];
                  n.splice(i, 1);
                  n.splice(i - 1, 0, v.id);
                  update(n, i - 1);
                }}
              >
                <MoveUp size={16} />
              </button>
            )}
            <button
              aria-label={"删除" + v.label}
              onClick={() =>
                update(
                  ids.filter((id) => id !== v.id),
                  Math.max(0, i - 1),
                )
              }
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        <div className="gd-line">
          <b>
            {ids.length === 3 && area === "杭州"
              ? "本城已选全，可上移调序"
              : edit != null
                ? "替换第 " + (edit + 1) + " 段"
                : ids.length === 3
                  ? "已选满 · 点一段替换"
                  : "收藏机位"}
          </b>
          {edit != null ? (
            <button onClick={() => change(null)}>取消替换</button>
          ) : ids.length ? (
            <small>
              {area} · 共 {ids.length * 6} 秒
            </small>
          ) : (
            <div>
              {["杭州", "伦敦"].map((x) => (
                <button
                  className="gd-tag"
                  key={x}
                  aria-pressed={area === x}
                  onClick={() => choose(x)}
                >
                  {x}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="gd-picks">
          {views
            .filter((v) => v.city === area)
            .map((v) => (
              <button
                key={v.id}
                aria-label={"收藏" + v.label}
                aria-pressed={ids.includes(v.id)}
                disabled={
                  ids.includes(v.id) || (ids.length >= 3 && edit == null)
                }
                onClick={() =>
                  edit == null
                    ? update([...ids, v.id])
                    : update(
                        ids.map((x, i) => (i === edit ? v.id : x)),
                        edit,
                      )
                }
              >
                <img src={imageUrl("shot-" + v.id)} alt="" />
                <Heart
                  size={16}
                  fill={ids.includes(v.id) ? "#eb553d" : "#0003"}
                />
                <strong>{v.label}</strong>
                <small>{v.name}</small>
              </button>
            ))}
        </div>
        {ids.length > 0 && (
          <button className="gd-link" onClick={() => update([])}>
            清空选择，重新选城市
          </button>
        )}
      </div>
    </section>
  );
}

export function Discovery({ index, angle, close, jump, reel, legacy }) {
  const [q, set] = useState(""),
    [note, open] = useState(null);
  const scroll = useRef(null);
  const world = feed[index],
    matches = search(q, index, angle);
  const localKey = matches[0]?.key;
  const nearby = world.illustrated
    ? world.tracks[angle].steps[0].label
    : world.name.split(" · ")[1];
  const query = (v) => {
    set(v);
    scroll.current.scrollTop = 0;
  };
  return (
    <section className="gd">
      <div className="gd-bar" inert={!!note}>
        <button aria-label="返回视频" onClick={close}>
          <ChevronLeft />
        </button>
        <label>
          <Search size={17} />
          <input
            type="search"
            aria-label="搜索攻略"
            value={q}
            placeholder="城市、区域、主题、时长"
            onChange={(e) => query(e.target.value)}
          />
          {q && (
            <button aria-label="清除搜索" onClick={() => query("")}>
              <X size={16} />
            </button>
          )}
        </label>
        <button onClick={reel}>
          <Clapperboard size={17} />
          预演
        </button>
      </div>
      <div className="gd-scroll" ref={scroll} inert={!!note}>
        <div className="gd-tags">
          {[
            "附近",
            "杭州",
            "伦敦",
            "巴黎",
            "东京",
            "半日",
            "亲子",
            "摄影",
            "1小时",
          ].map((x, i) => (
            <button
              className="gd-tag"
              aria-pressed={(i ? x : "") === q}
              key={x}
              onClick={() => query(i ? x : "")}
            >
              {x}
            </button>
          ))}
        </div>
        <div className="gd-line">
          <h2>{q ? matches.length + " 篇攻略" : nearby + "附近"}</h2>
          <button className="gd-link" onClick={legacy}>
            <Cuboid size={15} />
            3D 列表
            <ChevronRight size={15} />
          </button>
        </div>
        {!matches.length && (
          <div className="gd-blank">
            没找到这组条件的攻略
            <button onClick={() => query("")}>回到附近</button>
          </div>
        )}
        {[true, false].map((local) => {
          const subset = matches.filter(
            (n) => (q ? true : n.key === localKey) === local,
          );
          if (!subset.length) return null;
          return (
            <div key={String(local)}>
              {!local && <h2>更多目的地</h2>}
              <div className="gd-grid">
                {subset.map((n) => (
                  <button
                    className="gd-card"
                    key={n.id}
                    data-note={n.id}
                    onClick={() => open(n)}
                  >
                    <div>
                      <img
                        src={photo(n.cover)}
                        alt={
                          n.labels.find((s) => s.id === n.cover).name +
                          " · AI 插画"
                        }
                      />
                      <span>
                        {n.half ? "半日 · " : ""}
                        {n.duration}
                      </span>
                    </div>
                    <strong>{n.title}</strong>
                    <small>
                      <MapPin size={13} />
                      {n.city} · {n.area}　{n.labels.length} 站
                    </small>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
        <small>按当前视频所在区域和城市排序 · AI 插画示意</small>
      </div>
      {note && (
        <section className="gd gd-detail">
          <div className="gd-bar">
            <button aria-label="返回攻略" onClick={() => open(null)}>
              <ChevronLeft />
            </button>
            <b>
              {note.city} · {note.area}
            </b>
            <span>{note.duration}</span>
          </div>
          <div className="gd-scroll">
            <img className="gd-hero" src={photo(note.cover)} alt="AI 插画" />
            <small>
              {note.tags}　/　{note.labels.length} 站　/　AI 插画示意
            </small>
            <h2>{note.title}</h2>
            <p>{note.lead}</p>
            <small>建议分配含转场，开放与通行请以现场为准。</small>
            {note.labels.map((s, i) => {
              const video = locate(s.id);
              return (
                <div key={s.id} className="gd-stop">
                  <div className="gd-line">
                    <b>
                      0{i + 1}　{s.name}
                    </b>
                    <small>{note.times[i]} 分钟</small>
                  </div>
                  <div>
                    <img src={photo(s.id)} alt={s.name + "插画"} />
                    <p>{s.body}</p>
                  </div>
                  {video ? (
                    <button
                      className="gd-link"
                      data-video={s.id}
                      onClick={() => jump(...video)}
                    >
                      <Play size={14} fill="currentColor" />
                      定位
                      {feed[video[0]].illustrated
                        ? "插画示意视频"
                        : "3D 场景视频"}
                    </button>
                  ) : (
                    <small>仅图文</small>
                  )}
                </div>
              );
            })}
            {note.key === "so" && (
              <button className="gd-link" onClick={() => jump(2, 0)}>
                另看泰晤士河岸 3D 示意 <ArrowUpRight size={14} />
              </button>
            )}
            <div className="gd-refs">
              <b>路线资料</b>
              {note.refs.map(([text, url]) => (
                <a key={url} href={url} target="_blank" rel="noreferrer">
                  {text}
                  <ArrowUpRight size={15} />
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </section>
  );
}
