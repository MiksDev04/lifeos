import { AppData, OtakuItem, OtakuStatus } from '../types';
import { COVER_PALETTES } from '../lib/constants';
import { generateId } from '../utils/idUtils';

export interface OtakuFields {
  title: string;
  categoryId: string;
  type: string;
  status: OtakuStatus;
  rating: number | null;
  coverUrl: string;
  notes: string;
}

export const otakuService = {
  saveItem(prev: AppData, editingId: string | null, fields: OtakuFields): AppData {
    const nowIso = new Date().toISOString();
    if (editingId) {
      return {
        ...prev,
        otakuItems: prev.otakuItems.map((item) =>
          item.id === editingId ? { ...item, ...fields, updatedAt: nowIso } : item
        ),
      };
    }
    const newItem: OtakuItem = {
      id: generateId('otk'),
      ...fields,
      paletteIdx: prev.otakuItems.length % COVER_PALETTES.length,
      updatedAt: nowIso,
    };
    return {
      ...prev,
      otakuItems: [newItem, ...prev.otakuItems],
    };
  },

  deleteItem(prev: AppData, itemId: string): AppData {
    return {
      ...prev,
      otakuItems: prev.otakuItems.filter((i) => i.id !== itemId),
    };
  },

  addCategory(prev: AppData, nameRaw: string): { ok: boolean; data?: AppData; error?: string } {
    const name = nameRaw.trim();
    if (!name) return { ok: false, error: 'Category name is required.' };
    if (prev.otakuCategories.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
      return { ok: false, error: 'A category with that name already exists.' };
    }
    return {
      ok: true,
      data: {
        ...prev,
        otakuCategories: [...prev.otakuCategories, { id: generateId('cat'), name }],
      },
    };
  },

  renameCategory(
    prev: AppData,
    categoryId: string,
    nameRaw: string
  ): { ok: boolean; data?: AppData; error?: string } {
    const name = nameRaw.trim();
    if (!name) return { ok: false, error: 'Category name cannot be empty.' };
    if (
      prev.otakuCategories.some(
        (c) => c.id !== categoryId && c.name.toLowerCase() === name.toLowerCase()
      )
    ) {
      return { ok: false, error: 'Another category already uses that name.' };
    }
    return {
      ok: true,
      data: {
        ...prev,
        otakuCategories: prev.otakuCategories.map((c) => (c.id === categoryId ? { ...c, name } : c)),
      },
    };
  },

  deleteCategory(prev: AppData, categoryId: string, reassignToCategoryId: string): AppData {
    const remaining = prev.otakuCategories.filter((c) => c.id !== categoryId);
    const items = reassignToCategoryId
      ? prev.otakuItems.map((i) =>
          i.categoryId === categoryId ? { ...i, categoryId: reassignToCategoryId } : i
        )
      : prev.otakuItems.filter((i) => i.categoryId !== categoryId);
    return {
      ...prev,
      otakuCategories: remaining,
      otakuItems: items,
    };
  },
};
