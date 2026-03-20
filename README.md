# Plate Smash — Stress Relief Game

A calm, satisfying stress relief game where you throw and smash plates against kitchen walls. Built with vanilla HTML, CSS, and JavaScript using the Canvas API and Web Audio API.

🔗 **Live Demo:** [your-link-here.vercel.app](#) ← update after deploying

---

## What It Does

Sometimes you just need to break something. Plate Smash gives you that release — safely, on screen. Drag any plate, aim at a wall, and let go. It shatters with a sharp ceramic crack sound and leaves cracks on the wall. Your stress bar drains with every smash until you feel calm.

---

## Features

- Drag and throw plates at any wall — left, right, top, or floor
- Sharp ceramic crack sound generated with Web Audio API
- Crack marks appear on the wall at the impact point
- Plates spin while flying through the air
- Shards scatter and bounce off the floor
- Stress bar drains with each smash
- Calming word appears on every break — *"let go", "breathe", "release"*
- Calm screen appears when all stress is gone
- Fully responsive — works on desktop and mobile
- No libraries, no frameworks, no cost — runs in any browser

---

## Tech Stack

| Technology | Purpose |
|---|---|
| HTML5 Canvas API | Game rendering — plates, shards, kitchen background |
| Web Audio API | Ceramic crack sound — noise burst + oscillator tones |
| Vanilla JavaScript | Game loop, physics, input handling |
| CSS | Layout, HUD styling, responsive design |

> No npm, no dependencies, no frameworks. Opens directly in the browser.

---

## How to Run

No installation needed.

1. Clone the repository
2. Open `index.html` in your browser

```bash
git clone https://github.com/YOUR_USERNAME/plate-smash.git
cd plate-smash
open index.html
```

---

## How to Play

1. You will see plates sitting on the kitchen counter
2. Click and drag any plate
3. Aim toward any wall and release — the direction and speed you drag determines the throw
4. Watch it smash and hear the crack
5. Keep going until the stress bar hits zero

---

## Project Structure

```
plate-smash/
├── index.html    — game layout and structure
├── style.css     — visual styling and responsive layout
├── script.js     — all game logic, physics, audio, and input
└── README.md
```

---

## Code Highlights

**Physics** — each plate has velocity, gravity, and spin. Shards scatter on impact with individual trajectories and bounce off the floor once.

**Sound** — the crack is synthesized entirely in the browser using Web Audio API. A noise buffer creates the impact, and three sine oscillators create the ceramic ring that follows.

**Crack marks** — each smash generates 5–10 radiating crack lines from the impact point. They slowly fade over time.

**No external dependencies** — Canvas API and Web Audio API are built into every modern browser. Zero cost, zero setup.

---

## Deployment

Deploy free on [Vercel](https://vercel.com):

1. Push this repo to GitHub
2. Go to vercel.com → Import project → Select this repo
3. Click Deploy
4. You get a live link in under 1 minute

---

## Author

**Arbinita Longjam**
Frontend Developer
National Taipei University of Technology (Taipei Tech)

---

## Why I Built This

Stress relief apps usually tell you to breathe or meditate. But sometimes the urge is physical — you want to *throw* something. This project explores that feeling through a safe, satisfying game mechanic. The calm kitchen setting and the slow stress bar drain are intentional — the goal is release, not aggression.
