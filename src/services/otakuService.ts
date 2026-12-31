import { AppData, OtakuStatus } from '../types';
import { change, Mutation } from './sync';

export interface OtakuFields {
  title: string;
  categoryId: string;
  type: string;
  status: OtakuStatus;
  rating: number | null;
  coverUrl: string;
  notes: string;
}

const send = (path: string, method: string, body?: unknown) => change('otaku', `/otaku${path}`, method, body);
type CategoryResult = { ok: boolean; data?: Mutation; error?: string };
const taken = (prev: AppData, name: string, exceptId?: string) =>
  prev.otakuCategories.some((c) => c.id !== exceptId && c.name.toLowerCase() === name.trim().toLowerCase());

export const otakuService = {
  saveItem: (_prev: AppData, id: string | null, fields: OtakuFields) =>
    id ? send(`/items/${id}`, 'PATCH', fields) : send('/items', 'POST', fields),
  deleteItem: (_prev: AppData, id: string) => send(`/items/${id}`, 'DELETE'),
  addCategory: (prev: AppData, name: string): CategoryResult =>
    taken(prev, name)
      ? { ok: false, error: 'A category with that name already exists.' }
      : { ok: true, data: send('/categories', 'POST', { name }) },
  renameCategory: (prev: AppData, id: string, name: string): CategoryResult =>
    taken(prev, name, id)
      ? { ok: false, error: 'Another category already uses that name.' }
      : { ok: true, data: send(`/categories/${id}`, 'PATCH', { name }) },
  deleteCategory: (_prev: AppData, id: string, reassignTo: string) =>
    send(`/categories/${id}${reassignTo ? `?reassignTo=${reassignTo}` : ''}`, 'DELETE'),
};
