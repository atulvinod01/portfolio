# atulvinod.com

Personal site. Static files, no build step.

- `index.html`: markup and styles
- `main.js`: the page's script
- `vendor/`: GSAP 3.12.5, ScrollTrigger and Lenis 1.1.13, copied from npm so no outside script runs on the page
- `vercel.json`: security headers. The CSP allows scripts from this site only, so inline scripts and CDN scripts are blocked
- The figure behind the hero and project chapters is a 2D canvas particle field (no WebGL), re-forming into a moving figure for each project: the project network, RecoverOps, Vane, AgentDesk, the swing scanner, the risk engine and the Portfolio lab Monte Carlo cloud.
- Cormorant Garamond and Archivo load from Google Fonts.

## Run locally

    python3 -m http.server 8000

Then visit http://localhost:8000.

## Deploy

Hosted on Vercel (project `portfolio`, team CB), domain `atulvinod.com` via Cloudflare DNS. Pushes to `main` deploy to production.

The previous design (three.js portfolio cloud) is kept on the branch `pre-redesign-2026-12-19` (commit 6a9099f).
