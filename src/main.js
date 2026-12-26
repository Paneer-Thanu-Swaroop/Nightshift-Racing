import {
  cars,
  modes,
  maps,
  routes,
  parts,
  colors,
  level,
  purchase,
  newSave,
  newRace,
  settle,
  step,
  clamp,
  wrap,
  note,
  signed,
} from "./drive.js";
import { Renderer } from "./view.js";
import { icon } from "./icon.js";
import { playing, initAudio, beep, engine } from "./sound.js";
const $ = (s) => document.querySelector(s),
  ui = $("#ui"),
  canvas = $("#game"),
  logo = $("#mark").innerHTML;
let p = newSave(),
  page = "home",
  pageBack = "home",
  idx = 0,
  mode = 0,
  map = 0,
  ride = 0,
  slot = 0,
  part = 0,
  g,
  prize,
  view,
  keys = {},
  timer,
  camera = 0,
  drag = null,
  draw = false;
const id = "nightshift-86.profile";
const gpu = !!canvas.getContext("webgl2", {
  alpha: false,
  antialias: true,
  powerPreference: "high-performance",
});
try {
  Object.assign(p, JSON.parse(localStorage.getItem(id)) || {});
} catch {}
const save = () => {
  try {
    localStorage.setItem(id, JSON.stringify(p));
  } catch {
    toast("Browser storage is unavailable. This session only.");
  }
};
function toast(s) {
  clearTimeout(timer);
  $("#notice").textContent = s;
  timer = setTimeout(() => ($("#notice").textContent = ""), 2400);
}
const fmt = (x) => x.toLocaleString("en-US"),
  pad = (x) => String(x).padStart(2, "0"),
  time = (t) => pad(Math.floor(t / 60)) + ":" + (t % 60).toFixed(2).padStart(5, "0");
const btn = (id, label, cls = "", extra = "") =>
  `<button class="${cls}" data-action="${id}" ${extra}>${label}</button>`;
const tool = (id, key, name) => btn(id, icon(key), "tool", `aria-label="${name}" title="${name}"`);
const bar = (x) => `<div class="bar"><i style="width:${x}%"></i></div>`;
const brand =
  '<div class="brand"><svg viewBox="0 0 44 30"><path fill="currentColor" d="M0 29 9 1h9l6 14 5-14h8L28 29h-9l-6-14-5 14zm32 0 9-28h3l-9 28z"/></svg></div>';
function head(home = false) {
  return `<header>${home ? `<div class="profile">${brand}<div class="driver"><div class="id">PLAYER 01 <small>LV. ${pad(level(p))}</small></div>${bar(Math.min(100, (level(p) * 100) / cars.length))}</div></div>` : btn("back", "<kbd>ESC</kbd> Back", "back")}
<div class="tools"><div class="balance">${icon("coin")}${fmt(p.credits)} <small>CR</small></div>${tool("sound", p.sound ? "sound" : "mute", p.sound ? "Mute audio" : "Enable audio")}${tool("full", "full", "Fullscreen")}</div></header>`;
}
const homeItems = [
  ["play", "flag", "Race"],
  ["garage", "garage", "Garage"],
  ["controls", "pad", "Controls"],
  ["settings", "gear", "Settings"],
];
function home() {
  return (
    head(true) +
    `<main class="home">${logo}<nav>${homeItems.map(([id, k, name], i) => btn(id, icon(k) + name, "menuBtn" + (idx === i ? " active" : ""))).join("")}</nav></main>
 <footer><div class="hint"><span><kbd>${icon("up")}</kbd><kbd>${icon("down")}</kbd> Navigate</span><span><kbd>Enter</kbd> Select</span></div>
 ${btn("radio", `<div class="equal">${[0.6, 1.22, 0.45, 1.65, 0.85, 1.36, 0.54, 1, 0.36].map((h, i) => '<i style="--u:' + h + ";--t:-" + i * 0.27 + 's"></i>').join("")}</div><div><small>Nightshift Radio</small> Midnight Signal</div><div id="radioState"></div>`, "music", 'aria-label="Play or pause music"')}</footer>`
  );
}
function updateRadio() {
  if ($("#radioState")) {
    $("#radioState").innerHTML = icon(playing() ? "pause" : "play");
    $(".equal").classList.toggle("playing", playing());
  }
}
function sub(title, body) {
  return (
    '<div class="veil"></div>' + head() + `<main class="screen"><h1>${title}</h1>${body}</main>`
  );
}
const preview = (i) =>
  'style="--x:' + (i % 2) * 100 + "%;--y:" + (Math.floor(i / 2) * 100) / 3 + '%"';
function selectMode() {
  return sub(
    "Select <em>mode</em>",
    `<div class="selection"><div class="modelist">${modes.map(([name, k], i) => btn("mode-" + i, icon(k) + name, "modeBtn" + (i === mode ? " active" : ""))).join("")}</div>
 <div class="detail"><div class="eyebrow">Single player</div><h2>${modes[mode][0]}</h2><p>${modes[mode][2]}</p><p class="lime">${["Net credits · 1st +1,200 / 2nd +700 / 3rd +400 / 4th–6th −150 to −250", "Target reward · 600 CR", "All gates · 600 CR", "Escape · 800 CR", "Unranked · Unlimited laps"][mode]}</p></div></div>
 <div class="strip">${btn("garage", icon("car") + cars[p.car][0], "back")}${btn("maps", "Choose track", "action")}</div>`,
  );
}
function line(r) {
  let pts = r.path
    .filter((a, i) => i % 12 === 0)
    .map((a) => [50 + (90 * (a.x - r.cx)) / r.span, 50 + (90 * (a.z - r.cz)) / r.span].join(","));
  return `<svg class="route" viewBox="0 0 100 100"><polygon points="${pts.join(" ")}" fill="none" stroke="currentColor" stroke-width="4"/></svg>`;
}
function selectMap() {
  let best = p.best[map + "-" + mode];
  return sub(
    "Select <em>track</em>",
    `<div class="tracks">${maps.map((m, i) => btn("map-" + i, line(routes[i]) + (i === map ? '<div class="tick">' + icon("tick") + "</div>" : "") + "<h3>" + m[0] + "</h3><small>" + m[1] + " &nbsp; / &nbsp; " + (routes[i].n / 1000).toFixed(2) + " km</small>", "track" + (map === i ? " selected" : ""), preview(i))).join("")}</div>
 <div class="strip"><div><h3>${modes[mode][0]} &nbsp; <em>${maps[map][0]}</em></h3><p>${cars[p.car][0]} ${best ? " • Best " + (mode === 1 ? fmt(best) + " pts" : time(best)) : ""}</p></div>${btn("go", icon(modes[mode][1]) + (mode === 0 ? "Start race" : "Start drive"), "action")}</div>`,
  );
}
function modal(body) {
  return '<div class="overlay"><section class="modal">' + body + "</section></div>";
}
function list(rows) {
  return rows
    .map(
      ([name, val]) => '<div class="flex"><span>' + name + "</span><span>" + val + "</span></div>",
    )
    .join("");
}
function controls() {
  return modal(
    `<h1>Driving <em>controls</em></h1>` +
      list(
        [
          ["Accelerate", "W / ↑"],
          ["Brake & reverse", "S / ↓"],
          ["Steer", "A D / ← →"],
          ["Drift / handbrake", "Space"],
          ["Nitrous", "Shift"],
          ["Headlights", "L"],
          ["Change camera", "C"],
          ["Reset to road", "R"],
          ["Pause", "Esc / P"],
        ].map(([a, b]) => [a, "<kbd>" + b + "</kbd>"]),
      ) +
      "<p>Steer into a turn and hold the handbrake to drift. Release to regain grip. Sliding recharges nitrous faster.</p>" +
      btn("back", "Back", "action"),
  );
}
function settings() {
  let toggle = (k) => btn("set-" + k, p[k] ? "On" : "Off", "toggle");
  return modal(
    "<h1>Settings</h1>" +
      list([
        ["Master audio", toggle("sound")],
        ["Radio", toggle("music")],
        ["Motion blur", toggle("blur")],
        [
          gpu ? "WebGL 2 graphics" : "Software graphics",
          `<select aria-label="Graphics preset" id="quality">${["Performance", "Balanced", "Ultra"].map((t, i) => '<option value="' + i + '" ' + (i === p.quality ? "selected" : "") + ">" + t + "</option>").join("")}</select>`,
        ],
      ]) +
      "<p>" +
      (gpu
        ? [
            "Lower resolution, simpler lighting and static reflections.",
            "Live reflections and two sun shadow cascades.",
            "Sharper reflections, three shadow cascades and higher resolution.",
          ][p.quality]
        : "Software rendering is active. This preset changes resolution. Enable WebGL 2 for the full 3D lighting and effects.") +
      " Graphics apply on the next drive.</p>" +
      btn("back", "Done", "action"),
  );
}
function garage() {
  let c = cars[ride],
    locked = ride >= level(p),
    t = p.garage[ride],
    price = !part || t.owned.includes(slot + "-" + part) ? 0 : parts[slot][1],
    equipped = t.items[slot] === part;
  let temp = [...t.items];
  temp[slot] = part;
  view.showCar(ride, temp);
  return (
    head() +
    `<main class="screen garage"><h1>Garage</h1><div class="workshop"><div class="eyebrow">${c[1]}</div><h2>${c[0]}</h2>
 ${[
   ["Top speed", c[2] + " km/h", c[2] / 3.5],
   ["Launch", Math.round(c[3] * 5), c[3] * 5],
   ["Handling", c[4], c[4]],
 ]
   .map(
     ([label, val, width]) =>
       '<div class="flex"><span>' +
       label +
       "</span>" +
       bar(width) +
       "<span>" +
       val +
       "</span></div>",
   )
   .join("")}
 ${
   locked
     ? `<p class="lime">Unlock at level ${ride + 1} · Win ${ride - p.wins} more street race${ride - p.wins > 1 ? "s" : ""}.</p>`
     : `<div class="tabs">${parts.map(([name], i) => btn("slot-" + i, name, slot === i ? "selected" : "")).join("")}</div>
 <div class="opts">${parts[slot][2].map((s, i) => btn("part-" + i, slot ? s : "", "opt" + (slot ? "" : " paint") + (i === part ? " selected" : ""), 'aria-label="' + s + '" title="' + s + '" style="--col:' + (i ? colors[i - 1] : c[5]) + '"')).join("")}</div>
 ${btn("equip", equipped ? (ride === p.car ? "Selected" : "Select car") : price ? "Buy · " + fmt(price) + " CR" : "Equip", "action", equipped && p.car === ride ? "disabled" : "")}`
 }</div>
 <div class="rotate">DRAG TO ROTATE</div><div class="picker">${cars.map((car, i) => btn("ride-" + i, '<span class="label row">' + (i >= level(p) ? icon("lock") + "LV. " + (i + 1) : p.car === i ? "Selected" : "Owned") + "</span><h3>" + car[0] + "</h3>", i === ride ? "selected" : "")).join("")}</div></main>`
  );
}
function hud() {
  return `<div id="hud"><div class="hudTop"><div class="readout"><div class="label">${["Position", "Drift score", "Gate", "Police gap", "Free drive"][mode]}</div><div id="primary"></div></div><div id="middle"></div><div class="row"><div class="clock"><div class="label">${!mode || mode === 4 ? "Time" : "Remaining"}</div><div id="clock"></div></div>${tool("pause", "pause", "Pause")}</div></div>
 <div class="pop" id="pop"></div><div class="mapBox"><canvas id="mini" width="360" height="360"></canvas><div class="label">${maps[map][0]}</div></div>
 <div class="dash"><div class="row"><span id="lamp">${icon("light")}</span><div id="speed">0</div><div class="unit">KM/H<div id="gear"></div></div></div><div class="tank"><span>N₂O</span>${bar(100)}</div></div>
 <div id="drivingHint">WASD &nbsp; Drive &nbsp; · &nbsp; Space &nbsp; Drift &nbsp; · &nbsp; Shift &nbsp; Nitro &nbsp; · &nbsp; L &nbsp; Lights &nbsp; · &nbsp; C &nbsp; View</div>
 <div class="touch steer">${btn("touch-left", "◀")}${btn("touch-right", "▶")}</div>
 <div class="touch pedals">${btn("touch-nos", "N₂O")}${btn("touch-hand", "Drift")}${btn("touch-brake", "Brake")}${btn("touch-gas", "Gas")}</div>
 <div class="touch toggles">${btn("lamp", icon("light"))}${btn("cam", "Cam")}${btn("reset", "R")}</div>
 </div>`;
}
function result() {
  let rank = ["1st", "2nd", "3rd", "4th", "5th", "6th"][g.rank - 1],
    title = !mode
      ? rank + " place"
      : g.won
        ? ["", "Target hit", "Time cleared", "Escaped"][mode]
        : ["", "Target missed", "Time up", "Busted"][mode];
  let items = [
    [mode === 1 ? "Drift score" : "Time", mode === 1 ? fmt(Math.floor(g.score)) : time(g.elapsed)],
  ];
  if (!mode) {
    items.push(["Participation", "+100 CR"], ["Placement", signed(prize.earned - 100) + " CR"]);
    if (prize.earned !== prize.delta)
      items.push(["Balance protection", signed(prize.delta - prize.earned) + " CR"]);
  }
  items.push(
    [
      "Net credits",
      '<span class="' +
        (prize.delta >= 0 ? "lime" : "pink") +
        '">' +
        signed(prize.delta) +
        " CR</span>",
    ],
    ["Balance", fmt(p.credits) + " CR"],
  );
  return modal(`<div class="eyebrow">${maps[map][0]} / ${modes[mode][0]}</div><h1 class="${g.won ? "lime" : ""}">${title}</h1>${list(items)}
 <p>${!mode && g.won ? "Level " + level(p) + " reached. " : ""}${prize.unlock ? prize.unlock + " unlocked! " : ""}${prize.best ? "New personal best." : ""}</p>
 ${btn("go", "Race again", "action")}${btn("maps", "Change track", "action ghost")}${btn("home", "Main menu", "action ghost")}`);
}
function show(next) {
  page = next;
  keys = {};
  draw = page === "race" || page === "garage";
  engine(null);
  drag = null;
  let inDrive = ["race", "pause", "result", "help"].includes(page);
  canvas.hidden = !inDrive && page !== "garage";
  ui.classList.toggle("pass", page === "garage" || page === "race");
  if (inDrive) {
    if (page === "race") {
      ui.innerHTML = hud();
      updateHud();
      last = performance.now();
    } else if (page === "help") ui.innerHTML = controls();
    else if (page === "pause")
      ui.innerHTML = modal(
        '<div class="eyebrow">' +
          maps[map][0] +
          "</div><h1>Paused</h1><p>" +
          modes[mode][2] +
          "</p>" +
          btn("resume", "Resume", "action") +
          btn("go", "Restart", "action ghost") +
          btn("help", "Controls", "action ghost") +
          btn("home", "Main menu", "action ghost"),
      );
    else ui.innerHTML = result();
  } else {
    if (page !== "garage" && view) view.clear();
    if (page === "garage" && !view) view = new Renderer(canvas);
    ui.innerHTML = { home, play: selectMode, maps: selectMap, garage, controls, settings }[page]();
    if (page === "home") updateRadio();
  }
}
function start() {
  if (!view) view = new Renderer(canvas);
  g = newRace(map, mode, p.car);
  camera = 0;
  canvas.hidden = false;
  view.start(g, p);
  show("race");
}
function selectRide(i) {
  ride = i;
  part = p.garage[i].items[slot];
  show("garage");
}
function act(a) {
  let [k, v] = a.split("-"),
    i = Number(v);
  if (k === "touch") return;
  if (k === "radio") {
    p.music = !playing();
    if (p.music) p.sound = true;
    save();
    initAudio(p);
    updateRadio();
    return;
  }
  if (k === "sound") {
    p.sound = !p.sound;
    save();
    initAudio(p);
    show(page);
    return;
  }
  initAudio(p);
  beep(620);
  if (k === "back") {
    if (page === "race") show("pause");
    else if (page === "pause") show("race");
    else if (page === "help") show("pause");
    else show(page === "maps" ? "play" : page === "garage" ? pageBack : "home");
  } else if (k === "full") {
    if (!document.fullscreenEnabled) {
      toast("Use your browser’s fullscreen control");
      return;
    }
    (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    ).catch(() => toast("Use F11 for fullscreen"));
  } else if (k === "go") {
    if (page === "loading") return;
    page = "loading";
    draw = false;
    engine(null);
    ui.innerHTML =
      '<div class="veil"></div><div class="loading"><div class="eyebrow">' +
      modes[mode][0] +
      "</div><h2>" +
      maps[map][0] +
      '</h2><div class="gridline"></div></div>';
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (page === "loading") start();
      }),
    );
  } else if (k === "resume") show("race");
  else if (k === "mode") {
    mode = i;
    show("play");
  } else if (k === "map") {
    map = i;
    show("maps");
  } else if (k === "garage") {
    pageBack = page;
    slot = 0;
    selectRide(p.car);
  } else if (k === "ride") selectRide(i);
  else if (k === "slot") {
    slot = i;
    selectRide(ride);
  } else if (k === "part") {
    part = i;
    show(page);
  } else if (k === "equip") {
    if (!purchase(p, ride, slot, part)) toast("More credits needed");
    else {
      p.car = ride;
      save();
      show("garage");
      toast(cars[ride][0] + " selected");
    }
  } else if (k === "set") {
    p[v] = !p[v];
    save();
    initAudio(p);
    show(page);
  } else if (k === "cam") {
    camera = (camera + 1) % 3;
    note(g, ["Chase", "Wide chase", "Hood"][camera], 0.85);
  } else if (k === "lamp") {
    g.lights = !g.lights;
    note(g, g.lights ? "Lights on" : "Lights off", 0.7);
  } else if (k === "reset") {
    g.side = g.yaw = g.v = g.l = 0;
    note(g, "Reset", 0.6);
  } else show(k);
}
ui.onclick = (e) => {
  let b = e.target.closest("button");
  if (b) act(b.dataset.action);
};
ui.onchange = (e) => {
  if (e.target.id === "quality") {
    p.quality = Number(e.target.value);
    save();
    show("settings");
  }
};
function active(i) {
  idx = wrap(i, 4);
  document
    .querySelectorAll(".menuBtn")
    .forEach((el, n) => el.classList.toggle("active", n === idx));
}
ui.onpointerover = (e) => {
  let b = e.target.closest(".menuBtn");
  if (b && e.pointerType === "mouse") active([...b.parentNode.children].indexOf(b));
};
ui.onfocusin = (e) => {
  let b = e.target.closest(".menuBtn");
  if (b) active([...b.parentNode.children].indexOf(b));
};
const bind = {
  KeyW: "gas",
  ArrowUp: "gas",
  KeyS: "brake",
  ArrowDown: "brake",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Space: "hand",
  ShiftLeft: "nos",
  ShiftRight: "nos",
};
window.onkeydown = (e) => {
  let k = e.code;
  if (page === "loading") return;
  if (e.target.tagName === "SELECT" && k !== "Escape") return;
  if (k === "Escape" || (k === "KeyP" && (page === "race" || page === "pause"))) {
    if (!e.repeat && page !== "home") act("back");
    return;
  }
  if (page === "race") {
    if (bind[k]) {
      keys[bind[k]] = true;
      e.preventDefault();
    }
    if (!e.repeat && ["KeyL", "KeyC", "KeyR"].includes(k))
      act({ KeyL: "lamp", KeyC: "cam", KeyR: "reset" }[k]);
    return;
  }
  let x = (k === "ArrowRight") - (k === "ArrowLeft"),
    y = (k === "ArrowDown") - (k === "ArrowUp");
  if (x || y) {
    e.preventDefault();
    if (page === "home") {
      active(idx + (y || x));
      document.activeElement?.blur();
    }
    if (page === "play") act("mode-" + wrap(mode + (y || x), 5));
    if (page === "maps") act("map-" + wrap(map + x + y * 4, 8));
    if (page === "garage") selectRide(wrap(ride + (x || y), cars.length));
  } else if (k === "Enter" && !e.repeat && e.target.tagName !== "BUTTON") {
    e.preventDefault();
    act(
      { home: homeItems[idx][0], play: "maps", maps: "go", pause: "resume", result: "go" }[page] ||
        "back",
    );
  }
};
window.onkeyup = (e) => {
  if (bind[e.code]) keys[bind[e.code]] = false;
};
window.onblur = () => {
  keys = {};
  if (page === "race") show("pause");
};
window.onresize = () => view?.resize();
window.addEventListener("pointerdown", (e) => {
  if (page === "garage" && e.target === canvas) drag = e.clientX;
  let b = e.target.closest('[data-action^="touch-"]');
  if (b) {
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    keys[b.dataset.action.slice(6)] = true;
    b.classList.add("pressed");
  }
});
window.onpointermove = (e) => {
  if (drag != null) {
    view.angle += (e.clientX - drag) * 0.012;
    drag = e.clientX;
  }
};
window.onpointerup = window.onpointercancel = (e) => {
  drag = null;
  let b = e.target.closest('[data-action^="touch-"]');
  if (b) {
    keys[b.dataset.action.slice(6)] = false;
    b.classList.remove("pressed");
  }
};
function minimap() {
  const c = $("#mini").getContext("2d"),
    r = g.track;
  c.clearRect(0, 0, 360, 360);
  c.save();
  c.translate(180, 180);
  let s = 298 / r.span;
  function point(d, col, rad) {
    let a = r.at(d);
    c.beginPath();
    c.arc((a.x - r.cx) * s, (a.z - r.cz) * s, rad, 0, 7);
    c.fillStyle = col;
    c.fill();
    c.strokeStyle = "#071226";
    c.lineWidth = 3;
    c.stroke();
  }
  c.beginPath();
  for (let i = 0; i < r.n; i += 10) {
    let a = r.path[i];
    c.lineTo((a.x - r.cx) * s, (a.z - r.cz) * s);
  }
  c.closePath();
  c.lineWidth = 17;
  c.strokeStyle = "#050b1e";
  c.stroke();
  c.strokeStyle = "#d8e4ff";
  c.lineWidth = 7;
  c.stroke();
  point(mode === 2 ? (r.n * g.gate) / 5 : 0, "#24ffff", 9);
  g.ai.forEach((a) => point(a.s, a.cop ? "#ff2645" : "#ff5da3", 8));
  point(g.s, "#daff24", 13);
  c.restore();
}
function updateHud() {
  $("#primary").innerHTML = [
    g.rank + " <small>/ 6</small>",
    fmt(Math.floor(g.score)) + " <small>×" + g.combo + "</small>",
    Math.min(5, g.gate) + " <small>/ 5</small>",
    Math.floor(g.gap) + " <small>M</small>",
    (Math.abs(g.s) / 1000).toFixed(2) + " <small>KM</small>",
  ][mode];
  $("#hud").style.boxShadow =
    mode === 3
      ? "inset 0 0 " +
        Math.max(0, 100 - g.gap * 1.36) +
        "px " +
        (Math.sin(g.elapsed * 15) > 0 ? "#ff0039ac" : "#277fffac")
      : "";
  $("#middle").innerHTML = [
    "<span>RACE</span> " + clamp(Math.floor((g.s / g.track.n) * 100), 0, 100) + "%",
    "TARGET &nbsp; 3,500",
    Math.ceil((g.track.n * g.gate) / 5 - g.s) + " M TO GATE",
    "BUSTED &nbsp; " + Math.floor(g.heat * 100) + "%",
    cars[p.car][0],
  ][mode];
  $("#speed").textContent = Math.round(Math.abs(g.v) * 3.6);
  $("#gear").textContent = g.v < 0 ? "R" : "D" + Math.min(6, 1 + Math.floor(g.v / 13));
  $("#lamp").style.color = g.lights ? "#66ffff" : "#777c94";
  $(".tank i").style.width = g.boost + "%";
  $("#clock").textContent = time(mode && mode !== 4 ? g.timeout : g.elapsed);
  let pop = $("#pop");
  pop.textContent =
    g.count > 0
      ? Math.min(3, Math.ceil(g.count))
      : g.eventT > 0
        ? g.event
        : g.drift
          ? "DRIFT ×" + g.combo
          : g.nitro
            ? "NITRO"
            : "";
  pop.classList.toggle("huge", g.count > 0 || g.elapsed < 0.8);
  $("#drivingHint").style.opacity = g.elapsed < 3.6 ? 1 : 0;
  minimap();
}
let last = 0,
  hudAt = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const dt = clamp((t - last) / 1000, 0, 0.25);
  last = t;
  if (!draw) return;
  if (page === "garage") {
    view.garage(dt, drag != null);
    return;
  }
  let prev = Math.ceil(g.count);
  for (let remain = dt; remain > 0; remain -= 1 / 120) step(g, keys, Math.min(remain, 1 / 120));
  if (prev !== Math.ceil(g.count)) beep(g.count > 0 ? 440 : 940, 0.25, 0.06);
  view.render(g, dt, camera);
  engine(g, keys.gas);
  if (t - hudAt >= 32) {
    updateHud();
    hudAt = t;
  }
  if (g.over) {
    prize = settle(p, g);
    save();
    show("result");
  }
}
show("home");
requestAnimationFrame(frame);
