'use client';

import { useMemo, useState } from 'react';

export interface CategoryGroup<T> {
  category: string;
  items: T[];
}

interface UseCategorySearchOptions<T> {
  items: T[];
  getCategory: (item: T) => string;
  getSortLabel: (item: T) => string;
  getSearchText: (item: T) => string;
  expandAll?: boolean;
}

export function useCategorySearch<T>({
  items,
  getCategory,
  getSortLabel,
  getSearchText,
  expandAll = false,
}: UseCategorySearchOptions<T>) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const groups = useMemo<CategoryGroup<T>[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, T[]>();

    for (const item of items) {
      const category = getCategory(item) || 'General';
      if (q) {
        const matchesCategory = category.toLowerCase().includes(q);
        const matchesItem = getSearchText(item).toLowerCase().includes(q);
        if (!matchesCategory && !matchesItem) continue;
      }
      const list = map.get(category) ?? [];
      list.push(item);
      map.set(category, list);
    }

    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, catItems]) => ({
        category,
        items: [...catItems].sort((a, b) =>
          getSortLabel(a).localeCompare(getSortLabel(b))
        ),
      }));
  }, [items, searchQuery, getCategory, getSortLabel, getSearchText]);

  const isSearching = searchQuery.trim().length > 0;
  const multiItemCats = useMemo(
    () => groups.filter((g) => g.items.length > 1).map((g) => g.category),
    [groups]
  );

  const isCategoryOpen = (category: string) =>
    isSearching || (expanded[category] ?? expandAll);

  const allExpanded =
    multiItemCats.length > 0 && multiItemCats.every((cat) => isCategoryOpen(cat));

  const toggleCategory = (category: string) =>
    setExpanded((prev) => ({
      ...prev,
      [category]: !isCategoryOpen(category),
    }));

  const toggleAll = () => {
    const shouldExpand = !allExpanded;
    setExpanded((prev) => ({
      ...prev,
      ...Object.fromEntries(multiItemCats.map((category) => [category, shouldExpand])),
    }));
  };

  return {
    searchQuery,
    setSearchQuery,
    isSearching,
    groups,
    expanded,
    setExpanded,
    multiItemCats,
    allExpanded,
    isCategoryOpen,
    toggleCategory,
    toggleAll,
  };
}
