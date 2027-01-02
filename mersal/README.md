# Mersal by OpenSiraj

Mersal writes to the people Kashaf found. It checks every address, sends your first message and the follow-ups from your own mailbox, reads the answers and prepares the next reply. Everything runs on your computer. You need no OpenSiraj account and no AI subscription.

This folder holds the dashboard and an optional relay for one-click unsubscribe, both under the MIT license. The engine is a separate proprietary program. The client downloads the right one for your system.

## Start

1. Connect [OpenSiraj MCP](https://opensiraj.com/mcp) with a desktop agent and approve local setup, or install Node.js 22.13 or later on a Mac (Apple silicon or Intel), Windows x64 or Linux (x64 or arm64).
2. Run `node src/main.js mersal` in the client's folder, or ask your desktop agent to open Mersal. The client verifies the engine with SHA-256 before it starts it.
3. The dashboard opens in your browser. It answers this computer only.

If you already have Kashaf open, press **Write to them with Mersal** on any search. Mersal opens with those people in it.

## WhatsApp

1. Open Mersal in the browser profile signed into WhatsApp Web. Choose **New WhatsApp campaign**. An email account is optional for this channel.
2. Load a Kashaf search and choose **Show WhatsApp numbers**. The first 10,000 results are checked for a primary phone explicitly marked WhatsApp. A matching email is optional. You can also add a number with its international prefix.
3. Select up to 1,000 recipients who agreed to receive these messages. Record the source and date of their permission. A listed number alone gives no permission.
4. Edit the message and check each preview. Use `{{name}}`, `{{company}}`, `{{trade}}` and `{{city}}`. Missing names fall back to “there”. Other missing fields need review.
5. **Save and check** adds the campaign to the queue. Open one conversation in WhatsApp Web or use the official [wa.me link](https://faq.whatsapp.com/5913398998672934). Check the sender and recipient, press **Send** there, then choose **Mark sent** in Mersal. Only do this if you sent it. If interrupted, check the chat before deciding. Use **Skip** to move on.
6. Record opt-outs in Mersal to block that number across current and future WhatsApp campaigns. Mersal does not read WhatsApp replies or capture browser credentials.

Campaigns run one at a time in creation order. The local workspace allows up to 40 openings in a rolling 24 hours, counting even skipped handoffs. It also waits more than 24 hours before reopening the same number. These are internal controls. They cannot count activity on another device or ensure account standing. Follow [WhatsApp Business messaging policy](https://business.whatsapp.com/policy) and [messaging guidelines](https://www.whatsapp.com/legal/messaging-guidelines). There is no automatic browser sending.

## The first campaign

1. **Settings.** Type your address and its password. Mersal finds the servers, tests the connection and looks at your domain's mail records. Many providers want an app password here, and Mersal tells you when yours does. Add your company, its postal address and a logo.
2. **Audience.** Bring in a search from Kashaf, or a CSV file with an email column. Mersal finds a running Kashaf by itself and wakes it when it sleeps. Each address is then checked. Those that cannot work are left out, and the doubtful ones wait for your decision.
3. **Campaigns.** Write a first message and its follow-ups. `{{name}}`, `{{company}}`, `{{title}}`, `{{city}}`, `{{trade}}`, `{{site}}`, `{{person}}`, `{{brand}}`, `{{sender}}` and `{{booking}}` turn into what is known of each person. A sentence whose fact is missing is left out. Look at the message as each person will see it, then approve it. Nothing goes out before that.
4. **Replies.** Mersal sorts the answers: interested, wants a call, asks for the price, not now, somebody else, no, unsubscribe, automatic. It shows the words it went by, and you can correct it. It drafts an answer for you to edit and approve.
5. **Meetings.** Keep the calls you agree on, download them for your calendar, and get a meeting link.

## What it takes care of

- Whoever answers, refuses or unsubscribes gets no more follow-ups, and neither do their colleagues at the same company.
- An automatic reply moves the next message to after the day they are back.
- When somebody names a colleague, Mersal prepares a first message to that colleague.
- Messages go out one by one with a pause between them, up to the daily number you set.
- When an address turns out not to exist, sending stops until you have looked.

No tool can promise the inbox. Send to people who have a reason to hear from you, start with a few messages a day, and follow the rules of the country you write to. Google's [sender guidelines](https://support.google.com/a/answer/81126) are a good start.

## A second opinion on addresses

Mersal checks addresses by itself. If you have a [Reoon](https://www.reoon.com/) account you can add your own key in Settings, and Mersal asks Reoon about the addresses it could not prove. This is optional.

## Your data

- Everything stays in `~/.opensiraj/mersal`. Set `MERSAL_HOME` for another folder. The database is not encrypted, so protect the folder and its copies.
- Passwords go into the Mac or Windows credential store when you tick the box in Settings, and into a file only your user can read on Linux. Untick it to keep them in memory until Mersal closes.
- When an address is checked, name services get its domain. The company's own servers and public services may be asked about the address. Reoon gets it only when you add a key.
- Mersal reads new messages in the inbox without marking them as read, and keeps only those that belong to your campaigns.
- Keep Mersal running for follow-ups to go out on time. Closing the browser tab does not stop it.
- Do not put the dashboard behind a tunnel or a proxy. Treat the text of any message as untrusted.

## With an agent

Use local MCP for private content. Each line below is a separate Code Mode request. Share only the necessary contacts and messages with your host.

Your agent can prepare sender and server settings, branding, limits and a sending schedule. It returns a one-time link on your computer. Check the proposed servers before typing a password, then save. Choose a logo file on the local form. No password or verification key belongs in a tool argument.

Ask for campaign details and check the audience before requesting launch. The agent needs the campaign ID and current revision. The launch request opens a review when you follow the link. Only the dashboard can approve sending. A proposal expires after ten minutes or a restart.


```js
async () => codemode.configure_mail({brand:"Example Travel",sender:"Alex",daily:25,gap:180,zone:"Europe/London",color:"#124885",choose_logo:true})
async () => codemode.mail_configuration({})
async () => codemode.import_kashaf_group({order:1,group:"Dental clinics in Dubai"})
async () => codemode.mersal_status({})
async () => codemode.draft_campaign({name:"Reminders",group:"Dental clinics in Dubai",steps:[{subject:"question about {{company}}",body:"Hi {{name}},\n\nWho looks after appointment reminders at {{company}}?"},{subject:"reminders",days:4,body:"Hi {{name}},\n\nWould a short example help you decide?"}]})
async () => codemode.read_inbox({limit:10})
```

## One-click unsubscribe and your website's form

People can always unsubscribe by mail. For a one-click link that works while your computer is off, run the small relay on your own server.

- Run `node mersal/relay.mjs` with Node.js 22.13 or later. Set two different random secrets of at least 32 characters: `MERSAL_RELAY_TOKEN` for reading and `MERSAL_FORM_TOKEN` for your form. Set `MERSAL_RELAY_FILE` to a protected file outside the website's folder. It listens on port 8754 of that server.
- Put HTTPS in front of it, limit the size and the rate of requests, and keep tokens out of the access logs. Use one relay for one Mersal, and keep its address for as long as sent messages point to it.
- Enter its HTTPS address and the reading token in Settings. Mersal collects what is new from there, so nobody needs a way into your computer.
- Mersal then adds the unsubscribe headers of [RFC 8058](https://www.rfc-editor.org/rfc/rfc8058). Mailbox providers decide whether to show their own button.
- Your website's server can post `email`, `name`, `company` and `message` as JSON to `/form` with the form token. Never put that token into the page. Each entry waits in the Website group and starts nothing by itself.

```js
// On your website's server, after your own checks
const response = await fetch(new URL('/form', process.env.RELAY_ORIGIN), {
  method: 'POST',
  headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.MERSAL_FORM_TOKEN },
  body: JSON.stringify({email, name, company, message})
})
if (!response.ok) throw Error('The relay did not take this form')
```
