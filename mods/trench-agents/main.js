import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agents, checking, layout, openOverlay, shared, theme } from "herdr";
import { AgentList, groupedBySpace } from "./agents.js";
import { DEFAULT_SIDEBAR_WIDTH, expanded, findNode, toggleSidebar } from "./sidebar.js";

function icon(name, size) {
  return svg(`mods/workspace-chrome/${name}.svg`).size(size).flex_none();
}

export default class TrenchAgents extends View {
  init(_props, cx) {
    this.agents = new AgentList(cx, !checking());
  }

  button(t, id, glyph, label, action) {
    return h_flex().id(id).size(23).flex_none().items_center().justify_center().bg("#222629").border(1).border_color("#6D655F")
      .text_color(t.dim).hover(s => s.bg(t.hover).text_color(t.foreground)).cursor_pointer().tooltip(label)
      .on_mouse_down("left", (_e, cx) => cx.stop_propagation()).on_click(action).child(icon(glyph, 15));
  }

  agentsTitle(t) {
    const hidden = new Set(shared("trench.hidden.agents") ?? []);
    const list = agents().filter(a => !hidden.has(a.address));
    const needs = groupedBySpace() ? list.filter(a => a.status === "blocked").length : 0;
    return h_flex().gap(6).items_center().child("AGENTS")
      .when(list.length > 0, el => el.child(div().text_color(t.dim).opacity(0.8).child(String(list.length))))
      .when(needs > 0, el => el.child(div().text_color(t.blocked).child(`${needs} ${needs === 1 ? "needs" : "need"} you`)));
  }

  heading(t, title) {
    return h_flex().h(30).flex_none().px(4).gap(4).items_center().justify_between()
      .bg("#312A26").border(1).border_color("#65574D")
      .child(h_flex().h(22).min_w(0).flex_1().gap(5).px(5).items_center()
        .bg("#101518").border_l(3).border_color("#EFAD7B").overflow_hidden()
        .font_family("Menlo").font_bold().text_size(12).text_color("#EFAD7B")
        .child(title));
  }

  agentList(t, narrow) {
    const grouped = groupedBySpace();
    const sort = this.button(t, "sheet-agent-sort", grouped ? "layers" : "clock",
      `Sort agents: ${grouped ? "Grouped by space" : "Priority"}`,
      () => openOverlay({ mod: "agents", kind: "popup", width: 200, height: 140, props: { sortMenu: true } }));
    return v_flex().size_full().min_h(0).text_size(13)
      .when(!narrow, el => el.child(this.heading(t, this.agentsTitle(t)).mx(8).mt(6)
        .child(this.button(t, "agents-visibility", "settings", "Choose visible agents",
          () => openOverlay({ mod: "trench-visibility", kind: "popup", width: 300, height: 320, props: { section: "agents" } })))
        .child(sort)))
      .when(!narrow && agents().length === 0, el => el.child(div().px(16).text_size(12).line_height("18px").text_color(t.dim)
        .tooltip("Older versions and agents inside tmux may not report it.")
        .child("Agents show up here once they report their status.")))
      .child(v_flex().id("sheet-agents").flex_1().min_h(0).px(narrow ? 0 : 8)
        .overflow_y_scrollbar().mode("hover").children(this.agents.rows(t, narrow)))
      .when(narrow, el => el.child(h_flex().h(28).flex_none().items_center().justify_center()
        .child(div().id("sheet-agents-expand").text_color(t.dim).hover(s => s.text_color(t.foreground)).tooltip("Expand sidebar")
          .on_click(toggleSidebar).child("»"))));
  }

  render() {
    const width = findNode(layout(), "sidebar")?.size?.px ?? DEFAULT_SIDEBAR_WIDTH;
    return this.agentList(theme(), !expanded(width));
  }
}
