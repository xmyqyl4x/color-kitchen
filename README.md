# color-kitchen

## Development

Use Node.js 22 or newer (`engines.node >=22`; CI and Docker pin [.node-version](.node-version)). Run `npm run dev` to compile TypeScript and launch the server on port `3000`: when Cloud SQL variables (`SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`) are present, it connects lazily via the Cloud SQL Object-Method pool; otherwise it uses `DATABASE_URL`, or falls back to an in-memory catalog seeded from `src/catalog/base-data.ts`. See the [Cloud SQL setup runbook](docs/cloudsql-setup.md), [preview and local dev runtime](docs/preview-runtime.md), and [CHANGELOG.md](CHANGELOG.md).

For full PostgreSQL persistence and integration tests, run `npm ci` and `docker compose up -d --wait postgres` (PostgreSQL 18). Set `COLOR_KITCHEN_TEST_DATABASE_URL` to `postgresql://ck_dev:ck_dev_local@127.0.0.1:55432/color_kitchen_test` and run `npm test`. The test runner creates and drops uniquely named databases in that isolated instance. A local PostgreSQL 18 installation with a disposable `color_kitchen_test` database and a role allowed to create databases also works.

Install the integration browser using `npx playwright install chromium`. To use a local Chromium installation, set `COLOR_KITCHEN_CHROMIUM_EXECUTABLE` to its executable path.

Run `npm run db:migrate` (and `npm run db:seed` for the bundled catalog) with either Cloud SQL admin variables (`SQL_HOST`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`) or `DATABASE_URL` set. The command reports the verified schema head and migrations applied. See the [database runbook](docs/database.md), [Cloud SQL setup runbook](docs/cloudsql-setup.md), and [technology register](docs/technology.md).

Start the compiled HTTP server with `npm start` (or `npm run dev` to build and start) and open `http://localhost:3000` for the public workspace. To load settings from a local file, copy [.env.example](.env.example) to `.env` and run `node --env-file=.env dist/src/http/cli.js`. See the [environment configuration](docs/environment-configuration.md) and [public HTTP contract](docs/public-http.md).

The [private HTTP contract](docs/private-http.md) covers application identity, project access and theme release APIs.

The [Cloud Run deployment runbook](docs/cloudrun-deploy.md) documents the exact Cloud Shell pre-flight checks, multi-container `app-container` deploy command, post-deploy verification, and rollback steps for `www.color-kitchen.com`.

The [local release runbook](docs/local-release.md) covers the local Docker image, rollout checks and recovery.

## Export fidelity

| Format | Transparency | Color and fallback |
| --- | --- | --- |
| PNG | Preserved at 8-bit precision | sRGB |
| JPEG | Choose an opaque backing for translucent content | Lossy sRGB. Encoding requires browser support. |
| SVG swatches and eligible gradients | Preserved | sRGB. Conic and unsupported interpolation use the offered PNG fallback. |
| PDF swatches and moodboards | Preserved | sRGB vectors for swatches and raster art for moodboards. Board page size follows the chosen print resolution. |
| Adobe Swatch Exchange | Choose an opaque backing for translucent swatches | sRGB with float32 channels. CSS companions retain source values and role bindings. |

Type Playground image exports use a loaded font or an explicitly chosen system fallback. Use CSS to retain custom variation axes outside the browser canvas capabilities. The text companion retains the original Unicode.

## Design package

Color Kitchen is designed as a multilingual public color workspace and a developer platform for publishing game themes. The repository contains the design, delivery plan, mockups and an interactive browser prototype.

1. [Functional design and acceptance criteria](docs/design-package/docs/Color_Kitchen_Design_Specification.md)
2. [Architecture and implementation plan](docs/design-package/docs/Color_Kitchen_Implementation_Plan.md)
3. [Proposed PostgreSQL design](docs/design-package/docs/Color_Kitchen_PostgreSQL_Design.md)
4. [Review summary and open release dependencies](docs/design-package/REVIEW.md)

- 20 public, mobile, and browser mockups in the [screen book](docs/design-package/Color_Kitchen_20_Mockup_Screens.pdf), [HTML gallery](docs/design-package/Color_Kitchen_Screen_Gallery.html), and [PNG index](docs/design-package/mockups/public-screens.json).
- Four developer platform mockups in the [screen book](docs/design-package/Color_Kitchen_Developer_Platform_Mockups.pdf), [HTML gallery](docs/design-package/Color_Kitchen_Developer_Platform_Gallery.html), and [PNG index](docs/design-package/mockups/developer-platform-screens.json).
- [Interaction prototype](docs/design-package/Color_Kitchen_Interaction_Prototype.html) for palette editing, contrast, CSS export and demo preferences. Open the prototype and galleries in a browser from a local checkout.
- [Repository evidence](docs/design-package/docs/Repository_Evidence.md) and a [read-only schema inventory script](docs/design-package/scripts/schema_inventory.sql). The proposed schema is pending verification against the shared PostgreSQL database.
