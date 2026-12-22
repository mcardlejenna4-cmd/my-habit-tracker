// ---------------------------------------------------------------
// THE INSIGHTS VIEW
// Uses the habits, saved data and helpers from app.js.
//
// How days are counted:
//   - Counting starts on the first day you logged something.
//   - Future days are never counted.
//   - Today only counts for a habit once you've reached its target, so an
//     unfinished day never looks like a missed one.
// ---------------------------------------------------------------
let insightsMode = "week"; // "week" or "month"
let insightsDay = today(); // any day inside the week or month being shown
let insightsHabit = null; // one habit, or null for all of them

const filterButtons = [null, ...HABITS].map(buildFilterButton);

find("show-week").addEventListener("click", () => setMode("week"));
find("show-month").addEventListener("click", () => setMode("month"));
find("earlier").addEventListener("click", () => moveTo(addDays(getPeriod().start, -1)));
find("later").addEventListener("click", () => moveTo(addDays(getPeriod().end, 1)));

function setMode(mode) {
  insightsMode = mode;
  render();
}

// Show the week or month that contains this day.
function moveTo(day) {
  insightsDay = day;
  const { start, end } = getPeriod();
  if (start <= today() && today() <= end) insightsDay = today();
  render();
}

function chooseHabit(habit) {
  insightsHabit = habit;
  render();
}

// ---------------------------------------------------------------
// 1. WORKING OUT THE NUMBERS
// ---------------------------------------------------------------

// The first and last day of the week or month being shown.
function getPeriod() {
  if (insightsMode === "week") {
    const start = getMonday(insightsDay);
    return { start, end: addDays(start, 6) };
  }
  return getMonth(insightsDay);
}

function getMonth(day) {
  const date = toDate(day);
  return {
    start: toKey(new Date(date.getFullYear(), date.getMonth(), 1)),
    // Day 0 of next month is the last day of this month.
    end: toKey(new Date(date.getFullYear(), date.getMonth() + 1, 0)),
  };
}

function listDays(start, end) {
  const days = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  return days;
}

function isTracked(day) {
  return day >= getFirstDay() && day <= today();
}

// For one habit: how many days count, and on how many was the target reached?
function countDays(days, habit) {
  const counted = days.filter((day) => isTracked(day) && (day !== today() || isDone(day, habit)));
  return { done: counted.filter((day) => isDone(day, habit)).length, total: counted.length };
}

// For all habits, add the individual counts together.
function getRateText(days, habit) {
  const counts = (habit ? [habit] : HABITS).map((each) => countDays(days, each));
  const done = counts.reduce((sum, count) => sum + count.done, 0);
  const total = counts.reduce((sum, count) => sum + count.total, 0);
  return total ? `${toPercent(done / total)}%` : "–";
}

function getBestStreak(habit) {
  let best = 0;
  let streak = 0;
  for (const day of listDays(getFirstDay(), today())) {
    streak = isComplete(day, habit) ? streak + 1 : 0;
    best = Math.max(best, streak);
  }
  return best;
}

function plural(count, word) {
  return `${count.toLocaleString()} ${word}${count === 1 ? "" : "s"}`;
}

function formatAmount(amount, habit) {
  if (!habit.unit) return amount >= habit.goal ? "Done" : "Not done";
  return `${amount.toLocaleString()} ${habit.unit}`;
}

// ---------------------------------------------------------------
// 2. DRAWING THE VIEW
// ---------------------------------------------------------------
function renderInsights() {
  const { start, end } = getPeriod();
  const days = listDays(start, end);
  const hasData = Object.keys(log).some((day) => getDayProgress(day) > 0);

  find("period-label").textContent = insightsMode === "week"
    ? `${formatDay(start, { day: "numeric", month: "short" })} – ${formatDay(end, { day: "numeric", month: "short", year: "numeric" })}`
    : formatDay(start, { month: "long", year: "numeric" });
  find("show-week").setAttribute("aria-pressed", insightsMode === "week");
  find("show-month").setAttribute("aria-pressed", insightsMode === "month");
  find("earlier").disabled = start <= getFirstDay();
  find("later").disabled = end >= today();
  for (const { button, habit } of filterButtons) {
    button.setAttribute("aria-pressed", habit === insightsHabit);
  }

  const content = find("insights-content");
  if (!hasData) {
    const message = makePanel("Nothing to show yet", make("p", "", "Log your first habit in the Today view, and your progress will appear here."));
    message.classList.add("wide");
    content.replaceChildren(message);
    return;
  }

  const parts = [buildStats(days)];
  const trackedCount = listDays(getFirstDay(), today()).length;
  if (trackedCount < 3) {
    parts.push(make("p", "note wide", `You've been tracking for ${plural(trackedCount, "day")}. These charts will tell you more as you keep logging.`));
  }

  if (insightsHabit) {
    parts.push(buildHeatmap(), buildHistory(days, insightsHabit));
    if (insightsHabit.unit) {
      const chart = buildChart(days, insightsHabit);
      chart.classList.add("wide");
      parts.push(chart);
    }
  } else {
    parts.push(buildRateBars(days), buildHeatmap());
    for (const habit of HABITS.filter((each) => each.unit)) parts.push(buildChart(days, habit));
  }
  content.replaceChildren(...parts);
}

function makePanel(title, ...children) {
  const panel = make("section", "panel");
  panel.append(make("h2", "", title), ...children);
  return panel;
}

function buildFilterButton(habit) {
  const button = make("button", habit ? "colored" : "");
  button.type = "button";
  if (habit) {
    applyColor(button, habit);
    button.append(makeIcon(habit.icon));
  }
  button.append(make("span", "", habit ? habit.short : "All habits"));
  button.addEventListener("click", () => chooseHabit(habit));
  find("habit-filter").append(button);
  return { button, habit };
}

// ---------------------------------------------------------------
// 3. STATS: streaks cover all your data. The rate covers this period.
// ---------------------------------------------------------------
function buildStats(days) {
  const panel = make("section", insightsHabit ? "panel stats wide colored" : "panel stats wide");
  if (insightsHabit) applyColor(panel, insightsHabit);

  const stats = [
    [plural(getStreak(insightsHabit), "day"), insightsHabit ? "Current streak" : "Current streak, all habits done"],
    [plural(getBestStreak(insightsHabit), "day"), insightsHabit ? "Best streak" : "Best streak, all habits done"],
    [getRateText(days, insightsHabit), `Completion rate, this ${insightsMode}`],
  ];
  // "this week" would be wrong when looking at an older week.
  if (!days.includes(today())) stats[2][1] = `Completion rate, that ${insightsMode}`;

  for (const [value, label] of stats) {
    const stat = make("div");
    stat.append(make("div", "stat-value", value), make("div", "", label));
    panel.append(stat);
  }
  return panel;
}

// ---------------------------------------------------------------
// 4. COMPLETION BARS: click one to see that habit on its own.
// ---------------------------------------------------------------
function buildRateBars(days) {
  const bars = make("div", "rate-bars");

  for (const habit of HABITS) {
    const { done, total } = countDays(days, habit);
    const percent = total ? toPercent(done / total) : 0;
    const rate = getRateText(days, habit);
    const bar = make("button", "rate-bar");
    bar.type = "button";
    applyColor(bar, habit);
    bar.setAttribute("aria-label", `${habit.name}: ${total ? `${rate}, ${done} of ${plural(total, "day")}` : "no finished days yet"}. Show history.`);

    const track = make("div", "rate-track");
    const fill = make("div", "rate-fill");
    fill.style.height = `${percent}%`;
    const icon = makeIcon(habit.icon);
    icon.classList.toggle("on-fill", percent >= 15); // The color now sits behind the icon.
    track.append(fill, icon);

    bar.append(track, make("span", "", rate), make("span", "rate-name", habit.short),
      make("span", "rate-days", total ? `${done}/${plural(total, "day")}` : "–"));
    bar.addEventListener("click", () => {
      chooseHabit(habit);
      // This bar has gone, so move the keyboard's place to the habit's button.
      filterButtons.find((each) => each.habit === habit).button.focus();
    });
    bars.append(bar);
  }

  const panel = makePanel("Targets reached", bars);
  if (days.includes(today()) && !isComplete(today())) {
    panel.append(make("p", "note", "Habits you haven't finished today aren't counted yet."));
  }
  return panel;
}

// ---------------------------------------------------------------
// 5. CALENDAR HEATMAP: a full month, even when you're viewing a week.
// ---------------------------------------------------------------
function getHeatLevel(progress) {
  if (progress === 0) return 0;
  if (progress === 1) return 4;
  return 1 + Math.floor(progress * 3); // 1, 2 or 3 for partly done days
}

function buildHeatmap() {
  // A week can cross two months. Use the month its latest day so far is in.
  const lastDay = getPeriod().end;
  const { start, end } = getMonth(lastDay > today() ? today() : lastDay);
  const grid = make("div", insightsHabit ? "heatmap colored" : "heatmap");

  const monday = getMonday(start);
  for (const day of listDays(monday, addDays(monday, 6))) {
    grid.append(make("div", "weekday", formatDay(day, { weekday: "short" })));
  }

  for (const day of listDays(start, end)) {
    const progress = insightsHabit ? getHabitProgress(day, insightsHabit) : getDayProgress(day);
    const cell = make("button", "heat-day", toDate(day).getDate());
    cell.type = "button";
    let description = formatDay(day, { weekday: "long", day: "numeric", month: "long" });
    if (isTracked(day)) {
      cell.classList.add(`level-${getHeatLevel(progress)}`);
      description += `: ${toPercent(progress)}% complete`;
    }
    cell.classList.toggle("today", day === today());
    cell.disabled = day > today();
    cell.title = description;
    cell.setAttribute("aria-label", description);
    cell.addEventListener("click", () => {
      selectedDay = day;
      showView("today");
      window.scrollTo(0, 0);
      find("show-today").focus({ preventScroll: true });
    });
    grid.append(cell);
  }
  // Start the 1st under the correct weekday.
  const firstCell = grid.querySelector(".heat-day");
  firstCell.style.gridColumnStart = listDays(monday, start).length;

  const key = make("div", insightsHabit ? "heat-key note colored" : "heat-key note");
  key.append("0%");
  for (const level of [0, 1, 2, 3, 4]) key.append(make("span", `level-${level}`));
  key.append("100%. Click a day to open it.");

  const panel = makePanel(formatDay(start, { month: "long", year: "numeric" }), grid, key);
  if (insightsHabit) applyColor(panel, insightsHabit);
  return panel;
}

// ---------------------------------------------------------------
// 6. DAILY AMOUNTS: one column per day, and a dashed line at the target.
// ---------------------------------------------------------------
function buildChart(days, habit) {
  const amounts = days.map((day) => getAmount(day, habit));
  const total = amounts.reduce((sum, amount) => sum + amount, 0);
  const title = `${habit.short} each day`;

  if (total === 0) {
    return makePanel(title, make("p", "", `No ${habit.short.toLowerCase()} logged for this ${insightsMode}. Add some in the Today view to see a chart.`));
  }

  // Leave some space above the tallest column for its number.
  const top = Math.max(habit.goal, ...amounts) * 1.15;
  const totalText = `Total: ${formatAmount(Math.round(total * 100) / 100, habit)}`;
  const readout = make("strong", "", totalText);
  const info = make("p", "chart-info");
  info.append(readout, make("span", "target-key", `Target: ${formatAmount(habit.goal, habit)}`));

  const chart = make("div", "chart");
  chart.setAttribute("role", "img");
  chart.setAttribute("aria-label", `${title}. ${totalText}. Choose ${habit.short} above to read each day's amount.`);
  const labels = make("div", `chart-days ${insightsMode}`);
  labels.setAttribute("aria-hidden", "true");

  days.forEach((day, index) => {
    const amount = amounts[index];
    const column = make("div", "chart-column");
    if (isTracked(day)) {
      // There's only room for numbers above the columns in a week.
      if (insightsMode === "week") {
        // Large numbers are shortened, such as 12.1K for 12,131.
        const digits = amount < 1000 ? 2 : 1;
        column.append(make("span", "chart-value", amount.toLocaleString(undefined, { notation: "compact", maximumFractionDigits: digits })));
      }
      const bar = make("div", isDone(day, habit) ? "chart-bar done" : "chart-bar");
      bar.style.height = `${(amount / top) * 100}%`;
      column.append(bar);

      // Point at a column, or tap it, to read the exact amount.
      const showAmount = () => {
        readout.textContent = `${formatDay(day, { weekday: "short", day: "numeric", month: "short" })}: ${formatAmount(amount, habit)}`;
      };
      column.addEventListener("pointerenter", showAmount);
      column.addEventListener("click", showAmount);
    }
    chart.append(column);

    const date = toDate(day).getDate();
    const label = insightsMode === "week"
      ? formatDay(day, { weekday: "short" })
      : date % 7 === 1 ? date : ""; // 1, 8, 15, 22, 29
    labels.append(make("span", "", label));
  });
  chart.addEventListener("pointerleave", (event) => {
    if (event.pointerType === "mouse") readout.textContent = totalText;
  });

  const line = make("div", "target-line");
  line.style.bottom = `${(habit.goal / top) * 100}%`;
  chart.append(line);

  const panel = makePanel(title, info, chart, labels);
  applyColor(panel, habit);
  return panel;
}

// ---------------------------------------------------------------
// 7. HISTORY: every tracked day for one habit, newest first.
// ---------------------------------------------------------------
function buildHistory(days, habit) {
  const list = make("ul", "history");
  list.tabIndex = 0; // Lets the keyboard scroll a long list.
  list.setAttribute("aria-label", `${habit.name} history`);

  for (const day of days.filter(isTracked).reverse()) {
    const done = isDone(day, habit);
    const item = make("li");
    const amount = formatAmount(getAmount(day, habit), habit);
    item.append(
      make("span", "", day === today() ? "Today" : formatDay(day, { weekday: "short", day: "numeric", month: "short" })),
      make("span", done ? "done" : "", done ? `✓ ${amount}` : amount),
    );
    list.append(item);
  }

  const panel = makePanel(`${habit.short} history`, list);
  applyColor(panel, habit);
  return panel;
}
