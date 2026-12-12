# Progress

## Build order (from the v1 plan)
1. **Skeleton** (design mockups approved first): Docker, Tailscale HTTPS, home-screen icon, lounge theme. ✓ deployed
2. Bar inventory and glassware. ✓
3. Recipes with glass, method, ice, rim, garnish and icons. ✓
4. "Can make now", "one bottle away" and ingredient swaps ("I'm out of this"). ✓
5. Drink photos (one per drink, optimized) and the tasting log with two-person ratings. ✓
6. Shopping list, batch scaling, "you might also like", gallery. ✓ (batch scaling and gallery came earlier)
7. Backups and JSON export. ✓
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

## Done (step 4, 2026-12-10)
- Built-in swaps (src/server/db/swap-data.ts → substitutes table, seeded once by name, both directions with a note). A swap counts only if it's in stock and not already in the drink.
- Make now (home): Ready now, With a swap (links open the card with ?swap=from-to,...), One bottle away grouped by the bottle to get, most drinks unlocked first (src/server/makeable.ts).
- Recipe card: tap any ingredient for a sheet: "I'm out of this" (marks it out; tracked bottles count as finished like in the Bar, photos removed), swaps with "Use it", and drinks ready now (same family first). Swaps show as "With …" with an Original link, and carry into Make it.

## Done (step 5, 2026-12-10)
- Who's mixing (Paul chose: no passwords, Tailscale-only): users Paul and Flendy seeded when empty; first visit on a phone shows a name picker; cookie lounge_who (10 years); avatar top right links to /who to switch.
- Drink photo: one per recipe (kind=drink on /api/bar/photo, keys d<id>-...), square hero on the card, tap for full screen with New photo/remove. Gallery tab: 3-across grid, newest photo first (time read from the key).
- Tasting log: Make it's button is now "Rate it" → /recipes/<id>/rate (stars, who made it, note; swaps prefill the note). Card shows each person's average and every entry with both ratings; "Add/Change my rating" and remove entry.

## Done (step 6, 2026-12-10)
- Shopping tab (src/server/shopping.ts): To buy (out-of-stock ingredients our drinks need; most drinks unlocked first, then not covered by a swap, then most used), Make a batch (ingredients we make ourselves, linking to the house recipe), Running low, Glasses worth getting. Tick = bought: in stock / owned, drops off.
- "You might also like" on each card and "You might like" on Make now from drinks rated 4+ (src/server/suggest.ts): same spirit 3, same family 2, each other shared ingredient 1; makeable first.

## Done (step 7, 2026-12-10)
- JSON export: /api/export ("Our data" on the /who page), versioned (src/server/export.ts); leaves out the calendar link.
- Nightly backups (src/server/backup.ts, started from src/instrumentation.ts): after 3 am household time, SQLite backup API copy + new photos to /data/backups and BACKUP_DIR=/backups (BACKUP_PATH host folder or ciuralounge_backups volume), 14 nights kept; status in settings (backup_at/bytes/error); Back up now; banner on Make now if failed or >2.5 days old. Restore steps in DEPLOY.md.

## Done (mocktails, Paul 2026-12-10)
- Recipes has a Mocktails tab (Cocktails · Mocktails · Syrups). A drink is a mocktail when no line, optional ones included, has alcohol or is a spirit/liqueur/wine/bitters (`isMocktail` in `src/lib/drink.ts`); its badge says "Mocktail" in mint.
- 10 starter mocktails for Paul's kids in `src/server/db/mocktail-data.ts`, added once to existing databases (settings key `mocktails_seeded`); new ingredients go in out of stock.
- Mocktails only suggest mocktails and vice versa; home shows a separate "Mocktails ready" section at the end.

## Done (own swaps, 2026-12-10)
- On a recipe card, tap an ingredient: "Add a swap" (pick any bar ingredient, optional note, "Works both ways") and Edit → Remove (built-in or ours). Server: `addSwap`, `removeSwap`, `swapPickList` in `src/server/makeable.ts`. Swaps apply to every recipe.
- Backups: Paul chose server + Synology NAS (BACKUP_PATH=/mnt/homehearth-backup/ciuralounge on linux01).

## Done (Title Case, Paul 2026-12-10)
- Names of things are in Title Case: ingredients, glasses, syrups/juices, drinks (`titleCase` in `src/lib/title-case.ts`; small words like "in", "de" stay small; capitals typed are never lowered). Existing databases are renamed once on start (settings key `names_titlecased`); new names are title-cased when saved. Page titles, tabs and main buttons too; sentences stay sentence case.
- Ingredient lineups in lists show whole names only (a second name that doesn't fit is dropped, never cut).

## Done (requests, Surprise Me, Last Made; Paul 2026-12-10, picked mockup option A)
- Drink requests: "Request This Drink" on a recipe card (one open request per person; tap again to take back). The other person sees a banner at the top of Make Now with Make It (marks it made, opens Make It mode) and Not Tonight. The asker sees a one-line status on Make Now. A night runs until 5 AM (`barDay`). Table `drink_requests` (migration 0008), `src/server/requests.ts`. In-app only, no phone notifications.
- Surprise Me on Make Now: `/surprise` picks a random cocktail we can make (swaps allowed, no mocktails); the card then offers "Surprise Me Again".
- Last Made: Ready Now rows say "Last made 4 days ago" / "Not made yet"; the card says "Last made … by …" (from the tasting log; `lastMade`, `daysAgo`).

## Done (Buying Guide, Paul 2026-12-10, picked mockup option A quick sheet)
- Shopping rows for spirits, liqueurs, wines and bitters get a "Buying Guide" pill that opens a sheet: top / mid / budget picks (brand, about-price for 750 ml, rating, one-line reason), "Best for You" on the shelf that fits our drinks, and Where It Matters (worked out locally from our recipes).
- Picks come from Claude (only the ingredient name and category are sent), saved in `buying_guides` (migration 0009) and re-asked after 120 days or on Refresh. Off without ANTHROPIC_API_KEY unless a guide is already saved.
- Label pictures: our own bottle photo when its brand matches a pick, else a drawn bottle in the label colour.

## Done (House Rules doorman, Paul 2026-12-10, picked mockup option B)
- The first time the app opens each bar night (until 5 AM) on a phone, a full-screen House Rules sign greets you (open 9 PM to 1 AM, last call 12:45; three drinks a guest; nobody drives home). Come On In closes it; remembered per phone in localStorage. The sign also sits at the bottom of Our Bar (Bottles). Wording in src/components/house-rules.tsx.

## Done (bar photo tap, Paul 2026-12-10)
- Our Bar: tapping a bottle's photo opens it full screen (caption = brand; "All N Bottles" opens the bottles sheet when there are several). Tapping the name keeps the old behaviour (sheet, or in/out when untracked). No photo yet: the camera box still takes one.

## Done (photo from library, Paul 2026-12-10)
- Drink card with no photo: "Take Photo" and "From Photos" buttons (second file input without `capture`, so iPhone offers the photo library). Full-screen viewer (drinks, bottles, glasses) now has Photos + Camera to replace; caption sits above the buttons.

## Done (move and crop drink photos, Paul 2026-12-10)
- New drink photo (camera or library): a Move and Zoom screen (drag, pinch, slider) picks the square; it's sent as fractions (`crop`) and the server cuts `sq`/`th` from it. `full` keeps the whole picture, so "Adjust" on the recipe photo re-crops any time (`recrop=1`, new key with the same time stamp). The chosen crop is kept in `/data/photos/<key>-crop.json` so Adjust starts where it was left. No database change.

## Done (three-drink hard stop + tip line, Paul 2026-12-10)
- New table `rounds` (drizzle/0010_rounds.sql): one row per cocktail had by a person, per bar night (until 5 AM). Mocktails never count.
- Counted when: you open Make It for a cocktail (re-opening the same drink within 30 min counts once), or someone makes your request (counts for the one who asked; Make It from the banner opens with ?req=1 so it isn't counted twice).
- After three: Request This Drink (cocktails) is refused and replaced by the "That's Three Tonight" card; Make It shows the card instead of the mixing screen; a request banner for someone at three shows "Three Tonight" instead of Make It; Make Now shows the card; Surprise Me picks a mocktail. Logging/rating is never blocked.
- Request confirmation on the recipe card adds "Don't forget to tip the bartender."

## Done (guests + who it's for, Paul 2026-12-10, picked mockups C + B)
- `rounds.drinker` (migration 0011): "u<id>" or "g1".."g5"; person_id is whose phone poured it (older rows: drinker = person_id).
- Make It (cocktails) has a "Who's It For?" row: Paul, Flendy, Guest 1-5 with tonight's dots. Opening it counts the drink for the default (whoever this phone last poured for tonight; first of the night = the other one of us); tapping another circle moves it. Anyone at three is faded. From a request (?req=u<id>) it's locked to the asker.
- Make Now shows "Tonight's Tab" (us two always, guests after their first drink).

## Done (request stays open until served, Paul 2026-12-11)
- The request banner's Make It now just opens Make It (?req=<request id>); the request stays open (banner stays) if you leave and come back. Make It shows "Serve It" instead of "Rate It": that marks the request made, counts it for the asker, and goes back to Make Now. The asker's note reads "Paul served your X. Cheers!"
- Syrup bottle size stays 2½ cups (Paul checked: 4½ was a mistake).

## Done (recipe source, Paul 2026-12-11)
- Recipes have "Where It's From": type Video / Book / Website / Person (`source_type`), a name (`source`), and for Video/Website a pasted link (`source_url`, http/https only; "youtu.be/x" gets https://). Migration 0012. Edit form: in the About This Drink card. Recipe card: a line under the strength ("Video by Anders Erickson", tappable when there's a link).

## Done (Our Story, Paul 2026-12-11)
- Our Bar has a third tab, Story (`/bar?view=story`): swipeable photos at the top (`story_photos` table, stage progress/finished, photo kind "s", max 24, add several at once), then the story, a line about Paul, the fun fact and a P.S.
- Text is editable in the app (Edit Story); stored in settings `story_body`, `story_about`, `story_fact`, `story_ps`, defaults in `src/server/story.ts`. Links are written `[words](http://address)` (only http/https become links); "DJ by night" links to http://djpaul.local.
- Paul's 3 video links moved from recipe notes into Where It's From (Video) on the server.

## Done (saline tip, Paul 2026-12-11)
- Make It shows "Tip: a few drops of saline would help here." on citrus, sour and tiki drinks (`salineHelps` in `src/lib/drink.ts`), not when the rim is salt or the recipe already uses saline. Computed, so new recipes get it automatically.

## Done (garnish guides, Paul 2026-12-11, picked the "show the cut" style)
- Every recipe whose garnish we recognise gets a looping how-to-cut drawing in three steps: on the recipe card (How to Garnish) and from Make It (Show Me on the Garnish line, opens a sheet).
- `src/lib/garnish.ts` maps garnish text to guides (twist, wheel, wedge, slice, dried wheel, cherry, mint, coffee beans, pineapple, strawberry, bitters, grated spice, lime shell; fruit colour from the text). Several garnishes get chips. Drawings in `src/components/garnish-art.ts`, moves are `gg-*` keyframes in globals.css. Computed, so new recipes get them automatically.

## Done (11 video recipes, Paul 2026-12-11, "Add all 11")
- Anders Erickson: Right Hand, Caipirinha, Queen's Park Swizzle, Oaxaca Old Fashioned, El Presidente, Zombie. Steve the Bartender: Enzoni, Sidecar, Spiced Rum Flip, Jungle Bird, Penicillin. Each with video source, notes and tips, history, garnish, glass, ice, rim.
- `src/server/db/video-recipes.ts`, added once on start to an existing bar (`video_recipes_seeded`); a brand-new install skips them. Also two house syrups (Cinnamon, Honey-Ginger) and 15 swaps for the new ingredients. New spirits get real ABVs.
- Garnish pick guide now also covers grapes, cranberries, berries and olives.

## Next
- Taste dots (Paul 2026-12-10): sweet/sour/bitter/... colored dots on lists and chips on the card, filters; mockup first.
- Step 8: Paul's favorite recipes.

## Open questions
- A traced vector logo would be sharper than the photo cut-out.

## Bartender vs Guest roles + drink counter (2026-12-11)
- `users.role` ("bartender" | "guest", migration 0014 sets Paul to bartender). Settings on Who's Mixing ("Behind the Bar").
- Bartender view: no Tonight's Tab, no Request This Drink, no last-call card, and no three-drink limit (rounds.ts `unlimited`). Request banner, Make It, Serve It and bar editing stay.
- "See as Guest" switch (cookie `lounge_view=guest`) for a bartender's phone; home shows "Seeing it as a guest · Switch Back".
- Tonight's Tab hides the bartender unless they had a drink. Recipes page: "N Drinks in Our Library" plus counts on each tab.
- Safety copy: /data/cocktails-before-roles.db.

## Fill It In + Inspire Me (2026-12-11, Paul: "Build both")
- `src/server/web-lookup.ts`: Claude (claude-opus-5-5) with `web_search_20260318` writes notes (handles pause_turn), then a second call with structured output tidies them into our recipe shape; `cleanDrink` checks everything and marks In Bar / Need It; sources = cited pages, one per site, short names.
- Own key `ANTHROPIC_WEB_API_KEY` (spend limit), separate from the label reader's key. Off = "not set up yet" on the button and page.
- Fill It In: button beside Name on New/Edit Recipe, result card, Use This Recipe fills the form (source = Website + link).
- Inspire Me: /recipes/inspire (button beside Add a Recipe). Text + chips (Only What We Have, Twist on a Favorite, In Season, Use Up a Bottle). Three ideas, skipping drinks we have; Save to Recipes or Make It (saves first). Missing bottles land on Shopping via the saved recipe.
- Tests mock the SDK (test/web-lookup.test.ts). Safety copy: /data/cocktails-before-web-lookup.db.
- 2026-12-11 (Paul: "yes do that"): Bartender-only Web Lookup Key box on Who's Mixing. Key checked (models.list), stored in /data/secrets/web-api-key (600), outside DB/backups/export; client re-made when the key changes, so no restart. Status shows last 4 only; Replace / Remove. Safety copy: /data/cocktails-before-web-key.db.

## Sideways scroll fix + Mark as Made (2026-12-11)
- Cause: iPhone zooms the page when you tap a text box under 16 px and stays zoomed. The new Web Lookup Key box (15 px) and the Syrups bottle-size picker (15 px) did it. No page was actually wider than the screen (crawled every page at 375/390). Fix: both 16 px; `html, body { overflow-x: clip }`; test/no-zoom.test.ts fails on any input/textarea/select under 16 px.
- Make It footer: servings + gold "Mark as Made" (logs a tasting for me today = Last Made + tasting log, then opens the recipe at the new entry with optional stars, "Skip"). Rate It button removed from Make It (stars now come after). Serve It (requests) unchanged but now also logs a tasting. Rounds/3-drink counting unchanged (still on opening Make It, or on Serve It for requests).
- Safety copy: /data/cocktails-before-mark-made.db.

## Our Story: arrange and frame photos (2026-12-11, Paul)
- story_photos gets sort_order + framing (migration 0015; existing order kept: workshop first, then finished). New photos go last.
- Bartender only (bartenderView; server actions check the role): "Arrange and Frame" under the carousel opens a sheet with up/down arrows and a Frame button per photo. Frame = PhotoCrop in the carousel's 16:9 shape (PhotoCrop now takes `aspect`), or "Show the Whole Photo" (contained, blurred fill behind, good for portrait shots).
- The photo file is never changed: framing is stored as fractions and applied with CSS (StoryImage), so it can be redone any time; the full-screen viewer still shows the whole original.
- Safety copy: /data/cocktails-before-story-arrange.db.

## Swipe between photos (2026-12-11, Paul)
- PhotoViewer takes onPrev/onNext: swipe left/right (pointer events, touch-pan-y, photo follows the finger), arrow keys; a tap still closes. Gallery shows "Name · 2 of 12" and wraps around; Our Story's viewer swipes too. Safety copy: /data/cocktails-before-gallery-swipe.db.

## Set the Mood: Sonos music + WLED lights (2026-12-11, Paul "Build it", mockups Music A/B/C)
- src/server/mood.ts talks to the devices directly on the home network (linux01 is on the same network; the container reaches LAN addresses through Docker's normal outbound NAT). No new packages, no accounts, no cloud.
  - Sonos: UPnP SOAP on port 1400 (AVTransport, RenderingControl, ContentDirectory). Favorites = "My Sonos" (Browse FV:2). Playlists/albums go through the queue (RemoveAll, AddURIToQueue, x-rincon-queue:RINCON_…#0, Play); radio plays direct. Album art paths on the speaker are fetched by /api/mood/art (only /getaa and /img paths on our Sonos).
  - WLED: /json/state, /json/eff. (Presets-based looks replaced 2026-12-11, see below.)
- Addresses: settings key "mood" ({sonos, lights:[{name,host}]}), default lights Bar, DJ Booth, DJ Sign, DJ Verticals with no address. Bartender-only "Sound and Lights" card on Who's Mixing: Save and Check (check/X per device). Only IPv4 or local names (+port) accepted.
- UI (src/components/mood.tsx): music note next to the avatar (top-left on Make Now, where the logo is), only once something has an address. Opens the slide-in "Set the Mood" panel (Music / Lights tabs, swipe right or tap outside to close). Now-playing pill under the Make Now title while music plays or is paused. Both Paul and Flendy can use it (one Sonos room).
- /api/mood GET ?part=music|favorites|lights, POST {do: play|pause|next|previous|volume|favorite|light|brightness|look}. Needs a "who" cookie.
- Tests: test/mood.test.ts against test/fake-mood.ts (a pretend Sonos + 4 WLED controllers; `node --experimental-strip-types test/fake-mood.ts` runs it for screenshots).
- Paul to do: fill in the Sonos and the 4 WLED addresses; add Apple Music playlists to My Sonos in the Sonos app; save WLED presets (looks) with the same name on each controller. Fixed addresses (DHCP reservations) recommended.
- 2026-12-12 (Paul): the Music panel lists only our own lists, named "TCCL - PL" + a number (spacing/case/dash loose: TCCL-PL1, tccl - pl 2). Sonos playlists (Browse SQ:, played via the queue with the savedqueues file URI) first in number order, then My Sonos favorites with that name; duplicates by name dropped. Everything else in the Sonos is hidden. Heading "Our Playlists".
- 2026-12-12 (Paul): the name only has to START with "TCCL - PL" + a number; anything after it is fine and shown in full ("TCCL - PL1 Easy", "TCCL PL4 Panto Xmas"). Still sorted by the number.
- 2026-12-12 (Paul): volume/brightness easier: dragging a slider no longer swipes the panel closed (data-noswipe), bigger slider (44 px tall, 30 px knob, touch-action none), and the speaker/sun icons are tap buttons (volume ±5, brightness ±25).

## Lights in zones: DJ Booth and DJ Verticals, colors + music effects (2026-12-11, Paul)
- Paul wants the DJ Verticals (volume-meter lights) kept separate from the mood lights, and to control the DJ Booth and DJ Verticals on their own, with solid colors and ~3 music effects whose color can change.
- Zones come from WLED's own sync settings (/json/state udpn): a light listening on a group another light sends on follows it. Real setup: DJ Booth sends group 2, Bar + DJ Sign receive group 2, DJ Verticals only group 1 (nobody sends) → two cards: "DJ Booth · With Bar and DJ Sign" and "DJ Verticals · On its own". The app only talks to a zone's leader; WLED sync carries changes to the followers. Change sync in WLED and the app follows.
- Each card: on/off, brightness, effect (Solid, Gravimeter, Noisemeter, Ripple Peak — Paul's own preset picks; ids looked up by name from /json/eff) and 10 colors (Warm White, Candlelight, Gold, Red, Pink, Purple, Blue, Teal, Green, + Rainbow for music effects only). Colors are RGBW (strips are SK6812 RGBW, manual white). Music effects use palette 2 "* Color 1" (or 11 Rainbow); changing effect sends fxdef:true. Checked on the real DJ Verticals: palette and color stick, then restored.
- WLED presets are no longer used by the app (removed applyLook / preset cache / all-lights switch).
- Bar: its own mic reads "quiet" (likely none attached), so it gets sound from the Booth over WLED AudioReactive UDP Sound Sync (Booth send, Bar receive, port 11988; set 2026-12-11 in WLED, not by the app).
- Checks run in Docker (no node on the host): `docker build --target deps -t ciuralounge-check .`, then run `pnpm check` in it on a copy of the repo with node_modules from /src. Screenshot: dev server in that image with test/fake-mood.ts, Playwright from mcr.microsoft.com/playwright image + playwright-core@1.56.1; use http://localhost (127.0.0.1 is blocked by Next dev), dismiss House Rules ("Come On In").

## Drinks count on Mark as Made (2026-12-12, Paul)
- Opening Make It no longer counts a round (Paul's afternoon test runs had used up Flendy's three; those 3 rounds were removed, safety copy /data/cocktails-before-remove-test-rounds.db).
- "Who's It For?" only picks (pickDrinker checks the limit, writes nothing); the pick is sent with Mark as Made (DRINKER_EVENT from who-for.tsx to MarkMade), and markMadeForm adds the round, then logs the tasting. Cocktail with nobody picked: "Tap who it's for first." Mocktails free as before. Requests still count on Serve It.
- Same drink for the same person within 2 minutes = one drink (double tap); was 30 minutes for re-opening Make It.
