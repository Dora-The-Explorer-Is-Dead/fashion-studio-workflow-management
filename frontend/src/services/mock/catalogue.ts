/**
 * Sample data shaped EXACTLY like the API response.
 *
 * Live replacement (NOT wrapped):
 *   collectionsApi.list()                  GET /api/collections          -> Collection[]
 *   collectionsApi.get(collectionId)       GET /api/collections/:id      -> Collection
 *   articlesApi.list({ collectionId })     GET /api/articles?collectionId=1 -> Article[]
 *   articlesApi.get(articleId)             GET /api/articles/:id         -> Article
 *
 * Articles are looked up by integer articleId. The SKU is unique but the API
 * has no lookup by SKU, which is why the article route is /articles/:articleId.
 */
import type { Article, Collection } from "@/services/types"

/**
 * EXTRA FIELD, NOT RETURNED BY THE API: articleCount.
 * GET /collections has no article count. Needs a COUNT join on the backend,
 * or drop the column.
 */
export type CollectionRow = Collection & { articleCount: number }

export const collections: CollectionRow[] = [
  {
    collectionId: 1,
    collectionName: "Winter Formals",
    launchDate: "2026-11-01",
    description: "Embroidered formal wear for the winter season",
    articleCount: 2,
  },
  {
    collectionId: 2,
    collectionName: "Festive Edit",
    launchDate: "2026-10-15",
    description: null,
    articleCount: 0,
  },
]

/** Articles in collection 1. collectionName and chartName are joined in by the API. */
export const articles: Article[] = [
  {
    articleId: 1,
    collectionId: 1,
    collectionName: "Winter Formals",
    sizeChartId: 1,
    chartName: "Studio Standard",
    articleName: "Ivory Silk",
    sku: "WF-001",
    description: "Embroidered silk",
    basePrice: 60000,
    isActive: true,
  },
  {
    articleId: 2,
    collectionId: 1,
    collectionName: "Winter Formals",
    sizeChartId: 2,
    chartName: "Custom Formal",
    articleName: "Evening Edit",
    sku: "WF-002",
    description: null,
    basePrice: 40000,
    isActive: true,
  },
]
