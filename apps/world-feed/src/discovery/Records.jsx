import { useState } from "react";
import {
  Sparkles,
  ChevronRight,
  ArrowUp,
  MessageCircle,
  ArrowUpRight,
} from "lucide-react";
import worlds from "../routes.json";
import { stops, startTrip } from "../Travel";
import { location } from "../Muse";
import { places } from "../activities";
import { imageUrl } from "../data";
import { shots } from "./Discovery";
import { examples } from "../Community";

export function Messages({ comments, show }) {
  return (
    <div className="gd-msg">
      <small>互动通知 · 仅本机可见，不会对外发送</small>
      {worlds.map((w, i) => (
        <button key={w.id} onClick={() => show(i)}>
          <MessageCircle size={21} />
          <div>
            <b>{w.name}</b>
            <small>
              {comments[i].length ? "我的本机评论" : "示例 · 访客评论"}
            </small>
            <p>{comments[i][0] || examples[i]?.[0] || "还没有留言"}</p>
          </div>
          <ChevronRight size={18} />
        </button>
      ))}
    </div>
  );
}

function day(t) {
  const d = new Date(t);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}
function sources({
  rows,
  visits,
  wishes,
  album,
  saved,
  reel,
  openReel,
  enter,
  revisit,
}) {
  const a = [];
  function add(r, type, text, action, date, kind = "") {
    a.push({
      city: worlds[r.city].name,
      type,
      text,
      action,
      date,
      img: imageUrl("space" + r.city),
      kind,
    });
  }
  for (const r of rows)
    add(
      r,
      "线上",
      r.desk
        ? (r.desk.mode === "work" ? "办公" : "自习") +
            " · " +
            places.garden.desk.name +
            " " +
            (r.desk.text || "")
        : "漫游 · " + location(r),
      () => enter(r),
      day(r.at),
      r.desk ? "座位 便笺 水镜庭院" : "",
    );
  for (const r of [...visits, ...album])
    add(
      r,
      r.film == null ? "实际到访" : "示例旧照",
      stops(worlds[r.city])[r.station].label + " · " + (r.note || "未写笔记"),
      () => enter(revisit(r)),
      r.date,
    );
  for (const city of wishes)
    add({ city }, "计划", "想去", () => enter(startTrip(city)));
  for (const r of saved.filter((x) => !x.image))
    add(
      r,
      "计划",
      "已存路线 · " +
        r.order.map((i) => stops(worlds[r.city])[i].label).join(" → "),
      () => enter(r),
      day(r.id),
    );
  if (reel) {
    const list = shots(reel.ids);
    a.push({
      city: list[0].city,
      type: "计划",
      date: day(reel.at),
      text: "已存路线预演 · " + list.map((v) => v.label).join(" → "),
      kind: list.map((v) => v.name).join(" "),
      img: imageUrl("shot-" + list[0].id),
      action: openReel,
    });
  }
  return a.sort((a, b) => (b.date || "").localeCompare(a.date || ""));
}
function find(all, input) {
  let q = input
    .trim()
    .replace(/[?？。，！\s]/g, "")
    .replace(/工作|写东西/g, "办公")
    .replace(/学习/g, "自习")
    .replace(/坐过|坐在|坐|座椅/g, "座位")
    .replace(/线下|到访过|去过|去了/g, "到访")
    .replace(/浏览|看过|逛过/g, "线上")
    .replace(/行程|改线|线路/g, "路线")
    .replace(/照片/g, "旧照");
  const today = new Date(),
    at = (n) =>
      day(new Date(today.getFullYear(), today.getMonth(), today.getDate() + n));
  let dates = () => true;
  q = q.replace(
    /今天|昨天|前天|本周|这周|上周|本月|上月|去年|今年|近七天|最近7天|\d{4}(?:年|-|\/)\d{1,2}(?:月|-|\/)\d{1,2}日?|\d{4}年?\d{1,2}月|\d{4}年?|\d{1,2}月(?:\d{1,2}日)?/g,
    (k) => {
      const monday = -((today.getDay() + 6) % 7),
        n = k.match(/\d+/g)?.map(Number);
      if (k.includes("周")) {
        const start = monday - (k === "上周" ? 7 : 0);
        dates = (d) => d >= at(start) && d < at(start + 7);
      } else if (k.endsWith("天") && k.length === 2)
        dates = (d) => d === at(-["今天", "昨天", "前天"].indexOf(k));
      else if (k.endsWith("天")) dates = (d) => d >= at(-6) && d <= at(0);
      else if (n)
        dates = (d) =>
          !!d &&
          n.every(
            (x, i) => x === Number(d.split("-")[i + (n[0] < 100 ? 1 : 0)]),
          );
      else {
        const m = day(
          new Date(
            today.getFullYear() - (k === "去年" ? 1 : 0),
            today.getMonth() - (k === "上月" ? 1 : 0),
            1,
          ),
        ).slice(0, k.endsWith("年") ? 4 : 7);
        dates = (d) => d?.startsWith(m);
      }
      return "";
    },
  );
  const example = /示例|旧照/.test(q);
  const last = /上次|最近一次/.test(q);
  const keys = [];
  q = q.replace(
    /杭州|伦敦|天目里|博罗市场|泰晤士河岸|水镜庭院|咖啡|市集|花店|面包|观景台|书房|旧书摊|旧照|示例|办公|自习|座位|便笺|漫游|线上|实际|到访|计划|想去|路线|预演|已存|保存/g,
    (k) => {
      keys.push(k === "保存" ? "已存" : k);
      return "";
    },
  );
  const rest = q.replace(
    /最近一次|上次|之前|最近|我|有过|那个|最近的|过什么|看看我|哪里|都|了|的|是|在|哪里|哪儿|什么|哪些|哪|吗|怎么|找找|找|看看|记录|过|看|帮|过的|地方|做|事|一|去|翻|有|那|个|和|还|请|给|查|时|候|活动/g,
    "",
  );
  if (rest) keys.push(rest);
  const matches = all.filter((r) => {
    const text = [r.city, r.type, r.text, r.kind, r.date].join(" ");
    return (
      (example || r.type !== "示例旧照") &&
      dates(r.date) &&
      keys.every((k) =>
        ["到访", "实际", "线上", "计划", "旧照", "示例"].includes(k)
          ? r.type.includes(k)
          : text.includes(k),
      )
    );
  });
  return last ? matches.slice(0, 1) : matches;
}
export function Ask(props) {
  const [input, set] = useState(""),
    [q, ask] = useState("");
  const items = q ? find(sources(props), q) : [],
    first = items[0];
  return (
    <div className="gd-ask">
      <h2>
        <Sparkles size={20} />
        问问 Muse
      </h2>
      <small>只查本机记录 · 示例旧照需单独询问</small>
      <div className="gd-questions">
        {[
          "上次在天目里坐哪儿",
          "今天的线上记录",
          "我去过哪里",
          "已存路线",
          "伦敦旧照",
        ].map((x) => (
          <button
            className="gd-tag"
            key={x}
            onClick={() => {
              set(x);
              ask(x);
            }}
          >
            {x}
          </button>
        ))}
      </div>
      <form
        className="query"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input.trim());
        }}
      >
        <input
          aria-label="问问 Muse"
          placeholder="问时间、地点或活动"
          value={input}
          onChange={(e) => set(e.target.value)}
        />
        <button aria-label="查找" disabled={!input.trim()}>
          <ArrowUp size={19} />
        </button>
      </form>
      {q && (
        <div role="status">
          <p>
            {first
              ? "找到 " +
                items.length +
                " 条。" +
                (first.date ? first.date + "，" : "") +
                first.city +
                " 的" +
                first.type +
                "记录是「" +
                first.text.slice(0, 50) +
                "」。"
              : "没找到相关记录。可以换个地点、日期或活动再问。"}
          </p>
          {items.map((r, i) => (
            <button className="gd-source" key={i} onClick={r.action}>
              <img src={r.img} alt="" />
              <div>
                <small>
                  来源 · {r.type}　{r.date || "未记日期"}
                </small>
                <strong>{r.city}</strong>
                <p>{r.text}</p>
              </div>
              <ArrowUpRight size={17} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
