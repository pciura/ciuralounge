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

## Safety

Only run `docker compose` commands **from this folder**. Never run `docker system prune` or `docker compose down` anywhere else: other apps on this server must not be touched.

Backups (nightly copy of the database and photos) arrive in build step 7.
