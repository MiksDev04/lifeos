import React, { useMemo, useState } from 'react';
import {
  Plus,
  Library,
  Pencil,
  Trash2,
  Star,
  StickyNote,
  FolderPlus,
  Eye,
} from 'lucide-react';
import { useApp } from '../../app/AppContext';
import { useToast } from '../../hooks/useToast';
import { usePagination } from '../../hooks/usePagination';
import { DEFAULT_OTAKU_TYPES, OTAKU_STATUSES } from '../../lib/constants';
import { otakuCategorySchema, mapZodErrors } from '../../lib/schemas';
import { otakuService, type OtakuFields } from '../../services/otakuService';
import { OtakuCategory, OtakuItem } from '../../types';
import { formatDisplayDate } from '../../utils/dateUtils';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input, Select } from '../../components/ui/FormControls';
import { StatusChip } from '../../components/ui/StatusChip';
import { Modal, ConfirmDialog } from '../../components/ui/Modal';
import { PageHeader } from '../../components/common/PageHeader';
import { Tabs } from '../../components/common/Tabs';
import { FilterToolbar } from '../../components/common/FilterToolbar';
import { PaginationBar } from '../../components/common/PaginationBar';
import { EmptyState } from '../../components/common/EmptyState';
import { OtakuCover } from './OtakuCover';
import { OtakuFormModal } from './OtakuFormModal';

type OtakuTab = 'collection' | 'categories';

export function OtakuPage() {
  const { data, updateData } = useApp();
  const { notify } = useToast();

  const [tab, setTab] = useState<OtakuTab>('collection');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [itemModal, setItemModal] = useState<{ open: boolean; editing: OtakuItem | null }>({
    open: false,
    editing: null,
  });
  const [detailItem, setDetailItem] = useState<OtakuItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<OtakuItem | null>(null);

  // Category management state
  const [newCatName, setNewCatName] = useState('');
  const [newCatError, setNewCatError] = useState('');
  const [editingCat, setEditingCat] = useState<{ id: string; name: string } | null>(null);
  const [editCatError, setEditCatError] = useState('');
  const [delCatTarget, setDelCatTarget] = useState<OtakuCategory | null>(null);
  const [reassignCatId, setReassignCatId] = useState('');

  const availableTypes = useMemo(() => {
    const set = new Set<string>(DEFAULT_OTAKU_TYPES);
    for (const item of data.otakuItems) {
      if (item.type) set.add(item.type);
    }
    return Array.from(set).sort();
  }, [data.otakuItems]);

  const catNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const c of data.otakuCategories) map[c.id] = c.name;
    return map;
  }, [data.otakuCategories]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.otakuItems
      .filter((item) => {
        if (q && !`${item.title} ${item.notes} ${item.type}`.toLowerCase().includes(q)) return false;
        if (catFilter !== 'All' && item.categoryId !== catFilter) return false;
        if (typeFilter !== 'All' && item.type.toLowerCase() !== typeFilter.toLowerCase()) return false;
        if (statusFilter !== 'All' && item.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [data.otakuItems, search, catFilter, typeFilter, statusFilter]);

  const pagination = usePagination(
    filteredItems,
    data.settings.defaultPageSize,
    [search, catFilter, typeFilter, statusFilter]
  );

  const handleSaveItem = (fields: OtakuFields) => {
    updateData((prev) => otakuService.saveItem(prev, itemModal.editing?.id ?? null, fields));
    notify(itemModal.editing ? 'Record updated.' : 'Title added to collection.', 'success');
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = otakuCategorySchema.safeParse({ name: newCatName });
    if (!parsed.success) {
      setNewCatError(mapZodErrors(parsed.error).name || 'Invalid category name.');
      return;
    }
    const res = otakuService.addCategory(data, parsed.data.name);
    if (!res.ok || !res.data) {
      setNewCatError(res.error || 'Could not add category.');
      return;
    }
    updateData(() => res.data!);
    setNewCatName('');
    setNewCatError('');
    notify('Custom category created.', 'success');
  };

  const handleRenameCategory = (catId: string) => {
    if (!editingCat) return;
    const parsed = otakuCategorySchema.safeParse({ name: editingCat.name });
    if (!parsed.success) {
      setEditCatError(mapZodErrors(parsed.error).name || 'Invalid category name.');
      return;
    }
    const res = otakuService.renameCategory(data, catId, parsed.data.name);
    if (!res.ok || !res.data) {
      setEditCatError(res.error || 'Could not rename category.');
      return;
    }
    updateData(() => res.data!);
    setEditingCat(null);
    setEditCatError('');
    notify('Category renamed.', 'success');
  };

  const openDeleteCategory = (cat: OtakuCategory) => {
    const others = data.otakuCategories.filter((c) => c.id !== cat.id);
    setReassignCatId(others[0]?.id ?? '');
    setDelCatTarget(cat);
  };

  const handleConfirmDeleteCat = () => {
    if (!delCatTarget) return;
    updateData((prev) => otakuService.deleteCategory(prev, delCatTarget.id, reassignCatId));
    setDelCatTarget(null);
    notify('Category deleted.', 'info');
  };

  return (
    <div>
      <PageHeader
        title="Otaku Collection"
        subtitle="Organize anime, manga, manhwa, light novels, and custom entertainment types."
        actions={
          <Button
            onClick={() => {
              if (data.otakuCategories.length === 0) {
                notify('Create a category first before adding records.', 'warning');
                setTab('categories');
                return;
              }
              setItemModal({ open: true, editing: null });
            }}
          >
            <Plus className="w-4 h-4" /> Add Title
          </Button>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'collection', label: 'Collection', badge: data.otakuItems.length },
          { id: 'categories', label: 'Manage Categories', badge: data.otakuCategories.length },
        ]}
      />

      {tab === 'collection' ? (
        <>
          <FilterToolbar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search titles, notes, or type..."
            onReset={() => {
              setSearch('');
              setCatFilter('All');
              setTypeFilter('All');
              setStatusFilter('All');
            }}
          >
            <select
              aria-label="Filter by category"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
            >
              <option value="All">All Categories</option>
              {data.otakuCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
            >
              <option value="All">All Types</option>
              {availableTypes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-2.5 rounded-control border border-border-strong bg-surface text-ink text-xs"
            >
              <option value="All">All Statuses</option>
              {OTAKU_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </FilterToolbar>

          {pagination.pagedItems.length === 0 ? (
            <EmptyState
              icon={Library}
              title="No titles match your filters"
              description="Try clearing filters or add a new record to your collection."
              actionLabel="Add Title"
              onAction={() => setItemModal({ open: true, editing: null })}
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {pagination.pagedItems.map((item) => (
                <Card key={item.id} className="overflow-hidden flex flex-col">
                  <button
                    type="button"
                    onClick={() => setDetailItem(item)}
                    className="block w-full text-left"
                    aria-label={`View details for ${item.title}`}
                  >
                    <OtakuCover
                      title={item.title}
                      type={item.type}
                      coverUrl={item.coverUrl}
                      paletteIdx={item.paletteIdx}
                    />
                  </button>
                  <div className="p-3.5 flex-1 flex flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="text-sm font-semibold text-ink text-left hover:text-primary-ink line-clamp-2"
                      >
                        {item.title}
                      </button>
                      {item.rating !== null && (
                        <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-warning-ink shrink-0">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          {item.rating}
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-ink-muted mt-1">
                      {catNameById[item.categoryId] || 'Uncategorized'} • {item.type}
                    </p>

                    <div className="mt-2.5">
                      <StatusChip status={item.status} size="xs" />
                    </div>

                    {item.notes && (
                      <p className="mt-2 text-xs text-ink-secondary line-clamp-2 flex items-start gap-1">
                        <StickyNote className="w-3.5 h-3.5 text-ink-muted shrink-0 mt-0.5" />
                        <span>{item.notes}</span>
                      </p>
                    )}

                    <div className="mt-auto pt-3 flex items-center justify-end gap-1 border-t border-border">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDetailItem(item)}
                        aria-label={`View ${item.title}`}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setItemModal({ open: true, editing: item })}
                        aria-label={`Edit ${item.title}`}
                      >
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteItem(item)}
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="w-4 h-4 text-danger" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <PaginationBar
            page={pagination.page}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            pageSize={pagination.pageSize}
            onPageChange={pagination.setPage}
            onPageSizeChange={pagination.setPageSize}
            pageSizeOptions={[4, 8, 12, 24]}
          />
        </>
      ) : (
        <div className="max-w-2xl space-y-5">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-ink mb-3">Create Custom Category</h2>
            <form onSubmit={handleAddCategory} className="flex flex-col sm:flex-row gap-2.5 items-start">
              <div className="flex-1 w-full">
                <Input
                  placeholder="e.g. Sci-Fi Classics, Ongoing Manhwa..."
                  value={newCatName}
                  onChange={(e) => {
                    setNewCatName(e.target.value);
                    setNewCatError('');
                  }}
                  error={newCatError}
                />
              </div>
              <Button type="submit" className="shrink-0">
                <FolderPlus className="w-4 h-4" /> Add Category
              </Button>
            </form>
          </Card>

          <Card className="divide-y divide-border">
            {data.otakuCategories.length === 0 ? (
              <div className="p-6 text-center text-sm text-ink-muted">
                No categories yet. Add one above to organize your titles.
              </div>
            ) : (
              data.otakuCategories.map((cat) => {
                const count = data.otakuItems.filter((i) => i.categoryId === cat.id).length;
                const isEditing = editingCat?.id === cat.id;
                return (
                  <div key={cat.id} className="p-4 flex items-center justify-between gap-3">
                    {isEditing ? (
                      <div className="flex-1 flex flex-col sm:flex-row gap-2 items-start">
                        <div className="flex-1 w-full">
                          <Input
                            value={editingCat.name}
                            onChange={(e) => {
                              setEditingCat({ ...editingCat, name: e.target.value });
                              setEditCatError('');
                            }}
                            error={editCatError}
                          />
                        </div>
                        <div className="flex gap-1.5">
                          <Button size="sm" onClick={() => handleRenameCategory(cat.id)}>
                            Save
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setEditingCat(null);
                              setEditCatError('');
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div>
                          <p className="text-sm font-medium text-ink">{cat.name}</p>
                          <p className="text-xs text-ink-muted">
                            {count} {count === 1 ? 'record' : 'records'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingCat({ id: cat.id, name: cat.name });
                              setEditCatError('');
                            }}
                            aria-label={`Rename ${cat.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openDeleteCategory(cat)}
                            aria-label={`Delete ${cat.name}`}
                          >
                            <Trash2 className="w-4 h-4 text-danger" />
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })
            )}
          </Card>
        </div>
      )}

      {/* Create / Edit Modal */}
      <OtakuFormModal
        isOpen={itemModal.open}
        editing={itemModal.editing}
        categories={data.otakuCategories}
        knownTypes={availableTypes}
        onClose={() => setItemModal({ open: false, editing: null })}
        onSave={handleSaveItem}
      />

      {/* Detail View Modal */}
      <Modal
        isOpen={Boolean(detailItem)}
        onClose={() => setDetailItem(null)}
        title={detailItem?.title || 'Record Details'}
        size="lg"
      >
        {detailItem && (
          <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-5">
            <OtakuCover
              title={detailItem.title}
              type={detailItem.type}
              coverUrl={detailItem.coverUrl}
              paletteIdx={detailItem.paletteIdx}
              className="rounded-control overflow-hidden"
            />
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusChip status={detailItem.status} />
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface-muted border border-border text-ink-secondary font-medium">
                  {detailItem.type}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-surface-muted border border-border text-ink-secondary font-medium">
                  {catNameById[detailItem.categoryId] || 'Uncategorized'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-surface-muted p-3 rounded-control">
                <div>
                  <p className="text-ink-muted">Rating</p>
                  <p className="font-semibold text-ink mt-0.5">
                    {detailItem.rating !== null ? `${detailItem.rating} / 10` : 'Unrated'}
                  </p>
                </div>
                <div>
                  <p className="text-ink-muted">Last Updated</p>
                  <p className="font-semibold text-ink mt-0.5">{formatDisplayDate(detailItem.updatedAt)}</p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-muted mb-1.5">
                  Personal Notes
                </h3>
                <p className="text-sm text-ink-secondary whitespace-pre-wrap leading-relaxed">
                  {detailItem.notes || 'No personal notes added for this record.'}
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const target = detailItem;
                    setDetailItem(null);
                    setItemModal({ open: true, editing: target });
                  }}
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    const target = detailItem;
                    setDetailItem(null);
                    setDeleteItem(target);
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Item Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deleteItem)}
        onClose={() => setDeleteItem(null)}
        onConfirm={() => {
          if (!deleteItem) return;
          updateData((prev) => otakuService.deleteItem(prev, deleteItem.id));
          notify('Title removed from collection.', 'info');
        }}
        title="Delete Record?"
        message={`Are you sure you want to delete "${deleteItem?.title}" from your collection?`}
        confirmLabel="Delete"
      />

      {/* Delete Category Modal with reassignment */}
      <Modal
        isOpen={Boolean(delCatTarget)}
        onClose={() => setDelCatTarget(null)}
        title="Delete Category"
        size="sm"
      >
        {delCatTarget && (
          <div className="space-y-4">
            <p className="text-sm text-ink-secondary">
              Delete <strong>{delCatTarget.name}</strong>?
              {data.otakuCategories.length > 1
                ? ' Choose another category to reassign any linked records.'
                : ' Since this is your only category, linked records will also be removed.'}
            </p>
            {data.otakuCategories.length > 1 && (
              <Select
                label="Reassign items to"
                value={reassignCatId}
                onChange={(e) => setReassignCatId(e.target.value)}
              >
                {data.otakuCategories
                  .filter((c) => c.id !== delCatTarget.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </Select>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setDelCatTarget(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={handleConfirmDeleteCat}>
                Delete Category
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
