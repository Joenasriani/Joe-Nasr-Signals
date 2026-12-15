# Portrait interludes – newwebsite only

15 December 2026, Asia/Beirut. User-approved first design pass: two photographic moments, preview only, no merge to main.

- Creative practice: full-width working photo between Credentials and Ventures. Existing S24 monochrome export, 1024 × 683. The photo transitions from the dark credentials section and into the paper ventures section; this photographic pause deliberately shares the dark foundation with Credentials.
- About: existing S23 expressive workshop portrait, 552 × 541, beside the original biography. The image is contained without scaling so its existing raised-hand framing is preserved.
- Reuse the hero palette (charcoal, paper, yellow), with two different compositions. Original hero markup/art and the training collection are unchanged; no image binaries are modified.
- Desktop pointer devices above 900 px: limited scroll translation on visible photographs only. One requestAnimationFrame per update, no continuous loop. About motion is capped at 10 px; the working strip at 14 px.
- Mobile, coarse pointers, reduced motion, hidden documents and unsupported IntersectionObserver: static presentation. Text and controls stay in place. Mobile S24 shows the whole image.
- Original About facts, links, native disclosure, Tools link and legacy anchor IDs remain intact.

## Verification

`python scripts/test_homepage_consolidation.py` checks the prior consolidation's content/link/metadata preservation.

`CHROMIUM_EXECUTABLE=/path/to/chromium python scripts/test_portrait_interludes.py` runs source-backed browser checks at 1440, 1550, 768, 390 and 360 px: loaded photographs, overflow, disclosure/keyboard/deep links, dynamic reduced motion and parallax. Set SCREENSHOT_DIR to an existing directory for screenshots. Requires Python Playwright.

The protected Vercel preview deployment and local browser validation are separate verification stages. Local browser checks do not establish authenticated preview rendering.
