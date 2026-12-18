# Geert Wesemael - IBM Integration Specialist Blog

A modern, developer-centric static blog hosted on **GitHub Pages**, focused on IBM Integration middleware (webMethods, API Connect, IBM MQ, App Connect Enterprise, Event Streams / Kafka, DataPower, CP4I) and containerization blueprints.

---

## 💻 Running & Editing the Blog Locally

You can run the blog locally with instant live reload so that whenever you edit or save any Markdown, HTML, or CSS file, your browser refreshes automatically without needing to commit or push to GitHub.

### Option 1: Docker (Recommended — No Ruby or Gems required)

From the `website/` directory, run:

```bash
cd /Users/geertwesemael/EWP_Repos/website
docker compose up
```

Open **`http://localhost:4000`** in your browser. Any changes you make will live-reload immediately.

To stop the local server: press `Ctrl + C` or run `docker compose down`.

---

### Option 2: Native Ruby & Bundler

If you have Ruby installed on your Mac:

```bash
cd /Users/geertwesemael/EWP_Repos/website
bundle install
bundle exec jekyll serve --livereload
```

Open **`http://localhost:4000`** in your browser.

---

## 🚀 Publishing to GitHub Pages

To publish this website on GitHub Pages at `https://geertwesemael.github.io`:

### 1. Create the GitHub Repository
1. Log in to [GitHub](https://github.com/GeertWesemael).
2. Create a new public repository named:
   ```text
   GeertWesemael.github.io
   ```
   *(Naming the repository `<your-username>.github.io` automatically makes it your user site).*

### 2. Initialize and Push from `/website`
In your terminal, navigate to this `website/` directory and push the files:

```bash
cd /Users/geertwesemael/EWP_Repos/website

# Initialize git repository
git init
git checkout -b main

# Add files and commit
git add .
git commit -m "feat: initial release of IBM Integration blog"

# Add remote and push
git remote add origin https://github.com/GeertWesemael/GeertWesemael.github.io.git
git push -u origin main
```

### 3. Verify GitHub Pages Settings
1. Go to your repository on GitHub: `https://github.com/GeertWesemael/GeertWesemael.github.io`.
2. Click **Settings** > **Pages** (under Code and automation).
3. Under **Build and deployment**:
   * **Source**: `Deploy from a branch`
   * **Branch**: `main` / `/ (root)`
4. Click **Save**. Within 1–2 minutes, your blog will be live at `https://geertwesemael.github.io`.

---

## ✍️ Authoring New Articles

To add a new blog post:
1. Create a new Markdown file in `_posts/` with the filename format:
   ```text
   YYYY-MM-DD-your-article-slug.md
   ```
2. Include the standard front matter:
   ```markdown
   ---
   layout: post
   title: "Your Article Title"
   date: 2026-12-15 10:00:00 +0100
   categories: [API Connect, Containers & DevOps]
   tags: [apic, gateway, docker, security, hybrid]
   summary: "A short 1-2 sentence preview summary for search and feed cards."
   ---

   Your markdown content here...
   ```
3. Commit and push to `main`. GitHub Pages builds and publishes your new article automatically.

---

## 📊 Free Privacy-Friendly Analytics (Cloudflare)

To enable Cloudflare Web Analytics (100% free, zero cookies, zero GDPR banners):
1. Create a free account at [Cloudflare](https://dash.cloudflare.com/) and go to **Web Analytics**.
2. Add your site `geertwesemael.github.io`.
3. Copy your JS snippet token.
4. Open `_config.yml` and paste your token:
   ```yaml
   cloudflare_analytics_token: "your-cloudflare-token-here"
   ```
5. Commit and push.

---

## 📁 Repository Structure

```
website/
├── _config.yml                 # Site settings, author metadata & analytics token
├── _layouts/
│   ├── default.html            # Main site wrapper with dark theme & header/footer
│   ├── page.html               # Supporting pages (About, Contact)
│   └── post.html               # Article layout (tags, code styling, author bio, CTA)
├── _includes/
│   ├── header.html             # Sticky glassmorphic navbar
│   ├── footer.html             # Footer with copyright and links
│   ├── author-card.html        # Author bio box
│   ├── cta-contact.html        # Discussion & feedback callout
│   └── analytics.html          # Cloudflare Web Analytics script
├── _posts/
│   └── 2026-12-11-running-webmethods-is-trading-networks-docker.md
├── assets/
│   ├── css/
│   │   └── main.css            # Developer dark theme & code syntax styles
│   └── js/
│       ├── clipboard.js        # Copy-to-clipboard for code blocks
│       └── tag-filter.js       # Client-side instant tag filtering
├── tags.html                   # Dynamic tag cloud & topic index (/tags/)
├── about.md                    # Unified About & Connect page (/about/)
└── index.html                  # Homepage with articles list
```
