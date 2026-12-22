import { View, div, image } from "gpui-kit";
import { agents, panes, spaces, layoutOptions, window, checking, nextCommand } from "herdr";

const launchMs = 1050;
const laserMs = 640;
const volleyDelayMs = 250;
const volleyMs = laserMs + volleyDelayMs + 20;
const elevationSlope = Math.tan(8 * Math.PI / 180);
const assets = "mods/trench-flight";

const hourMs = 3600000;
const pad = n => String(n).padStart(2, "0");

// Herdr's embedded JS runtime need not provide Intl. Pacific daylight time
// starts at 10:00 UTC on March's second Sunday and ends at 09:00 UTC on
// November's first Sunday under the current US rules.
function pacificOffset(ms) {
  const year = new Date(ms).getUTCFullYear();
  const firstSunday = month => 1 + (7 - new Date(Date.UTC(year, month, 1)).getUTCDay()) % 7;
  const spring = Date.UTC(year, 2, firstSunday(2) + 7, 10);
  const fall = Date.UTC(year, 10, firstSunday(10), 9);
  return ms >= spring && ms < fall ? 7 : 8;
}

function readout(ms) {
  const local = new Date(ms - pacificOffset(ms) * hourMs);
  const h = local.getUTCHours();
  const weekday = local.getUTCDay();
  const offHours = weekday === 0 || weekday === 6 || h < 7 || h >= 15;
  const next = new Date(local);
  next.setUTCHours(offHours ? 7 : 15, 0, 0, 0);
  if (offHours) {
    if (h >= 7) next.setUTCDate(next.getUTCDate() + 1);
    while (next.getUTCDay() === 0 || next.getUTCDay() === 6) {
      next.setUTCDate(next.getUTCDate() + 1);
    }
  }
  const wallTarget = next.getTime();
  const target = wallTarget + pacificOffset(wallTarget + 8 * hourMs) * hourMs;
  const seconds = Math.max(0, Math.floor(target / 1000) - Math.floor(ms / 1000));
  const remaining = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60].map(pad).join(":");
  let seed = Math.floor(ms / 1000);
  let glyphs = "";
  for (let i = 0; i < 8; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    glyphs += String.fromCharCode(97 + ((seed >>> 8) % 26));
  }
  const computerTime = new Date(ms);
  const localHour = computerTime.getHours();
  const shortClock = `${localHour % 12 || 12}:${pad(computerTime.getMinutes())}`;
  return { clock: `${shortClock}:${pad(computerTime.getSeconds())}`, shortClock, period: localHour < 12 ? "AM" : "PM", remaining, glyphs, offHours };
}

function instruments(width) {
  const { clock, shortClock, period, remaining, glyphs, offHours } = readout(Date.now());
  const rail = div().absolute().bottom(0).left(0).right(0).flex().items_center()
    .bg("#101315F2").border_t(1).border_color(offHours ? "#36576D" : "#735039").font_family("Aurebesh AF")
    .text_size(width < 50 ? 9 : width < 78 ? 11 : 13).text_color(offHours ? "#B9E7FF" : "#FFC194").overflow_hidden()
    .tooltip(`Local time ${clock} ${period} · Until ${offHours ? "the next weekday at 7 AM" : "3 PM"} Pacific ${remaining}`);
  const letters = div().font_family("Aurebesh AF").text_size(12).text_color(offHours ? "#76C8FF" : "#FF994D");
  const compact = width < 200;
  const time = div().flex().items_center().gap(2).flex_none()
    .when(width < 56, el => el.flex_col().gap(0))
    .child(div().child(compact ? shortClock : clock))
    .child(div().font_family("Menlo").text_size(9).child(period));
  if (compact) {
    return rail.flex_col().child(time)
      .child(letters.child(glyphs.slice(0, 2))).child(div().child("-" + remaining.slice(0, 5)));
  }
  const count = Math.min(8, Math.max(1, Math.floor((width - 190) / 16)));
  return rail.h(22).px(4).justify_between()
    .child(time)
    .child(letters.truncate().child(glyphs.slice(0, count)))
    .child(div().flex_none().child("-" + remaining));
}

// Compare successive snapshots of the shown space. Its active tab is the
// destination for a launch, and a split increases an existing tab's pane count.
function snapshot() {
  const space = spaces().find(space => space.active);
  if (!space) return null;
  return {
    space: space.id,
    active: space.tabs.find(tab => tab.active)?.id,
    working: new Set(panes().filter(p => p.status === "working" && space.tabs.some(tab => tab.id === p.tab)).map(p => p.pane)),
    crew: new Map(agents().filter(a => a.space === space.id).map(a => [a.address, a.status])),
    counts: new Map(space.tabs.map(tab => [tab.id, tab.panes]))
  };
}

function maneuver(before, now) {
  if (!before || !now?.active || before.space !== now.space || !before.active) return null;
  if (!before.counts.has(now.active)) return "launch";
  const previous = before.counts.get(now.active);
  if (previous >= 1 && now.counts.get(now.active) > previous) return "approach";
  for (const pane of now.working) {
    if (!before.working.has(pane)) return "turrets";
  }
  return null;
}

function moving(id, start, end, duration, underway, easing = "ease-out") {
  const box = div().id(id).absolute();
  for (const key of Object.keys(start)) {
    const setter = { width: "w", height: "h", left: "left", top: "top" }[key];
    box[setter](underway ? end[key] : start[key]).transition(key, {duration, easing});
  }
  return box;
}

const clamp = n => Math.max(0, Math.min(1, n));
const missionMs = 2050;

// Two short cannon pulses per burst, measured from the moving X-wing.
function cannonFire(parent, elapsed, x, y, span, receding) {
  const pulse = elapsed % 570;
  for (const [side, delay] of [[-1, 0], [1, 85]]) {
    const t = (pulse - delay) / 230;
    if (t < 0 || t >= 1) continue;
    const reach = span * (0.45 + t * 1.8);
    const bolt = div().absolute().rounded_full().bg("#FF534D").opacity(1 - t * 0.45);
    if (receding) {
      parent.child(bolt.left(x + side * span * 0.32 * (1 - t)).top(y - reach * 0.55)
        .w(2).h(Math.max(3, span * 0.13)));
    } else {
      parent.child(bolt.left(x + reach).top(y + side * span * 0.12 - t * span * 0.12)
        .w(Math.max(4, span * 0.3)).h(2));
    }
  }
}

function impact(scope, elapsed, x, y, w, h) {
  // The trails follow the same curved path as each torpedo's glowing core.
  for (const [side, delay] of [[-1, 360], [1, 455]]) {
    const t = (elapsed - delay) / 530;
    if (t < 0 || t >= 1) continue;
    for (let trail = 3; trail >= 0; trail--) {
      const u = clamp(t - trail * 0.045), left = 1 - u;
      const size = (trail ? 3 : 5) + 3 * left;
      scope.child(div().absolute().size(size).rounded_full()
        .left(x + side * w * 0.37 * left * left - size / 2)
        .top(y + h * (0.46 * left - 0.53 * Math.sin(Math.PI * u)) - size / 2)
        .bg(trail ? "#FF518D" : "#FFE0F0").opacity(1 - trail * 0.2));
    }
  }
  const t = clamp((elapsed - 1220) / (missionMs - 1220));
  if (t <= 0 || t >= 1) return;
  const radius = Math.max(w, h) * Math.sqrt(t) * 0.65;
  const flare = (size, color) => div().absolute().size(size).rounded_full()
    .left(x - size / 2).top(y - size / 2).opacity(1 - t).bg(color);
  scope.child(flare(radius * 0.85, "#FF8A39")).child(flare(radius * 0.44, "#FFF1AC"));
  scope.child(div().absolute().size(radius * 2).left(x - radius).top(y - radius)
    .rounded_full().border(2).border_color("#FFC476").opacity(1 - t));
  for (let i = 0; i < 16; i++) {
    const angle = i * 2.4, distance = radius * (0.52 + (i % 5) / 9);
    scope.child(div().absolute().left(x + Math.cos(angle) * distance)
      .top(y + Math.sin(angle) * distance).size(2 + i % 3).bg("#FFD586").opacity(1 - t));
  }
}

export default class FlightDisplay extends View {
  init(_props, cx) {
    this.sequence = 0;
    this.effect = null;
    this.fireRequested = false;
    if (checking()) return;
    cx.timer.every(1000, cx => {
      if (window()?.visible !== false && layoutOptions().flight_view !== "hidden") cx.notify();
    });
    cx.spawn(async cx => {
      for (;;) {
        if (await nextCommand() === "fire") {
          this.fireRequested = true;
          cx.notify();
        }
      }
    });
  }

  start(kind, cx, chaseId = null, chaseStart = Date.now()) {
    const event = {kind, id: ++this.sequence, underway: false, started: chaseStart};
    this.effect = event;
    if (kind !== "approach") {
      const frame = cx => {
        if (this.effect !== event) return;
        cx.notify();
        cx.timer.after(32, frame);
      };
      cx.timer.after(32, frame);
    }
    if (kind === "mission") {
      cx.timer.after(missionMs, cx => {
        if (this.effect === event) { this.effect = null; cx.notify(); }
      });
      return;
    }
    const volley = kind === "turrets";
    const duration = volley ? laserMs : launchMs;
    if (volley) {
      event.chaseId = chaseId ?? event.id;
      cx.timer.after(volleyDelayMs, cx => {
        if (this.effect !== event) return;
        event.secondVisible = true;
        cx.notify();
        cx.timer.after(32, cx => {
          if (this.effect !== event) return;
          event.secondMoving = true;
          cx.notify();
        });
      });
      cx.timer.after(32 + laserMs, cx => {
        if (this.effect !== event) return;
        event.firstFinished = true;
        cx.notify();
      });
    }
    // Paint the starting pose once. Herdr interpolates the flight natively.
    cx.timer.after(32, cx => {
      if (this.effect !== event) return;
      event.underway = true;
      cx.notify();
      cx.timer.after(volley ? volleyMs : duration + 20, cx => {
        if (this.effect !== event) return;
        if (volley && chaseId === null) this.start(kind, cx, event.chaseId, event.started);
        else this.effect = null;
        cx.notify();
      });
    });
  }

  render(cx) {
    const now = snapshot();
    const enabled = layoutOptions().flight_effects !== false && layoutOptions().flight_view !== "hidden" && window()?.visible !== false;
    const sameSpace = now && this.previous?.space === now.space;
    if (!sameSpace || !enabled) this.finishedAgent = null;
    if (enabled && sameSpace) {
      for (const [id, state] of now.crew) {
        if (state === "done" && this.previous.crew.get(id) === "working") this.finishedAgent = id;
      }
      if ([...now.crew.values()].includes("working") || now.crew.get(this.finishedAgent) !== "done") this.finishedAgent = null;
    }
    const complete = this.finishedAgent && ![...now.crew.values()].some(s => s === "working" || s === "blocked");
    const kind = maneuver(this.previous, now);
    this.previous = enabled ? now : null;
    const fire = this.fireRequested;
    this.fireRequested = false;
    if (!enabled) this.effect = null;
    else if (complete) {
      this.finishedAgent = null;
      if (this.effect?.kind !== "mission") this.start("mission", cx);
    } else if (this.effect?.kind === "mission") {
      if (!sameSpace) this.effect = null;
    } else if (kind === "approach" || (this.effect?.kind === "approach" && !kind)) {
      if (kind) this.start(kind, cx);
      else this.fireRequested = fire;
    } else if (fire) this.start("turrets", cx);
    else if (kind) this.start(kind, cx);

    const scope = div().id("flight-scene").relative().size_full().overflow_hidden().bg("#0A1017")
      .on_size_change((size, cx) => {
        if (size.width === this.width && size.height === this.height) return;
        this.width = size.width;
        this.height = size.height;
        cx.notify();
      });
    // Show the instrument immediately, including during the first layout pass.
    const w = this.width || 268, h = this.height || 54;
    // Fill the block without stretching the artwork. Anchor the vanishing
    // point at the same position as the flight paths at every window size.
    const scale = Math.max(w / 1800, h / 320);
    const targetX = w / 2, targetY = h * 0.35;
    scope.child(image(assets + "/trench.png").absolute()
      .left(targetX - 900 * scale).top(targetY - 112 * scale)
      .w(1800 * scale).h(320 * scale));

    scope.child(image(assets + "/stars.svg").opacity(0.4).absolute().left(0).top(0).w(w).h(targetY));
    const event = this.effect;
    const elapsed = event ? Date.now() - event.started : 0;
    if (event?.kind === "turrets") {
      const span = Math.min(42, w * 0.15, h * 0.28);
      const lead = span * 1.65;
      const groupWidth = lead + span;
      // Keep the same moving element when the second pair of bolts fires.
      const flying = event.underway || event.chaseId !== event.id;
      const chase = moving("pursuit-" + event.chaseId,
        {left: -groupWidth, top: h * 0.28},
        {left: w, top: h * 0.09}, 2 * volleyMs + 32, flying, "linear")
        .w(groupWidth).h(span).opacity(0.9)
        .child(image(assets + "/tie-fighter.svg").absolute().left(0).top(span * 0.15)
          .w(span * 0.78).h(span * 0.585))
        .child(image(assets + "/xwing.svg").absolute().left(lead).top(0)
          .w(span).h(span * 0.55));
      cannonFire(chase, elapsed, lead + span / 2, span * 0.28, span, false);
      scope.child(chase);
    }
    const hudWidth = Math.min(216, w - 8, h * 2.05);
    if (hudWidth > 0) {
      const hudHeight = hudWidth * 72 / 160;
      scope.child(image(assets + "/target.svg").absolute()
        .w(hudWidth).h(hudHeight)
        .left(targetX - hudWidth / 2).top(targetY - hudHeight / 2));
      const lock = event?.kind === "mission" ? clamp(elapsed / 340) : 0;
      const offset = hudWidth * (26 - 21 * lock) / 160;
      for (const side of [-1, 1]) scope.child(div().absolute().left(targetX + side * offset - hudWidth / 120)
        .top(targetY - hudHeight * 31 / 72).w(hudWidth / 60).h(hudHeight * 62 / 72).bg("#FF533D"));
    }
    // Both mounts stand on the lip of the wall. The background's perspective
    // projects the top edge one pixel down for every 16.5 pixels from center.
    const turretWidth = Math.min(70, w * 0.20, h * 0.43);
    const edge = w * 0.035;
    const rimY = targetY + (targetX - edge - turretWidth / 2) / 16.5;
    const turretY = Math.max(0, rimY - turretWidth * 44 / 60);
    for (const [side, x] of [["port", edge], ["starboard", w - edge - turretWidth]]) {
      scope.child(image(assets + "/" + side + ".svg").absolute()
        .left(x).top(turretY).w(turretWidth).h(turretWidth * 46 / 60));
    }
    scope.cursor_pointer().tooltip("Test turret fire").on_click((_event, cx) => {
      this.fireRequested = true;
      cx.notify();
    });
    if (event?.kind === "launch") {
      const span = Math.min(210, h * 1.35, w * 0.32);
      const t = clamp((elapsed - 32) / launchMs);
      const near = (1 - t) ** 2;
      const size = 6 + (span - 6) * near;
      const x = targetX + (w * 0.07 + span / 2 - targetX) * near;
      const y = targetY + (h * 0.55 + span * 0.275 - targetY) * near;
      cannonFire(scope, elapsed, x, y, size, true);
      scope.child(image(assets + "/xwing.svg").absolute().left(x - size / 2)
        .top(y - size * 0.275).w(size).h(size * 0.55));
    } else if (event?.kind === "approach") {
      const span = Math.max(w, h) * 1.4;
      const ship = moving("tie-" + event.id,
        {left: targetX - 4, top: targetY - 3, width: 8, height: 6},
        {left: w, top: targetY - span * 0.22, width: span, height: span * 0.75},
        launchMs, event.underway, "ease-in");
      scope.child(ship.child(image(assets + "/tie-fighter.svg").size_full()));
    } else if (event?.kind === "turrets") {
      const muzzle = edge + turretWidth * 58 / 60;
      const muzzleY = turretY + turretWidth * 6.5 / 60;
      const length = Math.min(62, w * 0.17);
      for (const [side, port] of [["port", true], ["starboard", false]]) {
        const startX = port ? muzzle : w - muzzle - length;
        const endX = port ? w - muzzle - length : muzzle;
        if (port ? event.firstFinished : !event.secondVisible) continue;
        const height = length * 17 / 64;
        const startY = muzzleY - height * 13 / 17;
        const travel = Math.abs(endX - startX);
        const bolt = moving(side + event.id,
          {left: startX, top: startY, width: length, height},
          {left: endX, top: startY - travel * elevationSlope, width: length, height},
          laserMs, port ? event.underway : event.secondMoving);
        const sprite = side + "-bolt.svg";
        scope.child(bolt.child(image(assets + "/" + sprite).size_full()));
      }
    }
    if (event?.kind === "mission") impact(scope, elapsed, targetX, targetY, w, h);
    scope.child(div().id("exhaust-port").absolute().left(targetX - 11).top(targetY - 11)
      .size(22).cursor_pointer().accessibility_label("Fire proton torpedoes").tooltip("Fire proton torpedoes")
      .on_click((_e, cx) => {
        cx.stop_propagation();
        if (enabled && this.effect?.kind !== "mission") this.start("mission", cx);
        cx.notify();
      }));
    return scope.child(instruments(w));
  }
}
