// ---------------------------------------------------------------
// 1. YOUR HABITS: edit this list to change goals or add new habits.
//    id:   a unique nickname used when saving. Don't change it later,
//          or the site won't find that habit's earlier entries.
//    goal: the amount that counts as "done" for the day.
//    step: how much the quick-add button adds.
//    A habit with a goal of 1 and no unit is a simple done / not done.
// ---------------------------------------------------------------
const HABITS = [
  { id: "workout", name: "Workout", goal: 1 },
  { id: "steps", name: "Walk 10,000 steps", goal: 10000, unit: "steps", step: 1000 },
  { id: "reading", name: "Read 10 pages", goal: 10, unit: "pages", step: 5 },
  { id: "coding", name: "Code for 30 minutes", goal: 30, unit: "min", step: 10 },
  { id: "water", name: "Drink 2 L of water", goal: 2, unit: "L", step: 0.25 },
];

// ---------------------------------------------------------------
// 2. SAVING: the browser's localStorage keeps text between visits.
//    Our log looks like: { "2026-12-22": { steps: 4000, water: 1.5 } }
// ---------------------------------------------------------------
const STORAGE_KEY = "daily-habits-log";
let log = loadLog();

function loadLog() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
  } catch (error) {
    showMessage("Your saved habits couldn't be read. Logging something new will replace them.");
    return {};
  }
}

function getAmount(day, habit) {
  return log[day]?.[habit.id] ?? 0;
}

function setAmount(day, habit, amount) {
  // Reject negatives and non-numbers, and round to 2 decimal places.
  const clean = Math.round(Math.max(0, Number(amount) || 0) * 100) / 100;
  log[day] = { ...log[day], [habit.id]: clean };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
  } catch (error) {
    showMessage("Your browser couldn't save that. It will be lost when you close this page.");
  }
  render();
}

function isDone(day, habit) {
  return getAmount(day, habit) >= habit.goal;
}

// ---------------------------------------------------------------
// 3. DATES: each day is stored as text, like "2026-12-22".
// ---------------------------------------------------------------
function toKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function toDate(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(key, count) {
  const date = toDate(key);
  date.setDate(date.getDate() + count);
  return toKey(date);
}

function today() {
  return toKey(new Date());
}

// Count completed days in a row. An unfinished today doesn't break a
// streak, because there's still time to finish it.
function getStreak(habit) {
  let day = isDone(today(), habit) ? today() : addDays(today(), -1);
  let streak = 0;
  while (isDone(day, habit)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

// ---------------------------------------------------------------
// 4. THE PAGE: build each habit row once, then update it in render().
// ---------------------------------------------------------------
let selectedDay = today();
let lastKnownToday = today();
const rows = HABITS.map(buildRow);

function find(id) {
  return document.getElementById(id);
}

function make(tag, className = "", text = "") {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function showMessage(text) {
  find("message").textContent = text;
  find("message").hidden = false;
}

function buildRow(habit) {
  const item = make("li", "habit");
  const label = make("div");
  const detail = make("div", "habit-detail");
  const controls = make("div", "controls");
  label.append(make("div", "habit-name", habit.name), detail);
  item.append(label, controls);
  find("habits").append(item);

  if (!habit.unit) {
    const toggle = make("button");
    toggle.type = "button";
    toggle.addEventListener("click", () => {
      setAmount(selectedDay, habit, isDone(selectedDay, habit) ? 0 : 1);
    });
    controls.append(toggle);
    return { habit, detail, toggle };
  }

  const input = make("input");
  input.type = "number";
  input.min = 0;
  input.step = "any";
  input.setAttribute("aria-label", `${habit.name}: amount in ${habit.unit}`);
  input.addEventListener("change", () => setAmount(selectedDay, habit, input.value));

  const add = make("button", "", `+${habit.step.toLocaleString()} ${habit.unit}`);
  add.type = "button";
  add.addEventListener("click", () => {
    setAmount(selectedDay, habit, getAmount(selectedDay, habit) + habit.step);
  });
  controls.append(input, add);

  const progress = make("progress");
  progress.max = habit.goal;
  progress.setAttribute("aria-label", `${habit.name} progress`);
  item.append(progress);
  return { habit, detail, input, progress };
}

function render() {
  const isToday = selectedDay === today();
  const doneCount = HABITS.filter((habit) => isDone(selectedDay, habit)).length;

  find("day-title").textContent = isToday
    ? "Today"
    : toDate(selectedDay).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  find("day-summary").textContent = `${doneCount} of ${HABITS.length} habits done`;
  find("next-day").disabled = isToday;
  find("go-today").disabled = isToday;

  for (const { habit, detail, toggle, input, progress } of rows) {
    const amount = getAmount(selectedDay, habit);
    const done = isDone(selectedDay, habit);
    const streak = getStreak(habit);
    const status = habit.unit
      ? `${amount.toLocaleString()} of ${habit.goal.toLocaleString()} ${habit.unit}`
      : done ? "Done" : "Not done yet";
    detail.textContent = streak ? `${status}, ${streak}-day streak` : status;

    if (toggle) {
      toggle.textContent = done ? "✓ Done" : "Mark done";
      toggle.setAttribute("aria-pressed", done);
    } else {
      input.value = amount || "";
      progress.value = Math.min(amount, habit.goal);
    }
  }
  renderWeek();
}

function renderWeek() {
  const days = [6, 5, 4, 3, 2, 1, 0].map((ago) => addDays(today(), -ago));
  const head = make("thead");
  const headRow = make("tr");
  headRow.append(make("th", "", "Habit"));
  for (const day of days) {
    headRow.append(make("th", "", toDate(day).toLocaleDateString(undefined, { weekday: "short", day: "numeric" })));
  }
  head.append(headRow);

  const body = make("tbody");
  for (const habit of HABITS) {
    const row = make("tr");
    row.append(make("th", "", habit.name));
    for (const day of days) {
      const done = isDone(day, habit);
      const percent = Math.floor((getAmount(day, habit) / habit.goal) * 100);
      row.append(make("td", done ? "done" : "", done ? "✓" : `${percent}%`));
    }
    body.append(row);
  }
  find("week").replaceChildren(head, body);
}

function selectDay(day) {
  selectedDay = day;
  render();
}

find("prev-day").addEventListener("click", () => selectDay(addDays(selectedDay, -1)));
find("next-day").addEventListener("click", () => selectDay(addDays(selectedDay, 1)));
find("go-today").addEventListener("click", () => selectDay(today()));

// If the page was left open overnight, move on to the new day.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || lastKnownToday === today()) return;
  if (selectedDay === lastKnownToday) selectedDay = today();
  lastKnownToday = today();
  render();
});

render();
