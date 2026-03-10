import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getServerUser } from '@/lib/getServerUser';
import { verifyAdmin } from '@/lib/adminAuth';
import AdminSidebar from '@/components/admin/AdminSidebar';

export const metadata = {
  title: 'Admin — EasyResume',
};

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { user } = await getServerUser();
  if (!user) redirect('/');

  const isAdmin = await verifyAdmin(user.id);
  if (!isAdmin) redirect('/');

  return (
    <div className="flex h-screen bg-gray-50">
      <AdminSidebar />
      <main className="flex-1 overflow-y-auto p-6 md:p-8">{children}</main>
    </div>
  );
}
