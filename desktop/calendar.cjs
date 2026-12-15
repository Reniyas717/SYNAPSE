const pad = (n) => String(n).padStart(2, "0");
function dateKey(d) {
  return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join("-");
}

function calendar(counts, full, today = new Date()) {
  const date = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
    12,
  );
  const days = [];
  const length = full ? 365 : 12 * 7 + today.getDay() + 1;
  date.setDate(date.getDate() - length + 1);
  const offset = date.getDay();
  for (let i = 0; i < length; i++) {
    const key = dateKey(date);
    days.push({
      key,
      date: new Date(date),
      count: counts[key] || 0,
      col: Math.floor((i + offset) / 7) + 1,
      row: date.getDay() + 1,
    });
    date.setDate(date.getDate() + 1);
  }
  return days;
}
function intensity(count, peak) {
  if (!count) return 0;
  return Math.max(
    1,
    Math.ceil((4 * Math.log1p(count)) / Math.log1p(Math.max(4, peak))),
  );
}
module.exports = { calendar, intensity, dateKey };
