# Resume Builder

A self-hosted résumé builder derived from the MyCV.world project. It includes a résumé editor, templates, account authentication, public and private sharing, and PDF and DOCX exports.

## How MyCV.world started

I started working on MyCV.world in April 2026.

As a recent graduate, I picked up web development again through freeCodeCamp and set out to build my first portfolio. Do I really have to edit the site every time I add a project? I wanted an easier way to update it, and along the way I realized what I really wanted was a CV I could edit. Then I thought, why keep it to myself? That's how MyCV.world became a free résumé builder anyone could use.

I wanted to learn what it took to run a web app myself, so I turned my laptop into a server. My home IP kept changing, which led me to try dynamic DNS before settling on Cloudflare Tunnel. Along the way I worked with Nginx Proxy Manager and set up TLS certificates.

Then I rented a Linux server on Google Cloud. I connected over SSH and went through several rounds of Docker Compose changes as I learned how Docker networking differed from my Windows setup. I ran MongoDB in its own container both at home and on the rented server. When the server got too expensive, I moved the app back home, where it was only available while my computer was running.

I recently moved the live site to Vercel and the database to MongoDB Atlas so people can use it even when my laptop is off. Hosting it myself first taught me how the pieces fit together.

## How the editor builds a résumé

The editor builds a résumé from the smallest pieces up. Elements such as text fields and date pickers form a row. For example, a role and its dates can share a row. One or more rows make a block, such as a single job entry. Blocks make up sections like Work Experience, and sections make up the résumé.

## Run locally

Use Node.js 22.12 or later and a local MongoDB instance. With Docker, you can start a local database bound to loopback.

```sh
docker run --rm --name resume-builder-db -p 127.0.0.1:27017:27017 mongo:7
```

In another terminal, copy `env.example` to `.env.local`. Set `AUTH_SECRET` to a random value generated for your instance.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Local verification and password reset links appear in the server console when `AUTH_LOG_EMAIL_LINKS=true`. For local PDF export, install Chrome or set `PUPPETEER_EXECUTABLE_PATH` to your Chromium executable.

This release includes one sample template. To load it into MongoDB, configure `ADMIN_EMAILS` and `TEMPLATE_ADMIN_SECRET`, sign in as an administrator, complete two-factor setup, and use the template import page at `/admin/templates`.

For a hosted instance, set your own URL, database, authentication secret, email and Turnstile settings. Disable email-link logging and supply your own privacy policy and terms through the admin interface before accepting user data. Use a dedicated database and storage for your instance.

## Contributing

Open an issue or submit a pull request. Use fictional résumé data in tests and examples. Keep credentials and personal data out of commits.

## License and branding

The project code is available under the PolyForm Noncommercial License 1.0.0. See [LICENSE](LICENSE). This is a source-available release.

You may refer to MyCV.world to credit the original project. The software license grants no permission to use the MyCV.world name, logo, or branding for your own instance or to imply endorsement. See [TRADEMARKS.md](TRADEMARKS.md).
