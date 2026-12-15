import { iconFor, definitions } from "./fileIcons.cjs";

export default function FileIcon({ path, folder = false, expanded = false }) {
  const dark = iconFor(path, folder, expanded);
  const light = iconFor(path, folder, expanded, true);
  const render = (id, variant = "") => (
    <img
      alt=""
      draggable={false}
      className={"fileGlyph " + variant}
      src={"icons/" + definitions[id].iconPath.split("/").pop()}
    />
  );
  return dark === light ? (
    render(dark)
  ) : (
    <>
      {render(dark, "darkGlyph")}
      {render(light, "lightGlyph")}
    </>
  );
}
