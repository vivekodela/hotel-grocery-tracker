import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-xl shadow-md p-8 text-center space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Hotel Grocery Inventory</h1>
          <p className="text-sm text-gray-500 mt-1">Select an option to continue</p>
        </div>

        <div className="space-y-4">
          <Link
            href="/upload"
            className="block w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg shadow transition"
          >
            Upload Stock
            <span className="block text-xs font-normal text-blue-100 mt-1">
              Enter new or edit existing daily stock
            </span>
          </Link>

          <Link
            href="/view"
            className="block w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-4 px-6 rounded-lg shadow transition"
          >
            View Stock
            <span className="block text-xs font-normal text-emerald-100 mt-1">
              View daily stock reports by branch
            </span>
          </Link>
        </div>
      </div>
    </main>
  );
}
