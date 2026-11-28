# Boundary — 3D Cricket Stadium Designer

An interactive front-end HCI project prototype built with HTML, CSS, JavaScript and Three.js.

## Run the project
Three.js is loaded as an ES module, so use a local web server rather than opening `index.html` directly.

**VS Code Live Server**
1. Open this folder in VS Code.
2. Install the Live Server extension.
3. Right-click `index.html` → **Open with Live Server**.

**Python**
```bash
python -m http.server 5500
```
Then open `http://localhost:5500`.

## Implemented features
- Interactive 3D cricket ground, pitch, boundary and seating bowl
- Add/remove controls for stands, floodlights, scoreboard, audience and a moving cricket ball
- Three stadium templates: Classic Oval, Modern Arena and International Bowl
- Ground and seat color customization
- Day/night lighting mode
- Stadium name and capacity settings
- Orbit, zoom, pan, top, side and home camera controls
- Optional grid and moving-ball animation
- Save design to browser LocalStorage and reset to defaults
- Separate editor and 3D preview views

## Suggested teacher demonstration
1. Start a new design and select a stadium template.
2. Remove and re-add the seating stands, floodlights and scoreboard.
3. Add the audience and moving ball.
4. Change ground and seating colors; adjust capacity.
5. Switch to night mode and rotate/zoom the 3D scene.
6. Save the design, refresh the page, and verify that saved settings return.

## CLO-4 usability evaluation
Ask 5–10 classmates to complete the same tasks. Record task completion, time, errors, and a 1–5 ease-of-use rating. Include actual participant feedback and observations in your report; do not invent test results.

## Notes
- An internet connection is needed for Three.js and Google Fonts CDN resources.
- Saved projects are stored locally in the same browser using LocalStorage; there is no cloud account or CAD export.
- Audience figures are lightweight placeholder models, not detailed animated human characters.
