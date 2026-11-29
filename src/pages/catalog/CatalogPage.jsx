import { useEffect, useMemo, useRef, useState } from "react"
import { useLocation } from "react-router"
import NavBar from "../../components/layout/NavBar"
import PageWrapper from "../../components/layout/PageWrapper"
import ItemUI from "../../components/layout/ItemUI.jsx"
import CatalogSettings from "./CatalogSettings"
import { filterOptions, products } from "./catalogData"

const defaultCatalogState = {
  sortBy: "newest",
  categories: [],
  sizes: [],
  prices: [],
}

function stateForCategory(category) {
  return filterOptions.category.some(({ value }) => value === category)
    ? { ...defaultCatalogState, categories: [category] }
    : defaultCatalogState
}

function getNumericPrice(price) {
  return Number(String(price).replace(/[^\d.-]/g, ""))
}

function Catalog() {
  const location = useLocation()
  const [applied, setApplied] = useState(() => stateForCategory(new URLSearchParams(location.search).get("category")))
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)
  const loadingTimer = useRef(null)

  function applyFilters(next) {
    window.clearTimeout(loadingTimer.current)
    setIsLoadingProducts(true)
    loadingTimer.current = window.setTimeout(() => {
      setApplied(next)
      setIsLoadingProducts(false)
    }, 250)
  }

  useEffect(() => {
    loadingTimer.current = window.setTimeout(() => setIsLoadingProducts(false), 250)
    return () => window.clearTimeout(loadingTimer.current)
  }, [])

  useEffect(() => {
    setApplied(stateForCategory(new URLSearchParams(location.search).get("category")))
  }, [location.search])

  const visibleProducts = useMemo(() => {
    const filtered = products.filter((product) => {
      const categoryMatches = applied.categories.length === 0 || applied.categories.includes(product.category)
      const sizeMatches = applied.sizes.length === 0 || applied.sizes.includes(product.size)
      const price = getNumericPrice(product.price)
      const priceMatches = applied.prices.length === 0 || applied.prices.some((range) => price >= range.min && price < range.max)
      return categoryMatches && sizeMatches && priceMatches
    })

    return filtered.sort((first, second) => {
      switch (applied.sortBy) {
        case "featured": return (second.featuredRank ?? 0) - (first.featuredRank ?? 0)
        case "newest": return new Date(second.createdAt) - new Date(first.createdAt)
        case "price-ascending": return getNumericPrice(first.price) - getNumericPrice(second.price)
        case "price-descending": return getNumericPrice(second.price) - getNumericPrice(first.price)
        case "popularity": return (second.popularity ?? 0) - (first.popularity ?? 0)
        case "discount": return (second.discountPercent ?? 0) - (first.discountPercent ?? 0)
        default: return first.name.localeCompare(second.name)
      }
    })
  }, [applied])

  return <PageWrapper>
    <NavBar />
    <main className="pt-16">
      <section className="min-h-[50vh] bg-page pb-16">
        <CatalogSettings
          applied={applied}
          onApply={applyFilters}
          onReset={() => applyFilters(defaultCatalogState)}
          resultCount={visibleProducts.length}
          onSortChange={(sortBy) => applyFilters({ ...applied, sortBy })}
        />
        <ItemUI products={visibleProducts} isLoading={isLoadingProducts} />
      </section>
    </main>
  </PageWrapper>
}

export default Catalog
