# Pac-Man BNB (Static Game)

A tiny HTML5 canvas game: Pac-Man eats BNB coins.

## Local dev
Open `index.html` directly in a browser or run a static server (optional):

```bash
npx serve .
```

## Deploy on Render (Static Site)

**Option A – Click-ops**
1. Push this repo to GitHub.
2. On Render: **New → Static Site**.
3. Choose this repo.
4. Settings:
   - **Build Command:** (leave empty)
   - **Publish Directory:** `.`
5. Click **Create Static Site**.

**Option B – render.yaml**
1. On Render: **New → Blueprint → from repo**.
2. Select this repo. Render will detect `render.yaml` and create a Static Site with correct settings.

After deploy, you’ll get a URL like `https://pacman-bnb.onrender.com`. Add a custom domain under **Settings → Custom Domains**.
