# Plate Smash — Stress Relief Game

A calm, satisfying stress relief game where you throw and smash plates against kitchen walls. Built with vanilla HTML, CSS, and JavaScript using the Canvas API and Web Audio API.

🔗 **Live Demo:** [plate-smash-p0nt42jzv-arbinitas-projects.vercel.app]

---

## What It Does

Sometimes you just need to break something. Plate Smash gives you that release — safely, on screen. Drag any plate, aim at a wall or anywhere, and let go. It shatters with a sharp ceramic crack sound and leaves cracks on the wall. Your stress bar drains slowly across ~20–30 satisfying smashes, giving you time to actually decompress before the calm screen appears.

---

## Features

- Drag and throw plates at any wall — left, right, top, or floor
- Sharp ceramic crack sound generated with Web Audio API
- Crack marks appear on the wall at the impact point and slowly fade
- Plates spin while flying through the air
- Shards scatter and bounce off the floor
- Stress bar drains gradually — designed to take ~20–30 smashes for a full, satisfying release
- Calming word appears on every break — "let go", "breathe", "release", "there it is"
- Calm screen appears when all stress is gone
- 7 plates on screen at all times — always something to throw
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
3. Aim toward any wall and release
4. Watch it smash and hear the crack
5. Keep going until the stress bar hits zero — it takes a while, and that's the point

---

## Project Structure