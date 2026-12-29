# FocusFlow deployment

## Local checks

Use a supported Node.js release. Node.js 22.12 or newer satisfies the Vite 8 engine requirement; Node.js 24 LTS is recommended for new setups. The committed `package-lock.json` is the install source of truth. Run:

```sh
npm ci
npm test
npm run build
```

The build writes static files to `dist/`. Vite uses `/` as its asset base, so deploy the contents at the domain root. This project has no environment-specific API URLs or secrets. The frontend imports fonts from Google Fonts, so that font request needs network access at runtime.

## AWS Amplify Hosting

Configure the Amplify build artifact directory as `dist`. A suitable build specification is:

```yaml
version: 1
frontend:
  phases:
    preBuild:
      commands:
        - npm ci
    build:
      commands:
        - npm run build
  artifacts:
    baseDirectory: dist
    files:
      - '**/*'
  cache:
    paths:
      - node_modules/**/*
```

This UI currently uses in-page navigation and does not define URL routes. If client-side routes or direct deep links are added, configure an Amplify **200 rewrite** from unmatched page paths to `/index.html`. Keep existing asset-file 404 handling ahead of or excluded from the SPA rewrite so missing JavaScript and CSS files do not receive the HTML document. Add the rule in Amplify Hosting **App settings → Rewrites and redirects** and verify by opening and refreshing a deep URL after deployment.

Do not add secrets to frontend environment variables: values bundled into a Vite client build are public.
