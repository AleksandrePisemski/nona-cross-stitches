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

const CATALOG_SETTINGS_KEY = "nona-cross-stitches-catalog-settings"
const sortOptions = ["featured", "newest", "price-ascending", "price-descending", "popularity", "discount"]

function readSavedCatalogState() {
  try {
    const saved = JSON.parse(localStorage.getItem(CATALOG_SETTINGS_KEY) || "null")
    if (!saved || typeof saved !== "object") return defaultCatalogState

    return {
      sortBy: sortOptions.includes(saved.sortBy) ? saved.sortBy : defaultCatalogState.sortBy,
      categories: filterOptions.category
        .filter(({ value }) => Array.isArray(saved.categories) && saved.categories.includes(value))
        .map(({ value }) => value),
      sizes: filterOptions.size
        .filter(({ value }) => Array.isArray(saved.sizes) && saved.sizes.includes(value))
        .map(({ value }) => value),
      prices: filterOptions.price
        .filter(({ value }) => Array.isArray(saved.prices) && saved.prices.some((range) => range?.value === value)),
    }
  } catch {
    return defaultCatalogState
  }
}

function stateForCategory(category, current = defaultCatalogState) {
  return filterOptions.category.some(({ value }) => value === category)
    ? { ...current, categories: [category] }
    : current
}

function saveCatalogState(state) {
  try {
    localStorage.setItem(CATALOG_SETTINGS_KEY, JSON.stringify(state))
  } catch {
    // Keep the catalog usable when browser storage is unavailable or full.
  }
}

function getNumericPrice(price) {
  return Number(String(price).replace(/[^\d.-]/g, ""))
}

function Catalog() {
  const location = useLocation()
  const [applied, setApplied] = useState(() =>
    stateForCategory(new URLSearchParams(location.search).get("category"), readSavedCatalogState()),
  )
  const [isLoadingProducts, setIsLoadingProducts] = useState(true)
  const loadingTimer = useRef(null)

  function applyFilters(next) {
    window.clearTimeout(loadingTimer.current)
    saveCatalogState(next)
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
    const category = new URLSearchParams(location.search).get("category")
    if (category) setApplied((current) => stateForCategory(category, current))
  }, [location.search])

  useEffect(() => {
    saveCatalogState(applied)
  }, [applied])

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
