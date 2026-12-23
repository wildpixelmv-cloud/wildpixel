# Wildpixel website

- **Website:** `index.html`
- **Studio, where you change everything:** `/studio/`

## Put it online

**1. Put the files on GitHub**
1. Log in at github.com, click **+ > New repository**, name it `wildpixel`, choose **Public**, and create it.
2. Click **uploading an existing file**.
3. Open this folder in Finder, select everything **inside** it (Command + A), and drag it into the page.
4. Wait for all files to finish, then click **Commit changes**.

**2. Turn the website on.** Use one of these:
- **GitHub Pages:** in the repository, open **Settings > Pages**. Under *Branch* choose `main` and `/ (root)`, then **Save**. After a few minutes the site is at `https://YOURNAME.github.io/wildpixel/`.
- **Cloudflare Pages** (better for a business website): make a free account at cloudflare.com, create a **Pages** project, connect it to this GitHub repository, leave the build command empty, and deploy.

**3. Make your studio key**
1. On GitHub, click your picture, then **Settings > Developer settings > Personal access tokens > Fine-grained tokens > Generate new token**.
2. Repository access: **Only select repositories**, then choose `wildpixel`.
3. Permissions: add **Contents** and set it to **Read and write**.
4. Generate it and save it somewhere safe, like your password app. GitHub shows it only once.

**4. Open the studio.** Add `studio/` to the end of your website address. Log in with `YOURNAME/wildpixel` and your key.

## Good to know

- Nothing changes on the website until you press **Publish**. Then it takes a minute or two.
- Make all your changes, then publish once. GitHub Pages allows about 10 updates an hour.
- Treat the key like a password. If someone sees it, delete it on GitHub and make a new one. When it expires, make a new one.
- Every version is kept on GitHub, so mistakes can be undone.
- Changing the design: colours and layout are in `assets/style.css`, page structure is in `studio/render.js`. After changing `render.js`, publish from the studio to rebuild the pages.
