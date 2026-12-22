// ---------------------------------------------------------------
// 1. YOUR HABITS: edit this list to change goals or add new habits.
//    id:   a unique nickname used when saving. Don't change it later,
//          or the site won't find that habit's earlier entries.
//    short: a one-word name for buttons and charts.
//    goal: the amount that counts as "done" for the day.
//    step: how much the quick-add button adds.
//    color: a color name from the top of style.css.
//    icon:  a drawing from the ICONS list below.
//    A habit with a goal of 1 and no unit is a simple done / not done.
// ---------------------------------------------------------------
const HABITS = [
  { id: "workout", name: "Workout", short: "Workout", goal: 1, color: "coral", icon: "dumbbell" },
  { id: "steps", name: "Walk 10,000 steps", short: "Steps", goal: 10000, unit: "steps", step: 1000, color: "green", icon: "footprints" },
  { id: "reading", name: "Read 10 pages", short: "Reading", goal: 10, unit: "pages", step: 5, color: "violet", icon: "book" },
  { id: "coding", name: "Code for 30 minutes", short: "Coding", goal: 30, unit: "min", step: 10, color: "amber", icon: "code" },
  { id: "water", name: "Drink 2 L of water", short: "Water", goal: 2, unit: "L", step: 0.25, color: "blue", icon: "droplet" },
];

// Icons are small SVG drawings on a 24 x 24 grid. They take the color of
// the text around them.
const ICONS = {
  dumbbell: '<rect x="4.5" y="6" width="4" height="12" rx="1.2"/><rect x="15.5" y="6" width="4" height="12" rx="1.2"/><path d="M8.5 12h7M1.5 12h3M19.5 12h3"/>',
  footprints: '<ellipse cx="7.5" cy="8" rx="3" ry="4.5"/><path d="M5.5 15.5h4v1a2 2 0 0 1-4 0z"/><ellipse cx="16.5" cy="11" rx="3" ry="4.5"/><path d="M14.5 18.5h4v1a2 2 0 0 1-4 0z"/>',
  book: '<path d="M12 6.5C10 5 7 4.5 3 4.5v13.5c4 0 7 .5 9 2 2-1.5 5-2 9-2V4.5c-4 0-7 .5-9 2zM12 6.5V20"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14"/>',
  flame: '<path d="M12 3c1 3.5 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2 .8-3.5 2-4.5.3 1.5 1 2.3 2 2.5C10 9 10.3 5.5 12 3z"/>',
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

// Returns true if the browser saved everything.
function saveLog() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(log));
    return true;
  } catch (error) {
    showMessage("Your browser couldn't save that. It will be lost when you close this page.");
    return false;
  }
}

function getAmount(day, habit) {
  return log[day]?.[habit.id] ?? 0;
}

function setAmount(day, habit, amount) {
  // Reject negatives and non-numbers, and round to 2 decimal places.
  const wasComplete = getDayProgress(day) === 1;
  const clean = Math.round(Math.max(0, Number(amount) || 0) * 100) / 100;
  log[day] = { ...log[day], [habit.id]: clean };
  saveLog();
  render();
  if (!wasComplete && getDayProgress(day) === 1) celebrate();
}

function isDone(day, habit) {
  return getAmount(day, habit) >= habit.goal;
}

// Was the target reached? Without a habit, this asks about all of them.
function isComplete(day, habit) {
  return habit ? isDone(day, habit) : HABITS.every((each) => isDone(day, each));
}

// How complete a day is, from 0 (nothing) to 1 (every target reached).
// Partial progress counts: 5,000 of 10,000 steps is half of that habit.
function getHabitProgress(day, habit) {
  return Math.min(getAmount(day, habit) / habit.goal, 1);
}

function getDayProgress(day) {
  const total = HABITS.reduce((sum, habit) => sum + getHabitProgress(day, habit), 0);
  return total / HABITS.length;
}

// Round down, so 100% only ever appears when everything is done.
function toPercent(progress) {
  return Math.floor(progress * 100 + 1e-9);
}

// The first day with anything logged. Earlier days don't count as missed.
function getFirstDay() {
  const days = Object.keys(log).filter((day) => getDayProgress(day) > 0);
  return days.sort()[0] ?? today();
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

// The Monday of the week that a day belongs to.
function getMonday(key) {
  const weekday = toDate(key).getDay(); // Sunday is 0, Monday is 1, ...
  return addDays(key, -((weekday + 6) % 7));
}

function formatDay(key, options) {
  return toDate(key).toLocaleDateString(undefined, options);
}

// Count completed days in a row. An unfinished today doesn't break a
// streak, because there's still time to finish it.
function getStreak(habit) {
  let day = isComplete(today(), habit) ? today() : addDays(today(), -1);
  let streak = 0;
  while (isComplete(day, habit)) {
    streak += 1;
    day = addDays(day, -1);
  }
  return streak;
}

// ---------------------------------------------------------------
// 4. PAGE HELPERS: small tools for finding and making page elements.
// ---------------------------------------------------------------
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

// ---------------------------------------------------------------
// 5. CHOOSING A VIEW AND A DAY
// ---------------------------------------------------------------
let currentView = "today"; // "today" or "insights"
let selectedDay = today();
let lastKnownToday = today();

// Redraw the page. This runs after every change.
function render() {
  if (currentView === "today") renderToday();
  else renderInsights();
}

function showView(view) {
  currentView = view;
  for (const name of ["today", "insights"]) {
    find(`${name}-view`).hidden = name !== view;
    find(`show-${name}`).setAttribute("aria-pressed", name === view);
  }
  render();
}

function selectDay(day) {
  selectedDay = day;
  render();
}

find("show-today").addEventListener("click", () => showView("today"));
find("show-insights").addEventListener("click", () => showView("insights"));
find("prev-day").addEventListener("click", () => selectDay(addDays(selectedDay, -1)));
find("next-day").addEventListener("click", () => selectDay(addDays(selectedDay, 1)));
find("go-today").addEventListener("click", () => selectDay(today()));

// When you come back to the page, update the greeting. If it was left open
// overnight, move on to the new day too.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  renderGreeting();
  if (lastKnownToday === today()) return;
  if (selectedDay === lastKnownToday) selectedDay = today();
  if (insightsDay === lastKnownToday) insightsDay = today();
  lastKnownToday = today();
  render();
});

// ---------------------------------------------------------------
// 6. LIGHT / DARK MODE: the choice is saved separately from your habits.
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

// ---------------------------------------------------------------
// 7. START: wait until every script has loaded, then draw the page.
// ---------------------------------------------------------------
document.addEventListener("DOMContentLoaded", () => showView("today"));
