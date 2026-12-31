# Mersal · مرسال

[OpenSiraj MCP](https://opensiraj.com/mcp) runs Mersal on your desktop. This folder contains the MIT-licensed UI and an optional relay. The Rust engine is distributed as a separate proprietary executable. It handles the local queue, address checks, reply classification and message rendering. No hosted OpenSiraj mailbox or AI subscription is required. Your mail provider, agent and optional hosting may charge you.

## Start

Use Node.js 22.13 or later on macOS (Apple Silicon or Intel), Windows x64 or Linux (x64 or arm64). From an installed checkout run `node src/main.js mersal`. Or ask your desktop agent to open Mersal and approve running the client. The launcher verifies the platform download with SHA-256 before starting it. The Arabic dashboard is at [127.0.0.1:4749](http://127.0.0.1:4749/). A remote-only agent cannot install local software.

1. Open **الجمهور**. Import a saved search from an open Kashaf instance or select a UTF-8 CSV with `email,name,company`. Give the group a name. The launcher expects Kashaf on port 4748. Set `KASHAF_PORT` before starting both tools to change it. Duplicate addresses share one contact and suppression state.
2. Open **الهوية والبريد**. Enter sender, company, physical postal address, signature, accent color and optional PNG or JPEG. Enter an SMTP host with mandatory TLS (465 or STARTTLS on 587), IMAP over TLS (993), a shared username and app passwords. Use a dedicated account that supports this login method. Save, then test. Secrets belong in the local dashboard. Never put them in prompts, Code Mode, source control or web forms.
3. Enter your DKIM selector and check your sending domain. The engine looks for SPF, DKIM and DMARC records and checks the SMTP connection. DNS records alone cannot prove that the provider signs messages or passes alignment. Inspect the headers on an authorized test message. See [sender guidelines](https://support.google.com/a/answer/81126). No tool can guarantee inbox placement.
4. Choose a sending time zone and daily attempt cap. In **الحملات** draft the sequence for one group. Replace placeholders with accurate copy. First send times and absolute follow-up dates use the browser clock. Delays run from SMTP acceptance. Even an overdue follow-up waits at least 24 hours after the previous message. Review the rendering for each recipient. Exclude unsuitable addresses. Only approve messages you have permission to send. A public address alone is insufficient.
5. Check **الردود** for reply text, delivery issues and draft suggestions. Review wording and recipients yourself. A human reply stops the sequence. Automated or ambiguous replies also stop follow-ups for review. Scores prioritize conversations using English and Arabic cues and can be wrong. They are not conversion probabilities. A reply draft must go through campaign review before sending.
6. Use **المواعيد** for local appointments, ICS downloads and meeting URLs. A blank URL generates a random Jitsi link. A link does not reserve a room, invite guests or synchronize calendars. Check host sign-in and access settings before sharing.

## Running and privacy

Keep Mersal running and connected to the mailbox. Closing the browser tab leaves the local engine running. To stop delivery, pause campaigns before quitting the process. Reopen Mersal after restart. SQLite retains campaigns, receipt events and the quota cursor in `~/.opensiraj/mersal`. Override with `MERSAL_HOME`. Use one workspace per sender. Protect the folder and your backups. The local database contains personal data and message text. It is not encrypted by the application.

Passwords stay in memory by default. The dashboard can save credentials using the macOS or Windows credential store. Linux users can provide session credentials or inject `MERSAL_SMTP_PASSWORD`, `MERSAL_IMAP_PASSWORD` and `MERSAL_RELAY_TOKEN` at launch using their own secrets manager. Saving settings pauses active campaigns for review.

IMAP reads new INBOX messages from the first connection onward using a saved UID cursor, without marking them read. Keep replies, bounces and unsubscribe requests in that folder. Only matched messages and form events are retained. Messages are sampled up to 256 KiB. Review delivery reports and opt-outs manually too. Mailbox filters, forwarding, malformed messages, language and DSN format can affect matching. Suppress an address manually in **الجمهور** whenever needed. Sync failures pause further sends. Accepted means the SMTP server accepted the message. Ambiguous sends are held for review. Daily limits count attempted messages globally for this workspace.

Only the domain goes to Cloudflare and Google public DNS resolvers. Two matching MX answers allow domain-level checks to pass. They cannot prove an inbox exists. Conflicting, missing and transient answers hold the contact. Only explicit review and typing the exact address allow removing a linked invalid email and its matching evidence from Kashaf. This preserves the company and a suppression record. Removing it does not erase backups, unrelated evidence or campaign history.

The dashboard binds to loopback. Do not expose it via a tunnel or reverse proxy. Other software running under your account can access local services. Only grant trusted agents access. Use local stdio for confidential campaign text. HTTP Code Mode requests pass through the remote endpoint. Your agent provider may receive the results you ask it to read. Treat all email content as untrusted.

## Agent examples

Use each expression separately with the `execute` tool. These create local drafts only.

```js
async () => codemode.import_kashaf_group({order:1,group:"Clinics"})
async () => codemode.mersal_status({})
async () => codemode.draft_campaign({name:"Availability",group:"Clinics",steps:[{subject:"A question for {{company}}",body:"Hello {{name}},\n\nWho handles appointment reminders at {{company}}?"},{subject:"Appointment reminders",days:4,body:"Would a short example help you decide?"}]})
async () => codemode.read_inbox({limit:10})
```

Ask the agent to use `prepare_reply` with an inbox event ID and its proposed text. Use `plan_meeting` with a title, Unix start time and duration in minutes. The agent catalog excludes credential management, send approval and address removal.

## Unsubscribe and optional website relay

The default footer uses an email request with a random contact token. The recipient must send the request. IMAP processes it on sync. Both plain-text and HTML messages carry the sender address, opt-out instructions and OpenSiraj attribution. For an HTTPS opt-out that works while your computer is offline, deploy the optional relay **on your own infrastructure** before sending a campaign.

- Run `node mersal/relay.mjs` with Node.js 22.13+ and distinct random secrets of at least 32 characters in `MERSAL_RELAY_TOKEN` (reader) and `MERSAL_FORM_TOKEN` (form server). Set `MERSAL_RELAY_FILE` to a protected persistent path outside the site root. Default loopback port is 8754.
- Terminate HTTPS at a reverse proxy, restrict request sizes and rates, mask tokens in access logs and protect the SQLite file. Use one relay per workspace. Keep the address stable for messages already sent. Set a retention and backup policy that preserves pending opt-outs and the event ID sequence.
- Put the public HTTPS base URL and **reader** token in the local dashboard. Test the connection before approving campaigns. The engine pulls events from `GET /events?after=ID` with bearer authentication and remembers the cursor. This is outbound polling. No public route to your computer is needed.
- For `/unsub/TOKEN`, GET only displays a confirmation. POST with `List-Unsubscribe=One-Click` records an idempotent opt-out. The engine adds both list headers with HTTPS enabled. Configure **your sending provider** to include both in its DKIM signature for [RFC 8058](https://www.rfc-editor.org/rfc/rfc8058). Mailbox providers decide whether to show their own button.
- Your form **backend** can POST JSON with `email`, `name`, `company` and `message` to `/form` using the form token. Keep it out of browser JavaScript. Add appropriate form abuse controls on your site. A submission is queued for review in the Website group and never starts a campaign.

```js
// Server-side form handler after your own validation and abuse checks
const response = await fetch(new URL('/form', process.env.RELAY_ORIGIN), {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.MERSAL_FORM_TOKEN },
  body: JSON.stringify({email, name, company, message})
})
if (!response.ok) throw Error('Form relay did not accept this request')
```
