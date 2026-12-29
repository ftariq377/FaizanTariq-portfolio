# Faizan Tariq portfolio: The Floor

A scale model of an operations floor. One ticket travels the line, and each station is a problem that was solved.
Every object is a real number: 320 and 208 tickets, 19 payroll clocks, 20 lamps at 5% each, and 42 restaurants.

Plain HTML, CSS and JavaScript, hosted from GitHub on Cloudflare. Nothing to build when you change text.

| To change | Edit |
|---|---|
| Words and numbers on the page | `index.html` |
| The "Hire me for" answers and overview labels | `main.js` |
| Colours and layout | `styles.css` |
| The 3D model | `src/floor.js`, then run `build.sh` to make `floor.js` |
| The CV | Replace `Faizan-Tariq-CV.pdf`, `cv-page-1.jpg` and `cv-page-2.jpg` together |

If a number changes, change it in `index.html`, `main.js` and `src/floor.js`, so the page and the model still agree.

`.assetsignore` keeps the README, source and git files off the public site. `_headers` sets security and caching.

Uses [Three.js](https://threejs.org) 0.188.0 (MIT, licence in `src/`) and the Barlow typeface (SIL Open Font License, in `fonts/`), both served from this site.
