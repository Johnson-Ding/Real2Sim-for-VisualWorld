import { useState } from "react";
import { stops } from "./Travel";
import worlds from "./routes.json";
import { timerText, places } from "./activities";
import { imageUrl } from "./data";
import { Trash2, ArrowUpRight } from "lucide-react";
export const location = (r) =>
  stops(worlds[r.city])[
    r.desk ? 1 : r.order[Math.min(r.order.length - 1, Math.floor(r.t / 6))]
  ].label;
const activity = (r) =>
  r.desk ? (r.desk.mode === "work" ? "办公" : "自习") : "漫游";
export function Muse({ rows, visits, album, enter, remove, Memory, edit }) {
  const [pending, ask] = useState(null);
  const [group, select] = useState("时间");
  const found = rows,
    extra = [...visits, ...album];
  const groups = new Map();
  for (const r of found) {
    const label =
      group === "时间"
        ? new Date(r.at).toLocaleDateString()
        : group === "地点"
          ? worlds[r.city].name
          : activity(r);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(r);
  }
  return (
    <div className="muse">
      {found.length > 0 && (
        <>
          <div className="lineup grouping">
            <strong>{"继续上次"}</strong>
            {["时间", "地点", "活动"].map((s) => (
              <button
                aria-pressed={group === s}
                key={s}
                onClick={() => select(s)}
              >
                {s}
              </button>
            ))}
          </div>
          {[...groups].map(([key, items]) => (
            <div key={key}>
              <small className="day">{key}</small>
              {items.map((r) => (
                <div className="trace" key={r.at}>
                  <button onClick={() => enter(r)}>
                    <img src={imageUrl("space" + r.city)} alt="" />
                    <div>
                      <small>
                        线上{activity(r)} ·{" "}
                        {new Date(r.at).toLocaleTimeString()}
                      </small>
                      <strong>
                        {worlds[r.city].name.split(" · ")[1]} ·{" "}
                        {r.desk ? places.garden.desk.name : location(r)}
                      </strong>
                      <small>
                        {r.desk
                          ? (r.desk.text || "本地便笺") +
                            " · " +
                            timerText(r.desk.elapsed)
                          : "回到 " + r.t.toFixed(1) + " 秒处"}
                      </small>
                    </div>
                    <ArrowUpRight size={15} />
                  </button>
                  <button
                    aria-label="删除轨迹"
                    onClick={() => (pending === r.at ? remove(r) : ask(r.at))}
                  >
                    {pending === r.at ? "确认" : <Trash2 size={15} />}
                  </button>
                </div>
              ))}
            </div>
          ))}
        </>
      )}
      {extra.length > 0 && <h3>{"到访与示例旧照"}</h3>}
      {extra.map((r, i) => (
        <Memory key={r.id || i} item={r} edit={edit} enter={enter} />
      ))}
      {!extra.length && !found.length && (
        <p className="blank">没有相关轨迹。换一个地点或活动试试。</p>
      )}
    </div>
  );
}
