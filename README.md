# Wordlaunch

A daily related-words game. Five words a day, twenty seconds each. Every related word you type is
fuel for your rocket, closer links burn harder, and the leaderboard shows how far from Earth everyone got.

## What's in here

| Path | What it does |
|---|---|
| `public/index.html` | The game page |
| `public/game.js` | Word lists and the daily schedule, shared by the page and the server |
| `api/judge.js` | Scores answers: built-in list, then the shared cache, then Claude |
| `api/submit.js` | Saves a finished daily run (re-scored on the server) and returns the rankings |
| `api/seo.js` | Serves `/robots.txt` and `/sitemap.xml` for Google |
| `supabase.sql` | Creates the leaderboard tables. Run once in Supabase's SQL Editor |
| `dev-server.js` | Runs everything on your own computer for testing |

## Settings (Vercel > Project > Settings > Environment Variables)

| Name | Where to find it |
|---|---|
| `ANTHROPIC_API_KEY` | Claude Console > API keys |
| `SUPABASE_URL` | Supabase > Project Settings > Data API > Project URL |
| `SUPABASE_SECRET_KEY` | Supabase > Project Settings > API Keys > Secret key (the old `service_role` key also works) |
| `ANTHROPIC_MODEL` | Optional. Defaults to `claude-haiku-5-5`, the cheapest model. Leave it unset |

Never put these values in the code or share them in a chat.

## Try it on your computer (optional)

```
npm install
TETHER_MOCK_JUDGE=1 npm run dev
```

Then open http://localhost:3000. With `TETHER_MOCK_JUDGE=1` the judge gives made-up scores and costs nothing.
