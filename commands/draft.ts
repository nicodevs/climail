import { defineCommand } from 'citty'
import { loadValidatedConfig } from '../lib/config.js'
import { withClient, findDraftsMailbox } from '../lib/imap.js'
import { splitList, buildAttachments, buildMime } from '../lib/mime.js'
import { configArg } from '../lib/cli.js'

const draft = defineCommand({
  meta: { name: 'draft', description: 'Stage a new message in Drafts' },
  args: {
    to: { type: 'string', description: 'Recipient addresses (comma-separated)' },
    cc: { type: 'string', description: 'Cc addresses (comma-separated)' },
    bcc: { type: 'string', description: 'Bcc addresses (comma-separated)' },
    subject: { type: 'string', description: 'Subject line' },
    body: { type: 'string', description: 'Plain-text body' },
    html: { type: 'string', description: 'HTML body' },
    attach: { type: 'string', description: 'Files to attach (comma-separated paths)' },
    config: configArg,
  },
  run: async ({ args }) => {
    const config = loadValidatedConfig(args.config)
    const to = splitList(args.to)
    const cc = splitList(args.cc)
    const bcc = splitList(args.bcc)
    const subject = args.subject ?? ''
    const attachments = buildAttachments(args.attach)

    const raw = await buildMime({
      from: config.imap.username,
      to: to.length ? to : undefined,
      cc: cc.length ? cc : undefined,
      bcc: bcc.length ? bcc : undefined,
      subject,
      text: args.body ?? '',
      html: args.html || undefined,
      attachments: attachments.length ? attachments : undefined,
    })

    return withClient(config, async (client) => {
      // APPEND stages the message in Drafts. No SMTP — nothing is sent.
      const mailbox = await findDraftsMailbox(client)
      const appended = await client.append(mailbox, raw, ['\\Draft'])

      return {
        ok: true,
        draft: { mailbox, uid: appended ? (appended.uid ?? null) : null },
        to,
        cc,
        bcc,
        subject,
        attachments: attachments.map((attachment) => attachment.filename),
      }
    })
  },
})

export { draft }
