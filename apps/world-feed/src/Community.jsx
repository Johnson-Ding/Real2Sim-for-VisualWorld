import { useState, useRef } from "react";
import { Images, ArrowUp } from "lucide-react";
import { MediaMenu } from "./BuddyMedia";
import { loadPhoto } from "./PhotoLab";
import { imageUrl } from "./data";
import worlds from "./routes.json";
export const examples = [
  [
    "树影落在水里，像多了一座花园。",
    "很想在池边坐一个下午。",
    "办公桌前刚好能看见雕塑。",
    "书房那条路很安静。",
    "点蘑菇灯还能试摆。",
    "喜欢咖啡窗的灯光。",
    "看展以后可以去逛市集。",
  ],
  [
    "水果摊的颜色真好看。",
    "条纹棚下的小灯很可爱。",
    "一直走到尽头就是花店。",
    "喜欢铁架下的光。",
    "买点面包带去河边。",
    "来一杯烘焙咖啡。",
  ],
  [
    "想在栏杆旁等渡船。",
    "河边的旧书摊很有意思。",
    "砖墙边的露台适合看水。",
    "看完画展再沿河走。",
    "书摊旁有一盏小灯。",
  ],
];
export function Comments({ city, own, submit }) {
  const [q, set] = useState(""),
    body = useRef();
  const all = [...own, ...(examples[city]||[])];
  return (
    <>
      <h2>
        {worlds[city].name.split(" · ")[1]} · {all.length} 条评论
      </h2>
      <small>示例评论仅供演示，新增内容只在本机可见。</small>
      <div className="comments" ref={body}>
        {all.map((text, i) => (
          <div key={i}>
            <small>
              {i < own.length
                ? "我 · 本机"
                : "示例 · 访客 " + (i - own.length + 1)}
            </small>
            {text}
          </div>
        ))}
      </div>
      <form
        className="buddy-input"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim() && submit(q.trim())) {
            set("");
            body.current.scrollTop = 0;
          }
        }}
      >
        <input
          placeholder="留下本机评论"
          aria-label="本机评论"
          maxLength={180}
          value={q}
          onChange={(e) => set(e.target.value)}
        />
        <button className="primary" disabled={!q.trim()} aria-label="添加评论">
          <ArrowUp size={17} />
        </button>
      </form>
    </>
  );
}
export function Capture({ generate, close }) {
  const [photo, set] = useState(),
    [error, warn] = useState(""),
    [cam, open] = useState(true),
    picker = useRef();
  async function take(file) {
    open(false);
    warn("正在读取…");
    try {
      const data = await loadPhoto(file);
      set(data.image);
      warn("");
    } catch {
      warn("请换一张有效照片。");
    }
  }
  return (
    <>
      <h2>{photo ? "把这张照片变成一个世界吗？" : "拍照建景"}</h2>
      <p>单照仅有有限视差，照片只在本机处理，不会自动发布。</p>
      {photo ? (
        <img className="original" alt="原图预览" src={photo} />
      ) : (
        <>
          {cam && (
            <MediaMenu
              mode="image"
              close={() => open(false)}
              setMode={() => {}}
              add={(a) => take(a.file)}
            />
          )}
          <input
            type="file"
            hidden
            ref={picker}
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files[0];
              if (file) take(file);
              e.target.value = "";
            }}
          />
          <button className="sample" onClick={() => picker.current.click()}>
            <Images size={18} />
            从相册选择
          </button>
          <button className="sample" onClick={() => take(imageUrl("space0"))}>
            <img src={imageUrl("space0")} alt="" />
            使用天目里样图
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="tgroup">
        <button onClick={close}>取消</button>
        {(photo || !cam) && (
          <button
            onClick={() => {
              set(null);
              warn("");
              open(true);
            }}
          >
            重拍
          </button>
        )}
        {photo && (
          <button className="on" onClick={() => generate(photo)}>
            生成世界
          </button>
        )}
      </div>
    </>
  );
}
