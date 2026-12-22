// ---------------------------------------------------------------
// 1. YOUR HABITS: edit this list to change goals or add new habits.
//    id:   a unique nickname used when saving. Don't change it later,
//          or the site won't find that habit's earlier entries.
//    goal: the amount that counts as "done" for the day.
//    step: how much the quick-add button adds.
//    color: a color name from the top of style.css.
//    icon:  a drawing from the ICONS list below.
//    A habit with a goal of 1 and no unit is a simple done / not done.
// ---------------------------------------------------------------
const HABITS = [
  { id: "workout", name: "Workout", goal: 1, color: "coral", icon: "dumbbell" },
  { id: "steps", name: "Walk 10,000 steps", goal: 10000, unit: "steps", step: 1000, color: "green", icon: "footprints" },
  { id: "reading", name: "Read 10 pages", goal: 10, unit: "pages", step: 5, color: "violet", icon: "book" },
  { id: "coding", name: "Code for 30 minutes", goal: 30, unit: "min", step: 10, color: "amber", icon: "code" },
  { id: "water", name: "Drink 2 L of water", goal: 2, unit: "L", step: 0.25, color: "blue", icon: "droplet" },
];

// Icons are small SVG drawings on a 24 x 24 grid. They take the color of
// the text around them.
const ICONS = {
  dumbbell: '<rect x="4.5" y="6" width="4" height="12" rx="1.2"/><rect x="15.5" y="6" width="4" height="12" rx="1.2"/><path d="M8.5 12h7M1.5 12h3M19.5 12h3"/>',
  footprints: '<ellipse cx="7.5" cy="8" rx="3" ry="4.5"/><path d="M5.5 15.5h4v1a2 2 0 0 1-4 0z"/><ellipse cx="16.5" cy="11" rx="3" ry="4.5"/><path d="M14.5 18.5h4v1a2 2 0 0 1-4 0z"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3 4.5v13.5c4 0 7 .5 9 2 2-1.5 5-2 9-2V4.5c-4 0-7 .5-9 2zM12 6.5V20"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
  droplet: '<path d="M12 3c3.5 4.2 6 7.3 6 11a6 6 0 0 1-12 0c0-3.7 2.5-6.8 6-11zM9 14.5a3 3 0 0 0 2.5 2.8"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
};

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
// 4. THE PAGE: build each habit card once, then update it in render().
// ---------------------------------------------------------------
let selectedDay = today();
let lastKnownToday = today();
const cards = HABITS.map(buildCard);

function find(id) {
  return document.getElementById(id);
}

function make(tag, className = "", text = "") {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function makeIcon(name) {
  const icon = make("span", "icon");
  icon.setAttribute("aria-hidden", "true"); // The text beside it says the same thing.
  icon.innerHTML = `<svg viewBox="0 0 24 24">${ICONS[name]}</svg>`;
  return icon;
}

// Give an element its habit's color. style.css can then use
// var(--habit) for backgrounds and var(--habit-strong) for marks on the page.
function applyColor(element, habit) {
  element.style.setProperty("--habit", `var(--${habit.color})`);
  element.style.setProperty("--habit-strong", `var(--${habit.color}-strong)`);
}

function showMessage(text) {
  find("message").textContent = text;
  find("message").hidden = false;
}

function buildCard(habit) {
  const item = make("li", habit.unit ? "habit" : "habit simple");
  applyColor(item, habit);
  const label = make("div");
  const detail = make("div", "habit-detail");
  const controls = make("div", "controls");
  label.append(make("div", "habit-name", habit.name), detail);
  item.append(makeIcon(habit.icon), label, controls);
  find("habits").append(item);

  if (!habit.unit) {
    const toggle = make("button");
    toggle.type = "button";
    toggle.addEventListener("click", () => {
      setAmount(selectedDay, habit, isDone(selectedDay, habit) ? 0 : 1);
    });
    controls.append(toggle);
    return { item, habit, detail, toggle };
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
  return { item, habit, detail, input, progress };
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

  for (const { item, habit, detail, toggle, input, progress } of cards) {
    const amount = getAmount(selectedDay, habit);
    const done = isDone(selectedDay, habit);
    const streak = getStreak(habit);
    const status = habit.unit
      ? `${amount.toLocaleString()} of ${habit.goal.toLocaleString()} ${habit.unit}`
      : done ? "Done" : "Not done yet";
    item.classList.toggle("done", done);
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
    applyColor(row, habit);
    const name = make("th");
    name.append(makeIcon(habit.icon), make("span", "week-name", habit.name));
    row.append(name);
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

// ---------------------------------------------------------------
// 5. LIGHT / DARK MODE: the choice is saved separately from your habits.
//    A short script in index.html applies it when the page opens.
// ---------------------------------------------------------------
const THEME_KEY = "daily-habits-theme";

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const other = theme === "dark" ? "light" : "dark";
  const label = make("span", "", other === "dark" ? "Dark mode" : "Light mode");
  find("theme-toggle").replaceChildren(makeIcon(other === "dark" ? "moon" : "sun"), label);
}

find("theme-toggle").addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  setTheme(theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    showMessage("Your browser couldn't remember that color mode.");
  }
});

setTheme(document.documentElement.dataset.theme);

// If the page was left open overnight, move on to the new day.
document.addEventListener("visibilitychange", () => {
  if (document.hidden || lastKnownToday === today()) return;
  if (selectedDay === lastKnownToday) selectedDay = today();
  lastKnownToday = today();
  render();
});

render();
