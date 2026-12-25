import type { DocumentCategory, MahderDocument } from '../types/document';
import { queryDocuments } from './queryEngine';

export function filterDocuments(
  docs: MahderDocument[],
  query: string,
  category: DocumentCategory | 'all',
): MahderDocument[] {
  return queryDocuments(docs, {
    query,
    category,
    quickView: 'all',
    tag: null,
    sort: 'relevance',
  }).map((r) => r.doc);
}
