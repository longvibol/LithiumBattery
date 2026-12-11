# Lithium Battery Studio 11.0 — Free Community Edition
No login, registration, database or email service. All engineering and workshop modules from 10.2.1 remain in source. Records are stored in localStorage for the current browser and origin; users sharing a browser profile share its records. No cloud sync. Backup exports persisted lithium-* records as JSON; automatic restore is not included.

## Run on Windows
Node 22.12+ (22 LTS recommended): npm install, then npm start. Open http://localhost:4200.
Docker alternative: copy .env.example .env, then docker compose up --build -d. Open http://localhost:8090. Change APP_PORT if unavailable. Use the same URL consistently for saved records.

## Upgrade
Back up the old database using `docker compose exec -T db pg_dump -U studio -d studio > studio-backup.sql` from the old directory (Command Prompt). Stop the old project with `docker compose down` (never -v). Extract this release into a new folder. Old PostgreSQL data is not automatically migrated. Keep the old backup and volume. Do not publish the old authenticated API as an anonymous service.

## Public hosting
Run npm run build and publish dist/studio/browser to a static HTTPS host. Docker is loopback-only by default for local use. No server credentials are required. Browser data is not encrypted by the app; do not use shared browser profiles for confidential customer information. Engineering results are estimates, not certified wiring or safety instructions.

## Tests
npm run test:planner; npm run test:topology; npm run test:shrink; npm run test:packaging; npm run test:production.

## v12 Community update
No login or backend. Run `npm install` then `npm start`, or `docker compose up --build -d` (default localhost:8090). Node 22 recommended. New WebGL Studio uses Three.js, separate from the existing wiring studio; its straight sense links are conceptual and not physical routing instructions. Supports cylindrical preview up to 384 cells, not dimensionally accurate. Learning center has three English/Khmer lessons (not full UI translation). Community settings offers JSON restore (merge/overwrite matching keys), basic design links, and local display name. Print Designer or Engineering review to PDF via browser. Datasheet library links to manufacturer homepages, not verified individual datasheets. Offline service worker is experimental, enabled outside port 4200 on localhost/HTTPS; first online visit required. No feedback submission backend or logo upload. Existing records remain on the same browser origin. Export backup before upgrade. Full Angular build and browser tests not performed: dependencies unavailable. Existing five calculation suites and backup validation passed.
"# LithiumBattery" 
