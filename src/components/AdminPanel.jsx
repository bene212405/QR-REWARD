import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Copy,
  Download,
  Eye,
  Gift,
  LayoutGrid,
  Lock,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
function formatValidityShort(days) {
  const n = Number(days ?? 365);
  if (n <= 0) return null;
  if (n === 365) return '1 year';
  if (n === 730) return '2 years';
  if (n === 180) return '6 months';
  if (n === 90) return '90 days';
  return `${n} days`;
}

function formatShortDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

function formatDateTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

const AUDIT_META = {
  CUSTOMER_REGISTERED: { label: 'Customer Registered', group: 'customers', bg: '#E6EDE0', color: '#4B603E' },
  QR_STAMP_CLAIMED: { label: 'QR Stamp Claimed', group: 'stamps', bg: '#E6EDE0', color: '#4B603E' },
  MANUAL_STAMP_ADDED: { label: 'Manual Stamp', group: 'stamps', bg: '#EDE4D3', color: '#5D483A' },
  STAMP_UNDONE: { label: 'Stamp Undone', group: 'stamps', bg: '#FDF1EF', color: '#9E3B31' },
  MINI_REWARD_CLAIMED: { label: '3rd Mini Claimed', group: 'rewards', bg: '#E6EDE0', color: '#3F5234' },
  REWARD_REDEEMED: { label: 'Reward Redeemed', group: 'rewards', bg: '#FDF3DC', color: '#8F5D12' },
  QR_CODES_GENERATED: { label: 'QR Generated', group: 'codes', bg: '#EDE4D3', color: '#5D483A' },
  QR_CODE_DELETED: { label: 'QR Deleted', group: 'codes', bg: '#FDF1EF', color: '#9E3B31' },
  CUSTOMER_DELETED: { label: 'Customer Deleted', group: 'customers', bg: '#FDF1EF', color: '#9E3B31' },
  ORDER_ADDED: { label: 'Order Listed', group: 'orders', bg: '#EDE4D3', color: '#5D483A' },
  ORDER_DONE: { label: 'Order Done', group: 'orders', bg: '#E6EDE0', color: '#3F5234' },
  ORDER_REOPENED: { label: 'Order Reopened', group: 'orders', bg: '#FDF3DC', color: '#8F5D12' },
  ORDER_DELETED: { label: 'Order Removed', group: 'orders', bg: '#FDF1EF', color: '#9E3B31' },
  SETTINGS_UPDATED: { label: 'Settings Updated', group: 'system', bg: '#EFE7D8', color: '#6B574C' },
  CARD_EXPIRED: { label: 'Card Expired', group: 'system', bg: '#FDF1EF', color: '#9E3B31' },
  REWARD_EXPIRED: { label: 'Reward Expired', group: 'system', bg: '#FDF1EF', color: '#9E3B31' },
};

function toLocalYmd(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDeadlineDate(ymd) {
  if (!ymd) return '';
  const parts = String(ymd).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return ymd;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getDeadlineBadge(deadline, done) {
  if (done) {
    return {
      label: deadline ? `Nagawa na (${formatDeadlineDate(deadline)})` : 'Nagawa na',
      bg: 'var(--sage-soft)',
      color: '#3F5234',
      border: '#A6BA96',
      urgency: 99,
    };
  }
  if (!deadline) {
    return {
      label: 'No deadline',
      bg: '#EFE7D8',
      color: 'var(--cocoa)',
      border: 'var(--kraft-border)',
      urgency: 4,
    };
  }
  const today = new Date();
  const todayStr = toLocalYmd(today);
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const tomorrowStr = toLocalYmd(tomorrow);

  if (deadline < todayStr) {
    return {
      label: `Overdue • ${formatDeadlineDate(deadline)}`,
      bg: '#FDF1EF',
      color: '#B54D42',
      border: '#E0B4AE',
      urgency: 0,
    };
  }
  if (deadline === todayStr) {
    return {
      label: `Due Today • ${formatDeadlineDate(deadline)}`,
      bg: '#FDF3DC',
      color: '#9D6A1A',
      border: '#D79734',
      urgency: 1,
    };
  }
  if (deadline === tomorrowStr) {
    return {
      label: `Due Tomorrow • ${formatDeadlineDate(deadline)}`,
      bg: '#FEF6DF',
      color: '#8C5B12',
      border: '#E1BD75',
      urgency: 2,
    };
  }
  return {
    label: `Deadline: ${formatDeadlineDate(deadline)}`,
    bg: '#F4EDE1',
    color: 'var(--espresso)',
    border: 'var(--kraft-border)',
    urgency: 3,
  };
}

function LandscapeThankYouCard({ entry, qrDataUrl, settings, compact = false }) {
  const shopName = settings?.shopName || 'FuzzMade by JY';
  const qrSize = compact ? 74 : 92;
  const logoSize = compact ? 32 : 38;
  const validityLabel = formatValidityShort(settings?.cardValidityDays ?? 365);

  return (
    <div className="thankyou-card-landscape">
      {/* Left Side: Brand, Thank You Message & Reward Info */}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: compact ? '4px' : '6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
          <div
            style={{
              width: `${logoSize}px`,
              height: `${logoSize}px`,
              borderRadius: '50%',
              overflow: 'hidden',
              backgroundColor: '#EDE4D3',
              border: '1.5px solid #C8B39B',
              flexShrink: 0,
            }}
          >
            <img
              src="/logo.jpg"
              alt={shopName}
              style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
            />
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              className="font-serif-brand"
              style={{
                fontSize: compact ? '1.08rem' : '1.28rem',
                fontWeight: 700,
                color: '#3F3028',
                lineHeight: 1.02,
              }}
            >
              {shopName}
            </div>
            <div
              style={{
                fontSize: compact ? '0.52rem' : '0.58rem',
                letterSpacing: '0.1em',
                color: '#9A7E63',
                fontWeight: 700,
                textTransform: 'uppercase',
                marginTop: '2px',
              }}
            >
              Handcrafted with Love
            </div>
          </div>
        </div>

        <div>
          <div
            style={{
              fontSize: compact ? '0.68rem' : '0.78rem',
              fontWeight: 800,
              color: '#617454',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            Thank You So Much!!!
          </div>
          <div style={{ fontSize: compact ? '0.65rem' : '0.73rem', color: '#43342C', marginTop: '2px', lineHeight: 1.3 }}>
            Scan the QR to collect <strong>1 Bouquet Stamp</strong>.
          </div>
        </div>

        <div
          style={{
            paddingTop: compact ? '4px' : '5px',
            borderTop: '1px dashed #D4C1A8',
            fontSize: compact ? '0.6rem' : '0.67rem',
            color: '#6B574C',
            lineHeight: 1.3,
          }}
        >
          <div>
            6/6 Reward: <strong>{settings?.final6Reward}</strong>
          </div>
          {validityLabel && (
            <div style={{ marginTop: '1px', fontSize: compact ? '0.56rem' : '0.62rem', color: '#8A7058', fontWeight: 600 }}>
              Card valid for {validityLabel}
            </div>
          )}
          {(() => {
            const customNote =
              entry.orderNote && entry.orderNote !== 'Online Bouquet Order' ? entry.orderNote : '';
            const metaLine = [customNote, entry.customerHint].filter(Boolean).join(' • ');
            return metaLine ? <div style={{ marginTop: '2px', opacity: 0.9 }}>{metaLine}</div> : null;
          })()}
        </div>
      </div>

      {/* Right Side: Small QR + Claim Code */}
      <div
        style={{
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          paddingLeft: compact ? '6px' : '8px',
          borderLeft: '1px dashed #D4C1A8',
        }}
      >
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`QR code for ${entry.code}`}
            style={{
              width: `${qrSize}px`,
              height: `${qrSize}px`,
              borderRadius: '8px',
              border: '1.5px solid #D4C1A8',
              padding: '2px',
              background: '#FAF6EE',
              display: 'block',
            }}
          />
        ) : (
          <div
            style={{
              width: `${qrSize}px`,
              height: `${qrSize}px`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.65rem',
              color: 'var(--cocoa)',
            }}
          >
            QR...
          </div>
        )}
        <div
          style={{
            marginTop: '4px',
            fontSize: compact ? '0.64rem' : '0.72rem',
            fontWeight: 800,
            letterSpacing: '0.06em',
            color: '#3F3028',
          }}
        >
          {entry.code}
        </div>
      </div>
    </div>
  );
}

export function AdminPanel({ onSettingsUpdated }) {
  const [pinInput, setPinInput] = useState('');
  const [adminPin, setAdminPin] = useState(() => sessionStorage.getItem('fuzzmade_admin_pin') || '');
  const [authError, setAuthError] = useState('');
  const [tab, setTab] = useState('codes');

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);

  // Order QR generator state
  const [orderNote, setOrderNote] = useState('');
  const [customerHint, setCustomerHint] = useState('');
  const [batchCountInput, setBatchCountInput] = useState('1');
  const [codeSection, setCodeSection] = useState('active'); // 'active' | 'claimed'
  const [codeSearch, setCodeSearch] = useState('');
  const [codePage, setCodePage] = useState(1);
  const [selectedCode, setSelectedCode] = useState(null);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [selectedQrUrl, setSelectedQrUrl] = useState('');
  const [printBatchCodes, setPrintBatchCodes] = useState([]);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [printQtyInput, setPrintQtyInput] = useState('9');
  const [bulkPerPage, setBulkPerPage] = useState(9); // 4, 6, or 9 slips per A4 page
  const [bulkQrMap, setBulkQrMap] = useState({});
  const [printMode, setPrintMode] = useState('single'); // 'single' | 'bulk'
  const [shopQrUrl, setShopQrUrl] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const [toast, setToast] = useState(null); // { type: 'ok' | 'err', text: string }

  // Customer management & per-customer order checklist state
  const [searchQuery, setSearchQuery] = useState('');
  const [customerFilter, setCustomerFilter] = useState('all'); // 'all' | 'pending' | 'urgent'
  const [customerViewMode, setCustomerViewMode] = useState('by-customer'); // 'by-customer' | 'deadlines'
  const [customerPage, setCustomerPage] = useState(1);
  const [expandedCustomerPhone, setExpandedCustomerPhone] = useState(null);
  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustName, setNewCustName] = useState('');
  const [newCustPhone, setNewCustPhone] = useState('');
  const [newCustSocial, setNewCustSocial] = useState('');
  const [orderDraftByPhone, setOrderDraftByPhone] = useState({});
  const [manualNoteByPhone, setManualNoteByPhone] = useState({});

  // Audit records state
  const [auditFilter, setAuditFilter] = useState('all'); // 'all' | 'stamps' | 'rewards' | 'codes' | 'customers' | 'system'
  const [auditSearch, setAuditSearch] = useState('');

  const showToast = (text, type = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 2800);
  };

  // Settings form state
  const [settingsForm, setSettingsForm] = useState(null);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const fetchOverview = async (pin) => {
    setLoading(true);
    setAuthError('');
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { 'x-admin-pin': pin },
      });
      if (res.status === 401) {
        sessionStorage.removeItem('fuzzmade_admin_pin');
        setAdminPin('');
        setAuthError('Invalid PIN!!!.');
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || `Server error (${res.status}). Check database setup.`);
        return;
      }
      setOverview(data);
      setSettingsForm(data.settings);
      sessionStorage.setItem('fuzzmade_admin_pin', pin);
      setAdminPin(pin);

      // Select first active code if none selected
      if (!selectedCode && data.claimCodes?.length) {
        const firstActive = data.claimCodes.find((c) => c.status === 'active') || data.claimCodes[0];
        setSelectedCode(firstActive);
      }
    } catch {
      setAuthError('Could not connect to server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminPin) {
      fetchOverview(adminPin);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!selectedCode || !originUrl) return;
    const url = `${originUrl}/?claim=${encodeURIComponent(selectedCode.code)}`;
    fetch(`/api/qr?text=${encodeURIComponent(url)}`)
      .then((r) => r.json())
      .then((d) => setSelectedQrUrl(d.dataUrl || ''))
      .catch(() => {});
  }, [selectedCode, originUrl]);

  useEffect(() => {
    if (!originUrl || !adminPin) return;
    fetch(`/api/qr?text=${encodeURIComponent(originUrl)}`)
      .then((r) => r.json())
      .then((d) => setShopQrUrl(d.dataUrl || ''))
      .catch(() => {});
  }, [originUrl, adminPin]);

  useEffect(() => {
    if (!originUrl || printBatchCodes.length === 0) return;
    let cancelled = false;
    const missing = printBatchCodes.filter((code) => !bulkQrMap[code]);
    if (missing.length === 0) return;

    Promise.all(
      missing.map(async (code) => {
        const url = `${originUrl}/?claim=${encodeURIComponent(code)}`;
        const dataUrl = await QRCode.toDataURL(url, {
          width: 360,
          margin: 1,
          color: {
            dark: '#4A3B32',
            light: '#FAF6EE',
          },
        });
        return [code, dataUrl];
      })
    )
      .then((entries) => {
        if (cancelled) return;
        setBulkQrMap((prev) => {
          const next = { ...prev };
          for (const [code, dataUrl] of entries) {
            next[code] = dataUrl;
          }
          return next;
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [printBatchCodes, originUrl, bulkQrMap]);

  const openQrModal = (entry) => {
    setSelectedCode(entry);
    setIsQrModalOpen(true);
  };

  useEffect(() => {
    if (!isQrModalOpen && !isBulkModalOpen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsQrModalOpen(false);
        setIsBulkModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isQrModalOpen, isBulkModalOpen]);

  const triggerPrint = (mode) => {
    setPrintMode(mode);
    setTimeout(() => {
      window.print();
    }, 80);
  };

  const pickBestLayout = (count) => {
    if (count <= 4) return 4;
    if (count <= 6) return 6;
    return 9;
  };

  const openBulkPrintForLatest = (requestedQty) => {
    const activeCodes = (overview?.claimCodes || [])
      .filter((c) => c.status === 'active')
      .map((c) => c.code);
    if (activeCodes.length === 0) {
      showToast('No active QR codes available to print.', 'err');
      return;
    }
    const qty = Math.min(Math.max(Number(requestedQty) || 1, 1), activeCodes.length);
    const chosen = activeCodes.slice(0, qty);
    setPrintBatchCodes(chosen);
    setBulkPerPage(pickBestLayout(chosen.length));
    setIsBulkModalOpen(true);
  };

  const handleLogin = (e) => {
    e.preventDefault();
    fetchOverview(pinInput.trim());
  };

  const handleGenerateCode = async (e) => {
    e.preventDefault();
    const count = Math.min(Math.max(Number(batchCountInput) || 1, 1), 36);
    const res = await fetch('/api/admin/codes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify({ orderNote, customerHint, count }),
    });
    if (res.ok) {
      const data = await res.json();
      setOrderNote('');
      setCustomerHint('');
      setCodeSection('active');
      setCodePage(1);
      if (data.created?.length === 1 && data.created[0]) {
        openQrModal(data.created[0]);
      } else if (data.created?.length > 1) {
        const codes = data.created.map((c) => c.code);
        setSelectedCode(data.created[0]);
        setPrintBatchCodes(codes);
        setBulkPerPage(pickBestLayout(codes.length));
        setIsBulkModalOpen(true);
      }
      showToast(`Generated ${data.created?.length || 1} claim QR code(s).`);
      fetchOverview(adminPin);
    }
  };

  const handleDeleteCode = async (code) => {
    await fetch(`/api/admin/codes/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': adminPin },
    });
    if (selectedCode?.code === code) {
      setSelectedCode(null);
      setIsQrModalOpen(false);
    }
    setPrintBatchCodes((prev) => prev.filter((c) => c !== code));
    showToast(`Deleted code ${code}.`);
    fetchOverview(adminPin);
  };

  const handleManualStamp = async (phone) => {
    const note = manualNoteByPhone[phone] || 'Online Bouquet Order';
    const res = await fetch(`/api/admin/customers/${encodeURIComponent(phone)}/stamp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify({ note }),
    });
    if (res.ok) {
      setManualNoteByPhone((prev) => ({ ...prev, [phone]: '' }));
      showToast('Added +1 flower stamp!');
      fetchOverview(adminPin);
    } else {
      const err = await res.json();
      showToast(err.error || 'Could not add stamp.', 'err');
    }
  };

  const handleClaimMini = async (customer) => {
    if (!window.confirm(`Mark 3rd Purchase Mini-Freebie as claimed for ${customer.name}?`)) return;
    const res = await fetch(`/api/admin/customers/${encodeURIComponent(customer.phone)}/claim-mini`, {
      method: 'POST',
      headers: { 'x-admin-pin': adminPin },
    });
    if (res.ok) {
      showToast(`Marked 3rd mini-freebie claimed for ${customer.name}.`);
      fetchOverview(adminPin);
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || 'Could not mark mini-freebie claimed.', 'err');
    }
  };

  const handleUndoStamp = async (phone) => {
    await fetch(`/api/admin/customers/${encodeURIComponent(phone)}/undo`, {
      method: 'POST',
      headers: { 'x-admin-pin': adminPin },
    });
    showToast('Removed last flower stamp.');
    fetchOverview(adminPin);
  };

  const handleRedeem = async (phone) => {
    if (!window.confirm('Mark this 6/6 Flower Reward as redeemed and start a fresh flower card?')) return;
    await fetch(`/api/admin/customers/${encodeURIComponent(phone)}/redeem`, {
      method: 'POST',
      headers: { 'x-admin-pin': adminPin },
    });
    showToast('Reward redeemed! Customer started a fresh flower card.');
    fetchOverview(adminPin);
  };

  const handleDeleteCustomer = async (customer) => {
    if (!window.confirm(`Remove ${customer.name} (${customer.phone}) from your loyalty list?`)) return;
    await fetch(`/api/admin/customers/${encodeURIComponent(customer.phone)}`, {
      method: 'DELETE',
      headers: { 'x-admin-pin': adminPin },
    });
    showToast(`Removed ${customer.name}.`);
    fetchOverview(adminPin);
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/customers', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify({
        name: newCustName,
        phone: newCustPhone,
        socialHandle: newCustSocial,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Could not add customer.', 'err');
      return;
    }
    setNewCustName('');
    setNewCustPhone('');
    setNewCustSocial('');
    setShowAddCustomer(false);
    setCustomerPage(1);
    setExpandedCustomerPhone(data.customer.phone);
    showToast(`Added ${data.customer.name}! You can now list their orders below.`);
    fetchOverview(adminPin);
  };

  const handleAddOrder = async (e, phone) => {
    e.preventDefault();
    const draft = orderDraftByPhone[phone] || {};
    const item = String(draft.item || '').trim();
    const deadline = String(draft.deadline || '').trim();
    if (!item) {
      showToast('Enter the order item first.', 'err');
      return;
    }
    const res = await fetch(`/api/admin/customers/${encodeURIComponent(phone)}/orders`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify({ item, deadline }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || 'Could not add order.', 'err');
      return;
    }
    setOrderDraftByPhone((prev) => ({ ...prev, [phone]: { item: '', deadline: '' } }));
    showToast(`Listed order "${item}".`);
    fetchOverview(adminPin);
  };

  const handleToggleOrder = async (phone, order) => {
    const res = await fetch(
      `/api/admin/customers/${encodeURIComponent(phone)}/orders/${encodeURIComponent(order.id)}`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': adminPin,
        },
        body: JSON.stringify({ done: !order.done }),
      }
    );
    if (res.ok) {
      showToast(!order.done ? `Marked "${order.item}" as done!` : `Reopened "${order.item}".`);
      fetchOverview(adminPin);
    }
  };

  const handleDeleteOrder = async (phone, order) => {
    const res = await fetch(
      `/api/admin/customers/${encodeURIComponent(phone)}/orders/${encodeURIComponent(order.id)}`,
      {
        method: 'DELETE',
        headers: { 'x-admin-pin': adminPin },
      }
    );
    if (res.ok) {
      showToast(`Removed order "${order.item}".`);
      fetchOverview(adminPin);
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify(settingsForm),
    });
    if (res.ok) {
      const data = await res.json();
      sessionStorage.setItem('fuzzmade_admin_pin', data.settings.adminPin);
      setAdminPin(data.settings.adminPin);
      setSettingsSaved(true);
      setTimeout(() => setSettingsSaved(false), 2000);
      onSettingsUpdated?.();
      fetchOverview(data.settings.adminPin);
    }
  };

  const copyText = async (text, id) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 2000);
    } catch {
      // ignore
    }
  };

  const downloadDataUrl = (dataUrl, filename) => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  };

  const exportCustomersExcelCsv = (customersList) => {
    const escape = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const row = (cols) => cols.map(escape).join(',');
    const lines = [];

    // Section 1: Customer List Summary
    lines.push(row(['=== CUSTOMER LIST ===']));
    lines.push(
      row([
        'Customer Name',
        'Mobile Number',
        'FB / IG Handle',
        'Occasion / Note',
        'Current Stamps',
        'Completed Bouquets',
        'Pending Orders',
        'Completed Orders',
        '3rd Mini Status',
        '6/6 Reward Voucher',
        'Card / Reward Expiry',
        'Joined Date',
      ])
    );
    for (const c of customersList) {
      const stamps = c.stamps || [];
      const orders = c.orders || [];
      const pendingOrders = orders.filter((o) => !o.done).length;
      const doneOrders = orders.filter((o) => o.done).length;
      const miniStatus =
        stamps.length >= 3
          ? c.miniRewardClaimed
            ? `Claimed (${formatShortDate(c.miniRewardClaimedAt) || 'Yes'})`
            : `Ready (${c.miniRewardVoucher || 'Pending'})`
          : 'Not yet';
      const expiry =
        stamps.length >= 6 && c.rewardExpiresAt
          ? `Reward until ${formatShortDate(c.rewardExpiresAt)}`
          : c.cardExpiresAt
            ? `Card until ${formatShortDate(c.cardExpiresAt)}`
            : 'No expiry';
      lines.push(
        row([
          c.name,
          c.phone,
          c.socialHandle || '',
          c.occasionNote || '',
          `${stamps.length}/6`,
          c.completedFlowers || 0,
          pendingOrders,
          doneOrders,
          miniStatus,
          c.rewardVoucher || '',
          expiry,
          formatDateTime(c.createdAt),
        ])
      );
    }

    // Section 2: Orders & Checklist
    lines.push('');
    lines.push(row(['=== ORDERS & CHECKLIST ===']));
    lines.push(
      row(['Customer Name', 'Mobile Number', 'Order Details', 'Status', 'Deadline', 'Added At', 'Completed At'])
    );
    let hasAnyOrders = false;
    for (const c of customersList) {
      for (const o of c.orders || []) {
        hasAnyOrders = true;
        lines.push(
          row([
            c.name,
            c.phone,
            o.item,
            o.done ? 'Nagawa na (Done)' : 'Pending',
            o.deadline || 'No deadline',
            formatDateTime(o.createdAt),
            o.completedAt ? formatDateTime(o.completedAt) : '',
          ])
        );
      }
    }
    if (!hasAnyOrders) {
      lines.push(row(['No orders listed yet.']));
    }

    // Section 3: Stamps History
    lines.push('');
    lines.push(row(['=== STAMPS HISTORY ===']));
    lines.push(row(['Customer Name', 'Mobile Number', 'Stamp #', 'Source', 'Claim Code', 'Order Note', 'Stamped At']));
    let hasAnyStamps = false;
    for (const c of customersList) {
      (c.stamps || []).forEach((st, idx) => {
        hasAnyStamps = true;
        lines.push(
          row([
            c.name,
            c.phone,
            `#${idx + 1}`,
            st.source === 'qr-claim' ? 'QR Claim' : 'Manual',
            st.code || '',
            st.note || '',
            formatDateTime(st.stampedAt),
          ])
        );
      });
    }
    if (!hasAnyStamps) {
      lines.push(row(['No active stamps yet.']));
    }

    // UTF-8 BOM so Microsoft Excel opens special characters cleanly
    const csvContent = '\uFEFF' + lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fuzzmade-customers-orders-stamps-${toLocalYmd(new Date())}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${customersList.length} customer(s), orders, & stamps for Excel.`);
  };

  if (adminPin && !overview) {
    return (
      <div className="brand-card" style={{ padding: '28px 22px', maxWidth: '420px', margin: '0 auto', textAlign: 'center' }}>
        <div
          style={{
            width: '46px',
            height: '46px',
            borderRadius: '14px',
            background: 'var(--bg-kraft)',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '10px',
          }}
        >
          <Sparkles size={20} color="var(--espresso)" />
        </div>
        <h2 className="font-serif-brand" style={{ margin: 0, fontSize: '1.5rem' }}>
          {authError ? 'Unable to Load Dashboard' : 'Loading Seller Dashboard...'}
        </h2>
        <p style={{ margin: '6px 0 0', fontSize: '0.84rem', color: authError ? 'var(--danger)' : 'var(--cocoa)' }}>
          {authError || 'Syncing your orders, customers, and QR codes.'}
        </p>
        {authError && (
          <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '14px', flexWrap: 'wrap' }}>
            <button type="button" className="btn-primary" onClick={() => fetchOverview(adminPin)}>
              Retry
            </button>
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                sessionStorage.removeItem('fuzzmade_admin_pin');
                setAdminPin('');
                setAuthError('');
              }}
            >
              Back to PIN Login
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!adminPin) {
    return (
      <div className="brand-card" style={{ padding: '28px 22px', maxWidth: '420px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '18px' }}>
          <div
            style={{
              width: '46px',
              height: '46px',
              borderRadius: '14px',
              background: 'var(--bg-kraft)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: '10px',
            }}
          >
            <Lock size={22} color="var(--espresso)" />
          </div>
          <h2 className="font-serif-brand" style={{ margin: 0, fontSize: '1.6rem' }}>
            Seller Admin Access
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--cocoa)' }}>
            Generate delivery claim QRs, stamp orders, & manage rewards.
          </p>
        </div>

        <form onSubmit={handleLogin} style={{ display: 'grid', gap: '12px' }}>
          <input
            type="password"
            inputMode="numeric"
            placeholder="Enter Secret PIN"
            className="input-field"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            required
          />
          {authError && (
            <div style={{ fontSize: '0.82rem', color: 'var(--danger)', fontWeight: 600 }}>{authError}</div>
          )}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Checking...' : 'Unlock Seller Dashboard'}
          </button>
        </form>
      </div>
    );
  }

  const filteredCustomers = (overview.customers || []).filter((c) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.phone.toLowerCase().includes(q) ||
      (c.socialHandle || '').toLowerCase().includes(q) ||
      (c.orders || []).some((o) => String(o.item || '').toLowerCase().includes(q))
    );
  });

  const claimUrl = selectedCode ? `${originUrl}/?claim=${encodeURIComponent(selectedCode.code)}` : '';
  const messengerMsg = selectedCode
    ? `Thank you for ordering from ${overview.settings.shopName}! 💐\n\nCollect your Bouquet Flower Stamp here (no app needed!):\n${claimUrl}\n\nClaim Code: ${selectedCode.code}\nCollect 5 flowers + the 6th center bloom to unlock: ${overview.settings.final6Reward}`
    : '';

  return (
    <div style={{ display: 'grid', gap: '16px' }}>
      <style>{`@page { size: A4 ${printMode === 'bulk' && bulkPerPage === 9 ? 'landscape' : 'portrait'}; margin: 7mm; }`}</style>
      {toast && (
        <div
          className="brand-card no-print bloom-pop"
          style={{
            padding: '11px 15px',
            background: toast.type === 'err' ? '#FDF1EF' : 'var(--sage-soft)',
            borderColor: toast.type === 'err' ? '#E0B4AE' : '#A6BA96',
            color: toast.type === 'err' ? 'var(--danger)' : '#394A2F',
            fontSize: '0.84rem',
            fontWeight: 700,
          }}
        >
          {toast.text}
        </div>
      )}

      {overview.storageMode === 'ephemeral-tmp' ? (
        <div
          className="brand-card no-print"
          style={{
            padding: '13px 16px',
            background: '#FDF1EF',
            borderColor: '#E0B4AE',
            fontSize: '0.82rem',
            color: '#7E2E26',
          }}
        >
          <strong>Temporary Storage Mode:</strong> No cloud database connected yet, so QR codes &amp; stamps cannot sync
          across requests. Add both Supabase URL &amp; Key in Vercel &rarr; <em>Settings &rarr; Environment Variables</em>,
          then click <strong>Redeploy</strong>.
          <div style={{ marginTop: '6px', fontSize: '0.76rem', opacity: 0.9 }}>
            Detected DB env vars in this build:{' '}
            <code>
              {overview.detectedDbEnvNames?.length
                ? overview.detectedDbEnvNames.join(', ')
                : 'None (Redeploy needed after saving variables)'}
            </code>
          </div>
        </div>
      ) : (
        <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <span
            className="pill-badge"
            style={{
              background: overview.storageMode !== 'local-file' ? 'var(--sage-soft)' : '#EFE7D8',
              border: '1px solid var(--kraft-border)',
              color: overview.storageMode !== 'local-file' ? 'var(--sage)' : 'var(--cocoa)',
              fontSize: '0.72rem',
            }}
          >
            {overview.storageMode === 'postgres'
              ? 'Cloud Synced (Supabase / Postgres)'
              : overview.storageMode === 'supabase-rest'
                ? 'Cloud Synced (Supabase)'
                : overview.storageMode === 'redis'
                  ? 'Cloud Synced (Redis)'
                  : 'Local File Storage (PC)'}
          </span>
        </div>
      )}

      {/* Stats Row */}
      <div
        className="no-print"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
          gap: '10px',
        }}
      >
        {[
          { label: 'Customers', value: overview.stats.totalCustomers },
          { label: 'Pending Orders', value: overview.stats.pendingOrders ?? 0 },
          { label: 'Active Claim QRs', value: overview.stats.activeCodes },
          { label: 'Flowers Stamped', value: overview.stats.totalStampsGiven },
          { label: 'Full Bouquets (6/6)', value: overview.stats.completedBlooms },
        ].map((stat) => (
          <div
            key={stat.label}
            className="brand-card"
            style={{ padding: '12px 14px', borderRadius: '16px', textAlign: 'center' }}
          >
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--espresso)' }}>{stat.value}</div>
            <div style={{ fontSize: '0.73rem', color: 'var(--cocoa)', fontWeight: 600 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Admin Sub-tabs */}
      <div className="no-print" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={tab === 'codes' ? 'btn-primary' : 'btn-outline'}
          onClick={() => setTab('codes')}
        >
          <QrCode size={16} />
          Order Claim QRs
        </button>
        <button
          type="button"
          className={tab === 'customers' ? 'btn-primary' : 'btn-outline'}
          onClick={() => setTab('customers')}
        >
          <Users size={16} />
          Customers ({overview.customers.length})
        </button>
        <button
          type="button"
          className={tab === 'audit' ? 'btn-primary' : 'btn-outline'}
          onClick={() => setTab('audit')}
        >
          <ClipboardList size={16} />
          Audit Records ({(overview.auditLogs || []).length})
        </button>
        <button
          type="button"
          className={tab === 'settings' ? 'btn-primary' : 'btn-outline'}
          onClick={() => setTab('settings')}
        >
          <Settings size={16} />
          Shop QR & Rewards
        </button>
      </div>

      {/* TAB 1: ORDER CLAIM QRS */}
      {tab === 'codes' && (
        <div style={{ display: 'grid', gap: '16px' }}>
          <div className="brand-card no-print" style={{ padding: '20px' }}>
            <h3 className="font-serif-brand" style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
              Create One-Time Delivery Claim QR
            </h3>
            <p style={{ margin: '0 0 14px', fontSize: '0.84rem', color: 'var(--cocoa)' }}>
              Generate a unique single-use QR / link per bouquet delivery so customers can claim 1 flower without cheating.
            </p>
            <form onSubmit={handleGenerateCode} style={{ display: 'grid', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                <input
                  className="input-field"
                  placeholder="Order Note (e.g. Lily Fuzzy Bouquet)"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                />
                <input
                  className="input-field"
                  placeholder="Buyer Name / IG (optional)"
                  value={customerHint}
                  onChange={(e) => setCustomerHint(e.target.value)}
                />
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--cocoa)', whiteSpace: 'nowrap' }}>
                    How many QRs:
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={36}
                    className="input-field"
                    value={batchCountInput}
                    onChange={(e) => setBatchCountInput(e.target.value)}
                    onBlur={() => {
                      const clamped = Math.min(Math.max(Number(batchCountInput) || 1, 1), 36);
                      setBatchCountInput(String(clamped));
                    }}
                    aria-label="How many QR codes to generate"
                    style={{ width: '90px', textAlign: 'center', fontWeight: 700 }}
                  />
                </div>
              </div>
              {(() => {
                const qty = Math.min(Math.max(Number(batchCountInput) || 1, 1), 36);
                return (
                  <button type="submit" className="btn-sage">
                    <Plus size={16} />
                    {qty > 1 ? `Generate & Print ${qty} Claim QRs` : 'Generate 1 Claim QR'}
                  </button>
                );
              })()}
            </form>
          </div>

          {/* QR Preview Popup Modal */}
          {isQrModalOpen && selectedCode && (
            <div
              className={`qr-modal-backdrop ${printMode === 'single' ? 'print-only-slip' : 'no-print'}`}
              onClick={() => setIsQrModalOpen(false)}
              role="dialog"
              aria-modal="true"
              aria-label={`QR Preview for ${selectedCode.code}`}
            >
              <div
                className="brand-card qr-modal-dialog bloom-pop"
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className="no-print"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    marginBottom: '12px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--taupe)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                      Thank-You QR Card
                    </div>
                    <div style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--espresso)' }}>
                      {selectedCode.code}{' '}
                      <span
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '2px 8px',
                          borderRadius: '999px',
                          marginLeft: '4px',
                          background: selectedCode.status === 'active' ? 'var(--sage-soft)' : '#EAE3D8',
                          color: selectedCode.status === 'active' ? 'var(--sage)' : 'var(--cocoa)',
                        }}
                      >
                        {selectedCode.status === 'active' ? 'ACTIVE' : 'CLAIMED'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ padding: '6px 9px' }}
                    onClick={() => setIsQrModalOpen(false)}
                    aria-label="Close popup"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div style={{ maxWidth: '410px', margin: '0 auto' }}>
                  <LandscapeThankYouCard
                    entry={selectedCode}
                    qrDataUrl={selectedQrUrl}
                    settings={overview.settings}
                  />
                </div>

                <div
                  className="no-print"
                  style={{
                    display: 'flex',
                    gap: '8px',
                    flexWrap: 'wrap',
                    justifyContent: 'center',
                    marginTop: '14px',
                  }}
                >
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => copyText(messengerMsg, 'msg')}
                  >
                    {copiedId === 'msg' ? <Check size={15} /> : <Copy size={15} />}
                    {copiedId === 'msg' ? 'Copied Message!' : 'Copy Messenger Invite'}
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    onClick={() => downloadDataUrl(selectedQrUrl, `fuzzmade-claim-${selectedCode.code}.png`)}
                  >
                    <Download size={15} />
                    Download PNG
                  </button>
                  <button type="button" className="btn-outline" onClick={() => triggerPrint('single')}>
                    <Printer size={15} />
                    Print Card
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Bulk Print Sheet Popup Modal (4, 6, or 9 Landscape Cards per A4 Page) */}
          {isBulkModalOpen && (() => {
            const codeById = new Map((overview.claimCodes || []).map((c) => [c.code, c]));
            const bulkItems = printBatchCodes.map((code) => codeById.get(code)).filter(Boolean);
            const bulkPages = [];
            for (let i = 0; i < bulkItems.length; i += bulkPerPage) {
              bulkPages.push(bulkItems.slice(i, i + bulkPerPage));
            }
            const isCompact = bulkPerPage >= 6;

            return (
              <div
                className={`qr-modal-backdrop ${printMode === 'bulk' && bulkItems.length > 0 ? 'print-bulk-active' : 'no-print'}`}
                onClick={() => setIsBulkModalOpen(false)}
                role="dialog"
                aria-modal="true"
                aria-label="Bulk Print A4 Sheet"
              >
                <div
                  className="brand-card qr-modal-dialog qr-modal-dialog-wide bloom-pop"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    className="no-print"
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                      marginBottom: '12px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', fontWeight: 700, fontSize: '1rem' }}>
                        <LayoutGrid size={16} color="var(--sage)" />
                        <span>Bulk Print Sheet ({bulkItems.length} cards)</span>
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--cocoa)', marginTop: '2px' }}>
                        {bulkPages.length} A4 page(s) •{' '}
                        {bulkPerPage === 9 ? '9/A4 Landscape 3×3' : bulkPerPage === 6 ? '6/A4 Portrait 2×3' : '4/A4 Portrait 2×2'}
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <button
                        type="button"
                        className={bulkPerPage === 4 ? 'btn-primary' : 'btn-outline'}
                        style={{ padding: '5px 10px', fontSize: '0.74rem', borderRadius: '999px' }}
                        onClick={() => setBulkPerPage(4)}
                      >
                        4 / A4
                      </button>
                      <button
                        type="button"
                        className={bulkPerPage === 6 ? 'btn-primary' : 'btn-outline'}
                        style={{ padding: '5px 10px', fontSize: '0.74rem', borderRadius: '999px' }}
                        onClick={() => setBulkPerPage(6)}
                      >
                        6 / A4
                      </button>
                      <button
                        type="button"
                        className={bulkPerPage === 9 ? 'btn-primary' : 'btn-outline'}
                        style={{ padding: '5px 10px', fontSize: '0.74rem', borderRadius: '999px' }}
                        onClick={() => setBulkPerPage(9)}
                      >
                        9 / A4 (3×3)
                      </button>
                      {bulkItems.length > 0 && (
                        <button
                          type="button"
                          className="btn-sage"
                          style={{ padding: '7px 13px', fontSize: '0.8rem' }}
                          onClick={() => triggerPrint('bulk')}
                        >
                          <Printer size={14} />
                          Print A4 Sheet ({bulkItems.length})
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '6px 9px' }}
                        onClick={() => setIsBulkModalOpen(false)}
                        aria-label="Close print preview"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  {bulkItems.length > 0 && (
                    <div style={{ display: 'grid', gap: '16px' }}>
                      {bulkPages.map((pageSlips, pageIdx) => (
                        <div key={pageIdx} className="bulk-page-sheet">
                          {bulkPages.length > 1 && (
                            <div
                              className="no-print"
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                color: 'var(--taupe)',
                                marginBottom: '6px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.08em',
                              }}
                            >
                              A4 Page {pageIdx + 1} of {bulkPages.length}
                            </div>
                          )}
                          <div className={`bulk-print-grid bulk-print-grid-${bulkPerPage}`}>
                            {pageSlips.map((entry) => (
                              <LandscapeThankYouCard
                                key={entry.code}
                                entry={entry}
                                qrDataUrl={bulkQrMap[entry.code]}
                                settings={overview.settings}
                                compact={isCompact}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* Separated Active QR Codes & Claimed QR Codes */}
          {(() => {
            const allCodes = overview.claimCodes || [];
            const q = codeSearch.trim().toLowerCase();
            const matchesSearch = (entry) => {
              if (!q) return true;
              return (
                String(entry.code || '').toLowerCase().includes(q) ||
                String(entry.orderNote || '').toLowerCase().includes(q) ||
                String(entry.customerHint || '').toLowerCase().includes(q) ||
                String(entry.claimedByPhone || '').toLowerCase().includes(q)
              );
            };

            const activeCodes = allCodes.filter((c) => c.status === 'active' && matchesSearch(c));
            const claimedCodes = allCodes.filter((c) => c.status !== 'active' && matchesSearch(c));
            const totalActive = allCodes.filter((c) => c.status === 'active').length;
            const totalClaimed = allCodes.length - totalActive;

            const activeList = codeSection === 'active' ? activeCodes : claimedCodes;
            const CODES_PER_PAGE = 8;
            const totalPages = Math.max(1, Math.ceil(activeList.length / CODES_PER_PAGE));
            const safePage = Math.min(codePage, totalPages);
            const startIdx = (safePage - 1) * CODES_PER_PAGE;
            const pagedCodes = activeList.slice(startIdx, startIdx + CODES_PER_PAGE);

            return (
              <div className="brand-card no-print" style={{ padding: '18px' }}>
                {/* Dedicated Switcher: Active QRs vs Claimed QRs */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                    flexWrap: 'wrap',
                    marginBottom: '12px',
                    paddingBottom: '10px',
                    borderBottom: '1px dashed var(--kraft-border)',
                  }}
                >
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={codeSection === 'active' ? 'btn-sage' : 'btn-outline'}
                      style={{ padding: '6px 13px', fontSize: '0.78rem', borderRadius: '999px' }}
                      onClick={() => {
                        setCodeSection('active');
                        setCodePage(1);
                      }}
                    >
                      <QrCode size={14} />
                      Active QRs ({q ? `${activeCodes.length}/${totalActive}` : totalActive})
                    </button>
                    <button
                      type="button"
                      className={codeSection === 'claimed' ? 'btn-primary' : 'btn-outline'}
                      style={{ padding: '6px 13px', fontSize: '0.78rem', borderRadius: '999px' }}
                      onClick={() => {
                        setCodeSection('claimed');
                        setCodePage(1);
                      }}
                    >
                      <Check size={14} />
                      Claimed QRs ({q ? `${claimedCodes.length}/${totalClaimed}` : totalClaimed})
                    </button>
                  </div>

                  <span style={{ fontSize: '0.74rem', color: 'var(--cocoa)', fontWeight: 600 }}>
                    {codeSection === 'active'
                      ? 'Unused codes ready for delivery'
                      : 'Already scanned by customers'}
                  </span>
                </div>

                {/* Clean Quick Print by Quantity (Only shown in Active QRs tab) */}
                {codeSection === 'active' && totalActive > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      gap: '8px',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '10px',
                      padding: '8px 10px',
                      borderRadius: '12px',
                      background: '#F4EDE1',
                      border: '1px solid var(--kraft-hairline)',
                      fontSize: '0.78rem',
                      color: 'var(--espresso)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                      <Printer size={14} color="var(--sage)" />
                      <span>Print latest active QRs:</span>
                      <input
                        type="number"
                        min={1}
                        max={totalActive}
                        className="input-field"
                        value={printQtyInput}
                        onChange={(e) => setPrintQtyInput(e.target.value)}
                        style={{ width: '68px', padding: '5px 8px', fontSize: '0.8rem', textAlign: 'center', fontWeight: 700 }}
                        aria-label="Number of active QRs to print"
                      />
                      <span style={{ fontSize: '0.72rem', color: 'var(--cocoa)' }}>of {totalActive} active</span>
                    </div>
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ padding: '6px 12px', fontSize: '0.77rem' }}
                      onClick={() => openBulkPrintForLatest(printQtyInput)}
                    >
                      <LayoutGrid size={13} />
                      Print A4 Sheet
                    </button>
                  </div>
                )}

                {/* Search Box for QR Codes */}
                <div style={{ position: 'relative', marginBottom: '10px' }}>
                  <Search
                    size={15}
                    style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--taupe)' }}
                  />
                  <input
                    className="input-field"
                    style={{ padding: '8px 12px 8px 34px', fontSize: '0.83rem' }}
                    placeholder={
                      codeSection === 'active'
                        ? 'Search active QR code, buyer name, or note...'
                        : 'Search claimed QR code, customer phone, or note...'
                    }
                    value={codeSearch}
                    onChange={(e) => {
                      setCodeSearch(e.target.value);
                      setCodePage(1);
                    }}
                  />
                </div>

                <div style={{ display: 'grid', gap: '7px' }}>
                  {pagedCodes.length === 0 && (
                    <div style={{ textAlign: 'center', color: 'var(--cocoa)', padding: '18px', fontSize: '0.84rem' }}>
                      {q
                        ? `No matching ${codeSection} QR codes found.`
                        : codeSection === 'active'
                          ? 'No active QR codes yet. Generate above when packing orders!'
                          : 'No claimed QR codes yet.'}
                    </div>
                  )}

                  {pagedCodes.map((entry) => {
                    const isActive = entry.status === 'active';
                    return (
                      <div
                        key={entry.code}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px',
                          flexWrap: 'wrap',
                          padding: '9px 11px',
                          borderRadius: '12px',
                          background: isQrModalOpen && selectedCode?.code === entry.code ? 'var(--bg-kraft)' : '#F8F4EC',
                          border: `1px solid ${isActive ? 'var(--kraft-border)' : '#DFD4C4'}`,
                        }}
                      >
                        <div style={{ cursor: 'pointer', flex: 1, minWidth: '140px' }} onClick={() => openQrModal(entry)}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <strong style={{ letterSpacing: '0.05em', fontSize: '0.9rem' }}>{entry.code}</strong>
                            <span
                              style={{
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: '999px',
                                background: isActive ? 'var(--sage-soft)' : '#EAE3D8',
                                color: isActive ? 'var(--sage)' : 'var(--cocoa)',
                              }}
                            >
                              {isActive ? 'ACTIVE' : `CLAIMED (${entry.claimedByPhone})`}
                            </span>
                            {!isActive && entry.claimedAt && (
                              <span style={{ fontSize: '0.7rem', color: 'var(--cocoa)' }}>
                                • {formatDateTime(entry.claimedAt)}
                              </span>
                            )}
                          </div>
                          {(entry.orderNote || entry.customerHint) && (
                            <div style={{ fontSize: '0.76rem', color: 'var(--cocoa)', marginTop: '2px' }}>
                              {[entry.orderNote, entry.customerHint].filter(Boolean).join(' • ')}
                            </div>
                          )}
                        </div>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ padding: '6px 10px', fontSize: '0.76rem' }}
                            onClick={() => openQrModal(entry)}
                          >
                            <Eye size={13} />
                            View QR
                          </button>
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ padding: '6px 9px', color: 'var(--danger)' }}
                            onClick={() => handleDeleteCode(entry.code)}
                            title="Delete code"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Bar */}
                {activeList.length > CODES_PER_PAGE && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginTop: '12px',
                      paddingTop: '10px',
                      borderTop: '1px dashed var(--kraft-border)',
                      fontSize: '0.76rem',
                      color: 'var(--cocoa)',
                    }}
                  >
                    <span>
                      Showing {startIdx + 1}–{Math.min(startIdx + CODES_PER_PAGE, activeList.length)} of{' '}
                      {activeList.length}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '5px 9px', fontSize: '0.75rem' }}
                        disabled={safePage <= 1}
                        onClick={() => setCodePage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft size={14} />
                        Prev
                      </button>
                      <span style={{ fontWeight: 700, color: 'var(--espresso)', padding: '0 4px' }}>
                        Page {safePage} / {totalPages}
                      </span>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '5px 9px', fontSize: '0.75rem' }}
                        disabled={safePage >= totalPages}
                        onClick={() => setCodePage((p) => Math.min(totalPages, p + 1))}
                      >
                        Next
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* TAB 2: CUSTOMERS & ORDER CHECKLIST */}
      {tab === 'customers' && (() => {
        const tomorrowDate = new Date();
        tomorrowDate.setDate(tomorrowDate.getDate() + 1);
        const tomorrowStr = toLocalYmd(tomorrowDate);

        const sortOrders = (orders = []) =>
          [...orders].sort((a, b) => {
            if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1;
            const da = a.deadline || '9999-12-31';
            const db = b.deadline || '9999-12-31';
            return da.localeCompare(db);
          });

        const displayedCustomers = filteredCustomers.filter((c) => {
          const orders = c.orders || [];
          const pending = orders.filter((o) => !o.done);
          if (customerFilter === 'pending') return pending.length > 0;
          if (customerFilter === 'urgent') {
            return pending.some((o) => o.deadline && o.deadline <= tomorrowStr);
          }
          return true;
        });

        const allPendingQueue = (overview.customers || [])
          .flatMap((c) =>
            (c.orders || [])
              .filter((o) => !o.done)
              .map((o) => ({ customer: c, order: o }))
          )
          .filter(({ customer, order }) => {
            const q = searchQuery.trim().toLowerCase();
            if (!q) return true;
            return (
              customer.name.toLowerCase().includes(q) ||
              customer.phone.toLowerCase().includes(q) ||
              order.item.toLowerCase().includes(q)
            );
          })
          .sort((a, b) => {
            const da = a.order.deadline || '9999-12-31';
            const db = b.order.deadline || '9999-12-31';
            return da.localeCompare(db);
          });

        const CUSTOMERS_PER_PAGE = 8;
        const totalCustPages = Math.max(1, Math.ceil(displayedCustomers.length / CUSTOMERS_PER_PAGE));
        const safeCustPage = Math.min(customerPage, totalCustPages);
        const custStartIdx = (safeCustPage - 1) * CUSTOMERS_PER_PAGE;
        const pagedCustomers = displayedCustomers.slice(custStartIdx, custStartIdx + CUSTOMERS_PER_PAGE);

        const QUEUE_PER_PAGE = 10;
        const totalQueuePages = Math.max(1, Math.ceil(allPendingQueue.length / QUEUE_PER_PAGE));
        const safeQueuePage = Math.min(customerPage, totalQueuePages);
        const queueStartIdx = (safeQueuePage - 1) * QUEUE_PER_PAGE;
        const pagedQueue = allPendingQueue.slice(queueStartIdx, queueStartIdx + QUEUE_PER_PAGE);

        return (
          <div className="brand-card no-print" style={{ padding: '20px' }}>
            {/* Search + Add Customer Toggle */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
              <div style={{ position: 'relative', flex: '1 1 220px' }}>
                <Search
                  size={16}
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--taupe)' }}
                />
                <input
                  className="input-field"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Search customer, phone, or order..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCustomerPage(1);
                  }}
                />
              </div>
              <button
                type="button"
                className={showAddCustomer ? 'btn-primary' : 'btn-sage'}
                style={{ padding: '10px 14px', fontSize: '0.83rem' }}
                onClick={() => setShowAddCustomer((v) => !v)}
              >
                <UserPlus size={15} />
                {showAddCustomer ? 'Close' : 'Add Customer'}
              </button>
              {(overview.customers || []).length > 0 && (
                <button
                  type="button"
                  className="btn-outline"
                  style={{ padding: '10px 13px', fontSize: '0.83rem' }}
                  onClick={() =>
                    exportCustomersExcelCsv(
                      customerViewMode === 'deadlines' ? filteredCustomers : displayedCustomers
                    )
                  }
                  title="Export Customer List, Orders & Stamps to Excel CSV"
                >
                  <Download size={15} />
                  Export Excel
                </button>
              )}
            </div>

            {/* Quick Add Customer Form */}
            {showAddCustomer && (
              <form
                onSubmit={handleAddCustomer}
                style={{
                  background: '#F4EDE1',
                  border: '1px solid var(--kraft-border)',
                  borderRadius: '14px',
                  padding: '12px',
                  marginBottom: '14px',
                  display: 'grid',
                  gap: '8px',
                }}
              >
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--espresso)' }}>
                  New Customer (for tracking orders &amp; deadlines)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '8px' }}>
                  <input
                    className="input-field"
                    style={{ padding: '8px 11px', fontSize: '0.84rem' }}
                    placeholder="Customer Name *"
                    value={newCustName}
                    onChange={(e) => setNewCustName(e.target.value)}
                    required
                  />
                  <input
                    type="tel"
                    className="input-field"
                    style={{ padding: '8px 11px', fontSize: '0.84rem' }}
                    placeholder="Mobile Number *"
                    value={newCustPhone}
                    onChange={(e) => setNewCustPhone(e.target.value)}
                    required
                  />
                  <input
                    className="input-field"
                    style={{ padding: '8px 11px', fontSize: '0.84rem' }}
                    placeholder="FB / IG Handle (optional)"
                    value={newCustSocial}
                    onChange={(e) => setNewCustSocial(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn-primary" style={{ padding: '9px 14px', fontSize: '0.83rem' }}>
                  <Plus size={15} />
                  Save Customer
                </button>
              </form>
            )}

            {/* View Switch + Filter Pills */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                flexWrap: 'wrap',
                marginBottom: '14px',
                paddingBottom: '10px',
                borderBottom: '1px dashed var(--kraft-border)',
              }}
            >
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className={customerViewMode === 'by-customer' ? 'btn-primary' : 'btn-outline'}
                  style={{ padding: '5px 11px', fontSize: '0.75rem', borderRadius: '999px' }}
                  onClick={() => {
                    setCustomerViewMode('by-customer');
                    setCustomerPage(1);
                  }}
                >
                  By Customer ({displayedCustomers.length})
                </button>
                <button
                  type="button"
                  className={customerViewMode === 'deadlines' ? 'btn-primary' : 'btn-outline'}
                  style={{ padding: '5px 11px', fontSize: '0.75rem', borderRadius: '999px' }}
                  onClick={() => {
                    setCustomerViewMode('deadlines');
                    setCustomerPage(1);
                  }}
                >
                  <CalendarClock size={13} />
                  Deadlines Queue ({allPendingQueue.length})
                </button>
              </div>

              {customerViewMode === 'by-customer' && (
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  {[
                    { id: 'all', label: 'All' },
                    { id: 'pending', label: 'Has Orders To Do' },
                    { id: 'urgent', label: 'Due Soon / Overdue' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      className={customerFilter === f.id ? 'btn-sage' : 'btn-outline'}
                      style={{ padding: '4px 10px', fontSize: '0.73rem', borderRadius: '999px' }}
                      onClick={() => {
                        setCustomerFilter(f.id);
                        setCustomerPage(1);
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {customerViewMode === 'deadlines' ? (
              <div style={{ display: 'grid', gap: '8px' }}>
                {pagedQueue.length === 0 ? (
                  <div style={{ textAlign: 'center', color: 'var(--cocoa)', padding: '20px', fontSize: '0.86rem' }}>
                    Walang pending orders! Lahat ng listed orders ay nagawa na.
                  </div>
                ) : (
                  pagedQueue.map(({ customer: c, order }) => {
                    const badge = getDeadlineBadge(order.deadline, order.done);
                    return (
                      <div
                        key={order.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px',
                          flexWrap: 'wrap',
                          padding: '10px 12px',
                          borderRadius: '13px',
                          background: '#F9F5ED',
                          border: `1px solid ${badge.urgency <= 1 ? badge.border : 'var(--kraft-border)'}`,
                        }}
                      >
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            gap: '10px',
                            cursor: 'pointer',
                            flex: '1 1 200px',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(order.done)}
                            onChange={() => handleToggleOrder(c.phone, order)}
                            style={{ width: '17px', height: '17px', marginTop: '2px', accentColor: 'var(--sage)', cursor: 'pointer' }}
                          />
                          <div>
                            <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--espresso)' }}>
                              {order.item}
                            </div>
                            <div style={{ fontSize: '0.77rem', color: 'var(--cocoa)', marginTop: '2px' }}>
                              For <strong>{c.name}</strong> ({c.phone})
                            </div>
                          </div>
                        </label>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span
                            style={{
                              fontSize: '0.71rem',
                              fontWeight: 700,
                              padding: '3px 9px',
                              borderRadius: '999px',
                              background: badge.bg,
                              color: badge.color,
                              border: `1px solid ${badge.border}`,
                            }}
                          >
                            {badge.label}
                          </span>
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ padding: '5px 7px', color: 'var(--danger)' }}
                            onClick={() => handleDeleteOrder(c.phone, order)}
                            title="Remove order"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}

                {allPendingQueue.length > QUEUE_PER_PAGE && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginTop: '6px',
                      paddingTop: '10px',
                      borderTop: '1px dashed var(--kraft-border)',
                      fontSize: '0.76rem',
                      color: 'var(--cocoa)',
                    }}
                  >
                    <span>
                      Showing {queueStartIdx + 1}–{Math.min(queueStartIdx + QUEUE_PER_PAGE, allPendingQueue.length)} of{' '}
                      {allPendingQueue.length}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '5px 9px', fontSize: '0.75rem' }}
                        disabled={safeQueuePage <= 1}
                        onClick={() => setCustomerPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft size={14} />
                        Prev
                      </button>
                      <span style={{ fontWeight: 700, color: 'var(--espresso)', padding: '0 4px' }}>
                        Page {safeQueuePage} / {totalQueuePages}
                      </span>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '5px 9px', fontSize: '0.75rem' }}
                        disabled={safeQueuePage >= totalQueuePages}
                        onClick={() => setCustomerPage((p) => Math.min(totalQueuePages, p + 1))}
                      >
                        Next
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'grid', gap: '9px' }}>
                {pagedCustomers.length === 0 && (
                  <div style={{ textAlign: 'center', color: 'var(--cocoa)', padding: '18px' }}>
                    No customers found. Click <strong>Add Customer</strong> above to add one!
                  </div>
                )}

                {pagedCustomers.map((c) => {
                  const count = c.stamps.length;
                  const isFull = count >= 6;
                  const orders = sortOrders(c.orders || []);
                  const pendingOrders = orders.filter((o) => !o.done);
                  const pendingCount = pendingOrders.length;
                  const nextUrgentBadge =
                    pendingOrders[0] && pendingOrders[0].deadline
                      ? getDeadlineBadge(pendingOrders[0].deadline, false)
                      : null;
                  const draft = orderDraftByPhone[c.phone] || { item: '', deadline: '' };
                  const isExpanded = expandedCustomerPhone === c.phone;

                  return (
                    <div
                      key={c.phone}
                      style={{
                        background: isExpanded ? '#FBF7EF' : '#F9F5ED',
                        border: `1px solid ${isFull ? 'var(--gold)' : isExpanded ? 'var(--taupe)' : 'var(--kraft-border)'}`,
                        borderRadius: '15px',
                        padding: '12px 14px',
                      }}
                    >
                      {/* Compact Clickable Summary Header */}
                      <div
                        onClick={() =>
                          setExpandedCustomerPhone((prev) => (prev === c.phone ? null : c.phone))
                        }
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px',
                          flexWrap: 'wrap',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ fontWeight: 700, fontSize: '0.97rem' }}>{c.name}</span>
                            {orders.length > 0 && (
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  fontWeight: 700,
                                  padding: '2px 7px',
                                  borderRadius: '999px',
                                  background: pendingCount > 0 ? '#FDF3DC' : 'var(--sage-soft)',
                                  color: pendingCount > 0 ? '#9D6A1A' : '#3F5234',
                                  border: `1px solid ${pendingCount > 0 ? '#E1BD75' : '#A6BA96'}`,
                                }}
                              >
                                {pendingCount > 0 ? `${pendingCount} to make` : 'All done'}
                              </span>
                            )}
                            {nextUrgentBadge && nextUrgentBadge.urgency <= 1 && (
                              <span
                                style={{
                                  fontSize: '0.67rem',
                                  fontWeight: 700,
                                  padding: '2px 7px',
                                  borderRadius: '999px',
                                  background: nextUrgentBadge.bg,
                                  color: nextUrgentBadge.color,
                                  border: `1px solid ${nextUrgentBadge.border}`,
                                }}
                              >
                                {nextUrgentBadge.label}
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: '0.8rem', color: 'var(--cocoa)', marginTop: '2px' }}>
                            {c.phone}
                            {c.socialHandle ? ` • ${c.socialHandle}` : ''}
                            {c.occasionNote ? ` • ${c.occasionNote}` : ''}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div style={{ textAlign: 'right' }}>
                            <div
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                background: isFull ? 'var(--gold-soft)' : 'var(--bg-kraft)',
                                padding: '4px 9px',
                                borderRadius: '999px',
                                fontSize: '0.78rem',
                                fontWeight: 700,
                              }}
                            >
                              <Sparkles size={12} />
                              {count} / 6
                            </div>
                            {isExpanded && c.rewardVoucher && (
                              <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#9D6A1A', marginTop: '3px' }}>
                                Voucher: {c.rewardVoucher}
                              </div>
                            )}
                          </div>
                          <span
                            style={{
                              width: '28px',
                              height: '28px',
                              borderRadius: '9px',
                              border: '1px solid var(--kraft-border)',
                              background: '#FFFFFF',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--espresso)',
                            }}
                            title={isExpanded ? 'Collapse details' : 'Expand orders & stamps'}
                          >
                            {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                          </span>
                        </div>
                      </div>

                      {/* Expanded Details: Validity, Orders Checklist, & Stamp Controls */}
                      {isExpanded && (
                        <>
                          {(count >= 3 || c.rewardExpiresAt || c.cardExpiresAt) && (
                            <div
                              style={{
                                display: 'flex',
                                gap: '10px',
                                flexWrap: 'wrap',
                                marginTop: '8px',
                                fontSize: '0.73rem',
                                color: 'var(--cocoa)',
                              }}
                            >
                              {count >= 3 && (
                                <span style={{ fontWeight: 700, color: c.miniRewardClaimed ? 'var(--sage)' : '#5D483A' }}>
                                  {c.miniRewardClaimed
                                    ? `3rd Mini Claimed${c.miniRewardClaimedAt ? ` (${formatShortDate(c.miniRewardClaimedAt)})` : ''}`
                                    : c.miniRewardVoucher
                                      ? `3rd Mini Ready: ${c.miniRewardVoucher}`
                                      : '3rd Mini Ready'}
                                </span>
                              )}
                              {(c.rewardExpiresAt || c.cardExpiresAt) && (
                                <span>
                                  {isFull && c.rewardExpiresAt
                                    ? `Reward valid until ${formatShortDate(c.rewardExpiresAt)}`
                                    : c.cardExpiresAt
                                      ? `Card valid until ${formatShortDate(c.cardExpiresAt)}`
                                      : ''}
                                </span>
                              )}
                            </div>
                          )}

                      {/* Orders Checklist & Deadline per Customer */}
                      <div
                        style={{
                          marginTop: '12px',
                          padding: '10px 11px',
                          borderRadius: '13px',
                          background: '#FFFFFF',
                          border: '1px solid var(--kraft-hairline)',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '0.74rem',
                            fontWeight: 700,
                            color: 'var(--taupe)',
                            textTransform: 'uppercase',
                            letterSpacing: '0.07em',
                            marginBottom: '8px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <CalendarClock size={13} />
                          Order List &amp; Checklist
                        </div>

                        <form
                          onSubmit={(e) => handleAddOrder(e, c.phone)}
                          style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: orders.length ? '8px' : '0' }}
                        >
                          <input
                            className="input-field"
                            style={{ flex: '1 1 160px', padding: '7px 10px', fontSize: '0.81rem' }}
                            placeholder="List order (e.g. 1 Sunflower + 3 Roses)"
                            value={draft.item}
                            onChange={(e) =>
                              setOrderDraftByPhone((prev) => ({
                                ...prev,
                                [c.phone]: { ...draft, item: e.target.value },
                              }))
                            }
                          />
                          <input
                            type="date"
                            className="input-field"
                            style={{ width: '142px', padding: '7px 9px', fontSize: '0.79rem' }}
                            title="Deadline date"
                            value={draft.deadline}
                            onChange={(e) =>
                              setOrderDraftByPhone((prev) => ({
                                ...prev,
                                [c.phone]: { ...draft, deadline: e.target.value },
                              }))
                            }
                          />
                          <button
                            type="submit"
                            className="btn-primary"
                            style={{ padding: '7px 12px', fontSize: '0.79rem' }}
                          >
                            <Plus size={14} />
                            Add Order
                          </button>
                        </form>

                        {orders.length > 0 && (
                          <div style={{ display: 'grid', gap: '6px' }}>
                            {orders.map((order) => {
                              const badge = getDeadlineBadge(order.deadline, order.done);
                              return (
                                <div
                                  key={order.id}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '8px',
                                    flexWrap: 'wrap',
                                    padding: '7px 9px',
                                    borderRadius: '10px',
                                    background: order.done ? '#F5F7F3' : '#FAF6EE',
                                    border: `1px solid ${order.done ? '#CFDDC4' : badge.urgency <= 1 ? badge.border : 'var(--kraft-hairline)'}`,
                                  }}
                                >
                                  <label
                                    style={{
                                      display: 'flex',
                                      alignItems: 'center',
                                      gap: '8px',
                                      cursor: 'pointer',
                                      flex: '1 1 170px',
                                    }}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={Boolean(order.done)}
                                      onChange={() => handleToggleOrder(c.phone, order)}
                                      style={{ width: '16px', height: '16px', accentColor: 'var(--sage)', cursor: 'pointer' }}
                                    />
                                    <span
                                      style={{
                                        fontSize: '0.83rem',
                                        fontWeight: 600,
                                        color: order.done ? 'var(--cocoa)' : 'var(--espresso)',
                                        textDecoration: order.done ? 'line-through' : 'none',
                                        opacity: order.done ? 0.78 : 1,
                                      }}
                                    >
                                      {order.item}
                                    </span>
                                  </label>

                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    <span
                                      style={{
                                        fontSize: '0.69rem',
                                        fontWeight: 700,
                                        padding: '2px 8px',
                                        borderRadius: '999px',
                                        background: badge.bg,
                                        color: badge.color,
                                        border: `1px solid ${badge.border}`,
                                      }}
                                    >
                                      {badge.label}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteOrder(c.phone, order)}
                                      title="Delete order"
                                      style={{
                                        background: 'none',
                                        border: 'none',
                                        color: 'var(--danger)',
                                        cursor: 'pointer',
                                        padding: '3px',
                                        display: 'inline-flex',
                                      }}
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {/* Quick Stamp Controls */}
                      <div
                        style={{
                          display: 'flex',
                          gap: '8px',
                          flexWrap: 'wrap',
                          marginTop: '12px',
                          alignItems: 'center',
                        }}
                      >
                        {!isFull ? (
                          <>
                            <input
                              className="input-field"
                              style={{ flex: '1 1 160px', padding: '8px 11px', fontSize: '0.83rem' }}
                              placeholder="Order note (optional)"
                              value={manualNoteByPhone[c.phone] || ''}
                              onChange={(e) =>
                                setManualNoteByPhone((prev) => ({ ...prev, [c.phone]: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              className="btn-sage"
                              style={{ padding: '8px 13px', fontSize: '0.82rem' }}
                              onClick={() => handleManualStamp(c.phone)}
                            >
                              <Plus size={14} />
                              +1 Flower Stamp
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ padding: '9px 14px', fontSize: '0.84rem', background: '#B67721' }}
                            onClick={() => handleRedeem(c.phone)}
                          >
                            <Gift size={15} />
                            Redeem 6/6 Reward & Start New Flower
                          </button>
                        )}

                        {count >= 3 && !c.miniRewardClaimed && (
                          <button
                            type="button"
                            className="btn-outline"
                            style={{
                              padding: '8px 12px',
                              fontSize: '0.8rem',
                              borderColor: '#8DA37D',
                              color: '#3F5234',
                              background: '#EDF3E8',
                            }}
                            onClick={() => handleClaimMini(c)}
                          >
                            <Gift size={13} />
                            Mark Mini-Freebie Claimed
                          </button>
                        )}

                        {count >= 3 && c.miniRewardClaimed && (
                          <span
                            className="pill-badge"
                            style={{
                              background: 'var(--sage-soft)',
                              border: '1px solid #A6BA96',
                              color: '#3F5234',
                              fontSize: '0.74rem',
                              padding: '6px 10px',
                            }}
                          >
                            <Check size={12} />
                            Mini-Freebie Claimed
                          </span>
                        )}

                        {count > 0 && (
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ padding: '8px 11px', fontSize: '0.8rem' }}
                            onClick={() => handleUndoStamp(c.phone)}
                          >
                            <RotateCcw size={13} />
                            Undo Last
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn-outline"
                          style={{ padding: '8px 10px', fontSize: '0.8rem', color: 'var(--danger)' }}
                          onClick={() => handleDeleteCustomer(c)}
                          title="Delete customer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                        </>
                      )}
                    </div>
                  );
                })}

                {displayedCustomers.length > CUSTOMERS_PER_PAGE && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '8px',
                      flexWrap: 'wrap',
                      marginTop: '6px',
                      paddingTop: '10px',
                      borderTop: '1px dashed var(--kraft-border)',
                      fontSize: '0.76rem',
                      color: 'var(--cocoa)',
                    }}
                  >
                    <span>
                      Showing {custStartIdx + 1}–{Math.min(custStartIdx + CUSTOMERS_PER_PAGE, displayedCustomers.length)} of{' '}
                      {displayedCustomers.length}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '5px 9px', fontSize: '0.75rem' }}
                        disabled={safeCustPage <= 1}
                        onClick={() => setCustomerPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft size={14} />
                        Prev
                      </button>
                      <span style={{ fontWeight: 700, color: 'var(--espresso)', padding: '0 4px' }}>
                        Page {safeCustPage} / {totalCustPages}
                      </span>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ padding: '5px 9px', fontSize: '0.75rem' }}
                        disabled={safeCustPage >= totalCustPages}
                        onClick={() => setCustomerPage((p) => Math.min(totalCustPages, p + 1))}
                      >
                        Next
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* TAB 3: AUDIT RECORDS */}
      {tab === 'audit' && (() => {
        const logs = overview.auditLogs || [];
        const q = auditSearch.trim().toLowerCase();
        const filteredLogs = logs.filter((item) => {
          const meta = AUDIT_META[item.action] || { group: 'system' };
          if (auditFilter !== 'all' && meta.group !== auditFilter) return false;
          if (!q) return true;
          return (
            String(item.action || '').toLowerCase().includes(q) ||
            String(item.actor || '').toLowerCase().includes(q) ||
            String(item.target || '').toLowerCase().includes(q) ||
            String(item.details || '').toLowerCase().includes(q)
          );
        });

        return (
          <div className="brand-card no-print" style={{ padding: '20px' }}>
            <div style={{ marginBottom: '12px' }}>
              <h3 className="font-serif-brand" style={{ margin: 0, fontSize: '1.35rem' }}>
                Audit Records
              </h3>
              <div style={{ fontSize: '0.78rem', color: 'var(--cocoa)', marginTop: '2px' }}>
                Tracks every stamp, QR generation, reward redemption, expiry, and admin edit.
              </div>
            </div>

            <div style={{ display: 'grid', gap: '10px', marginBottom: '14px' }}>
              <div style={{ position: 'relative' }}>
                <Search
                  size={16}
                  style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--taupe)' }}
                />
                <input
                  className="input-field"
                  style={{ paddingLeft: '36px' }}
                  placeholder="Search phone, customer name, QR code, or action..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                />
              </div>

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {[
                  { id: 'all', label: 'All' },
                  { id: 'orders', label: 'Orders' },
                  { id: 'stamps', label: 'Stamps' },
                  { id: 'rewards', label: 'Rewards' },
                  { id: 'codes', label: 'QR Codes' },
                  { id: 'customers', label: 'Customers' },
                  { id: 'system', label: 'Settings / Expiry' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={auditFilter === f.id ? 'btn-primary' : 'btn-outline'}
                    style={{ padding: '5px 11px', fontSize: '0.74rem', borderRadius: '999px' }}
                    onClick={() => setAuditFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gap: '8px' }}>
              {filteredLogs.length === 0 && (
                <div style={{ textAlign: 'center', color: 'var(--cocoa)', padding: '20px', fontSize: '0.85rem' }}>
                  No audit records yet for this filter.
                </div>
              )}

              {filteredLogs.map((item) => {
                const meta = AUDIT_META[item.action] || {
                  label: item.action,
                  bg: '#EFE7D8',
                  color: '#6B574C',
                };
                return (
                  <div
                    key={item.id}
                    style={{
                      background: '#F9F5ED',
                      border: '1px solid var(--kraft-border)',
                      borderRadius: '13px',
                      padding: '10px 12px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                        marginBottom: '4px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: meta.bg,
                            color: meta.color,
                            letterSpacing: '0.04em',
                            textTransform: 'uppercase',
                          }}
                        >
                          {meta.label}
                        </span>
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: '999px',
                            background: '#FFFFFF',
                            border: '1px solid var(--kraft-border)',
                            color: 'var(--cocoa)',
                            textTransform: 'uppercase',
                          }}
                        >
                          by {item.actor}
                        </span>
                      </div>
                      <span style={{ fontSize: '0.73rem', color: 'var(--cocoa)' }}>
                        {formatDateTime(item.timestamp)}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--espresso)', lineHeight: 1.4 }}>
                      {item.details}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* TAB 4: SHOP QR & SETTINGS */}
      {tab === 'settings' && settingsForm && (
        <div style={{ display: 'grid', gap: '16px' }}>
          <div className="brand-card no-print" style={{ padding: '20px', textAlign: 'center' }}>
            <h3 className="font-serif-brand" style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>
              General Shop Loyalty QR (For IG/FB Bio & Packaging)
            </h3>
            <p style={{ margin: '0 0 12px', fontSize: '0.83rem', color: 'var(--cocoa)' }}>
              Customers scan this anytime to check their Flower Loyalty Card or register with their mobile number.
            </p>
            {shopQrUrl && (
              <img
                src={shopQrUrl}
                alt="General Shop QR"
                style={{
                  width: '180px',
                  height: '180px',
                  borderRadius: '16px',
                  border: '2px solid var(--kraft-border)',
                  padding: '6px',
                  background: '#FAF6EE',
                }}
              />
            )}
            <div style={{ marginTop: '12px', display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
              
              <button
                type="button"
                className="btn-primary"
                onClick={() => downloadDataUrl(shopQrUrl, 'fuzzmade-shop-loyalty-qr.png')}
              >
                <Download size={15} />
                Download Shop QR PNG
              </button>
            </div>
          </div>

          <div className="brand-card no-print" style={{ padding: '20px' }}>
            <h3 className="font-serif-brand" style={{ margin: '0 0 12px', fontSize: '1.35rem' }}>
              Customize Rewards & Shop Details
            </h3>
            <form onSubmit={handleSaveSettings} style={{ display: 'grid', gap: '12px' }}>
              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Shop / Page Name
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.shopName || ''}
                  onChange={(e) => setSettingsForm({ ...settingsForm, shopName: e.target.value })}
                />
              </label>

              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                3rd Flower Mini-Perk
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.milestone3Reward}
                  onChange={(e) => setSettingsForm({ ...settingsForm, milestone3Reward: e.target.value })}
                />
              </label>

              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                6th Center Bloom Reward (Grand Prize)
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.final6Reward}
                  onChange={(e) => setSettingsForm({ ...settingsForm, final6Reward: e.target.value })}
                />
              </label>

              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Minimum Spend / Stamp Rule
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.minSpendNote}
                  onChange={(e) => setSettingsForm({ ...settingsForm, minSpendNote: e.target.value })}
                />
              </label>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  Card Stamp Validity (per order)
                  <select
                    className="input-field"
                    style={{ marginTop: '4px' }}
                    value={Number(settingsForm.cardValidityDays ?? 365)}
                    onChange={(e) => setSettingsForm({ ...settingsForm, cardValidityDays: Number(e.target.value) })}
                  >
                    <option value={180}>6 Months (180 days)</option>
                    <option value={365}>1 Year (365 days)</option>
                    <option value={730}>2 Years (730 days)</option>
                    <option value={0}>No Expiry</option>
                  </select>
                </label>

                <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                  6/6 Reward Voucher Validity
                  <select
                    className="input-field"
                    style={{ marginTop: '4px' }}
                    value={Number(settingsForm.rewardValidityDays ?? 90)}
                    onChange={(e) => setSettingsForm({ ...settingsForm, rewardValidityDays: Number(e.target.value) })}
                  >
                    <option value={30}>30 Days</option>
                    <option value={60}>60 Days</option>
                    <option value={90}>90 Days (3 Months)</option>
                    <option value={180}>6 Months (180 days)</option>
                    <option value={365}>1 Year (365 days)</option>
                    <option value={0}>No Expiry</option>
                  </select>
                </label>
              </div>

              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Facebook / Messenger Order Link (e.g. https://m.me/yourpage)
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.messengerUrl}
                  onChange={(e) => setSettingsForm({ ...settingsForm, messengerUrl: e.target.value })}
                />
              </label>

              <label style={{ fontSize: '0.82rem', fontWeight: 600 }}>
                Admin PIN
                <input
                  className="input-field"
                  style={{ marginTop: '4px' }}
                  value={settingsForm.adminPin}
                  onChange={(e) => setSettingsForm({ ...settingsForm, adminPin: e.target.value })}
                />
              </label>

              <button type="submit" className="btn-primary">
                {settingsSaved ? <Check size={16} /> : null}
                {settingsSaved ? 'Settings Saved!' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
