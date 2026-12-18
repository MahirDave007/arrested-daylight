import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { MessageCircle, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import {
  AuthSignedIn,
  AuthSignedOut,
  AuthUserBadge,
  useAppAuth,
} from '../components/auth/ClerkAuthProvider';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
const STATUSES = ['new', 'contacted', 'closed'];
const STATUS_STYLE = {
  new: 'bg-red-100 text-red-700',
  contacted: 'bg-amber-100 text-amber-700',
  closed: 'bg-green-100 text-green-700',
};

const whatsappLink = (i) => {
  let digits = (i.phone || '').replace(/\D/g, '').replace(/^0+/, '');
  if (digits.length === 10) digits = `91${digits}`;
  const topic = i.signageType ? ` about ${i.signageType}` : '';
  const text = `Hello ${i.name}, this is Arrested Daylight. Thank you for your inquiry${topic}. How can we help you?`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
};

const formatDate = (iso) =>
  new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });

const InquiryList = () => {
  const { getToken } = useAppAuth();
  const [items, setItems] = useState(null);
  const [denied, setDenied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [params] = useSearchParams();
  const focusId = params.get('inquiry');

  const authHeaders = useCallback(async (extra = {}) => {
    const token = await getToken();
    const headers = { ...extra };
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  }, [getToken]);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetch(`${API}/admin/inquiries`, {
        headers: await authHeaders(),
        credentials: 'include',
      });
      if (res.status === 403) return setDenied(true);
      if (!res.ok) return toast.error('Could not load inquiries');
      setItems(await res.json());
    } finally {
      if (manual) setRefreshing(false);
    }
  }, [authHeaders]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (items && focusId) {
      document.querySelector(`[data-testid="inquiry-${focusId}"]`)?.scrollIntoView({ block: 'center' });
    }
  }, [items, focusId]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');
    return (items || []).filter((i) => {
      if (statusFilter !== 'all' && (i.status || 'new') !== statusFilter) return false;
      if (!q) return true;
      return (
        (i.name || '').toLowerCase().includes(q) ||
        (qDigits && (i.phone || '').replace(/\D/g, '').includes(qDigits))
      );
    });
  }, [items, query, statusFilter]);

  const counts = useMemo(() => {
    const c = { all: (items || []).length, new: 0, contacted: 0, closed: 0 };
    (items || []).forEach((i) => {
      c[i.status || 'new'] += 1;
    });
    return c;
  }, [items]);

  const changeStatus = async (id, status) => {
    const res = await fetch(`${API}/admin/inquiries/${id}`, {
      method: 'PATCH',
      headers: await authHeaders({ 'Content-Type': 'application/json' }),
      credentials: 'include',
      body: JSON.stringify({ status }),
    });
    if (!res.ok) return toast.error('Could not update status');
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
  };

  if (denied) {
    return (
      <p className="p-8 text-slate-700" data-testid="admin-denied">
        This account is not allowed to view inquiries. Sign in with the owner Google account.
      </p>
    );
  }
  if (!items) return <p className="p-8 text-slate-500">Loading...</p>;

  return (
    <div className="space-y-5" data-testid="inquiry-list">
      {/* Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: 'all', label: 'Total Inquiries', accent: 'border-slate-700 text-slate-800' },
          { key: 'new', label: 'New', accent: 'border-red-600 text-red-600' },
          { key: 'contacted', label: 'Contacted', accent: 'border-amber-500 text-amber-600' },
          { key: 'closed', label: 'Closed', accent: 'border-green-600 text-green-600' },
        ].map((card) => (
          <button
            key={card.key}
            type="button"
            onClick={() => setStatusFilter(card.key)}
            className={`bg-white rounded-xl border border-slate-200 border-t-4 ${card.accent} p-4 text-left shadow-sm hover:shadow transition-shadow`}
          >
            <div className="text-2xl font-bold">{counts[card.key]}</div>
            <div className="text-xs font-medium text-slate-500 mt-0.5">{card.label}</div>
          </button>
        ))}
      </div>

      {/* Search & Filter Toolbar */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or phone"
              data-testid="inquiry-search-input"
              className="w-full pl-10 pr-3 py-2 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <button
            type="button"
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
            Refresh
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {['all', ...STATUSES].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              data-testid={`inquiry-filter-${s}`}
              className={`text-sm px-3 py-1 rounded-full border capitalize ${
                statusFilter === s
                  ? 'bg-red-600 border-red-600 text-white'
                  : 'bg-white border-slate-300 text-slate-600 hover:border-red-400'
              }`}
            >
              {s} ({counts[s]})
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 && (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-slate-500" data-testid="admin-empty">
          No inquiries yet.
        </div>
      )}

      {items.length > 0 && visible.length === 0 && (
        <p className="p-6 text-center text-slate-500" data-testid="inquiry-no-match">
          No inquiries match your search.
        </p>
      )}

      {visible.map((i) => (
        <div
          key={i.id}
          className={`bg-white rounded-xl border p-5 shadow-sm ${
            focusId === i.id ? 'border-red-500 ring-2 ring-red-200' : 'border-slate-200'
          }`}
          data-testid={`inquiry-${i.id}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
            <div>
              <h3 className="font-semibold text-slate-800 text-lg">{i.name}</h3>
              <p className="text-sm text-slate-500">{formatDate(i.created_at)}</p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`text-xs px-2.5 py-1 rounded-full ${
                  i.email_sent ? 'bg-slate-100 text-slate-600' : 'bg-red-50 text-red-600'
                }`}
              >
                {i.email_sent ? 'Email sent' : 'Email not sent'}
              </span>
              <select
                value={i.status || 'new'}
                onChange={(e) => changeStatus(i.id, e.target.value)}
                data-testid={`inquiry-status-${i.id}`}
                className={`text-sm font-medium rounded-full px-3 py-1 border-0 ${
                  STATUS_STYLE[i.status || 'new']
                }`}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="text-sm text-slate-600 grid sm:grid-cols-2 gap-1 mb-3">
            <a href={`mailto:${i.email}`} className="text-red-600 hover:underline break-all">
              {i.email}
            </a>
            <a href={`tel:${i.phone}`} className="text-red-600 hover:underline">
              {i.phone}
            </a>
            {i.company && <span>Company: {i.company}</span>}
            {i.signageType && <span>Type: {i.signageType}</span>}
          </div>

          <p className="text-slate-800 whitespace-pre-wrap text-sm mb-4">{i.message}</p>

          <a
            href={whatsappLink(i)}
            target="_blank"
            rel="noopener noreferrer"
            data-testid={`inquiry-whatsapp-${i.id}`}
            className="inline-flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white text-sm font-semibold px-4 py-2 rounded-md"
          >
            <MessageCircle size={16} /> Reply on WhatsApp
          </a>
        </div>
      ))}
    </div>
  );
};

const AdminDashboard = () => {
  const { pathname, search } = useLocation();
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-slate-900 text-white shadow">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/arrested-daylight-logo.png"
              alt="Arrested Daylight"
              className="h-10 w-auto hidden sm:block"
            />
            <h1 className="text-xl font-bold">Inquiries Dashboard</h1>
          </div>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-sm text-slate-300 hover:text-white">
              View website
            </Link>
            <AuthUserBadge />
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        <AuthSignedIn>
          <InquiryList />
        </AuthSignedIn>
        <AuthSignedOut>
          <Navigate to={`/sign-in?redirect_url=${encodeURIComponent(pathname + search)}`} replace />
        </AuthSignedOut>
      </main>
    </div>
  );
};

export default AdminDashboard;
