import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Deck } from "./Deck";
import {
  ChevronsUpDown,
  ArrowUpRight,
  Camera,
  Heart,
  Compass,
  Route,
  Images,
  MapPin,
  ChevronRight,
  Plus,
  X,
  Trash2,
  ImagePlus,
  Play,
  Cuboid,
  Check,
} from "lucide-react";
import "./base.css";
import "./travel.css";
import "./voyage.css";
import { Travel, useTrips, startTrip, stops } from "./Travel";
import { loadPhoto, PhotoLab } from "./PhotoLab";
import { imageUrl, read, write } from "./data";
import worlds from "./routes.json";

const album = [
  {
    city: 1,
    station: 1,
    theme: 2,
    date: "2019-06-15",
    note: "买的草莓太熟，走到花店，纸袋底都染红了。",
    film: 0,
  },
  {
    city: 0,
    station: 1,
    theme: 0,
    date: "2021-09-26",
    note: "在水边等了一阵风，想拍下那个红圈散开的样子。",
    film: 1,
  },
  {
    city: 2,
    station: 1,
    theme: 2,
    date: "2019-06-16",
    note: "等画廊关门才出来，正好赶上桥灯亮起。",
    film: 2,
  },
];
const path = (city, theme) =>
  worlds[city].tracks[theme].steps.map((s) => s.label).join("  →  ");
const title = (i) => worlds[i].name.split(" · ")[1];
const cover = (i) => imageUrl("space" + i);
const today = () => {
  const d = new Date();
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
};
const defaults = worlds.map((w,i)=>[0,2,2][i]??0);
const themes = ["精选", "艺术散步", "咖啡小憩", "逛摊寻宝"];
const tabs = ["轨迹", "旧照", "我去过", "想去", "行程"];
function Choices({ items, current, select }) {
  return (
    <div className="choices">
      {items.map((name, i) => (
        <button
          key={name}
          aria-pressed={current === i}
          onClick={() => select(i)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
function Place({ city, theme, pick, wanted, wish, visited, seen }) {
  const w = worlds[city],
    track = w.tracks[theme];
  return (
    <article className="destination" data-card={w.id}>
      <button
        className="cover"
        onClick={() => pick({ city, theme })}
        aria-label={"查看" + w.name}
      >
        <img src={cover(city)} alt={w.name + " · 3D 场景"} />
        <span className="location">
          <MapPin size={13} />
          {w.name.split(" · ")[0]}
        </span>
        <div className="lineup">
          <h2>{title(city)}</h2>
          <span className="kind">{offers(w.id)}</span>
          <ArrowUpRight size={20} />
        </div>
        <div className="route">{path(city, theme)}</div>
      </button>
      <button
        className={"heart " + (wanted ? "loved" : "")}
        aria-label={(wanted ? "取消想去" : "想去") + title(city)}
        aria-pressed={wanted}
        onClick={() => wish(city)}
      >
        <Heart size={18} fill={wanted ? "currentColor" : "none"} />
      </button>
      {(visited || seen) && (
        <span className="status">{visited ? "我去过" : "线上预览过"}</span>
      )}
    </article>
  );
}
function Detail({ selection, wanted, wish, visit, enter }) {
  const { city } = selection,
    [theme, set] = useState(selection.theme);
  const w = worlds[city];
  return (
    <>
      <h2>{w.name}</h2>
      <img className="detail-photo" src={cover(city)} alt="" />
      <Choices
        items={w.tracks.map((t) => t.name)}
        current={theme}
        select={set}
      />
      {w.tracks[theme].steps.map((s, i) => (
        <div className="step" key={s.i}>
          <i>0{i + 1}</i>
          <div>
            {s.label}
            <small>{s.reason}</small>
          </div>
        </div>
      ))}
      <div className="lineup meta">
        <small>建议 60 分钟 · 线上预演 18 秒</small>
        <button
          onClick={() =>
            visit({ city, theme, station: w.tracks[theme].steps[0].i })
          }
        >
          我去过 <ChevronRight size={14} />
        </button>
      </div>
      <div className="tgroup actions">
        <button aria-pressed={wanted} onClick={() => wish(city)}>
          <Heart size={16} fill={wanted ? "currentColor" : "none"} />
          {wanted ? "已想去" : "想去"}
        </button>
        <button className="on" onClick={() => enter(startTrip(city, theme))}>
          进入 3D 漫游 <ArrowUpRight size={16} />
        </button>
      </div>
    </>
  );
}
function revisit({ city, station, theme }) {
  const t = startTrip(city, theme);
  const index = t.order.indexOf(station);
  if (index < 0) throw Error("Station missing from track");
  return {
    ...t,
    t: (index + 0.81) * worlds[city].tracks[theme].steps[index].seconds,
  };
}
function Memory({ item, enter, edit }) {
  const { city, station, theme, note, date, film, photos = [] } = item;
  const place = stops(worlds[city])[station].label,
    example = film != null;
  const again = () => enter(revisit(item));
  return (
    <article className="memory">
      <div className="lineup stamp">
        <time>{date.replaceAll("-", " . ")}</time>
        <span>{example ? "示例 · 去过" : "我去过"}</span>
      </div>
      <button className="snapshot" onClick={again} aria-label={"重回" + place}>
        {example ? (
          <img
            alt={place + " · 示例旧照"}
            style={{ objectPosition: "center " + film * 50 + "%" }}
            src={imageUrl("space"+city)}
          />
        ) : (
          <img
            alt={photos.length ? place : "场景示意"}
            src={photos[0] || cover(city)}
          />
        )}
        <span>
          <Cuboid size={15} />
          {!example && !photos.length ? "示意图 · " : ""}重回{place}
          <ArrowUpRight size={14} />
        </span>
      </button>
      {photos.length > 1 && (
        <div className="thumbs">
          {photos.slice(1).map((src, i) => (
            <button onClick={again} key={i}>
              <img src={src} alt={"重回" + place} />
            </button>
          ))}
        </div>
      )}
      <div className="lineup">
        <h2>{worlds[city].name}</h2>
        <button
          className="edit"
          onClick={() => edit(example ? { city, station, theme } : item)}
        >
          <ImagePlus size={16} />
          {example ? "我也去过" : "补照片"}
        </button>
      </div>
      {note && <p>{note}</p>}
      <button className="route" onClick={again}>
        <Route size={14} />
        {path(city, theme)}
      </button>
    </article>
  );
}
function Visit({ initial, submit, remove }) {
  const [form, set] = useState({
    date: today(),
    photos: [],
    note: "",
    city: 0,
    station: 1,
    theme: 0,
    ...initial,
  });
  const { city, station, theme, date, note, photos, id } = form;
  const [error, warn] = useState(""),
    [busy, loading] = useState(false),
    [confirm, ask] = useState(false);
  const patch = (obj) => set((old) => ({ ...old, ...obj }));
  function change(c, s) {
    const t = worlds[c].tracks.findIndex((track) =>
      track.steps.some((pt) => pt.i === s),
    );
    patch({
      city: c,
      station: s,
      theme:
        c === city && worlds[c].tracks[theme].steps.some((pt) => pt.i === s)
          ? theme
          : t,
    });
  }
  async function add(input) {
    const files = Array.from(input.files);
    input.value = "";
    if (!files.length) return;
    loading(true);
    warn("");
    try {
      const next = [];
      for (const file of files) next.push((await loadPhoto(file)).image);
      patch({ photos: [...photos, ...next] });
    } catch {
      warn("无法读取，请选择有效的照片。");
    } finally {
      loading(false);
    }
  }
  return (
    <form
      className="visit"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          submit({ ...form, id: id || Date.now() });
        } catch {
          warn("本机空间不足，请减少照片。");
        }
      }}
    >
      <h2>{id ? "编辑到访" : "我去过这里"}</h2>
      <small>仅记录实际到访，照片只留在本机。</small>
      <label>
        目的地
        <select value={city} onChange={(e) => change(+e.target.value, 1)}>
          {worlds.map((w, i) => (
            <option key={i} value={i}>
              {w.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        哪一站
        <select value={station} onChange={(e) => change(city, +e.target.value)}>
          {stops(worlds[city]).map((s) => (
            <option key={s.i} value={s.i}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        日期
        <input
          type="date"
          value={date}
          required
          max={today()}
          onChange={(e) => patch({ date: e.target.value })}
        />
      </label>
      <textarea
        placeholder="还记得什么？"
        value={note}
        maxLength={200}
        onChange={(e) => patch({ note: e.target.value })}
      />
      <div className="thumbs">
        <label>
          <ImagePlus size={20} />
          {busy ? "读取中" : "补充照片"}
          <input
            type="file"
            accept="image/*"
            multiple
            hidden
            disabled={busy}
            onChange={(e) => add(e.target)}
          />
        </label>
        {photos.map((src, i) => (
          <button
            key={i}
            disabled={busy}
            aria-label="移除照片"
            type="button"
            onClick={() => patch({ photos: photos.filter((_, j) => j !== i) })}
          >
            <img src={src} alt="到访照片" />
            <X size={15} />
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      <div className="tgroup actions">
        {id && (
          <button
            type="button"
            onClick={() => (confirm ? remove(id) : ask(true))}
          >
            {confirm ? "确认删除" : "删除记录"}
          </button>
        )}
        <button className="on" disabled={busy}>
          <Check size={16} />
          保存到访
        </button>
      </div>
    </form>
  );
}
function Itineraries({ saved, remove, enter }) {
  const [pending, ask] = useState();
  return (
    <div className="tmemory">
      {saved.map((d) => (
        <div key={d.id} className="record">
          <button className="resumeTrip" onClick={() => enter(d)}>
            <img src={d.image || cover(d.city)} alt="" />
            <strong>{d.title}</strong>
            <small>
              {d.image
                ? d.pins.length + " 个热点"
                : d.order
                    .map((i) => stops(worlds[d.city])[i].label)
                    .join(" → ")}
            </small>
          </button>
          <div className="lineup">
            <button onClick={() => enter(d)}>
              <Play size={15} />
              {d.image
                ? "打开照片场景"
                : "继续漫游 · " +
                  Math.floor(d.t) +
                  " 秒处 / " +
                  d.minutes +
                  " 分钟路线"}
            </button>
            {pending === d.id ? (
              <>
                <button onClick={() => ask()}>取消</button>
                <button onClick={() => remove(d.id)}>确认删除</button>
              </>
            ) : (
              <button aria-label="删除行程" onClick={() => ask(d.id)}>
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
import { Discovery, Reel, getReel, shots } from "./discovery/Discovery";
import { feed as entries } from "./discovery/catalog";
import { Ask, Messages } from "./discovery/Records";
import { MessageCircle, Sparkles, UserRound, History } from "lucide-react";
import { Muse } from "./Muse";
import { offers } from "./activities";
import { useCommerce, Basket, Orders, Shop } from "./Commerce";
import { Capture, Comments, examples } from "./Community";
import "./world.css";
function App() {
  const { trip, saved, enter, storeTrip, removeTrip } = useTrips();
  const [page, go] = useState(0),
    [filter, choose] = useState(0),
    [tab, switchTab] = useState(0);
  const [detail, pick] = useState(),
    [visit, edit] = useState(),
    [panel, show] = useState(""),
    [product, open] = useState(null);
  const [book, set] = useState(() =>
    read("journal", {
      wishes: [],
      visits: [],
      rows: [],
      comments: [[], [], []],
    }),
  );
  const { wishes, visits, rows } = book; const comments=worlds.map((_,i)=>book.comments?.[i]||[]);
  const [notice, say] = useState("");
  const store = useCommerce(say);
  const scroll = useRef(),
    aligned = useRef();
  const [index, setIndex] = useState(0),
    [angle, setAngle] = useState(()=>Math.floor(Math.random()*3)),
    [feed, mode] = useState(true);
  const [discovery, discover] = useState(false),
    [launch, play] = useState(0),
    [reel, save] = useState(getReel),
    [inbox, thread] = useState(0);
  const openReel = () => show("reel");
  const guide = discovery && page === 0;
  function jump(i, j) {
    setIndex(i);
    setAngle(j);
    play((n) => n + 1);
    discover(false);
    mode(true);
  }
  const overlay = !!(detail || visit || panel || product || trip);
  const browsing = page === 0 && feed && !guide;
  function full() {
    const list = scroll.current,
      target = list.getBoundingClientRect().top + list.clientHeight * 0.33;
    const visible = [...list.querySelectorAll(".destination")].map((el) =>
      el.getBoundingClientRect(),
    );
    const i =
      aligned.current?.offset === list.scrollTop
        ? aligned.current.index
        : list.scrollTop > 0 &&
            list.scrollTop + list.clientHeight >= list.scrollHeight - 2
          ? visible.length - 1
          : visible.findIndex((r) => r.bottom >= target);
    setIndex(i < 0 ? visible.length - 1 : i);
    if (filter) setAngle(filter - 1);
    mode(true);
  }
  function list(i) {
    discover(false);
    choose(angle + 1);
    mode(false);
    requestAnimationFrame(() => {
      const node = scroll.current,
        card = node.querySelectorAll(".destination")[i];
      if (card) {
        node.scrollTop +=
          card.getBoundingClientRect().top - node.getBoundingClientRect().top;
        aligned.current = { index: i, offset: node.scrollTop };
      }
    });
  }
  const close = () => {
    pick();
    edit();
    show("");
    open(null);
  };
  function update(obj) {
    const next = { ...book, ...obj };
    try {
      write("journal", next);
      set(next);
      return true;
    } catch {
      say("本机空间不足，请先删除旧照片");
      return false;
    }
  }
  function wish(city) {
    const yes = wishes.includes(city);
    if (
      update({
        wishes: yes ? wishes.filter((i) => i !== city) : [city, ...wishes],
      })
    )
      say(yes ? "已取消想去" : "已加入「记录 · 想去」");
  }
  function remember(row) {
    const rest = rows.filter(
      (r) => r.at !== row.at && (!r.desk || !row.desk || r.city !== row.city),
    );
    return update({ rows: [{ ...row, at: Date.now() }, ...rest] });
  }
  function start(t) {
    close();
    enter(t);
  }
  function navigate(i, section = 0) {
    go(i);
    switchTab(section);
    scroll.current.scrollTop = 0;
  }
  function changeVisits(list) {
    if (update({ visits: list })) {
      close();
      navigate(1, 2);
    }
  }
  useEffect(() => {
    const fn = (e) => {
      if (!trip && e.key === "Escape") {
        if (product) open(null);
        else if (!panel && guide) discover(false);
        else close();
      }
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [trip, product, panel, guide]);
  useEffect(() => {
    const id = setTimeout(() => say(""), 1900);
    return () => clearTimeout(id);
  }, [notice, book]);
  const cards =
    page === 0
      ? worlds.map((_, city) => ({
          city,
          theme: filter ? filter - 1 : defaults[city],
        }))
      : page === 1 && tab === 3
        ? wishes.map((city) => ({ city, theme: defaults[city] }))
        : [];
  const memories =
    page === 1 ? (tab === 1 ? album : tab === 2 ? visits : []) : [];
  const threadIndex = panel === "messages" ? inbox : index;
  const camera = () => show("camera");
  const filtered = saved.filter((s) => !!s.image === (page === 2));
  return (
    <div className={"stage"}>
      <div className={"phone " + (browsing ? "watching" : "")}>
        <div className="shell" inert={overlay || browsing || guide}>
          <header>
            <h1>{["世界广场", "记录", "我的", "消息"][page]}</h1>
            {!page ? (
              <>
                <button
                  onClick={() => {
                    mode(true);
                    discover(true);
                  }}
                >
                  攻略
                </button>
                <button className="switch" onClick={full}>
                  <ChevronsUpDown size={17} />
                  视频
                </button>
              </>
            ) : page === 1 ? (
              <>
                <button className="build" onClick={() => edit({})}>
                  <Plus size={17} />
                  记到访
                </button>
                <button aria-label="拍照建景" onClick={camera}>
                  <Camera size={18} />
                </button>
              </>
            ) : page === 3 ? null : (
              <button onClick={camera}>
                <Camera size={17} />
                拍照建景
              </button>
            )}
          </header>
          {page === 1 && (
            <button className="gd-trigger" onClick={() => show("ask")}>
              <Sparkles size={17} />
              问问 Muse <span>查时间、地点或活动</span>
              <ChevronRight size={15} />
            </button>
          )}
          {page !== 3 && (
            <Choices
              items={
                !page
                  ? themes
                  : page === 1
                    ? tabs
                    : ["我的世界", "购物车", "订单", "设置"]
              }
              current={page ? tab : filter}
              select={(i) => {
                if (page) {
                  switchTab(i);
                  scroll.current.scrollTop = 0;
                } else choose(i);
              }}
            />
          )}
          <main ref={scroll}>
            {page === 3 && (
              <Messages
                comments={comments}
                show={(i) => {
                  thread(i);
                  show("messages");
                }}
              />
            )}
            {page === 1 && tab === 4 && (
              <button className="gd-trigger gd-saved" onClick={openReel}>
                <Play size={16} />
                {reel ? "查看已存预演" : "创建路线预演"}
                <ChevronRight size={16} />
              </button>
            )}
            {page === 1 && tab === 4 && reel && (
              <small>
                {shots(reel.ids)
                  .map((v) => v.label)
                  .join(" → ")}
              </small>
            )}
            {page === 1 && !tab && (
              <Muse
                rows={rows}
                visits={visits}
                album={album}
                enter={start}
                remove={(r) =>
                  update({ rows: rows.filter((t) => t.at !== r.at) })
                }
                Memory={Memory}
                edit={edit}
              />
            )}
            {cards.map(({ city, theme }) => (
              <Place
                key={city}
                city={city}
                theme={theme}
                pick={pick}
                wish={wish}
                wanted={wishes.includes(city)}
                seen={rows.some((r) => r.city === city)}
                visited={visits.some((r) => r.city === city)}
              />
            ))}
            {memories.map((item, i) => (
              <Memory
                key={item.id || "film" + i}
                item={item}
                enter={start}
                edit={edit}
              />
            ))}
            {page === 1 && tab === 2 && !visits.length && (
              <button className="sample" onClick={() => edit({})}>
                记录实际到访，补充照片
              </button>
            )}
            {page === 1 && tab === 3 && !wishes.length && (
              <p className="blank">点世界列表上的爱心，收藏想去的地方。</p>
            )}
            {((page === 1 && tab === 4) || (page === 2 && !tab)) &&
              (filtered.length ? (
                <Itineraries
                  saved={filtered}
                  remove={removeTrip}
                  enter={start}
                />
              ) : page === 1 && reel ? null : (
                <div className="empty">
                  <Cuboid size={35} />
                  <h2>{page === 1 ? "还没有保存的行程" : "还没有照片世界"}</h2>
                  <button
                    className="primary"
                    onClick={page === 1 ? () => navigate(0) : camera}
                  >
                    {page === 1 ? "去 3D 漫游，点书签保存" : "拍照建景"}
                  </button>
                </div>
              ))}
            {page === 2 &&
              (tab === 1 ? (
                <Basket store={store} showOrders={() => switchTab(2)} />
              ) : tab === 2 ? (
                <Orders orders={store.orders} />
              ) : tab === 3 ? (
                <div className="settings">
                  <h2>关于世界广场</h2>
                  <p>
                    视频包括 AI 插画示意动画和 Three.js 预渲染短片，进入 3D
                    后实时绘制。单图建景仅模拟有限视差。
                  </p>
                  <p>
                    Muse
                    用本地关键词检索本应用和示例轨迹。没有定位、云端同步或公开发布。示例旧照由
                    AI 生成。
                  </p>
                  <p>
                    商品及评论仅供演示。可在对应页面移除本机轨迹、到访、行程与作品。
                  </p>
                  <button
                    className="chip"
                    onClick={() => {
                      if (update({ comments: [[], [], []] }))
                        say("已清除本机评论");
                    }}
                  >
                    清除本机评论
                  </button>
                </div>
              ) : null)}
            <small className="credit">
              Happy Cookie　/　
              {page === 0
                ? "3D 艺术示意"
                : page === 1 && tab === 1
                  ? "示例旧照为三维渲染"
                  : "仅保存在本机"}
            </small>
          </main>
        </div>
        <Deck
          index={index}
          setIndex={setIndex}
          angle={angle}
          setAngle={setAngle}
          leave={() => discover(true)}
          launch={launch}
          enter={start}
          shop={() => show("shop")}
          comment={() => show("comments")}
          count={comments[index]?.length + (examples[index]?.length||0) || 0}
          blocked={overlay || !browsing}
        />
        {guide && (
          <div inert={overlay} className="gd-container">
            <Discovery
              index={index}
              angle={angle}
              jump={jump}
              close={() => discover(false)}
              reel={openReel}
              legacy={() => list(index < worlds.length ? index : 0)}
            />
          </div>
        )}
        {panel === "reel" && (
          <Reel
            saved={reel}
            save={save}
            close={close}
            city={entries[index].name.split(" · ")[0]}
          />
        )}
        <nav inert={overlay}>
          {[
            [Compass, 0],
            [History, 1],
            [MessageCircle, 3],
            [UserRound, 2],
          ].map(([Icon, i]) => (
            <button
              key={i}
              aria-current={page === i ? "page" : undefined}
              onClick={() => {
                if (i === 0) {
                  discover(false);
                  mode(true);
                }
                navigate(i);
              }}
            >
              <Icon size={21} />
              {["世界", "记录", "我的", "消息"][i]}
            </button>
          ))}
        </nav>
        {(detail || visit || panel) && panel !== "reel" && (
          <div
            className="overlay"
            inert={!!product}
            onClick={(e) => {
              if (e.target === e.currentTarget) close();
            }}
          >
            <section className="drawer" role="dialog" aria-modal>
              <button className="close" aria-label="关闭" onClick={close}>
                <X size={18} />
              </button>
              {panel === "ask" ? (
                <Ask
                  rows={rows}
                  album={album}
                  visits={visits}
                  wishes={wishes}
                  saved={saved}
                  reel={reel}
                  openReel={openReel}
                  enter={start}
                  revisit={revisit}
                />
              ) : panel === "shop" ? (
                <Shop city={index} open={open} />
              ) : panel === "comments" || panel === "messages" ? (
                <Comments
                  city={threadIndex}
                  own={comments[threadIndex]}
                  submit={(text) =>
                    update({
                      comments: comments.map((list, i) =>
                        i === threadIndex ? [text, ...list] : list,
                      ),
                    })
                  }
                />
              ) : panel === "camera" ? (
                <Capture
                  close={close}
                  generate={(photo) =>
                    start({ ...startTrip(0), picture: true, photo })
                  }
                />
              ) : visit ? (
                <Visit
                  initial={visit}
                  submit={(item) =>
                    changeVisits([
                      item,
                      ...visits.filter((x) => x.id !== item.id),
                    ])
                  }
                  remove={(id) =>
                    changeVisits(visits.filter((x) => x.id !== id))
                  }
                />
              ) : (
                <Detail
                  selection={detail}
                  wanted={wishes.includes(detail.city)}
                  wish={wish}
                  visit={edit}
                  enter={start}
                />
              )}
            </section>
          </div>
        )}
        {product && (
          <PhotoLab
            product={product}
            initial={{ city: index }}
            checkout={store.checkout}
            addCart={store.addCart}
            mode="detail"
            back={() => open(null)}
          />
        )}
        {notice && (
          <div className="tnote" role="status">
            {notice}
          </div>
        )}
        {trip && (
          <Travel
            initial={trip}
            remember={remember}
            deskRecord={rows.find((r) => r.desk)}
            checkout={store.checkout}
            addCart={store.addCart}
            leave={(last) => {
              if (
                trip.fromFeed &&
                last?.city === index &&
                last.theme === angle &&
                last.order[0] === trip.order[0] &&
                last.t < 6
              ) {
                const clip = document.querySelector(
                  '.deck video[data-file="' +
                    worlds[index].id +
                    "-" +
                    angle +
                    '.mp4"]',
                );
                if (clip && Math.abs(clip.currentTime - last.t) > 1 / 30)
                  clip.currentTime = last.t;
              }
              enter(null);
            }}
            save={storeTrip}
            removeTrip={removeTrip}
          />
        )}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
