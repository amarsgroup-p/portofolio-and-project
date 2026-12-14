# Amar.dev — Portfolio, Coursework Archive & Marbook Portal

A self-contained, minimalist dark-tech portfolio website built with pure HTML, CSS, and JavaScript. Designed to showcase projects, archive university coursework/assignments, and connect seamlessly to **Marbook**.

## Features
- **Projects Showcase:** Filter by category, search by tech stack/keyword, and inspect project highlights & links.
- **Coursework & Assignments Archive:** Filter by course, semester, or type (`Assignment`, `Lab Project`, `Report`, `Study Notes`), preview attached files (PDF, images, code/text), and download materials.
- **Marbook Portal:** Quick access button to enter **Marbook** (`/` on `server.js`, `../facebook_latihan.html` locally, or your configured public Marbook URL when deployed).
- **Owner Studio (`amar`):** Built-in editor to update profile, projects, coursework, and attach files — plus 1-click **Export `portfolio.json`** for static publishing.

## Publishing Guide

### Option 1: GitHub Pages / Vercel / Netlify (Static Hosting — Free)
1. Update your content locally via **Owner Studio** -> **Publish & Export** -> click **Download `portfolio.json`**.
2. Replace `data/portfolio.json` in this folder with the downloaded file.
3. Push the contents of this folder (`portofolio and project/`) to a GitHub repository.
4. Enable **GitHub Pages** (`Settings -> Pages -> Deploy from branch: main / root`), or import the repository in **Vercel** / **Netlify**.
5. Optional: If your Marbook Node server is hosted separately (e.g. Cloudflare Tunnel, Railway, Render, VPS), set its URL in **Owner Studio -> Profile -> Marbook URL** before exporting `portfolio.json`.

### Option 2: Run with `server.js` (Drive D Storage)
From the parent `Course/` folder, run `start_marbook.bat` or `node server.js`:
- Portfolio: `http://localhost:3000/portofolio/`
- Marbook: `http://localhost:3000/`
