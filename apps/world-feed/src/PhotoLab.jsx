import { useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  Camera,
  Images,
  Trash2,
  Plus,
  Minus,
  Check,
  RotateCcw,
  X,
  Move,
} from "lucide-react";
import { imageUrl } from "./data";
import { MediaMenu } from "./BuddyMedia";

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
import { lamp, Model } from "./Commerce";
import { Lamp3D as Lamp } from "./Lamp";
// Sample the image locally. Rank low-texture footprints below strong horizontal lines.
function analyse(img, size) {
  const cv = document.createElement("canvas");
  cv.width = 120;
  cv.height = 100;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0, 120, 100);
  const d = g.getImageData(0, 0, 120, 100).data;
  const l = (x, y) => {
    const n = 4 * (x + 120 * y);
    return d[n] * 0.3 + d[n + 1] * 0.59 + d[n + 2] * 0.11;
  };
  const lines = Array.from(
    { length: 98 },
    (_, y) =>
      Array.from({ length: 119 }, (_, x) =>
        Math.abs(l(x, y + 1) - l(x, y)),
      ).reduce((a, b) => a + b) / 119,
  );
  let horizon = 44;
  for (let y = 45; y < 77; y++) if (lines[y] > lines[horizon]) horizon = y;
  let a = [];
  const pad = size ? 15 : 11;
  for (let y = 53; y < 89; y += 3)
    for (let x = 18; x <= 102; x += 4) {
      let score = 0;
      for (let i = x - pad; i < x + pad; i += 2)
        for (let j = y - 4; j < y + 4; j++)
          score +=
            Math.abs(l(i, j) - l(i + 1, j)) + Math.abs(l(i, j) - l(i, j + 1));
      score =
        score / (pad * 8) +
        Math.abs(y - horizon - 8) * 0.42 -
        (lines[y - 5] + lines[y + 3]) * 0.26;
      a.push({ x: x / 120, y: y / 100, score });
    }
  const places = [];
  for (let p of a.sort((a, b) => a.score - b.score)) {
    if (places.every((q) => Math.hypot(q.x - p.x, q.y - p.y) > 0.23))
      places.push(p);
    if (places.length === 4) break;
  }
  return { places, horizon: clamp(horizon / 100, 0.48, 0.72) };
}
export async function loadPhoto(file, size = 0) {
  if (
    file instanceof Blob &&
    (!file.type.startsWith("image/") ||
      file.type === "image/svg+xml" ||
      !file.size)
  )
    throw Error("Invalid photo");
  const img = new Image(),
    url = file instanceof Blob ? URL.createObjectURL(file) : file;
  try {
    img.src = url;
    await img.decode();
    const cv = document.createElement("canvas"),
      ratio = Math.min(1, 1050 / Math.max(img.width, img.height));
    cv.width = img.width * ratio;
    cv.height = img.height * ratio;
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    return {
      ...analyse(img, size),
      image: cv.toDataURL("image/jpeg", 0.79),
      aspect: img.width / img.height,
    };
  } finally {
    if (file instanceof Blob) URL.revokeObjectURL(url);
  }
}
// Project the rear wall and a receding floor strip by strip with a shared hinge.
function View({ photo, pins, update }) {
  const [cam, move] = useState([0, 0]),
    [add, mark] = useState(false),
    [name, set] = useState(""),
    [active, choose] = useState(-1);
  const ref = useRef(),
    down = useRef(),
    [img, ready] = useState();
  useEffect(() => {
    let image = new Image();
    image.onload = () => ready(image);
    image.src = photo.image;
  }, [photo]);
  const depth = (y) =>
    1 + Math.max(0, (y - photo.horizon) / (1 - photo.horizon)) * 1.6;
  const project = ([x, y]) => [
    0.5 + (x - 0.5) * 1.19 + cam[0] * depth(y),
    0.5 + (y - 0.5) * 1.19 + cam[1] * depth(y),
  ];
  useEffect(() => {
    if (!img) return;
    const cv = ref.current,
      g = cv.getContext("2d");
    for (let i = 0; i < img.height; i++) {
      const [x, y] = project([0, i / img.height]),
        next = project([0, (i + 1) / img.height]);
      g.drawImage(
        img,
        0,
        i,
        img.width,
        1,
        x * cv.width,
        y * cv.height,
        cv.width * 1.19,
        (next[1] - y) * cv.height + 1,
      );
    }
  }, [cam, img]);
  return (
    <>
      <div
        className="projection"
        style={{ aspectRatio: photo.aspect }}
        onPointerDown={(e) => {
          if (e.target.tagName !== "CANVAS") return;
          const b = e.currentTarget.getBoundingClientRect();
          if (add) {
            const y = (e.clientY - b.top) / b.height,
              x = (e.clientX - b.left) / b.width;
            let low = 0,
              high = 1;
            for (let k = 0; k < 15; k++) {
              let m = (low + high) / 2;
              if (project([0, m])[1] < y) low = m;
              else high = m;
            }
            const u = (x - 0.5 - cam[0] * depth(low)) / 1.19 + 0.5;
            update([
              ...pins,
              {
                point: [u, low],
                label: name.trim() || "地点 " + (pins.length + 1),
              },
            ]);
            choose(pins.length);
            mark(false);
            set("");
            return;
          }
          down.current = [e.clientX, e.clientY, ...cam];
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const a = down.current;
          if (a)
            move([
              clamp(a[2] + (e.clientX - a[0]) * 0.00048, -0.035, 0.035),
              clamp(a[3] + (e.clientY - a[1]) * 0.00038, -0.035, 0.035),
            ]);
        }}
        onPointerUp={() => (down.current = null)}
        onPointerCancel={() => (down.current = null)}
      >
        <canvas
          ref={ref}
          width={1000}
          height={Math.min(2600, Math.round(1000 / photo.aspect))}
        />
        {pins.map((p, i) => {
          let [x, y] = project(p.point);
          return (
            <button
              className="pdot"
              key={i}
              style={{ left: 100 * x + "%", top: 100 * y + "%" }}
              onClick={() => choose(i)}
            >
              {i + 1}
            </button>
          );
        })}
      </div>
      {active >= 0 && pins[active] && (
        <div className="tgroup">
          <span>
            {active + 1} · {pins[active].label}
          </span>
          <button
            onClick={() => {
              update(pins.filter((_, i) => i !== active));
              choose(-1);
            }}
          >
            移除热点
          </button>
        </div>
      )}
      {add ? (
        <div className="tgroup">
          <input
            value={name}
            maxLength={15}
            placeholder="地点名称，填好后点照片"
            onChange={(e) => set(e.target.value)}
          />
          <button onClick={() => mark(false)}>取消</button>
        </div>
      ) : (
        <div className="tgroup">
          <button onClick={() => mark(true)}>
            <Plus size={16} />
            添加热点
          </button>
          <button onClick={() => move([0, 0])}>回正视角</button>
        </div>
      )}
      <small>
        拖动照片移动视角。单图按横向边缘估计墙面和地面，仅有小幅视差，不能看见遮挡后的区域。
      </small>
    </>
  );
}
export function PhotoLab({
  initial,
  mode,
  file,
  back,
  save,
  removeTrip,
  exit,
  product = lamp,
  checkout,
  addCart,
}) {
  const [step, go] = useState(mode),
    [size, choose] = useState(0),
    [qty, count] = useState(1),
    [photo, set] = useState(initial.image ? initial : null),
    [pins, update] = useState(initial.pins || []);
  const [pos, put] = useState(),
    [spot, select] = useState(0),
    [scale, zoom] = useState(1),
    [angle, rotate] = useState(0),
    [before, hide] = useState(false),
    [error, warn] = useState(""),
    [menu, media] = useState();
  const picker = useRef(),
    drag = useRef(),
    loading = useRef(0);
  const price = product.price[size],
    variant = product.spec[size];
  const item = {
    title: product.title,
    key: [initial.city, product.id, size].join("-"),
    city: initial.city,
    price,
    variant,
    qty,
  };
  async function take(f) {
    const token = ++loading.current;
    warn("正在本机读取…");
    try {
      const result = await loadPhoto(f, size);
      if (loading.current !== token) return;
      set(result);
      update([]);
      put(result.places[0]);
      select(0);
      zoom(1);
      rotate(0);
      hide(false);
      warn("");
    } catch {
      warn("照片无法读取，请换一张 JPG 或 PNG。");
    }
  }
  useEffect(() => {
    if (file) take(file);
  }, [file]);
  function clear() {
    loading.current++;
    set(null);
    warn("");
    update([]);
    if (initial.image) removeTrip(initial.id);
  }
  function backOne() {
    if (menu) media(undefined);
    else if (step === "order") go(photo ? "place" : "detail");
    else if (step === "place") go("detail");
    else back();
  }
  const photoMode = step === "photo";
  const width =
    ((size ? 0.3 : 0.23) * scale * (pos?.y || 0.7)) /
    0.7 /
    Math.max(1, photo?.aspect || 1);
  return (
    <div className={"lab " + step}>
      <div className="labhead">
        <button
          aria-label="上一步"
          onClick={step === "result" ? back : backOne}
        >
          <ArrowLeft size={20} />
        </button>
        <h3>
          {
            {
              photo: "照片建景",
              detail: "市集好物",
              place: "放到我家",
              order: "确认模拟订单",
              result: "模拟订单",
            }[step]
          }
        </h3>
        <button aria-label="返回场景" onClick={back}>
          <X size={18} />
        </button>
      </div>
      <div className="labbody">
        {step === "detail" ? (
          <>
            <div className="studio">
              <Model product={product} size={size} />
            </div>
            <small>
              {product.id === "lamp" ? "STUDIO 07　/　器物 001" : "世界好物"}
            </small>
            <h2>{product.title}</h2>
            <p>{product.desc}</p>
            <div className="tgroup">
              {product.spec.map((s, i) => (
                <button
                  className={size === i ? "on" : ""}
                  key={s}
                  onClick={() => {
                    choose(i);
                    if (photo) take(photo.image);
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
            <h2>¥ {price}</h2>
            <small>概念商品 · 仅供模拟体验</small>
          </>
        ) : step === "order" ? (
          <>
            <div className="studio compact">
              <Model product={product} size={size} />
            </div>
            <h2>{product.title}</h2>
            <p>
              {variant}　/　¥ {price}
            </p>
            <div className="tgroup">
              <button
                aria-label="减一件"
                disabled={qty === 1}
                onClick={() => count(qty - 1)}
              >
                <Minus size={15} />
              </button>
              {qty} 件
              <button
                aria-label="加一件"
                disabled={qty >= 9}
                onClick={() => count(qty + 1)}
              >
                <Plus size={15} />
              </button>
            </div>
            <h2>合计 ¥ {price * qty}</h2>
            <p>仅演示下单流程，无需地址或支付，不会发货。</p>
          </>
        ) : step === "result" ? (
          <div className="result">
            <Check size={50} />
            <h2>模拟下单成功</h2>
            <p>
              {product.title} × {qty}
            </p>
            <p>
              {variant}　¥ {price * qty}
            </p>
            <small>没有扣款，没有生成真实订单。</small>
          </div>
        ) : (
          <>
            {menu ? (
              <MediaMenu
                mode={menu}
                setMode={media}
                close={() => media(undefined)}
                add={(a) => take(a.file)}
              />
            ) : !photo ? (
              <>
                <div className="studio">
                  <Camera size={58} strokeWidth={1} />
                </div>
                <h2>{photoMode ? "从一张照片出发" : "选一张家里的照片"}</h2>
                <p>
                  {photoMode
                    ? "拍下眼前的风景，移动视角，标记你想记住的位置。"
                    : "尽量正对桌面，保留一些空位，方便估算台灯落点。"}
                </p>
                <div className="tgroup">
                  <button className="on" onClick={() => media("image")}>
                    <Camera size={17} />
                    拍照
                  </button>
                  <button onClick={() => picker.current.click()}>
                    <Images size={17} />
                    选照片
                  </button>
                </div>
                <button
                  className="sample"
                  onClick={() => take(imageUrl("space1"))}
                >
                  <img src={imageUrl("space1")} />
                  试用本地样例 · 市场
                </button>
                <small>仅在本机处理。保存的世界可在「我的」里删除。</small>
              </>
            ) : (
              <>
                {photoMode ? (
                  <View photo={photo} pins={pins} update={update} />
                ) : (
                  <>
                    <div className="room">
                      <img src={photo.image} draggable={false} />
                      {!before && (
                        <button
                          aria-label="拖动台灯"
                          style={{
                            left: pos.x * 100 + "%",
                            top: pos.y * 100 + "%",
                            width: width * 100 + "%",
                            transform: "translate(-50%,-92%)",
                          }}
                          onPointerDown={(e) => {
                            e.currentTarget.setPointerCapture(e.pointerId);
                            drag.current = [
                              e.clientX,
                              e.clientY,
                              pos,
                              e.currentTarget.parentNode.getBoundingClientRect(),
                            ];
                          }}
                          onPointerMove={(e) => {
                            const a = drag.current;
                            if (!a) return;
                            put({
                              x: clamp(
                                a[2].x + (e.clientX - a[0]) / a[3].width,
                                width * 0.5,
                                1 - width * 0.5,
                              ),
                              y: clamp(
                                a[2].y + (e.clientY - a[1]) / a[3].height,
                                0.28,
                                0.94,
                              ),
                            });
                          }}
                          onPointerUp={() => (drag.current = null)}
                          onPointerCancel={() => (drag.current = null)}
                        >
                          <Lamp angle={angle} />
                        </button>
                      )}
                    </div>
                    <div className="tgroup">
                      <button
                        onClick={() => {
                          let k = (spot + 1) % photo.places.length;
                          select(k);
                          put(photo.places[k]);
                          hide(false);
                        }}
                      >
                        换个位置 · {spot + 1}/{photo.places.length}
                      </button>
                      <button onClick={() => hide(!before)}>
                        {before ? "看试摆" : "看原图"}
                      </button>
                    </div>
                    <label>
                      大小
                      <input
                        type="range"
                        min=".5"
                        max="1.8"
                        step=".01"
                        value={scale}
                        onChange={(e) => zoom(+e.target.value)}
                      />
                      {Math.round(scale * 100)}%
                    </label>
                    <label>
                      旋转
                      <input
                        type="range"
                        min="-180"
                        max="180"
                        value={angle}
                        onChange={(e) => rotate(+e.target.value)}
                      />
                      {angle}°
                    </label>
                    <small>
                      拖动台灯调整。按横边与低纹理区域估计桌面，比例仅供参考，无法判断真实承重、遮挡和深度。
                    </small>
                  </>
                )}
                <div className="tgroup">
                  <button onClick={() => picker.current.click()}>换照片</button>
                  <button onClick={clear}>
                    <Trash2 size={15} />
                    删除照片
                  </button>
                </div>
              </>
            )}
            <input
              hidden
              type="file"
              accept="image/*"
              ref={picker}
              onChange={(e) => {
                if (e.target.files[0]) take(e.target.files[0]);
                e.target.value = "";
              }}
            />
            {error && <p role="alert">{error}</p>}
          </>
        )}
      </div>
      <div className="tgroup foot">
        {step === "detail" && product.id === "lamp" && (
          <button onClick={() => go("place")}>放到我家</button>
        )}
        {step === "detail" && (
          <button onClick={() => addCart(item)}>加入购物车</button>
        )}
        {(step === "detail" || step === "place") && (
          <button className="on" onClick={() => go("order")}>
            模拟购买 · ¥{price}
          </button>
        )}
        {step === "order" && (
          <button
            className="on"
            onClick={() => checkout([item]) && go("result")}
          >
            确认模拟下单 · ¥{price * qty}
          </button>
        )}
        {step === "result" && (
          <button className="on" onClick={back}>
            回去继续逛
          </button>
        )}
        {photoMode && photo && (
          <button
            className="on"
            onClick={() => {
              const id = initial.image ? initial.id : Date.now(),
                item = {
                  ...photo,
                  id,
                  pins,
                  picture: true,
                  city: 0,
                  order: [0, 1, 3],
                  minutes: 60,
                  theme: 2,
                  t: 0,
                  title: "照片建景 · " + (pins[0]?.label || "照片"),
                };
              try {
                save(item);
                exit();
              } catch {
                warn("本地空间不足，请先删除旧照片。");
              }
            }}
          >
            保存到我的世界
          </button>
        )}
      </div>
    </div>
  );
}
