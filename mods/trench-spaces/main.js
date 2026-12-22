import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { openOverlay, closeOverlay, props, shared, setShared, spaces, theme } from "herdr";
import SheetSide from "./sheet-side.js";

import { SidebarMenu } from "./menus.js";
import { automaticIcon, iconStyleKey, iconNames } from "./spaces.js";

const colors = [
  ["Ice blue", "#9ADFFF"], ["Green", "#91DF9A"], ["Amber", "#F0BB70"],
  ["Orange", "#FF985C"], ["Red", "#FF7373"], ["Violet", "#C6A1E8"], ["White", "#E8E5DC"],
];

class SpaceMenu extends SidebarMenu {
  spaceItems() {
    const items = super.spaceItems();
    items.splice(1, 0, { label: "Icon & color", icon: "square-pen", action: () => {
      closeOverlay(props().overlay);
      openOverlay({ mod: "trench-spaces", kind: "popup", width: 288, height: 272,
        props: { editIcon: this.options.space } });
    } });
    return items;
  }
}

function iconPicker(space) {
  const t = theme(), key = iconStyleKey(space.id), style = shared(key) ?? {};
  const icon = style.icon ?? automaticIcon(space);
  const tint = style.color ?? (space.active ? "#B9EFFF" : "#97ADBC");
  const update = change => setShared(key, { ...(shared(key) ?? {}), ...change });
  const choice = (id, label, selected, action, content) => h_flex().id(id).size(32)
    .flex_none().items_center().justify_center().border(1).border_color(selected ? t.accent : t.border)
    .cursor_pointer().tooltip(label).accessibility_label(label).hover(s => s.bg(t.hover)).on_click(action).child(content);
  return v_flex().size_full().p(8).gap(5).bg(t.popover).text_color(t.foreground).text_size(12)
    .child(div().truncate().font_medium().child("Icon · " + space.name))
    .child(h_flex().flex_wrap().gap(4).children(Object.entries(iconNames).map(([id, label]) => choice(id, label, id === icon,
      () => update({ icon: id }), svg(`mods/trench-spaces/icons/${id}.svg`).size(20).text_color(tint)))))
    .child(div().child("Icon color"))
    .child(h_flex().gap(4).children(colors.map(([name, color]) => choice(name, name, color === style.color,
      () => update({ color }), div().size(16).bg(color)))))
    .child(h_flex().justify_between().children([
      div().id("icon-reset").p(3).cursor_pointer().on_click(() => setShared(key, null)).child("Use automatic"),
      div().id("icon-done").p(3).cursor_pointer().text_color(t.accent).on_click(() => closeOverlay(props().overlay)).child("Done"),
    ]));
}

export default class TrenchSpaces extends SheetSide {
  init(options, cx) {
    const args = props() ?? {};
    if (args.editIcon) return;
    if (args.menu === "space") { this.menu = new SpaceMenu(args, cx); return; }
    super.init(options, cx);
  }

  render() {
    const id = props()?.editIcon;
    if (!id) return super.render();
    const space = spaces().find(s => s.id === id);
    return space ? iconPicker(space) : div().child("Space unavailable");
  }

  heading(t, title) {
    if (!title) return super.heading(t, title);
    return h_flex().h(30).flex_none().px(4).gap(4).items_center().justify_between()
      .bg("#202E35").border(1).border_color("#50636D")
      .child(h_flex().h(22).min_w(0).flex_1().gap(5).px(5).items_center()
        .bg("#101518").border_l(3).border_color("#95D8F2").overflow_hidden()
        .font_family("Menlo").font_bold().text_size(12).text_color("#95D8F2")
        .child(title.toUpperCase()))
      .child(this.button(t, "spaces-visibility", "settings", "Choose visible spaces",
        () => openOverlay({ mod: "trench-visibility", kind: "popup", width: 300, height: 320, props: { section: "spaces" } })));
  }
}
