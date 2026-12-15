// Calendar days in the student's timezone, including daylight saving changes.
function dayNumber(time: number) {
  const date = new Date(time);
  return Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
  );
}

export function practiceStreak(times: number[], today: number) {
  const days = new Set(times.map(dayNumber));
  let end = dayNumber(today);
  if (!days.has(end)) end--;
  let count = 0;
  while (days.has(end - count)) count++;
  return count;
}

export function dayLabel(time: number) {
  return new Date(time).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function elapsed(seconds: number) {
  const rounded = Math.max(0, Math.round(seconds));
  return (
    Math.floor(rounded / 60) +
    "m " +
    String(rounded % 60).padStart(2, "0") +
    "s"
  );
}
