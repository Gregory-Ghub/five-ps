# The 6 P's – Squeeze the Juice

A daily habit tracker built around six categories. Do at least one thing in each, every day, and you've **fully squeezed** the day.

| | P | Meaning |
|---|---|---|
| 💰 | **Payday** | Entrepreneurial moves that make money |
| 🎮 | **Play** | Pure fun, no productivity required |
| 🔥 | **Pain** | Something hard you did on purpose |
| 🤝 | **Partnership** | Network, or turn a stranger into a friend |
| 💪 | **Physical** | Exercise for your health |
| 🎢 | **Passion** | Something that adds excitement to your day |

**Upgrading from five P's:** days before Passion was added still count as fully squeezed with the original five, so your streak and calendar are untouched. From the first day you open the new version, a full day needs all six.

It's a single static page with no build step, no dependencies and no account. It works offline and installs like an app.

## Features

**Daily tracking**
- Log what you did under each P, or **plan** tasks up to 30 days ahead and tick them off on the day.
- Each P has a pool of 12–28 example tasks (Pain has the most), with a different suggestion each day and an "another" link to cycle.
- An orange fills in one segment per P, and a juice glass fills alongside it. All six triggers a squeeze celebration with sound and a quote.

**To-do list**
- One card at the top of the Today tab with everything you said you'd do: **⭐ your first move** (set the night before), **today's plan**, and a **catch-up** list of plans from earlier days that never got done (oldest first).
- **Quick add:** pick a P, type the task, press Enter. It goes straight onto today's list (or the future day you're viewing).
- Every item has **▶ Start**. Catch-up items can also be added to today (or all at once), logged as **done today**, or removed. Adding *copies* the task, so history still shows the original as planned-but-missed.
- Items you keep pushing are flagged (**🔁 missed 3×**) with an offer to **📁 break it into steps**, which turns it into a project.

**Projects**
- For bigger things you keep meaning to finish. Give a project a P, then add small, concrete steps.
- The next step is always shown with **▶ Start** and **✔ Done**. Finishing a step logs it under the project's P, so project work squeezes the day too. Finish the last step and the project moves to the Finished line.

**Squeeze sessions**
- **▶ Start** on any task opens a full-screen timer. First it asks how much you've got: **5 min** (running on empty), **10** or **25**. Tired counts, and starting is the hard part.
- When time's up: **Finished it** (logs the task as done), **+10 min**, or **Stop here** (logs "⏱ N min on: task" as progress for that P). A running session survives a reload, and you get a chime, plus a notification if the app is in the background and notifications are on.

**Evening mode**
- From 19:00 (change it, or turn it off, in the footer) a **🌙 Win the evening** card appears at the top of Today, for the hours that usually disappear into YouTube. It offers three good next moves (your first move, today's plan, the oldest catch-up item, a P you haven't done, a project step), each with **▶ Start**.
- Any finished task, or a session of 5+ minutes, in the evening **wins the evening**. The card counts evenings won and then offers to log your downtime as 🎮 Play: guilt-free, because you earned it.
- **⭐ Tomorrow's first move:** decide tonight what you'll do first tomorrow. It waits at the top of tomorrow's to-do.

**Nudges**
- When a P has gone quiet for **3 days**, its card glows, shows a **QUIET N DAYS** badge and jumps to the front of the grid. A banner in that P's color names it and offers **▶ Do it now** (a squeeze session on a suggested idea) or **Use this idea**. At 5+ days it pushes harder.
- **Later** hides the banner for 3 hours, not the whole day.
- The daily reminder notification names the P that has been quiet longest. On an installed app the icon badge shows how many P's are quiet plus how many plans are waiting.

**Streaks and motivation**
- **Streak:** fully squeezed days in a row. Miss a day and it starts again (your best is kept). The "never miss twice" banner helps you bounce back the day after a miss.
- **Heatmap** of the last 26 weeks, and a **weekly balance radar** that points out your most neglected P.
- **Wild Card:** a daily surprise challenge aimed at the P you've neglected most this week.
- **Juice Oracle:** random facts about you, drawn from your own data.

**Reflection**
- **Weekly review:** juice level, balance, highlight of the week, a suggested focus, and a written intention for the week with a "did I keep it?" check-in.
- **History:** filter by range, status and view (by date, by P, or by week). Mark missed plans done or move them to today. Export the current view as CSV.

**Your data**
- Everything is stored in your browser's `localStorage` (key `fivePs.v1`). Nothing is sent anywhere.
- **Export / Import** a JSON backup. Importing skips damaged entries and can be undone.
- A reminder banner nudges you to back up after 3 active days, then weekly.

**App behavior**
- Installable (PWA) with an **Install app** button. On iPhone it shows the Share → Add to Home Screen steps.
- Works offline through a service worker.
- **Daily reminder:** tap **🔔 Daily reminder** in the footer, allow notifications and pick a time (default 20:00). If you haven't squeezed all six P's by then, you get a nudge listing what's left (and which P has been quiet longest), ending with "Before you reach for YouTube: one 10-minute squeeze." It never fires while you're looking at the app, at most once a day, and not at all if you're done. See [Reminder limits](#reminder-limits).

## Reminder limits

This is a static site with no server, so it **cannot send true push notifications** to a closed app. Two best-effort paths cover most cases:

- **App open in a background tab or window:** the page checks every 30 seconds and fires at your reminder time.
- **App installed, on Chrome or Edge (Android and desktop):** the service worker asks for Periodic Background Sync wake-ups. The *browser* decides when they run (often every several hours, and only for apps you use regularly), so the reminder can be late or skipped.

Safari and Firefox don't support background wake-ups, and iPhone only allows notifications from an installed app (Share → Add to Home Screen). If you need a guaranteed reminder, also set an alarm on your phone.

## Run it locally

Service workers need `http://localhost` or HTTPS, so don't open the file directly.

```
python3 -m http.server 8000
# then open http://localhost:8000
```

## Deploy

Any static host works. For GitHub Pages: repo **Settings → Pages**, set the source to the `main` branch, root folder. The site appears at `https://<user>.github.io/five-ps/`.

## Project layout

```
index.html            the whole app: markup, styles and script
sw.js                 service worker (offline cache)
manifest.webmanifest  PWA manifest
icon*.png, icon.svg   app icons
tests/                browser tests (see tests/README.md)
```

## Updating the app

The service worker serves cached files first and refreshes them in the background, so an update normally appears on the load *after* you deploy it. To push a change out faster, bump `CACHE` in `sw.js` (for example `five-ps-v8` → `five-ps-v9`) in the same commit.

## Tests

End-to-end tests drive the real app in headless Chromium (about 40 seconds, 244 checks):

```
cd tests
npm install
npx playwright-core install chromium   # once
npm test
```

They cover saved data surviving a load, the sixth P and migrating old data, the to-do list, the nudges, projects, squeeze sessions, evening mode and the first move, the backup reminder and undo-import flow, the Wild Card, the install button, and the daily reminder (including a real service-worker wake-up). See [`tests/README.md`](tests/README.md).

## Data and privacy

All data stays in your browser. Clearing site data erases it, and each browser, device and URL keeps its own copy (`localhost` and the deployed site are separate). Use **Export backup** to move or protect your data.
