'use client';

import { useEffect, useState, useCallback } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
  type ColumnDef,
} from '@tanstack/react-table';

interface UserRow {
  id: string;
  email: string;
  created_at: string;
  last_sign_in_at: string | null;
  subscription_status: string | null;
  plan_interval: string | null;
  subscription_end: string | null;
  resume_count: number;
}

const columnHelper = createColumnHelper<UserRow>();

const columns: ColumnDef<UserRow, any>[] = [
  columnHelper.accessor('email', { header: 'Email', cell: (info) => info.getValue() }),
  columnHelper.accessor('created_at', {
    header: 'Signed Up',
    cell: (info) => new Date(info.getValue()).toLocaleDateString(),
  }),
  columnHelper.accessor('subscription_status', {
    header: 'Status',
    cell: (info) => {
      const v = info.getValue();
      if (!v) return <span className="text-gray-400">Free</span>;
      const color = v === 'active' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700';
      return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${color}`}>{v}</span>;
    },
  }),
  columnHelper.accessor('plan_interval', {
    header: 'Plan',
    cell: (info) => info.getValue() || '—',
  }),
  columnHelper.accessor('subscription_end', {
    header: 'Sub Ends',
    cell: (info) => {
      const v = info.getValue();
      return v ? new Date(v).toLocaleDateString() : '—';
    },
  }),
  columnHelper.accessor('resume_count', { header: 'Resumes' }),
  columnHelper.accessor('last_sign_in_at', {
    header: 'Last Active',
    cell: (info) => {
      const v = info.getValue();
      return v ? new Date(v).toLocaleDateString() : 'Never';
    },
  }),
];

export default function UsersClient() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [sort, setSort] = useState('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pageSize = 20;

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        search,
        filter,
        sort,
        order,
      });
      const res = await fetch(`/api/admin/users?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      setUsers(json.users);
      setTotal(json.total);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [page, search, filter, sort, order]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // Debounce search
  const [searchInput, setSearchInput] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const table = useReactTable({
    data: users,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualSorting: true,
    manualPagination: true,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  function handleSort(columnId: string) {
    if (sort === columnId) {
      setOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    } else {
      setSort(columnId);
      setOrder('desc');
    }
    setPage(1);
  }

  return (
    <>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Users</h1>

      {/* Controls */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <input
          type="text"
          placeholder="Search by email..."
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm flex-1 outline-none focus:ring-2 focus:ring-blue-300"
        />
        <select
          value={filter}
          onChange={(e) => { setFilter(e.target.value); setPage(1); }}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="all">All users</option>
          <option value="free">Free</option>
          <option value="pro">Pro (active)</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {error && <p className="text-red-600 mb-4">Error: {error}</p>}

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id} className="border-b border-gray-100">
                {hg.headers.map((header) => (
                  <th
                    key={header.id}
                    className="text-left px-4 py-3 text-gray-500 font-medium cursor-pointer select-none hover:text-gray-700"
                    onClick={() => handleSort(header.column.id)}
                  >
                    {flexRender(header.column.columnDef.header, header.getContext())}
                    {sort === header.column.id && (
                      <span className="ml-1">{order === 'asc' ? '↑' : '↓'}</span>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="border-b border-gray-50">
                  {columns.map((_, ci) => (
                    <td key={ci} className="px-4 py-3">
                      <div className="h-4 w-20 bg-gray-100 rounded animate-pulse" />
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-b border-gray-50 hover:bg-gray-50">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-4 py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
        <span>{total} users total</span>
        <div className="flex items-center gap-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1 rounded border border-gray-300 disabled:opacity-40"
          >
            Prev
          </button>
          <span>Page {page} of {totalPages}</span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1 rounded border border-gray-300 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </>
  );
}
