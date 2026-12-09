# Progress

## Build order (from the v1 plan)
1. **Skeleton** (design mockups approved first): Docker, Tailscale HTTPS, home-screen icon, lounge theme. ✓ deployed
2. Bar inventory and glassware. ✓
   ← next: step 3
3. Recipes with glass, method, ice, rim, garnish and icons.
4. "Can make now", "one bottle away" and ingredient swaps ("I'm out of this").
5. Drink photos (one per drink, optimized) and the tasting log with two-person ratings.
6. Shopping list, batch scaling, "you might also like", gallery.
7. Backups and JSON export.
8. Load the 15 starter classics, then Paul's favorites.

## Done
- Logo on the home screen (cut out from the canvas photo) and home-screen icon from the logo's glass with the ice ball.
- Step 1 code: Next.js app in the speakeasy look (Cinzel + Source Sans 3, self-hosted), five-tab bottom menu (Make now, Recipes, Gallery, Bar, Shopping) with placeholder screens, web app manifest and icons (rocks glass with ice ball), service worker, SQLite database with the full schema and automatic migrations, `/api/health`, Dockerfile and docker-compose.yml, DEPLOY.md.

## Done (step 2)
- Bar screen: Bottles view grouped by category (tap = have it, Low pill = running low, counts per group), Add a bottle form, Glassware view (12 glasses, tap = owned). Starter list of 39 bottles and 12 glasses is seeded on first start only, all marked "don't have" so Paul and Flendy tick what they own.
- Deployed on linux01: https://linux01.tail4f7d22.ts.net:8443 (see DEPLOY.md).

## Done (step 2b, Paul's request 2026-12-09)
- One photo per bottle and per glass: camera button on each bottle row and glass tile, tap to view full screen, replace or remove. Stored as WebP (1600 / 600 square / 200) in /data/photos, served from /photos/<key>-<size>.webp (cached forever; the key changes with each photo).
- "Add a bottle by photo": Claude (claude-opus-5-5, low effort, structured output) reads the label: brand, the generic name recipes use, category, ABV, and which bar item it is. Matching bottle gets the brand and photo; otherwise it is added as new. "Add a glass by photo" recognises the glass type. Off unless ANTHROPIC_API_KEY is set (Paul chose this over typing or local OCR).
- New columns: ingredients.brand, ingredients.photo, glasses.photo (migration 0001). sharp and @anthropic-ai/sdk are now runtime dependencies.

## Next
- Put an Anthropic API key in linux01's .env (Paul).
- Step 3: recipes.
- Recipe "Make it" mode (Paul 2026-12-09): ingredients and measures on one screen while mixing.

## Open questions
- A traced vector logo would be sharper than the photo cut-out.
