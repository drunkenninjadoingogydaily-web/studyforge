# 🎓 StudyForge

> **Your personal learning command center** — built for mobile, runs offline, zero cost.

![StudyForge](https://img.shields.io/badge/version-3.0-F0A500?style=flat-square&labelColor=09090f)
![License](https://img.shields.io/badge/license-MIT-00C9A7?style=flat-square&labelColor=09090f)
![No dependencies](https://img.shields.io/badge/dependencies-zero-22C55E?style=flat-square&labelColor=09090f)
![Mobile first](https://img.shields.io/badge/mobile-first-A855F7?style=flat-square&labelColor=09090f)

---

## ✨ Features

| Feature | Description |
|---|---|
| ⏱ **Focus Timer** | Pomodoro / Short Break / Long Break modes with chime |
| 🎵 **Ambient Sounds** | Rain, Café, Fireplace, Ocean, White Noise — Web Audio API, no files |
| 📝 **Session Logger** | Log study sessions with subject, duration, mood, and notes |
| 🔥 **Activity Heatmap** | 28-day visual heatmap of your study consistency |
| 📊 **Subject Breakdown** | See exactly where your time is going |
| 🃏 **Flashcards** | Create decks, flip cards, rate yourself, track mastery |
| 📅 **Study Planner** | Schedule upcoming sessions with priority levels |
| 🏆 **Achievements** | 18 auto-unlocking milestone badges |
| 🎯 **Weekly Goals** | Add, complete, and track your weekly targets |
| 💡 **Daily Reflection** | Write a quick note each day |
| 💰 **Income Tracker** | Log freelance / side income earned from your skills |
| 📄 **Reports** | Export PDF reports or CSV session data |
| 💾 **JSON Backup** | Full export and import of all your data |

---

## 🚀 Getting Started

### Option 1 — Open directly in browser
```
Just open index.html in any modern browser. No server needed.
```

### Option 2 — Serve locally (recommended for development)
```bash
# Python
python -m http.server 8000

# Node.js (npx)
npx serve .

# Then visit: http://localhost:8000
```

### Option 3 — Deploy to GitHub Pages
1. Push this repo to GitHub (see below)
2. Go to **Settings → Pages**
3. Source: **Deploy from branch → main → / (root)**
4. Your app will be live at `https://yourusername.github.io/studyforge`

---

## 📁 File Structure

```
studyforge/
├── index.html   — App shell, all pages & modals
├── style.css    — All styles, mobile-first (375px iPhone 6s baseline)
├── app.js       — All logic: timer, flashcards, planner, achievements
├── README.md    — This file
├── .gitignore   — Standard ignores
└── LICENSE      — MIT
```

> **No build step. No npm install. No framework. Pure HTML + CSS + JS.**

---

## 📱 Mobile

Designed and tested for **iPhone 6s (375 × 667px)**. Also works on all modern phones and desktops.

- Bottom tab navigation
- Sheet-style modals (slide up from bottom)
- 16px minimum font to prevent iOS auto-zoom
- `user-scalable=no` viewport for native-app feel
- `apple-mobile-web-app-capable` for Add to Home Screen

### Add to Home Screen (iOS Safari)
1. Open the deployed GitHub Pages URL in Safari
2. Tap **Share → Add to Home Screen**
3. StudyForge runs like a native app 🎉

---

## 💾 Data & Privacy

All data is stored **locally in your browser** using `localStorage`. Nothing is sent to any server. Ever.

- Clear browser data = clears app data
- Use **Export → Backup as JSON** regularly to save your progress
- Restore any backup with **Export → Import JSON Backup**

---

## 🛠 Customization

### Add more subjects
In `app.js`, edit the `SUB_COLOR` and `SUB_LABEL` objects:
```js
const SUB_COLOR = {
  html: '#22C55E',
  // add your subject: '#HexColor'
  rust: '#FF6B35',
};

const SUB_LABEL = {
  html: 'HTML',
  // add your subject label
  rust: 'Rust',
};
```
Then add the matching `<option>` in `index.html` selects.

### Change daily goal (progress bar)
In `app.js`, the daily bar fills at 120 minutes = 100%. Change `120` to your target:
```js
Math.min((todMins / 120) * 100, 100) + '%'
//                  ^^^  change this
```

---

## 🏆 All 18 Achievements

| Badge | Name | Requirement |
|---|---|---|
| 🌱 | First Step | Log your first session |
| 📚 | Bookworm | Log 10 sessions |
| 🎓 | Scholar | Log 50 sessions |
| 🔥 | On Fire | 3-day streak |
| ⚡ | Week Warrior | 7-day streak |
| 💎 | Diamond Mind | 30-day streak |
| ⏱️ | Five Hours | Study 5 hours total |
| 🕐 | Night Owl | Study 20 hours total |
| 🏆 | Century Club | Study 100 hours total |
| 🍅 | Pomodoro Start | Complete first focus timer |
| 🚀 | Focus Machine | Complete 10 focus sessions |
| 💰 | First Earning | Log first income |
| 🎯 | Goal Setter | Add first goal |
| ✅ | Goal Getter | Complete a goal |
| 🌈 | Polymath | Study 5 different subjects |
| 🃏 | Card Creator | Create first flashcard deck |
| 🧠 | Card Shark | Add 20 flashcards |
| 📅 | Planner | Schedule first session |

---

## 📜 License

MIT © 2025 — free to use, modify, and share.
