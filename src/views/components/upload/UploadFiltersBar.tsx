'use client';

interface Branch {
  id?: string;
  name: string;
}

interface UploadFiltersBarProps {
  branches: Branch[];
  selectedBranch: string;
  setSelectedBranch: (id: string) => void;
  date: string;
  setDate: (date: string) => void;
  minAllowedDate?: string;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
}

export function UploadFiltersBar({
  branches,
  selectedBranch,
  setSelectedBranch,
  date,
  setDate,
  minAllowedDate,
  searchQuery,
  setSearchQuery,
}: UploadFiltersBarProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 bg-white dark:bg-neutral-900 border border-transparent dark:border-neutral-800 p-4 rounded-xl shadow">
      <div>
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
          Hotel Branch
        </label>
        <select
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white"
          required
        >
          {branches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
          Date
        </label>
        <input
          type="date"
          value={date}
          min={minAllowedDate}
          onChange={(e) => setDate(e.target.value)}
          className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg p-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white dark:[color-scheme:dark]"
          required
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
          Search Item / Category
        </label>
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
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Code, item, or category..."
            className="w-full border border-gray-300 dark:border-neutral-700 rounded-lg pl-9 pr-8 py-2.5 bg-white dark:bg-neutral-800 text-gray-900 dark:text-white text-sm"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
