# OpenSiraj MCP

Find businesses and check contact evidence with **Kashaf**. Move a shortlist into **Mersal** to prepare branded email sequences, review replies and plan meetings. Use the local dashboards, JavaScript SDK, terminal or an MCP agent.

The MCP server, desktop UI, CLI, SDK, installer, exports, examples and tests are open source under MIT. Kashaf and Mersal use separately distributed proprietary Rust engines. Search processing and storage run on your computer. You can build and test this client without the engine.

| Open source | Proprietary native engines |
|---|---|
| Code Mode tools, MCP transports, agent integration | Search, source selection and ranking |
| CLI, local UI, JavaScript SDK, installer and updater | Extraction, merging, matching and deduplication |
| CSV and JSON export, examples, docs and tests | Decision-maker identification, contact checks, lead scoring and advanced activity rules |
| Mail workflows and review forms | Reply interpretation, mail validation, rendering and scheduling |

## A first request

> Find 25 travel agencies in London. Confirm my budget and target role first. Show me the contacts and their evidence. After I choose the audience, prepare an introductory message and one follow-up. Show me the campaign before sending.

Choose local MCP for contact details, inbox messages and CSV data. Your MCP host can see what you share. The hosted endpoint receives the arguments you submit and never has direct access to your computer.

## Connect your agent

Open **[opensiraj.com/mcp](https://opensiraj.com/mcp)** for VS Code and Cursor install links, the [Claude Desktop bundle](https://github.com/negm17111995/opensiraj/releases/download/v0.7.0/opensiraj-0.7.0.mcpb) and a copyable configuration. Choose one connection.

| Connection | How it runs |
|---|---|
| Local MCP over stdio | Paste [this MCP configuration](examples/mcp.json) in your desktop host. It launches the pinned client through npx. The first native action installs the matching engine automatically. |
| Desktop bundle | Open the .mcpb file in a compatible host and review its permissions. The bundle includes the client and its JavaScript dependencies. The host must provide a compatible Node runtime. |
| Remote MCP over Streamable HTTP | Add `https://opensiraj.com/mcp`. Discover actions and prepare a local command. An agent with approved local execution can run it on your computer. A cloud-only client cannot install software or search your desktop by URL alone. |

### Starting without Node.js

Paste the MCP URL into an agent that can run commands on your desktop. Ask it to set up OpenSiraj and approve the installation. The hosted `setup_guide` returns a `bootstrap` command for macOS and Linux and one for Windows x64. The agent checks prerequisites and runs only the matching command when Node.js, npm or npx is missing. It installs a private Node.js distribution including npm, the pinned client and both engines inside your home folder. It checks SHA-256 before extraction and leaves your system PATH, shell profile and global packages alone.

The installer requires curl and tar, plus sha256sum or shasum on Unix or PowerShell on Windows. Copy the final JSON line as the command and args for your local MCP server if needed. For a pending native request, append `run` to those args and pass the code through stdin. Your host controls local execution and may request more than one approval. The URL cannot give a cloud agent access to your machine.

For npx, use Node.js 22.13+ with npm. The first native action can take a few minutes. If the host times out during a large download, run setup in a terminal first.

```sh
npx --yes --ignore-scripts https://github.com/negm17111995/opensiraj/releases/download/v0.7.0/opensiraj-0.7.0.tgz install
```

Try asking your agent to preview dental clinics in Dubai. Confirm the area, then ask for five named contacts within 20 MB and review the evidence for each contact.

## View results in the local dashboard

After a local action starts Kashaf, choose **Open dashboard** at [the bottom of the connection page](https://opensiraj.com/mcp#dashboard). The default is `http://127.0.0.1:4748/`. If you set `KASHAF_PORT`, use that port instead. Open the dashboard on the computer running Kashaf.

In Claude Code or another agent with local command access, ask it to open Kashaf on your computer. The agent can use the `open` command from `codemode.setup_guide({})` after you approve. You can also copy the command from the connection page and run it in a terminal. The dashboard runs in your browser.

## Desktop interface

Download the [universal client ZIP](https://github.com/negm17111995/opensiraj/releases/download/v0.7.0/opensiraj-0.7.0.zip) or clone this repository.

Install Node.js 22.13+ or 24. Extract the ZIP if applicable and open a terminal in the folder containing package.json.

```sh
npm run setup
npm start
```

Setup installs the pinned dependencies and checks the matching engine archive against the SHA-256 digest in this client. When no supported Chrome or Chromium installation is found, setup installs a browser using Playwright. Linux also needs the browser's shared libraries. Use a normal user account. The engine includes PostgreSQL 18 and creates its own local database.

| Desktop | Release |
|---|---|
| Apple silicon Mac | darwin-arm64 |
| Intel Mac | darwin-x64 |
| Windows x64 | win32-x64 |
| Linux x64 | linux-x64 |
| Linux ARM64 | linux-arm64 |

These are build targets. Hardware testing varies by release. macOS and Windows may require trust approval for unsigned builds. Mobile devices and 32-bit systems are unsupported. No hosted endpoint or OpenSiraj account is required.

The installer fetches the pinned engine from OpenSiraj’s GitHub release when a local bundle is unavailable. For an offline engine source, place the matching **engine archive** in a local `engines/` directory or set `KASHAF_BUNDLE_DIR` to the folder containing it. Keep the archive out of commits. For a managed mirror, set `KASHAF_RELEASE_URL` to the HTTPS directory with the matching release assets. A local binary can be selected with `KASHAF_ENGINE`. Run `npm run setup` from a fresh version to upgrade. Existing engine versions remain in separate directories. Close older sessions first. Back up the data folder while the engine is stopped.

## Continue a search and review the results

Kashaf saves each verified lead. If an area gives an inconclusive answer, the search moves on. When the available areas run out, the dashboard shows **Finished** and a count of skipped areas, even if the goal was higher. A required wait applies to the affected source. Other available sources can continue.

- Choose **Find more** on the same search to increase the goal from the saved count. For example, adding 100 to 86 ready leads sets a target of 186. Untried areas come first. Skipped areas are eligible for another attempt. The requested number depends on available results.
- **Company signs** requires all selected signs. **Email scores** lets you compare any of the six primary address scores against a percentage. Leave unused fields blank. Unknown scores never match numerical filters.
- **Add filtered to Ready** includes all matching pages of the current search and skips companies already in Ready. The manual flag is separate from evidence and delivery checks. A manual selection never authorizes email.
- **Write to them with Mersal** opens the English dashboard for the search. For a specific selection, export CSV and import that file into Mersal.

For example, use the following commands with a local checkout. Substitute your search ID for 1.

```sh
node src/cli.js resume 1 --add 100 --add-mb 30
node src/cli.js leads 1 --signals ads,hiring --score company:ge:90 --score exists:gt:80
```

The SDK and Code Mode accept score rules like `{key:"company", op:"ge", value:90}` in the `scores` array. The keys are `valid`, `exists`, `company`, `person`, `fresh` and `purpose`. Use `ge`, `gt`, `le`, `lt` or `eq` to compare a score. Use `add` and `add_mb` for increases, or `limit` and `megabytes` to set new totals.

## Cloudflare Code Mode

The default client offers two tools. To see the current OpenSiraj tool catalog, call `execute` with `async () => codemode.list_tools({})`. Call `search` with an empty object for the full catalog or a query such as `{"query":"leads"}`. Call `execute` with a code string, for example

```js
async () => codemode.preview_search({trades:["dental clinics"],places:["Dubai"]})
```

After approval you can combine starting a search and checking its progress.

```js
async () => {
  const job = await codemode.search_businesses({trades:["dentist"], places:["London"], limit:5, megabytes:20});
  return await codemode.get_search_status({id:job.id});
}
```

The [Cloudflare Code Mode library](https://developers.cloudflare.com/agents/tools/codemode/api-reference/) uses a restricted executor here. It accepts up to five calls and one state change per request. Use literal arguments, awaited const declarations, an optional order ID or draft ID reference and a final return. Imports, arbitrary JavaScript, system commands and direct network requests are unavailable in this executor. Reduce the page size if a large response gets truncated.

The hosted Worker processes the submitted code and arguments. It can return setup instructions immediately with `async () => codemode.setup_guide({})`. Native operations return `local_execution_required` with the planned actions, a fixed process and its plain-text stdin. Run only after reviewing the steps and approving installation. Pass the code directly to stdin, never interpolate it into a shell command. The local client validates the program again and runs the engine. A plan alone contains no search results. The Worker has no database or engine binding. Use local stdio to keep requests off the hosted endpoint.

For compatibility, launching `node src/server.js` directly also lists the individual actions.

| Tools | Purpose |
|---|---|
| list_tools, setup_guide | Discover OpenSiraj tools and client prerequisites |
| preview_search | Resolve the activity and the location locally |
| search_businesses | Start an order and return its ID |
| get_search_status, stop_search, resume_search | Check progress or pause and continue |
| get_leads, find_decision_makers | Page through results and named contacts |
| get_lead_evidence | Inspect the evidence for one company ID |
| export_leads, save_search_file | Return a page inline or save all matching rows in a new local CSV or JSON file |
| list_searches, open_kashaf, kashaf_options | Recover existing work and explore the dashboard |
| suggest_places, find_district, suggest_activities, match_product, estimate_search | Confirm the target area, profiles and budget |
| source_quality, retry_source, recheck_leads | Inspect coverage and refresh evidence subject to source limits |
| add_filtered_to_ready, import_filtered_group | Apply the exact reviewed filter and result count across pages |
| delete_search, suppress_address, remove_invalid_address | Make a confirmed change to saved records |

Use <code>search</code> with a tool name or an action name to see exact fields. An empty query lists all 74 actions. Use <code>grades: []</code> for all grades. Files created by the agent go to <code>~/.opensiraj/exports</code> with unique names. A filtered CSV import keeps address scores but cannot link contacts back to a live source. Use the complete order import for that connection.

The default target is 25 named contacts with email on a domain that accepts mail. Allow phone contacts with `phone_ok`.

Say what you offer with `sells`, in your own words. Marketing services go to whoever leads marketing, accounting software to whoever leads the money, and where nobody does, to whoever runs the company.

```js
async () => codemode.search_businesses({trades:["dentist"], places:["Dubai"], sells:"marketing services"})
```

Each address comes with six separate scores from 0 to 100: whether its domain takes mail, whether the mailbox exists, whether it belongs to the company, whether it belongs to that person, how recent the evidence is, and how well it suits what you offer. An empty score means that nobody knows. An address that could belong to more than one person is given to none of them.

Domain checks cannot prove that an individual mailbox exists. Candidate names drawn only from signage, page order or email text require review. In-flight requests can take usage above the chosen budget. A stopped source may need time before a search can continue.

## WhatsApp campaigns

Select **New WhatsApp campaign** in Mersal or ask your agent to call `prepare_whatsapp_campaign`. See [the WhatsApp walkthrough](mersal/README.md#whatsapp). `whatsapp_queue` shows progress. Only select people who opted in. Each message is reviewed and sent by a person in WhatsApp.

## Mersal

Launch [Mersal](mersal/README.md) with `node src/main.js mersal`, ask your agent to open it, or press **Write to them with Mersal** on a search in Kashaf. Type your email address and Mersal finds your mail servers. It brings the search in, checks every address, writes first messages and follow-ups, and sorts the answers. Your agent can prepare the settings form, drafts and a launch request. Only you enter credentials and approve sending in the local dashboard.

| Actions | Purpose |
|---|---|
| open_mersal, mersal_status | Open the dashboard and check groups, queue and quota |
| import_kashaf_group, draft_campaign | Import a search and prepare messages and follow-ups |
| read_inbox, prepare_reply | Review untrusted reply text and save draft responses |
| plan_meeting, list_meetings, save_meeting_file, cancel_meeting | Manage calendar entries and export ICS files |
| discover_mail_servers, configure_mail, mail_configuration, test_mail_connection | Prepare server, DKIM, brand, time zone, daily limit and signature settings |
| list_contacts, contact_details, verify_contacts, activity_log | Inspect recipient eligibility and history |
| campaign_details, campaign_recipients, preview_message | Check the exact copy and audience before launch |
| request_campaign_launch, pause_campaign, archive_campaign | Request delivery approval or manage a campaign |
| list_messages, read_thread, classify_reply, due_followups | Review responses and plan the next step |

A result with <code>executed: false</code> is pending. For a local review, give the user the single-use link within ten minutes. Never follow it on their behalf. Check the campaign or settings again after they finish. Do not paste secrets into prompts or tool calls.

The Mersal UI, optional self-hosted form and opt-out relay and client integrations are open source. Address evaluation, classification, rendering and scheduling run in the proprietary local engine. Use local stdio for private content. Never give passwords to your agent.

## Terminal and SDK

```sh
node src/cli.js doctor
node src/cli.js preview --trade "dental clinics" --in Dubai
node src/cli.js search --trade dentist --in London --sells "marketing services" --limit 5 --mb 20 --phone
node src/cli.js status 1
node src/cli.js leads 1 --grades full,ready,call
node src/cli.js export 1 --format csv --out contacts.csv
node src/cli.js export 1 --format json --out contacts.json
node examples/client.mjs
```

Replace 1 with the order ID returned by search. Export defaults to full and ready. To review weaker matches add `--grades full,ready,call,no_name,phone_only`. The SDK exposes the same operations and can work with a running engine.

```js
import { local } from './src/sdk.js';
const client = await local();
console.log(await client.preview({trades:['dental clinics'],places:['London']}));
```

## Data and privacy

- Business queries, map areas, IP addresses and requests may reach external mapping services, public registers, DNS providers, company websites and web archives. Use sources only as permitted. Data accuracy and availability vary.
- The local service binds to 127.0.0.1 on port 4748. Set KASHAF_PORT for another local port. Use a trusted machine. Tools return results to your MCP host, which may send them to its model provider. Review the host's settings before sharing contacts.
- Data stays in the per-user Kashaf application data folder by default. KASHAF_DATA selects a separate directory. KASHAF_HOME controls the installation directory. Never publish profiles, searches, exports or the database.
- Location and business data may include [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and [Overture Maps](https://docs.overturemaps.org/guides/places/). Review each provider's attribution and reuse conditions before distributing any results. The two fonts in ui/fonts have separate OFL licenses.

## Contribute

Use `npm ci --ignore-scripts` and `npm test`. Run the HTTP endpoint locally with `npx wrangler dev --local` and use the path `/mcp` for the protocol. With the local Worker running, use `node tests/http.mjs http://127.0.0.1:8787/mcp` to test discovery and handoff without launching a search. The website owns the browser page and the two public paths `/mcp` and `/mcp/`. The website forwards protocol requests through an internal service binding to this Worker. A local API-only instance responds with HTTP 405 to browser GET requests. The client tests exercise an MCP connection with a local simulation, without searching the web. Contributions to the open client and its integrations are welcome. Keep local data and engine archives out of commits. Use fictional data in issues and fixtures.
