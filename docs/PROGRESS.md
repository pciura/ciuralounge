# Progress

## Build order (from the v1 plan)
1. **Skeleton** (design mockups approved first): Docker, Tailscale HTTPS, home-screen icon, lounge theme. ✓ deployed
2. Bar inventory and glassware. ✓
3. Recipes with glass, method, ice, rim, garnish and icons. ✓ (3a: view; 3b next: add and edit recipes)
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

## Done (2026-12-09 evening, Paul's requests)
- Syrups & juices (Recipes tab → "Syrups & juices"): simple, rich simple, demerara, honey, agave, grenadine, super juice (Brian Tasch's pseudo lime/lemon via Steve the Bartender), saline (BAD BIRDY, 20%). Each scales to ½ / 1 / 2 of our bottle (setting, default 2½ cups = 591 ml) or the recipe as written, in grams/ml plus cups. "We made a batch today" dates it (keeps-until shown) and marks the bar ingredient in stock. Tables preps, prep_items, settings (migration 0002).
- Separate bottles (Paul chose 2026-12-09): table bottles (migration 0003 moved each ingredient's brand/photo into one bottle; ingredients.brand/photo are now unused). An ingredient is in stock while any bottle is left; Low on the row = every bottle low. Scanning a match adds another bottle by default, or replaces the photo of a same-brand bottle.
- Label key: HomeHearth's ANTHROPIC_API_KEY copied into linux01's .env (Paul chose).

## Done (batch expiry, Paul 2026-12-09)
- Each batch shows days left / use-by (made date + keeps days), "Fresh batch due" banner on Home and Bar (expired or ≤2 days), "Used it up" (clears date, marks ingredient out).
- Reminders: private ICS calendar at /calendar/<token>.ics (token in settings.calendar_token), all-day event on the use-by day, alerts 5 pm the evening before and 9 am on the day. Paul chose calendar over push. iOS: subscribe on the phone, turn "Remove Alerts" off.
- TZ env (default America/New_York) for "today".

## Done (step 3a, 2026-12-10)
- The 15 starter classics (src/server/db/recipe-data.ts, seeded once when the recipes table is empty, matched to bar ingredients by name) with steps, garnish, rim, ice, family and the plan's "About this drink" text. recipe_ingredients.note added (migration 0005) for "or rye", "leaves".
- Cocktails list (Recipes tab): search by drink or ingredient, Favorites filter, glass icon or photo, strength pill.
- Recipe card /recipes/<id>: favorite star, Glass/Method/Ice/Rim icon row, strength (ABV after dilution + US standard drinks, src/lib/drink.ts), ×1/×2/×4/×8 and oz/ml (oz/ml remembered per phone), gold check = in the bar, finishing touches, method, About this drink.
- "Make it" /recipes/<id>/make: full-screen, no scroll down to 375×600, prep strip, big tap-to-check measures, one method step at a time, servings, screen kept awake (Wake Lock).

## Done (step 3b, 2026-12-10)
- Add a recipe (/recipes/new, button under the Cocktails list) and Edit (/recipes/<id>/edit, link on each card): icon pickers for glass, method, ice and rim; ingredients with autocomplete from the bar, amounts typed like 1½, 3/4 or 0.75, measure, optional, note, move up/down; ingredients new to the bar get a category and ABV and are added as "don't have". Steps one per line, family, About this drink, notes. Delete with confirm (tasting log goes too). Any recipe, classics included, can be edited.

## Next
- Step 4: can make now, one bottle away, swaps.

## Open questions
- A traced vector logo would be sharper than the photo cut-out.
