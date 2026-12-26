import styles from "./layout.css";
// Resolve embedded data in memory so the game can also start from file://.
const payload = document.getElementById("game-assets");
const data = JSON.parse(payload.textContent);
payload.remove();
const urls = Object.create(null);
let treeBuffer;
for (const [name, [type, b64]] of Object.entries(data)) {
  const chars = atob(b64);
  const bytes = new Uint8Array(chars.length);
  for (let i = 0; i < chars.length; i++) bytes[i] = chars.charCodeAt(i);
  if (name === "tree.bin") treeBuffer = bytes.buffer;
  else urls[name] = URL.createObjectURL(new Blob([bytes], { type }));
  delete data[name];
}
export function asset(name) {
  if (!urls[name]) throw new Error("Missing embedded asset " + name);
  return urls[name];
}
export { treeBuffer };
document.getElementById("offline-style").textContent = styles.replace(
  /url\(\s*['"]?([a-z0-9_.-]+)['"]?\s*\)/gi,
  (_, file) => 'url("' + asset(file) + '")',
);
