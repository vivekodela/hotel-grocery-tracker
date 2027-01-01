'use client';

interface SearchInputProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  label?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search by item code, item name, or category...',
  label = 'Search Item / Category',
}: SearchInputProps) {
  return (
    <div>
      {label && (
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
          {label}
        </label>
      )}
      <div className="relative">
        <svg
          className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z"
          />
        </svg>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg pl-9 pr-8 py-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white text-sm"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}

interface CategoryListToolbarProps {
  categoryCount: number;
  multiItemCount: number;
  isSearching: boolean;
  allExpanded: boolean;
  onToggleAll: () => void;
}

export function CategoryListToolbar({
  categoryCount,
  multiItemCount,
  isSearching,
  allExpanded,
  onToggleAll,
}: CategoryListToolbarProps) {
  if (categoryCount === 0) return null;

  return (
    <div className="flex justify-between items-center mb-2 px-1 text-xs">
      <span className="font-medium text-gray-500 dark:text-gray-400">
        {categoryCount} {categoryCount === 1 ? 'Category' : 'Categories'}
        {!isSearching && multiItemCount > 0 && ' • Click multi-item rows to expand'}
      </span>
      {!isSearching && multiItemCount > 0 && (
        <button
          type="button"
          onClick={onToggleAll}
          className="font-semibold text-purple-600 dark:text-purple-400 hover:underline cursor-pointer"
        >
          {allExpanded ? 'Collapse All' : 'Expand All'}
        </button>
      )}
    </div>
  );
}
