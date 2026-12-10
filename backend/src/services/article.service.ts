import { getPool, writeQuery } from "../config/database.js";
import { AppError } from "../middleware/error-handler.js";
import type {
  ArticleQuery,
  CreateArticleInput,
  UpdateArticleInput,
} from "../validators/catalogue.validators.js";

interface ArticleRow {
  article_id: number;
  collection_id: number;
  collection_name: string;
  size_chart_id: number;
  chart_name: string;
  article_name: string;
  sku: string;
  description: string | null;
  base_price: string | null;
  is_active: boolean;
}

function formatArticle(row: ArticleRow) {
  return {
    articleId: row.article_id,
    collectionId: row.collection_id,
    collectionName: row.collection_name,
    sizeChartId: row.size_chart_id,
    chartName: row.chart_name,
    articleName: row.article_name,
    sku: row.sku,
    description: row.description,
    basePrice: row.base_price === null ? null : Number(row.base_price),
    isActive: row.is_active,
  };
}

const articleSelect = `
  SELECT
    a.article_id,
    a.collection_id,
    c.collection_name,
    a.size_chart_id,
    sc.chart_name,
    a.article_name,
    a.sku,
    a.description,
    a.base_price,
    a.is_active
  FROM article a
  JOIN collection c ON c.collection_id = a.collection_id
  JOIN size_chart sc ON sc.size_chart_id = a.size_chart_id
`;

export async function listArticles(query: ArticleQuery) {
  const result = await getPool().query<ArticleRow>(
    `${articleSelect}
     WHERE
       ($1::text IS NULL OR
        a.article_name ILIKE '%' || $1 || '%' OR
        a.sku ILIKE '%' || $1 || '%')
       AND ($2::integer IS NULL OR a.collection_id = $2)
       AND ($3::integer IS NULL OR a.size_chart_id = $3)
       AND ($4::boolean IS NULL OR a.is_active = $4)
     ORDER BY a.article_id DESC
     LIMIT $5 OFFSET $6`,
    [
      query.q || null,
      query.collectionId ?? null,
      query.sizeChartId ?? null,
      query.active === undefined ? null : query.active === "true",
      query.limit,
      query.offset,
    ],
  );

  return result.rows.map(formatArticle);
}

export async function getArticleById(id: number) {
  const result = await getPool().query<ArticleRow>(
    `${articleSelect} WHERE a.article_id = $1`,
    [id],
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Article not found.");
  }

  return formatArticle(result.rows[0]);
}

export async function createArticle(input: CreateArticleInput) {
  const result = await writeQuery<ArticleRow>(
    `WITH inserted AS (
       INSERT INTO article (
         collection_id,
         size_chart_id,
         article_name,
         sku,
         description,
         base_price,
         is_active
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *
     )
     SELECT
       i.article_id,
       i.collection_id,
       c.collection_name,
       i.size_chart_id,
       sc.chart_name,
       i.article_name,
       i.sku,
       i.description,
       i.base_price,
       i.is_active
     FROM inserted i
     JOIN collection c ON c.collection_id = i.collection_id
     JOIN size_chart sc ON sc.size_chart_id = i.size_chart_id`,
    [
      input.collectionId,
      input.sizeChartId,
      input.articleName,
      input.sku,
      input.description ?? null,
      input.basePrice ?? null,
      input.isActive ?? true,
    ],
  );

  return formatArticle(result.rows[0]);
}

export async function updateArticle(
  id: number,
  input: UpdateArticleInput,
) {
  const columnMap = {
    collectionId: "collection_id",
    sizeChartId: "size_chart_id",
    articleName: "article_name",
    sku: "sku",
    description: "description",
    basePrice: "base_price",
    isActive: "is_active",
  } as const;

  const values: unknown[] = [];
  const assignments = Object.entries(input).map(([key, value]) => {
    const column = columnMap[key as keyof typeof columnMap];
    values.push(value ?? null);
    return `${column} = $${values.length}`;
  });

  values.push(id);

  const result = await getPool().query<ArticleRow>(
    `WITH updated AS (
       UPDATE article
       SET ${assignments.join(", ")}
       WHERE article_id = $${values.length}
       RETURNING *
     )
     SELECT
       u.article_id,
       u.collection_id,
       c.collection_name,
       u.size_chart_id,
       sc.chart_name,
       u.article_name,
       u.sku,
       u.description,
       u.base_price,
       u.is_active
     FROM updated u
     JOIN collection c ON c.collection_id = u.collection_id
     JOIN size_chart sc ON sc.size_chart_id = u.size_chart_id`,
    values,
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Article not found.");
  }

  return formatArticle(result.rows[0]);
}