import { basename } from 'path'
import MailComposer from 'nodemailer/lib/mail-composer/index.js'
import type { SendMailOptions } from 'nodemailer'

function splitList(value: string | undefined) {
  if (!value) {
    return []
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

// Passing { path } lets nodemailer read each file from disk itself.
function buildAttachments(value: string | undefined) {
  return splitList(value).map((path) => ({ filename: basename(path), path }))
}

// Builds the raw RFC 822 message for an IMAP APPEND. Bcc is kept in the headers:
// a draft is never sent from here, and the mail client needs it when it is.
function buildMime(mail: SendMailOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const message = new MailComposer(mail).compile()

    message.keepBcc = true
    message.build((error, raw) => {
      if (error) {
        reject(error)
      } else {
        resolve(raw)
      }
    })
  })
}

export { splitList, buildAttachments, buildMime }
