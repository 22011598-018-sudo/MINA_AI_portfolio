# Manahil Aamir portfolio + MINA AI assistant
Static site (HTML/CSS/vanilla JS) + one serverless function (`api/chat.js`).

- Content (single source of truth, also used by MINA): `js/data.js`
- Project screenshots: `img/portfolio/` (files named `mock-*.svg` are labelled *illustrative previews*, replace them with real screenshots whenever you have them and remove `ill:true` in data.js)
- MINA: `js/mina.js`, `css/mina.css`, `api/chat.js`
- Resume: `Manahil_Aamir_Resume.pdf`

## Secure AI setup (Vercel)
Vercel -> Project -> Settings -> Environment Variables:
- `ANTHROPIC_API_KEY` = your key (never put it in the code or GitHub)
- optional `AI_MODEL` (default `claude-haiku-5-5`)
- other provider: `AI_PROVIDER=openai`, `OPENAI_API_KEY`, `AI_MODEL`, optional `OPENAI_BASE_URL`
Then Redeploy. Without a key MINA still answers from data.js in "quick answer" mode.

## Deploy
git add . && git commit -m "Add MINA and project showcase" && git push  (Vercel redeploys automatically)
