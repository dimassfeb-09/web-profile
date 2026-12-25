# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
bun x sv@0.17.0 create --template minimal --types ts --install bun /Users/dimassfeb/Project/web-profile-sveltekit
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.

## MCP endpoint (`/mcp`)

An MCP server exposing the profile content as CRUD tools, so an assistant can read and
edit it. Four tools: `get_content`, `create_content`, `update_content`, `delete_content`,
covering the `home`, `about`, `contact`, `projects`, `achievements`, `educations`,
`experience`, `skills`, `certificates` and `blog` domains. The tool descriptions carry the
per-domain field list, derived from the same zod schemas the admin API uses.

The transport is stateless Streamable HTTP (`sessionIdGenerator: undefined`) because
Vercel freezes each function after the response, so nothing survives between requests.

### Setup

1. Run `db/mcp_api_keys.sql` once in the Supabase SQL editor (and in your local dev database).
2. Open **Admin → MCP Keys** and create a key. The raw key is shown once; only its SHA-256
   hash is stored.

`bun run mcp:key` was removed on purpose: the admin page is the single privileged path for
minting and revoking, so there is no second one to keep in sync.

`wp_` prefixes bind a key to an environment - production only accepts `wp_live_` keys, so a
dev key is never a prod backdoor.

### One key per trust level, not per agent

Do not mint a key per client. That just moves the revocation problem: a leak means finding
and revoking twelve keys. Instead:

| Key | Scope | Shared by |
|---|---|---|
| `research` | `read` | every agent that only looks things up |
| `publish` | `read_write` | whichever agent writes content |

Name each key after its client or trust level, not the machine - that is what makes
"last used" tell you something. `last_used_at` is the leak detector: an unfamiliar timestamp
means revoke that prefix.

### Client config

```json
{
  "mcpServers": {
    "web-profile": {
      "url": "https://www.dimassfeb.com/mcp",
      "headers": { "Authorization": "Bearer wp_live_..." }
    }
  }
}
```

### Notes

- `blog.content` must be Tiptap `JSONContent`, so writing rich text through an assistant is
  the rough edge here. The other nine domains take plain fields.
- `about`, `contact` and `blog` have no zod schema in the admin API, so MCP does not add
  one either; pass the fields the service expects.

### Performance notes

- Public homepage content is still server-rendered and uses the existing 1-hour
  ISR configuration. Independent section queries start concurrently; the blog
  teaser query returns only the latest three published summaries (no article bodies).
- Public cards use native lazy loading and responsive WebP thumbnails through the existing image proxy
  (320–1200px at quality 75); the first hero card is high priority. The database
  and Supabase originals are unchanged, so detail/preview images retain their
  original source. If resizing fails, the image falls back to its original URL.
- Thumbnail generation runs on cache misses and uses server compute; monitor
  function usage and CDN cache hits after deploying. The service worker caches
  resources on demand rather than preloading every route. Offline access depends
  on previously visited/cached resources, not an eager download of every route.

### Search and AI discovery

- The canonical site is `https://www.dimassfeb.com/`. Each public page emits its own title, description, canonical and sharing metadata. Homepage ProfilePage, Person and WebSite JSON-LD use the visible hero and public profile links; blog details reference the same author identity.
- `/robots.txt` allows public Google, Bing, OpenAI Search, Perplexity and Claude search crawlers, including public image thumbnails. Admin, other API and MCP crawling is restricted; sensitive responses remain authenticated and no-store. Search crawler access is distinct from AI model training, whose existing wildcard policy is unchanged.
- `/sitemap.xml` returns current public canonical slugs without fetching full articles, includes reliable last-modified dates only, and returns 503 on DB failure rather than a partial successful map.
- Blog archives use server-rendered numbered pages with crawlable previous/next links. No user-agent-dependent pagination.
- In Google Search Console and Bing Webmaster Tools, submit `https://www.dimassfeb.com/sitemap.xml`, inspect representative URLs for indexing, and monitor crawl/report errors. Confirm verified crawler requests are not stopped by the hosting firewall; never trust a user-agent header alone. Google AI features rely on normal indexing, not special AI markup. Indexing and citation are not guaranteed.

## Security hardening and deployment checks

- Admin JWTs are backed by an active-session record in Upstash Redis. Sessions
  expire after 24 hours and logout revokes the record. Configure the existing
  Upstash URL/token in production. Redis failures block protected routes.
  Deploying this change invalidates legacy cookies, so admins must log in again.
- Ensure existing admin accounts have the explicit `admin` role and a unique
  password. The development seed no longer inserts a known dummy account.
- MCP remote image re-hosting connects directly to a DNS-vetted public address,
  validates each redirect, uses a standard HTTP(S) port and caps streamed data
  at 5 MB. Keep the total network deadline below the serverless timeout.
- Mixed public/private blog API responses use `no-store`. Public page SSR and
  the explicitly public section API retain their previous cache behavior.
- Run `db/security-audit.sql` in the intended Supabase project to inspect RLS,
  effective grants, policies, bucket visibility and the existence of the demo
  account. Review whether the application's DATABASE_URL role depends on any
  existing grants before changing them. Public media buckets can be intentional.
  No RLS policy or production data changes are included in this patch.
