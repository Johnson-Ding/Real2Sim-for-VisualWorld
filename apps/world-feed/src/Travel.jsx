import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ShoppingBag,
  Camera,
  Bookmark,
  ChevronDown,
  ChevronUp,
  X,
  Check,
  Pause,
  Play,
  SkipForward,
  SkipBack,
  Plus,
  Trash2,
  MapPin,
  RotateCcw,
  Scan,
  ChevronRight,
} from "lucide-react";
import { Chat, Orb } from "./Buddy";
import { courtyard } from "./openScene";
import { PhotoLab } from "./PhotoLab";
import { imageUrl, read, write } from "./data";
import worlds from "./routes.json";

import { DeskPanel } from "./DeskPanel";
import { Armchair } from "lucide-react";
const key = "trips";
export const stops = (w) =>
  w.points.map((_, i) =>
    w.tracks.flatMap((t) => t.steps).find((s) => s.i === i),
  );
const steps = (w, theme, mins) =>
  w.tracks[theme].steps.slice(0, mins <= 30 ? 2 : 3).map((s) => s.i);
export function startTrip(city, theme = 2, minutes = 60) {
  return {
    city,
    minutes,
    theme,
    order: steps(worlds[city], theme, minutes),
    t: 0,
  };
}
export function useTrips() {
  const [trip, enter] = useState(/** @type {any} */ (null)),
    [saved, set] = useState(() => read(key, []));
  const data = useRef(saved);
  function put(fn) {
    const next = fn(data.current);
    write(key, next);
    data.current = next;
    set(next);
  }
  return {
    trip,
    enter,
    saved,
    storeTrip: (data) =>
      put((old) => [data, ...old.filter((x) => x.id !== data.id)]),
    removeTrip: (id) => put((old) => old.filter((x) => x.id !== id)),
  };
}
const stamp = (n) => "0:" + String(Math.floor(n)).padStart(2, "0");
export function Travel({
  initial,
  leave,
  save,
  removeTrip,
  remember,
  deskRecord,
  checkout,
  addCart,
}) {
  const [trip, set] = useState(initial),
    [panel, show] = useState(initial.choose ? "world" : ""),
    [lab, open] = useState(
      initial.trial ? "place" : initial.picture || initial.image ? "photo" : "",
    ),
    [file, attach] = useState(initial.photo);
  const [edit, expand] = useState(false),
    [note, say] = useState(""),
    [point, select] = useState(0),
    [playing, play] = useState(false),
    [time, tick] = useState(trip.t);
  const { city, theme, minutes, order } = trip,
    w = worlds[city],
    all = stops(w),
    seconds = w.tracks[theme].steps[0].seconds,
    total = order.length * seconds;
  const [desk, sit] = useState(initial.desk);
  const ctrl = useRef({
      initialPan: initial.pan,
      standing: initial.standing,
      seated: !!initial.desk,
      t: trip.t,
      order,
      seconds,
      play: false,
    }),
    c = ctrl.current,
    stage = useRef(),
    timer = useRef(),
    drag = useRef();
  const current = Math.min(order.length - 1, Math.floor(time / seconds)),
    active = order[current];
  const msg = (t) => {
    say(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => say(""), 2300);
  };
  const snapshot = (id = trip.id) => ({
    id,
    city,
    theme,
    minutes,
    order,
    t: c.t,
    title: w.name.split(" · ")[1] + " · " + all[order[0]].label + "出发",
  });
  function store(data) {
    try {
      save(data);
      return true;
    } catch {
      msg("空间不足，请先删除旧照片");
      return false;
    }
  }
  function persist() {
    if (trip.id && !trip.image) store(snapshot());
  }
  function log() {
    if (initial.image || initial.picture || initial.trial) return;
    const row = {
      ...snapshot(),
      id: undefined,
      standing: c.standing,
      pan: c.pan,
    };
    if (desk)
      row.desk = {
        ...desk,
        started: 0,
        elapsed: desk.elapsed + (desk.started ? Date.now() - desk.started : 0),
      };
    return remember(row);
  }
  function exit() {
    persist();
    if (log() === false && desk) return;
    leave(snapshot());
  }
  function seat() {
    stop();
    c.seated = true;
    c.sitChange = true;
    sit(deskRecord?.desk || { mode: "work", text: "", started: 0, elapsed: 0 });
  }
  function stand() {
    if (!log()) return;
    c.seated = false;
    c.sitChange = true;
    sit(null);
  }
  function stop() {
    c.play = false;
    play(false);
  }
  function modal(name) {
    stop();
    show(name);
  }
  function photo(f) {
    modal("");
    attach(f);
    open("photo");
  }
  useEffect(() => {
    const el = stage.current;
    if (initial.image || initial.picture || initial.trial) return;
    return courtyard(
      el,
      w,
      c,
      Array.from(el.querySelectorAll(".spot")),
      (t, on) => {
        tick(t);
        play(on);
      },
    );
  }, [city]);
  useEffect(() => {
    const changed = () => {
      if (document.hidden) {
        stop();
        persist();
      }
    };
    window.addEventListener("pagehide", persist);
    document.addEventListener("visibilitychange", changed);
    return () => {
      window.removeEventListener("pagehide", persist);
      document.removeEventListener("visibilitychange", changed);
    };
  }, [trip]);
  useEffect(() => {
    return () => clearTimeout(timer.current);
  }, []);
  useEffect(() => {
    const escape = (e) => {
      if (e.key === "Escape") {
        if (lab) back();
        else if (panel) show("");
        else if (edit) expand(false);
        else exit();
      }
    };
    window.addEventListener("keydown", escape);
    return () => window.removeEventListener("keydown", escape);
  });
  function seek(t, smooth = true) {
    c.t = t;
    c.seek = smooth ? 2 : 1;
    tick(t);
  }
  function jump(j) {
    seek((Math.max(0, Math.min(order.length - 1, j)) + 0.81) * seconds);
  }
  function arrange(next, th = theme, min = minutes, idx = 0) {
    c.changed = performance.now();
    const d = { ...trip, order: next, theme: th, minutes: min };
    set(d);
    c.order = next;
    seek((idx + 0.81) * seconds);
    if (trip.id)
      store({
        ...snapshot(),
        ...d,
        t: c.t,
        title: w.name.split(" · ")[1] + " · " + all[next[0]].label + "出发",
      });
    show("");
  }
  function plan(th, min) {
    arrange(steps(w, th, min), th, min);
  }
  function changeCity(i) {
    persist();
    log();
    stop();
    const d = startTrip(i);
    set(d);
    c.order = d.order;
    seek(0, false);
    show("");
    expand(false);
  }
  function pin(copy = false) {
    const id = (!copy && trip.id) || Date.now();
    if (!store(snapshot(id))) return;
    set({ ...trip, id });
    msg("已存入「行程」· 退出时记录进度");
  }
  function focus(i) {
    select(i);
    modal("spot");
    if (order.includes(i)) jump(order.indexOf(i));
  }
  function proposal(q) {
    const th = /灯|市集|摊|买/.test(q)
      ? 2
      : /咖啡|喝/.test(q)
        ? 1
        : /展|书|画|花/.test(q)
          ? 0
          : theme;
    const min = Number(
      q.match(/(30|60|90)/)?.[1] ||
        (/半小时|累|少走|短/.test(q) ? 30 : minutes),
    );
    let next = steps(w, th, min);
    if (/下一站/.test(q))
      next = [
        ...new Set([order[(current + 1) % order.length], ...order]),
      ].slice(0, next.length);
    return { th, min, next };
  }
  const tour = {
    questions: [
      "从" + all[active].label + "去下一站？",
      theme === 1 ? "哪里能逛摊买灯？" : "半小时能喝咖啡吗？",
    ],
    preview: (q) => {
      let { next, min } = proposal(q);
      return (
        w.name +
        " · " +
        min +
        " 分钟\n" +
        next.map((i) => all[i].label).join(" → ") +
        "。" +
        all[next[0]].reason
      );
    },
  };
  const start = () => {
    if (c.play) {
      stop();
      return;
    }
    if (c.t >= total) seek(0);
    c.play = true;
    play(true);
    expand(false);
  };
  const where = order.indexOf(point);
  const back = () => {
    attach(undefined);
    if (initial.image || initial.picture || initial.trial) leave();
    else open("");
  };
  return (
    <div
      className="travel"
      data-feed={initial.fromFeed || undefined}
      data-world={w.id}
      data-track={w.tracks[theme].version + "/" + w.tracks[theme].key}
    >
      <div className="view3" ref={stage}>
        {all.map((s, i) => (
          <button
            className={"spot " + (!i ? "buySpot" : "")}
            key={i}
            onClick={() => (i === 0 ? (stop(), open("detail")) : focus(i))}
          >
            {i === 0 ? (
              <>
                <ShoppingBag size={15} />
                蘑菇灯
              </>
            ) : (
              <>
                <i />
                {s.label}
              </>
            )}
          </button>
        ))}
      </div>
      <div className="tbar">
        <button aria-label="返回" onClick={exit}>
          <ArrowLeft size={20} />
        </button>
        <button disabled={!!desk} onClick={() => modal("world")}>
          {w.name}
          <ChevronDown size={15} />
        </button>
        {!desk && (
          <button aria-label="拍照建世界" onClick={() => photo()}>
            <Camera size={20} />
          </button>
        )}
        <button aria-label="保存行程" onClick={() => pin()}>
          <Bookmark size={19} fill={trip.id ? "currentColor" : "none"} />
        </button>
      </div>
      <small className="art">3D 艺术示意 · 非实景导航</small>
      {!desk && !lab && !panel && !edit && <Orb open={() => modal("buddy")} />}
      {!city && !desk && !edit && !lab && !panel && (
        <button className="sit" onClick={seat}>
          <Armchair size={17} />
          坐下 · 办公 / 自习
        </button>
      )}
      {desk ? (
        <DeskPanel
          desk={desk}
          update={(v) => sit({ ...desk, ...v })}
          save={() => {
            if (log()) msg("座位与内容已保存到记录");
          }}
          stand={stand}
          ctrl={c}
        />
      ) : (
        <div className={"guide " + (edit ? "expanded" : "")}>
          <button
            className="gtitle"
            aria-label={edit ? "收起路线" : "编辑路线"}
            onClick={() => expand(!edit)}
            onPointerDown={(e) => (drag.current = e.clientY)}
            onPointerUp={(e) => {
              if (Math.abs(e.clientY - drag.current) > 24)
                expand(e.clientY < drag.current);
            }}
          >
            <span>
              {edit
                ? "安排我的路线"
                : time > 0
                  ? all[active].label
                  : w.tracks[theme].name + " · " + order.length + " 站"}
            </span>
            <small>{edit ? "收起" : minutes + " 分钟 · 改路线"}</small>
            {edit ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
          {edit ? (
            <div className="options">
              <div className="tgroup">
                {w.tracks.map((t, i) => (
                  <button
                    key={i}
                    className={i === theme ? "on" : ""}
                    onClick={() => plan(i, minutes)}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
              <div className="tgroup">
                {[30, 60, 90].map((m) => (
                  <button
                    key={m}
                    className={m === minutes ? "on" : ""}
                    onClick={() => plan(theme, m)}
                  >
                    {m} 分钟
                  </button>
                ))}
              </div>
              {order.map((i, j) => (
                <div key={i} className="station">
                  <button
                    className="sname"
                    onClick={() => {
                      jump(j);
                      expand(false);
                    }}
                  >
                    <b>0{j + 1}</b>
                    {all[i].label} ·{" "}
                    {Math.floor(minutes / order.length) +
                      (j < minutes % order.length ? 1 : 0)}{" "}
                    分<small>{all[i].reason}</small>
                  </button>
                  <button
                    aria-label={"上移" + all[i].label}
                    disabled={!j}
                    onClick={() => {
                      let a = [...order];
                      a.splice(j, 1);
                      a.splice(j - 1, 0, i);
                      arrange(a, theme, minutes, j - 1);
                    }}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    aria-label={"下移" + all[i].label}
                    disabled={j === order.length - 1}
                    onClick={() => {
                      let a = [...order];
                      a.splice(j, 1);
                      a.splice(j + 1, 0, i);
                      arrange(a, theme, minutes, j + 1);
                    }}
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    aria-label={"移除" + all[i].label}
                    disabled={order.length === 1}
                    onClick={() => arrange(order.filter((k) => k !== i))}
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
              <div className="tgroup">
                {all.map(
                  (s, i) =>
                    !order.includes(i) && (
                      <button
                        key={i}
                        onClick={() =>
                          arrange([...order, i], theme, minutes, order.length)
                        }
                      >
                        <Plus size={15} />
                        {s.label}
                      </button>
                    ),
                )}
              </div>
              <div className="tgroup">
                <button onClick={() => pin(!!trip.id)}>
                  {trip.id ? "另存一条" : "保存路线"}
                </button>
                <button
                  className="on"
                  onClick={() => {
                    seek(0);
                    c.play = true;
                    expand(false);
                  }}
                >
                  <Play size={14} />
                  从头播放
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="gpath">
                {order.map((i, j) => (
                  <button
                    className={current === j ? "now" : ""}
                    key={i}
                    onClick={() => focus(i)}
                  >
                    {j > 0 && <ChevronRight size={12} />}
                    {all[i].label}
                  </button>
                ))}
              </div>
              <div className="movie">
                <button
                  className="run"
                  aria-label={playing ? "暂停" : "播放"}
                  onClick={start}
                >
                  {playing ? (
                    <Pause size={17} fill="white" />
                  ) : (
                    <Play size={17} fill="white" />
                  )}
                </button>
                <button
                  aria-label="上一站"
                  onClick={() => (current ? jump(current - 1) : seek(0))}
                >
                  <SkipBack size={16} />
                </button>
                <input
                  aria-label="预演进度"
                  type="range"
                  min="0"
                  max={total}
                  step=".01"
                  value={time}
                  onChange={(e) => {
                    stop();
                    seek(+e.target.value, false);
                  }}
                />
                <small>
                  {stamp(time)} / {stamp(total)}
                </small>
                <button
                  aria-label="下一站"
                  onClick={() =>
                    current === order.length - 1 ? seek(0) : jump(current + 1)
                  }
                >
                  <SkipForward size={16} />
                </button>
              </div>
            </>
          )}
        </div>
      )}
      {note && <div className="tnote">{note}</div>}
      {panel && (
        <div
          className="overlay"
          onClick={(e) => {
            if (e.target === e.currentTarget) show("");
          }}
        >
          <section className="drawer">
            <button
              className="close"
              aria-label="关闭"
              onClick={() => show("")}
            >
              <X size={18} />
            </button>
            {panel === "world" ? (
              <>
                <h2>去哪里逛？</h2>
                {worlds.map((a, i) => (
                  <button
                    key={i}
                    className="wrow"
                    onClick={() => changeCity(i)}
                  >
                    <img src={imageUrl("space" + i)} />
                    <span>
                      {a.name}
                      <small>{a.tracks.map((t) => t.name).join(" · ")}</small>
                    </span>
                    {i === city ? (
                      <Check size={17} />
                    ) : (
                      <ChevronRight size={17} />
                    )}
                  </button>
                ))}
                <small>艺术化路线，停留时间为建议，非营业信息。</small>
              </>
            ) : panel === "buddy" ? (
              <Chat
                tour={tour}
                apply={(q) => {
                  const { th, min, next } = proposal(q);
                  arrange(next, th, min);
                  expand(true);
                }}
                picture={photo}
                trial={(f) => {
                  modal("");
                  attach(f);
                  open("place");
                }}
              />
            ) : (
              <>
                <h2>{all[point].label}</h2>
                <p>{all[point].reason}</p>
                <small>
                  {where >= 0
                    ? "第 " +
                      (where + 1) +
                      " 站 · 建议停留 " +
                      (Math.floor(minutes / order.length) +
                        (where < minutes % order.length ? 1 : 0)) +
                      " 分钟"
                    : "可加入当前路线"}
                </small>
                <div className="tgroup">
                  {where >= 0 ? (
                    <button
                      className="on"
                      onClick={() => {
                        jump(where);
                        show("");
                      }}
                    >
                      到这一站
                    </button>
                  ) : (
                    <button
                      className="on"
                      onClick={() =>
                        arrange([...order, point], theme, minutes, order.length)
                      }
                    >
                      加入路线
                    </button>
                  )}
                  {!point && (
                    <button
                      onClick={() => {
                        show("");
                        open("detail");
                      }}
                    >
                      <ShoppingBag size={16} /> 看蘑菇灯
                    </button>
                  )}
                  {where >= 0 && order.length > 1 && (
                    <button
                      onClick={() => arrange(order.filter((i) => i !== point))}
                    >
                      移除
                    </button>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}
      {lab && (
        <PhotoLab
          checkout={checkout}
          addCart={addCart}
          initial={{ ...initial, city }}
          mode={lab}
          file={file}
          back={back}
          save={save}
          removeTrip={removeTrip}
          exit={exit}
        />
      )}
    </div>
  );
}
