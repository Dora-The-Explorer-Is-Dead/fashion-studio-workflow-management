import { AsyncLocalStorage } from "node:async_hooks";

export interface DatabaseNotice {
  severity: string;
  message: string;
}

/** Who is making this request, and what the database said while serving it. */
export interface RequestContext {
  userId: number;
  notices: DatabaseNotice[];
}

const storage = new AsyncLocalStorage<RequestContext>();

export const runWithRequestContext = (
  context: RequestContext,
  callback: () => void,
) => storage.run(context, callback);

export const getRequestContext = () => storage.getStore();
