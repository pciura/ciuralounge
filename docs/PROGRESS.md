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

## Next
- Step 3: recipes.
- Recipe "Make it" mode (Paul 2026-12-09): ingredients and measures on one screen while mixing.

## Open questions
- A traced vector logo would be sharper than the photo cut-out.
