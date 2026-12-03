// Newsletter flyout config (CA + AU + UK). Leads go to Inboxroad via /api/newsletter;
// CA/AU are also added to Klaviyo (welcome email flows).
// KLAVIYO_* ids are public identifiers (not secrets) and are written by
// scripts/klaviyo/setup.mjs. The popup stays hidden until they are filled in.
// Keep the offers in sync with scripts/klaviyo/emails.mjs (welcome emails).

export const KLAVIYO_COMPANY_ID = 'SdSptg'

export type NewsletterMarket = 'ca' | 'au' | 'uk'

export const NEWSLETTER: Record<NewsletterMarket, {
  listId: string
  kicker: string
  headline: string
  sub: string
  perks: string[]
  button: string
  success: string
  age: string
}> = {
  ca: {
    listId: 'XhQwvM',
    kicker: '🔥 Members-only offer',
    headline: 'Claim 10 Free Spins. No Deposit.',
    sub: "Spin for real wins without spending a cent. Drop your email and we'll send your free spins in seconds.",
    perks: ['10 free spins at Slotsgem, no deposit needed', 'New no deposit bonuses before anyone else', 'No spam. Unsubscribe anytime'],
    button: 'Unlock my free spins →',
    success: 'Check your inbox! Your 10 no deposit free spins are on the way.',
    age: '19+',
  },
  au: {
    listId: 'U6835g',
    kicker: '🔥 Members-only offer',
    headline: 'Grab A$10 Free + 20 Free Spins',
    sub: "Free cash and free spins, no deposit needed. Drop your email and we'll send both in seconds.",
    perks: ['A$10 no deposit bonus at Fair Go Casino', '20 no deposit free spins at Ripper Casino', 'No spam. Unsubscribe anytime'],
    button: 'Unlock my bonuses →',
    success: 'Check your inbox! Your A$10 free bonus and 20 free spins are on the way.',
    age: '18+',
  },
  uk: {
    listId: '', // no Klaviyo list for UK; leads go to Inboxroad (Pokcas UK) only
    kicker: '🔥 Members-only offers',
    headline: "Don't Miss the Next Big Casino Offer",
    sub: 'Our best UK casino offers land in members’ inboxes first. Join free and be first in line.',
    perks: ['Hand-picked bonuses from UK-licensed casinos', 'New offers before anyone else', 'No spam. Unsubscribe anytime'],
    button: 'Get the offers →',
    success: "You're in! Watch your inbox for our best UK casino offers.",
    age: '18+',
  },
}
