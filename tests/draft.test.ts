import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test'
import { loadValidatedConfig } from '../lib/config.js'
import { findDraftsMailbox, withClient } from '../lib/imap.js'
import { buildMime } from '../lib/mime.js'
import { draft } from '../commands/draft.js'
import { CONFIG, invoke } from './support.js'

vi.mock('../lib/config.js')
vi.mock('../lib/imap.js')
vi.mock('../lib/mime.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../lib/mime.js')>()),
  buildMime: vi.fn().mockResolvedValue(Buffer.from('mime')),
}))

let client: any

beforeEach(() => {
  vi.clearAllMocks()
  client = { append: vi.fn().mockResolvedValue({ uid: 9 }) }
  vi.mocked(loadValidatedConfig).mockReturnValue(CONFIG)
  vi.mocked(withClient).mockImplementation((_config, cb) => cb(client))
  vi.mocked(findDraftsMailbox).mockResolvedValue('Drafts')
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('draft', () => {
  it('stages a new message in Drafts without sending it', async () => {
    const result = await invoke(draft, [
      '--to',
      'a@b.com, c@d.com',
      '--cc',
      'e@f.com',
      '--bcc',
      'g@h.com',
      '--subject',
      'Ready for review',
      '--body',
      'Hello',
      '--html',
      '<p>Hello</p>',
      '--attach',
      './files/report.pdf',
    ])

    expect(buildMime).toHaveBeenCalledWith({
      from: 'me@example.com',
      to: ['a@b.com', 'c@d.com'],
      cc: ['e@f.com'],
      bcc: ['g@h.com'],
      subject: 'Ready for review',
      text: 'Hello',
      html: '<p>Hello</p>',
      attachments: [{ filename: 'report.pdf', path: './files/report.pdf' }],
    })
    expect(client.append).toHaveBeenCalledWith('Drafts', Buffer.from('mime'), ['\\Draft'])
    expect(result).toEqual({
      ok: true,
      draft: { mailbox: 'Drafts', uid: 9 },
      to: ['a@b.com', 'c@d.com'],
      cc: ['e@f.com'],
      bcc: ['g@h.com'],
      subject: 'Ready for review',
      attachments: ['report.pdf'],
    })
  })

  it('stages a draft with no recipients for the user to fill in', async () => {
    const result = await invoke(draft, ['--body', 'Notes'])

    expect(buildMime).toHaveBeenCalledWith({
      from: 'me@example.com',
      to: undefined,
      cc: undefined,
      bcc: undefined,
      subject: '',
      text: 'Notes',
      html: undefined,
      attachments: undefined,
    })
    expect(result.to).toEqual([])
  })

  it('returns a null uid when the server does not report one', async () => {
    client.append.mockResolvedValue(undefined)

    const result = await invoke(draft, ['--to', 'a@b.com'])

    expect(result.draft).toEqual({ mailbox: 'Drafts', uid: null })
  })
})
