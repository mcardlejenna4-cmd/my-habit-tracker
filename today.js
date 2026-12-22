// ---------------------------------------------------------------
// THE TODAY VIEW
// Uses the habits, saved data and helpers from app.js.
// Each part is built once, then updated by its render function. That
// lets the bars and rings animate from their old value to the new one.
// ---------------------------------------------------------------
const RING_GAP = 2; // space between the ring's sections
const cards = HABITS.map(buildCard);
const dayButtons = [0, 1, 2, 3, 4, 5, 6].map(buildDayButton);
const ringFills = buildRing();

function renderToday() {
  renderGreeting();
  renderDay();
  renderRing();
  renderWeekStrip();
  renderCards();
  renderWeekTable();
}

// ---------------------------------------------------------------
// 1. GREETING AND DATE
// ---------------------------------------------------------------
function renderGreeting() {
  const hour = new Date().getHours();
  let greeting = "Good evening";
  if (hour >= 5 && hour < 12) greeting = "Good morning";
  if (hour >= 12 && hour < 18) greeting = "Good afternoon";
  find("greeting").textContent = greeting;
}

function renderDay() {
  const isToday = selectedDay === today();
  const doneCount = HABITS.filter((habit) => isDone(selectedDay, habit)).length;
  const allDone = doneCount === HABITS.length;

  find("day-title").textContent = formatDay(selectedDay, { weekday: "long", month: "long", day: "numeric" });
  find("day-summary").textContent = allDone
    ? `All ${HABITS.length} habits done. Great work!`
    : `${doneCount} of ${HABITS.length} habits done`;
  find("next-day").disabled = isToday;
  find("go-today").disabled = isToday;
}

// ---------------------------------------------------------------
// 2. PROGRESS RING: one section per habit, in that habit's color.
//    pathLength="100" makes a full circle 100 units long, so with five
//    habits each section is 20 units, minus a small gap.
// ---------------------------------------------------------------
function buildRing() {
  const size = 100 / HABITS.length;
  const circle = (className, index) =>
    `<circle class="${className}" cx="60" cy="60" r="52" pathLength="100"
      stroke-dasharray="${className === "fill" ? 0 : size - RING_GAP} 100"
      transform="rotate(${(index * 360) / HABITS.length} 60 60)"/>`;

  find("ring").innerHTML =
    `<svg viewBox="0 0 120 120">
      ${HABITS.map((habit, index) => circle("track", index) + circle("fill", index)).join("")}
    </svg>
    <div id="ring-label"></div>`;

  const fills = [...find("ring").querySelectorAll(".fill")];
  fills.forEach((fill, index) => applyColor(fill, HABITS[index]));
  return fills;
}

function renderRing() {
  const percent = toPercent(getDayProgress(selectedDay));
  const size = 100 / HABITS.length - RING_GAP;
  ringFills.forEach((fill, index) => {
    fill.style.strokeDasharray = `${size * getHabitProgress(selectedDay, HABITS[index])} 100`;
  });
  find("ring-label").textContent = `${percent}%`;
  find("ring").setAttribute("aria-label", `${percent}% complete`);
}

// ---------------------------------------------------------------
// 3. WEEK STRIP: Monday to Sunday of the week you're looking at.
// ---------------------------------------------------------------
function buildDayButton(position) {
  const button = make("button", "day");
  button.type = "button";
  button.innerHTML =
    `<span class="day-name"></span>
    <span class="day-date">
      <svg viewBox="0 0 40 40">
        <circle cx="20" cy="20" r="18"/>
        <circle class="fill" cx="20" cy="20" r="18" pathLength="100" stroke-dasharray="0 100"/>
      </svg>
      <span></span>
    </span>
    <span class="day-percent"></span>`;
  button.addEventListener("click", () => selectDay(addDays(getMonday(selectedDay), position)));
  find("week-strip").append(button);
  return button;
}

function renderWeekStrip() {
  const monday = getMonday(selectedDay);
  const firstDay = getFirstDay();

  dayButtons.forEach((button, position) => {
    const day = addDays(monday, position);
    // Future days, and days before you started, have no score.
    const counts = day >= firstDay && day <= today();
    const percent = toPercent(getDayProgress(day));

    button.disabled = day > today();
    button.setAttribute("aria-pressed", day === selectedDay);
    button.setAttribute("aria-label",
      formatDay(day, { weekday: "long", month: "long", day: "numeric" }) + (counts ? `, ${percent}% complete` : ""));
    button.classList.toggle("complete", counts && percent === 100);
    button.querySelector(".day-name").textContent =
      day === today() ? "Today" : formatDay(day, { weekday: "short" });
    button.querySelector(".day-date span").textContent = toDate(day).getDate();
    button.querySelector(".day-percent").textContent = counts ? `${percent}%` : "–";
    button.querySelector(".fill").style.strokeDasharray = `${counts ? percent : 0} 100`;
  });
}

// ---------------------------------------------------------------
// 4. HABIT CARDS
// ---------------------------------------------------------------
function buildCard(habit) {
  const item = make("li", habit.unit ? "habit" : "habit simple");
  applyColor(item, habit);
  const label = make("div");
  const detail = make("div", "habit-detail");
  const streak = make("div", "streak");
  const streakText = make("span");
  const controls = make("div", "controls");
  streak.append(makeIcon("flame"), streakText);
  label.append(make("div", "habit-name", habit.name), detail, streak);
  item.append(makeIcon(habit.icon), label, controls);
  find("habits").append(item);

  // Workout: one button that switches between done and not done.
  if (!habit.unit) {
    const toggle = make("button");
    toggle.type = "button";
    toggle.addEventListener("click", () => {
      setAmount(selectedDay, habit, isDone(selectedDay, habit) ? 0 : 1);
    });
    controls.append(toggle);
    return { item, habit, detail, streakText, toggle };
  }

  // Habits with numbers: a box to type in, and a quick-add button.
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

  // The bar only repeats the text above it, so screen readers skip it.
  const bar = make("div", "bar");
  const barFill = make("div");
  bar.setAttribute("aria-hidden", "true");
  bar.append(barFill);
  item.append(bar);
  return { item, habit, detail, streakText, input, barFill };
}

function renderCards() {
  for (const { item, habit, detail, streakText, toggle, input, barFill } of cards) {
    const amount = getAmount(selectedDay, habit);
    const done = isDone(selectedDay, habit);
    const streak = getStreak(habit);

    item.classList.toggle("done", done);
    streakText.textContent = streak ? `${streak}-day streak` : "No current streak";

    if (toggle) {
      detail.textContent = done ? "Done" : "Not done yet";
      toggle.textContent = done ? "✓ Done" : "Mark done";
      toggle.setAttribute("aria-pressed", done);
    } else {
      detail.textContent = `${amount.toLocaleString()} of ${habit.goal.toLocaleString()} ${habit.unit}`;
      input.value = amount || "";
      barFill.style.width = `${getHabitProgress(selectedDay, habit) * 100}%`;
    }
  }
}

// ---------------------------------------------------------------
// 5. CELEBRATION: confetti bursts from the ring when the last habit of
//    the day is completed. setAmount() in app.js starts it.
// ---------------------------------------------------------------
function celebrate() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  find("confetti")?.remove();

  const ring = find("ring").getBoundingClientRect();
  const confetti = make("div");
  confetti.id = "confetti";
  confetti.setAttribute("aria-hidden", "true");

  for (let i = 0; i < 60; i += 1) {
    const piece = make("span");
    applyColor(piece, HABITS[i % HABITS.length]);
    // If you've scrolled past the ring, start from the top of the screen.
    piece.style.left = `${ring.left + ring.width / 2}px`;
    piece.style.top = `${Math.max(ring.top + ring.height / 2, 0)}px`;
    piece.style.setProperty("--x", `${(Math.random() - 0.5) * 500}px`);
    piece.style.setProperty("--y", `${Math.random() * 450 - 100}px`);
    piece.style.setProperty("--turn", `${Math.random() * 720}deg`);
    confetti.append(piece);
  }
  document.body.append(confetti);
  setTimeout(() => confetti.remove(), 1700);
}

// ---------------------------------------------------------------
// 6. LAST 7 DAYS TABLE: the Insights view will replace this in stage 3.
// ---------------------------------------------------------------
function renderWeekTable() {
  const days = [6, 5, 4, 3, 2, 1, 0].map((ago) => addDays(today(), -ago));
  const head = make("thead");
  const headRow = make("tr");
  headRow.append(make("th", "", "Habit"));
  for (const day of days) {
    headRow.append(make("th", "", formatDay(day, { weekday: "short", day: "numeric" })));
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
      row.append(make("td", done ? "done" : "", done ? "✓" : `${toPercent(getHabitProgress(day, habit))}%`));
    }
    body.append(row);
  }
  find("week").replaceChildren(head, body);
}
