import { createClient, type ClientConfig, type SanityClient } from '@sanity/client'

// Makes the Studio's search (the magnifying glass and "Search list") match on a
// document's URL only. Sanity's own search always looks through every text field
// and has no setting for this, so the search query is rewritten just before it is sent.
// If a Sanity upgrade changes the query's shape, it is left alone and normal search is used.

/** Types with their own page. Keep the URLs below in sync with previewAction.tsx. */
const URL_TYPES = ['homepage', 'countryHomepage', 'page', 'post', 'bookmaker', 'bonus', 'paymentMethod', 'software', 'casinoGame', 'casinoGuide', 'slotmachine']
const IS_URL_TYPE = `_type in ${JSON.stringify(URL_TYPES)}`

const MARKET = 'select(market in ["ca", "au", "uk"] => "/" + market, "")'
const ANCESTORS = ['parent->parent->parent->parent', 'parent->parent->parent', 'parent->parent', 'parent']
  .map((p) => `coalesce(${p}->slug.current + "/", "")`)
  .join(' + ')

/** GROQ expression for a document's full URL. */
export const URL_GROQ = `lower("https://pokcas.com" + select(
  _type == "homepage" => "/",
  _type == "countryHomepage" => ${MARKET} + "/",
  _type == "post" => "/" + coalesce(slug.current, "") + "/",
  ${MARKET} + select(
    _type == "page" => "/" + ${ANCESTORS},
    _type == "bookmaker" => select(market in ["ca", "au", "uk"] => "/online-casino/review/", "/review/"),
    _type == "bonus" => "/online-casino/bonus/",
    _type == "paymentMethod" => "/online-casino/payment/",
    _type == "software" => "/online-casino/software/",
    _type == "casinoGame" => "/casino-games/",
    _type == "casinoGuide" => "/casino-guides/",
    _type == "slotmachine" => "/online-slots/",
    "/"
  ) + coalesce(slug.current, "") + "/"
))`

// Sanity writes one of these per search word: (title match $t0 || pt::text(body) match $t0 || …)
const WORD_CONSTRAINT = /\((?:(?:pt::text\([^()]*\)|[^()\s]+) match \$t(\d+)(?: \|\| )?)+\)/g

export function toUrlSearch(query: unknown, params: any): { query: any; params: any } {
  const unchanged = { query, params }
  if (typeof query !== 'string' || !params) return unchanged
  const isGlobal = /^\/\/ findability-source: global$/m.test(query)
  const isList = /^\/\/ findability-source: list-query$/m.test(query)
  if (!isGlobal && !isList) return unchanged

  const words = Object.keys(params).filter((k) => /^t\d+$/.test(k))
  if (!words.length || query.match(WORD_CONSTRAINT)?.length !== words.length) return unchanged

  // Global search shows documents with a URL only, unless it's filtered to types without one.
  const types: string[] = params.__types ?? []
  const urlOnly = isGlobal && types.some((t) => URL_TYPES.includes(t))

  const next = { ...params }
  for (const k of words) {
    const word = String(params[k]).replace(/\*$/, '').replace(/^"|"$/g, '').toLowerCase()
    next[`u${k.slice(1)}`] = ['ca', 'au', 'uk'].includes(word) ? `/${word}/` : word
  }
  return {
    query: query.replace(WORD_CONSTRAINT, (original, i) => {
      const inUrl = `(${IS_URL_TYPE} && count(string::split(${URL_GROQ}, $u${i})) > 1)`
      return urlOnly ? inUrl : `(${inUrl} || (!(${IS_URL_TYPE}) && ${original}))`
    }),
    params: next,
  }
}

function withUrlSearch(client: SanityClient): SanityClient {
  const observable = client.observable
  const fetchObservable = observable.fetch.bind(observable) as any
  observable.fetch = ((q: any, p: any, o: any) => {
    const s = toUrlSearch(q, p)
    return fetchObservable(s.query, s.params, o)
  }) as any

  // The Studio makes its own copies of the client, so those need it too.
  const withConfig = client.withConfig.bind(client)
  client.withConfig = ((config: any) => withUrlSearch(withConfig(config))) as any
  const clone = client.clone.bind(client)
  client.clone = (() => withUrlSearch(clone())) as any
  return client
}

export const urlSearchClientFactory = (config: ClientConfig): SanityClient => withUrlSearch(createClient(config))
