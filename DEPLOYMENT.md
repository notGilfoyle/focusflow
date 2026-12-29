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

This UI currently uses in-page navigation and does not define URL routes. If client-side routes or direct deep links are added, configure an Amplify **200 rewrite** from unmatched page paths to `/index.html`. Keep existing asset-file 404 handling ahead of or excluded from the SPA rewrite so missing JavaScript and CSS files do not receive the HTML document. Add the rule in Amplify Hosting **App settings → Rewrites and redirects** and verify by opening and refreshing a deep URL after deployment.

Do not add secrets to frontend environment variables: values bundled into a Vite client build are public.
