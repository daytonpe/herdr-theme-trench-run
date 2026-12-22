import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, closeOverlay, props, setShared, shared, spaces, terminals, theme } from "herdr";

function agentEntries() {
  const rows = new Map();
  for (const a of agents()) {
    const name = a.title || a.tab_name || a.program?.name || a.address;
    rows.set(a.address, [a.address, [a.space_name, name].filter(Boolean).join(" · ")]);
  }
  for (const k of terminals()) {
    if (k.parent && k.state === "live" && !rows.has(k.address))
      rows.set(k.address, [k.address, k.name || k.template || k.program?.name || k.address]);
  }
  return [...rows.values()];
}

export default class Visibility extends View {
  render() {
    const t = theme(), options = props() ?? {};
    const section = options.section === "spaces" ? "spaces" : "agents";
    const key = "trench.hidden." + section;
    const hidden = new Set(shared(key) ?? []);
    const entries = section === "spaces" ? spaces().map(s => [s.id, s.name]) : agentEntries();
    return v_flex().size_full().min_h(0).p(6).bg(t.popover).text_color(t.foreground).text_size(12)
      .child(h_flex().h(28).px(5).items_center().justify_between()
        .child(div().font_medium().child("Visible " + section))
        .child(div().id("visibility-done").cursor_pointer().px(5).text_color(t.accent)
          .on_click(() => closeOverlay(options.overlay)).child("Done")))
      .child(v_flex().id("visibility-items").flex_1().min_h(0).overflow_y_scrollbar().mode("hover")
        .when(!entries.length, el => el.child(div().p(6).text_color(t.dim).child("No " + section + " available.")))
        .children(entries.map(([id, name]) => h_flex().id("visibility-" + id).h(28).px(6).gap(8)
          .items_center().flex_none().cursor_pointer().hover(s => s.bg(t.hover))
          .tooltip((hidden.has(id) ? "Show " : "Hide ") + name + " · " + id)
          .on_click(() => {
            const latest = new Set(shared(key) ?? []);
            if (latest.has(id)) latest.delete(id);
            else latest.add(id);
            setShared(key, [...latest]);
          })
          .child(svg("mods/workspace-chrome/" + (hidden.has(id) ? "square" : "circle-check") + ".svg")
            .size(15).flex_none().text_color(hidden.has(id) ? t.dim : t.accent))
          .child(div().min_w(0).truncate().child(name)))));
  }
}
