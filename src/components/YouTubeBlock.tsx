'use client'

import { useState } from 'react'

/** Extracts the 11-char YouTube id from any common URL form (watch, youtu.be, shorts, embed, live). */
export function youtubeId(input?: string): string | null {
  if (!input) return null
  const s = input.trim()
  if (/^[\w-]{11}$/.test(s)) return s
  const m = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([\w-]{11})/)
  return m ? m[1] : null
}

function startSeconds(url?: string, start?: number): number {
  if (start && start > 0) return Math.floor(start)
  const t = url?.match(/[?&](?:t|start)=(\d+h)?(\d+m)?(\d+)s?/)
  if (!t) return 0
  return (parseInt(t[1] || '0') * 3600) + (parseInt(t[2] || '0') * 60) + parseInt(t[3] || '0')
}

interface Props {
  value: {
    url?: string
    title?: string
    caption?: string
    start?: number
    aspect?: '16:9' | '9:16'
  }
}

// Click-to-play facade: shows the thumbnail and only loads YouTube's player on click
// (fast pages, no YouTube cookies until the visitor plays the video).
export function YouTubeBlock({ value }: Props) {
  const id = youtubeId(value?.url)
  const [playing, setPlaying] = useState(false)
  const [thumb, setThumb] = useState<'maxres' | 'hq'>('maxres')
  if (!id) return null

  const vertical = value.aspect === '9:16' || /\/shorts\//.test(value.url || '')
  const start = startSeconds(value.url, value.start)
  const title = value.title?.trim() || 'YouTube video'
  const src = `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1${start ? `&start=${start}` : ''}`
  const thumbUrl = thumb === 'maxres'
    ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`
    : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`

  return (
    <figure className={`yt-block${vertical ? ' yt-vertical' : ''}`}>
      {value.title && (
        <div className="yt-head">
          <span className="yt-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
          </span>
          <span className="yt-title">{value.title}</span>
        </div>
      )}
      <div className="yt-frame">
        {playing ? (
          <iframe
            src={src}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
          />
        ) : (
          <button type="button" className="yt-facade" onClick={() => setPlaying(true)} aria-label={`Play video: ${title}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbUrl}
              alt=""
              loading="lazy"
              onLoad={(e) => { if (thumb === 'maxres' && (e.currentTarget.naturalWidth || 0) <= 120) setThumb('hq') }}
              onError={() => setThumb('hq')}
            />
            <span className="yt-shade" aria-hidden="true" />
            <span className="yt-play" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
            </span>
            <span className="yt-watch" aria-hidden="true">Watch video</span>
          </button>
        )}
      </div>
      {value.caption && <figcaption className="yt-caption">{value.caption}</figcaption>}
    </figure>
  )
}
