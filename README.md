# atulvinod.com

Personal site. One static HTML file, no build step.

- `index.html`: markup, styles and script in one file
- The figure behind the hero and project chapters is a 2D canvas particle field (no WebGL), re-forming into a moving figure for each project: the project network, RecoverOps, Vane, AgentDesk, the swing scanner, the risk engine and the Portfolio lab Monte Carlo cloud.
- Libraries load from CDNs: GSAP + ScrollTrigger (cdnjs), Lenis (jsdelivr), Cormorant Garamond and Archivo from Google Fonts. The page works without them; only the type motion and smooth scroll are lost.

## Run locally

    python3 -m http.server 8000

Then visit http://localhost:8000.

## Deploy

Hosted on Vercel (project `portfolio`, team CB), domain `atulvinod.com` via Cloudflare DNS. Pushes to `main` deploy to production.

The previous design (three.js portfolio cloud) is kept on the branch `pre-redesign-2026-12-19` (commit 6a9099f).
