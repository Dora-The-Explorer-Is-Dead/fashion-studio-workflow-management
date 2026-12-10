import { getPool, writeQuery } from "../config/database.js";
import { AppError } from "../middleware/error-handler.js";
import type {
  CollectionQuery,
  CreateCollectionInput,
  UpdateCollectionInput,
} from "../validators/catalogue.validators.js";

interface CollectionRow {
  collection_id: number;
  collection_name: string;
  launch_date: string | null;
  description: string | null;
  article_count?: number;
}

function formatCollection(row: CollectionRow) {
  return {
    collectionId: row.collection_id,
    collectionName: row.collection_name,
    launchDate: row.launch_date,
    description: row.description,
    articleCount: row.article_count ?? 0,
  };
}

export async function listCollections(query: CollectionQuery) {
  const result = await getPool().query<CollectionRow>(
    `SELECT
       collection_id, collection_name, launch_date, description,
       (SELECT COUNT(*) FROM article a
        WHERE a.collection_id = collection.collection_id) AS article_count
     FROM collection
     WHERE ($1::text IS NULL OR collection_name ILIKE '%' || $1 || '%')
     ORDER BY collection_id DESC
     LIMIT $2 OFFSET $3`,
    [query.q || null, query.limit, query.offset],
  );

  return result.rows.map(formatCollection);
}

export async function getCollectionById(id: number) {
  const result = await getPool().query<CollectionRow>(
    `SELECT collection_id, collection_name, launch_date, description
     FROM collection
     WHERE collection_id = $1`,
    [id],
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Collection not found.");
  }

  return formatCollection(result.rows[0]);
}

export async function createCollection(input: CreateCollectionInput) {
  const result = await writeQuery<CollectionRow>(
    `INSERT INTO collection (collection_name, launch_date, description)
     VALUES ($1, $2, $3)
     RETURNING collection_id, collection_name, launch_date, description`,
    [
      input.collectionName,
      input.launchDate ?? null,
      input.description ?? null,
    ],
  );

  return formatCollection(result.rows[0]);
}

export async function updateCollection(
  id: number,
  input: UpdateCollectionInput,
) {
  const columnMap = {
    collectionName: "collection_name",
    launchDate: "launch_date",
    description: "description",
  } as const;

  const values: unknown[] = [];
  const assignments = Object.entries(input).map(([key, value]) => {
    const column = columnMap[key as keyof typeof columnMap];
    values.push(value ?? null);
    return `${column} = $${values.length}`;
  });

  values.push(id);

  const result = await writeQuery<CollectionRow>(
    `UPDATE collection
     SET ${assignments.join(", ")}
     WHERE collection_id = $${values.length}
     RETURNING collection_id, collection_name, launch_date, description`,
    values,
  );

  if (!result.rows[0]) {
    throw new AppError(404, "Collection not found.");
  }

  return formatCollection(result.rows[0]);
}