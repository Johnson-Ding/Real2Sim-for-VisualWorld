import { useState, useRef, useEffect } from "react";
import {
  Plus,
  ArrowUp,
  X,
  ArrowUpRight,
  ChevronRight,
  CornerDownRight,
  ArrowLeft,
} from "lucide-react";

import { read, write } from "./data";
export function Orb({ open }: { open: () => void }) {
  const el = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ side: number; y: number }>(() =>
    read("orb", { side: 1, y: 0.22 }),
  );
  const [move, setMove] = useState<number[]>();
  const grab = useRef<
    { x: number; y: number; dx: number; dy: number; drag: boolean } | undefined
  >(undefined);
  const x = pos.side ? "calc(100% - 58px)" : "10px",
    y = "calc(" + 100 * pos.y + "% - " + 48 * pos.y + "px)";
  return (
    <div className="orbit">
      <button
        aria-label="问问 Buddy"
        ref={el}
        className={"orb " + (move ? "drag" : "")}
        style={{ left: move ? move[0] : x, top: move ? move[1] : y }}
        onPointerDown={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          e.currentTarget.setPointerCapture(e.pointerId);
          grab.current = {
            x: e.clientX,
            y: e.clientY,
            dx: e.clientX - r.left,
            dy: e.clientY - r.top,
            drag: false,
          };
        }}
        onPointerMove={(e) => {
          const g = grab.current;
          if (
            !g ||
            (!g.drag && Math.hypot(e.clientX - g.x, e.clientY - g.y) <= 8)
          )
            return;
          g.drag = true;
          const r = e.currentTarget.parentElement!.getBoundingClientRect();
          setMove([
            Math.max(0, Math.min(r.width - 48, e.clientX - r.left - g.dx)),
            Math.max(0, Math.min(r.height - 48, e.clientY - r.top - g.dy)),
          ]);
        }}
        onPointerUp={(e) => {
          if (move) {
            const r = e.currentTarget.parentElement!.getBoundingClientRect();
            const next = {
              side: +(move[0] + 24 > r.width / 2),
              y: move[1] / (r.height - 48),
            };
            setPos(next);
            try {
              write("orb", next);
            } catch {}
            setMove(undefined);
          }
        }}
        onPointerCancel={() => {
          grab.current = undefined;
          setMove(undefined);
        }}
        onClick={(e) => {
          if (!grab.current?.drag || !e.detail) {
            open();
          }
          grab.current = undefined;
        }}
      >
        <span className="face">
          <i />
          <i />
        </span>
      </button>
    </div>
  );
}

import {
  Attachments,
  MediaMenu,
  type Attachment,
  type Menu,
} from "./BuddyMedia";
import "./Buddy.css";
export function Chat({
  picture,
  trial,
  tour,
  apply,
}: {
  picture: (file: Blob) => void;
  trial: (file: Blob) => void;
  tour: { questions: string[]; preview: (q: string) => string };
  apply: (q: string) => void;
}) {
  const [q, set] = useState(""),
    [reply, show] = useState(""),
    [menu, setMenu] = useState<Menu>(),
    [draft, files] = useState<Attachment[]>([]);
  const image = draft.find((f) => f.kind === "image");
  const capturing = menu === "image" || menu === "audio";
  const media = menu && (
    <MediaMenu
      mode={menu}
      setMode={setMenu}
      close={() => setMenu(undefined)}
      add={(file) => files((a) => [...a, file])}
    />
  );
  return (
    <div className="chat">
      <div className="buddy-body" inert={capturing}>
        {reply ? (
          <div className="proposal-area">
            <button
              className="start-over"
              onClick={() => {
                show("");
                set("");
              }}
            >
              <ArrowLeft size={13} /> 换个问题
            </button>
            <h3>{reply}</h3>
            <div className="proposal">
              <small>本地路线建议 · 待确认</small>
              <h3>{tour.preview(reply)}</h3>
              <button className="primary" onClick={() => apply(reply)}>
                应用到路线 <ArrowUpRight size={15} />
              </button>
            </div>
          </div>
        ) : (
          <div className="buddy-prompts">
            <small>随行向导 · 本地模拟</small>
            {tour.questions.map((s) => (
              <button key={s} onClick={() => show(s)}>
                {s}
                <ArrowUpRight size={16} />
              </button>
            ))}
          </div>
        )}
      </div>
      {image && (
        <div className="flex gap-2">
          <button className="chip" onClick={() => trial(image.file)}>
            试摆蘑菇灯
          </button>
          <button className="chip" onClick={() => picture(image.file)}>
            用照片创建世界
          </button>
        </div>
      )}
      {!capturing && (
        <Attachments
          items={draft}
          remove={(id) => files((a) => a.filter((i) => i.id !== id))}
        />
      )}
      {draft.length > 0 && <small>只按文字改线，附件留在本次对话。</small>}
      {capturing && media}
      <form
        className="buddy-input"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim() && !menu) show(q.trim());
        }}
      >
        <button
          className="buddy-add"
          type="button"
          aria-label={menu ? "收起附件" : "添加附件"}
          onClick={() => setMenu(menu ? undefined : "tools")}
        >
          {menu ? <X size={19} /> : <Plus size={20} />}
        </button>
        {menu === "tools" && media}
        <input
          aria-label="问 Buddy"
          hidden={menu === "tools"}
          disabled={capturing}
          placeholder="试试「30 分钟喝咖啡」"
          value={q}
          onChange={(e) => set(e.target.value)}
          maxLength={140}
        />
        <button
          className="primary round"
          aria-label="发送"
          disabled={!!menu || !q.trim()}
        >
          <ArrowUp size={19} />
        </button>
      </form>
    </div>
  );
}
