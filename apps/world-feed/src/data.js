export const imageUrl = (name) =>
  window.__voyageImages?.[name] ?? "./images/" + name + ".jpg";
export const namespace = "cookie.worlds.v1.";
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(namespace + key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function write(key, value) {
  localStorage.setItem(namespace + key, JSON.stringify(value));
}
