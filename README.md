# Shortlink — Link manager

[Hosted application](https://abid-hussain-tokyo.prosperousebony1025.chatgpt.site/apps/shortlink-flask/)

## Local setup

Use Python 3.12 and a virtual environment. In a POSIX terminal run

    python -m pip install -r requirements.txt
    export APP_SECRET="$(python -c 'import secrets;print(secrets.token_hex(32))')"
    python -m flask --app app run --port 8000

SQLite is initialized automatically. Keep the same secret across restarts to retain session access. Use a different local hostname or browser profile for simultaneous instances.

Open http://127.0.0.1:8000/ in a current browser. Run servers locally for development. For independent production hosting provide HTTPS, request limits and appropriate access controls.

## Acceptance check

Shorten an HTTPS page, open the preview, refresh visit count, delete and verify 404.

## Data

Browser session · Demo data only. The hosted variant uses a JavaScript Worker with D1. This repository runs the native backend locally. Browser cookies identify isolated demo workspaces. Use fictional entries only.

Fonts are bundled under public/OFL.txt.
