# Deploying on linux01

The app runs as one Docker container (`ciuralounge-app`) next to the other apps on the server. It only listens on `127.0.0.1`, and phones reach it through Tailscale over HTTPS.

## First time

1. **Pick a free port.** HomeHearth uses 3100 and Dockhand 3000. Check what's taken:
   ```bash
   docker ps --format '{{.Names}}\t{{.Ports}}'
   ss -tlnp | grep 127.0.0.1
   ```
   The default is 3200. Use another if it's taken.

2. **Get the code** (anywhere you like, for example your home folder):
   ```bash
   git clone https://github.com/pciura/ciuralounge.git ~/ciuralounge
   cd ~/ciuralounge
   cp .env.example .env
   nano .env        # set APP_PORT if 3200 is taken, and APP_URL (step 4)
   ```

3. **Build and start it:**
   ```bash
   docker compose up -d --build
   docker compose ps            # wait until it says "healthy"
   curl -s http://127.0.0.1:3200/api/health    # {"ok":true}
   ```

4. **Put it on the tailnet with HTTPS.** HomeHearth already uses the normal HTTPS port, so the lounge gets its own port, 8443:
   ```bash
   sudo tailscale serve --bg --https=8443 http://127.0.0.1:3200
   tailscale serve status
   ```
   The address is `https://linux01.<your-tailnet>.ts.net:8443`. Put it in `.env` as `APP_URL`, then `docker compose up -d` again.

5. **On the iPhone** (Tailscale on): open that address in Firefox, tap Share, then **Add to Home Screen**. The label under the icon is "Cocktail Lounge". Do the same on Flendy's phone.

## Updating

```bash
cd ~/ciuralounge
git pull
docker compose up -d --build
```

The database and photos live in the Docker volume `ciuralounge_data` and survive updates.

## Reading labels from photos (optional)

"Add a bottle by photo" can have Claude read the label (brand, type, strength) and "Add a glass by photo" can recognise the glass. Only the photo and the list of bar item names are sent to Anthropic; nothing about anyone. It costs about a cent per photo.

1. Create an API key at console.anthropic.com (or reuse an existing one).
2. Add it to `.env` in this folder: `ANTHROPIC_API_KEY=sk-ant-...`
3. `docker compose up -d` to restart with the key.

Without a key everything still works; you just type the details yourself.

### Web lookup: Fill It In and Inspire Me (optional, its own key)

"Fill It In" on the recipe form looks a drink up on the web (spec, glass, ice, garnish, history, sources). "Inspire Me" (Recipes tab) finds new recipe ideas matched to our bar. Both use Claude with web search, on **their own key** so it can have its own spend limit. Sent: the drink name or the description typed, plus our ingredient and glass names; nothing about anyone. Roughly a few cents per lookup.

1. In the Claude Console, create a new API key (e.g. "Cocktail Lounge web lookup") and set a monthly spend limit for it.
2. On the server, edit `.env` in this folder (`nano ~/ciuralounge/.env`) and add a line: `ANTHROPIC_WEB_API_KEY=sk-ant-...`
3. `docker compose up -d` to restart with the key.

Without it, the Fill It In button and the Inspire Me page say "not set up yet".

Easier: the bartender can paste the key in the app, on Who's Mixing under **Web Lookup Key**. It's checked with Anthropic, then saved to `/data/secrets/web-api-key` (mode 600; not in the database, backups or the export) and used right away, no restart. Only the last four characters are ever shown. A key pasted in the app wins over the one in `.env`; "Remove the key" deletes the file.

## Safety

Only run `docker compose` commands **from this folder**. Never run `docker system prune` or `docker compose down` anywhere else: other apps on this server must not be touched.

Backups (nightly copy of the database and photos) arrive in build step 7.

## Backups

The app backs itself up once a night after 3 am (household time), and right away the first time it starts.
Each backup is a consistent copy of the database (SQLite's own backup, safe while the app runs) plus any new photos:

- `/data/backups/` inside the `ciuralounge_data` volume, for quick restores (same disk as the app).
- `/backups/` in the container, a second place: the host folder in `BACKUP_PATH` (in `.env`, e.g. a folder on the NAS share,
  writable by uid 1000), or the `ciuralounge_backups` Docker volume if that's empty.

Each place keeps the last 14 nights as `cocktails-YYYY-MM-DD.db` and a `photos/` folder (photo files never change, so
only new ones are copied). The app's avatar menu (top right, then "Our data") shows the last backup time and size, and has
**Back up now** and **Download everything (JSON)**. If a backup fails, Make now shows a banner and the server log says why.

### Restore (tested)

1. Pick the copy, e.g. `cocktails-2026-12-09.db`, from either place.
2. Stop only this app: `cd ~/ciuralounge && docker compose stop app`
3. Copy it in place of the live database, and the photos back (only missing ones are added):
   ```sh
   docker run --rm -v ciuralounge_data:/data -v /PATH/TO/BACKUPS:/b alpine sh -c \
     'cp /data/cocktails.db /data/cocktails-before-restore.db; rm -f /data/cocktails.db-wal /data/cocktails.db-shm; \
      cp /b/cocktails-2026-12-09.db /data/cocktails.db; mkdir -p /data/photos; cp -n /b/photos/* /data/photos/; \
      chown -R 1000:1000 /data'
   ```
   For the copy inside the data volume itself, use `/data/backups` instead of `/b` (and skip the second `-v`).
4. Start it again: `docker compose up -d app`, then open the app and check a few recipes.
