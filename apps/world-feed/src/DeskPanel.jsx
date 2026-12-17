import { useEffect, useState } from "react";
import { timerText, places } from "./activities";
export function DeskPanel({ desk, update, save, stand, ctrl }) {
  const [now, tick] = useState(Date.now);
  const { mode, text, started, elapsed } = desk;
  const duration = elapsed + (started ? Math.max(0, now - started) : 0);
  useEffect(() => {
    if (started) {
      const id = setInterval(() => tick(Date.now()), 250);
      return () => clearInterval(id);
    }
  }, [started]);
  useEffect(() => {
    ctrl.screen = mode === "work" ? text : "专注中  /  " + timerText(duration);
  }, [text, mode, duration]);
  return (
    <section className="guide desk">
      <div className="lineup">
        <strong>{places.garden.desk.name}</strong>
        {["work", "study"].map((m, i) => (
          <button
            key={m}
            aria-pressed={mode === m}
            onClick={() => update({ mode: m, elapsed: duration, started: 0 })}
          >
            {i ? "自习" : "办公"}
          </button>
        ))}
      </div>
      {mode === "work" ? (
        <textarea
          aria-label="本地便笺"
          placeholder="本地便笺，写在这里…"
          maxLength={600}
          value={text}
          onChange={(e) => update({ text: e.target.value })}
        />
      ) : (
        <div className="lineup">
          <time>{timerText(duration)}</time>
          <button
            onClick={() => {
              tick(Date.now());
              update({ started: started ? 0 : Date.now(), elapsed: duration });
            }}
          >
            {started ? "暂停专注" : elapsed ? "继续专注" : "开始专注"}
          </button>
        </div>
      )}
      <div className="tgroup">
        <button onClick={stand}>起身</button>
        <button className="on" onClick={save}>
          保存到记录
        </button>
      </div>
    </section>
  );
}
