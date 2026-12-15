// Each column tracks one pending ancestor. Draw the first parent on the
// current lane, fork for new parents and converge on existing lanes.
function layout(commits) {
  let lanes = [],
    serial = 0;
  const lane = (hash) => ({ hash, color: serial++ % 6 });
  return commits.map((commit) => {
    const above = lanes;
    let at = above.findIndex((l) => l.hash === commit.hash);
    if (at < 0) at = above.length;
    const node = above[at] || lane(commit.hash);
    lanes = above.filter((l) => l !== node);
    let insert = at;
    const targets = commit.parents.map((hash, i) => {
      let target = lanes.find((l) => l.hash === hash);
      if (!target) {
        target = i === 0 ? { hash, color: node.color } : lane(hash);
        lanes.splice(insert++, 0, target);
      }
      return target;
    });
    const edges = [];
    above.forEach((l, i) => {
      if (l === node) edges.push({ from: i, to: i, color: l.color, top: true });
      else edges.push({ from: i, to: lanes.indexOf(l), color: l.color });
    });
    targets.forEach((l, i) =>
      edges.push({
        from: at,
        to: lanes.indexOf(l),
        color: i === 0 ? node.color : l.color,
        bottom: true,
      }),
    );
    return {
      ...commit,
      at,
      color: node.color,
      edges,
      width: Math.max(at + 1, above.length, lanes.length),
    };
  });
}
module.exports = { layout };
