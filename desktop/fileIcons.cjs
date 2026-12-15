const theme = require("../node_modules/material-icon-theme/dist/material-icons.json");
function iconFor(path, folder = false, expanded = false, light = false) {
  const name = path.split(/[\\/]/).pop().toLowerCase();
  function lookup(group, key) {
    const icons = light && theme.light[group];
    if (icons && Object.hasOwn(icons, key)) return icons[key];
    if (Object.hasOwn(theme[group], key)) return theme[group][key];
  }
  if (folder) {
    return expanded
      ? lookup("folderNamesExpanded", name) || theme.folderExpanded
      : lookup("folderNames", name) || theme.folder;
  }
  const exact = lookup("fileNames", name);
  if (exact) return exact;
  // Try compound suffixes such as d.ts and test.js before the final extension.
  for (let i = name.indexOf("."); i >= 0; i = name.indexOf(".", i + 1)) {
    const icon = lookup("fileExtensions", name.slice(i + 1));
    if (icon) return icon;
  }
  return theme.file;
}
module.exports = { iconFor, definitions: theme.iconDefinitions };
