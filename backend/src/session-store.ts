export type ConfidentialItemKind = 'goal' | 'priority'

export interface ConfidentialItem {
  kind: ConfidentialItemKind
  id: string
  data: Record<string, unknown>
  createdAt: string
}

let counter = 0
const store = new Map<string, ConfidentialItem[]>()

export function addConfidentialItem(
  token: string,
  kind: ConfidentialItemKind,
  data: Record<string, unknown>
): ConfidentialItem {
  counter--
  const item: ConfidentialItem = {
    kind,
    id: String(counter),
    data,
    createdAt: new Date().toISOString(),
  }
  const existing = store.get(token) ?? []
  existing.push(item)
  store.set(token, existing)
  return item
}

export function getConfidentialItems(token: string): ConfidentialItem[] {
  return store.get(token) ?? []
}

export function getConfidentialItemsByKind(token: string, kind: ConfidentialItemKind): ConfidentialItem[] {
  return (store.get(token) ?? []).filter((i) => i.kind === kind)
}

export function clearSession(token: string): void {
  store.delete(token)
}
