import { useState } from "react";
import { read, write } from "./data";
import { Lamp3D } from "./Lamp";
import worlds from "./routes.json";
import { Trash2, Plus, Minus, ChevronRight } from "lucide-react";

export const lamp = {
  id: "lamp",
  title: "暮柿 · 蘑菇台灯",
  desc: "柿红烤漆，暖白柔光。让阅读角多一点黄昏的颜色。",
  spec: ["小号 · 24 cm", "大号 · 32 cm"],
  price: [269, 399],
};
const cup = {
  id: "cup",
  title: "松影 · 手作杯",
  desc: "温润的釉面，给午后留一杯咖啡的时间。",
  spec: ["雾绿 · 250 ml", "云白 · 350 ml"],
  price: [79, 99],
};
const book = {
  id: "book",
  title: "旅途 · 速写本",
  desc: "米色空白内页，随手画下今天的风景。",
  spec: ["苔绿 · A6", "栗棕 · A5"],
  price: [39, 59],
};
const bag = {
  id: "bag",
  title: "果园 · 帆布袋",
  desc: "柔软的棉布，用来装下刚买的水果与面包。",
  spec: ["本白 · 小号", "本白 · 大号"],
  price: [49, 69],
};
export const products = [
  [lamp, cup, book],
  [bag, cup, lamp],
  [book, lamp, bag],
];
export function Model({ product, size = 0 }) {
  if (product.id === "lamp") return <Lamp3D />;
  const color = size ? "#955238" : "#365545";
  return (
    <svg viewBox="0 0 160 160" aria-label={product.title}>
      <ellipse cx="80" cy="132" rx="59" ry="9" fill="#352b211c" />
      {product.id === "cup" ? (
        <>
          <circle
            cx="117"
            cy="86"
            r="21"
            fill="none"
            stroke={size ? "#cabba5" : "#344f40"}
            strokeWidth="8"
          />
          <path
            d="M29 52H123L115 116Q77 141 38 116Z"
            fill={size ? "#fff9ee" : color}
          />
          <ellipse cx="76" cy="52" rx="47" ry="15" fill="#beae95" />
          <ellipse cx="76" cy="55" rx="41" ry="10" fill="#542c1d" />
        </>
      ) : product.id === "bag" ? (
        <>
          <rect
            x="52"
            y="13"
            width="55"
            height="69"
            rx="22"
            fill="none"
            stroke="#b59b78"
            strokeWidth="7"
          />
          <path d="M24 45H136L127 132H33Z" fill="#e1cda9" />
          <circle cx="80" cy="87" r="22" fill="#bf562e" />
          <path d="M80 65Q78 49 96 54Z" fill="#435c32" />
        </>
      ) : (
        <g transform="rotate(-13,80,80)">
          <rect x="41" y="25" width="82" height="110" rx="5" fill="#c1b199" />
          <rect x="39" y="21" width="82" height="110" rx="4" fill={color} />
          <path d="M49 22V131 M59 53H99 M59 60H91" stroke="#ebc780" />
        </g>
      )}
    </svg>
  );
}
export function Shop({ city, open }) {
  return (
    <>
      <h2>{worlds[city].name.split(" · ")[1]}好物</h2>
      <small>概念商品 · 仅模拟购买</small>
      {(products[city]||[book,cup,bag]).map((item) => (
        <button className="wrow goods" key={item.id} onClick={() => open(item)}>
          <div className="object">
            <Model product={item} />
          </div>
          <span>
            {item.title}
            <small>
              ¥ {item.price[0]} 起 ·{" "}
              {item.id === "lamp" ? "支持试摆" : "两种规格"}
            </small>
          </span>
          <ChevronRight size={16} />
        </button>
      ))}
    </>
  );
}
export const total = (cart) => cart.reduce((n, d) => n + d.price * d.qty, 0);
export function useCommerce(notify) {
  const [data, set] = useState(() => read("store", { cart: [], orders: [] }));
  const { cart, orders } = data;
  function commit(next) {
    try {
      write("store", next);
      set(next);
      return true;
    } catch {
      notify("本机空间不足");
      return false;
    }
  }
  function adjust(item, qty) {
    const rest = cart.filter((d) => d.key !== item.key);
    return commit({
      ...data,
      cart: qty
        ? cart.map((d) => (d.key === item.key ? { ...item, qty } : d))
        : rest,
    });
  }
  function addCart(item) {
    const prev = cart.find((d) => d.key === item.key);
    if (
      prev
        ? adjust(prev, prev.qty + item.qty)
        : commit({ ...data, cart: [...cart, item] })
    )
      notify("已加入「我的 · 购物车」");
  }
  function checkout(items = cart) {
    const order = { id: Date.now(), items, total: total(items) };
    return commit({
      cart: items === cart ? [] : cart,
      orders: [order, ...orders],
    });
  }
  return { cart, orders, addCart, checkout, adjust };
}
export function Basket({ store, showOrders }) {
  const { cart, checkout, adjust } = store,
    [confirm, set] = useState(false);
  return (
    <>
      {!cart.length && (
        <p className="blank">购物车还是空的。点世界右侧的购物袋选好物。</p>
      )}
      {cart.map((item) => (
        <div className="cartline" key={item.key}>
          <small>
            {worlds[item.city].name} · {item.variant}
          </small>
          <div className="lineup">
            <strong>{item.title}</strong>¥{item.price * item.qty}
          </div>
          <div className="lineup">
            <button
              aria-label="减一"
              disabled={item.qty === 1}
              onClick={() => adjust(item, item.qty - 1)}
            >
              <Minus size={15} />
            </button>
            {item.qty}
            <button
              aria-label="加一"
              onClick={() => adjust(item, item.qty + 1)}
            >
              <Plus size={15} />
            </button>
            <button aria-label="删除商品" onClick={() => adjust(item, 0)}>
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      ))}
      {!!cart.length && (
        <>
          <h2>合计 ¥{total(cart)}</h2>
          <small>仅模拟，不支付、不发货。</small>
          <div className="tgroup">
            <button
              className="on"
              onClick={() => {
                if (!confirm) set(true);
                else if (checkout()) showOrders();
              }}
            >
              {confirm ? "确认模拟结算" : "模拟结算"}
            </button>
          </div>
        </>
      )}
    </>
  );
}
export function Orders({ orders }) {
  return (
    <>
      {!orders.length && <p className="blank">暂无模拟订单</p>}
      {orders.map((order) => (
        <div key={order.id} className="cartline">
          <small>{new Date(order.id).toLocaleString()} · 模拟订单</small>
          {order.items.map((d) => (
            <p key={d.key}>
              {worlds[d.city].name.split(" · ")[1]} · {d.title} × {d.qty}
              <small>
                {d.variant} · ¥ {d.price * d.qty}
              </small>
            </p>
          ))}
          <strong>合计 ¥{order.total} · 未扣款</strong>
        </div>
      ))}
    </>
  );
}
