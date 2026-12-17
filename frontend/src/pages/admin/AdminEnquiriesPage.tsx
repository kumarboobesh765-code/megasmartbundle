import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Inbox, Mail, RefreshCw, Search, Trash2, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, EmptyState } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { useAuth } from '@/context/AuthContext';
import { apiRequest } from '@/lib/api';

type EnquiryStatus = 'open' | 'replied' | 'closed';

interface SupportMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  order_number: string | null;
  message: string;
  status: EnquiryStatus;
  created_at: string;
}

export function AdminEnquiriesPage() {
  const { session } = useAuth();
  const token = session?.access_token;

  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | EnquiryStatus>('all');
  const [error, setError] = useState<string | null>(null);

  const loadMessages = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<{ messages: SupportMessage[] }>('/admin/support-messages', {
        token,
      });
      setMessages(res.messages || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load enquiries');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadMessages();
  }, [loadMessages]);

  const updateStatus = async (id: string, status: EnquiryStatus) => {
    if (!token) return;
    setError(null);
    try {
      await apiRequest(`/admin/support-messages/${id}`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update enquiry status');
    }
  };

  const deleteMessage = async (id: string) => {
    if (!token || !window.confirm('Delete this enquiry permanently?')) return;
    setError(null);
    try {
      await apiRequest(`/admin/support-messages/${id}`, { method: 'DELETE', token });
      setMessages((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete enquiry');
    }
  };

  const counts = useMemo(() => {
    return {
      all: messages.length,
      open: messages.filter((m) => m.status === 'open').length,
      replied: messages.filter((m) => m.status === 'replied').length,
      closed: messages.filter((m) => m.status === 'closed').length,
    };
  }, [messages]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        (m.order_number || '').toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, search, statusFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-extrabold text-slate-950">
            Support Enquiries
          </h1>
          <p className="text-sm text-slate-500">
            Customer questions submitted via the Contact Us page.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void loadMessages()}
          disabled={loading}
          className="shrink-0"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Search & Status Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative min-w-0 flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, subject, or order #..."
            className="pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(['all', 'open', 'replied', 'closed'] as const).map((tab) => (
            <Button
              key={tab}
              size="sm"
              variant={statusFilter === tab ? 'default' : 'outline'}
              onClick={() => setStatusFilter(tab)}
              className="capitalize"
            >
              {tab} ({counts[tab]})
            </Button>
          ))}
        </div>
      </div>

      {/* Enquiries List */}
      {loading ? (
        <Card className="p-8 text-center text-sm text-slate-500">Loading enquiries...</Card>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-7 w-7" />}
          title={messages.length === 0 ? 'No customer enquiries yet' : 'No matching enquiries'}
          description={
            messages.length === 0
              ? 'Submissions from /contact-us will appear here automatically.'
              : 'Try adjusting your search or status filter.'
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((item) => (
            <Card key={item.id} className="p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      variant={
                        item.status === 'open'
                          ? 'warning'
                          : item.status === 'replied'
                            ? 'default'
                            : 'success'
                      }
                    >
                      {item.status}
                    </Badge>
                    {item.order_number && (
                      <Badge variant="secondary">Order: {item.order_number}</Badge>
                    )}
                    <span className="text-xs text-slate-400">
                      {new Date(item.created_at).toLocaleString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  <h2 className="break-words text-base font-bold text-slate-950">
                    {item.subject}
                  </h2>

                  <p className="break-words text-xs text-slate-600">
                    From <strong className="text-slate-900">{item.name}</strong> (
                    <a
                      href={`mailto:${item.email}`}
                      className="break-all font-semibold text-indigo-600 hover:underline"
                    >
                      {item.email}
                    </a>
                    )
                  </p>

                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-sm leading-relaxed text-slate-700 whitespace-pre-line break-words">
                    {item.message}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                  <Button size="sm" variant="outline" asChild>
                    <a
                      href={`mailto:${item.email}?subject=${encodeURIComponent(`Re: ${item.subject}`)}`}
                    >
                      <Mail className="h-3.5 w-3.5" />
                      Reply Email
                    </a>
                  </Button>

                  {item.status !== 'replied' && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void updateStatus(item.id, 'replied')}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" />
                      Mark Replied
                    </Button>
                  )}

                  {item.status !== 'closed' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void updateStatus(item.id, 'closed')}
                    >
                      <XCircle className="h-3.5 w-3.5 text-emerald-600" />
                      Close
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => void updateStatus(item.id, 'open')}
                    >
                      Reopen
                    </Button>
                  )}

                  <Button
                    size="icon"
                    variant="ghost"
                    className="text-red-600"
                    onClick={() => void deleteMessage(item.id)}
                    title="Delete enquiry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
