import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemHeader,
  ItemTitle,
} from "../ui/item"
import { Link } from "react-router"
import { ShoppingBagIcon } from "@heroicons/react/24/outline"
import { Heart, LoaderCircle } from "lucide-react"
import { useRef, useState } from "react"
import { useCart } from "../../context/CartContext.jsx"

// Keep the existing product cards while allowing the catalog page to control the list.
export default function ItemUI({ products, isLoading = false }) {
  const { items, addToCart, decrementCart, wishlist, toggleWishlist } = useCart()
  const [pendingProductIds, setPendingProductIds] = useState(() => new Set())
  const actionLocks = useRef(new Set())

  async function runCartAction(product, action) {
    const productId = product.productId ?? product.id
    if (actionLocks.current.has(productId)) return
    actionLocks.current.add(productId)
    setPendingProductIds((current) => new Set(current).add(productId))
    try {
      await new Promise((resolve) => window.setTimeout(resolve, 250))
      action()
    } finally {
      actionLocks.current.delete(productId)
      setPendingProductIds((current) => {
        const next = new Set(current)
        next.delete(productId)
        return next
      })
    }
  }

  return (
    <div className="mx-auto w-full max-w-7xl px-4 sm:px-8">
      {isLoading ? (
        <div aria-busy="true" aria-label="Loading products" className="grid grid-cols-2 gap-4 pt-0 sm:grid-cols-3 sm:gap-5">
          {Array.from({ length: 6 }, (_, index) => <div key={index} className="animate-pulse overflow-hidden rounded-lg border bg-white/80 p-3 shadow-sm">
            <div className="aspect-square rounded-sm bg-muted" />
            <div className="mt-3 h-4 w-3/4 rounded bg-muted" />
            <div className="mt-2 h-4 w-1/3 rounded bg-muted" />
          </div>)}
        </div>
      ) : products.length === 0 ? (
        <p className="py-16 text-center text-lg text-muted-foreground">No products match</p>
      ) : (
        <ItemGroup className="grid grid-cols-2 gap-4 pt-0 sm:grid-cols-3 sm:gap-5">
          {products.map((product) => {
            const isFavorite = wishlist.some((item) => item.id === product.id)
            const productId = product.productId ?? product.id
            const cartItem = items.find((item) => (item.productId ?? item.id) === productId)
            const quantity = cartItem?.quantity ?? (cartItem ? 1 : 0)
            const isPending = pendingProductIds.has(productId)

            return (
              <Item key={product.id} variant="outline" className="relative bg-white/80 pb-4 shadow-sm">
                <ItemHeader className="relative">
                  <Link to={`/products/${product.slug ?? product.id}`} className="block w-full">
                    {(product.images?.[0] ?? product.image) ? (
                      <img src={product.images?.[0] ?? product.image} alt={product.name} loading="lazy" className="aspect-square w-full rounded-sm object-cover" />
                    ) : (
                      <div className="flex aspect-square w-full items-center justify-center rounded-sm bg-muted text-xs text-muted-foreground">Image coming soon</div>
                    )}
                  </Link>
                  <button
                    type="button"
                    aria-label={isFavorite ? `Remove ${product.name} from favorites` : `Add ${product.name} to favorites`}
                    aria-pressed={isFavorite}
                    title={isFavorite ? "Remove from favorites" : "Add to favorites"}
                    onClick={() => toggleWishlist(product)}
                    className="absolute right-2 top-2 inline-flex size-9 items-center justify-center rounded-full bg-white/90 text-stitching-wood shadow-sm transition-colors hover:text-stitching-rose focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stitching-wood"
                  >
                    <Heart
                      className={`size-5 transition-all duration-300 ease-out active:scale-110 motion-reduce:transition-none ${isFavorite ? "fill-stitching-rose text-stitching-rose" : ""}`}
                      aria-hidden="true"
                    />
                  </button>
                </ItemHeader>
                <ItemContent>
                  <Link to={`/products/${product.slug ?? product.id}`} className="w-fit"><ItemTitle>{product.name}</ItemTitle></Link>
                  {product.description && <ItemDescription>{product.description}</ItemDescription>}
                  <div className="flex items-center justify-between gap-2">
                    {product.price != null && <p className="mt-1 font-semibold text-stitching-wood">{product.price}{product.currency ? ` ${product.currency}` : ""}</p>}
                    <div className="flex shrink-0 items-center gap-2">
                      {quantity > 0 && <div aria-label={`${product.name} quantity`} aria-busy={isPending} className="inline-flex items-center rounded-full border border-stitching-wood/40 bg-white text-stitching-wood">
                        <button
                          type="button"
                          aria-label={`Decrease ${product.name} quantity`}
                          disabled={isPending}
                          onClick={() => runCartAction(product, () => decrementCart(productId))}
                          className="inline-flex size-8 items-center justify-center rounded-full hover:bg-stitching-wood/10 disabled:cursor-wait disabled:opacity-50"
                        >−</button>
                        <span className="min-w-6 text-center text-sm font-medium" aria-live="polite">{quantity}</span>
                        <button
                          type="button"
                          aria-label={`Increase ${product.name} quantity`}
                          disabled={isPending}
                          onClick={() => runCartAction(product, () => addToCart(product))}
                          className="inline-flex size-8 items-center justify-center rounded-full hover:bg-stitching-wood/10 disabled:cursor-wait disabled:opacity-50"
                        >+</button>
                      </div>}
                      <button
                        type="button"
                        aria-label={`Add ${product.name} to bag`}
                        title="Add to bag"
                        aria-busy={isPending}
                        disabled={isPending}
                        onClick={() => runCartAction(product, () => addToCart(product))}
                        className="rounded-full bg-stitching-wood p-2 text-white transition-colors hover:bg-stitching-rose focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stitching-wood disabled:cursor-wait"
                      >
                        {isPending
                          ? <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
                          : <ShoppingBagIcon className="size-5" aria-hidden="true" />}
                      </button>
                    </div>
                  </div>
                </ItemContent>
              </Item>
            )
          })}
        </ItemGroup>
      )}
    </div>
  )
}
