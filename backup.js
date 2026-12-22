// ---------------------------------------------------------------
// BACKUP AND RESTORE
// A backup is a small text file (JSON) holding a copy of your log.
// ---------------------------------------------------------------
find("download-backup").addEventListener("click", downloadBackup);
find("restore-backup").addEventListener("click", () => find("backup-file").click());
find("backup-file").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (file) await restoreBackup(file);
  event.target.value = ""; // Lets you choose the same file again.
});

function showBackupStatus(text) {
  find("backup-status").textContent = text;
}

// ---------------------------------------------------------------
// 1. DOWNLOAD
// ---------------------------------------------------------------
function downloadBackup() {
  if (Object.keys(log).length === 0) {
    showBackupStatus("There's nothing to back up yet. Log a habit first.");
    return;
  }
  const contents = JSON.stringify({ app: "daily-habits", version: 1, log }, null, 2);

  // Browsers download a file when you click a link to it, so make a
  // temporary link and click it.
  const link = make("a");
  link.href = URL.createObjectURL(new Blob([contents], { type: "application/json" }));
  link.download = `daily-habits-backup-${today()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000); // Free the memory later.
  showBackupStatus(`Downloading ${link.download}. Check your Downloads folder.`);
}

// ---------------------------------------------------------------
// 2. RESTORE: only fills gaps. If you've already logged an amount for a
//    habit on a day, that amount is kept.
// ---------------------------------------------------------------
async function restoreBackup(file) {
  let backup;
  try {
    backup = JSON.parse(await file.text());
  } catch (error) {
    backup = null; // Not a JSON file. The check below explains that.
  }
  if (backup?.app !== "daily-habits" || !isObject(backup.log)) {
    showBackupStatus("That file isn't a Daily Habits backup, so nothing was changed.");
    return;
  }

  let added = 0;
  for (const [day, entries] of Object.entries(backup.log)) {
    if (!isPastOrToday(day) || !isObject(entries)) continue;
    for (const [id, amount] of Object.entries(entries)) {
      const isUseful = typeof amount === "number" && amount > 0;
      if (!isUseful || log[day]?.[id] > 0) continue;
      log[day] = { ...log[day], [id]: amount };
      added += 1;
    }
  }

  if (added === 0) {
    showBackupStatus("Everything in that backup is already here, so nothing was changed.");
    return;
  }
  const saved = saveLog();
  render();
  showBackupStatus(saved
    ? `Backup restored: ${plural(added, "missing amount")} added.`
    : "The backup is showing, but your browser couldn't save it.");
}

function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Only accept real dates, like "2026-12-22", that aren't in the future.
function isPastOrToday(day) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && toKey(toDate(day)) === day && day <= today();
}
