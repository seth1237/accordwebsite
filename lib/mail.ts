import nodemailer from 'nodemailer'

export type MailAttachment = {
  filename: string
  content: Buffer
  contentType?: string
}

function splitAddresses(value: string) {
  return value
    .split(/[,;]+/)
    .map((item) => item.trim())
    .filter(Boolean)
}

function withDomain(address: string) {
  if (address.includes('@')) return address
  return `${address}@accordmedical.co.ke`
}

const INFO_MAILBOX = 'info@accordmedical.co.ke'

function staffAddresses(value: string) {
  return splitAddresses(value)
    .map(withDomain)
    .filter((address) => address.toLowerCase() !== INFO_MAILBOX)
}

export function isMailConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
}

function transporter() {
  const port = Number(process.env.SMTP_PORT || 587)
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 20_000,
  })
}

export async function sendSiteMail(input: {
  to: string[]
  cc?: string[]
  replyTo?: string
  subject: string
  text: string
  html: string
  attachments?: MailAttachment[]
}) {
  if (!isMailConfigured()) {
    console.warn('[mail] SMTP is not configured; skipped send')
    return false
  }
  const fromName = process.env.SMTP_FROM_NAME || 'Accord Medical Supplies'
  const from = process.env.SMTP_FROM || process.env.SMTP_USER || ''
  const to = [...new Set(input.to.map(withDomain))]
  const cc = [...new Set(
    staffAddresses(input.cc === undefined ? (process.env.MAIL_CC || 'seth@accordmedical.co.ke') : input.cc.join(',')),
  )].filter((address) => !to.includes(address))
  if (!to.length) return false
  await transporter().sendMail({
    from: `"${fromName}" <${from}>`,
    to,
    cc,
    replyTo: input.replyTo,
    subject: input.subject,
    text: input.text,
    html: input.html,
    attachments: input.attachments?.map((file) => ({
      filename: file.filename,
      content: file.content,
      contentType: file.contentType,
    })),
  })
  return true
}

export function jobNotifyList() {
  return staffAddresses(
    process.env.MAIL_JOB_TO || 'hr@accordmedical.co.ke, geoffrey.nato@accordmedical.co.ke',
  )
}

export function manufacturerNotifyList() {
  return staffAddresses(
    process.env.MAIL_MANUFACTURER_TO
      || 'admin@accordmedical.co.ke, b.maingi@accordmedical.co.ke, geoffrey.nato@accordmedical.co.ke',
  )
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function detailsTable(rows: Array<[string, string]>) {
  const body = rows
    .filter(([, value]) => value)
    .map(([label, value]) => `<tr><th align="left" style="padding:6px 12px 6px 0;color:#5b6c82;font-weight:600">${escapeHtml(label)}</th><td style="padding:6px 0">${escapeHtml(value)}</td></tr>`)
    .join('')
  return `<table cellpadding="0" cellspacing="0">${body}</table>`
}

export async function notifyJobApplication(input: {
  fullName: string
  email: string
  phone: string
  department: string
  workingTerms: string
  notes?: string
  cv?: MailAttachment | null
}) {
  const rows: Array<[string, string]> = [
    ['Name', input.fullName],
    ['Email', input.email],
    ['Phone', input.phone],
    ['Department', input.department],
    ['Working terms', input.workingTerms],
    ['Notes', input.notes || ''],
    ['CV', input.cv?.filename || 'No file attached'],
  ]
  const text = rows.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join('\n')
  await sendSiteMail({
    to: jobNotifyList(),
    replyTo: input.email,
    subject: `Job application — ${input.fullName} — ${input.department}`,
    text,
    html: `<p>A job application was submitted on accordmedical.co.ke.</p>${detailsTable(rows)}${input.cv ? '<p>The CV is attached.</p>' : ''}`,
    attachments: input.cv ? [input.cv] : [],
  })
  const firstName = input.fullName.trim().split(/\s+/)[0] || input.fullName
  const thanks = `Hello ${firstName},\n\nThank you for applying. We have received your application.\n\nAccord Medical Supplies Ltd`
  await sendSiteMail({
    to: [input.email],
    cc: [],
    subject: 'Thank you for applying',
    text: thanks,
    html: `<p>Hello ${escapeHtml(firstName)},</p><p>Thank you for applying. We have received your application.</p><p>Accord Medical Supplies Ltd</p>`,
  })
}

export async function notifyManufacturerInterest(input: {
  companyName: string
  contactName: string
  email: string
  phone?: string
  website?: string
  productsOfInterest?: string
  notes?: string
  brochure?: MailAttachment | null
}) {
  const rows: Array<[string, string]> = [
    ['Company', input.companyName],
    ['Contact', input.contactName],
    ['Email', input.email],
    ['Phone', input.phone || ''],
    ['Website', input.website || ''],
    ['Products of interest', input.productsOfInterest || ''],
    ['Notes', input.notes || ''],
    ['Brochure', input.brochure?.filename || 'No file attached'],
  ]
  const text = rows.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`).join('\n')
  const staff = manufacturerNotifyList()
  if (!staff.length) {
    console.error('[mail] manufacturer notify list is empty')
  } else {
    await sendSiteMail({
      to: staff,
      replyTo: input.email,
      subject: `Manufacturer application — ${input.companyName}`,
      text,
      html: `<p>A manufacturer application was submitted on accordmedical.co.ke.</p>${detailsTable(rows)}${input.brochure ? '<p>The brochure is attached.</p>' : ''}`,
      attachments: input.brochure ? [input.brochure] : [],
    })
  }
  const firstName = input.contactName.trim().split(/\s+/)[0] || input.contactName
  const thanks = `Hello ${firstName},\n\nThank you for applying. We have received your application.\n\nAccord Medical Supplies Ltd`
  try {
    await sendSiteMail({
      to: [input.email],
      cc: [],
      subject: 'Thank you for applying',
      text: thanks,
      html: `<p>Hello ${escapeHtml(firstName)},</p><p>Thank you for applying. We have received your application.</p><p>Accord Medical Supplies Ltd</p>`,
    })
  } catch (error) {
    console.error('[mail] manufacturer thank-you failed', error instanceof Error ? error.message : error)
  }
}
