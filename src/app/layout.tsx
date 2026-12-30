import type { Metadata } from 'next';
import './globals.css';
import AuthGuard from '@/components/AuthGuard';

export const metadata: Metadata = {
  title: 'Hotel Grocery Stock Tracker',
  description: 'Daily grocery stock management across hotel branches',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-gray-100 text-gray-900 min-h-screen antialiased">
        <AuthGuard>{children}</AuthGuard>
      </body>
    </html>
  );
}
