import { useCallback, useState } from 'react'
import { UnpublishIcon } from '@sanity/icons'
import { Button, Card, Flex, Spinner, Stack, Text, useToast } from '@sanity/ui'
import type { DocumentActionComponent, DocumentActionProps } from 'sanity'
import { useClient, useDocumentPairPermissions } from 'sanity'
import { weakenPatch } from './weakenReferences'

/** Document types that get "Move to draft" instead of Sanity's own Unpublish. */
export const MOVE_TO_DRAFT_TYPES = ['post', 'page', 'bookmaker', 'bonus', 'paymentMethod', 'software', 'casinoGame', 'casinoGuide', 'slotmachine']

const TYPE_LABELS: Record<string, string> = {
  siteSettings: 'Global menu / footer',
  marketSettings: 'Market menu / footer',
  hreflangGroup: 'Hreflang group',
  comparisonTableTemplate: 'Comparison template',
}

interface Check {
  children: { _id: string; title?: string }[]
  linkedFrom: { _id: string; _type: string; label?: string }[]
}

export const moveToDraftAction: DocumentActionComponent = (props: DocumentActionProps) => {
  const { id, type, published, liveEdit, release, onComplete } = props
  // Raw perspective: drafts can hold references that block unpublishing too.
  const client = useClient({ apiVersion: '2026-04-22' }).withConfig({ perspective: 'raw', useCdn: false })
  const toast = useToast()
  const [permissions, permissionsLoading] = useDocumentPairPermissions({ id, type, permission: 'unpublish' })
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [check, setCheck] = useState<Check | null>(null)
  const [error, setError] = useState<string | null>(null)

  const close = useCallback(() => {
    setOpen(false)
    setCheck(null)
    setError(null)
    onComplete()
  }, [onComplete])

  if (!published || liveEdit || release) return null

  const start = () => {
    setOpen(true)
    client
      .fetch<Check>(
        `{
          "children": *[_type == "page" && parent._ref == $id && !(_id in path("drafts.**")) && !(_id in path("versions.**"))] { _id, title },
          "linkedFrom": *[references($id) && !(_id in path("drafts.**")) && !(_id in path("versions.**")) && _id != $id] {
            _id, _type, "label": coalesce(title, name, _id)
          }
        }`,
        { id }
      )
      .then(setCheck)
      .catch((err) => setError(err?.message || 'Could not check what links here.'))
  }

  const confirm = async () => {
    setBusy(true)
    setError(null)
    try {
      const draftId = `drafts.${id}`
      const [current, referring] = await Promise.all([
        client.getDocument(id),
        client.fetch<any[]>(`*[references($id) && !(_id in [$id, $draftId])]`, { id, draftId }),
      ])
      if (!current) throw new Error('This document is no longer published.')

      // One transaction: either everything below happens, or nothing does.
      let tx = client.transaction()
      for (const doc of referring) {
        const set = weakenPatch(doc, id)
        if (Object.keys(set).length) tx = tx.patch(doc._id, (p) => p.set(set).ifRevisionId(doc._rev))
      }
      // Keeps an existing draft (with newer edits) as it is.
      const { _rev, _updatedAt, _system, ...content } = current as any
      tx = tx.createIfNotExists({ ...content, _id: draftId }).delete(id)
      await tx.commit({ tag: 'move-to-draft', visibility: 'sync' })

      toast.push({ status: 'success', title: 'Moved to draft', description: 'It is no longer published. Publish it again to bring it back.' })
      close()
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Nothing was changed.')
    } finally {
      setBusy(false)
    }
  }

  const blocked = !!check?.children.length

  return {
    label: 'Move to draft',
    icon: UnpublishIcon,
    tone: 'caution' as const,
    disabled: permissionsLoading || !permissions?.granted,
    title: !permissionsLoading && !permissions?.granted ? 'You don’t have permission to unpublish this' : 'Take this off the live site and keep it as a draft',
    onHandle: start,
    dialog: open && {
      type: 'dialog' as const,
      header: 'Move to draft?',
      onClose: close,
      content: (
        <Stack space={4}>
          {!check && !error && (
            <Flex align="center" gap={3}><Spinner muted /><Text muted size={1}>Checking what links here…</Text></Flex>
          )}
          {check && blocked && (
            <>
              <Text size={1}>This page has published pages under it, and their URLs would stop working. Move these to draft or give them another parent first:</Text>
              <List items={check.children.map((c) => c.title || c._id)} />
            </>
          )}
          {check && !blocked && (
            <>
              <Text size={1}>It will be taken off the live site and kept here as a draft. You can publish it again at any time.</Text>
              {check.linkedFrom.length > 0 && (
                <>
                  <Text size={1}>It’s used in the places below. Menu links, related pages and lists hide it until it’s published again. Hreflang code and links typed into text aren’t updated.</Text>
                  <List items={check.linkedFrom.map((d) => [TYPE_LABELS[d._type] || d._type, d.label].filter(Boolean).join(': '))} />
                </>
              )}
            </>
          )}
          {error && <Card padding={3} radius={2} tone="critical"><Text size={1}>{error}</Text></Card>}
          <Flex gap={2} justify="flex-end">
            <Button mode="ghost" text={blocked ? 'Close' : 'Cancel'} onClick={close} disabled={busy} />
            {check && !blocked && <Button tone="caution" text="Move to draft" onClick={confirm} loading={busy} disabled={busy} />}
          </Flex>
        </Stack>
      ),
    },
  }
}

function List({ items }: { items: string[] }) {
  return (
    <Card padding={3} radius={2} border style={{ maxHeight: 220, overflow: 'auto' }}>
      <Stack space={3}>
        {items.map((label, i) => <Text key={i} size={1}>{label}</Text>)}
      </Stack>
    </Card>
  )
}
