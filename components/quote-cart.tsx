'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { CatalogProduct } from '@/lib/catalog'
import { trackAnalytics } from '@/lib/client-analytics'

const STORAGE_KEY = 'tarumed-quote-cart'

export type QuoteCartItem = {
  id: string
  name: string
  slug: string
  categoryName: string
  price: number
  quantity: number
  onOffer?: boolean
  offerId?: string
}

type QuoteCartContextValue = {
  items: QuoteCartItem[]
  ready: boolean
  count: number
  has: (id: string) => boolean
  add: (product: Pick<CatalogProduct, 'id' | 'name' | 'slug' | 'categoryId' | 'categoryName' | 'price' | 'onOffer' | 'offerId'>, quantity?: number) => void
  remove: (id: string) => void
  setQuantity: (id: string, quantity: number) => void
  clear: () => void
}

const QuoteCartContext = createContext<QuoteCartContextValue | null>(null)

function readCart(): QuoteCartItem[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item) => item && typeof item.id === 'string' && item.name && Number(item.quantity) > 0)
  } catch {
    return []
  }
}

export function QuoteCartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<QuoteCartItem[]>([])
  const [ready, setReady] = useState(false)

  useEffect(() => {
    setItems(readCart())
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items, ready])

  const add = useCallback((product: Pick<CatalogProduct, 'id' | 'name' | 'slug' | 'categoryId' | 'categoryName' | 'price' | 'onOffer' | 'offerId'>, quantity = 1) => {
    try {
      const key = `tarumed-cart-${product.id}`
      const last = Number(sessionStorage.getItem(key) || 0)
      if (Date.now() - last >= 1500) {
        sessionStorage.setItem(key, String(Date.now()))
        trackAnalytics({ type: 'add_to_cart', productId: product.id, productName: product.name })
        void fetch('/api/products/cart', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productId: product.id,
            productName: product.name,
            categoryId: product.categoryId,
            categoryName: product.categoryName,
          }),
          keepalive: true,
        })
      }
    } catch {}
    setItems((current) => {
      const found = current.find((item) => item.id === product.id)
      if (found) {
        return current.map((item) => (
          item.id === product.id
            ? { ...item, quantity: Math.min(1000, item.quantity + quantity), onOffer: product.onOffer, offerId: product.offerId }
            : item
        ))
      }
      return [...current, {
        id: product.id,
        name: product.name,
        slug: product.slug,
        categoryName: product.categoryName,
        price: Number(product.price || 0),
        quantity: Math.max(1, quantity),
        onOffer: product.onOffer,
        offerId: product.offerId,
      }]
    })
  }, [])

  const remove = useCallback((id: string) => {
    const item = items.find((entry) => entry.id === id)
    if (item) trackAnalytics({ type: 'remove_from_cart', productId: item.id, productName: item.name })
    setItems((current) => current.filter((entry) => entry.id !== id))
  }, [items])

  const setQuantity = useCallback((id: string, quantity: number) => {
    const next = Math.max(1, Math.min(1000, Math.floor(quantity) || 1))
    setItems((current) => current.map((item) => (item.id === id ? { ...item, quantity: next } : item)))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  const value = useMemo<QuoteCartContextValue>(() => ({
    items,
    ready,
    count: items.reduce((sum, item) => sum + item.quantity, 0),
    has: (id: string) => items.some((item) => item.id === id),
    add,
    remove,
    setQuantity,
    clear,
  }), [items, ready, add, remove, setQuantity, clear])

  return <QuoteCartContext.Provider value={value}>{children}</QuoteCartContext.Provider>
}

export function useQuoteCart() {
  const context = useContext(QuoteCartContext)
  if (!context) throw new Error('useQuoteCart must be used within QuoteCartProvider')
  return context
}
