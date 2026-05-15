import { useState, useEffect } from 'react'
import { api, ApiError } from '../api/client.js'
import type { Book } from '../api/client.js'

const COLUMNS: Book['status'][] = ['want', 'reading', 'done']
const COLUMN_LABELS: Record<Book['status'], string> = {
  want: 'Want to Read',
  reading: 'Reading',
  done: 'Done',
}

type FormState = {
  title: string
  author: string
  status: Book['status']
  rating: string
  my_notes: string
  started_at: string
  finished_at: string
}

const DEFAULT_FORM: FormState = {
  title: '',
  author: '',
  status: 'want',
  rating: '',
  my_notes: '',
  started_at: '',
  finished_at: '',
}

export default function Books() {
  const [books, setBooks] = useState<Book[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState<FormState>(DEFAULT_FORM)
  const [saving, setSaving] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [expandedId, setExpandedId] = useState<number | null>(null)

  useEffect(() => {
    api.books.list()
      .then(setBooks)
      .catch((e: ApiError) => setError(e.message))
      .finally(() => setLoading(false))
  }, [])

  function openAdd(defaultStatus: Book['status'] = 'want') {
    setForm({ ...DEFAULT_FORM, status: defaultStatus })
    setEditId(null)
    setError(null)
    setShowForm(true)
  }

  function openEdit(book: Book) {
    setForm({
      title: book.title,
      author: book.author,
      status: book.status,
      rating: book.rating?.toString() ?? '',
      my_notes: book.my_notes ?? '',
      started_at: book.started_at ?? '',
      finished_at: book.finished_at ?? '',
    })
    setEditId(book.id)
    setError(null)
    setShowForm(true)
  }

  async function handleSave() {
    if (!form.title.trim()) { setError('Title is required'); return }
    if (!form.author.trim()) { setError('Author is required'); return }
    setSaving(true)
    setError(null)
    try {
      const payload = {
        title: form.title.trim(),
        author: form.author.trim(),
        status: form.status,
        rating: form.rating ? Number(form.rating) : null,
        my_notes: form.my_notes || null,
        started_at: form.started_at || null,
        finished_at: form.finished_at || null,
        linked_goal_ids: [] as number[],
        sort_order: 0,
      }
      if (editId !== null) {
        const updated = await api.books.update(editId, payload)
        setBooks(prev => prev.map(b => b.id === editId ? updated : b))
      } else {
        const created = await api.books.create(payload)
        setBooks(prev => [...prev, created])
      }
      setShowForm(false)
    } catch (e) {
      setError((e as ApiError).message)
    } finally {
      setSaving(false)
    }
  }

  async function moveBook(book: Book, status: Book['status']) {
    const updates: Partial<Book> = { status }
    if (status === 'reading' && !book.started_at) {
      updates.started_at = new Date().toISOString().slice(0, 10)
    }
    if (status === 'done' && !book.finished_at) {
      updates.finished_at = new Date().toISOString().slice(0, 10)
    }
    try {
      const updated = await api.books.update(book.id, updates)
      setBooks(prev => prev.map(b => b.id === book.id ? updated : b))
    } catch (e) {
      setError((e as ApiError).message)
    }
  }

  async function handleDelete(id: number) {
    try {
      await api.books.delete(id)
      setBooks(prev => prev.filter(b => b.id !== id))
    } catch (e) {
      setError((e as ApiError).message)
    }
  }

  if (loading) return <div className="card text-gray-500">Loading…</div>

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Books</h1>
          <p className="text-sm text-gray-500 mt-0.5">Your reading list across all states.</p>
        </div>
        <button onClick={() => openAdd()} className="btn-primary">+ Add Book</button>
      </div>

      {error && !showForm && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-[#321a1a] text-red-700 dark:text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* Kanban columns */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        {COLUMNS.map(col => {
          const colBooks = books.filter(b => b.status === col)
          return (
            <div key={col} className="bg-gray-50 dark:bg-[#181b22] rounded-xl p-4">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xs font-bold tracking-widest text-gray-400 uppercase">
                  {COLUMN_LABELS[col]}
                </h2>
                <span className="text-xs text-gray-400">{colBooks.length}</span>
              </div>
              <div className="space-y-2">
                {colBooks.map(book => {
                  const expanded = expandedId === book.id
                  return (
                    <div key={book.id} className="card !p-3">
                      <button
                        onClick={() => setExpandedId(expanded ? null : book.id)}
                        className="w-full text-left"
                      >
                        <p className="font-medium text-sm leading-snug">{book.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{book.author}</p>
                      </button>
                      {expanded && (
                        <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2">
                          {book.rating && (
                            <p className="text-xs text-gray-500">{'★'.repeat(book.rating)}{'☆'.repeat(5 - book.rating)}</p>
                          )}
                          {book.my_notes && (
                            <p className="text-xs text-gray-600 dark:text-gray-400 italic">{book.my_notes}</p>
                          )}
                          <div className="flex flex-wrap gap-1 mt-2">
                            {COLUMNS.filter(c => c !== col).map(target => (
                              <button
                                key={target}
                                onClick={() => moveBook(book, target)}
                                className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                              >
                                → {COLUMN_LABELS[target]}
                              </button>
                            ))}
                            <button
                              onClick={() => openEdit(book)}
                              className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDelete(book.id)}
                              className="text-xs text-gray-400 hover:text-red-500"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )
                })}
                <button
                  onClick={() => openAdd(col)}
                  className="w-full text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 py-2 border border-dashed border-gray-200 dark:border-gray-700 rounded-lg transition-colors"
                >
                  + Add here
                </button>
              </div>
            </div>
          )
        })}
      </div>

      {/* Add/Edit form */}
      {showForm && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <h3 className="font-semibold mb-4">{editId !== null ? 'Edit Book' : 'Add Book'}</h3>
            <div className="space-y-4">
              <div>
                <label className="label">Title</label>
                <input className="input" placeholder="Multipliers" value={form.title}
                  onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))} autoFocus />
              </div>
              <div>
                <label className="label">Author</label>
                <input className="input" placeholder="Liz Wiseman" value={form.author}
                  onChange={e => setForm(prev => ({ ...prev, author: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Status</label>
                  <select className="input" value={form.status}
                    onChange={e => setForm(prev => ({ ...prev, status: e.target.value as Book['status'] }))}>
                    {COLUMNS.map(c => <option key={c} value={c}>{COLUMN_LABELS[c]}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Rating (1–5)</label>
                  <input className="input" type="number" min={1} max={5} placeholder="–"
                    value={form.rating} onChange={e => setForm(prev => ({ ...prev, rating: e.target.value }))} />
                </div>
              </div>
              {(form.status === 'reading' || form.status === 'done') && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Started</label>
                    <input className="input" type="date" value={form.started_at}
                      onChange={e => setForm(prev => ({ ...prev, started_at: e.target.value }))} />
                  </div>
                  {form.status === 'done' && (
                    <div>
                      <label className="label">Finished</label>
                      <input className="input" type="date" value={form.finished_at}
                        onChange={e => setForm(prev => ({ ...prev, finished_at: e.target.value }))} />
                    </div>
                  )}
                </div>
              )}
              <div>
                <label className="label">My Notes (optional)</label>
                <textarea className="input resize-none" rows={3} placeholder="Key takeaways, thoughts…"
                  value={form.my_notes} onChange={e => setForm(prev => ({ ...prev, my_notes: e.target.value }))} />
              </div>
              {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
              <div className="flex gap-3">
                <button onClick={handleSave} disabled={saving} className="btn-primary">
                  {saving ? 'Saving…' : editId !== null ? 'Save' : 'Add Book'}
                </button>
                <button onClick={() => { setShowForm(false); setError(null) }} className="btn-secondary" disabled={saving}>
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
