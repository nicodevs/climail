import { describe, expect, it } from 'vite-plus/test'
import { buildAttachments, buildMime, splitList } from '../lib/mime.js'

describe('splitList', () => {
  it('splits, trims and drops empty entries', () => {
    expect(splitList(' a@b.com, ,c@d.com ')).toEqual(['a@b.com', 'c@d.com'])
  })

  it('returns an empty list for no value', () => {
    expect(splitList(undefined)).toEqual([])
  })
})

describe('buildAttachments', () => {
  it('names each attachment after its file', () => {
    expect(buildAttachments('./a/report.pdf')).toEqual([
      { filename: 'report.pdf', path: './a/report.pdf' },
    ])
  })
})

describe('buildMime', () => {
  it('keeps the Bcc header so the draft still has it when sent', async () => {
    const raw = (
      await buildMime({ from: 'me@example.com', to: 'a@b.com', bcc: 'g@h.com', subject: 'Hi' })
    ).toString()

    expect(raw).toContain('To: a@b.com')
    expect(raw).toContain('Bcc: g@h.com')
    expect(raw).toContain('Subject: Hi')
  })
})
