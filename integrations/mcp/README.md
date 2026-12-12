# Rapar Rubel portfolio — MCP server (read-only)

A small [Model Context Protocol](https://modelcontextprotocol.io) server that lets an AI assistant look up public facts about Rapar Rubel (Rubel Miah): identity, projects, services, software, music, articles, profiles and FAQ.

- **Read-only.** Every tool is annotated `readOnlyHint: true`. Nothing is written anywhere.
- **No secrets.** No API key, token or login. It only serves data already published on https://rubelpublic.github.io/.
- **Local only.** It runs over stdio on your machine. There is **no hosted public MCP endpoint**.
- **Same data as the site.** It reads `api/v1/*.json`, which `tools/build_ai_layer.py` generates from `data/*.json`.

## Run

```bash
cd integrations/mcp
npm install
npm test          # 8 tests: tool logic + a full MCP client/server round trip
npm start         # stdio server
```

To read the published copy instead of the local files, set `PORTFOLIO_BASE_URL=https://rubelpublic.github.io` (see `.env.example`).

## Add to Claude Desktop / Claude Code

```json
{
  "mcpServers": {
    "rapar-rubel-portfolio": {
      "command": "node",
      "args": ["C:/path/to/rubelpublic.github.io/integrations/mcp/src/server.js"]
    }
  }
}
```

Claude Code: `claude mcp add rapar-rubel-portfolio -- node /path/to/integrations/mcp/src/server.js`

## Tools

| Tool | Input | Returns |
|---|---|---|
| `get_identity` | — | names, role, location, languages, expertise, public contact |
| `list_projects` | `group?`, `status?` | project summaries |
| `get_project` | `id` (id, name or alternate name) | full project record |
| `search_projects` | `query`, `limit?` | ranked matches |
| `list_services` / `get_service` | — / `id` | services |
| `list_software` | — | software he built |
| `list_music` | — | track list and channel |
| `list_articles` | `language?` (`en`/`bn`) | Thoughts articles |
| `get_public_profiles` | — | verified profiles |
| `get_entity_relationships` | `id?` | person→project and project↔project edges |
| `answer_portfolio_question` | `question` | the stored facts that match, with sources; says so when nothing matches |

`answer_portfolio_question` is retrieval, not generation: it returns existing FAQ answers or project descriptions and never composes new claims.

## Resources

`portfolio://identity`, `portfolio://projects`, `portfolio://projects/{id}`, `portfolio://services`, `portfolio://music`, `portfolio://articles`, `portfolio://profiles`.
