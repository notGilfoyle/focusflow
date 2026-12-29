# FocusFlow deployment

## Requirements

Use Node.js 24 LTS and npm. The `.nvmrc` file selects Node.js 24 for nvm, and `package.json` declares the supported Node major version. AWS Amplify's build image must support Node.js 24; select the Amazon Linux 2023 image in the Amplify console if the app currently uses Amazon Linux 2.

## Local development and validation

From the project root:

```sh
nvm install
nvm use
npm ci
npm run dev
```

Run the automated tests with:

```sh
npm test
```

Create and locally preview the production build with:

```sh
npm run build
npm run preview
```

Vite writes the static production files to `dist/`. The configured asset base is `/`, so publish the build at the domain root. This project has no environment-specific API URLs or secrets. The frontend imports fonts from Google Fonts, so that font request needs network access at runtime.

## AWS Amplify Hosting

The repository-root `amplify.yml` is the build specification for the existing GitHub-connected Amplify Hosting app. On each Amplify build, it selects Node.js 24, installs the lockfile-defined dependencies with `npm ci`, runs `npm test`, and runs `npm run build` only after tests pass. Amplify publishes all files in `dist/`. A failing install, test, or build fails the deployment job. No separate GitHub Actions workflow is needed for these same checks.

Amplify's Node 24 selection through `nvm use 24` is supported on the Amazon Linux 2023 build image. In Amplify **App settings → Build settings**, ensure the app uses that image and that the repository build specification is enabled. If live package updates or console build overrides are configured, review them so they do not select a different runtime or replace the repository build commands.

### Response security headers

The repository-root `customHttp.yml` configures response security headers for all application paths. It is separate from `amplify.yml`, which remains responsible for installing dependencies, testing, and building the app. The current CSP is delivered as `Content-Security-Policy-Report-Only`, so browsers report policy violations without blocking resources. It restricts scripts and other resources to the app's origin, permits Google Fonts stylesheets from `fonts.googleapis.com` and font files from `fonts.gstatic.com`, and permits inline style attributes for the progress ring and statistics bars. It blocks object embedding and framing, restricts base URLs, and upgrades insecure resource URLs. It does not include HSTS.

To inspect deployed response headers, request the app URL and a built asset URL with `curl -sSI https://<your-domain>/` and `curl -sSI https://<your-domain>/<asset-path>`, or use the browser Network panel and inspect each response's headers. Confirm the report-only CSP and the other configured headers are present. Amplify applies repository `customHttp.yml` headers after a build deploys; this repository change does not update the live site until the normal deployment runs.

To inspect CSP reports in a browser, open Developer Tools before loading the page, select the Console, and reload. Look for Content Security Policy violations and verify whether the blocked or reported resource is expected. Also test the clock, timers, settings, statistics, Google Fonts, and fullscreen control. Because this is report-only, violations should be visible while the page continues to load resources.

After reviewing and resolving expected violations, change the `Content-Security-Policy-Report-Only` header key in `customHttp.yml` to `Content-Security-Policy`, leaving the reviewed policy value intact. Build and review the change, then let the normal Amplify deployment apply it. Recheck the Console and Network panel: enforced-policy violations block the affected resources. Do not remove the style-attribute allowance until the dynamic inline styles in the Pomodoro ring and statistics bars have been replaced or confirmed unnecessary.

This UI currently uses in-page navigation and does not define URL routes. If client-side routes or direct deep links are added, configure an Amplify **200 rewrite** from unmatched page paths to `/index.html`. Keep existing asset-file 404 handling ahead of or excluded from the SPA rewrite so missing JavaScript and CSS files do not receive the HTML document. Add the rule in Amplify Hosting **App settings → Rewrites and redirects** and verify by opening and refreshing a deep URL after deployment.

Do not add secrets to frontend environment variables: values bundled into a Vite client build are public.
